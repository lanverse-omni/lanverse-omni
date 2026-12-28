import { readFile } from 'node:fs/promises';
import { Tracker, failureKey, meaningful } from './tracker.js';

export const inject = ['agents', 'connection', 'sessionQuery', 'storageDomain'];
export const SNAPSHOT_PATH = '/api/dsh-task-island/snapshot';
export const FONT_PATH = '/api/dsh-task-island/ui-medium-v1.woff2';
export const AVATAR_PATH = '/api/dsh-task-island/avatar-v1.png';
const SEED_LIMIT = 200;
const SEED_WINDOW = 49;
const BUFFER_LIMIT = 1024;
const TITLE_REFRESH_MS = 10_000;
const TITLE_READ_MS = 1500;
const seedEventTypes = new Set([
  'turn/start', 'step/start', 'step/end', 'request/header', 'request/context',
  'assistant/message', 'assistant/attempt', 'tool/call', 'tool/result', 'approval/asked', 'approval/decided',
]);
const responseHeaders = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
};
const failureSchema = {
  parse(value) {
    const text = x => typeof x === 'string' && x.length <= 200;
    if (!value || !text(value.sessionId) || !Number.isSafeInteger(value.turn) || value.turn <= 0
      || !Number.isSafeInteger(value.endedAt) || value.endedAt <= 0
      || (value.provider !== null && !text(value.provider)) || (value.model !== null && !text(value.model))) {
      throw new TypeError('invalid task island failure summary');
    }
    const { sessionId, turn, endedAt, provider, model } = value;
    return { sessionId, turn, endedAt, provider, model };
  },
};
const DOMAIN = {
  name: 'task_island', version: 1, layout: 'per-record',
  tables: { failures: { valueSchema: failureSchema } },
};
const modelOnly = value => ({ provider:value?.provider, model:value?.model });
const route = session => session.requestContext() ?? session.requestHeader()?.config;

// Buffer only what the reducer needs, never a raw event, input, or output.
function eventSummary({ seq, time, type, data }) {
  const { turn, step } = data;
  return { seq, type, time, data:{ turn, step, ...(
    type === 'request/context' ? modelOnly(data) :
      type === 'request/header' ? { header:{ config:modelOnly(data.header?.config) } } :
        type === 'tool/call' ? { callId:data.callId, name:data.name === 'ask_user_question' ? 'ask_user_question' : undefined } :
          type === 'tool/result' ? { message:{ toolCallId:data.message?.toolCallId } } :
            type === 'approval/asked' || type === 'approval/decided' ? { id:data.id, callId:data.callId } : {}
  ) } };
}
function frameSummary({ type, attemptId, revision, index, time, turn, step, outcome }) {
  return { type, attemptId, revision, index, time, turn, step, outcome:{ kind:outcome?.kind } };
}

// Only expanded panels ask for titles. Share one bounded, short-lived batch
// among all dashboards, and never persist titles alongside failure history.
function createTitleReader(query, signal) {
  let cache = new Map(), refreshAt = 0, pending;
  return async (rows, failures, now) => {
    const ids = [...new Set([...rows, ...failures].map(row => row.sessionId))];
    if (!ids.length || signal.aborted) return new Map();
    const refresh = now >= refreshAt;
    const needed = refresh ? ids : ids.filter(id => !cache.has(id));
    if (!pending && needed.length) {
      pending = Promise.resolve().then(async () => {
        // null is a known unnamed session; undefined is an attempted but unavailable title.
        const next = new Map(ids.map(id => [id, cache.get(id)]));
        for (const id of needed) next.set(id, undefined);
        try {
          const deadline = AbortSignal.any([signal, AbortSignal.timeout(TITLE_READ_MS)]);
          const results = await query.readTitleSnapshots(needed, deadline);
          deadline.throwIfAborted();
          needed.forEach((id, i) => {
            const result = results[i];
            if (result?.status !== 'fulfilled' || result.value.session.id !== id) return;
            const title = result.value.title?.title?.trim();
            next.set(id, title && title !== id ? title : null);
          });
        } catch {
          // Title errors never change status counts or expose source errors.
        }
        cache = next;
        if (refresh) refreshAt = Date.now() + TITLE_REFRESH_MS;
      }).finally(() => { pending = undefined; });
    }
    await pending;
    return cache;
  };
}

export function apply(ctx) {
  mountTaskIsland(ctx);
}

