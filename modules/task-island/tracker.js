import { createHash } from 'node:crypto';

export const DAY = 86_400_000;
export const LIMITS = Object.freeze({
  starting: [30_000, 120_000],
  first: [30_000, 120_000],
  streaming: [20_000, 90_000],
  retry: [45_000, 120_000],
  tools: [90_000, 300_000],
});
export const failureKey = ({ sessionId, turn }) => createHash('sha256').update(JSON.stringify([sessionId, turn])).digest('hex');
const DETAIL_LIMIT = 30;
const identifier = value => typeof value === 'string' && value.length <= 200 ? value : null;
function routeOf(data) {
  return { provider: identifier(data?.provider), model: identifier(data?.model) };
}
function advance(task, time, stage = task.stage) {
  task.stage = stage;
  task.graceFrom = null;
  if (time > task.lastProgressAt) task.lastProgressAt = time;
}
function enterRetry(task, time) {
  task.stage = 'retry';
  task.graceFrom = time;
}
export function meaningful(chunk) {
  if (chunk?.type === 'text-delta' || chunk?.type === 'reasoning-delta') return chunk.text?.length > 0;
  return chunk?.type === 'tool-call-delta' && (chunk.argumentsDelta?.length > 0 || chunk.name?.length > 0);
}
function waiting(task) {
  if (!task.tools.size) return task.approvals.size > 0;
  const approved = new Set(task.approvals.values());
  return [...task.tools].every(([id, question]) => question || approved.has(id))
    || (task.tools.size === 1 && approved.has(null));
}
function classify(task, now) {
  if (task.stage === 'unknown') return 'unknown';
  if (waiting(task)) return 'waiting';
  const elapsed = now - Math.max(task.lastProgressAt, task.graceFrom ?? 0);
  const [slow, stalled] = LIMITS[task.stage];
  if (elapsed >= stalled) return 'suspected';
  if (elapsed >= slow) return 'slow';
  return 'running';
}

export class Tracker {
  constructor() {
    this.active = new Map();
    this.failures = new Map();
  }

  unknown(sessionId, time, turn = null) {
    const old = this.active.get(sessionId);
    if (old?.stage === 'unknown') return;
    this.active.set(sessionId, {
      sessionId, turn: old?.turn ?? turn, step: old?.step ?? null, stage: 'unknown',
      lastProgressAt: old?.lastProgressAt ?? null, since: old?.since ?? time,
      ...routeOf(old),
    });
  }

  idle(sessionId) {
    if (this.active.get(sessionId)?.stage === 'unknown') this.active.delete(sessionId);
  }

  seedRoute(sessionId, route) {
    const task = this.active.get(sessionId);
    if (task && !task.model) Object.assign(task, routeOf(route));
  }

  event(sessionId, event, fallbackRoute) {
    const { data, time, type } = event;
    let task = this.active.get(sessionId);
    if (type === 'turn/start') {
      this.active.set(sessionId, {
        sessionId, turn: data.turn, step: null, since: time, lastProgressAt: time, stage: 'starting',
        graceFrom: null, attempt: null, canAdoptAttempt: false, attemptRevision: -1, attemptIndex: -1,
        tools: new Map(), approvals: new Map(), ...routeOf(fallbackRoute),
      });
      return;
    }
    if (type === 'turn/end') {
      if (task?.turn === data.turn || task?.turn === null) this.active.delete(sessionId);
      if (data.reason?.kind !== 'error') return;
      const record = {
        sessionId, turn: data.turn, endedAt: time,
        ...routeOf(task?.turn === data.turn && task.model ? task : fallbackRoute),
      };
      const key = failureKey(record);
      if (this.failures.has(key)) return;
      this.failures.set(key, record);
      return record;
    }
    if (!task || task.stage === 'unknown' || (data.turn !== undefined && data.turn !== task.turn)) return;
    if (type !== 'step/start' && data.step !== undefined && data.step !== task.step) return;
    switch (type) {
      case 'step/start':
        task.step = data.step;
        task.attempt = null;
        task.attemptIndex = -1;
        task.canAdoptAttempt = true;
        task.tools.clear();
        task.approvals.clear();
        advance(task, time, 'first');
        break;
      case 'request/header':
        Object.assign(task, routeOf(data.header?.config));
        break;
      case 'request/context':
        Object.assign(task, routeOf(data));
        break;
      case 'assistant/message':
        task.attempt = null;
        task.canAdoptAttempt = false;
        advance(task, time, 'starting');
        break;
      case 'assistant/attempt':
        task.attempt = null;
        task.canAdoptAttempt = false;
        // Retry settlement changes the stage, but does not fake model progress.
        enterRetry(task, time);
        break;
      case 'tool/call':
        task.tools.set(data.callId, data.name === 'ask_user_question');
        advance(task, time, 'tools');
        break;
      case 'tool/result':
        task.tools.delete(data.message?.toolCallId);
        for (const [id, callId] of task.approvals) {
          if (callId !== null && callId === data.message?.toolCallId) task.approvals.delete(id);
        }
        advance(task, time, task.tools.size ? 'tools' : 'starting');
        break;
      case 'step/end':
        task.tools.clear();
        task.approvals.clear();
        advance(task, time, 'starting');
        break;
      case 'approval/asked':
        task.approvals.set(data.id, data.callId ?? null);
        advance(task, time);
        break;
      case 'approval/decided':
        if (task.approvals.delete(data.id)) advance(task, time);
        break;
    }
  }

