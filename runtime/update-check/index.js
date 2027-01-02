// DEV-112 · read-only update check.
// Fixed public npm registry GET only: no local data, query parameters or credentials are sent;
// no disk writes, no model calls, no automatic install or restart. Results live in memory only.
import { readFileSync } from 'node:fs';

export const UPDATE_CHECK_SCHEMA = 'lanverse-omni.update-check.v1';
export const UPDATE_CHECK_PATH = '/api/dsh-omni/update-check';
export const UPDATE_CHECK_SOURCE = 'https://registry.npmjs.org/@lanverse/dsh-omni/latest';
export const UPDATE_CHECK_LIMITS = Object.freeze({
  timeoutMs: 3500,
  ttlMs: 6 * 60 * 60 * 1000,
  retryMs: 5 * 60 * 1000,
  minRefreshMs: 30 * 1000,
  maxBytes: 256 * 1024,
});
export const UPDATE_CHECK_RELEASE_BASE = 'https://github.com/lanverse-omni/lanverse-omni/releases/tag/v';
export const UPDATE_CHECK_NPM_BASE = 'https://www.npmjs.com/package/@lanverse/dsh-omni/v/';
export const UPDATE_CHECK_USER_AGENT = 'lanverse-omni-update-check/1';

const ROUTE_HEADERS = Object.freeze({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });

// SemVer 2.0.0 grammar (official regular expression): x.y.z with optional prerelease/build metadata.
const SEMVER_RE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*))*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;

export function isValidSemver(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 128 && SEMVER_RE.test(value);
}

function parseSemver(value) {
  if (!isValidSemver(value)) return null;
  const m = SEMVER_RE.exec(value);
  const prerelease = m[4]
    ? m[4].split('.').map(id => (/^\d+$/.test(id) ? { numeric: true, value: BigInt(id) } : { numeric: false, value: id }))
    : [];
  return { major: BigInt(m[1]), minor: BigInt(m[2]), patch: BigInt(m[3]), prerelease };
}

function compareParsed(a, b) {
  for (const key of ['major', 'minor', 'patch']) {
    if (a[key] !== b[key]) return a[key] > b[key] ? 1 : -1;
  }
  const ap = a.prerelease;
  const bp = b.prerelease;
  if (ap.length === 0 && bp.length === 0) return 0;
  if (ap.length === 0) return 1; // a release has higher precedence than any prerelease of the same x.y.z
  if (bp.length === 0) return -1;
  const len = Math.min(ap.length, bp.length);
  for (let i = 0; i < len; i++) {
    const x = ap[i];
    const y = bp[i];
    if (x.numeric && y.numeric) {
      if (x.value !== y.value) return x.value > y.value ? 1 : -1;
    } else if (x.numeric !== y.numeric) {
      return x.numeric ? -1 : 1; // numeric identifiers always have lower precedence than alphanumeric ones
    } else if (x.value !== y.value) {
      return x.value > y.value ? 1 : -1; // ASCII lexical order
    }
  }
  if (ap.length === bp.length) return 0;
  return ap.length > bp.length ? 1 : -1; // a larger set of identifiers has higher precedence
}

// Returns -1, 0 or 1 using SemVer 2.0.0 precedence (build metadata ignored). Throws for invalid input.
export function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) throw new TypeError('compareSemver requires two valid semver versions');
  return compareParsed(pa, pb);
}

const positiveNumber = (value, fallback) => (typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : fallback);

function resolveLimits(options) {
  const nested = options && options.limits && typeof options.limits === 'object' ? options.limits : {};
  const limits = {};
  for (const key of Object.keys(UPDATE_CHECK_LIMITS)) {
    limits[key] = positiveNumber(options && options[key], positiveNumber(nested[key], UPDATE_CHECK_LIMITS[key]));
  }
  return Object.freeze(limits);
}

// The installed version always comes from this package's own package.json (runtime/update-check/index.js -> ../../package.json).
function readInstalledVersion() {
  try {
    const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
    return pkg && typeof pkg.version === 'string' ? pkg.version : '';
  } catch {
    return '';
  }
}

function iso(ms) {
  try {
    return new Date(ms).toISOString();
  } catch {
    return new Date().toISOString();
  }
}

function isAbortError(error) {
  if (!error || typeof error !== 'object') return false;
  return error.name === 'TimeoutError' || error.name === 'AbortError';
}

