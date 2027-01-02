import { realpath, stat } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import { workspaceMainDirectory, workspaceDirectories } from '../../workspace-compat.js';
import { observe, recover, advance } from './recovery.js';
import { randomUUID } from 'node:crypto';
import {
  COLLAB_RETENTION, CollabError, hydrate, TERMINAL, UPDATE_KINDS, appendDeliveryEvent, applyUpdate, assignmentFingerprint,
  createTask, newDelivery, normalizeAssign, normalizeUpdate, publicTask, taskRecordSchema, updateFingerprint,
  trimRequests,
} from './protocol.js';

export const COLLAB_TASKS_PATH = '/api/dsh-omni/collaboration/tasks';
const DOMAIN = { name:'lanverse_collab', version:1, layout:'per-record', tables:{ tasks:{ valueSchema:taskRecordSchema } } };
const WATCH_MAX_MS = 30_000;
const newId = prefix => prefix + '-' + randomUUID();
const plain = value => structuredClone(value);

function tool(name, description, parameters, execute) {
  return { name, description, host:'independent', parameters,
    output:{ schema:{ type:'object', additionalProperties:true }, render:(_args, value) => [{ type:'text', text:JSON.stringify(value) }] },
    execute };
}

function actorOf(exec) {
  const id = exec?.agent?.id;
  if (typeof id !== 'string' || !id) throw new CollabError('CALLER_UNAVAILABLE', 'this tool requires a calling session');
  return id;
}

function notificationText(task, event, recipient) {
  const header = '[Lanverse Omni 协作任务 ' + task.id + ' · rev ' + event.rev + ']';
  const reply = '请只通过 omni_task_update 回复本任务，并带上 task_id、当前 expected_rev 和新的 request_id。';
  const title = event.actor;
  if (event.kind === 'revise') return [header, '范围已修订，停止沿旧版工作。原因：' + event.data.body,
    '范围：' + task.scope, '验收：' + JSON.stringify(task.acceptance),
    '先用 kind=ack_scope，scope_version=' + task.scopeVersion + ' 确认，再用同版本 report.scope_version 报告。' + reply].join('\n');
  if (event.kind === 'report') {
    const report = event.data.report;
    return [header, '执行方 ' + title + ' 提交了报告 ' + report.report_id + '（' + report.outcome + '）：', event.data.body,
      report.candidate ? '候选版本：' + report.candidate : '', report.unverified?.length ? '未验证项：' + report.unverified.join('；') : '',
      '证据：', ...event.data.evidence.map((item, index) => (index + 1) + '. ' + item),
      '你仍是发起方，报告不等于验收。核对证据与候选后，用 kind="approve" 验收，或用 kind="request_changes" 说明缺什么；' +
      '技术验收不授权发布。仅完整且无未验证项可验收，review={report_id,scope_version:' + task.scopeVersion + ',checks:[{criterion:1,evidence:1,passed:true,finding:"核验意见"}]}，逐项核验：' + JSON.stringify(task.acceptance) + '。' + reply].filter(Boolean).join('\n');
  }
  if (event.kind === 'question') return [header, '执行方 ' + title + ' 提问：', event.data.body,
    '这是需要答复的阻塞。请发起方用 kind="answer"，reply_to 填 "' + event.event_id + '"，在 body 中答复。答复不会扩大原范围；' + reply].join('\n');
  if (event.kind === 'blocked') return [header, '执行方 ' + title + ' 报告阻塞：', event.data.body,
    '请发起方用 kind="answer"，reply_to 填 "' + event.event_id + '"，答复如何继续或缩小范围；如需终止用 kind="cancel"。' + reply].join('\n');
  if (event.kind === 'answer') return [header, '发起方 ' + title + ' 回答了 ' + event.data.reply_to + '：', event.data.body,
    '当前范围版本 ' + task.scopeVersion + '，请执行方沿原任务继续；用 kind="progress"、question、blocked 或 report 更新。未获明确扩大授权时保持原范围。' + reply].join('\n');
  if (event.kind === 'request_changes') return [header, '发起方 ' + title + ' 要求补证或修改：', event.data.body,
    '当前范围版本 ' + task.scopeVersion + '，旧报告保留，不得覆盖。请完成补充后用 kind="report" 提交新的 report_id 和证据。' + reply].join('\n');
  if (event.kind === 'cancel') return [header, '发起方 ' + title + ' 取消了这项任务。', event.data.body || '未给出原因。',
    '在安全点停止本任务，不要开始新的相关工作，也不要回滚已经发生的外部动作。本任务已关闭，直接向用户说明已完成与未完成项。'].join('\n');
  if (event.kind === 'decline') return [header, '执行方 ' + title + ' 拒绝或无法承接此任务：', event.data.body,
    '请发起方查看原因并决定是否改派新任务；本任务保持 declined，不会自动重试。'].join('\n');
  return header;
}
function assignmentText(task) {
  return ['[Lanverse Omni 协作任务 ' + task.id + ' · rev 1]',
    '会话 ' + task.initiator + ' 通过宿主向本会话委派了一项任务。宿主已保存来源、范围和验收条件；任务号是稳定 ID。',
    '项目：' + JSON.stringify(task.project) + '，范围版本 1。基线（发起方声明）：' + (task.baseline ?? '未指定') + '。核对实际工作目录，不匹配即停止并反馈。',
    '目标：' + task.goal, '范围：' + task.scope, '验收条件：', ...task.acceptance.map((item, index) => (index + 1) + '. ' + item),
    '先用 omni_task_watch 核对任务仍为 queued；如已取消则停止。接单时调用 omni_task_update：task_id="' + task.id + '"，expected_rev=1，request_id 取新的唯一值，kind="claim" 接单（或 kind="decline" 说明不能承接的原因）。',
    '执行中：progress 报进度、question 向发起方提问、blocked 报阻塞。完成时只用 kind="report" 交报告：body 为摘要，evidence 为至少一条可核对的证据，report={report_id,scope_version:1,outcome,candidate?,unverified?}。',
    '报告不等于验收；只有发起方的 approve 才会让任务变为 accepted。不要自行把任务转派给第三个会话，也不要绕过 omni_task_update 回报。'].join('\n');
}