export function mountTaskIsland(ctx, readPreferences) {
  const tracker = new Tracker();
  const titleLifetime = new AbortController();
  const readTitles = createTitleReader(ctx.sessionQuery, titleLifetime.signal);
  const observingSince = Date.now();
  let listFailed = false;
  let seedWarned = false;
  let history = 'loading';
  let stopped = false;
  let domain;
  let table;
  let writes = Promise.resolve();
  const pending = new Map();
  const seeds = new Map();
  const warn = message => ctx.logger.warn(`task-island: ${message}`);
  const write = operation => {
    writes = writes.then(operation).catch(() => {
      if (history !== 'degraded') warn('failure history could not be updated');
      history = 'degraded';
    });
  };
  const prune = () => {
    const keys = tracker.prune(Date.now());
    for (const key of keys) pending.delete(key);
    // During load, previous records may contain the same now-expired keys.
    if (table && keys.length) write(() => table.deleteMany(keys));
  };
  const cancelSeed = id => {
    const work = seeds.get(id);
    if (work) {
      seeds.delete(id);
      work.buffer.length = 0;
      work.controller.abort();
    }
  };
  const unknown = id => {
    if (!seedWarned) warn('an open turn could not be reconstructed');
    seedWarned = true;
    tracker.unknown(id, Date.now());
  };
  const buffer = (work, item) => {
    if (work.buffer.length < BUFFER_LIMIT) work.buffer.push(item);
    else {
      cancelSeed(work.session.id);
      unknown(work.session.id);
    }
  };
  const seed = async agent => {
    const session = agent.session;
    const id = session.id;
    if (seeds.has(id) || tracker.active.has(id)) return;
    let work;
    try {
      const start = ctx.agents.turnBoundaryOf(session).openTurnStartSeq;
      if (start == null) {
        if (agent.status === 'running') tracker.unknown(id, Date.now());
        return;
      }
      const cut = session.seq;
      if (cut <= start || cut - start > SEED_LIMIT) throw new Error('turn exceeds replay budget');
      const controller = new AbortController();
      work = { session, agent, cut, buffer:[], controller };
      seeds.set(id, work);
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(4000)]);
      const candidate = new Tracker();
      for (let seq = start; seq < cut;) {
        const window = await ctx.sessionQuery.readEvent({ sessionId:id, seq, after:Math.min(SEED_WINDOW, cut - seq - 1) }, signal);
        if (seeds.get(id) !== work) return;
        signal.throwIfAborted();
        if (window.session.id !== id || window.startSeq !== seq || window.endSeq >= cut || window.endSeq < seq
          || window.events.length !== window.endSeq - seq + 1
          || (seq === start && window.target.type !== 'turn/start')) throw new Error('incomplete replay window');
        for (const event of window.events) {
          if (event.type === 'turn/end' || (event.type === 'turn/start' && event.seq !== start)) throw new Error('superseded turn');
          if (seedEventTypes.has(event.type)) candidate.event(id, event);
        }
        seq = window.endSeq + 1;
      }
      const task = candidate.active.get(id);
      if (!task || ctx.agents.turnBoundaryOf(session).openTurnStartSeq !== start) throw new Error('turn changed during replay');
      // A durable cut has no live chunks from before attachment. Give an
      // in-flight request a fresh observation window, without inventing output.
      if (task.stage === 'first' || task.stage === 'retry') task.graceFrom = Date.now();
      for (const item of work.buffer) {
        if (item.event) candidate.event(id, item.event);
        else candidate.frame(id, item.frame, item.now, item.progressed);
      }
      candidate.seedRoute(id, route(session));
      tracker.active.set(id, task);
    } catch {
      if (stopped || (work && seeds.get(id) !== work)) return;
      unknown(id);
    } finally {
      if (work && seeds.get(id) === work) cancelSeed(id);
    }
  };
  ctx.on('session/event', (session, event) => {
    if (stopped || (!seedEventTypes.has(event.type) && event.type !== 'turn/end')) return;
    const id = session.id;
    const boundary = event.type === 'turn/start' || event.type === 'turn/end';
    const work = seeds.get(id);
    if (work) {
      if (work.session !== session || boundary) cancelSeed(id);
      else {
        if (event.seq >= work.cut) buffer(work, { event:eventSummary(event) });
        return;
      }
    }
    const record = tracker.event(id, event, boundary ? route(session) : undefined);
    if (!record) return;
    const key = failureKey(record);
    if (table) write(() => table.put(key, failureSchema.parse(record)));
    else if (history === 'loading') pending.set(key, record);
  });
  ctx.on('agent/assistant-stream', ({ agent, frame }) => {
    if (stopped) return;
    const id = agent.session.id;
    const now = Date.now();
    const work = seeds.get(id);
    const progressed = meaningful(frame.chunk);
    if (work?.agent === agent) {
      if (frame.type !== 'chunk' || progressed) buffer(work, { frame:frameSummary(frame), now, progressed });
    } else tracker.frame(id, frame, now, progressed);
  });
  ctx.on('agent/status', ({ agent, status }) => {
    if (stopped) return;
    const id = agent.session.id;
    if (status === 'running') void seed(agent);
    if (status === 'idle') {
      if (seeds.get(id)?.agent === agent) cancelSeed(id);
      tracker.idle(id);
    }
  });
  ctx.on('agent/disposed', ({ agent }) => {
    const id = agent.session.id;
    if (seeds.get(id)?.agent === agent) cancelSeed(id);
    tracker.active.delete(id);
  });
  try {
    for (const agent of ctx.agents.list()) void seed(agent);
  } catch {
    warn('the live agent list could not be seeded');
    listFailed = true;
  }
  const opened = Promise.resolve().then(() => ctx.storageDomain.open(DOMAIN)).then(next => {
    domain = next;
    if (stopped && !pending.size) return;
    table = domain.table('failures');
    for (const [key, record] of table.entries()) {
      if (key === failureKey(record) && !tracker.failures.has(key)) tracker.failures.set(key, record);
    }
    prune();
    for (const [key, record] of pending) write(() => table.put(key, failureSchema.parse(record)));
    pending.clear();
    history = 'ready';
  }).catch(() => {
    pending.clear();
    history = 'degraded';
    warn('failure history could not be loaded');
  });
  ctx.effect(() => {
    const timer = setInterval(prune, 60_000);
    timer.unref?.();
    return async () => {
      stopped = true;
      titleLifetime.abort();
      clearInterval(timer);
      for (const id of seeds.keys()) cancelSeed(id);
      await opened;
      await writes;
      await domain?.close();
    };
  }, 'task-island: rolling failure history');
  // Connection's shared /api handler admits only authenticated owners.
  ctx.effect(() => ctx.connection.fetch.register({
    path: SNAPSHOT_PATH, methods: ['GET'], requestBody: 'buffered',
    fetch: async request => {
      const now = Date.now();
      const { counts, rows, failures, truncated } = tracker.snapshot(now);
      const live = listFailed || counts.unknown > 0 ? 'partial' : seeds.size ? 'starting' : 'ready';
      const body = { version: 1, now, observingSince, live, history, counts, truncated };
      const query = new URL(request.url).searchParams;
      const preferences = readPreferences?.();
      if (preferences) body.preferences = preferences;
      // Diagnostics can read the same counters without any row or title data.
      if (query.get('summary') === '1') return Response.json({ ...body, rows:[], failures:[] }, { headers:responseHeaders });
      const titles = query.get('titles') === '1' && preferences?.showTitles !== false
        ? await readTitles(rows, failures, now) : null;
      // A save can arrive while an expanded panel is waiting on titles.
      if (titles && readPreferences) body.preferences = readPreferences();
      const name = sessionId => {
        if (body.preferences?.showTitles === false || !titles?.has(sessionId)) return {};
        const title = titles.get(sessionId);
        return title === undefined ? { title:null, titleUnavailable:true } : { title };
      };
      return Response.json({ ...body,
        rows:rows.map(({ sessionId, turn, status, stage, lastProgressAt }) =>
          ({ sessionId, turn, status, stage, lastProgressAt, ...name(sessionId) })),
        failures:failures.map(({ sessionId, turn, endedAt }) => ({ sessionId, turn, endedAt, ...name(sessionId) })),
      }, { headers: responseHeaders });
    },
  }), 'task-island: owner-only snapshot route');
  let font;
  let avatarAsset;
  ctx.effect(() => ctx.connection.fetch.register({
    path: AVATAR_PATH, methods: ['GET'], requestBody: 'buffered',
    fetch: async () => { try { avatarAsset ??= await readFile(new URL('./assets/avatar-v1-256.png', import.meta.url)); return new Response(avatarAsset, { headers:{ ...responseHeaders, 'Cache-Control':'private, max-age=86400', 'Content-Type':'image/png' } }); } catch { return new Response(null, { status:404, headers:responseHeaders }); } },
  }), 'task-island: owner-only original avatar asset route');
  ctx.effect(() => ctx.connection.fetch.register({
    path: FONT_PATH, methods: ['GET'], requestBody: 'buffered',
    fetch: async () => {
      try {
        font ??= await readFile(new URL('./assets/task-island-medium.woff2', import.meta.url));
        return new Response(font, { headers:{ ...responseHeaders,
          'Cache-Control':'private, max-age=86400', 'Content-Type':'font/woff2',
        } });
      } catch {
        return new Response(null, { status:404, headers:responseHeaders });
      }
    },
  }), 'task-island: local label font');
}