// Best-effort cancellation of an unconsumed response body so early returns never pin a connection.
// Never throws or rejects: cancellation failures are irrelevant to the caller's degradation path.
const CANCELED_RESPONSES = new WeakSet();
function cancelResponseBody(res) {
  try {
    if (res && typeof res === 'object') {
      if (CANCELED_RESPONSES.has(res)) return Promise.resolve();
      CANCELED_RESPONSES.add(res);
    }
    const body = res && res.body;
    if (!body) return Promise.resolve();
    if (typeof body.cancel === 'function') {
      return Promise.resolve(body.cancel()).catch(() => {});
    }
    if (typeof body.getReader === 'function') {
      const reader = body.getReader();
      return Promise.resolve(reader.cancel()).catch(() => {}).then(() => { try { reader.releaseLock(); } catch {} });
    }
  } catch {}
  return Promise.resolve();
}

// Bounded body read: enforces maxBytes while streaming, so an oversized upstream response is never buffered or parsed.
async function readLimitedText(res, maxBytes) {
  const headers = res && res.headers;
  if (headers && typeof headers.get === 'function') {
    const declared = headers.get('content-length');
    if (declared !== null && declared !== undefined && /^\d+$/.test(String(declared).trim()) && Number(declared) > maxBytes) {
      await cancelResponseBody(res);
      return { tooLarge: true, text: '' };
    }
  }
  const body = res && res.body;
  if (body && typeof body.getReader === 'function') {
    const reader = body.getReader();
    const chunks = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        const chunk = typeof value === 'string' ? new TextEncoder().encode(value) : value;
        total += chunk.byteLength;
        if (total > maxBytes) {
          try { await reader.cancel(); } catch {}
          return { tooLarge: true, text: '' };
        }
        chunks.push(chunk);
      }
    } finally {
      try { reader.releaseLock(); } catch {}
    }
    return { tooLarge: false, text: Buffer.concat(chunks).toString('utf8') };
  }
  if (res && typeof res.arrayBuffer === 'function') {
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.byteLength > maxBytes) return { tooLarge: true, text: '' };
    return { tooLarge: false, text: Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('utf8') };
  }
  if (res && typeof res.text === 'function') {
    const text = await res.text();
    if (typeof text !== 'string') return { tooLarge: false, text: String(text ?? '') };
    if (Buffer.byteLength(text, 'utf8') > maxBytes) return { tooLarge: true, text: '' };
    return { tooLarge: false, text };
  }
  // Minimal synthetic responses (tests) may expose only json(); re-serialize so the size limit and validation still apply.
  if (res && typeof res.json === 'function') {
    const text = JSON.stringify(await res.json());
    const safe = typeof text === 'string' ? text : '';
    if (Buffer.byteLength(safe, 'utf8') > maxBytes) return { tooLarge: true, text: '' };
    return { tooLarge: false, text: safe };
  }
  throw new TypeError('response body unavailable');
}

