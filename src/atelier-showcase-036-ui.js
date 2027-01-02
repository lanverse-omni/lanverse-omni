/* DEV-113 · website-like product dashboard component. Own settings/draft/backup behavior preserved; all detection is conservative local metadata. */
function createGlassAtelier036(React, ReactDOM) {
  const h = React.createElement;
  const { useState, useEffect, useRef, useId } = React;
  const KEYS = ['showTitles','refreshSeconds'];
  const same = (key, a, b) => a === b;
  const matching = (a, b) => KEYS.every(key => same(key, a?.[key], b?.[key]));
  const valid = d => d?.version === 4 && typeof d.writable === 'boolean' && typeof d.baseline === 'string' && d.preferences && KEYS.every(k => Object.hasOwn(d.preferences, k)) && Object.keys(d.preferences).length === KEYS.length && typeof d.preferences.showTitles === 'boolean' && [2,5,10].includes(d.preferences.refreshSeconds);
  const payload = value => Object.fromEntries(KEYS.map(k => [k, value[k]]));
  /* DEV-124 / 1.1.2 · read-only update badge. One same-origin GET on mount, with bounded silent retries after a failed check; any doubt keeps it hidden. */
  const UPDATE_CHECK_PATH = 'api/dsh-omni/update-check';
  const UPDATE_CHECK_SCHEMA = 'lanverse-omni.update-check.v1';
  const UPDATE_RELEASE_PREFIX = 'https://github.com/lanverse-omni/lanverse-omni/releases/';
  const UPDATE_RELEASE_FALLBACK = 'https://github.com/lanverse-omni/lanverse-omni/releases';
  /* SemVer 2.0.0 grammar shared with the Host update-check route: optional prerelease and +build metadata; build metadata is ignored for precedence. */
  const UPDATE_VERSION_RE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*))*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;
  const UPDATE_VERSION_MAX_LENGTH = 128;
  const UPDATE_RETRY_DELAY_MS = 2500;
  const UPDATE_MAX_ATTEMPTS = 4;
  const parseUpdateVersion = value => {
    if (typeof value !== 'string' || value.length === 0 || value.length > UPDATE_VERSION_MAX_LENGTH) return null;
    const match = UPDATE_VERSION_RE.exec(value);
    if (!match) return null;
    const core = [Number(match[1]), Number(match[2]), Number(match[3])];
    const pre = match[4] ? match[4].split('.') : [];
    return { core, pre };
  };
  const compareUpdateVersions = (a, b) => {
    for (let i = 0; i < 3; i += 1) if (a.core[i] !== b.core[i]) return a.core[i] > b.core[i] ? 1 : -1;
    if (!a.pre.length && !b.pre.length) return 0;
    if (!a.pre.length) return 1;
    if (!b.pre.length) return -1;
    const len = Math.max(a.pre.length, b.pre.length);
    for (let i = 0; i < len; i += 1) {
      const x = a.pre[i], y = b.pre[i];
      if (x === undefined) return -1;
      if (y === undefined) return 1;
      const xn = /^\d+$/.test(x), yn = /^\d+$/.test(y);
      if (xn && yn) { const d = Number(x) - Number(y); if (d !== 0) return d > 0 ? 1 : -1; }
      else if (xn !== yn) return xn ? -1 : 1;
      else if (x !== y) return x > y ? 1 : -1;
    }
    return 0;
  };
  const safeUpdateReleaseUrl = value => (typeof value === 'string' && value.startsWith(UPDATE_RELEASE_PREFIX) && !/[\s"'<>\\]/.test(value) ? value : UPDATE_RELEASE_FALLBACK);
  const fillUpdateCopy = (template, version) => String(template).replace('{v}', version);
  const readUpdateBadge = (response, fallbackInstalled) => {
    if (!response || response.kind !== 'connected') return null;
    const data = response.data;
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    if (data.schema !== UPDATE_CHECK_SCHEMA || data.updateAvailable !== true || data.unavailable === true) return null;
    const latest = parseUpdateVersion(data.latest) ? data.latest : null;
    if (!latest) return null;
    const installed = parseUpdateVersion(data.installed) ? data.installed : (parseUpdateVersion(fallbackInstalled) ? fallbackInstalled : null);
    if (!installed) return null;
    if (compareUpdateVersions(parseUpdateVersion(latest), parseUpdateVersion(installed)) <= 0) return null;
    return { latest, installed, href: safeUpdateReleaseUrl(data.releaseUrl) };
  };
  const makeAbortController = () => { try { return typeof AbortController === 'function' ? new AbortController() : null; } catch (_) { return null; } };
  const makeTimeoutSignal = ms => {
    try { if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') return { signal: AbortSignal.timeout(ms), cleanup: () => {} }; } catch (_) {}
    const controller = makeAbortController();
    if (!controller) return null;
    let timer = null;
    try { timer = setTimeout(() => { try { controller.abort(); } catch (_) {} }, ms); } catch (_) {}
    return { signal: controller.signal, cleanup: () => { try { if (timer) clearTimeout(timer); } catch (_) {} } };
  };
  async function request(path, signal, options = {}) {
    const timeout = makeTimeoutSignal(options.method ? 8000 : 5000);
    let combined = signal || null;
    let unlink = () => {};
    try {
      if (signal && timeout && timeout.signal) {
        if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.any === 'function') combined = AbortSignal.any([signal, timeout.signal]);
        else if (typeof AbortController === 'function') {
          const both = new AbortController();
          const onAbort = () => { try { both.abort(); } catch (_) {} };
          if (signal.aborted || timeout.signal.aborted) onAbort();
          else {
            try { signal.addEventListener('abort', onAbort, { once: true }); timeout.signal.addEventListener('abort', onAbort, { once: true }); } catch (_) {}
            unlink = () => { try { signal.removeEventListener('abort', onAbort); } catch (_) {} try { timeout.signal.removeEventListener('abort', onAbort); } catch (_) {} };
          }
          combined = both.signal;
        } else combined = signal;
      } else if (timeout && timeout.signal) combined = timeout.signal;
      const url = new URL(path, document.baseURI);
      if (url.origin !== location.origin) return { kind: 'offline' };
      const init = { credentials: 'same-origin', mode: 'same-origin', redirect: 'error', cache: 'no-store', ...options };
      if (combined) init.signal = combined;
      const response = await fetch(url, init);
      if (!response.ok) return { kind: response.status === 401 || response.status === 403 ? 'denied' : response.status === 404 ? 'missing' : 'http', status: response.status };
      if (!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') ?? '')) return { kind: 'invalid' };
      return { kind: 'connected', data: await response.json() };
    } catch (error) { return { kind: timeout && timeout.signal && timeout.signal.aborted ? 'timeout' : error instanceof SyntaxError ? 'invalid' : 'offline' }; }
    finally { try { unlink(); } catch (_) {} try { if (timeout && timeout.cleanup) timeout.cleanup(); } catch (_) {} }
  }
  function reconcile(data, candidate) {
    const matches = !candidate || matching(data.preferences, candidate);
    return { settings: { kind: 'ready', version: data.version, baseline: data.baseline, writable: data.writable, backup: data.backup, preferences: data.preferences }, draft: matches ? data.preferences : candidate, feedback: candidate ? matches ? 'saved' : 'differs' : '' };
  }
  function Glyph({ name, size = 20 }) {
    const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false' };
    const P = d => h('path', { d });
    const C = (cx, cy, r) => h('circle', { cx, cy, r });
    const R = (x, y, width, height, rx) => h('rect', { x, y, width, height, rx });
    if (name === 'heart') return h('svg', p, P('M12 20.3S4.3 15.8 4.3 9.9A4.5 4.5 0 0 1 12 7.1a4.5 4.5 0 0 1 7.7 2.8c0 5.9-7.7 10.4-7.7 10.4Z'), P('M8.7 11c.2 1.7 1.2 2.9 2.9 3.6'));
    if (name === 'coin') return h('svg', p, C(12, 12, 8.6), P('M9 8.4l3 3.8 3-3.8M12 12.2v4.9M9.2 13.9h5.6'));
    if (name === 'windows') return h('svg', p, R(3.2, 4.5, 11.2, 11.2, 2.8), P('M14.4 7.8h3.9a2.5 2.5 0 0 1 2.5 2.5v5.8a3.1 3.1 0 0 1-3.1 3.1h-5.2a2.5 2.5 0 0 1-2.5-2.5v-1.3'), P('M8.7 10.2h.1M12.2 13.7h.1'));
    if (name === 'bookmark') return h('svg', p, P('M6.6 4.6h10.8a1 1 0 0 1 1 1v14.7L12 16.4l-6.4 3.9V5.6a1 1 0 0 1 1-1Z'), P('M9.2 9.1h5.6'));
    if (name === 'search') return h('svg', p, C(10.7, 10.7, 6.4), P('m15.5 15.5 4.9 4.9'));
    if (name === 'shield') return h('svg', p, P('M12 3.2 19 6v5.2c0 4.3-2.8 7.4-7 9.5-4.2-2.1-7-5.2-7-9.5V6l7-2.8Z'), P('m8.7 11.9 2.3 2.3 4.5-4.8'));
    if (name === 'next') return h('svg', p, P('M5 12h13M13.2 7.2l4.8 4.8-4.8 4.8'));
    if (name === 'progress') return h('svg', p, C(12, 12, 8.6), P('M12 7.4V12l3.1 2.1'));
    if (name === 'spark') return h('svg', p, P('m12 3.2 1.7 5.1L19 10l-5.3 1.7L12 16.8l-1.7-5.1L5 10l5.3-1.7L12 3.2Z'), P('m18.5 15.2.8 2.3 2.3.8-2.3.8-.8 2.3-.8-2.3-2.3-.8 2.3-.8.8-2.3Z'));
    if (name === 'list') return h('svg', p, R(4.2, 4.6, 15.6, 15.2, 3), P('M8 9.5h8M8 13h8M8 16.4h5'));
    if (name === 'pulse') return h('svg', p, P('M2.8 12h4.1l2.1-5.1 4.2 10.2 2.3-5.1h5.7'));
    if (name === 'check') return h('svg', { ...p, strokeWidth: 2.2 }, P('m5 12.5 4.3 4.3L19 7'));
    if (name === 'copy') return h('svg', p, R(8.3, 8.3, 11.2, 11.2, 2.4), P('M15.7 8.3V6.4a2.1 2.1 0 0 0-2.1-2.1H6.4a2.1 2.1 0 0 0-2.1 2.1v7.2a2.1 2.1 0 0 0 2.1 2.1h1.9'));
    if (name === 'refresh') return h('svg', p, P('M19.2 8.2a7.8 7.8 0 1 0 .5 7.1M19.2 3.8v4.5h-4.5'));
    if (name === 'archive') return h('svg', p, R(3.8, 4.2, 16.4, 4.8, 1.6), P('M5.8 9v9.2a1.8 1.8 0 0 0 1.8 1.8h8.8a1.8 1.8 0 0 0 1.8-1.8V9M9.7 13.1h4.6'));
    if (name === 'chevron') return h('svg', { ...p, strokeWidth: 2 }, P('m6 9 6 6 6-6'));
    if (name === 'close') return h('svg', { ...p, strokeWidth: 2 }, P('m6 6 12 12M18 6 6 18'));
    if (name === 'names') return h('svg', p, P('M4 7h16M4 12h10M4 17h7'), C(18, 16, 2.4));
    if (name === 'clock') return h('svg', p, C(12, 12, 8.4), P('M12 7.5V12l3 2'));
    if (name === 'sliders') return h('svg', p, P('M4 7h8M16 7h4M4 17h4M12 17h8'), C(14, 7, 2), C(10, 17, 2));
    if (name === 'copycheck') return h('svg', p, P('M8.7 12.2 11 14.5l4.4-4.8'), P('M20 11.5V6.8a2.2 2.2 0 0 0-2.2-2.2H9.6a2.2 2.2 0 0 0-2.2 2.2v.2M4 8.7h-.1A1.9 1.9 0 0 0 2 10.6v6.9A2.4 2.4 0 0 0 4.4 20h6.8a2.2 2.2 0 0 0 2.2-2.2v-.2'));
    return h('svg', p, C(12, 12, 8.5), P('M12 10.6V17M12 7.2v.2'));
  }
  return function GlassAtelier036({ t, lang, generation, MemoryPanel, EventInbox, WorkbenchPanel, Icon }) {
    const en = Boolean(lang) && String(lang).toLowerCase().startsWith('en');
    const C = OMNI036_CONTENT[en ? 'en' : 'zh'];
    const NAV = [C.nav[0], C.nav[1], ['om36-workbench', en ? 'Workbench' : '工作台'], C.nav[2], C.nav[3]];
    const VER = typeof OMNI_UI_VERSION !== 'undefined' ? OMNI_UI_VERSION : '1.1.3';
    const [settings, setSettings] = useState({ kind: 'loading' });
    const [draft, setDraft] = useState(null);
    const [feedback, setFeedback] = useState('');
    const [busy, setBusy] = useState(false);
    const [confirmRestore, setConfirmRestore] = useState(false);
    const [backupOpen, setBackupOpen] = useState(false);
    const [detail, setDetail] = useState(null);
    const [filter, setFilter] = useState('all');
    const [dark, setDark] = useState(false);
    const [activeNav, setActiveNav] = useState('om36-overview');
    const [check, setCheck] = useState({ state: 'idle', results: [], at: null });
    const [updateBadge, setUpdateBadge] = useState(null);
    const [copy, setCopy] = useState({ key: '', state: 'idle' });
    const edits = useRef(null), requests = useRef(null), triggerRef = useRef(null), lastTrigger = useRef(null), dialogRef = useRef(null), uid = useId();
    const rootRef = useRef(null), checkRef = useRef(null), checkSeq = useRef(0), checkAbort = useRef(null), copyTimer = useRef(null);
    const balanceStore = typeof balanceReportPreferences !== 'undefined' ? balanceReportPreferences : null;
    const nextActionStore = typeof nextSuggestionPreferences !== 'undefined' ? nextSuggestionPreferences : null;
    const [balanceReport, setBalanceReport] = useState(() => { try { return balanceStore?.getSnapshot?.() ?? { enabled: false, temporary: false }; } catch (_) { return { enabled: false, temporary: false }; } });
    const [nextAction, setNextAction] = useState(() => { try { return nextActionStore?.getSnapshot?.() ?? { enabled: false, temporary: false }; } catch (_) { return { enabled: false, temporary: false }; } });
    const brandSrc = typeof OMNI_BRAND_IMAGE !== 'undefined' ? OMNI_BRAND_IMAGE : '';
    useEffect(() => { const read = () => { try { return document.body?.hasAttribute('data-ds-dark-theme') || document.documentElement?.hasAttribute('data-ds-dark-theme'); } catch (_) { return false; } }; const sync = () => { const next = Boolean(read()); setDark(prev => prev === next ? prev : next); }; sync(); let mo, mq; try { mo = new MutationObserver(sync); mo.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme','class'] }); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-ds-dark-theme','class'] }); } catch (_) {} try { mq = window.matchMedia('(prefers-color-scheme: dark)'); mq.addEventListener?.('change', sync); } catch (_) {} return () => { try { mo?.disconnect(); } catch (_) {} try { mq?.removeEventListener?.('change', sync); } catch (_) {} }; }, []);
    useEffect(() => { try { setBalanceReport(balanceStore?.getSnapshot?.() ?? { enabled: false, temporary: false }); } catch (_) {} let off; try { off = balanceStore?.subscribe?.(() => { try { setBalanceReport(balanceStore.getSnapshot()); } catch (_) {} }); } catch (_) {} return () => { try { off?.(); } catch (_) {} }; }, [balanceStore]);
    useEffect(() => { try { setNextAction(nextActionStore?.getSnapshot?.() ?? { enabled: false, temporary: false }); } catch (_) {} let off; try { off = nextActionStore?.subscribe?.(() => { try { setNextAction(nextActionStore.getSnapshot()); } catch (_) {} }); } catch (_) {} return () => { try { off?.(); } catch (_) {} }; }, [nextActionStore]);
    useEffect(() => () => { checkSeq.current += 1; try { checkAbort.current?.abort(); } catch (_) {} if (copyTimer.current) clearTimeout(copyTimer.current); }, []);
    useEffect(() => {
      let alive = true, settled = false, inFlight = false, attempts = 0, delayed = false, retryTimer = null, controller = null;
      const removeListeners = () => {
        try { window.removeEventListener?.('online', onOnline); } catch (_) {}
        try { document.removeEventListener?.('visibilitychange', onVisibility); } catch (_) {}
      };
      const stopRetrying = () => {
        settled = true;
        if (retryTimer) { try { clearTimeout(retryTimer); } catch (_) {} retryTimer = null; }
        removeListeners();
      };
      const scheduleRetry = () => {
        if (settled || !alive || attempts >= UPDATE_MAX_ATTEMPTS) { removeListeners(); return; }
        if (delayed) return;
        delayed = true;
        retryTimer = setTimeout(() => { retryTimer = null; if (alive && !settled) void loadUpdate(); }, UPDATE_RETRY_DELAY_MS);
      };
      const loadUpdate = async () => {
        if (!alive || settled || inFlight || attempts >= UPDATE_MAX_ATTEMPTS) return;
        attempts += 1; inFlight = true;
        const current = makeAbortController(); controller = current;
        try {
          const response = await request(UPDATE_CHECK_PATH, current ? current.signal : undefined);
          if (!alive || (current && current.signal && current.signal.aborted)) return;
          const data = response && response.data;
          if (response && response.kind === 'connected' && data && typeof data === 'object' && !Array.isArray(data) && data.schema === UPDATE_CHECK_SCHEMA) {
            stopRetrying();
            const badge = readUpdateBadge(response, VER);
            if (badge) setUpdateBadge(badge);
          } else scheduleRetry();
        } catch (_) { /* read-only check is best-effort and always silent */
          if (alive) scheduleRetry();
        } finally { if (controller === current) { controller = null; inFlight = false; } }
      };
      const onOnline = () => { if (alive && !settled) void loadUpdate(); };
      const onVisibility = () => { try { if (document.visibilityState === 'visible') void loadUpdate(); } catch (_) {} };
      try { window.addEventListener?.('online', onOnline); } catch (_) {}
      try { document.addEventListener?.('visibilitychange', onVisibility); } catch (_) {}
      void loadUpdate();
      return () => {
        alive = false; settled = true;
        if (retryTimer) { try { clearTimeout(retryTimer); } catch (_) {} retryTimer = null; }
        removeListeners();
        try { controller?.abort?.(); } catch (_) {}
      };
    }, []);
    useEffect(() => { const root = rootRef.current; if (!root) return undefined; let raf = 0; const calc = () => { raf = 0; let cur = NAV[0][0]; const y = root.scrollTop + 155; for (const [id] of NAV) { const el = document.getElementById(id); if (!el) continue; const top = el.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop; if (top <= y) cur = id; } setActiveNav(prev => prev === cur ? prev : cur); }; const onScroll = () => { if (!raf) raf = requestAnimationFrame(calc); }; root.addEventListener('scroll', onScroll, { passive: true }); calc(); return () => { root.removeEventListener('scroll', onScroll); if (raf) cancelAnimationFrame(raf); }; }, [en]);
    if (!requests.current) requests.current = { settings: { controller: null, start() { try { this.controller?.abort(); } catch (_) {} this.controller = makeAbortController(); return this.controller ? this.controller.signal : undefined; }, stop() { try { this.controller?.abort(); } catch (_) {} } } };
    const preferencesPath = 'api/dsh-omni/preferences';
    const refreshSettings = async (candidate = null) => {
      const owner = typeof generation?.getSnapshot === 'function' ? generation.getSnapshot() : undefined;
      const signal = requests.current.settings.start();
      if (candidate) { setBusy(true); setFeedback('verifying'); } else { setBusy(false); setSettings({ kind: 'loading' }); setDraft(null); setFeedback(''); setConfirmRestore(false); }
      if (!owner) { setBusy(false); setSettings({ kind: 'loadFail' }); return; }
      try {
        const response = await request(preferencesPath, signal);
        if (signal?.aborted || owner !== generation.getSnapshot()) return;
        setBusy(false); const data = response.data;
        if (response.kind === 'denied') { edits.current = null; setDraft(null); setSettings({ kind: 'loadFail' }); setFeedback('denied'); return; }
        if (!valid(data)) { if (candidate) setFeedback('verifyFailed'); else setSettings({ kind: 'loadFail' }); return; }
        const pending = edits.current ? { ...data.preferences, ...edits.current } : null;
        const next = reconcile(data, pending ?? candidate);
        if (!candidate && next.feedback === 'saved') next.feedback = '';
        setSettings(next.settings); setDraft(next.draft); setFeedback(next.feedback);
      } catch (_) {
        if (signal?.aborted) return;
        if (candidate) setFeedback('verifyFailed'); else setSettings({ kind: 'loadFail' });
      } finally {
        if (!signal?.aborted) setBusy(false);
      }
    };
    useEffect(() => { const current = requests.current; let alive = true; const load = () => { if (alive) void refreshSettings().catch(() => { if (alive) { setBusy(false); setSettings({ kind: 'loadFail' }); } }); }; load(); let unsubscribe = () => {}; try { if (generation && typeof generation.subscribe === 'function') unsubscribe = generation.subscribe(() => { if (alive) load(); }); } catch (_) {} return () => { alive = false; try { current.settings.stop(); unsubscribe?.(); } catch (_) {} }; }, [generation]);
    useEffect(() => { if (settings.kind !== 'ready') return; const current = { ...settings.preferences, ...(draft || {}) }; const out = {}; for (const k of KEYS) if (!same(k, current[k], settings.preferences[k])) out[k] = current[k]; edits.current = Object.keys(out).length ? out : null; }, [settings, draft]);
    const dirty = Boolean(draft && !matching(draft, settings.preferences));
    const disabled = busy || settings.kind !== 'ready' || !settings.writable;
    const save = async event => {
      event.preventDefault();
      let owner; try { owner = generation.getSnapshot(); } catch (_) { setFeedback('writeFailed'); return; }
      if (!owner || disabled || !dirty) return;
      const signal = requests.current.settings.start(); setBusy(true); setFeedback('');
      try {
        const { data } = await request(preferencesPath, signal, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Omni-Base': settings.baseline }, body: JSON.stringify(payload(draft)) });
        if (signal?.aborted || owner !== generation.getSnapshot()) return;
        if (!valid(data) || !matching(data.preferences, draft)) { setFeedback('writeFailed'); return; }
        const next = reconcile(data, draft); edits.current = null; setSettings(next.settings); setDraft(next.draft); setFeedback(next.feedback);
      } catch (_) {
        if (!signal?.aborted) setFeedback('writeFailed');
      } finally {
        if (!signal?.aborted) setBusy(false);
      }
    };
    const restoreBackup = async () => {
      let owner; try { owner = generation.getSnapshot(); } catch (_) { setFeedback('restoreFailed'); return; }
      if (!owner || disabled || !settings.backup?.available || !confirmRestore) return;
      const signal = requests.current.settings.start(); setBusy(true); setFeedback('restoring');
      try {
        const { data } = await request('api/dsh-omni/preferences/restore', signal, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ confirm: true, backup_saved_at: settings.backup.savedAt, expected_baseline: settings.baseline }) });
        if (signal?.aborted || owner !== generation.getSnapshot()) return;
        setConfirmRestore(false);
        if (!valid(data)) { setFeedback('restoreFailed'); return; }
        edits.current = null; setBackupOpen(false); const next = reconcile(data, null); setSettings(next.settings); setDraft(next.draft); setFeedback(next.feedback);
      } catch (_) {
        if (!signal?.aborted) { setConfirmRestore(false); setFeedback('restoreFailed'); }
      } finally {
        if (!signal?.aborted) setBusy(false);
      }
    };
    const readTime = at => new Date(at).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' });
    const dateTime = at => { try { return new Date(at).toLocaleString(lang, { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (_) { return String(at); } };
    const changeDisplay = change => { const onOff = v => v ? t('diffOn') : t('diffOff'), from = change.from, to = change.to; if (change.key === 'showTitles') return { label: t('names'), from: onOff(from), to: onOff(to) }; if (change.key === 'refreshSeconds') return { label: t('refresh'), from: from + ' ' + t('seconds'), to: to + ' ' + t('seconds') }; return { label: change.key, from: JSON.stringify(from), to: JSON.stringify(to) }; };
    const backupChangesRows = settings.backup?.available ? KEYS.filter(key => settings.backup.preferences?.[key] !== settings.preferences?.[key]).map(key => ({ key, from: settings.preferences[key], to: settings.backup.preferences?.[key] })) : [];
    const verify = ['writeFailed','verifyFailed','verifying'].includes(feedback);
    const status = feedback || (settings.kind === 'ready' ? !settings.writable ? 'readOnly' : dirty && !busy ? 'changed' : '' : settings.kind === 'loading' ? 'loading' : 'loadFail');
    const tone = ['saved','restored'].includes(feedback) ? 'success' : ['restoring','saving','verifying'].includes(feedback) ? 'busy' : ['writeFailed','verifyFailed','restoreFailed','denied','loadFail','differs'].includes(feedback) ? 'error' : 'muted';
    const statusText = t(status === 'saved' ? 'saved' : feedback === 'writeFailed' ? 'conflict' : status);
    const commit = value => { setFeedback(''); setDraft({ ...draft, ...value }); };
    const dialogKey = detail ? detail.type + ':' + detail.key : backupOpen ? 'backup' : '';
    const closeDialog = () => { setDetail(null); setBackupOpen(false); setConfirmRestore(false); };
    const openDetail = (type, key, event) => { lastTrigger.current = event?.currentTarget || document.activeElement; setFeedback(''); setConfirmRestore(false); setBackupOpen(false); setDetail({ type, key }); setCopy({ key: '', state: 'idle' }); };
    const openBackup = event => { lastTrigger.current = event?.currentTarget || document.activeElement; setFeedback(''); setConfirmRestore(false); setDetail(null); setBackupOpen(true); };
    useEffect(() => {
      if (!dialogKey) return undefined;
      const onKey = event => {
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeDialog(); return; }
        if (event.key === 'Tab') {
          const modal = dialogRef.current; if (!modal) return;
          const list = Array.from(modal.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])')).filter(el => el.getClientRects().length > 0);
          if (!list.length) { event.preventDefault(); modal.focus(); return; }
          const first = list[0], last = list[list.length - 1], now = document.activeElement;
          if (event.shiftKey && (now === first || now === modal)) { event.preventDefault(); last.focus(); }
          else if (!event.shiftKey && (now === last || now === modal)) { event.preventDefault(); first.focus(); }
        }
      };
      document.addEventListener('keydown', onKey, true);
      const focusTimer = setTimeout(() => { try { dialogRef.current?.focus?.(); } catch (_) {} }, 30);
      return () => { clearTimeout(focusTimer); document.removeEventListener('keydown', onKey, true); const prev = lastTrigger.current; setTimeout(() => { try { prev?.focus?.(); } catch (_) {} }, 0); };
    }, [dialogKey]);
    const goTo = id => { const root = rootRef.current; if (!root) return; const el = document.getElementById(id); if (!el) return; let reduce = false; try { reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) {} const bar = root.querySelector('.om36-topbar'); const rr = root.getBoundingClientRect(); const br = bar ? bar.getBoundingClientRect() : null; const goOff = Math.max(82, br ? Math.round(br.bottom - rr.top + 14) : 82); const top = el.getBoundingClientRect().top - rr.top + root.scrollTop - goOff; try { root.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' }); } catch (_) { root.scrollTop = Math.max(0, top); } setActiveNav(id); };
    const copyText = async text => {
      try { if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') { await navigator.clipboard.writeText(text); return 'ok'; } } catch (_) {}
      try { if (typeof document.execCommand === 'function') { const ta = document.createElement('textarea'); const prev = document.activeElement; ta.value = text; ta.setAttribute('readonly',''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;pointer-events:none'; (document.body || document.documentElement).appendChild(ta); ta.focus(); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (_) {} ta.remove(); try { prev?.focus?.(); } catch (_) {} return ok ? 'ok' : 'failed'; } } catch (_) {}
      return 'unsupported';
    };
    const copyExample = async (key, text) => {
      const out = await copyText(text); if (copyTimer.current) clearTimeout(copyTimer.current); setCopy({ key, state: out === 'ok' ? 'copied' : out === 'unsupported' ? 'unsupported' : 'failed' }); copyTimer.current = setTimeout(() => { setCopy({ key: '', state: 'idle' }); copyTimer.current = null; }, 4200);
    };
    const runSelfCheck = async () => {
      const seq = ++checkSeq.current; try { checkAbort.current?.abort(); } catch (_) {} const controller = makeAbortController(); checkAbort.current = controller; const signal = controller ? controller.signal : undefined;
      setCheck({ state: 'running', results: [], at: null }); try { checkRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); } catch (_) {}
      let done = false;
      try {
      let version = null; try { version = window.__DSH_BOOT__?.release?.version || null; } catch (_) {}
      const [hostRes, priceRes] = await Promise.all([request(preferencesPath, signal), request('api/dsh-omni/deepseek-pricing', signal)]);
      if (seq !== checkSeq.current) return;
      const R = (id, label, value, note, tone) => ({ id, label, value, note, tone });
      const results = [];
      results.push(R('plugin', C.check.labels.plugin, 'v' + VER, C.check.notes.plugin, 'ok'));
      const verifiedDsh = ['0.4.0-rc.1','0.4.0-rc.2'];
      if (version) results.push(R('dsh', C.check.labels.dsh, version + ' · ' + (verifiedDsh.includes(version) ? C.check.values.dshOk : C.check.values.dshWarn), verifiedDsh.includes(version) ? C.check.notes.dshOk : C.check.notes.dshWarn, verifiedDsh.includes(version) ? 'ok' : 'warn'));
      else results.push(R('dsh', C.check.labels.dsh, C.check.values.unknown, C.check.notes.dshMissing, 'unknown'));
      if (hostRes.kind === 'connected' && valid(hostRes.data)) results.push(R('host', C.check.labels.host, hostRes.data.writable ? C.check.values.hostOk : C.check.values.hostRead, C.check.notes.hostOk, 'ok'));
      else if (hostRes.kind === 'denied') results.push(R('host', C.check.labels.host, C.check.values.hostFail, C.check.notes.hostDenied, 'warn'));
      else if (hostRes.kind === 'connected') results.push(R('host', C.check.labels.host, C.check.values.hostInvalid, C.check.notes.hostFail, 'error'));
      else results.push(R('host', C.check.labels.host, C.check.values.hostFail, C.check.notes.hostFail, 'error'));
      if (priceRes.kind === 'connected' && priceRes.data?.snapshot && typeof priceRes.data.snapshot === 'object') {
        const snap = priceRes.data.snapshot, st = snap.status; let host = ''; try { host = new URL(snap.sourceUrl).hostname.replace(/^www\./, ''); } catch (_) {}
        let val = C.check.values.unknown, note = C.check.notes.pricingFail, tt = 'unknown';
        if (st === 'fresh') { val = C.check.values.fresh; tt = 'ok'; note = C.check.notes.pricingOk; }
        else if (st === 'stale') { val = C.check.values.stale; tt = 'warn'; note = C.check.notes.pricingStale; }
        else if (st === 'unavailable') { val = C.check.values.unavailable; tt = 'warn'; note = C.check.notes.pricingUnavailable; }
        if (Number.isFinite(snap.fetchedAt)) { const when = dateTime(snap.fetchedAt); note = when + (host ? ' · ' + host : '') + ' · ' + note; if (tt === 'ok') val = val + ' · ' + when; }
        results.push(R('pricing', C.check.labels.pricing, val, note, tt));
      } else results.push(R('pricing', C.check.labels.pricing, C.check.values.unknown, C.check.notes.pricingFail, 'error'));
      let darkNow = false; try { darkNow = document.body.hasAttribute('data-ds-dark-theme') || document.documentElement.hasAttribute('data-ds-dark-theme'); } catch (_) {}
      let rootW = 0; try { rootW = Math.round(rootRef.current?.getBoundingClientRect?.().width || 0); } catch (_) {}
      results.push(R('layout', C.check.labels.layout, (darkNow ? C.check.values.dark : C.check.values.light) + ' · ' + innerWidth + '×' + innerHeight, C.check.notes.layout + ' · ' + rootW + 'px ' + (en ? 'content width' : '内容宽度'), 'ok'));
      let modules = 0; try { modules = document.querySelectorAll('.om36-card[data-capability]').length; } catch (_) {}
      results.push(R('modules', C.check.labels.modules, modules + ' / 8', C.check.notes.modules, modules === 8 ? 'ok' : 'warn'));
      const clipOk = Boolean(navigator.clipboard && typeof navigator.clipboard.writeText === 'function'); const execOk = typeof document.execCommand === 'function';
      results.push(R('clipboard', C.check.labels.clipboard, clipOk ? C.check.values.copyOk : execOk ? C.check.values.copyFallback : C.check.values.unknown, C.check.notes.clipboard, clipOk || execOk ? 'ok' : 'warn'));
      setCheck({ state: 'done', results, at: Date.now() }); done = true;
      } catch (_) {
        if (seq === checkSeq.current) { done = true; setCheck({ state: 'error', results: [], at: Date.now() }); }
      } finally {
        if (checkAbort.current === controller) checkAbort.current = null;
        if (!done && seq === checkSeq.current) setCheck(prev => prev && prev.state === 'running' ? { state: 'error', results: [], at: Date.now() } : prev);
      }
    };
    const copyMsg = copy.key ? (copy.state === 'copied' ? C.copyOk : copy.state === 'unsupported' ? C.copyUnsupported : C.copyFail) : '';
    const copyTone = copy.state === 'copied' ? 'ok' : copy.state === 'idle' ? '' : 'error';
    const capTone = c => C.groupShort[c.group] || '';
    const selectedCaps = filter === 'all' ? C.caps : C.caps.filter(c => c.group === filter);
    const capCount = id => id === 'all' ? C.caps.length : C.caps.filter(c => c.group === id).length;
    const detailCap = detail?.type === 'cap' ? C.caps.find(c => c.key === detail.key) : null;
    const detailFlow = detail?.type === 'flow' ? C.flows.find(f => f.key === detail.key) : null;
    const detailData = detailCap || detailFlow;
    const detailTone = detailData ? 'om36-tone-' + detailData.tone : '';
    const flowToneStyle = detailFlow ? { '--a': detailFlow.tone === 'teal' ? 'var(--om36-accent-2)' : '#8170e8', '--soft': detailFlow.tone === 'teal' ? 'var(--om36-ok-soft)' : 'rgba(126,104,230,.13)' } : undefined;
    const display = draft ? h(React.Fragment, null,
      h('section', { id: 'om36-overview', className: 'om36-overview', 'aria-labelledby': uid + '-hero-title' },
        h('div', { className: 'om36-hero' },
          h('div', { className: 'om36-hero-copy' },
            h('span', { className: 'om36-eyebrow' }, h('i', { 'aria-hidden': true }), C.eyebrow),
            h('h1', { id: uid + '-hero-title' }, C.heroTitleA, h('span', { className: 'om36-title-accent' }, C.heroTitleB)),
            h('p', { className: 'om36-lede' }, C.lede),
            h('div', { className: 'om36-chips' },
              C.chips.map((x, i) => h('span', { key: i, className: 'om36-chip' }, i === 0 ? null : h('i', { 'aria-hidden': true }), x)),
              updateBadge ? h('a', {
                key: 'om36-update-badge',
                className: 'om36-update-badge',
                href: updateBadge.href,
                target: '_blank',
                rel: 'noopener noreferrer',
                title: fillUpdateCopy(C.updateHint, updateBadge.latest),
                'aria-label': fillUpdateCopy(C.updateAria, updateBadge.latest),
                'data-omni-update-badge': 'true',
                'data-omni-update-latest': updateBadge.latest,
                'data-omni-update-installed': updateBadge.installed,
                'data-omni-update-readonly': 'true',
                'data-omni-update-state': 'available'
              }, h('i', { className: 'om36-update-dot', 'aria-hidden': true }), h('span', null, C.updateBadge + ' v' + updateBadge.latest)) : null),
            h('div', { className: 'om36-hero-actions' },
              h('button', { type: 'button', className: 'om36-btn om36-btn-primary', disabled: check.state === 'running', onClick: () => { void runSelfCheck(); } }, check.state === 'running' ? h('span', { className: 'om36-spinner', 'aria-hidden': true }) : h(Glyph, { name: 'pulse', size: 17 }), check.state === 'running' ? C.check.runningShort : check.state === 'done' ? C.check.rerun : C.check.run),
              h('button', { type: 'button', className: 'om36-btn om36-btn-ghost', onClick: () => goTo('om36-features') }, C.explore, h(Glyph, { name: 'next', size: 15 })))),
          h('div', { className: 'om36-hero-art', 'aria-hidden': true },
            h('div', { className: 'om36-art-stage' },
              h('span', { className: 'om36-art-ring r1' }), h('span', { className: 'om36-art-ring r2' }), h('span', { className: 'om36-art-halo' }),
              h('span', { className: 'om36-art-medallion' }, brandSrc ? h('img', { src: brandSrc, alt: '', draggable: false }) : (Icon ? h(Icon, { name: 'brand', size: 72 }) : '◎')),
              C.heroArtTags.map((tag, i) => h('span', { key: i, className: 'om36-art-tag t' + (i + 1) }, h('i', { 'aria-hidden': true }), tag))))),
        h('div', { className: 'om36-check', ref: checkRef, 'aria-labelledby': uid + '-check-title' },
          h('div', { className: 'om36-check-head' },
            h('div', { className: 'om36-check-intro' }, h('span', { className: 'om36-icon-tile om36-tone-teal' }, h(Glyph, { name: 'pulse', size: 20 })), h('div', null, h('h3', { id: uid + '-check-title' }, C.check.title), h('p', null, C.check.intro))),
            h('div', { className: 'om36-check-status' }, h('button', { type: 'button', className: 'om36-btn om36-btn-ghost om36-btn-sm', disabled: check.state === 'running', onClick: () => { void runSelfCheck(); } }, check.state === 'idle' ? C.check.run : check.state === 'running' ? C.check.runningShort : C.check.rerun), h('span', { className: 'om36-check-meta', role: 'status', 'aria-live': 'polite' }, check.state === 'idle' ? C.check.idle : check.state === 'running' ? C.check.running : C.check.checkedAt + ' ' + readTime(check.at)))),
          check.state === 'running' ? h('div', { className: 'om36-check-running', role: 'status' }, h('span', { className: 'om36-spinner', 'aria-hidden': true }), C.check.running) : null,
          check.state === 'done' ? h('div', { className: 'om36-check-results' }, h('div', { className: 'om36-check-grid', role: 'list' }, check.results.map(r => h('div', { key: r.id, className: 'om36-check-item', role: 'listitem', 'data-check': r.id, 'data-tone': r.tone }, h('span', { className: 'om36-check-bullet', 'aria-hidden': true }, r.tone === 'ok' ? '✓' : r.tone === 'warn' ? '!' : r.tone === 'error' ? '×' : '?'), h('div', { className: 'om36-check-copy' }, h('small', null, r.label), h('strong', null, r.value), h('span', null, r.note))))), h('p', { className: 'om36-check-foot' }, C.check.disclaimer)) : null,
          check.state === 'error' ? h('p', { className: 'om36-check-running', role: 'status' }, C.check.failed) : null)),
      h('section', { id: 'om36-features', className: 'om36-section', 'aria-labelledby': uid + '-features-title' },
        h('header', { className: 'om36-sec-head' },
          h('div', { className: 'om36-sec-copy' }, h('span', { className: 'om36-kicker' }, C.featKicker), h('h2', { className: 'om36-sec-title', id: uid + '-features-title' }, C.featTitle), h('p', { className: 'om36-sec-sub' }, C.featSub)),
          h('div', { className: 'om36-filters', role: 'group', 'aria-label': C.filterLabel }, C.groups.map(([id, label]) => h('button', { key: id, type: 'button', className: 'om36-filter', 'aria-pressed': filter === id ? 'true' : 'false', 'data-filter': id, onClick: () => setFilter(id) }, label, h('span', null, capCount(id)))))),
        h('div', { className: 'om36-grid' }, C.caps.map(c => h('article', { key: c.key, className: 'om36-card om36-tone-' + c.tone + (filter !== 'all' && filter !== c.group ? ' om36-hidden' : ''), 'data-capability': c.key, 'data-group': c.group, 'data-activation': c.key === 'delivery' ? 'on-demand' : 'default' },
          h('div', { className: 'om36-card-top' }, h('span', { className: 'om36-icon-tile' }, h(Glyph, { name: c.glyph, size: 21 })), h('span', { className: 'om36-pill p-' + c.pill }, h('i', { 'aria-hidden': true }), c.status)),
          h('h3', { className: 'om36-card-title' }, c.title), h('p', { className: 'om36-card-line' }, c.short),
          h('div', { className: 'om36-card-foot' }, h('span', { className: 'om36-card-cat' }, h('i', { 'aria-hidden': true }), capTone(c)), h('button', { type: 'button', className: 'om36-card-link', 'aria-haspopup': 'dialog', 'aria-label': c.title + ' · ' + C.cardMore, onClick: event => openDetail('cap', c.key, event) }, C.cardMore, h(Glyph, { name: 'next', size: 13 })))))),
        h('div', { className: 'om36-sec-head', style: { marginTop: '30px', marginBottom: '0' } }, h('div', { className: 'om36-sec-copy' }, h('span', { className: 'om36-kicker' }, C.flowsKicker), h('h2', { className: 'om36-sec-title', style: { fontSize: 'clamp(21px,1.9vw,27px)' } }, C.flowsTitle), h('p', { className: 'om36-sec-sub' }, C.flowsSub))),
        h('div', { className: 'om36-flows' }, C.flows.map(f => h('article', { key: f.key, className: 'om36-flow om36-tone-' + f.tone + (f.key === 'worklog' ? ' is-worklog' : ''), 'data-feature': f.feature, 'data-activation': 'on-demand' },
          h('span', { className: 'om36-icon-tile' }, h(Glyph, { name: f.glyph, size: 25 })),
          h('div', { className: 'om36-flow-copy' }, h('div', { className: 'om36-flow-top' }, h('span', { className: 'om36-flow-kicker' }, f.kicker), h('span', { className: 'om36-pill p-' + f.pill }, h('i', { 'aria-hidden': true }), f.status)), h('h3', null, f.title), h('p', null, f.short)),
          h('button', { type: 'button', className: 'om36-flow-btn', 'aria-haspopup': 'dialog', onClick: event => openDetail('flow', f.key, event) }, C.flowOpen, h(Glyph, { name: 'next', size: 14 })))))),
      WorkbenchPanel ? h(WorkbenchPanel, { key: 'omni-workbench', lang, generation }) : null,
      h('section', { id: 'om36-settings', className: 'om36-section', 'aria-labelledby': uid + '-settings-title' },
        h('header', { className: 'om36-sec-head' }, h('div', { className: 'om36-sec-copy' }, h('span', { className: 'om36-kicker' }, C.setKicker), h('h2', { className: 'om36-sec-title', id: uid + '-settings-title' }, C.setTitle), h('p', { className: 'om36-sec-sub' }, C.setSub))),
        h('form', { id: uid + '-form', className: 'om36-form', onSubmit: save, noValidate: true },
        h('div', { className: 'om36-set-grid' },
          h('label', { className: 'om36-set om36-set-toggle om36-tone-sky' + (draft.showTitles ? ' is-on' : '') + (disabled ? ' is-disabled' : ''), htmlFor: uid + '-titles', 'data-pref': 'titles' },
            h('span', { className: 'om36-set-lead' }, h('span', { className: 'om36-icon-tile' }, h(Glyph, { name: 'names', size: 19 })), h('span', { className: 'om36-set-copy' }, h('strong', { id: uid + '-titles-label' }, C.prefs.titles.label), h('small', { id: uid + '-titles-help' }, C.prefs.titles.help))),
            h('span', { className: 'om36-switch' }, h('input', { type: 'checkbox', role: 'switch', id: uid + '-titles', 'aria-labelledby': uid + '-titles-label', 'aria-describedby': uid + '-titles-help', checked: Boolean(draft.showTitles), disabled, onChange: event => commit({ showTitles: event.target.checked }) }), h('span', { className: 'om36-track', 'aria-hidden': true }, h('span', { className: 'om36-pearl' })))),
          h('div', { className: 'om36-set om36-tone-violet', 'data-pref': 'refresh' },
            h('span', { className: 'om36-set-lead' }, h('span', { className: 'om36-icon-tile' }, h(Glyph, { name: 'clock', size: 19 })), h('span', { className: 'om36-set-copy' }, h('strong', { id: uid + '-refresh-label' }, C.prefs.refresh.label), h('small', { id: uid + '-refresh-help' }, C.prefs.refresh.help))),
            h('div', { className: 'om36-seg', role: 'radiogroup', 'aria-labelledby': uid + '-refresh-label', 'aria-describedby': uid + '-refresh-help' }, [2,5,10].map((value, index) => h('label', { key: value }, h('input', { type: 'radio', name: uid + '-refresh-choice', value: String(value), checked: draft.refreshSeconds === value, disabled, 'aria-label': value + ' ' + t('seconds'), onChange: () => commit({ refreshSeconds: value }), onKeyDown: event => { if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) { event.preventDefault(); const next = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? (index + 2) % 3 : (index + 1) % 3; commit({ refreshSeconds: [2,5,10][next] }); const group = event.currentTarget.closest('.om36-seg'); queueMicrotask(() => group?.querySelectorAll('input')[next]?.focus()); } } }), h('span', null, value + ' ' + t('seconds')))))),
          h('label', { className: 'om36-set om36-set-toggle om36-tone-emerald' + (balanceReport.enabled ? ' is-on' : '') + (!balanceStore ? ' is-disabled' : ''), htmlFor: uid + '-balance', 'data-pref': 'balance' },
            h('span', { className: 'om36-set-lead' }, h('span', { className: 'om36-icon-tile' }, h(Glyph, { name: 'coin', size: 19 })), h('span', { className: 'om36-set-copy' }, h('strong', { id: uid + '-balance-label' }, C.prefs.balance.label), h('small', { id: uid + '-balance-help' }, balanceStore ? C.prefs.balance.help : C.prefs.balanceOff.help))),
            h('span', { className: 'om36-switch' }, h('input', { type: 'checkbox', role: 'switch', id: uid + '-balance', 'aria-labelledby': uid + '-balance-label', 'aria-describedby': uid + '-balance-help', checked: balanceReport.enabled, disabled: !balanceStore, onChange: event => { if (!balanceStore || typeof balanceStore.set !== 'function') return; try { balanceStore.set(Boolean(event.target.checked)); setBalanceReport(balanceStore.getSnapshot()); } catch (_) {} } }), h('span', { className: 'om36-track', 'aria-hidden': true }, h('span', { className: 'om36-pearl' })))),
          h('label', { className: 'om36-set om36-set-toggle om36-tone-amber' + (nextAction.enabled ? ' is-on' : '') + (!nextActionStore ? ' is-disabled' : ''), htmlFor: uid + '-nextAction', 'data-pref': 'nextAction' },
            h('span', { className: 'om36-set-lead' }, h('span', { className: 'om36-icon-tile' }, h(Glyph, { name: 'next', size: 19 })), h('span', { className: 'om36-set-copy' }, h('strong', { id: uid + '-next-label' }, C.prefs.nextAction.label), h('small', { id: uid + '-next-help' }, nextActionStore ? C.prefs.nextAction.help : C.prefs.nextActionOff.help))),
            h('span', { className: 'om36-switch' }, h('input', { type: 'checkbox', role: 'switch', id: uid + '-nextAction', 'aria-labelledby': uid + '-next-label', 'aria-describedby': uid + '-next-help', checked: nextAction.enabled, disabled: !nextActionStore, onChange: event => { if (!nextActionStore || typeof nextActionStore.set !== 'function') return; try { nextActionStore.set(Boolean(event.target.checked)); setNextAction(nextActionStore.getSnapshot()); } catch (_) {} } }), h('span', { className: 'om36-track', 'aria-hidden': true }, h('span', { className: 'om36-pearl' })))),
        ),
        h('p', { className: 'om36-pref-note', role: 'status' }, (balanceReport.temporary || nextAction.temporary) ? C.prefs.temp : C.prefs.note)),
        MemoryPanel ? h('div', { className: 'om36-memory-wrap', role: 'group', 'aria-label': C.memoryLabel }, h(MemoryPanel, { key: 'omni-memory', lang, generation })) : null,
      ),
      h('section', { id: 'om36-safety', className: 'om36-section', 'aria-labelledby': uid + '-safety-title' },
        h('details', { className: 'om36-data' },
          h('summary', null, h('span', { className: 'om36-icon-tile om36-tone-emerald' }, h(Glyph, { name: 'shield', size: 20 })), h('span', { className: 'om36-data-sum' }, h('strong', { id: uid + '-safety-title' }, C.safetySummary), h('small', null, C.safetySub)), h('span', { className: 'om36-pill p-green' }, h('i', { 'aria-hidden': true }), C.safetyPill), h('span', { className: 'om36-data-chev', 'aria-hidden': true }, h(Glyph, { name: 'chevron', size: 17 }))),
          h('div', { className: 'om36-data-body' },
            h('button', { type: 'button', className: 'om36-backup-card', ref: triggerRef, 'aria-haspopup': 'dialog', 'aria-expanded': backupOpen, disabled: !settings.backup?.available, 'data-feature': 'preferences-backup-entry', onClick: event => { if (settings.backup?.available) openBackup(event); } },
              h('span', { className: 'om36-icon-tile' }, h(Glyph, { name: 'archive', size: 19 })), h('span', { className: 'om36-backup-copy' }, h('strong', null, t('backup')), h('small', null, settings.backup?.available ? t('backupMeta') + ' ' + readTime(settings.backup.savedAt) + ' · ' + t('backupVersion') + ' ' + settings.backup.version : t('noBackup'))), h('span', { className: 'om36-backup-open' }, settings.backup?.available ? t('viewBackup') : t('noBackup'), settings.backup?.available ? h(Glyph, { name: 'chevron', size: 14 }) : null)),
            h('p', { className: 'om36-data-review', 'data-feature': 'memory-backup-review-note' }, C.backupMeta))))) : h('div', { className: 'om36-state', role: 'status' }, t(settings.kind === 'loading' ? 'loading' : settings.kind === 'ready' ? 'readOnly' : 'loadFail'));
    const main = h('section', { ref: rootRef, className: 'ag71-drawer ag71-embed ag71-atelier om36-root', 'aria-labelledby': uid + '-heading', 'aria-hidden': dialogKey ? 'true' : undefined, inert: dialogKey ? '' : undefined, 'data-testid': 'lanverse-omni-settings', 'data-om36-theme': dark ? 'dark' : 'light', 'data-om36-version': VER, 'data-om36-redesign': 'true' },
      h('div', { className: 'om36-shell' },
        h('header', { className: 'om36-topbar' },
          h('a', { className: 'om36-brand', href: '#om36-overview', onClick: event => { event.preventDefault(); goTo('om36-overview'); } }, h('span', { className: 'om36-brand-mark' }, Icon ? h(Icon, { name: 'brand', size: 36 }) : (brandSrc ? h('img', { src: brandSrc, alt: '', width: 36, height: 36 }) : '◎')), h('span', { className: 'om36-brand-name' }, h('strong', { id: uid + '-heading' }, C.brand), h('span', { className: 'om36-ver' }, C.version))),
          h('nav', { className: 'om36-nav', 'aria-label': C.navLabel }, NAV.map(([id, label]) => h('a', { key: id, href: '#' + id, 'aria-current': activeNav === id ? 'location' : undefined, onClick: event => { event.preventDefault(); goTo(id); } }, label))),
          h('div', { className: 'om36-top-actions' },
            h('span', { className: 'om36-status', role: 'status', 'aria-live': 'polite', 'data-tone': tone, 'data-empty': statusText ? 'false' : 'true' }, statusText ? h('span', { className: 'om36-status-dot', 'aria-hidden': true }) : null, h('span', null, statusText)),
            (settings.kind === 'loadFail' || verify) ? h('button', { type: 'button', className: 'om36-btn om36-btn-ghost om36-btn-sm', disabled: busy, onClick: () => refreshSettings(verify ? draft : null) }, t(feedback === 'verifying' ? 'verifying' : verify ? 'verify' : 'retry')) : null,
            dirty && !busy ? h('button', { type: 'button', className: 'om36-btn om36-btn-ghost om36-btn-sm', disabled, onClick: () => { setFeedback(''); setDraft(settings.preferences); edits.current = null; } }, t('discard')) : null,
            h('button', { type: 'submit', className: 'om36-btn om36-btn-primary om36-btn-sm', form: uid + '-form', disabled: disabled || !dirty }, t(feedback === 'restoring' ? 'restoring' : busy && feedback !== 'verifying' ? 'saving' : 'save')))),
        display,
        h('footer', { className: 'om36-footer' }, h('span', null, h('i', { 'aria-hidden': true }), C.footerLeft), h('span', null, C.footerRight))));
    let portal = null;
    if (detailData) {
      const isFlow = detail?.type === 'flow';
      const key = detailData.key;
      portal = h('div', { className: 'om36-modal-backdrop', 'data-om36-theme': dark ? 'dark' : 'light', onMouseDown: event => { if (event.target === event.currentTarget) closeDialog(); } },
        h('section', { className: 'om36-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': uid + '-detail-title', tabIndex: -1, ref: dialogRef },
          h('div', { className: 'om36-modal-inner' },
            h('header', { className: 'om36-modal-head' }, h('span', { className: 'om36-icon-tile om36-tone-' + detailData.tone }, h(Glyph, { name: detailData.glyph, size: 25 })), h('div', { className: 'om36-modal-title' }, h('span', { className: 'om36-modal-kicker' }, isFlow ? detailData.kicker : C.groupShort[detailData.group] + ' · ' + detailData.status), h('h2', { id: uid + '-detail-title' }, detailData.title), h('div', { className: 'om36-modal-tags' }, h('span', { className: 'om36-pill p-' + detailData.pill }, h('i', { 'aria-hidden': true }), detailData.status), isFlow ? h('span', { className: 'om36-pill p-blue' }, h('i', { 'aria-hidden': true }), en ? 'On demand' : '按需触发') : h('span', { className: 'om36-pill p-green' }, h('i', { 'aria-hidden': true }), detailData.group === 'memory' ? C.groupShort.memory : detailData.group === 'flow' ? C.groupShort.flow : C.groupShort.companion))), h('button', { type: 'button', className: 'om36-modal-close', 'aria-label': C.close, onClick: closeDialog }, h(Glyph, { name: 'close', size: 16 }))),
            h('h3', { className: 'om36-subhead', style: { marginBottom: '6px' } }, C.detailWhat),
            h('p', { className: 'om36-detail-lead' }, detailData.about),
            isFlow ? h('h3', { className: 'om36-subhead', style: { margin: '18px 0 0' } }, C.flowPoints) : null,
            isFlow ? h('ol', { className: 'om36-steps' }, detailData.steps.map((st, i) => h('li', { key: i }, h('span', { className: 'om36-step-num', 'aria-hidden': true }, '0' + (i + 1)), h('div', null, h('strong', null, st[0]), h('small', null, st[1]))))) : null,
            h('div', { className: 'om36-example' }, h('div', { className: 'om36-example-copy' }, h('span', { className: 'om36-example-label' }, isFlow ? C.flowExampleLabel : C.detailExample), h('span', { className: 'om36-example-text' }, detailData.example)), h('button', { type: 'button', className: 'om36-copy-btn' + (copy.key === key && copy.state === 'copied' ? ' is-copied' : copy.key === key && copy.state !== 'copied' && copy.state !== 'idle' ? ' is-failed' : ''), onClick: () => { void copyExample(key, detailData.example); } }, h(Glyph, { name: copy.key === key && copy.state === 'copied' ? 'check' : 'copy', size: 15 }), copy.key === key && copy.state === 'copied' ? C.copied : C.copy)),
            h('p', { className: 'om36-copy-msg' + (copyTone === 'error' ? ' is-error' : ''), role: 'status', 'aria-live': 'polite' }, copy.key === key ? copyMsg : ''),
            isFlow ? h(React.Fragment, null, h('div', { className: 'om36-detail-block' }, h('h3', { className: 'om36-subhead' }, C.detailWhen), h('p', null, detailData.when)), h('div', { className: 'om36-boundary' }, h('strong', null, C.flowBoundary), detailData.privacy)) : h('div', { className: 'om36-detail-cols' }, h('div', { className: 'om36-detail-card' }, h('h3', { className: 'om36-subhead' }, C.detailWhen), h('p', null, detailData.when)), h('div', { className: 'om36-detail-card' }, h('h3', { className: 'om36-subhead' }, C.detailPrivacy), h('p', null, detailData.privacy))),
            h('footer', { className: 'om36-modal-foot' }, h('small', null, isFlow ? C.flowNotice : C.detailNote), h('button', { type: 'button', className: 'om36-btn om36-btn-ghost om36-btn-sm', onClick: closeDialog }, C.close)))));
    } else if (backupOpen && settings.backup?.available) {
      const B = C.backup;
      portal = h('div', { className: 'om36-modal-backdrop', 'data-om36-theme': dark ? 'dark' : 'light', onMouseDown: event => { if (event.target === event.currentTarget) closeDialog(); } },
        h('section', { className: 'om36-modal om36-backup-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': uid + '-backup-title', tabIndex: -1, ref: dialogRef },
          h('div', { className: 'om36-modal-inner' },
            h('header', { className: 'om36-modal-head' }, h('span', { className: 'om36-icon-tile om36-tone-sky' }, h(Glyph, { name: 'archive', size: 25 })), h('div', { className: 'om36-modal-title' }, h('span', { className: 'om36-modal-kicker' }, B.kicker), h('h2', { id: uid + '-backup-title' }, B.title), h('p', { className: 'om36-hint', style: { marginTop: '5px' } }, B.meta + ' · ' + readTime(settings.backup.savedAt) + ' · ' + t('backupVersion') + ' ' + settings.backup.version)), h('button', { type: 'button', className: 'om36-modal-close', 'aria-label': B.close, onClick: closeDialog }, h(Glyph, { name: 'close', size: 16 }))),
            h('div', { className: 'om36-diff-card' }, h('p', { className: 'om36-diff-label' }, B.diff), backupChangesRows.length ? h('div', { className: 'om36-diff', role: 'list', 'aria-label': B.diff }, backupChangesRows.map(change => { const { label, from, to } = changeDisplay(change); return h('div', { className: 'om36-diff-row', role: 'listitem', key: change.key }, h('b', null, label), h('span', { className: 'before' }, from), h('span', { 'aria-hidden': true }, '→'), h('span', { className: 'after' }, to)); })) : h('p', { className: 'om36-hint' }, B.noDiff)),
            h('p', { className: 'om36-safety-note' }, B.safety),
            h('label', { className: 'om36-confirm', htmlFor: uid + '-confirm-restore' }, h('input', { type: 'checkbox', id: uid + '-confirm-restore', checked: confirmRestore, disabled, onChange: event => setConfirmRestore(event.target.checked) }), h('span', { className: 'om36-checkbox', 'aria-hidden': true }, confirmRestore ? '✓' : ''), h('span', null, B.confirm)),
            h('p', { className: 'om36-copy-msg' + (feedback === 'restoreFailed' ? ' is-error' : ''), role: 'status' }, feedback === 'restoreFailed' ? B.failed : ''),
            h('div', { className: 'om36-modal-actions' }, h('button', { type: 'button', className: 'om36-btn om36-btn-ghost om36-btn-sm', onClick: closeDialog }, B.cancel), h('button', { type: 'button', className: 'om36-btn om36-btn-primary om36-btn-sm', disabled: disabled || !confirmRestore, onClick: () => { void restoreBackup(); } }, t(feedback === 'restoring' ? 'restoring' : 'restore'))))));
    }
    return h(React.Fragment, null, main, portal);
  };
}
