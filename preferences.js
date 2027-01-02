import { createHash } from 'node:crypto';
export const PREFERENCES_PATH = '/api/dsh-omni/preferences';
export const PREFERENCES_RESTORE_PATH = '/api/dsh-omni/preferences/restore';
export const PREFERENCES_VERSION = 4;
// Only genuinely managed display preferences are persisted/backed up. Removed progress hints and legacy capability/grant keys are ignored, never rewritten or honored as gates.
export const PREFERENCE_KEYS = Object.freeze(['showTitles','refreshSeconds']);
export const BACKUP_SPEC = Object.freeze({ name:'lanverse_omni_preferences', version:1, layout:'per-record', tables:{ snapshots:{} } });
const headers = { 'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff' };
const reply = (body, status = 200) => Response.json(body, { status, headers });
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const normalized = value => ({ showTitles:value.showTitles, refreshSeconds:value.refreshSeconds });
const validPreferences = value => record(value) && Object.keys(value).length === PREFERENCE_KEYS.length && PREFERENCE_KEYS.every(key => Object.hasOwn(value, key)) &&
  typeof value.showTitles === 'boolean' && [2,5,10].includes(value.refreshSeconds);

/** Pure migration from any older raw/backed-up shape. Legacy collaboration/messaging grant fields are ignored. */
export function migratePreferences(value) {
  const input = record(value) ? value : {};
  return normalized({ showTitles:typeof input.showTitles === 'boolean' ? input.showTitles : true,
    refreshSeconds:[2,5,10].includes(input.refreshSeconds) ? input.refreshSeconds : 2 });
}
const backupSchema = { parse(value) {
  if (!record(value) || ![2,3,4].includes(value.version) || !Number.isSafeInteger(value.savedAt) || value.savedAt < 0 || !record(value.preferences)) {
    throw new TypeError('invalid Lanverse Omni preferences backup');
  }
  const parsed = migratePreferences(value.preferences);
  if (!validPreferences(parsed)) throw new TypeError('invalid Lanverse Omni preferences backup values');
  return { version:PREFERENCES_VERSION, savedAt:value.savedAt, preferences:parsed };
} };
const BACKUP_DOMAIN = { ...BACKUP_SPEC, tables:{ snapshots:{ valueSchema:backupSchema } } };
const baselineOf = preferences => 'v4:' + createHash('sha256').update(JSON.stringify(migratePreferences(preferences))).digest('hex');
const parseExpected = expected => { try { return JSON.parse(expected); } catch { return undefined; } };
const matchesBase = (expected, current) => {
  if (expected === null || expected === undefined) return true;
  if (expected === baselineOf(current)) return true;
  const value = parseExpected(expected); if (!record(value)) return false;
  // Old plain-JSON baselines (v1/v2/v3 shapes with legacy keys) compare only the still-managed display fields.
  return JSON.stringify(migratePreferences(value)) === JSON.stringify(current);
};

