// DEV-071 Glass Atelier: own markup/classes; keeps all original settings, persistence and backup operations.
function createGlassAtelier071(React, ReactDOM) {
  const h = React.createElement;
  const { useState, useEffect, useRef, useId } = React;
  const KEYS = ['showTitles','refreshSeconds'];
  const same = (key, a, b) => a === b;
  const matching = (a, b) => KEYS.every(key => same(key, a?.[key], b?.[key]));
  const valid = d => d?.version === 4 && typeof d.writable === 'boolean' && typeof d.baseline === 'string' && d.preferences && KEYS.every(k => Object.hasOwn(d.preferences, k)) && Object.keys(d.preferences).length === KEYS.length && typeof d.preferences.showTitles === 'boolean' && [2,5,10].includes(d.preferences.refreshSeconds);
  const payload = value => Object.fromEntries(KEYS.map(k => [k, value[k]]));
  async function request(path, signal, options = {}) {
    const timeout = AbortSignal.timeout(options.method ? 8000 : 4000);
    try {
      const url = new URL(path, document.baseURI);
      if (url.origin !== location.origin) return { kind: 'offline' };
      const response = await fetch(url, { credentials: 'same-origin', mode: 'same-origin', redirect: 'error', cache: 'no-store', ...options, signal: AbortSignal.any([signal, timeout]) });
      if (!response.ok) return { kind: response.status === 401 || response.status === 403 ? 'denied' : response.status === 404 ? 'missing' : 'http', status: response.status };
      if (!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type') ?? '')) return { kind: 'invalid' };
      return { kind: 'connected', data: await response.json() };
    } catch (error) { return { kind: timeout.aborted ? 'timeout' : error instanceof SyntaxError ? 'invalid' : 'offline' }; }
  }
  function reconcile(data, candidate) {
    const matches = !candidate || matching(data.preferences, candidate);
    return { settings: { kind: 'ready', version: data.version, baseline: data.baseline, writable: data.writable, backup: data.backup, preferences: data.preferences }, draft: matches ? data.preferences : candidate, feedback: candidate ? matches ? 'saved' : 'differs' : '' };
  }
  return function GlassAtelier071({ t, lang, generation, MemoryPanel, Icon }) {
    const [settings, setSettings] = useState({ kind: 'loading' });
    const [draft, setDraft] = useState(null);
    const [feedback, setFeedback] = useState('');
    const [busy, setBusy] = useState(false);
    const [confirmRestore, setConfirmRestore] = useState(false);
    const [backupOpen, setBackupOpen] = useState(false);
    const edits = useRef(null), requests = useRef(null), triggerRef = useRef(null), dialogRef = useRef(null), uid = useId();
    const balanceStore = typeof balanceReportPreferences !== 'undefined' ? balanceReportPreferences : null;
    const nextActionStore = typeof nextSuggestionPreferences !== 'undefined' ? nextSuggestionPreferences : null;
    const [balanceReport, setBalanceReport] = useState(() => { try { return balanceStore?.getSnapshot?.() ?? { enabled: false, temporary: false }; } catch (_) { return { enabled: false, temporary: false }; } });
    const [nextAction, setNextAction] = useState(() => { try { return nextActionStore?.getSnapshot?.() ?? { enabled: false, temporary: false }; } catch (_) { return { enabled: false, temporary: false }; } });
    useEffect(() => { const sync = () => { try { setBalanceReport(balanceStore?.getSnapshot?.() ?? { enabled: false, temporary: false }); } catch (_) {} }; sync(); return balanceStore?.subscribe?.(sync); }, [balanceStore]);
    useEffect(() => { const sync = () => { try { setNextAction(nextActionStore?.getSnapshot?.() ?? { enabled: false, temporary: false }); } catch (_) {} }; sync(); return nextActionStore?.subscribe?.(sync); }, [nextActionStore]);
    useEffect(() => { if (!backupOpen) return undefined; const prev = triggerRef.current; const onKey = event => { if (event.key === 'Escape') { event.preventDefault(); setBackupOpen(false); } }; document.addEventListener('keydown', onKey); queueMicrotask(() => dialogRef.current?.focus?.()); return () => { document.removeEventListener('keydown', onKey); queueMicrotask(() => prev?.focus?.()); }; }, [backupOpen]);
    if (!requests.current) requests.current = { settings: { controller: null, start() { this.controller?.abort(); this.controller = new AbortController(); return this.controller.signal; }, stop() { this.controller?.abort(); } } };
    const preferencesPath = 'api/dsh-omni/preferences';
    const refreshSettings = async (candidate = null) => {
      const owner = typeof generation?.getSnapshot === 'function' ? generation.getSnapshot() : undefined;
      const signal = requests.current.settings.start();
      if (candidate) { setBusy(true); setFeedback('verifying'); } else { setBusy(false); setSettings({ kind: 'loading' }); setDraft(null); setFeedback(''); setConfirmRestore(false); }
      if (!owner) { setBusy(false); setSettings({ kind: 'loadFail' }); return; }
      const response = await request(preferencesPath, signal);
      if (signal.aborted || owner !== generation.getSnapshot()) return;
      setBusy(false); const data = response.data;
      if (response.kind === 'denied') { edits.current = null; setDraft(null); setSettings({ kind: 'loadFail' }); setFeedback('denied'); return; }
      if (!valid(data)) { if (candidate) setFeedback('verifyFailed'); else setSettings({ kind: 'loadFail' }); return; }
      const pending = edits.current ? { ...data.preferences, ...edits.current } : null;
      const next = reconcile(data, pending ?? candidate);
      if (!candidate && next.feedback === 'saved') next.feedback = '';
      setSettings(next.settings); setDraft(next.draft); setFeedback(next.feedback);
    };
    useEffect(() => { const current = requests.current; let alive = true; const load = () => { if (alive) void refreshSettings().catch(() => { if (alive) { setBusy(false); setSettings({ kind: 'loadFail' }); } }); }; load(); let unsubscribe = () => {}; try { if (generation && typeof generation.subscribe === 'function') unsubscribe = generation.subscribe(() => { if (alive) load(); }); } catch (_) {} return () => { alive = false; try { current.settings.stop(); unsubscribe?.(); } catch (_) {} }; }, [generation]);
    useEffect(() => { if (settings.kind !== 'ready') return; const current = { ...settings.preferences, ...(draft || {}) }; const out = {}; for (const k of KEYS) if (!same(k, current[k], settings.preferences[k])) out[k] = current[k]; edits.current = Object.keys(out).length ? out : null; }, [settings, draft]);
    const dirty = Boolean(draft && !matching(draft, settings.preferences));
    const disabled = busy || settings.kind !== 'ready' || !settings.writable;
    const save = async event => {
      event.preventDefault(); const owner = generation.getSnapshot(); if (!owner || disabled || !dirty) return;
      const signal = requests.current.settings.start(); setBusy(true); setFeedback('');
      const { data } = await request(preferencesPath, signal, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Omni-Base': settings.baseline }, body: JSON.stringify(payload(draft)) });
      if (signal.aborted || owner !== generation.getSnapshot()) return; setBusy(false);
      if (!valid(data) || !matching(data.preferences, draft)) { setFeedback('writeFailed'); return; }
      const next = reconcile(data, draft); edits.current = null; setSettings(next.settings); setDraft(next.draft); setFeedback(next.feedback);
    };
    const restoreBackup = async () => {
      const owner = generation.getSnapshot(); if (!owner || disabled || !settings.backup?.available || !confirmRestore) return;
      const signal = requests.current.settings.start(); setBusy(true); setFeedback('restoring');
      const { data } = await request('api/dsh-omni/preferences/restore', signal, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ confirm: true, backup_saved_at: settings.backup.savedAt, expected_baseline: settings.baseline }) });
      if (signal.aborted || owner !== generation.getSnapshot()) return; setBusy(false); setConfirmRestore(false);
      if (!valid(data)) { setFeedback('restoreFailed'); return; }
      edits.current = null; setBackupOpen(false); const next = reconcile(data, null); setSettings(next.settings); setDraft(next.draft); setFeedback('restored');
    };
    const readTime = at => new Date(at).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' });
    const changeDisplay = change => { const onOff = v => v ? t('diffOn') : t('diffOff'), from = change.from, to = change.to; if (change.key === 'showTitles') return { label: t('names'), from: onOff(from), to: onOff(to) }; if (change.key === 'refreshSeconds') return { label: t('refresh'), from: from + ' ' + t('seconds'), to: to + ' ' + t('seconds') }; return { label: change.key, from: JSON.stringify(from), to: JSON.stringify(to) }; };
    const backupChangesRows = settings.backup?.available ? KEYS.filter(key => settings.backup.preferences?.[key] !== settings.preferences?.[key]).map(key => ({ key, from: settings.preferences[key], to: settings.backup.preferences?.[key] })) : [];
    const verify = ['writeFailed','verifyFailed','verifying'].includes(feedback);
    const status = feedback || (settings.kind === 'ready' ? !settings.writable ? 'readOnly' : dirty && !busy ? 'changed' : '' : settings.kind === 'loading' ? 'loading' : 'loadFail');
    const tone = ['saved','restored'].includes(feedback) ? 'success' : ['restoring','saving','verifying'].includes(feedback) ? 'busy' : ['writeFailed','verifyFailed','restoreFailed','denied','loadFail','differs'].includes(feedback) ? 'error' : 'muted';
    const statusText = t(status === 'saved' ? 'saved' : feedback === 'writeFailed' ? 'conflict' : status);
    const commit = value => { setFeedback(''); setDraft({ ...draft, ...value }); };
    const toggle = (key, label, desc, checked, onChange, unavailable = false, locked = unavailable) => {
      const inputId = uid + '-' + key; const off = unavailable || locked;
      return h('label', { className: 'ag71-tog' + (checked ? ' is-on' : '') + (off ? ' is-disabled' : ''), htmlFor: inputId, 'data-pref': key, key },
        h('span', { className: 'ag71-tog-copy' }, h('strong', null, label), h('small', { id: inputId + '-help' }, desc)),
        h('input', { type: 'checkbox', role: 'switch', id: inputId, 'aria-describedby': inputId + '-help', checked: Boolean(checked), disabled: off, onChange: event => onChange(event.target.checked) }),
        h('span', { className: 'ag71-track', 'aria-hidden': 'true' }, h('span', { className: 'ag71-pearl' })));
    };
    const refreshIndex = draft ? [2,5,10].indexOf(draft.refreshSeconds) : 0;
    const display = draft ? h('section', { className: 'ag71-sheet ag71-display', 'aria-labelledby': uid + '-display-title' },
      h('header', { className: 'ag71-sec-head' }, h('span', { className: 'ag71-kicker' }, t('displayKicker')), h('h3', { id: uid + '-display-title' }, t('displayTitle')), h('p', null, t('displayIntro'))),
      h('div', { className: 'ag71-grid' },
        toggle('titles', t('names'), t('namesHint'), draft.showTitles, value => { commit({ showTitles: value }); }, false, disabled),
        h('div', { className: 'ag71-tog ag71-refresh', 'data-pref': 'refresh', key: 'refresh' },
          h('span', { className: 'ag71-tog-copy' }, h('strong', { id: uid + '-refresh' }, t('refresh')), h('small', { id: uid + '-refresh-help' }, t('refreshHint'))),
          h('div', { className: 'ag71-rail', role: 'radiogroup', 'aria-label': t('refresh'), 'aria-describedby': uid + '-refresh-help', style: { '--ag-idx': refreshIndex } },
            h('span', { className: 'ag71-lens', 'aria-hidden': 'true' }),
            [2,5,10].map((value, index) => h('label', { className: 'ag71-seg', key: value }, h('input', { type: 'radio', name: uid + '-refresh-choice', value: String(value), checked: draft.refreshSeconds === value, disabled, 'aria-label': value + ' ' + t('seconds'), onChange: () => commit({ refreshSeconds: value }), onKeyDown: event => { if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) { event.preventDefault(); const next = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? (index + 2) % 3 : (index + 1) % 3; commit({ refreshSeconds: [2,5,10][next] }); const group = event.currentTarget.closest('.ag71-rail'); queueMicrotask(() => group?.querySelectorAll('input')[next]?.focus()); } } }), h('span', null, value + ' ' + t('seconds')))))),
        toggle('balance', t('balance'), balanceStore ? t('balanceHint') : t('balanceUnavailable'), balanceReport.enabled, value => { if (!balanceStore || typeof balanceStore.set !== 'function') return; try { balanceStore.set(Boolean(value)); setBalanceReport(balanceStore.getSnapshot()); } catch (_) {} }, !balanceStore, false),
        toggle('nextAction', t('nextAction'), nextActionStore ? t('nextActionHint') : t('nextActionUnavailable'), nextAction.enabled, value => { if (!nextActionStore || typeof nextActionStore.set !== 'function') return; try { nextActionStore.set(Boolean(value)); setNextAction(nextActionStore.getSnapshot()); } catch (_) {} }, !nextActionStore, false)),
      h('p', { className: 'ag71-note', role: 'status' }, (balanceReport.temporary || nextAction.temporary) ? t('displayNoteTemp') : t('displayNote'))) : null;
    const backup = draft ? h('button', { type: 'button', ref: triggerRef, className: 'ag71-backup', 'aria-haspopup': 'dialog', 'aria-expanded': backupOpen, onClick: () => { setFeedback(''); setConfirmRestore(false); setBackupOpen(true); } },
      h('span', { className: 'ag71-backup-ico', 'aria-hidden': 'true' }, h(Icon, { name: 'archive', size: 18 })),
      h('span', { className: 'ag71-backup-copy' }, h('strong', null, t('backup')), h('small', null, settings.backup?.available ? h(React.Fragment, null, h('b', null, t('backupMeta')), ' ', readTime(settings.backup.savedAt), ' · ', t('backupVersion'), ' ', settings.backup.version) : t('noBackup'))),
      h('span', { className: 'ag71-badge' }, settings.backup?.available ? t('openBackup') : t('noBackup')),
      h('span', { className: 'ag71-backup-cta' }, h('span', { className: 'ag71-backup-cta-label' }, t('viewBackup')), h('span', { className: 'ag71-chev','aria-hidden':true }, h(Icon, { name: 'chevron', size: 14 })))) : null;
    const main = h('section', { className: 'ag71-drawer ag71-embed ag71-atelier', 'aria-labelledby': uid + '-heading', 'data-testid': 'lanverse-omni-settings' },
      h('header', { className: 'ag71-top' },
        h('div', { className: 'ag71-brand' }, h('span', { className: 'ag71-mark' }, h(Icon, { name: 'brand', size: 32 })), h('div', { className: 'ag71-brand-copy' }, h('h2', { id: uid + '-heading' }, t('panel'), ' ', h('span', { className: 'ag71-version' }, 'v' + OMNI_UI_VERSION)))),
        h('div', { className: 'ag71-command' },
          h('p', { className: 'ag71-status', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true', 'data-tone': tone, 'aria-label': t('statusLabel') }, ['success','error','busy'].includes(tone) ? h('span', { className: 'ag71-status-ico', 'aria-hidden': 'true' }, tone === 'success' ? '✓' : tone === 'busy' ? '◌' : '!') : null, statusText),
          h('div', { className: 'ag71-actions' },
            (settings.kind === 'loadFail' || verify) && h('button', { type: 'button', className: 'ag71-btn ag71-btn-ghost', disabled: busy, onClick: () => refreshSettings(verify ? draft : null) }, t(feedback === 'verifying' ? 'verifying' : verify ? 'verify' : 'retry')),
            dirty && !busy && h('button', { type: 'button', className: 'ag71-btn ag71-btn-ghost', disabled, onClick: () => { setFeedback(''); setDraft(settings.preferences); edits.current = null; } }, t('discard')),
            h('button', { type: 'submit', className: 'ag71-btn ag71-btn-primary', form: uid + '-form', disabled: disabled || !dirty }, t(feedback === 'restoring' ? 'restoring' : busy && feedback !== 'verifying' ? 'saving' : 'save'))))),
      h('form', { id: uid + '-form', className: 'ag71-form', onSubmit: save, noValidate: true },
        draft ? h('div', { className: 'ag71-body' }, display, backup, MemoryPanel && h('div', { className: 'ag71-memory' }, h(MemoryPanel, { key: 'omni-memory', lang, generation }))) : h('div', { className: 'ag71-state' }, h('p', { role: 'status' }, t(settings.kind === 'loading' ? 'loading' : settings.kind === 'ready' ? 'readOnly' : 'loadFail')))));
    const modal = backupOpen && settings.backup?.available ? h('div', { className: 'ag71-modal-backdrop', onMouseDown: event => { if (event.target === event.currentTarget) setBackupOpen(false); } },
      h('section', { className: 'ag71-modal', role: 'dialog', 'aria-modal': true, 'aria-labelledby': uid + '-backup-title', tabIndex: -1, ref: dialogRef },
        h('header', { className: 'ag71-modal-head' }, h('div', null, h('span', { className: 'ag71-kicker' }, t('panel')), h('h3', { id: uid + '-backup-title' }, t('backup')), h('p', null, t('backupMeta') + ' ' + readTime(settings.backup.savedAt) + ' · ' + t('backupVersion') + ' ' + settings.backup.version)), h('button', { type: 'button', className: 'ag71-btn ag71-btn-ghost ag71-btn-icon', 'aria-label': t('close'), onClick: () => setBackupOpen(false) }, h(Icon, { name: 'close', size: 16 }))),
        h('div', { className: 'ag71-modal-body' }, h('div', { className: 'ag71-diff-card' }, h('p', { className: 'ag71-diff-label' }, t('backupDiff')), backupChangesRows.length ? h('div', { className: 'ag71-diff', role: 'list', 'aria-label': t('backupDiff') }, backupChangesRows.map(change => { const { label, from, to } = changeDisplay(change); return h('div', { className: 'ag71-diff-row', role: 'listitem', key: change.key }, h('b', null, label), h('span', { className: 'ag71-before' }, from), h('span', { className: 'ag71-arrow', 'aria-hidden': true }, '→'), h('span', { className: 'ag71-after' }, to)); })) : h('p', { className: 'ag71-hint' }, t('noBackupDiff'))), h('p', { className: 'ag71-safety' }, t('backupSafety')), h('label', { className: 'ag71-confirm', htmlFor: uid + '-confirm-restore' }, h('input', { type: 'checkbox', id: uid + '-confirm-restore', checked: confirmRestore, disabled, onChange: event => setConfirmRestore(event.target.checked) }), h('span', { className: 'ag71-check-box', 'aria-hidden': 'true' }, confirmRestore ? '✓' : ''), h('span', null, t('confirm'))), h('div', { className: 'ag71-modal-actions' }, h('button', { type: 'button', className: 'ag71-btn ag71-btn-ghost', onClick: () => setBackupOpen(false) }, t('discard')), h('button', { type: 'button', className: 'ag71-btn ag71-btn-secondary', disabled: disabled || !confirmRestore, onClick: () => { void restoreBackup(); } }, t(feedback === 'restoring' ? 'restoring' : 'restore')))))) : null;
    const portal = modal && ReactDOM?.createPortal ? ReactDOM.createPortal(modal, document.body) : modal;
    return h(React.Fragment, null, main, portal);
  };
}
