// Pure Lanverse Omni collaboration protocol: validation, revisions and role-gated transitions.
export const COLLAB_VERSION = 1;
export const STATUSES = Object.freeze(['queued','running','waiting_answer','blocked','changes_requested','reported','scope_pending','accepted','declined','cancelled']);
export const TERMINAL = new Set(['accepted','declined','cancelled']);
export const UPDATE_KINDS = Object.freeze(['claim','decline','question','answer','progress','blocked','report','request_changes','approve','cancel','note','revise','ack_scope']);
export const MAX = Object.freeze({ requestId:200, goal:4000, scope:8000, acceptance:30, acceptanceItem:2000, body:16000, evidence:50, evidenceItem:1000, reportId:120, candidate:500, unverified:50, unverifiedItem:500, events:500 });
export const COLLAB_RETENTION = Object.freeze({ maxTasks:1000, maxRequests:512 });

export class CollabError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'CollabError';
    this.code = code;
    this.details = details;
  }
}
const fail = (code, message, details) => { throw new CollabError(code, message, details); };
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const clean = (value, name, max, required = true) => {
  if (typeof value !== 'string') fail('INVALID_ARGS', name + ' must be a string');
  const text = value.trim();
  if (required && !text) fail('INVALID_ARGS', name + ' must not be blank');
  if (text.length > max) fail('INVALID_ARGS', name + ' exceeds ' + max + ' characters');
  return text;
};
const requestId = value => clean(value, 'request_id', MAX.requestId);
const listOf = (value, name, maxItems, maxItem, { required = false } = {}) => {
  if (value === undefined && !required) return [];
  if (!Array.isArray(value) || value.length > maxItems || (required && value.length === 0)) {
    fail('INVALID_ARGS', name + ' must be ' + (required ? 'a non-empty' : 'an') + ' array of at most ' + maxItems + ' strings');
  }
  return value.map((item, index) => clean(item, name + '[' + index + ']', maxItem));
};

export function normalizeAssign(args) {
  if (!record(args)) fail('INVALID_ARGS', 'arguments must be an object');
  return {
    request_id: requestId(args.request_id),
    target: clean(args.target, 'target', 200),
    baseline:args.baseline === undefined ? null : clean(args.baseline, 'baseline', MAX.candidate),
    goal: clean(args.goal, 'goal', MAX.goal),
    scope: clean(args.scope, 'scope', MAX.scope),
    acceptance: listOf(args.acceptance, 'acceptance', MAX.acceptance, MAX.acceptanceItem, { required:true }),
  };
}
const fingerprint = value => JSON.stringify(value);
export function assignmentFingerprint(input) {
  return fingerprint(['assign', input.target, input.goal, input.scope, input.acceptance, input.baseline ?? null]);
}

function positive(value, name) {
  if (!Number.isSafeInteger(value) || value < 1) fail('INVALID_ARGS', name + ' must be a positive integer');
  return value;
}
function reviewOf(value) {
  if (!record(value) || !Array.isArray(value.checks) || !value.checks.length || value.checks.length > MAX.acceptance) fail('REVIEW_REQUIRED', 'provide one review check per acceptance criterion');
  return {
    report_id:clean(value.report_id, 'review.report_id', MAX.reportId), scope_version:positive(value.scope_version, 'review.scope_version'),
    checks:value.checks.map(item => {
      if (!record(item) || item.passed !== true) fail('REVIEW_INCOMPLETE', 'each criterion must pass before approval');
      return { criterion:positive(item.criterion, 'criterion'), evidence:positive(item.evidence, 'evidence'), passed:true, finding:clean(item.finding, 'finding', MAX.evidenceItem) };
    }),
  };
}
function verify(task, raw) {
  const latest = task.latestReport;
  if (latest?.outcome !== 'completed' || latest.unverified.length || !latest.evidence.length) fail('INCOMPLETE_REPORT', 'request changes for incomplete or unverified work');
  const review = reviewOf(raw);
  if (review.report_id !== latest.report_id || review.scope_version !== task.scopeVersion || latest.scope_version !== task.scopeVersion) fail('STALE_REVIEW', 'review must bind the latest report and current scope');
  const coverage = new Set();
  for (const check of review.checks) {
    if (coverage.has(check.criterion) || check.criterion > task.acceptance.length || check.evidence > latest.evidence.length) fail('REVIEW_INCOMPLETE', 'use unique criterion indices and existing evidence (1-based)');
    coverage.add(check.criterion);
  }
  if (coverage.size !== task.acceptance.length) fail('REVIEW_INCOMPLETE', 'missing criterion');
  return review;
}

