import { randomUUID } from 'node:crypto';
import { MESSAGES_VERSION, MESSAGE_LIMITS, MessageError, normalizeMessageSend, messageFingerprint, createMessage, hydrateMessage, publicMessage, stateOf, messageRecordSchema } from './protocol.js';

export const MESSAGES_PATH = '/api/dsh-omni/collaboration/messages';
export const MESSAGE_RETENTION = Object.freeze({ maxMessages:2000 });
export const MESSAGE_RECOVERY_TIMEOUT_MS = 1500;
const DOMAIN={ name:'lanverse_messages', version:1, layout:'per-record', tables:{ messages:{ valueSchema:messageRecordSchema } } };
const newId=prefix=>prefix+'-'+randomUUID();
const plain=value=>structuredClone(value);
const tool=(name,description,parameters,execute)=>({ name, description, host:'independent', parameters, output:{ schema:{ type:'object', additionalProperties:true }, render:(_args,value)=>[{ type:'text', text:JSON.stringify(value) }] }, execute });
const actorOf=exec=>{ const id=exec?.agent?.id; if(typeof id!=='string'||!id) throw new MessageError('CALLER_UNAVAILABLE','this tool requires a calling session'); return id; };

function rootText(record) {
  const lines=['[Lanverse Omni 轻量消息 '+record.id+' · 来自会话 '+record.sender+']',record.body];
  if(record.batchId) lines.push('这是一条多收件人普通通知，本副本只发给当前会话；其他收件人及其回执对你不可见，无需回复。');
  else if(record.expectsReply) lines.push('这是普通消息请求，不是任务工单，没有验收/发布流程。需要回复时用 omni_message_send，target="'+record.sender+'"，reply_to="'+record.id+'"，request_id 使用新的唯一值，body 写回复。回复不能再次要求回复；本条过期后不可回复。');
  else lines.push('这是普通信息消息，无需回复；它不会创建任务、验收或发布。仍可在需要时用 omni_message_watch 查看回执。');
  return lines.join('\n');
}
function replyText(record) { const reply=record.reply; return ['[Lanverse Omni 轻量回复 '+reply.id+' → '+record.id+' · 来自会话 '+reply.sender+']',reply.body,'已关联消息线程 '+record.threadId+'。回复只表示对方发回了这条轻量消息，不等于工单完成、目标成功、验收通过或发布授权。'].join('\n'); }

async function recoverDelivery(delivery,recipient,history) {
  const before=delivery.state;
  if(before==='pending'){ delivery.state='unknown'; delivery.reason='host-restarted-before-confirmation'; delivery.updatedAt=Date.now(); }
  if(!['pending','queued','unknown','reconcile'].includes(before)) return;
  const found=await history(recipient);
  // A timeout or failed history read cannot prove the delivery is absent. Keep queued queued
  // (and unknown/reconcile untouched) instead of falsely reconciling it.
  if(!found?.ok) return;
  let active=null;
  for(const { event } of found.records){
    if(event?.type==='turn/start') active=event.data?.turn;
    if(event?.type==='user/message'&&event.data?.id===delivery.messageId){ delivery.state='consumed'; delivery.reason=null; delivery.turn=event.data.turn??active??delivery.turn; delivery.updatedAt=Date.now(); return; }
  }
  if(before==='queued'){ delivery.state='reconcile'; delivery.reason='not-found-in-recent-history'; delivery.updatedAt=Date.now(); }
}