  frame(sessionId, frame, now, progressed = meaningful(frame.chunk)) {
    const task = this.active.get(sessionId);
    if (!task || task.stage === 'unknown' || frame.revision <= task.attemptRevision) return;
    if (frame.type === 'start') {
      if (frame.turn !== task.turn || frame.step !== task.step) return;
      task.attempt = frame.attemptId;
      task.attemptRevision = frame.revision;
      task.attemptIndex = -1;
      task.canAdoptAttempt = false;
      task.stage = 'first';
      task.graceFrom = now;
      return;
    }
    // DSH increments revision on each frame; attemptId is the stable identity.
    if (task.attempt === null && task.canAdoptAttempt && frame.type === 'chunk') {
      task.attempt = frame.attemptId;
      task.canAdoptAttempt = false;
    }
    if (task.attempt !== frame.attemptId) return;
    task.attemptRevision = frame.revision;
    if (frame.type === 'end') {
      task.attempt = null;
      if (frame.outcome.kind === 'abandoned') enterRetry(task, now);
      return;
    }
    if (frame.type !== 'chunk' || frame.index <= task.attemptIndex) return;
    task.attemptIndex = frame.index;
    if (!progressed) return;
    advance(task, Number.isFinite(frame.time) ? Math.min(frame.time, now) : now, 'streaming');
  }

  prune(now) {
    const expired = [];
    for (const [key, record] of this.failures) {
      if (record.endedAt <= now - DAY) {
        expired.push(key);
        this.failures.delete(key);
      }
    }
    return expired;
  }

  snapshot(now) {
    const counts = { running: 0, slow: 0, suspected: 0, failed: 0, waiting: 0, unknown: 0 };
    const grouped = new Map();
    for (const task of this.active.values()) {
      const status = classify(task, now);
      counts[status]++;
      const group = grouped.get(status) ?? [];
      const { sessionId, turn, step, provider, model, since, lastProgressAt } = task;
      group.push({ sessionId, turn, step, provider, model, since, lastProgressAt, stage:task.stage, status });
      grouped.set(status, group);
    }
    counts.running += counts.slow;
    const rows = ['suspected', 'slow', 'waiting', 'unknown', 'running'].flatMap(status =>
      (grouped.get(status) ?? []).sort((a, b) => (a.lastProgressAt ?? a.since) - (b.lastProgressAt ?? b.since))
        .slice(0, DETAIL_LIMIT));
    const failures = [...this.failures.values()].filter(row => row.endedAt > now - DAY && row.endedAt <= now)
      .sort((a, b) => b.endedAt - a.endedAt);
    counts.failed = failures.length;
    return { counts, rows, failures: failures.slice(0, DETAIL_LIMIT),
      truncated: rows.length < this.active.size || failures.length > DETAIL_LIMIT };
  }
}