export function normalizeUpdate(args) {
  if (!record(args)) fail('INVALID_ARGS', 'arguments must be an object');
  const kind = args.kind;
  if (!UPDATE_KINDS.includes(kind)) fail('INVALID_ARGS', 'kind must be one of ' + UPDATE_KINDS.join(', '));
  if (!Number.isSafeInteger(args.expected_rev) || args.expected_rev < 1) fail('INVALID_ARGS', 'expected_rev must be a positive integer');
  const body = args.body === undefined ? '' : clean(args.body, 'body', MAX.body);
  const evidence = listOf(args.evidence, 'evidence', MAX.evidence, MAX.evidenceItem);
  const reply_to = args.reply_to === undefined ? null : clean(args.reply_to, 'reply_to', 200);
  let report = null;
  if (kind === 'report') {
    if (!record(args.report)) fail('INVALID_ARGS', 'report submissions require report { report_id, scope_version, outcome, candidate?, unverified? }');
    if (!['completed','partial'].includes(args.report.outcome)) fail('INVALID_ARGS', 'report.outcome must be completed or partial');
    const candidate = args.report.candidate === undefined || args.report.candidate === null || args.report.candidate === ''
      ? null : clean(args.report.candidate, 'report.candidate', MAX.candidate);
    report = {
      report_id: clean(args.report.report_id, 'report.report_id', MAX.reportId),
      scope_version:positive(args.report.scope_version, 'report.scope_version'),
      outcome: args.report.outcome,
      candidate,
      unverified: listOf(args.report.unverified, 'report.unverified', MAX.unverified, MAX.unverifiedItem),
    };
    if (!evidence.length) fail('INVALID_ARGS', 'a report requires at least one evidence item');
  } else if (args.report !== undefined && args.report !== null) {
    fail('INVALID_ARGS', 'report is accepted only with kind "report"');
  }
  if (reply_to !== null && kind !== 'answer') fail('INVALID_ARGS', 'reply_to is accepted only with kind "answer"');
  const extra = {};
  if (kind === 'revise') {
    extra.scope = clean(args.scope, 'scope', MAX.scope);
    extra.acceptance = listOf(args.acceptance, 'acceptance', MAX.acceptance, MAX.acceptanceItem, { required:true });
  }
  if (kind === 'ack_scope') extra.scope_version = positive(args.scope_version, 'scope_version');
  if (kind === 'approve' && args.review !== undefined) extra.review = reviewOf(args.review);
  return { ...extra, request_id: requestId(args.request_id), task_id: clean(args.task_id, 'task_id', 200), expected_rev: args.expected_rev, kind, body, evidence, reply_to, report };
}
export function updateFingerprint(input) {
  return fingerprint(['update', input.task_id, input.expected_rev, input.kind, input.body, input.evidence, input.report, input.reply_to, ...(['revise','ack_scope','approve'].includes(input.kind) ? [input.scope, input.acceptance, input.scope_version, input.review] : [])]);
}

export function createTask({ id, initiator, executor, input, now, eventId, project }) {
  const task = {
    version: COLLAB_VERSION, id, initiator, executor, project, baseline:input.baseline,
    goal: input.goal, scope: input.scope, acceptance: [...input.acceptance],
    originRequestId: input.request_id,
    status: 'queued', rev: 1, cursor: 1, createdAt: now, updatedAt: now,
    resumeStatus: null, pendingPrompt: null,
    events: [{ cursor:1, rev:1, event_id:eventId, task_id:id, type:'task_assigned', kind:'assigned', actor:initiator, at:now,
      data:{ goal:input.goal, scope:input.scope, acceptance:[...input.acceptance] } }],
    deliveries: {}, requests: {}, latestReport: null,
  };
  return hydrate(task);
}

const ROLE_KINDS = {
  initiator: new Set(['revise','answer','request_changes','approve','cancel','note']),
  executor: new Set(['ack_scope','claim','decline','question','progress','blocked','report','note']),
};
const BODY_REQUIRED = new Set(['revise','question','answer','progress','blocked','report','request_changes','decline','note']);
const ALLOWED_STATUS = {
  revise:['running','waiting_answer','blocked','reported','changes_requested','scope_pending'], ack_scope:['scope_pending'],
  claim: ['queued'], decline: ['scope_pending','queued','running','waiting_answer','blocked','changes_requested'],
  question: ['running','changes_requested'], progress: ['running','changes_requested'],
  blocked: ['running','waiting_answer','changes_requested'], report: ['running','changes_requested'],
  answer: ['waiting_answer','blocked'], request_changes: ['reported'], approve: ['reported'],
};
const NOTIFY = { revise:'executor', question:'initiator', blocked:'initiator', report:'initiator', answer:'executor', request_changes:'executor', cancel:'executor', decline:'initiator' };

