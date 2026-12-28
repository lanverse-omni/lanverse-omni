// Pure Lanverse Omni lightweight-message validation and public projection. No task/report/review semantics.
// v2 records are profile-local: there is no per-project authorization or project binding.
export const MESSAGES_VERSION = 2;
export const MESSAGE_LIMITS = Object.freeze({ requestId:200, target:200, body:8000, MAX_RECIPIENTS:20, DEFAULT_TTL_SECONDS:3600, MIN_TTL_SECONDS:30, MAX_TTL_SECONDS:604800, RATE_WINDOW_MS:60000, MAX_SENDS_PER_PAIR:12, MAX_AWAITING_PER_SENDER:8 });
export class MessageError extends Error { constructor(code,message,details={}) { super(message); this.name='MessageError'; this.code=code; this.details=details; } }
const fail=(code,message,details)=>{ throw new MessageError(code,message,details); };
const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const clean=(value,name,max,required=true)=>{ if(typeof value!=='string') fail('INVALID_ARGS',name+' must be a string'); const text=value.trim(); if(required&&!text) fail('INVALID_ARGS',name+' must not be blank'); if(text.length>max) fail('INVALID_ARGS',name+' exceeds '+max+' characters'); return text; };
export function normalizeMessageSend(args) {
  if (!record(args)) fail('INVALID_ARGS','arguments must be an object');
  const request_id=clean(args.request_id,'request_id',MESSAGE_LIMITS.requestId);
  const hasTarget=args.target!==undefined, hasTargets=args.targets!==undefined;
  if (hasTarget===hasTargets) fail('INVALID_ARGS','provide exactly one of target (single) or targets (multi-recipient notification)');
  let multi=false, targets;
  if (hasTargets) {
    if (!Array.isArray(args.targets)||args.targets.length<2||args.targets.length>MESSAGE_LIMITS.MAX_RECIPIENTS) fail('INVALID_ARGS','targets must list 2 to '+MESSAGE_LIMITS.MAX_RECIPIENTS+' recipient session ids');
    targets=args.targets.map((value,index)=>clean(value,'targets['+index+']',MESSAGE_LIMITS.target));
    if (new Set(targets).size!==targets.length) fail('INVALID_ARGS','targets must not contain duplicates');
    if (args.reply_to!==undefined||args.expects_reply===true) fail('INVALID_ARGS','multi-recipient messages are notifications only: expects_reply and reply_to are unavailable');
    multi=true;
  } else targets=[clean(args.target,'target',MESSAGE_LIMITS.target)];
  const body=clean(args.body,'body',MESSAGE_LIMITS.body);
  const reply_to=args.reply_to===undefined?null:clean(args.reply_to,'reply_to',MESSAGE_LIMITS.target);
  if (args.expects_reply!==undefined&&typeof args.expects_reply!=='boolean') fail('INVALID_ARGS','expects_reply must be a boolean');
  const expects_reply=args.expects_reply??false;
  if (reply_to!==null&&expects_reply) fail('INVALID_ARGS','a reply cannot request another reply; start a new message instead');
  const ttl_seconds=args.ttl_seconds??MESSAGE_LIMITS.DEFAULT_TTL_SECONDS;
  if (!Number.isSafeInteger(ttl_seconds)||ttl_seconds<MESSAGE_LIMITS.MIN_TTL_SECONDS||ttl_seconds>MESSAGE_LIMITS.MAX_TTL_SECONDS) fail('INVALID_ARGS','ttl_seconds must be an integer from '+MESSAGE_LIMITS.MIN_TTL_SECONDS+' to '+MESSAGE_LIMITS.MAX_TTL_SECONDS);
  return { request_id, target:multi?null:targets[0], targets, multi, body, reply_to, expects_reply, ttl_seconds };
}
export function messageFingerprint(input) {
  const key=input.multi?[...input.targets].sort():input.target;
  return JSON.stringify(['message',input.reply_to===null?'root':'reply',input.multi?'multi':'single',key,input.body,input.reply_to,input.expects_reply,input.ttl_seconds]);
}
export function createMessage({ id, messageId, sender, recipient, input, now, batch=null }) {
  const reply=input.reply_to!==null;
  return { version:MESSAGES_VERSION, id, threadId:id, batchId:batch?.id??null, batchSize:batch?.size??null, batchIndex:batch?.index??null,
    sender, recipient, requestId:input.request_id, fingerprint:messageFingerprint(input), body:input.body, expectsReply:reply?false:input.expects_reply,
    replyTo:input.reply_to, createdAt:now, updatedAt:now, expiresAt:reply||!input.expects_reply?null:now+input.ttl_seconds*1000,
    delivery:{ messageId, state:'pending', createdAt:now, updatedAt:now, turn:null, reason:null }, reply:null };
}
export function stateOf(message,now=Date.now()) { if(message.reply) return 'answered'; if(message.expectsReply) return message.expiresAt<=now?'expired':'awaiting_reply'; return 'sent'; }
export function publicMessage(message,now=Date.now()) {
  return { message_id:message.id, thread_id:message.threadId, batch_id:message.batchId??null, sender:message.sender, recipient:message.recipient,
    body:message.body, reply_to:message.replyTo, expects_reply:message.expectsReply, state:stateOf(message,now), created_at:message.createdAt, updated_at:message.updatedAt, expires_at:message.expiresAt,
    delivery:{ ...message.delivery }, reply:message.reply?{ message_id:message.reply.id, reply_to:message.id, sender:message.reply.sender, recipient:message.reply.recipient, body:message.reply.body, created_at:message.reply.createdAt, delivery:{ ...message.reply.delivery } }:null };
}
export function hydrateMessage(value) { if(value.replyTo!==null) value.threadId=value.replyTo; return value; }
const validState=state=>['pending','queued','consumed','failed','unknown','reconcile'].includes(state);
export const messageRecordSchema={ parse(value){
  if(!record(value)||(value.version!==1&&value.version!==MESSAGES_VERSION)||typeof value.id!=='string'||typeof value.threadId!=='string'||typeof value.sender!=='string'||typeof value.recipient!=='string'||
      (value.version===1&&(typeof value.project?.workspace_id!=='string'||typeof value.project?.root!=='string'))||typeof value.body!=='string'||typeof value.expectsReply!=='boolean'||
      !(value.replyTo===null||typeof value.replyTo==='string')||!Number.isSafeInteger(value.createdAt)||!(value.expiresAt===null||Number.isSafeInteger(value.expiresAt))||
      !(value.batchId===undefined||value.batchId===null||typeof value.batchId==='string')||!record(value.delivery)||!validState(value.delivery.state)||typeof value.delivery.messageId!=='string'||
      !(value.reply===null||(record(value.reply)&&typeof value.reply.id==='string'&&typeof value.reply.body==='string'&&record(value.reply.delivery)&&validState(value.reply.delivery.state)))) throw new TypeError('invalid Lanverse Omni lightweight message record');
  if(value.version!==MESSAGES_VERSION){ const { project:_legacyProject, ...rest }=value; return { ...rest, version:MESSAGES_VERSION }; }
  return value;
} };