export function mountCollab(ctx) {
  // Structured cross-window collaboration is a built-in profile-local capability. There is no owner toggle or per-project switch.
  const tasks = new Map();
  const waiters = new Map();
  let domain, table, stopped = false, unavailable = false, opening;
  let tail = Promise.resolve();
  const serial = operation => {
    const result = tail.catch(() => {}).then(operation);
    tail = result.catch(() => {});
    return result;
  };
  const warn = message => { try { ctx.logger?.warn?.('lanverse-collab: ' + message); } catch {} };
  const deleteTaskRecords = async ids => {
    if (!ids.length) return;
    try {
      if (typeof table?.deleteMany === 'function') await table.deleteMany(ids);
      else if (typeof table?.delete === 'function') { for (const id of ids) await table.delete(id); }
    } catch { warn('could not delete evicted task records'); }
    for (const id of ids) tasks.delete(id);
  };
  // Only terminal tasks are archived out of memory/disk; non-terminal tasks and tasks being watched stay.
  const trimTasks = async keepIds => {
    if (tasks.size <= COLLAB_RETENTION.maxTasks) return;
    const candidates = [...tasks.values()]
      .filter(task => TERMINAL.has(task.status) && !waiters.has(task.id) && !(keepIds && keepIds.has(task.id)))
      .sort((a, b) => (a.updatedAt || 0) - (b.updatedAt || 0) || (a.createdAt || 0) - (b.createdAt || 0) || String(a.id).localeCompare(String(b.id)));
    let remaining = tasks.size;
    const evict = [];
    for (const task of candidates) { if (remaining <= COLLAB_RETENTION.maxTasks) break; evict.push(task.id); remaining--; }
    await deleteTaskRecords(evict);
  };
  opening = Promise.resolve().then(async () => {
    const opened = await ctx.storageDomain.open(DOMAIN);
    if (stopped) { await opened.close(); return; }
    domain = opened;
    table = domain.table('tasks');
    const pages = new Map();
    const history = id => {
      if (!pages.has(id)) pages.set(id, Promise.resolve().then(async () => {
        if (typeof ctx.sessionController?.events !== 'function') return [];
        const page = await ctx.sessionController.events({ address:{ kind:'session', sessionId:id }, maxMessages:48 }, AbortSignal.timeout(5000));
        return page.records;
      }).catch(() => []));
      return pages.get(id);
    };
    for (const [key, raw] of table.entries()) {
      try {
        const task = hydrate(taskRecordSchema.parse(plain(raw)));
        if (task.id !== key) continue;
        const requestCountBefore = raw && typeof raw.requests === 'object' && raw.requests !== null ? Object.keys(raw.requests).length : 0;
        const changed = await recover(task, history);
        tasks.set(key, task);
        if (changed || requestCountBefore > COLLAB_RETENTION.maxRequests) await table.put(key, plain(task));
      } catch { warn('ignored an invalid stored task record'); }
    }
    await trimTasks();
  }).catch(error => { unavailable = true; warn('task storage could not be opened: ' + String(error?.code ?? error?.name ?? 'error')); });
  const ready = async () => { await opening; if (unavailable || !table) throw new CollabError('COLLAB_UNAVAILABLE', 'collaboration task storage is unavailable'); };
  const requireEnabled = () => { if (stopped) throw new CollabError('COLLAB_UNAVAILABLE', 'collaboration task storage is unavailable'); };

  const workspaceOf = id => {
    for (const workspace of ctx.workspaceRegistry.list()) if (workspace.sessionIds.includes(id)) return workspace;
    return undefined;
  };
  const projectOf = workspace => ({ workspace_id:workspace.id, name:workspace.title, root:workspaceMainDirectory(ctx, workspace) });
  const checkRoot = async (workspace, ids, listed, pinned) => {
    const mismatch = () => { throw new CollabError('PROJECT_MISMATCH', 'Stop work: session cwd or workspace differs from the assignment. Restore the original workspace, or cancel and reassign.'); };
    const root = workspaceMainDirectory(ctx, workspace);
    if (!workspace?.id || !root || !isAbsolute(root) || (pinned && (pinned.workspace_id !== workspace.id || pinned.root !== root))) mismatch();
    try {
      if (await realpath(root) !== root || !(await stat(root)).isDirectory()) mismatch();
      const allowed = new Set([root]);
      for (const directory of workspaceDirectories(ctx, workspace)) { try { if (typeof directory === 'string' && isAbsolute(directory)) allowed.add(await realpath(directory)); } catch {} }
      for (const id of ids) {
        const row = listed.items.find(s => s.sessionId === id);
        if (!row?.cwd || !isAbsolute(row.cwd) || row.parentSessionId || workspaceOf(id)?.id !== workspace.id) mismatch();
        if (!allowed.has(await realpath(row.cwd))) mismatch();
      }
    } catch { mismatch(); }
    return projectOf(workspace);
  };
  const archived = id => ctx.workspaceRegistry.archivedSessionIds.includes(id);
  const ordinaryTarget = async (caller, target, signal) => {
    if (target === caller) throw new CollabError('SELF_DELEGATION', 'a session cannot assign a task to itself');
    if (archived(caller) || archived(target)) throw new CollabError('SESSION_ARCHIVED', 'archived sessions cannot participate in new tasks');
    const own = workspaceOf(caller), other = workspaceOf(target);
    if (!own) throw new CollabError('NO_WORKSPACE', 'the calling session must belong to a workspace');
    if (!other || other.id !== own.id) throw new CollabError('CROSS_WORKSPACE', 'the target must be an ordinary session in the same workspace as the caller');
    const listed = await ctx.sessionController.list({}, signal);
    const summary = listed.items.find(item => item.sessionId === target);
    if (!summary) throw new CollabError('TARGET_NOT_AVAILABLE', 'the target session is not visible in this Host');
    if (summary.parentSessionId) throw new CollabError('SUBAGENT_NOT_ALLOWED', 'subagent sessions are not independent delegation targets');
    if (summary.blank) throw new CollabError('TARGET_BLANK', 'the target session has no conversation yet');
    return checkRoot(own, [caller, target], listed);
  };

  const notifyWaiters = taskId => {
    const set = waiters.get(taskId);
    if (!set) return;
    waiters.delete(taskId);
    for (const finish of [...set]) finish();
  };

  const persist = async task => { await table.put(task.id, taskRecordSchema.parse(plain(task))); };
  const deliver = async (task, delivery, text, sender) => {
    const now = Date.now();
    try {
      if (archived(delivery.to)) throw new CollabError('SESSION_ARCHIVED', 'recipient is archived');
      const found = await ctx.sessionController.resolveAgent(delivery.to);
      if ('error' in found) throw found.error;
      if (archived(delivery.to)) throw new CollabError('SESSION_ARCHIVED', 'recipient is archived');
      const message = Object.freeze({ id:delivery.messageId, role:'user', content:Object.freeze([Object.freeze({ type:'text', text })]),
        source:Object.freeze({ kind:'agent-message', form:'relay', senderSessionId:sender }) });
      found.agent.steer(message); // Official next-step input: started step continues; absorbed at the next input boundary while turn may still be running.
      delivery.state = 'queued'; delivery.reason = null;
    } catch (error) {
      delivery.state = 'failed';
      delivery.reason = typeof error?.code === 'string' ? error.code.slice(0, 80) : 'delivery-failed';
      if (delivery.reason === 'delivery-failed') warn('could not deliver a task notification');
    }
    delivery.updatedAt = Date.now();
    appendDeliveryEvent(task, delivery, { now:delivery.updatedAt, eventId:newId('dlv'), sender });
    try { await persist(task); } catch { warn('a delivery receipt could not be persisted'); }
    notifyWaiters(task.id);
    return delivery;
  };

  const tools = [];
  tools.push(tool('omni_session_targets',
    'List ordinary, unarchived sessions in your current workspace that this Host allows you to delegate to. Read-only: never wakes a session. Use the returned session_id (not a title) as a target. Call this before omni_task_assign when the user refers to a role such as planner, developer or release.',
    { type:'object', additionalProperties:false, properties:{} },
    async (_args, exec) => {
      const caller = actorOf(exec);
      await ready();
      const workspace = workspaceOf(caller);
      if (!workspace) throw new CollabError('NO_WORKSPACE', 'the calling session must belong to a workspace');
      const listed = await ctx.sessionController.list({}, exec.signal);
      const byId = new Map(listed.items.map(item => [item.sessionId, item]));
      const ids = workspace.sessionIds.filter(id => id !== caller && !archived(id) && byId.has(id) && !byId.get(id).blank && !byId.get(id).parentSessionId);
      const titles = new Map();
      if (ids.length) {
        try {
          const signal = AbortSignal.any([exec.signal, AbortSignal.timeout(1500)]);
          const results = await ctx.sessionQuery.readTitleSnapshots(ids, signal);
          ids.forEach((id, index) => {
            const value = results[index];
            if (value?.status === 'fulfilled' && value.value.session.id === id) titles.set(id, value.value.title?.title?.trim() || null);
          });
        } catch { /* titles are best-effort; IDs and states remain usable */ }
      }
      return { workspace:projectOf(workspace), self:{ session_id:caller, project:workspace.title }, targets:ids.map(id => {
        const item = byId.get(id), title = titles.get(id) ?? null;
        const role = title?.includes('|') ? title.split('|').pop().trim().slice(0, 60) || null : null;
        return { session_id:id, title, role, project:workspace.title, state:item.running ? 'running' : 'idle' };
      }) };
    }));

  tools.push(tool('omni_task_assign',
    'Delegate a structured task from the calling session to another ordinary session in the same workspace and wake it through the Host inbox. Use only when the user authorized delegating this work to that target. The Host binds the initiator from the calling agent. A busy target receives the assignment through official steer at the next input boundary, while its already-started step continues and without waiting for the whole turn to end. Reusing request_id with identical content returns the original task; the same key with different content is rejected. Returns rev=1 and a delivery receipt; a queued receipt is not acceptance, which the executor records with kind="claim".',
    { type:'object', additionalProperties:false, properties:{
      target:{ type:'string', description:'Target session_id from omni_session_targets.' },
      request_id:{ type:'string', description:'Unique idempotency key chosen by the caller; reuse only to retry the same assignment.' },
      baseline:{ type:'string', description:'Optional version or commit declared by the initiator; not verified by the Host.' },
      goal:{ type:'string', description:'What outcome the executor must achieve.' },
      scope:{ type:'string', description:'What the executor may do, including explicit limits.' },
      acceptance:{ type:'array', items:{ type:'string' }, description:'Concrete, checkable acceptance conditions.' },
    }, required:['target','request_id','goal','scope','acceptance'] },
    async (args, exec) => {
      const input = normalizeAssign(args), caller = actorOf(exec), fingerprint = assignmentFingerprint(input);
      return serial(async () => {
        await ready(); requireEnabled();
        const existing = [...tasks.values()].find(task => task.initiator === caller && task.originRequestId === input.request_id);
        if (existing) {
          if (assignmentFingerprint({ target:existing.executor, goal:existing.goal, scope:existing.scopeHistory[0].scope, acceptance:existing.scopeHistory[0].acceptance, baseline:existing.baseline }) !== fingerprint) {
            throw new CollabError('REQUEST_ID_CONFLICT', 'this request_id was already used for a different assignment');
          }
          const first = Object.values(existing.deliveries).find(delivery => delivery.notificationEventId === existing.events[0].event_id);
          return { task_id:existing.id, rev:1, delivery:first ? plain(first) : { state:'unknown' } };
        }
        if ([...tasks.values()].some(task => task.executor === caller && !TERMINAL.has(task.status))) {
          throw new CollabError('AUTO_DELEGATION_BLOCKED', 'a session executing an open task cannot assign another task. Wait for acceptance, cancellation or decline; a pending report does not close the task; automatic re-delegation is not allowed.');
        }
        if (archived(caller)) throw new CollabError('SESSION_ARCHIVED', 'archived sessions cannot assign tasks');
        const project = await ordinaryTarget(caller, input.target, exec.signal);
        requireEnabled();
        const now = Date.now(), id = newId('task'), eventId = newId('evt'), messageId = randomUUID();
        const task = createTask({ id, initiator:caller, executor:input.target, input, now, eventId, project });
        const delivery = newDelivery({ messageId, eventId, from:caller, to:input.target, now });
        task.deliveries[messageId] = delivery;
        await persist(task); tasks.set(id, task); await trimTasks(new Set([id]));
        await deliver(task, delivery, assignmentText(task), caller);
        return { task_id:id, rev:1, delivery:plain(delivery) };
      });
    }));

  tools.push(tool('omni_task_update',
    'Update a collaboration task you participate in. Identity and role come from the calling session, never from arguments. Executor kinds: ack_scope (required after revise), claim (接单, required before other execution updates), decline, question, progress, blocked, report, note. Initiator kinds: revise (replaces scope and acceptance, supersedes any pending question or report), answer (requires reply_to of the pending question/blocked event_id), request_changes, approve (requires review of the latest complete report, one passing check with 1-based evidence index per criterion; never permission to publish), cancel, note. Every new call needs expected_rev equal to the current revision and a fresh request_id; retries reuse both. Reports require body, at least one evidence item and report={report_id,scope_version,outcome,candidate?,unverified?}. Questions, reports, answers, scope revisions, change requests, cancellations and declines notify the other party; progress, claim and notes are recorded without waking anyone. Waiting for an answer or reporting a result never counts as acceptance.',
    { type:'object', additionalProperties:false, properties:{
      task_id:{ type:'string' }, expected_rev:{ type:'integer', minimum:1 }, request_id:{ type:'string' },
      kind:{ type:'string', enum:[...UPDATE_KINDS] },
      body:{ type:'string', description:'Text for this update; for report, the summary.' },
      evidence:{ type:'array', items:{ type:'string' }, description:'Evidence references for a report; at least one is required for report.' },
      reply_to:{ type:'string', description:'event_id of the pending question or blocked event; required for answer.' },
      scope:{ type:'string', description:'revise: complete replacement scope, with reason in body.' },
      acceptance:{ type:'array', items:{ type:'string' }, description:'revise: complete replacement criteria.' },
      scope_version:{ type:'integer', minimum:1, description:'ack_scope: exact version adopted.' },
      review:{ type:'object', additionalProperties:false, description:'approve: verify latest completed report. Check each criterion once; indices start at 1. Not permission to publish.',
        properties:{ report_id:{ type:'string' }, scope_version:{ type:'integer', minimum:1 },
          checks:{ type:'array', items:{ type:'object', additionalProperties:false, properties:{ criterion:{ type:'integer', minimum:1 },
            evidence:{ type:'integer', minimum:1 }, passed:{ type:'boolean' }, finding:{ type:'string' } }, required:['criterion','evidence','passed','finding'] } } }, required:['report_id','scope_version','checks'] },
      report:{ type:'object', additionalProperties:false, description:'Required only for kind=report.', properties:{
        report_id:{ type:'string' }, scope_version:{ type:'integer', minimum:1 }, outcome:{ type:'string', enum:['completed','partial'] },
        candidate:{ type:'string' }, unverified:{ type:'array', items:{ type:'string' } },
      }, required:['report_id','scope_version','outcome'] },
    }, required:['task_id','expected_rev','request_id','kind'] },
    async (args, exec) => {
      const input = normalizeUpdate(args), caller = actorOf(exec), fingerprint = updateFingerprint(input);
      return serial(async () => {
        await ready(); requireEnabled();
        const current = tasks.get(input.task_id);
        if (!current) throw new CollabError('TASK_NOT_FOUND', 'no such collaboration task');
        if (caller !== current.initiator && caller !== current.executor) throw new CollabError('NOT_A_PARTICIPANT', 'only the initiator or executor may update this task');
        const key = caller + ':' + input.request_id, savedRequest = current.requests[key];
        if (savedRequest) {
          if (savedRequest.fingerprint !== fingerprint) throw new CollabError('REQUEST_ID_CONFLICT', 'this request_id was already used for a different update');
          const result = plain(savedRequest.result);
          const receipt = result.delivery?.messageId ? current.deliveries[result.delivery.messageId] : null;
          if (receipt && receipt.notificationEventId === result.event_id) result.delivery = plain(receipt);
          return result;
        }
        const next = plain(current), now = Date.now(), eventId = newId('evt');
        const notice = applyUpdate(next, caller, input, { now, eventId });
        if (!['cancel','decline','blocked','note'].includes(input.kind)) {
          if (!current.project) throw new CollabError('LEGACY_CONTEXT', 'Unbound legacy task: cancel and reassign with a verified workspace.');
          await checkRoot(workspaceOf(caller), [next.initiator,next.executor], await ctx.sessionController.list({}, exec.signal), current.project);
          requireEnabled();
        }
        advance(next, input.kind);
        let delivery = null, text = null;
        if (notice) {
          const messageId = randomUUID();
          delivery = newDelivery({ messageId, eventId, from:caller, to:notice.recipient, now });
          next.deliveries[messageId] = delivery;
          text = notificationText(next, notice.event, notice.recipient);
        }
        const result = { task_id:next.id, rev:next.rev, event_id:eventId, status:next.status, scope_version:next.scopeVersion,
          delivery:delivery ? plain(delivery) : { state:'not_required' } };
        next.requests[key] = { fingerprint, result:plain(result) };
        trimRequests(next);
        await persist(next); tasks.set(next.id, next); notifyWaiters(next.id);
        if (delivery) {
          await deliver(next, delivery, text, caller);
          result.delivery = plain(delivery);
        }
        return result;
      });
    }));

  const waitForCursor = (taskId, after, timeoutMs, signal) => new Promise(resolve => {
    if (timeoutMs <= 0) { resolve(false); return; }
    let settled = false;
    const finish = value => {
      if (settled) return; settled = true;
      clearTimeout(timer); signal?.removeEventListener('abort', onAbort);
      const set = waiters.get(taskId); if (set) { set.delete(check); if (!set.size) waiters.delete(taskId); }
      resolve(value);
    };
    const check = () => {
      const task = tasks.get(taskId);
      if (!task || task.cursor > after || TERMINAL.has(task.status)) finish(true);
    };
    const onAbort = () => finish(false);
    const timer = setTimeout(() => finish(false), timeoutMs); timer.unref?.();
    if (!waiters.has(taskId)) waiters.set(taskId, new Set());
    waiters.get(taskId).add(check);
    signal?.addEventListener('abort', onAbort, { once:true });
    check();
  });

  tools.push(tool('omni_task_watch',
    'Read collaboration tasks you participate in, or wait for task-related changes. Omit task_id to list all your tasks. With task_id, returns the task snapshot, events after after_cursor, and the new cursor. timeout_ms waits only for a task change or terminal state; a timeout is not success or failure. Recorded tasks and reports remain readable. Only the initiator and executor can see a task.',
    { type:'object', additionalProperties:false, properties:{
      task_id:{ type:'string' }, after_cursor:{ type:'integer', minimum:0 },
      timeout_ms:{ type:'integer', minimum:0, maximum:WATCH_MAX_MS, description:'Bounded wait in milliseconds (0..30000, default 0).' },
    } },
    async (args, exec) => {
      const caller = actorOf(exec), input = args && typeof args === 'object' && !Array.isArray(args) ? args : {};
      if (input.task_id !== undefined && typeof input.task_id !== 'string') throw new CollabError('INVALID_ARGS', 'task_id must be a string');
      const after = input.after_cursor;
      if (after !== undefined && (!Number.isSafeInteger(after) || after < 0)) throw new CollabError('INVALID_ARGS', 'after_cursor must be a non-negative integer');
      const timeout = input.timeout_ms ?? 0;
      if (!Number.isSafeInteger(timeout) || timeout < 0 || timeout > WATCH_MAX_MS) throw new CollabError('INVALID_ARGS', 'timeout_ms must be an integer from 0 to ' + WATCH_MAX_MS);
      await ready();
      if (input.task_id === undefined) {
        const mine = [...tasks.values()].filter(task => task.initiator === caller || task.executor === caller)
          .sort((a, b) => b.updatedAt - a.updatedAt).map(publicTask);
        return { tasks:plain(mine), cursor:null, events:[], timed_out:false };
      }
      const task = tasks.get(input.task_id);
      if (!task || (task.initiator !== caller && task.executor !== caller)) throw new CollabError('TASK_NOT_FOUND', 'no such collaboration task for this session');
      if (after !== undefined && after > task.cursor) throw new CollabError('INVALID_ARGS', 'after_cursor is ahead of this task; read again without after_cursor');
      const cursor = after ?? task.cursor;
      if (task.cursor <= cursor && timeout > 0 && !TERMINAL.has(task.status)) {
        const signal = exec.signal ?? new AbortController().signal;
        if (signal.aborted) throw signal.reason ?? new CollabError('ABORTED', 'watch was cancelled');
        const changed = await waitForCursor(task.id, cursor, timeout, signal);
        if (signal.aborted) throw signal.reason ?? new CollabError('ABORTED', 'watch was cancelled');
        const latest = tasks.get(task.id);
        const events = latest.events.filter(event => event.cursor > cursor).map(plain);
        return { task:plain(publicTask(latest)), events, cursor:latest.cursor, timed_out:!changed && latest.cursor <= cursor };
      }
      return { task:plain(publicTask(task)), events:plain(task.events.filter(event => event.cursor > cursor)), cursor:task.cursor, timed_out:false };
    }));

  for (const definition of tools) ctx.tools.register(definition);

  observe(ctx, { tasks, serial, ready, persist, notifyWaiters, stopped:() => stopped, warn });

  // Owner-only read route for future UI; a caller must name a visible ordinary session and only sees tasks it participates in.
  const sessionVisibleOrdinary = async raw => {
    if (typeof raw !== 'string' || !raw.trim()) return { ok:false, status:422, error:'sessionRequired' };
    const sessionId = raw.trim();
    if (typeof ctx.sessionController?.list !== 'function') return { ok:true, sessionId };
    let listed;
    try { listed = await ctx.sessionController.list({}); } catch { return { ok:false, status:503, error:'unavailable' }; }
    const items = Array.isArray(listed) ? listed : (Array.isArray(listed?.items) ? listed.items : []);
    const row = items.find(item => item?.sessionId === sessionId);
    if (!row || row.parentSessionId || row.origin === 'subagent' || row.origin === 'side') return { ok:false, status:403, error:'forbidden' };
    return { ok:true, sessionId };
  };
  if (ctx.connection?.fetch?.register) ctx.connection.fetch.register({
    path:COLLAB_TASKS_PATH, methods:['GET'], requestBody:'buffered',
    fetch: async request => {
      try {
        await ready();
        const url = new URL(request.url), check = await sessionVisibleOrdinary(url.searchParams.get('session_id'));
        if (!check.ok) return Response.json({ error:check.error }, { status:check.status, headers:{ 'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff' } });
        const rows = [...tasks.values()].filter(task => task.initiator === check.sessionId || task.executor === check.sessionId)
          .sort((a, b) => b.updatedAt - a.updatedAt).map(task => ({ ...publicTask(task), events:plain(task.events) }));
        return Response.json({ version:1, enabled:true, tasks:plain(rows) }, { headers:{ 'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff' } });
      } catch {
        return Response.json({ error:'unavailable' }, { status:503, headers:{ 'Cache-Control':'private, no-store' } });
      }
    },
  });

  ctx.effect(() => async () => {
    stopped = true;
    for (const id of [...waiters.keys()]) notifyWaiters(id);
    await opening;
    await tail.catch(() => {});
    await domain?.close();
  }, 'lanverse-collab: task store and observers');
}