// Lightweight messages are a profile-local capability: installed and enabled means available to every ordinary
// session window in this local DSH instance. There is no per-project grant, allow-list, workspace or cwd gate.
export function mountMessages(ctx) {
  const messages=new Map();
  const warn=text=>{ try{ ctx.logger?.warn?.('lanverse-messages: '+text); }catch{} };
  let domain,table,stopped=false,unavailable=false,opening;
  let tail=Promise.resolve();
  const serial=operation=>{ const result=tail.catch(()=>{}).then(operation); tail=result.catch(()=>{}); return result; };
  const evictionProtected=(message,now)=>{
    if(message.delivery?.state==='pending'||message.delivery?.state==='unknown') return true;
    if(message.reply?.delivery?.state==='pending'||message.reply?.delivery?.state==='unknown') return true;
    if(message.expectsReply===true&&!message.reply&&message.expiresAt!==null&&message.expiresAt>now) return true;
    return false;
  };
  const deleteStored=async id=>{
    try{
      if(typeof table?.delete==='function') await table.delete(id);
      else if(typeof table?.deleteMany==='function') await table.deleteMany([id]);
    }catch{ warn('could not delete an evicted message record'); }
  };
  const trimMessages=async keepIds=>{
    if(messages.size<=MESSAGE_RETENTION.maxMessages) return;
    const now=Date.now();
    const candidates=[...messages.values()]
      .filter(message=>message.replyTo===null&&!evictionProtected(message,now)&&!(keepIds&&keepIds.has(message.id)))
      .sort((a,b)=>(a.createdAt||0)-(b.createdAt||0)||String(a.id).localeCompare(String(b.id)));
    let remaining=messages.size;
    for(const message of candidates){
      if(remaining<=MESSAGE_RETENTION.maxMessages) break;
      await deleteStored(message.id);
      messages.delete(message.id); remaining--;
    }
  };
  opening=Promise.resolve().then(async()=>{
    const opened=await ctx.storageDomain.open(DOMAIN);
    if(stopped){ await opened.close(); return []; }
    domain=opened; table=domain.table('messages');
    const pages=new Map();
    const history=id=>{
      if(!pages.has(id)) pages.set(id,(async()=>{
        if(typeof ctx.sessionController?.events!=='function') return { ok:false, records:[] };
        const controller=new AbortController();
        const timer=setTimeout(()=>controller.abort(),MESSAGE_RECOVERY_TIMEOUT_MS); timer.unref?.();
        const timedOut=new Promise((_,reject)=>{
          const fail=()=>reject(Object.assign(new Error('history timeout'),{ name:'TimeoutError' }));
          if(controller.signal.aborted) fail(); else controller.signal.addEventListener('abort',fail,{ once:true });
        });
        try{
          const page=await Promise.race([Promise.resolve().then(()=>ctx.sessionController.events({ address:{ kind:'session', sessionId:id }, maxMessages:48 },controller.signal)),timedOut]);
          return { ok:true, records:Array.isArray(page?.records)?page.records:[] };
        }catch{ return { ok:false, records:[] }; }
        finally{ clearTimeout(timer); }
      })());
      return pages.get(id);
    };
    const loaded=[];
    for(const [key,raw] of table.entries()){
      try{ const message=hydrateMessage(messageRecordSchema.parse(plain(raw))); if(message.id!==key) continue; const before=JSON.stringify(message); await recoverDelivery(message.delivery,message.recipient,history); if(message.reply) await recoverDelivery(message.reply.delivery,message.reply.recipient,history); messages.set(message.id,message); loaded.push(message); if(JSON.stringify(message)!==before) await table.put(message.id,plain(message)); }catch{ warn('ignored an invalid stored message record'); }
    }
    await trimMessages();
    return loaded;
  }).catch(error=>{ unavailable=true; warn('message storage could not be opened: '+String(error?.code??error?.name??'error')); return []; });
  const ready=async()=>{ await opening; if(unavailable||!table) throw new MessageError('MESSAGES_UNAVAILABLE','lightweight message storage is unavailable'); };

  // Archive state is advisory safety metadata only. It never requires workspace membership or a project path.
  const archivedIds=()=>{ try{ const value=ctx.workspaceRegistry?.archivedSessionIds; return Array.isArray(value)?value:[]; }catch{ return []; } };
  const archived=id=>archivedIds().includes(id);
  const listSessions=async signal=>{ const listed=await ctx.sessionController.list({},signal||new AbortController().signal); return Array.isArray(listed?.items)?listed.items:[]; };
  const rowOf=(listed,id)=>listed.find(item=>item?.sessionId===id);
  const isArchivedRow=(row,id)=>archived(id)||row?.archived===true;
  const assertCaller=async(caller,signal)=>{
    const listed=await listSessions(signal); const row=rowOf(listed,caller);
    if(!row){ if(archived(caller)) throw new MessageError('SESSION_ARCHIVED','archived sessions cannot exchange new messages'); throw new MessageError('CALLER_NOT_AVAILABLE','the calling session is not visible in this Host'); }
    if(isArchivedRow(row,caller)) throw new MessageError('SESSION_ARCHIVED','archived sessions cannot exchange new messages');
    if(row.parentSessionId) throw new MessageError('CALLER_NOT_ORDINARY','subagent sessions cannot exchange lightweight messages');
    if(row.blank) throw new MessageError('CALLER_BLANK','the calling session has no conversation yet');
    return { row, listed };
  };
  const ordinaryTarget=async(caller,target,signal)=>{
    if(target===caller) throw new MessageError('SELF_MESSAGE','a session cannot send a lightweight message to itself');
    const { listed }=await assertCaller(caller,signal);
    const row=rowOf(listed,target);
    if(!row){ if(archived(target)) throw new MessageError('SESSION_ARCHIVED','archived sessions cannot exchange new messages'); throw new MessageError('TARGET_NOT_AVAILABLE','the target session is not visible in this Host'); }
    if(isArchivedRow(row,target)) throw new MessageError('SESSION_ARCHIVED','archived sessions cannot exchange new messages');
    if(row.parentSessionId) throw new MessageError('SUBAGENT_NOT_ALLOWED','subagent sessions are not independent message targets');
    if(row.blank) throw new MessageError('TARGET_BLANK','the target session has no conversation yet');
    return row;
  };
  const assertCallerExisting=async caller=>{ await assertCaller(caller); };
  const requireReader=async caller=>{
    const listed=await listSessions(); const row=rowOf(listed,caller);
    if(row?.parentSessionId) throw new MessageError('CALLER_NOT_ORDINARY','subagent sessions cannot read lightweight messages');
    if(!row&&!archived(caller)) throw new MessageError('CALLER_NOT_AVAILABLE','the session is not visible in this Host');
    return row;
  };

  const persist=async message=>{ await table.put(message.id,messageRecordSchema.parse(plain(message))); };
  const receipt=(message,reply=null)=>reply?{ message_id:reply.id, thread_id:message.id, batch_id:message.batchId??null, reply_to:message.id, delivery:plain(reply.delivery) }:{ message_id:message.id, thread_id:message.id, batch_id:message.batchId??null, delivery:plain(message.delivery) };
  const batchReceipts=records=>records.sort((a,b)=>(a.batchIndex??0)-(b.batchIndex??0)).map(message=>({ target:message.recipient, ...receipt(message), state:stateOf(message) }));
  const verifyDelivery=async(message,delivery,recipient,sender)=>{
    if((message.expectsReply||message.reply)&&message.expiresAt!==null&&Date.now()>=message.expiresAt) throw new MessageError('MESSAGE_EXPIRED','the delivery TTL expired before steering');
    const listed=await listSessions();
    for(const [id,role] of [[sender,'sender'],[recipient,'recipient']]){
      const row=rowOf(listed,id);
      if(isArchivedRow(row,id)) throw new MessageError('SESSION_ARCHIVED','a participant is archived');
      if(!row){ if(role==='sender') throw new MessageError('CALLER_NOT_AVAILABLE','the sending session is no longer visible in this Host'); throw new MessageError('TARGET_NOT_AVAILABLE','the target session is no longer visible in this Host'); }
      if(row.parentSessionId){ if(role==='sender') throw new MessageError('CALLER_NOT_ORDINARY','the sending session is no longer an ordinary session'); throw new MessageError('SUBAGENT_NOT_ALLOWED','the target is no longer an ordinary session'); }
      if(row.blank){ if(role==='sender') throw new MessageError('CALLER_BLANK','the sending session no longer has a conversation'); throw new MessageError('TARGET_BLANK','the target session no longer has a conversation'); }
      if(row.sessionId===undefined){ if(role==='sender') throw new MessageError('CALLER_NOT_AVAILABLE','the sending session is no longer visible in this Host'); throw new MessageError('TARGET_NOT_AVAILABLE','the target session is no longer visible in this Host'); }
    }
  };
  const retryFailed=async(message,delivery,text,recipient,sender)=>{
    const prior={ state:delivery.state,reason:delivery.reason,updatedAt:delivery.updatedAt };
    delivery.state='pending'; delivery.reason=null; delivery.updatedAt=Date.now();
    try{ await persist(message); }catch{ Object.assign(delivery,prior); return false; }
    await deliver(message,delivery,text,recipient,sender); return true;
  };
  const deliver=async(message,delivery,text,recipient,sender)=>{
    try{
      await verifyDelivery(message,delivery,recipient,sender);
      const found=await ctx.sessionController.resolveAgent(recipient); if('error' in found) throw found.error;
      await verifyDelivery(message,delivery,recipient,sender);
      // Last-moment synchronous fence after every await and immediately adjacent to official agent.steer: no further awaits below.
      if((message.expectsReply||message.reply)&&message.expiresAt!==null&&Date.now()>=message.expiresAt) throw new MessageError('MESSAGE_EXPIRED','the delivery TTL expired during the final asynchronous check');
      if(archived(sender)||archived(recipient)) throw new MessageError('SESSION_ARCHIVED','a participant was archived during the final asynchronous check');
      const wire=Object.freeze({ id:delivery.messageId, role:'user', content:Object.freeze([Object.freeze({ type:'text', text })]), source:Object.freeze({ kind:'agent-message', form:'relay', senderSessionId:sender }) });
      found.agent.steer(wire); delivery.state='queued'; delivery.reason=null; // queued is retained only as the compatible persisted receipt label; official steer submits next-step input immediately and wakes. It is absorbed at the next input boundary, not after turn end.
    }catch(error){ delivery.state='failed'; delivery.reason=typeof error?.code==='string'?error.code.slice(0,80):'delivery-failed'; if(delivery.reason==='delivery-failed') warn('could not deliver a lightweight message'); }
    delivery.updatedAt=Date.now(); try{ await persist(message); }catch{ warn('a message receipt could not be persisted'); } return delivery;
  };
  const recentCount=(actor,target,now)=>{ const cutoff=now-MESSAGE_LIMITS.RATE_WINDOW_MS; let count=0; for(const message of messages.values()){ if(message.sender===actor&&message.recipient===target&&message.createdAt>cutoff) count++; if(message.reply&&message.reply.sender===actor&&message.reply.recipient===target&&message.reply.createdAt>cutoff) count++; } return count; };
  const enforceLoops=(caller,target,expectsReply,now)=>{ if(!expectsReply) return; const awaiting=[...messages.values()].filter(message=>message.expectsReply&&!message.reply&&message.expiresAt>now); if(awaiting.some(message=>message.sender===caller&&message.recipient===target)) throw new MessageError('MESSAGE_PENDING_PAIR','an earlier request to this session is still awaiting its reply'); if(awaiting.some(message=>message.sender===target&&message.recipient===caller)) throw new MessageError('MESSAGE_REPLY_REQUIRED','reply to the pending request from this session before starting another request to it'); if(awaiting.filter(message=>message.sender===caller).length>=MESSAGE_LIMITS.MAX_AWAITING_PER_SENDER) throw new MessageError('MESSAGE_LIMIT','too many lightweight requests are awaiting replies; finish or wait for expiry first'); };
  const rootReplay=async(caller,input,fp)=>{
    const roots=[...messages.values()].filter(message=>message.sender===caller&&message.requestId===input.request_id); const replies=[...messages.values()].filter(message=>message.reply?.sender===caller&&message.reply.requestId===input.request_id);
    if(!roots.length&&!replies.length) return null;
    if(input.reply_to!==null){ if(replies.length!==1||roots.length||replies[0].id!==input.reply_to||replies[0].reply.fingerprint!==fp) throw new MessageError('REQUEST_ID_CONFLICT','this request_id was already used for different message content'); const parent=replies[0]; await assertCallerExisting(caller); const reply=parent.reply; let retried=false; if(reply.delivery.state==='failed') retried=await retryFailed(parent,reply.delivery,replyText(parent),reply.recipient,reply.sender); return { ...receipt(parent,reply), deduplicated:true, retried, state:'answered' }; }
    if(input.multi){ const expected=[...input.targets].sort(), actual=roots.map(message=>message.recipient).sort(), batchId=roots[0].batchId; if(replies.length||!batchId||roots.length>input.targets.length||roots.some(message=>message.fingerprint!==fp||message.batchId!==batchId)||new Set(actual).size!==actual.length||actual.some(target=>!expected.includes(target))) throw new MessageError('REQUEST_ID_CONFLICT','this request_id was already used for different message content or recipients'); await assertCallerExisting(caller); const added=[]; for(const [index,target] of [...input.targets].sort().entries()){ let message=roots.find(item=>item.recipient===target); if(!message){ await ordinaryTarget(caller,target,new AbortController().signal); message=createMessage({ id:newId('msg'),messageId:randomUUID(),sender:caller,recipient:target,input,now:Date.now(),batch:{ id:batchId,size:input.targets.length,index } }); await persist(message); messages.set(message.id,message); added.push(message.id); roots.push(message); await deliver(message,message.delivery,rootText(message),message.recipient,caller); continue; } if(message.delivery.state==='failed') await retryFailed(message,message.delivery,rootText(message),message.recipient,caller); else if(message.delivery.state==='pending') await deliver(message,message.delivery,rootText(message),message.recipient,caller); } if(added.length) await trimMessages(new Set(added)); const rows=batchReceipts(roots).map(row=>({ ...row,deduplicated:true })); return { batch_id:batchId, messages:rows, partial:rows.some(row=>!['queued','consumed'].includes(row.delivery.state)), deduplicated:true }; }
    if(replies.length||roots.length!==1||roots[0].fingerprint!==fp||input.target!==roots[0].recipient) throw new MessageError('REQUEST_ID_CONFLICT','this request_id was already used for different message content'); const message=roots[0]; await assertCallerExisting(caller); let retried=false; if(message.delivery.state==='failed') retried=await retryFailed(message,message.delivery,rootText(message),message.recipient,caller); return { ...receipt(message), deduplicated:true, retried, state:stateOf(message) };
  };
  const tools=[];
  tools.push(tool('omni_message_send',
    'Send a lightweight message to any ordinary session window in this local DSH profile, with no task/ticket, roles, acceptance or publish flow and no per-project authorization switch. Installed and enabled means available: recipients may belong to any project, workspace or directory. Single target supports ordinary info or one open expects_reply request answered once with reply_to; only the addressed recipient may reply and replies cannot request replies. targets is a notification-only fan-out (2..20 recipients): each gets a private per-recipient copy and receipt, recipients cannot see other recipients, and replaying the same request_id retries only failed copies without resending queued/consumed/succeeded ones. Writes recheck both sessions are ordinary, unarchived and expiry after resolve and immediately before followup.',
    { type:'object', additionalProperties:false, properties:{ target:{ type:'string', description:'Single recipient session_id in this local DSH profile; any project or workspace is allowed.' }, targets:{ type:'array', items:{ type:'string' }, minItems:2, maxItems:MESSAGE_LIMITS.MAX_RECIPIENTS, description:'Two to twenty distinct ordinary recipients for a notification-only fan-out; mutually exclusive with target, reply_to and expects_reply.' }, request_id:{ type:'string', description:'Unique idempotency key per sender; identical retry reuses original copies and retries only failed deliveries.' }, body:{ type:'string' }, reply_to:{ type:'string' }, expects_reply:{ type:'boolean' }, ttl_seconds:{ type:'integer', minimum:MESSAGE_LIMITS.MIN_TTL_SECONDS, maximum:MESSAGE_LIMITS.MAX_TTL_SECONDS } }, required:['request_id','body'] },
    async(args,exec)=>{
      const input=normalizeMessageSend(args),caller=actorOf(exec),fp=messageFingerprint(input);
      return serial(async()=>{
        await ready(); const replay=await rootReplay(caller,input,fp); if(replay) return replay;
        const now=Date.now();
        if(input.multi){
          for(const target of input.targets){ await ordinaryTarget(caller,target,exec.signal); if(recentCount(caller,target,now)>=MESSAGE_LIMITS.MAX_SENDS_PER_PAIR) throw new MessageError('MESSAGE_RATE_LIMIT','too many lightweight messages to this session in the current window'); }
          const batch={ id:newId('batch'), size:input.targets.length }, ordered=[...input.targets].sort(), records=ordered.map((recipient,index)=>createMessage({ id:newId('msg'), messageId:randomUUID(), sender:caller, recipient, input, now, batch:{ ...batch,index } }));
          for(const message of records){ await persist(message); messages.set(message.id,message); }
          await trimMessages(new Set(records.map(message=>message.id)));
          for(const message of records){ await deliver(message,message.delivery,rootText(message),message.recipient,caller); }
          const rows=batchReceipts(records).map(row=>({ ...row,deduplicated:false })); return { batch_id:batch.id, messages:rows, partial:rows.some(row=>row.delivery.state==='failed'), deduplicated:false };
        }
        if(input.reply_to!==null){ const parent=messages.get(input.reply_to); if(!parent) throw new MessageError('MESSAGE_NOT_FOUND','no such lightweight message to reply to'); if(!parent.expectsReply||parent.replyTo!==null) throw new MessageError('NOT_REPLYABLE','this message does not accept a reply'); if(parent.recipient!==caller) throw new MessageError('FORBIDDEN_ACTION','only the addressed recipient can reply to this request'); if(input.target!==parent.sender) throw new MessageError('TARGET_MISMATCH','a reply must target the original sender'); if(parent.reply) throw new MessageError('ALREADY_ANSWERED','this request already has its single terminal reply'); if(parent.expiresAt<=now) throw new MessageError('MESSAGE_EXPIRED','this request has expired and cannot be answered'); await ordinaryTarget(caller,input.target,exec.signal); const next=plain(parent); next.reply={ id:newId('reply'),sender:caller,recipient:parent.sender,requestId:input.request_id,fingerprint:fp,body:input.body,createdAt:now,delivery:{ messageId:randomUUID(),state:'pending',createdAt:now,updatedAt:now,turn:null,reason:null } }; next.updatedAt=now; await persist(next); messages.set(next.id,next); await trimMessages(new Set([next.id])); await deliver(next,next.reply.delivery,replyText(next),next.reply.recipient,caller); return { ...receipt(next,next.reply),deduplicated:false,state:'answered' }; }
        await ordinaryTarget(caller,input.target,exec.signal); if(recentCount(caller,input.target,now)>=MESSAGE_LIMITS.MAX_SENDS_PER_PAIR) throw new MessageError('MESSAGE_RATE_LIMIT','too many lightweight messages to this session in the current window'); enforceLoops(caller,input.target,input.expects_reply,now); const message=createMessage({ id:newId('msg'),messageId:randomUUID(),sender:caller,recipient:input.target,input,now }); await persist(message); messages.set(message.id,message); await trimMessages(new Set([message.id])); await deliver(message,message.delivery,rootText(message),message.recipient,caller); return { ...receipt(message),deduplicated:false,state:stateOf(message) };
      });
    }));
  tools.push(tool('omni_message_watch',
    'Read lightweight messages/receipts you sent or received in this local DSH profile, across any project or workspace. message_id returns one message only for its participants; batch_id lets a sender query all per-recipient copies and receipts, while a recipient sees only its own copy; thread_id filters. No other session can enumerate or read messages it did not participate in. Reads remain available for recorded history. Delivery consumed and request answered never mean work completed, accepted or published.',
    { type:'object', additionalProperties:false, properties:{ message_id:{ type:'string' }, thread_id:{ type:'string' }, batch_id:{ type:'string' } } },
    async(args,exec)=>{
      const caller=actorOf(exec),input=args&&typeof args==='object'&&!Array.isArray(args)?args:{}; for(const key of ['message_id','thread_id','batch_id']) if(input[key]!==undefined&&(typeof input[key]!=='string'||!input[key].trim())) throw new MessageError('INVALID_ARGS',key+' must be a non-empty string');
      await ready(); await requireReader(caller);
      const visible=message=>message.sender===caller||message.recipient===caller;
      if(input.message_id!==undefined){ const message=[...messages.values()].find(item=>item.id===input.message_id||item.reply?.id===input.message_id); if(!message||!visible(message)) throw new MessageError('MESSAGE_NOT_FOUND','no such lightweight message for this session'); return { message:plain(publicMessage(message)) }; }
      const rows=[...messages.values()].filter(message=>visible(message)&&(!input.thread_id||message.threadId===input.thread_id)&&(!input.batch_id||message.batchId===input.batch_id)).sort((a,b)=>b.updatedAt-a.updatedAt).map(message=>plain(publicMessage(message))); return { messages:rows };
    }));
  for(const definition of tools) ctx.tools.register(definition);
  const turns=new Map();
  ctx.on('session/event',(session,event)=>{ const recipientId=session.id; if(stopped||!['user/message','turn/start','turn/end'].includes(event?.type)) return; void serial(async()=>{ await ready(); if(event.type==='turn/start') turns.set(recipientId,event.data?.turn); if(event.type==='turn/end'&&turns.get(recipientId)===event.data?.turn) turns.delete(recipientId); if(event.type!=='user/message'||typeof event.data?.id!=='string') return; for(const current of [...messages.values()]){ let changed=false,next=null; for(const [delivery,recipient,isReply] of [[current.delivery,current.recipient,false],[current.reply?.delivery,current.reply?.recipient,true]]){ if(!delivery||recipient!==recipientId||delivery.messageId!==event.data.id||delivery.state==='consumed') continue; next??=plain(current); const target=isReply?next.reply.delivery:next.delivery; target.state='consumed'; target.reason=null; target.turn=event.data.turn??turns.get(recipientId)??null; target.updatedAt=Date.now(); changed=true; } if(changed){ await persist(next); messages.set(next.id,next); } } }).catch(()=>warn('could not save lightweight message receipt')); });
  ctx.effect(()=>async()=>{ stopped=true; await opening; await tail.catch(()=>{}); await domain?.close(); },'lanverse-omni: lightweight message store');
}