/**
 * Apply one role-gated update to a private task copy. The caller persists the copy before publishing it.
 * Returns the notification recipient when this event should wake the other participant.
 */
export function applyUpdate(task, actor, input, { now, eventId }) {
  const role = actor === task.initiator ? 'initiator' : actor === task.executor ? 'executor' : null;
  if (!role) fail('NOT_A_PARTICIPANT', 'only the initiator or executor of this task may update it');
  if (!ROLE_KINDS[role].has(input.kind)) fail('FORBIDDEN_ACTION', role + ' may not submit ' + input.kind);
  if (TERMINAL.has(task.status)) fail('TASK_CLOSED', 'task is already ' + task.status);
  if (input.kind === 'note') { /* notes are allowed on every non-terminal task */ }
  else {
    if (input.expected_rev !== task.rev) fail('REV_CONFLICT', 'expected_rev does not match the current revision', { current_rev:task.rev, status:task.status });
    if (input.kind !== 'cancel' && !ALLOWED_STATUS[input.kind].includes(task.status)) fail('INVALID_TRANSITION', 'cannot ' + input.kind + ' while task is ' + task.status, { status:task.status, kind:input.kind });
  }
  if (input.kind !== 'note' && input.expected_rev !== task.rev) fail('REV_CONFLICT', 'expected_rev does not match the current revision', { current_rev:task.rev, status:task.status });
  if (BODY_REQUIRED.has(input.kind) && !input.body) fail('INVALID_ARGS', input.kind + ' requires a non-blank body');
  if (input.kind === 'answer') {
    if (!input.reply_to) fail('INVALID_ARGS', 'answer requires reply_to set to the pending question or blocked event_id');
    if (input.reply_to !== task.pendingPrompt) fail('REPLY_MISMATCH', 'reply_to does not name the currently pending prompt', { pending_prompt:task.pendingPrompt });
  }
  if (input.kind === 'report') {
    if (input.report.scope_version !== task.scopeVersion) fail('STALE_SCOPE', 'report must name the current scope version');
    if (task.reportIds.includes(input.report.report_id)) {
      fail('REPORT_ID_CONFLICT', 'report_id was already used for this task; submit a new report id');
    }
  }
  if (input.kind === 'note' && input.expected_rev !== task.rev) fail('REV_CONFLICT', 'notes still check expected_rev for an explicit base revision');
  if (input.kind === 'ack_scope' && input.scope_version !== task.scopeVersion) fail('STALE_SCOPE', 'acknowledge the current version');
  if (input.kind === 'approve') task.review = verify(task, input.review);
  const rev = task.rev + 1;
  let status = task.status, resumeStatus = task.resumeStatus, pendingPrompt = task.pendingPrompt;
  let latestReport = task.latestReport;
  switch (input.kind) {
    case 'revise':
      task.scope = input.scope; task.acceptance = [...input.acceptance];
      task.scopeHistory.push({ version:++task.scopeVersion, scope:task.scope, acceptance:task.acceptance, reason:input.body, at:now });
      status = 'scope_pending'; latestReport = null; pendingPrompt = null; resumeStatus = null; break;
    case 'ack_scope':
    case 'claim': status = 'running'; break;
    case 'decline': status = 'declined'; resumeStatus = null; pendingPrompt = null; break;
    case 'question': resumeStatus = status; status = 'waiting_answer'; pendingPrompt = eventId; break;
    case 'progress': break;
    case 'blocked': resumeStatus = status === 'waiting_answer' ? (resumeStatus ?? 'running') : status; status = 'blocked'; pendingPrompt = eventId; break;
    case 'report': task.reportIds.push(input.report.report_id); status = 'reported'; resumeStatus = null; pendingPrompt = null; latestReport = { ...input.report, summary:input.body, evidence:[...input.evidence], event_id:eventId, rev }; break;
    case 'answer': status = resumeStatus ?? 'running'; resumeStatus = null; pendingPrompt = null; break;
    case 'request_changes': status = 'changes_requested'; break;
    case 'approve': status = 'accepted'; break;
    case 'cancel': status = 'cancelled'; resumeStatus = null; pendingPrompt = null; break;
    case 'note': break;
  }
  const event = { cursor:task.cursor + 1, rev, event_id:eventId, task_id:task.id, type:'task_updated', kind:input.kind, actor, at:now,
    data:{ scope_version:task.scopeVersion,
      ...(input.kind === 'revise' ? { scope:task.scope, acceptance:task.acceptance } : {}),
      ...(input.kind === 'approve' ? { review:task.review } : {}),
      ...(input.body ? { body:input.body } : {}), ...(input.evidence.length ? { evidence:[...input.evidence] } : {}),
      ...(input.report ? { report:{ ...input.report, unverified:[...input.report.unverified] } } : {}),
      ...(input.reply_to ? { reply_to:input.reply_to } : {}), status } };
  task.events.push(event); task.cursor++; task.rev = rev; task.status = status; task.updatedAt = now;
  task.resumeStatus = resumeStatus; task.pendingPrompt = pendingPrompt; task.latestReport = latestReport;
  let recipient = null;
  if (NOTIFY[input.kind]) recipient = NOTIFY[input.kind] === 'initiator' ? task.initiator : task.executor;
  trim(task);
  return recipient ? { recipient, event } : null;
}