export function createUpdateCheckService(ctx, options = {}) {
  const opts = options && typeof options === 'object' ? options : {};
  const limits = resolveLimits(opts);
  // checkedAt is always formatted from the wall clock; cache/backoff ages use a monotonic clock so that
  // a backwards system-clock jump cannot pin a success entry or a failure backoff indefinitely.
  const wallNow = typeof opts.now === 'function' ? opts.now : () => Date.now();
  const monoNow = typeof opts.monoNow === 'function' ? opts.monoNow
    : (typeof opts.now === 'function' ? wallNow : () => {
      try { return performance.now(); } catch { return Date.now(); }
    });
  const fetchImpl = typeof opts.fetchImpl === 'function' ? opts.fetchImpl : globalThis.fetch;
  // options.source exists only so tests can point at a synthetic registry; production always uses the fixed constant.
  const source = typeof opts.source === 'string' && opts.source ? opts.source : UPDATE_CHECK_SOURCE;
  const installed = typeof opts.version === 'string' && opts.version ? opts.version : readInstalledVersion();

  let cache = null; // { ok: boolean, at: number, result: object } — memory only
  let inFlight = null;
  let disposed = false;
  let activeController = null;

  const failure = (reason, at) => ({
    schema: UPDATE_CHECK_SCHEMA,
    installed,
    latest: null,
    updateAvailable: false,
    checkedAt: iso(at),
    unavailable: true,
    reason,
    source,
    cached: false,
  });

  const settleFailure = reason => {
    const at = wallNow();
    const atMono = monoNow();
    if (disposed) return failure('DISPOSED', at);
    const result = failure(reason, at);
    cache = { ok: false, at: atMono, result };
    return result;
  };

  async function runFetch() {
    if (disposed) return failure('DISPOSED', wallNow());
    let controller = null;
    try { controller = new AbortController(); } catch { controller = null; }
    activeController = controller;
    const timeoutSignal = AbortSignal.timeout(limits.timeoutMs);
    let signal = timeoutSignal;
    if (controller && typeof AbortSignal.any === 'function') {
      try { signal = AbortSignal.any([timeoutSignal, controller.signal]); } catch { signal = timeoutSignal; }
    }
    try {
      let res;
      try {
        // The only outbound request this module can ever make: fixed GET, JSON accept, constant User-Agent,
        // redirects rejected, hard timeout, no credentials, no body, no query string, no local data.
        res = await fetchImpl(source, {
          method: 'GET',
          headers: { Accept: 'application/json', 'User-Agent': UPDATE_CHECK_USER_AGENT },
          redirect: 'error',
          signal,
          credentials: 'omit',
        });
      } catch (error) {
        return settleFailure(isAbortError(error) ? 'TIMEOUT' : 'NETWORK');
      }
      if (disposed) {
        await cancelResponseBody(res);
        return failure('DISPOSED', wallNow());
      }
      const status = Number(res && res.status);
      const ok = Boolean(res) && (res.ok === true || (res.ok === undefined && Number.isFinite(status) && status >= 200 && status < 300));
      if (!ok) {
        await cancelResponseBody(res);
        return settleFailure(Number.isInteger(status) && status >= 100 && status <= 599 ? 'HTTP_' + status : 'HTTP_ERROR');
      }
      let read;
      try {
        read = await readLimitedText(res, limits.maxBytes);
      } catch (error) {
        await cancelResponseBody(res);
        return settleFailure(isAbortError(error) ? 'TIMEOUT' : 'NETWORK');
      }
      if (disposed) {
        await cancelResponseBody(res);
        return failure('DISPOSED', wallNow());
      }
      if (read.tooLarge) {
        await cancelResponseBody(res);
        return settleFailure('BODY_TOO_LARGE');
      }
      let doc;
      try { doc = JSON.parse(read.text); } catch { return settleFailure('INVALID_JSON'); }
      const latest = doc && typeof doc === 'object' && !Array.isArray(doc) ? doc.version : undefined;
      if (typeof latest !== 'string' || !isValidSemver(latest)) return settleFailure('INVALID_VERSION');
      const parsedLatest = parseSemver(latest);
      const parsedInstalled = parseSemver(installed);
      const at = wallNow();
      const atMono = monoNow();
      if (disposed) return failure('DISPOSED', at);
      const result = {
        schema: UPDATE_CHECK_SCHEMA,
        installed,
        latest,
        updateAvailable: parsedInstalled !== null && compareParsed(parsedLatest, parsedInstalled) > 0,
        checkedAt: iso(at),
        cached: false,
        source,
        releaseUrl: UPDATE_CHECK_RELEASE_BASE + latest,
        npmUrl: UPDATE_CHECK_NPM_BASE + latest,
      };
      cache = { ok: true, at: atMono, result };
      return result;
    } finally {
      if (activeController === controller) activeController = null;
    }
  }

  // options.force is a service-only capability (forceRefresh / check({force:true})); the HTTP route never passes it.
  // Cached successes are served for ttlMs. Failed attempts are replayed for retryMs (or minRefreshMs for force).
  // force bypasses TTL/backoff but never starts a new network attempt sooner than minRefreshMs after the previous one.
  // Concurrent callers share the single inFlight promise.
  function check(options) {
    const force = options === true || (options !== null && typeof options === 'object' && options.force === true);
    if (disposed) return Promise.resolve(failure('DISPOSED', wallNow()));
    // A non-force caller with a fresh success cache is served from cache even while a service-only
    // force refresh is in flight (its eventual failure must not drag plain callers into it).
    if (cache) {
      const age = monoNow() - cache.at;
      const freshAge = Number.isFinite(age) && age >= 0; // negative age (clock moved backwards) counts as expired
      if (cache.ok) {
        const mayForce = freshAge && force && age >= limits.minRefreshMs;
        if (!mayForce && freshAge && (force ? age < limits.minRefreshMs : age < limits.ttlMs)) {
          return Promise.resolve({ ...cache.result, cached: true });
        }
      }
    }
    if (inFlight) return inFlight;
    if (cache && !cache.ok) {
      const age = monoNow() - cache.at;
      const freshAge = Number.isFinite(age) && age >= 0;
      if (freshAge && age < limits.minRefreshMs) return Promise.resolve({ ...cache.result, cached: false });
      if (!force && freshAge && age < limits.retryMs) return Promise.resolve({ ...cache.result, cached: false });
    }
    let p;
    p = runFetch()
      .catch(() => {
        try { return settleFailure('UNAVAILABLE'); } catch { return failure('UNAVAILABLE', wallNow()); }
      })
      .finally(() => { if (inFlight === p) inFlight = null; });
    inFlight = p;
    return p;
  }

  function forceRefresh() {
    return check({ force: true });
  }

  function snapshot() {
    if (!cache) return null;
    return { ...cache.result, cached: cache.ok };
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    cache = null;
    inFlight = null;
    try { if (activeController) activeController.abort(); } catch {}
    activeController = null;
  }

  return { schema: UPDATE_CHECK_SCHEMA, installed, source, limits, check, forceRefresh, snapshot, dispose };
}

