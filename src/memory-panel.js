// Lanverse Omni 0.16.0 · Atelier 内克制的“长期记忆”面板：查看/来源/纠正为…/删除/清空/暂停/手动添加。
// 只经同源 POST /api/dsh-omni/memory/v2；不读取模型、隐藏推理或第三方数据；不新增模型调用。
const OMNI_MEMORY_V2_CLIENT_PATH = 'api/dsh-omni/memory/v2';
function createOmniMemoryPanel(React) {
  const { createElement: h, useState, useEffect, useRef, useId } = React;
  const useStableId = typeof useId === 'function' ? useId : () => { const fallback = useRef(null); if (fallback.current === null) fallback.current = 'mem'; return fallback.current; };
  const T = {
    zh: {
      kicker: '长期记忆 · 本地规则', title: '记住明确的约定，不偷看对话',
      loading: '正在读取本机记忆状态…', unavailable: '本机记忆暂不可用', paused: '已暂停自动记忆与召回 · 已保存的记忆保留', enabled: '已启用 · 自动记住明确的项目约定、偏好与决定（可能漏记）', degraded: '降级：部分记录未通过校验，已跳过并保留原始数据',
      autoLabel: '自动记忆与召回', autoHint: '默认开启；只对直属用户消息按规则保守抽取，不调用额外模型', autoUnavailable: '记忆存储不可用，暂不能更改', expand: '查看与纠错', collapse: '收起记忆',
      transparency: '只保存你本人直属消息里明确的偏好、决定、项目约定或纠正，绝不保存整段对话、助手猜测、隐藏推理、工具/网页正文；凭据类内容不会自动保存或注入。被召回的条目会作为系统提示的一部分发送给当前模型提供商，并写入本会话日志。删除/纠正后不再进入后续召回，但不会抹去此前已生成的日志或回答。',
      retry: '重新读取', noWorkspace: '还没有已归属的项目工作区；自动记忆只按官方工作区分组，尚无可查看内容。',
      workspace: '查看项目', refresh: '刷新', addToggle: '手动添加', addHide: '收起手动添加', addTitle: '手动记住一条（需你明确填写）',
      kind: '类型', titleLabel: '标题（可空）', bodyLabel: '内容（必填，最多 8000 字）', tagsLabel: '标签（逗号分隔，可空）', addGlobal: '设为全局（所有项目都可见）', addSubmit: '保存手动记忆', adding: '保存中…',
      kinds: { fact: '事实', preference: '偏好', decision: '决定', handoff: '交接', correction: '纠正' }, scopes: { project: '本项目', global: '全局' }, origins: { auto: '自动记住', manual: '手动', legacy: '旧版手动导入' }, withheld: '敏感内容已屏蔽，不展示、不召回',
      sourceAuto: '来源：会话 {s} · 事件 #{seq} · {time}', sourceManual: '来源：手动添加 · 更新 {time}', sourceLegacy: '来源：旧版手动账本导入 · 更新 {time}', sourceAutoNoTime: '来源：会话 {s} · 事件 #{seq}', revision: '修订 #{rev}',
      empty: '还没有记住任何内容。对助手说“以后这个项目必须…”“我偏好…”之类的明确约定即可自动记住，也可以手动添加。',
      count: '当前显示 {n} 条有效记忆 · 仅本机保存', reviewTitle: '待确认的纠正 · 需要你决定', reviewHint: '新旧说法存在冲突或指向不唯一，尚未更改任何旧记忆。', reviewOld: '旧说法（仍有效）', reviewNew: '新说法（尚未启用）', reviewMissingOld: '关联的旧说法当前不可用', reviewAdopt: '采用新说法', reviewKeep: '保留旧说法', reviewDelete: '删除待确认', reviewCancel: '取消', reviewConfirmAdopt: '确认采用新说法？旧说法将停用并清空正文；新说法成为有效记忆。', reviewConfirmKeep: '确认保留旧说法？不会启用新说法，仅保留追溯指针。', reviewConfirmDelete: '确认删除这条待确认纠正？旧说法不受影响。', reviewAdopted: '已采用新说法，旧说法已停用。', reviewKept: '已保留旧说法，新说法未启用。', reviewDeleted: '已删除这条待确认纠正。', correct: '纠正为…', saveCorrect: '保存纠正', cancel: '取消', correcting: '保存中…', correctHint: '会写为新版本并停用旧条（旧正文清空、保留审计指针）；修正后的说法进入下一次召回。', correctPlaceholder: '输入纠正后的正确说法（原句不会被改写）',
      delete: '删除…', confirmDelete: '确认忘记这条？将覆盖正文并留下不可召回的墓碑。', confirmDeleteBtn: '确认删除', deleting: '删除中…',
      clear: '清空本项目的长期记忆…', confirmClear: '确认清空本项目全部有效长期记忆？将逐条写墓碑，全局条目不受影响。', confirmClearBtn: '确认清空本项目的长期记忆', clearing: '清空中…', cleared: '已清空本项目的长期记忆。', savedCorrect: '已保存纠正，旧条已停用。', deleted: '已删除并写入墓碑。', added: '已手动保存。', pausedNotice: '已暂停自动记忆与召回。', resumedNotice: '已恢复自动记忆与召回。',
      errNetwork: '无法连接本机记忆路由；旧列表保留。', errUnavailable: '本机记忆存储暂不可用；未把未知显示为 0 条，请稍后重试。', errSecret: '内容包含疑似凭据/验证码等敏感信息，已拒绝保存和自动召回。', errConflict: '这条记忆已被更新（修订冲突）；没有覆盖，已重新读取最新列表。', errNotFound: '这条记忆已不存在。', errInvalid: '内容不符合限制（正文必填且不超过 8000 字；标题不超过 200 字；标签最多 20 个）。', errGeneric: '操作未完成：', errWorkspace: '当前工作区不可用。',
      foot: '仅在本机 DSH 数据目录保存；不联网同步、不依赖第三方。删除仅保证以后不再召回，旧会话日志与历史回答不会追溯擦除。',
    },
    en: {
      kicker: 'LONG-TERM MEMORY · LOCAL RULES', title: 'Remember explicit agreements, not conversations',
      loading: 'Reading local memory status…', unavailable: 'Local memory is unavailable', paused: 'Automatic capture and recall are paused · saved memories are kept', enabled: 'On · conservatively remembers explicit project rules, preferences and decisions (may miss some)', degraded: 'Degraded: some records failed validation and were skipped; raw data is preserved',
      autoLabel: 'Automatic memory and recall', autoHint: 'On by default; conservative rules over direct user messages only, no extra model call', autoUnavailable: 'Memory store unavailable; cannot change right now', expand: 'View & correct', collapse: 'Collapse memory',
      transparency: 'Only explicit preferences, decisions, project conventions or corrections in your own direct messages are saved — never full conversations, assistant guesses, hidden reasoning, tool or web content. Credential-like text is not auto-saved or injected. Recalled notes are sent to the current model provider as part of the system prompt and recorded in this session log. Delete/correct removes them from later recall, but earlier logs or answers are not erased.',
      retry: 'Reload', noWorkspace: 'No owned workspace yet; automatic memory is grouped by official workspaces, so there is nothing to show.',
      workspace: 'Workspace', refresh: 'Refresh', addToggle: 'Add manually', addHide: 'Hide manual form', addTitle: 'Remember one manually (you type it)',
      kind: 'Kind', titleLabel: 'Title (optional)', bodyLabel: 'Body (required, up to 8000 characters)', tagsLabel: 'Tags (comma-separated, optional)', addGlobal: 'Make global (visible in all projects)', addSubmit: 'Save manual memory', adding: 'Saving…',
      kinds: { fact: 'Fact', preference: 'Preference', decision: 'Decision', handoff: 'Handoff', correction: 'Correction' }, scopes: { project: 'This project', global: 'Global' }, origins: { auto: 'Auto', manual: 'Manual', legacy: 'Legacy manual import' }, withheld: 'Sensitive content withheld from display and recall',
      sourceAuto: 'Source: session {s} · event #{seq} · {time}', sourceManual: 'Source: manual · updated {time}', sourceLegacy: 'Source: legacy manual import · updated {time}', sourceAutoNoTime: 'Source: session {s} · event #{seq}', revision: 'Revision #{rev}',
      empty: 'Nothing remembered yet. Say something explicit like “from now on this project must…” or “I prefer…”, or add one manually.',
      count: 'Showing {n} active memories · local only', reviewTitle: 'Corrections awaiting your decision', reviewHint: 'The old and new claims conflict or the target is ambiguous. No existing memory has been changed.', reviewOld: 'Old claim (still active)', reviewNew: 'New claim (not enabled yet)', reviewMissingOld: 'The linked old claim is currently unavailable', reviewAdopt: 'Adopt new claim', reviewKeep: 'Keep old claim', reviewDelete: 'Delete pending correction', reviewCancel: 'Cancel', reviewConfirmAdopt: 'Adopt the new claim? The old claim will be retired and its body cleared; the new one becomes active.', reviewConfirmKeep: 'Keep the old claim? The new claim stays disabled and only a trace pointer remains.', reviewConfirmDelete: 'Delete this pending correction? The old claim is unaffected.', reviewAdopted: 'New claim adopted; the old claim was retired.', reviewKept: 'Old claim kept; the new claim was not enabled.', reviewDeleted: 'Pending correction deleted.', correct: 'Correct to…', saveCorrect: 'Save correction', cancel: 'Cancel', correcting: 'Saving…', correctHint: 'Creates a new version and retires the old one (old body cleared, audit pointer kept); the correction is recalled next.', correctPlaceholder: 'Type the corrected statement (the original is not rewritten)',
      delete: 'Delete…', confirmDelete: 'Forget this entry? Body is overwritten with a tombstone and will not be recalled.', confirmDeleteBtn: 'Confirm delete', deleting: 'Deleting…',
      clear: 'Clear this project’s memory…', confirmClear: 'Clear all active memories in this project? Each gets a tombstone; global entries are untouched.', confirmClearBtn: 'Confirm clear project', clearing: 'Clearing…', cleared: 'Project memory cleared.', savedCorrect: 'Correction saved; the old entry is retired.', deleted: 'Deleted with a tombstone.', added: 'Saved manually.', pausedNotice: 'Automatic capture and recall paused.', resumedNotice: 'Automatic capture and recall resumed.',
      errNetwork: 'Could not reach the local memory route; previous list kept.', errUnavailable: 'Local memory store unavailable; unknown is not shown as zero. Try again later.', errSecret: 'Content looks like a credential or verification code; refused and never auto-recalled.', errConflict: 'Memory changed elsewhere (revision conflict); nothing was overwritten, latest list reloaded.', errNotFound: 'This memory no longer exists.', errInvalid: 'Invalid content (body required up to 8000 chars; title up to 200; up to 20 tags).', errGeneric: 'Action did not complete: ', errWorkspace: 'This workspace is unavailable.',
      foot: 'Stored only in the local DSH data directory; no sync, no third-party service. Deletion only prevents future recall; old session logs and past answers are not retroactively erased.',
    },
  };
  /* Focus the alertdialog's safe (cancel) action when it appears; Escape cancels and focus returns to the trigger (or the panel when the trigger was replaced). */
  function useAlertDismiss(active, triggerRef, onCancel, fallbackRef) {
    const boxRef = useRef(null), cancelRef = useRef(onCancel);
    cancelRef.current = onCancel;
    useEffect(() => {
      if (!active) return undefined;
      let timer = null;
      try {
        timer = setTimeout(() => {
          try {
            const box = boxRef.current;
            const find = selector => (box && typeof box.querySelector === 'function' ? box.querySelector(selector) : null);
            const target = find('[data-mem-cancel="true"]:not(:disabled)') || find('button:not(:disabled)') || box;
            try { target?.focus?.(); } catch (_) {}
          } catch (_) {}
        }, 30);
      } catch (_) {}
      const onKey = ev => {
        if (!ev || ev.key !== 'Escape') return;
        try { ev.preventDefault(); ev.stopPropagation(); } catch (_) {}
        try { cancelRef.current?.(); } catch (_) {}
      };
      try { document.addEventListener('keydown', onKey, true); } catch (_) {}
      return () => {
        try { if (timer) clearTimeout(timer); } catch (_) {}
        try { document.removeEventListener('keydown', onKey, true); } catch (_) {}
        const restore = () => {
          let target = triggerRef && triggerRef.current;
          try {
            if (!target || target.isConnected === false) {
              const panel = fallbackRef && fallbackRef.current;
              const find = selector => (panel && typeof panel.querySelector === 'function' ? panel.querySelector(selector) : null);
              target = find('.lv-mem2-clear .lv-mem2-btn') || panel || target;
            }
          } catch (_) { target = triggerRef && triggerRef.current; }
          try { target?.focus?.(); } catch (_) {}
        };
        try { setTimeout(restore, 0); } catch (_) { restore(); }
      };
    }, [active]);
    return boxRef;
  }
  return function OmniMemoryPanel({ lang = 'zh', generation }) {
    const dict = T[lang] || T.zh; const t = k => dict[k] ?? T.zh[k] ?? k;
    const [open, setOpen] = useState(false);
    const [epoch, setEpoch] = useState(0);
    const [meta, setMeta] = useState({ kind: 'loading', workspaces: [], autoEnabled: true, info: null, error: null });
    const [ws, setWs] = useState('');
    const [list, setList] = useState({ kind: 'idle', data: null, error: null });
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState(null);
    const [confirmDelete, setConfirmDelete] = useState(null);
    const [correctId, setCorrectId] = useState(null); const [correctText, setCorrectText] = useState('');
    const [showAdd, setShowAdd] = useState(false); const [add, setAdd] = useState({ kind: 'fact', title: '', body: '', tags: '', global: false });
    const [confirmClear, setConfirmClear] = useState(false); const [reviewConfirm, setReviewConfirm] = useState(null);
    const [refreshKey, setRefreshKey] = useState(0);
    const reactId = useStableId();
    const uid = 'lv-mem2-' + (String(reactId).replace(/[^A-Za-z0-9_-]/g, '') || 'id');
    const metaRev = useRef(0), listRev = useRef(0), alive = useRef(true);
    const panelRef = useRef(null), reviewTrigger = useRef(null), deleteTrigger = useRef(null), clearTrigger = useRef(null);
    const reviewBoxRef = useAlertDismiss(Boolean(reviewConfirm), reviewTrigger, () => setReviewConfirm(null), panelRef);
    const deleteBoxRef = useAlertDismiss(Boolean(confirmDelete), deleteTrigger, () => setConfirmDelete(null), panelRef);
    const clearBoxRef = useAlertDismiss(Boolean(confirmClear), clearTrigger, () => setConfirmClear(false), panelRef);
    useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
    useEffect(() => {
      let owner; try { owner = generation?.getSnapshot?.(); } catch (_) { owner = undefined; }
      const reset = () => { let next; try { next = generation?.getSnapshot?.(); } catch (_) { return; } if (Object.is(owner, next)) return; owner = next; setEpoch(e => e + 1); };
      let un = () => {}; try { un = generation?.subscribe?.(reset) || un; } catch (_) {}
      return () => { try { un(); } catch (_) {} };
    }, [generation]);
    const request = async (body, signal) => {
      try {
        if (!document.baseURI) return { ok: false, status: 0, data: { ok: false, error: 'NETWORK' } };
        const url = new URL(OMNI_MEMORY_V2_CLIENT_PATH, document.baseURI);
        if (url.origin !== location.origin) return { ok: false, status: 0, data: { ok: false, error: 'NETWORK' } };
        const timeout = typeof AbortSignal?.timeout === 'function' ? AbortSignal.timeout(8000) : null;
        const combined = signal && timeout && typeof AbortSignal?.any === 'function' ? AbortSignal.any([signal, timeout]) : (signal || timeout);
        const response = await fetch(url.href, { method: 'POST', credentials: 'same-origin', mode: 'same-origin', redirect: 'error', cache: 'no-store', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), ...(combined ? { signal: combined } : {}) });
        let data = null; try { data = await response.json(); } catch (_) {}
        return { ok: Boolean(response.ok), status: response.status, data };
      } catch (_) { return { ok: false, status: 0, data: { ok: false, error: 'NETWORK' } }; }
    };
    useEffect(() => { let cancelled = false; const rev = ++metaRev.current; (async () => {
      if (!cancelled) setMeta(m => ({ ...m, kind: m.info ? m.kind : 'loading', error: null }));
      const r = await request({ action: 'context' }); if (cancelled || rev !== metaRev.current) return;
      if (!r.ok || !r.data?.ok) { setMeta(m => ({ ...m, kind: 'error', error: r.data?.error || 'HTTP_' + r.status })); return; }
      const wss = Array.isArray(r.data.workspaces) ? r.data.workspaces : [];
      setMeta({ kind: 'ready', workspaces: wss, autoEnabled: Boolean(r.data.autoEnabled), info: r.data.info || null, error: null });
      setWs(prev => wss.some(w => w.id === prev) ? prev : (wss[0]?.id || ''));
    })(); return () => { cancelled = true; }; }, [epoch]);
    useEffect(() => { setList({ kind: 'idle', data: null, error: null }); setNotice(null); setConfirmDelete(null); setCorrectId(null); setConfirmClear(false); setReviewConfirm(null); }, [ws]);
    useEffect(() => {
      if (!open || meta.kind !== 'ready' || !ws) { if (!open) { listRev.current++; } return undefined; }
      let cancelled = false; const rev = ++listRev.current;
      setList(l => ({ kind: 'loading', data: l.data, error: null }));
      (async () => { const r = await request({ action: 'list', workspaceId: ws }); if (cancelled || rev !== listRev.current) return;
        if (!r.ok || !r.data?.ok) { setList(l => ({ kind: 'error', data: l.data, error: r.data?.error || 'HTTP_' + r.status })); return; }
        setList({ kind: 'ready', data: r.data, error: null });
      })();
      return () => { cancelled = true; };
    }, [open, ws, meta.kind, refreshKey, epoch]);
    const errorText = code => code === 'NETWORK' ? t('errNetwork') : code === 'MEMORY_UNAVAILABLE' || code === 'STORAGE_WRITE' || code === 'STORAGE_UNAVAILABLE' ? t('errUnavailable') : code === 'SECRET_REJECTED' ? t('errSecret') : code === 'CONFLICT' ? t('errConflict') : code === 'NOT_FOUND' ? t('errNotFound') : ['INVALID_BODY', 'INVALID_KIND', 'INVALID_TITLE', 'INVALID_TAGS', 'INVALID_WORKSPACE', 'INVALID_ID'].includes(code) ? t('errInvalid') : code === 'workspace' ? t('errWorkspace') : t('errGeneric') + String(code || 'ERROR');
    const applyResult = (r, successText) => {
      if (!r.ok || !r.data?.ok) { const code = r.data?.error || (r.status ? 'HTTP_' + r.status : 'NETWORK'); setNotice({ ok: false, text: errorText(code) }); if (code === 'CONFLICT') setRefreshKey(k => k + 1); if (code === 'MEMORY_UNAVAILABLE' || code === 'STORAGE_UNAVAILABLE') setMeta(m => ({ ...m, info: m.info ? { ...m.info, ready: false, degraded: true, errorCode: code } : m.info })); return false; }
      setNotice({ ok: true, text: successText }); setRefreshKey(k => k + 1); return true;
    };
    const toggleAuto = async next => {
      if (busy) return; setBusy(true); setNotice(null);
      const r = await request({ action: 'setAutoEnabled', ...(ws ? { workspaceId: ws } : {}), enabled: Boolean(next) });
      if (!alive.current) return; setBusy(false);
      if (applyResult(r, next ? t('resumedNotice') : t('pausedNotice'))) setMeta(m => ({ ...m, autoEnabled: Boolean(r.data.autoEnabled), info: r.data.info || m.info }));
    };
    const mutate = async (body, successText, after) => {
      if (busy || !ws) return; setBusy(true); setNotice(null);
      const r = await request({ action: body.action, workspaceId: ws, ...body });
      if (!alive.current) return; setBusy(false);
      if (!r.ok || !r.data?.ok) { applyResult(r, ''); return; }
      if (after) after(r.data);
      applyResult(r, successText);
    };
    const fmt = ms => { try { return new Date(ms).toLocaleString(lang, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (_) { return String(ms || ''); } };
    const info = meta.info; const counts = info?.counts || { active: 0, auto: 0 }; const data = list.data; const items = data?.active || []; const pendingReviews = Array.isArray(data?.pending) ? data.pending : [];
    const memoryDown = meta.kind === 'error' || (meta.kind === 'ready' && info && info.ready === false);
    let summary = t('loading');
    if (memoryDown) summary = t('unavailable');
    else if (meta.kind === 'ready') summary = !meta.autoEnabled ? t('paused') : t('enabled');
    if (meta.kind === 'ready' && info?.degraded) summary += ' · ' + t('degraded');
    const wsTitle = meta.workspaces.find(w => w.id === ws)?.title || ws || '—';
    const sourceLine = r => {
      if (r.source?.kind === 'auto') {
        const time = r.source.eventTime ? fmt(r.source.eventTime) : '';
        return (time ? t('sourceAuto') : t('sourceAutoNoTime')).replace('{s}', r.source.sessionShort || '—').replace('{seq}', String(r.source.eventSeq ?? '—')).replace('{time}', time);
      }
      if (r.source?.kind === 'legacy-import') return t('sourceLegacy').replace('{time}', fmt(r.updatedAt));
      return t('sourceManual').replace('{time}', fmt(r.updatedAt));
    };
    const originKey = r => r.origin === 'auto-user' || r.origin === 'auto-outcome' ? 'auto' : r.origin === 'imported-v1' ? 'legacy' : 'manual';
    const bodyNode = [];
    bodyNode.push(h('p', { className: 'lv-mem2-transparency', key: 'transparency' }, t('transparency')));
    if (meta.kind === 'error') bodyNode.push(h('p', { className: 'lv-mem2-alert', role: 'alert', key: 'ctnlerr' }, t('errUnavailable') + ' [' + String(meta.error || 'ERROR') + ']'));
    if (meta.kind === 'ready' && info && info.ready === false) bodyNode.push(h('p', { className: 'lv-mem2-alert', role: 'alert', key: 'down' }, errorText(info.errorCode || 'MEMORY_UNAVAILABLE')));
    if (meta.kind === 'ready' && info?.degraded) bodyNode.push(h('p', { className: 'lv-mem2-alert', role: 'alert', key: 'degraded' }, t('degraded') + ' · ' + String(info.corruptCount || 0)));
    if (notice) bodyNode.push(h('p', { className: notice.ok ? 'lv-mem2-ok' : 'lv-mem2-alert', role: notice.ok ? 'status' : 'alert', key: 'notice' }, notice.text));
    if (meta.kind === 'ready') {
      if (meta.workspaces.length === 0) bodyNode.push(h('p', { className: 'lv-mem2-empty', key: 'nows' }, t('noWorkspace')));
      else {
        bodyNode.push(h('div', { className: 'lv-mem2-toolbar', key: 'toolbar' },
          h('label', { className: 'lv-mem2-field', htmlFor: uid + '-workspace' }, h('span', null, t('workspace')),
            h('select', { id: uid + '-workspace', value: ws, disabled: busy, onChange: ev => setWs(ev.target.value) }, meta.workspaces.map(w => h('option', { key: w.id, value: w.id }, w.title ? w.title + ' · ' + w.id.slice(0, 8) : w.id.slice(0, 8))))),
          h('button', { type: 'button', className: 'lv-mem2-btn', disabled: busy || list.kind === 'loading', onClick: () => setRefreshKey(k => k + 1) }, t('refresh')),
          h('button', { type: 'button', className: 'lv-mem2-btn', 'aria-expanded': showAdd, 'aria-controls': uid + '-add', disabled: busy, onClick: () => { setShowAdd(v => !v); setNotice(null); } }, showAdd ? t('addHide') : t('addToggle'))));
        if (showAdd) bodyNode.push(h('form', { className: 'lv-mem2-add', id: uid + '-add', key: 'add', onSubmit: ev => { ev.preventDefault(); if (busy) return; const tags = add.tags.split(',').map(x => x.trim()).filter(Boolean).slice(0, 20); void mutate({ action: 'create', kind: add.kind, title: add.title, body: add.body, tags, scopeKind: add.global ? 'global' : 'workspace' }, t('added'), () => { setAdd({ kind: 'fact', title: '', body: '', tags: '', global: false }); setShowAdd(false); }); } },
          h('strong', null, t('addTitle')),
          h('div', { className: 'lv-mem2-row' },
            h('label', { className: 'lv-mem2-field', htmlFor: uid + '-add-kind' }, h('span', null, t('kind')), h('select', { id: uid + '-add-kind', value: add.kind, disabled: busy, onChange: ev => setAdd(a => ({ ...a, kind: ev.target.value })) }, ['fact', 'preference', 'decision', 'handoff'].map(k => h('option', { key: k, value: k }, t('kinds')[k] || k)))),
            h('label', { className: 'lv-mem2-field lv-mem2-grow', htmlFor: uid + '-add-title' }, h('span', null, t('titleLabel')), h('input', { id: uid + '-add-title', type: 'text', maxLength: 200, value: add.title, disabled: busy, onChange: ev => setAdd(a => ({ ...a, title: ev.target.value })) }))),
          h('label', { className: 'lv-mem2-field', htmlFor: uid + '-add-body' }, h('span', null, t('bodyLabel')), h('textarea', { id: uid + '-add-body', rows: 2, maxLength: 8000, value: add.body, disabled: busy, onChange: ev => setAdd(a => ({ ...a, body: ev.target.value })) })),
          h('div', { className: 'lv-mem2-row' },
            h('label', { className: 'lv-mem2-field lv-mem2-grow', htmlFor: uid + '-add-tags' }, h('span', null, t('tagsLabel')), h('input', { id: uid + '-add-tags', type: 'text', maxLength: 500, value: add.tags, disabled: busy, onChange: ev => setAdd(a => ({ ...a, tags: ev.target.value })) })),
            h('label', { className: 'lv-mem2-check', htmlFor: uid + '-add-global' }, h('input', { id: uid + '-add-global', type: 'checkbox', checked: add.global, disabled: busy, onChange: ev => setAdd(a => ({ ...a, global: ev.target.checked })) }), h('span', null, t('addGlobal')))),
          h('div', { className: 'lv-mem2-actions' }, h('button', { type: 'submit', className: 'lv-mem2-btn is-primary', disabled: busy || !add.body.trim() }, busy ? t('adding') : t('addSubmit')))
        ));
        if (list.kind === 'error') bodyNode.push(h('p', { className: 'lv-mem2-alert', role: 'alert', key: 'listerr' }, errorText(list.error || 'ERROR')));
        if (list.kind === 'loading' && !data) bodyNode.push(h('p', { className: 'lv-mem2-status', role: 'status', key: 'loading' }, t('loading')));
        if (data) bodyNode.push(h('p', { className: 'lv-mem2-count', key: 'count' }, t('count').replace('{n}', String(items.length))));
        if (list.kind === 'ready' && data && items.length === 0) bodyNode.push(h('p', { className: 'lv-mem2-empty', key: 'empty' }, t('empty')));
        if (list.kind === 'ready' && data && pendingReviews.length > 0) bodyNode.push(h('section', { className: 'lv-mem2-review', key: 'review', role: 'group', 'aria-label': t('reviewTitle'), 'data-memory-pending': String(pendingReviews.length) },
          h('h4', { className: 'lv-mem2-review-title' }, t('reviewTitle') + ' · ' + pendingReviews.length),
          h('p', { className: 'lv-mem2-alert', role: 'note' }, t('reviewHint')),
          pendingReviews.map(r => {
            const oldId = r.reviewCandidateIds?.[0] || r.supersedes; const old = items.find(x => x.id === oldId);
            const confirming = reviewConfirm && reviewConfirm.id === r.id && reviewConfirm.rev === r.revision ? reviewConfirm.decision : null;
            const cap = confirming ? confirming[0].toUpperCase() + confirming.slice(1) : '';
            const doneText = confirming === 'adopt' ? t('reviewAdopted') : confirming === 'keep' ? t('reviewKept') : t('reviewDeleted');
            const decide = (decision) => { setReviewConfirm(null); void mutate({ action: 'resolveReview', id: r.id, expectedRevision: r.revision, decision }, doneText, () => setReviewConfirm(null)); };
            return h('article', { className: 'lv-mem2-item is-review', key: r.id, 'data-memory-id': r.id, 'data-memory-state': 'needs-review', 'data-origin': r.origin, 'data-scope': r.scope?.kind },
              h('div', { className: 'lv-mem2-item-head' }, h('span', { className: 'lv-mem2-tag is-kind' }, t('kinds')[r.kind] || r.kind), h('span', { className: 'lv-mem2-tag' }, r.scope?.kind === 'global' ? t('scopes').global : t('scopes').project), h('span', { className: 'lv-mem2-tag is-origin' }, 'needs-review')),
              h('div', { className: 'lv-mem2-review-old' }, h('strong', null, t('reviewOld')), old ? h('p', null, old.body) : h('p', { className: 'lv-mem2-alert' }, t('reviewMissingOld')), old ? h('div', { className: 'lv-mem2-source' }, sourceLine(old)) : null),
              h('div', { className: 'lv-mem2-review-new' }, h('strong', null, t('reviewNew')), h('p', null, r.body), h('div', { className: 'lv-mem2-source' }, sourceLine(r))),
              h('div', { className: 'lv-mem2-actions' },
                h('button', { type: 'button', className: 'lv-mem2-btn is-primary', disabled: busy || !old || r.withheld, 'aria-expanded': confirming === 'adopt', onClick: event => { setNotice(null); if (confirming === 'adopt') setReviewConfirm(null); else { reviewTrigger.current = event?.currentTarget || null; setReviewConfirm({ id: r.id, rev: r.revision, decision: 'adopt' }); } } }, t('reviewAdopt')),
                h('button', { type: 'button', className: 'lv-mem2-btn', disabled: busy || !old, 'aria-expanded': confirming === 'keep', onClick: event => { setNotice(null); if (confirming === 'keep') setReviewConfirm(null); else { reviewTrigger.current = event?.currentTarget || null; setReviewConfirm({ id: r.id, rev: r.revision, decision: 'keep' }); } } }, t('reviewKeep')),
                h('button', { type: 'button', className: 'lv-mem2-btn is-danger', disabled: busy, 'aria-expanded': confirming === 'delete', onClick: event => { setNotice(null); if (confirming === 'delete') setReviewConfirm(null); else { reviewTrigger.current = event?.currentTarget || null; setReviewConfirm({ id: r.id, rev: r.revision, decision: 'delete' }); } } }, t('reviewDelete'))),
              confirming ? h('div', { className: 'lv-mem2-confirm', role: 'alertdialog', 'aria-label': t('reviewConfirm' + cap), ref: reviewBoxRef, tabIndex: -1, 'data-mem-alert': 'review' }, h('p', null, t('reviewConfirm' + cap)), h('div', { className: 'lv-mem2-actions' }, h('button', { type: 'button', className: confirming === 'delete' ? 'lv-mem2-btn is-danger-solid' : 'lv-mem2-btn is-primary', disabled: busy, onClick: () => decide(confirming) }, t('review' + cap)), h('button', { type: 'button', className: 'lv-mem2-btn', disabled: busy, 'data-mem-cancel': 'true', onClick: () => setReviewConfirm(null) }, t('reviewCancel')))) : null);
          })));
        if (items.length > 0) bodyNode.push(h('ul', { className: 'lv-mem2-list', key: 'list' }, items.map(r => {
          const scopeLabel = r.scope?.kind === 'global' ? t('scopes').global : t('scopes').project; const okind = originKey(r);
          const title = r.title && r.title.trim() && r.title.trim() !== r.body.trim() ? h('strong', { className: 'lv-mem2-item-title' }, r.title) : null;
          return h('li', { className: 'lv-mem2-item', key: r.id, 'data-memory-id': r.id, 'data-origin': r.origin, 'data-scope': r.scope?.kind },
            h('div', { className: 'lv-mem2-item-head' }, h('span', { className: 'lv-mem2-tag is-kind' }, t('kinds')[r.kind] || r.kind), h('span', { className: 'lv-mem2-tag' }, scopeLabel), h('span', { className: 'lv-mem2-tag is-origin' }, t('origins')[okind] || okind), h('span', { className: 'lv-mem2-rev' }, t('revision').replace('{rev}', String(r.revision)))),
            h('div', { className: 'lv-mem2-item-body' }, title, r.withheld ? h('p', { className: 'lv-mem2-alert', role: 'note' }, t('withheld')) : h('p', null, r.body)),
            h('div', { className: 'lv-mem2-source' }, sourceLine(r)),
            h('div', { className: 'lv-mem2-actions' },
              h('button', { type: 'button', className: 'lv-mem2-btn', disabled: busy || r.withheld, 'aria-expanded': correctId === r.id, onClick: () => { setConfirmDelete(null); setNotice(null); if (correctId === r.id) setCorrectId(null); else { setCorrectId(r.id); setCorrectText(''); } } }, t('correct')),
              h('button', { type: 'button', className: 'lv-mem2-btn is-danger', disabled: busy, 'aria-expanded': confirmDelete === r.id, onClick: event => { setCorrectId(null); setNotice(null); if (confirmDelete === r.id) setConfirmDelete(null); else { deleteTrigger.current = event?.currentTarget || null; setConfirmDelete(r.id); } } }, t('delete'))),
            correctId === r.id && h('form', { className: 'lv-mem2-correct', onSubmit: ev => { ev.preventDefault(); if (busy) return; void mutate({ action: 'correct', id: r.id, expectedRevision: r.revision, body: correctText }, t('savedCorrect'), () => { setCorrectId(null); setCorrectText(''); }); } },
              h('label', { className: 'lv-mem2-field', htmlFor: uid + '-correct-' + r.id }, h('span', null, t('correct')), h('textarea', { id: uid + '-correct-' + r.id, rows: 2, maxLength: 8000, value: correctText, disabled: busy, placeholder: t('correctPlaceholder'), onChange: ev => setCorrectText(ev.target.value), onKeyDown: ev => { if (ev.key === 'Escape') { ev.preventDefault(); setCorrectId(null); } } })),
              h('p', { className: 'lv-mem2-hint' }, t('correctHint')),
              h('div', { className: 'lv-mem2-actions' }, h('button', { type: 'submit', className: 'lv-mem2-btn is-primary', disabled: busy || !correctText.trim() }, busy ? t('correcting') : t('saveCorrect')), h('button', { type: 'button', className: 'lv-mem2-btn', disabled: busy, onClick: () => { setCorrectId(null); setCorrectText(''); } }, t('cancel')))),
            confirmDelete === r.id && h('div', { className: 'lv-mem2-confirm', role: 'alertdialog', 'aria-label': t('confirmDelete'), ref: deleteBoxRef, tabIndex: -1, 'data-mem-alert': 'delete' },
              h('p', null, t('confirmDelete')),
              h('div', { className: 'lv-mem2-actions' }, h('button', { type: 'button', className: 'lv-mem2-btn is-danger-solid', disabled: busy, onClick: () => { void mutate({ action: 'delete', id: r.id, expectedRevision: r.revision }, t('deleted'), () => { setConfirmDelete(null); }); } }, busy ? t('deleting') : t('confirmDeleteBtn')), h('button', { type: 'button', className: 'lv-mem2-btn', disabled: busy, 'data-mem-cancel': 'true', onClick: () => setConfirmDelete(null) }, t('cancel')))));
        })));
        const hasProjectActive = items.some(r => r.scope?.kind === 'workspace');
        if (data && hasProjectActive) bodyNode.push(h('div', { className: 'lv-mem2-clear', key: 'clear' },
          !confirmClear ? h('button', { type: 'button', className: 'lv-mem2-btn is-danger', disabled: busy, onClick: event => { clearTrigger.current = event?.currentTarget || null; setConfirmClear(true); setNotice(null); } }, t('clear')) :
            h('div', { className: 'lv-mem2-confirm', role: 'alertdialog', 'aria-label': t('confirmClear'), ref: clearBoxRef, tabIndex: -1, 'data-mem-alert': 'clear' }, h('p', null, t('confirmClear')), h('div', { className: 'lv-mem2-actions' }, h('button', { type: 'button', className: 'lv-mem2-btn is-danger-solid', disabled: busy, onClick: () => { void mutate({ action: 'clear', scopeKind: 'workspace' }, t('cleared'), () => setConfirmClear(false)); } }, busy ? t('clearing') : t('confirmClearBtn')), h('button', { type: 'button', className: 'lv-mem2-btn', disabled: busy, 'data-mem-cancel': 'true', onClick: () => setConfirmClear(false) }, t('cancel'))))));
      }
    }
    bodyNode.push(h('p', { className: 'lv-mem2-foot', key: 'foot' }, t('foot')));
    return h('section', { className: 'omni-memory-glass lv-mem2', 'data-omni-memory': 'panel', 'data-memory-state': meta.kind, 'aria-labelledby': uid + '-title', ref: panelRef, tabIndex: -1 },
      h('header', { className: 'lv-mem2-head' },
        h('div', { className: 'lv-mem2-heading' }, h('span', { className: 'lv-mem2-kicker' }, t('kicker')), h('h3', { id: uid + '-title' }, t('title')), h('p', { className: 'lv-mem2-summary', role: 'status', 'aria-live': 'polite' }, summary)),
        h('div', { className: 'lv-mem2-head-actions' },
          h('label', { className: 'lv-mem2-toggle' + (meta.autoEnabled ? ' is-on' : '') + (memoryDown || busy ? ' is-disabled' : ''), htmlFor: uid + '-auto' },
            h('span', { className: 'lv-mem2-toggle-copy' }, h('strong', null, t('autoLabel')), h('small', { id: uid + '-auto-help' }, memoryDown ? t('autoUnavailable') : t('autoHint'))),
            h('input', { type: 'checkbox', role: 'switch', id: uid + '-auto', 'aria-describedby': uid + '-auto-help', checked: Boolean(meta.autoEnabled), disabled: memoryDown || busy, onChange: ev => { void toggleAuto(ev.target.checked); } }),
            h('span', { className: 'lv-mem2-switch', 'aria-hidden': 'true' }, h('i', null))),
          h('button', { type: 'button', className: 'lv-mem2-btn lv-mem2-expand', 'aria-expanded': open, 'aria-controls': uid + '-body', onClick: () => { setOpen(v => !v); setNotice(null); } }, open ? t('collapse') : t('expand')))),
      open && h('div', { className: 'lv-mem2-body', id: uid + '-body' }, ...bodyNode));
  };
}