export function hydrate(task) {
  task.scopeVersion ??= 1;
  task.scopeHistory ??= [{ version:1, scope:task.scope, acceptance:[...task.acceptance], at:task.createdAt }];
  task.reportIds ??= task.events.filter(e => e.kind === 'report').map(e => e.data.report.report_id);
  if (!task.indexedReports) {
    // Old audit tails may have dropped submissions. Idempotency keys retain the normalized inputs.
    for (const { fingerprint } of Object.values(task.requests)) {
      try { const row = JSON.parse(fingerprint);
        if (row[3] === 'report' && row[6]?.report_id) task.reportIds.push(row[6].report_id);
      } catch {}
    }
    task.reportIds = [...new Set(task.reportIds)]; task.indexedReports = true;
  }
  trimRequests(task);
  return task;
}

// Per-task idempotency keys are bounded: keep the most recent window and evict oldest insertions.
export function trimRequests(task) {
  if (!record(task.requests)) return false;
  const keys = Object.keys(task.requests);
  if (keys.length <= COLLAB_RETENTION.maxRequests) return false;
  let count = keys.length;
  for (const key of keys) {
    if (count <= COLLAB_RETENTION.maxRequests) break;
    delete task.requests[key]; count--;
  }
  return true;
}

function trim(task) {
  if (task.events.length > MAX.events) task.events = [task.events[0], ...task.events.slice(1 - MAX.events)];
}

export function newDelivery({ messageId, eventId, from, to, now }) {
  return { messageId, notificationEventId:eventId, from, to, state:'pending', createdAt:now, updatedAt:now, turn:null, reason:null };
}
export function appendDeliveryEvent(task, delivery, { now, eventId, sender, type = 'delivery' }) {
  const data = { message_id:delivery.messageId, notification_event_id:delivery.notificationEventId, to:delivery.to, delivery_state:delivery.state,
    ...(delivery.run_state ? { run_state:delivery.run_state } : {}),
    ...(delivery.turn !== null ? { turn:delivery.turn } : {}), ...(delivery.reason ? { reason:delivery.reason } : {}) };
  task.events.push({ cursor:task.cursor + 1, rev:task.rev, event_id:eventId, task_id:task.id, type, kind:type, actor:sender, at:now, data });
  trim(task); task.cursor++; task.updatedAt = now;
  return task.events[task.events.length - 1];
}

export function publicTask(task) {
  const deliveries = Object.values(task.deliveries).map(delivery => ({ ...delivery }));
  return { task_id:task.id, rev:task.rev, status:task.status, initiator:task.initiator, executor:task.executor,
    project:task.project ?? null, baseline:task.baseline ?? null, scope_version:task.scopeVersion, scope_history:task.scopeHistory, review:task.review ?? null,
    goal:task.goal, scope:task.scope, acceptance:[...task.acceptance], created_at:task.createdAt, updated_at:task.updatedAt,
    resume_status:task.resumeStatus, pending_prompt:task.pendingPrompt, latest_report:task.latestReport ? { ...task.latestReport, unverified:[...task.latestReport.unverified], evidence:[...task.latestReport.evidence] } : null,
    deliveries };
}

export const taskRecordSchema = {
  parse(value) {
    if (!record(value) || value.version !== COLLAB_VERSION || typeof value.id !== 'string' || typeof value.initiator !== 'string'
      || typeof value.executor !== 'string' || !STATUSES.includes(value.status) || !Number.isSafeInteger(value.rev)
      || !Number.isSafeInteger(value.cursor) || !Array.isArray(value.events) || !record(value.deliveries) || !record(value.requests)) {
      throw new TypeError('invalid Lanverse collaboration task record');
    }
    return value;
  },
};