export function mountPreferences(ctx, read) {
  const entry = () => ctx.fiber.entry;
  const editor = () => ctx.get('configEditor');
  let saving = false, stopped = false, domain = null, table = null, latest = null;
  const backupInfo = () => latest ? { available:true, version:latest.version, savedAt:latest.savedAt, preferences:latest.preferences } : { available:false };
  const readCurrent = () => migratePreferences(read());
  const current = () => ({ version:PREFERENCES_VERSION, baseline:baselineOf(readCurrent()), writable:Boolean(entry() && editor()), preferences:readCurrent(), backup:backupInfo() });
  const putBackup = async preferences => {
    if (!table) throw new Error('backup unavailable');
    const snapshot = backupSchema.parse({ version:PREFERENCES_VERSION, savedAt:Date.now(), preferences:migratePreferences(preferences) });
    await table.put('latest', snapshot); latest = snapshot;
  };
  const opening = Promise.resolve().then(async () => {
    if (!ctx.storageDomain?.open) return;
    try {
      const opened = await ctx.storageDomain.open(BACKUP_DOMAIN);
      if (stopped) { await opened.close(); return; }
      domain = opened; table = opened.table('snapshots');
      let corrupt = false;
      try {
        for (const [key, value] of table.entries()) if (key === 'latest') {
          try { latest = backupSchema.parse(value); } catch { latest = null; corrupt = true; }
        }
      } catch {
        corrupt = true; latest = null;
        try { const value = await table.get?.('latest'); if (value !== undefined) latest = backupSchema.parse(value); } catch { latest = null; }
      }
      if (corrupt && !latest) { try { await table.delete?.('latest'); } catch {} }
      if (!latest) { try { await putBackup(readCurrent()); } catch { latest = null; } }
    } catch { table = null; latest = null; }
  }).catch(() => { table = null; latest = null; });
  const backupReady = async () => { await opening; };
  ctx.effect(() => async () => { stopped = true; await opening; await domain?.close(); domain = null; table = null; }, 'lanverse-omni: preferences backup store');
  const clientError = request => {
    const site = request.headers.get('sec-fetch-site');
    if (site && site !== 'same-origin' && site !== 'none') return { status:403, error:'origin' };
    if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return { status:415, error:'format' };
    return null;
  };
  const readJson = async (request, max) => {
    const invalid = clientError(request); if (invalid) return { error:invalid };
    try { const text = await request.text(); if (text.length > max) return { error:{ status:413, error:'size' } }; const value = JSON.parse(text); return record(value) ? { value } : { error:{ status:422, error:'value' } }; }
    catch { return { error:{ status:400, error:'format' } }; }
  };
  const scalarPatch = (incoming, before) => {
    const allowed = new Set(PREFERENCE_KEYS);
    if (!Object.keys(incoming).every(key => allowed.has(key))) return null;
    const value = { ...before };
    if (Object.hasOwn(incoming, 'showTitles')) { if (typeof incoming.showTitles !== 'boolean') return null; value.showTitles = incoming.showTitles; }
    if (Object.hasOwn(incoming, 'refreshSeconds')) { if (![2,5,10].includes(incoming.refreshSeconds)) return null; value.refreshSeconds = incoming.refreshSeconds; }
    return value;
  };
  const confirm = values => {
    const result = current();
    if (!PREFERENCE_KEYS.every(key => JSON.stringify(result.preferences[key]) === JSON.stringify(values[key]))) return reply({ error:'unconfirmed' }, 409);
    return reply(result);
  };
  ctx.effect(() => ctx.connection.fetch.register({
    path:PREFERENCES_PATH, methods:['GET', 'POST'], requestBody:'buffered',
    async fetch(request) {
      await backupReady();
      if (request.method === 'GET') return reply(current());
      if (request.method !== 'POST') return reply({ error:'method' }, 405);
      const parsed = await readJson(request, 8192); if (parsed.error) return reply({ error:parsed.error.error }, parsed.error.status);
      const target = entry(), configEditor = editor();
      if (!target || !configEditor) return reply({ error:'readOnly' }, 503);
      if (saving) return reply({ error:'busy' }, 409);
      saving = true;
      try {
        const before = readCurrent(), requested = scalarPatch(parsed.value, before);
        if (!requested || !validPreferences(requested)) return reply({ error:'value' }, 422);
        if (!matchesBase(request.headers.get('x-omni-base'), before)) return reply({ error:'conflict' }, 409);
        const changed = PREFERENCE_KEYS.some(key => JSON.stringify(before[key]) !== JSON.stringify(requested[key]));
        if (changed) {
          try { await putBackup(before); } catch { return reply({ error:'backupFailed' }, 409); }
          await configEditor.edit(target, raw => { const latest=readCurrent(); if (!matchesBase(request.headers.get('x-omni-base'), latest)) throw new Error('conflict'); return { ...raw, showTitles:requested.showTitles, refreshSeconds:requested.refreshSeconds }; });
        }
        return confirm(requested);
      } catch { return reply({ error:'writeFailed' }, 409); } finally { saving = false; }
    },
  }), 'lanverse-omni: owner-only preferences route');
  ctx.effect(() => ctx.connection.fetch.register({
    path:PREFERENCES_RESTORE_PATH, methods:['POST'], requestBody:'buffered',
    async fetch(request) {
      await backupReady();
      const parsed = await readJson(request, 8192); if (parsed.error) return reply({ error:parsed.error.error }, parsed.error.status);
      const target = entry(), configEditor = editor();
      if (!target || !configEditor) return reply({ error:'readOnly' }, 503);
      if (saving) return reply({ error:'busy' }, 409);
      if (!latest) return reply({ error:'noBackup' }, 409);
      const body = parsed.value;
      if (body.confirm !== true || !Number.isSafeInteger(body.backup_saved_at) || !(typeof body.expected_baseline === 'string' || record(body.expected))) return reply({ error:'confirmationRequired' }, 422);
      saving = true;
      try {
        const before = readCurrent();
        if (body.backup_saved_at !== latest.savedAt) return reply({ error:'staleBackup', backup:backupInfo() }, 409);
        const baseMatches = typeof body.expected_baseline === 'string' ? body.expected_baseline === baselineOf(before) : JSON.stringify(migratePreferences(body.expected)) === JSON.stringify(before);
        if (!baseMatches) return reply({ error:'conflict', preferences:before, baseline:baselineOf(before) }, 409);
        // Only the currently managed display preferences are restored. Legacy progress/grant fields in older
        // backups are ignored and can never resurrect authorization or any capability gate.
        const restored = migratePreferences(latest.preferences);
        if (PREFERENCE_KEYS.some(key => JSON.stringify(before[key]) !== JSON.stringify(restored[key]))) {
          // Preserve the pre-restore state as a rollback point before applying the restore.
          try { await putBackup(before); } catch { return reply({ error:'backupFailed' }, 409); }
          await configEditor.edit(target, raw => { const latestNow=readCurrent(); const still=(typeof body.expected_baseline === 'string' ? body.expected_baseline === baselineOf(latestNow) : JSON.stringify(migratePreferences(body.expected)) === JSON.stringify(latestNow)); if(!still) throw new Error('conflict'); return { ...raw, showTitles:restored.showTitles, refreshSeconds:restored.refreshSeconds }; });
        }
        return confirm(restored);
      } catch { return reply({ error:'restoreFailed' }, 409); } finally { saving = false; }
    },
  }), 'lanverse-omni: owner-only preferences restore route');
}