function normalizeDisposer(value) {
  if (typeof value === 'function') return value;
  if (value && typeof value.dispose === 'function') return () => value.dispose();
  return null;
}

export function mountUpdateCheck(ctx, options = {}) {
  const service = createUpdateCheckService(ctx, options);
  const fetchService = ctx && ctx.connection && ctx.connection.fetch ? ctx.connection.fetch : null;
  const canRegister = Boolean(fetchService) && typeof fetchService.register === 'function';
  let registered = false;
  let unregister = null;

  const fallbackFailure = () => ({
    schema: UPDATE_CHECK_SCHEMA,
    installed: service.installed,
    latest: null,
    updateAvailable: false,
    checkedAt: new Date().toISOString(),
    unavailable: true,
    reason: 'UNAVAILABLE',
    source: service.source,
    cached: false,
  });

  // The route reads nothing from the request except its method: no IP, session, cookies, query or headers are read,
  // logged or forwarded. Failures always degrade to HTTP 200 JSON; the upstream body/stack is never echoed.
  const handler = async request => {
    const method = request && typeof request.method === 'string' ? request.method.toUpperCase() : 'GET';
    if (method !== 'GET') {
      return Response.json(
        { schema: UPDATE_CHECK_SCHEMA, unavailable: true, reason: 'METHOD_NOT_ALLOWED' },
        { status: 405, headers: { ...ROUTE_HEADERS, Allow: 'GET' } },
      );
    }
    try {
      const result = await service.check();
      return Response.json(result, { status: 200, headers: { ...ROUTE_HEADERS } });
    } catch {
      return Response.json(fallbackFailure(), { status: 200, headers: { ...ROUTE_HEADERS } });
    }
  };

  const route = { path: UPDATE_CHECK_PATH, methods: ['GET'], requestBody: 'buffered', fetch: handler };

  function cleanup() {
    const fn = unregister;
    unregister = null;
    registered = false;
    if (fn) {
      try { fn(); } catch {}
    }
  }

  function register() {
    if (registered || !canRegister) return cleanup;
    try {
      const result = fetchService.register(route);
      registered = true;
      const raw = normalizeDisposer(result);
      unregister = raw ? () => { try { raw(); } catch {} } : null;
    } catch {
      registered = false;
      unregister = null;
    }
    return cleanup;
  }

  // Unregisters the route and stops the service (aborting any in-flight request, dropping the memory cache).
  function unmount() {
    cleanup();
    service.dispose();
  }

  if (canRegister) {
    let boundByEffect = false;
    if (typeof ctx.effect === 'function') {
      try {
        ctx.effect(() => {
          register();
          return unmount;
        }, 'lanverse-omni: read-only update check route');
        boundByEffect = true;
      } catch {
        boundByEffect = false;
      }
    }
    if (!boundByEffect) register();
  }

  return {
    ...service,
    get registered() { return registered; },
    dispose: unmount,
  };
}
