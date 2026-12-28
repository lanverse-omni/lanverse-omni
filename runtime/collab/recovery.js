import { randomUUID } from 'node:crypto';
import { appendDeliveryEvent, TERMINAL } from './protocol.js';

const settled = new Set(['answered','failed','interrupted','missing_report','superseded']);
export function record(task, d, state) {
  d.updatedAt = Date.now(); d.run_state = state;
  appendDeliveryEvent(task, d, { now:d.updatedAt, eventId:'dlv-' + randomUUID(), sender:d.from, type:'execution' });
}

// Each inbound notification owns a distinct run. Only work directed at the executor requires a report.
export function finish(task, d, reason) {
  if (settled.has(d.run_state) || d.to !== task.executor || TERMINAL.has(task.status)) return false;
  if (['waiting_answer','blocked','reported'].includes(task.status)) record(task, d, 'answered');
  else if (reason === 'error') record(task, d, 'failed');
  else if (['aborted','interrupted','forked','max-tokens','blocked','cancelled'].includes(reason)) record(task, d, 'interrupted');
  else {
    const state = reason === 'done' || reason === 'completed' ? 'missing_report' : 'reconcile';
    if (state === d.run_state) return false;
    record(task, d, state);
  }
  return true;
}

export function advance(task, kind) {
  const replied = ['question','blocked','report','decline'].includes(kind);
  if (!replied && !['revise','cancel','answer','request_changes','approve'].includes(kind)) return;
  for (const d of Object.values(task.deliveries)) {
    if (settled.has(d.run_state) || d.state === 'failed') continue;
    if (d.to === task.executor) record(task, d, replied ? 'answered' : 'superseded');
    else if (!replied) record(task, d, 'superseded');
  }
}

// A bounded, passive read per recipient. No replay of commands, prompts, or model execution.
export async function recover(task, history) {
  let changed = false;
  for (const d of Object.values(task.deliveries)) {
    const closed = TERMINAL.has(task.status);
    if (d.state === 'failed' || (settled.has(d.run_state) && d.state === 'consumed')) continue;
    const before = [d.state, d.turn, d.reason];
    if (d.state === 'pending') {
      d.state = 'unknown'; d.reason = 'host-restarted-before-confirmation';
    }
    if (closed && d.state === 'consumed') continue;
    const events = await history(d.to);
    let active = null, waiting = false, finished = false;
    for (const { event } of events) {
      if (event?.type === 'turn/start') {
        active = event.data?.turn;
        if (waiting) { d.turn = active; waiting = false; }
      }
      if (event?.type === 'user/message' && event.data?.id === d.messageId) {
        d.state = 'consumed'; d.reason = null; d.turn = event.data.turn ?? active ?? d.turn;
        waiting = d.turn == null;
      }
      if (event?.type === 'turn/end') {
        if (d.state === 'consumed' && Number.isSafeInteger(d.turn) && event.data?.turn === d.turn && finish(task, d, event.data.reason?.kind)) { finished = changed = true; break; }
        active = null;
      }
    }
    if (finished) continue;
    const state = settled.has(d.run_state) ? d.run_state : closed ? 'superseded'
      : d.to !== task.executor && d.state === 'consumed' ? 'answered' : 'reconcile';
    if (d.state !== before[0] || d.turn !== before[1] || d.reason !== before[2] || d.run_state !== state) {
      record(task, d, state); changed = true;
    }
  }
  return changed;
}

export function observe(ctx, { tasks, serial, ready, persist, notifyWaiters, stopped, warn }) {
  const turns = new Map(), waiting = new Map();
  ctx.on('session/event', (session, event) => {
    if (stopped() || !['user/message','turn/start','turn/end'].includes(event.type)) return;
    const { id } = session, { type, data } = event;
    void serial(async () => {
      await ready();
      if (type === 'turn/start') turns.set(id, data.turn);
      if (type === 'turn/end' && turns.get(id) === data.turn) turns.delete(id);
      for (const current of tasks.values()) {
        if (current.executor !== id && current.initiator !== id) continue;
        if (type === 'user/message' && !Object.hasOwn(current.deliveries, data.id)) continue;
        let task;
        for (const old of Object.values(current.deliveries)) {
          if (old.to !== id) continue;
          const consume = type === 'user/message' && data.id === old.messageId && old.state !== 'consumed';
          const link = type === 'turn/start' && waiting.get(id)?.has(old.messageId);
          const ended = type === 'turn/end' && old.state === 'consumed' && Number.isSafeInteger(data.turn) && old.turn === data.turn && !settled.has(old.run_state);
          if (!consume && !link && !ended) continue;
          task ??= structuredClone(current);
          const d = task.deliveries[old.messageId];
          if (ended) { finish(task, d, data.reason?.kind); continue; }
          d.state = 'consumed'; d.reason = null; d.turn = data.turn ?? turns.get(id) ?? null; d.updatedAt = Date.now();
          if (d.turn === null) {
            if (!waiting.has(id)) waiting.set(id, new Set());
            waiting.get(id).add(d.messageId);
          }
          if (!settled.has(d.run_state)) d.run_state = TERMINAL.has(task.status) ? 'superseded' : d.to === task.executor ? 'active' : 'answered';
          appendDeliveryEvent(task, d, { now:d.updatedAt, eventId:'dlv-' + randomUUID(), sender:d.from });
        }
        if (task && task.cursor !== current.cursor) { await persist(task); tasks.set(task.id, task); notifyWaiters(task.id); }
      }
      if (type === 'turn/start') waiting.delete(id);
    }).catch(() => warn('could not save task execution receipt'));
  });
}
