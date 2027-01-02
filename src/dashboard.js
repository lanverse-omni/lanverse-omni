const MANAGED_PREFERENCE_KEYS = ['showTitles','refreshSeconds'];
const prefSame = (key, a, b) => a === b;
function matchingPreferences(a, b) {
  return MANAGED_PREFERENCE_KEYS.every(key => prefSame(key, a?.[key], b?.[key]));
}

function preferenceEdits(saved, draft) {
  if (!saved || !draft || matchingPreferences(saved, draft)) return null;
  return Object.fromEntries(MANAGED_PREFERENCE_KEYS.filter(key => !prefSame(key, saved[key], draft[key])).map(key => [key, draft[key]]));
}

function panelPayload(value) {
  const out = {};
  for (const key of MANAGED_PREFERENCE_KEYS) out[key] = value[key];
  return out;
}

function backupChanges(current, backup) {
  if (!current || !backup) return [];
  return MANAGED_PREFERENCE_KEYS.filter(key => !prefSame(key, current[key], backup[key]))
    .map(key => `${key}: ${JSON.stringify(current[key])} → ${JSON.stringify(backup[key])}`);
}

function reconcilePreferences(data, candidate) {
  const matches = !candidate || matchingPreferences(data.preferences, candidate);
  return {
    settings:{ kind:'ready', version:data.version, baseline:data.baseline, writable:data.writable, backup:data.backup, preferences:data.preferences },
    draft:matches ? data.preferences : candidate,
    feedback:candidate ? matches ? 'saved' : 'differs' : '',
  };
}

const OMNI_UI_VERSION = '1.1.3';
function createDashboard(React, ReactDOM) {
  const { createElement:h, useState, useEffect, useRef, useId } = React;
  const id='@lanverse/dsh-omni', slot='plugins.bundle.config', ns='lanverse-omni';
  const dictionaries={
    zh:{
      panel:'Lanverse Omni', tagline:'顺手的设置，一眼掌握。', seconds:'秒', diffOn:'开启', diffOff:'关闭', on:'已开启', off:'已关闭',
      names:'会话名称', namesHint:'任务岛里显示名称', refresh:'刷新节奏', refreshHint:'任务岛更新间隔',
      displayKicker:'显示偏好', displayTitle:'让 Omni 随你而变', displayIntro:'只改变你看到的提示与节奏，不改变原始数据或业务规则。', balance:'余额播报', balanceHint:'登录官方账户后，澜澜会定期只读查询官方余额并播报；关闭即停止', balanceUnavailable:'余额播报偏好不可用', nextAction:'下一步建议', nextActionHint:'回复完成后给一条可填入草稿的规则建议 · 不发送 · 无模型调用', nextActionUnavailable:'下一步建议偏好不可用', displayNote:'仅本浏览器即时生效 · 不随 v4 备份恢复', displayNoteTemp:'仅本页有效 · 本地存储不可用或已损坏',
      backup:'备份与恢复', backupMeta:'上次备份', backupVersion:'版本', openBackup:'查看详情', noBackup:'尚无可用备份', viewBackup:'查看备份',
      backupHint:'非破坏查看与管理本地备份', close:'关闭备份详情', backupDiff:'恢复将调整', noBackupDiff:'备份与当前设置一致',
      backupSafety:'只恢复 Omni 管理的显示偏好：会话名称、刷新节奏。',
      confirm:'我已核对以上变化，确认恢复', restore:'恢复此备份', restoring:'正在恢复…', restored:'已恢复并读回设置，显示偏好已生效。', restoreFailed:'恢复未完成，当前设置未被覆盖，请重新核对。',
      save:'保存设置', saving:'保存中…', saved:'已保存，设置已生效。', changed:'有未保存的更改', discard:'放弃更改', dirtyNote:'未保存',
      readOnly:'当前配置档为只读，只能查看设置。', loadFail:'设置暂时无法读取。', retry:'重新读取', conflict:'保存未确认，请重新核对当前值。',
      verify:'核对保存结果', verifying:'核对中…', verifyFailed:'读取失败，草稿已保留。', differs:'已保存的值与草稿不同，请重试或放弃更改。',
      denied:'当前无法访问设置。', loading:'正在读取设置…', statusLabel:'保存状态',
    },
    en:{
      panel:'Lanverse Omni', tagline:'The settings you need, at a glance.', seconds:'s', diffOn:'On', diffOff:'Off', on:'On', off:'Off',
      names:'Conversation names', namesHint:'Show names in Task Island', refresh:'Refresh rhythm', refreshHint:'Task Island update interval',
      displayKicker:'DISPLAY PREFERENCES', displayTitle:'Make Omni yours', displayIntro:'Only changes what you see and how often. Underlying data and rules stay intact.', balance:'Balance reports', balanceHint:'While signed in to the official account, Lanlan periodically reads the official balance (read-only) and reports it. Turn off to stop.', balanceUnavailable:'Balance report preference is unavailable', nextAction:'Next-step suggestions', nextActionHint:'One local rule-based suggestion after a completed reply, fitted to the draft only · never sent · no model call', nextActionUnavailable:'Next-step suggestion preference is unavailable', displayNote:'Local to this browser only · not part of v4 backups', displayNoteTemp:'This page only · local storage unavailable or damaged',
      backup:'Backup & restore', backupMeta:'Last backup', backupVersion:'Version', openBackup:'View details', noBackup:'No backup available yet', viewBackup:'View backup',
      backupHint:'Inspect and manage local backups without overwriting current settings', close:'Close backup details', backupDiff:'Restore will change', noBackupDiff:'Backup matches current settings',
      backupSafety:'Restores only the display preferences Omni manages: conversation names and refresh rhythm.',
      confirm:'I reviewed these changes and want to restore', restore:'Restore this backup', restoring:'Restoring…', restored:'Restored and verified. Display preferences are in effect.', restoreFailed:'Restore did not finish. Current settings were not overwritten.',
      save:'Save changes', saving:'Saving…', saved:'Saved. Your settings are in effect.', changed:'Unsaved changes', discard:'Discard', dirtyNote:'Unsaved',
      readOnly:'This profile is read-only; settings can only be viewed.', loadFail:'Settings could not be loaded.', retry:'Try again', conflict:'Save not confirmed. Review the current values and try again.',
      verify:'Verify saved values', verifying:'Verifying…', verifyFailed:'Could not read back. Your draft is still here.', differs:'Saved values differ from your draft. Try again or discard changes.',
      denied:'Settings are not accessible right now.', loading:'Loading settings…', statusLabel:'Save status',
    },
  };
  const OmniMemoryPanel=typeof createOmniMemoryPanel==='function'?createOmniMemoryPanel(React):null;
  const OmniEventInbox=typeof createOmniEventInbox==='function'?createOmniEventInbox(React):null;
  const OmniWorkbench=typeof createOmniWorkbench==='function'?createOmniWorkbench(React):null;
  const styles=(typeof omniAtelier040Style!=="undefined"?omniAtelier040Style:"")+(typeof OMNI_SHOWCASE_094_CSS!=="undefined"?OMNI_SHOWCASE_094_CSS:"")+(typeof omniAtelier050Style!=="undefined"?omniAtelier050Style:"")+(typeof omniAtelier060Style!=="undefined"?omniAtelier060Style:"")+(typeof omniAtelier069Style!=="undefined"?omniAtelier069Style:"")+(typeof omniAtelier071Style!=="undefined"?omniAtelier071Style:"")+(typeof OMNI_SHOWCASE_036_CSS!=="undefined"?OMNI_SHOWCASE_036_CSS:"")+(typeof OMNI_CONTINUITY_CARD_CSS!=="undefined"?OMNI_CONTINUITY_CARD_CSS:"")+(typeof OMNI_EVENT_INBOX_CSS!=="undefined"?OMNI_EVENT_INBOX_CSS:"")+(typeof OMNI_WORKBENCH_CSS!=="undefined"?OMNI_WORKBENCH_CSS:"");
  const supported=v=>v&&typeof v.showTitles==='boolean'&&[2,5,10].includes(v.refreshSeconds)&&Object.keys(v).length===MANAGED_PREFERENCE_KEYS.length;
  const validPreferences=d=>d?.version===4&&typeof d.writable==='boolean'&&typeof d.baseline==='string'&&supported(d.preferences);
  function Icon({name,size=18,strokeWidth}){const p={width:size,height:size,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true}; if(name==='brand')return h('img',{src:OMNI_BRAND_IMAGE,width:size,height:size,alt:'',draggable:false,'aria-hidden':true,'data-omni-brand':'official-blue-cyan','data-brand-sha256':OMNI_BRAND_META.derivedSha256,style:{width:size,height:size,display:'block',objectFit:'contain',flexShrink:0}}); if(name==='archive')return h('svg',p,h('rect',{x:4,y:4,width:16,height:5,rx:1.5}),h('path',{d:'M6 9v9.5A1.5 1.5 0 0 0 7.5 20h9a1.5 1.5 0 0 0 1.5-1.5V9M10 13h4'})); if(name==='chevron')return h('svg',{...p,strokeWidth:2},h('path',{d:'m6 9 6 6 6-6'})); if(name==='check')return h('svg',{...p,strokeWidth:2.2},h('path',{d:'m5 12.5 4.3 4.3L19 7'})); if(name==='alert')return h('svg',p,h('circle',{cx:12,cy:12,r:8.5}),h('path',{d:'M12 7.5v5.2M12 16.3v.2'})); if(name==='spinner')return h('svg',{...p,strokeWidth:2.2},h('path',{d:'M12 3.5a8.5 8.5 0 1 0 8.5 8.5'})); if(name==='close')return h('svg',{...p,strokeWidth:2},h('path',{d:'m6 6 12 12M18 6 6 18'})); if(name==='names')return h('svg',p,h('path',{d:'M4 7h16M4 12h10M4 17h7'}),h('circle',{cx:18,cy:16,r:2.5})); if(name==='refresh')return h('svg',p,h('path',{d:'M19 8a7.5 7.5 0 1 0 .5 7M19 4v4h-4'})); if(name==='progress')return h('svg',p,h('rect',{x:3,y:5,width:18,height:14,rx:4}),h('path',{d:'M7 12h4M13 12h4'})); return h('svg',p,h('circle',{cx:12,cy:12,r:8.5}),h('path',{d:'M12 10.5V17M12 7.2v.2'}));}
  function scope(){let c;return{start(){c?.abort();c=new AbortController();return c.signal;},stop(){c?.abort();}};}
  async function read(path,signal,options={}){const timeout=AbortSignal.timeout(options.method?8000:4000);try{const url=new URL(path,document.baseURI);if(url.origin!==location.origin)return{kind:'offline'};const response=await fetch(url,{credentials:'same-origin',mode:'same-origin',redirect:'error',cache:'no-store',...options,signal:AbortSignal.any([signal,timeout])});if(!response.ok)return{kind:response.status===401||response.status===403?'denied':response.status===404?'missing':'http',status:response.status};if(!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')??''))return{kind:'invalid'};return{kind:'connected',data:await response.json()};}catch(error){return{kind:timeout.aborted?'timeout':error instanceof SyntaxError?'invalid':'offline'};}}
  function Page({t,lang,generation}){
    const [settings,setSettings]=useState({kind:'loading'}),[draft,setDraft]=useState(null),[feedback,setFeedback]=useState(''),[busy,setBusy]=useState(false),[confirmRestore,setConfirmRestore]=useState(false),[backupOpen,setBackupOpen]=useState(false);
    const edits=useRef(null),requests=useRef(null),triggerRef=useRef(null),dialogRef=useRef(null),uid=useId();
    useEffect(()=>{if(settings.kind==='ready')edits.current=preferenceEdits(settings.preferences,draft);},[settings,draft]);
    const balanceStore=typeof balanceReportPreferences!=='undefined'?balanceReportPreferences:null;
    const [balanceReport,setBalanceReport]=useState(()=>{try{return balanceStore&&typeof balanceStore.getSnapshot==='function'?balanceStore.getSnapshot():{enabled:false,temporary:false};}catch(_){return {enabled:false,temporary:false};}});
    useEffect(()=>{if(!balanceStore||typeof balanceStore.subscribe!=='function')return undefined;const sync=()=>{try{setBalanceReport(balanceStore.getSnapshot());}catch(_){}};sync();return balanceStore.subscribe(sync);},[]);
    const nextActionStore=typeof nextSuggestionPreferences!=='undefined'?nextSuggestionPreferences:null;
    const [nextAction,setNextAction]=useState(()=>{try{return nextActionStore&&typeof nextActionStore.getSnapshot==='function'?nextActionStore.getSnapshot():{enabled:false,temporary:false};}catch(_){return {enabled:false,temporary:false};}});
    useEffect(()=>{if(!nextActionStore||typeof nextActionStore.subscribe!=='function')return undefined;const sync=()=>{try{setNextAction(nextActionStore.getSnapshot());}catch(_){}};sync();return nextActionStore.subscribe(sync);},[]);
    useEffect(()=>{if(!backupOpen)return;const prev=triggerRef.current;const onKey=event=>{if(event.key==='Escape'){event.preventDefault();setBackupOpen(false);}};document.addEventListener?.('keydown',onKey);queueMicrotask(()=>dialogRef.current?.focus?.());return()=>{document.removeEventListener?.('keydown',onKey);queueMicrotask(()=>prev?.focus?.());};},[backupOpen]);
    if(!requests.current)requests.current={settings:scope()};
    const preferencesPath='api/dsh-omni/preferences';
    const refreshSettings=async(candidate=null)=>{const owner=typeof generation?.getSnapshot==='function'?generation.getSnapshot():undefined;const signal=requests.current.settings.start();if(candidate){setBusy(true);setFeedback('verifying');}else{setBusy(false);setSettings({kind:'loading'});setDraft(null);setFeedback('');setConfirmRestore(false);}if(!owner){setBusy(false);setSettings({kind:'loadFail'});return;}const response=await read(preferencesPath,signal);if(signal.aborted||owner!==generation.getSnapshot())return;setBusy(false);const data=response.data;if(response.kind==='denied'){edits.current=null;setDraft(null);setSettings({kind:'loadFail'});setFeedback('denied');return;}if(!validPreferences(data)){if(candidate)setFeedback('verifyFailed');else setSettings({kind:'loadFail'});return;}const pending=edits.current?{...data.preferences,...edits.current}:null,next=reconcilePreferences(data,pending??candidate);if(!candidate&&next.feedback==='saved')next.feedback='';setSettings(next.settings);setDraft(next.draft);setFeedback(next.feedback);};
    useEffect(()=>{const current=requests.current;let alive=true;const load=()=>{if(!alive)return;void refreshSettings().catch(error=>{if(alive){setBusy(false);setSettings({kind:'loadFail'});}})};load();let unsubscribe=()=>{};try{if(generation&&typeof generation.subscribe==='function')unsubscribe=generation.subscribe(()=>{if(alive)load()});}catch(error){}return()=>{alive=false;try{current.settings.stop();unsubscribe?.()}catch{}};},[generation]);
    const dirty=Boolean(draft&&!matchingPreferences(draft,settings.preferences)),disabled=busy||settings.kind!=='ready'||!settings.writable;
    const save=async event=>{event.preventDefault();const owner=generation.getSnapshot();if(!owner||disabled||!dirty)return;const signal=requests.current.settings.start();setBusy(true);setFeedback('');const {data}=await read(preferencesPath,signal,{method:'POST',headers:{'Content-Type':'application/json','X-Omni-Base':settings.baseline},body:JSON.stringify(panelPayload(draft))});if(signal.aborted||owner!==generation.getSnapshot())return;setBusy(false);if(!validPreferences(data)||!matchingPreferences(data.preferences,draft)){setFeedback('writeFailed');return;}const next=reconcilePreferences(data,draft);setSettings(next.settings);setDraft(next.draft);setFeedback(next.feedback);};
    const restoreBackup=async()=>{const owner=generation.getSnapshot();if(!owner||disabled||!settings.backup?.available||!confirmRestore)return;const signal=requests.current.settings.start();setBusy(true);setFeedback('restoring');const {data}=await read('api/dsh-omni/preferences/restore',signal,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({confirm:true,backup_saved_at:settings.backup.savedAt,expected_baseline:settings.baseline})});if(signal.aborted||owner!==generation.getSnapshot())return;setBusy(false);setConfirmRestore(false);if(!validPreferences(data)){setFeedback('restoreFailed');return;}edits.current=null;setBackupOpen(false);const next=reconcilePreferences(data,null);setSettings(next.settings);setDraft(next.draft);setFeedback('restored');};
    const readTime=at=>new Date(at).toLocaleTimeString(lang,{hour:'2-digit',minute:'2-digit'});
    const changeDisplay=change=>{const onOff=v=>v?t('diffOn'):t('diffOff'),from=change.from,to=change.to;if(change.key==='showTitles')return {label:t('names'),from:onOff(from),to:onOff(to)};if(change.key==='refreshSeconds')return {label:t('refresh'),from:from+' '+t('seconds'),to:to+' '+t('seconds')};return {label:change.key,from:JSON.stringify(from),to:JSON.stringify(to)};};
    const backupChangesRows=settings.backup?.available?MANAGED_PREFERENCE_KEYS.filter(key=>settings.backup.preferences?.[key]!==settings.preferences?.[key]).map(key=>({key,from:settings.preferences[key],to:settings.backup.preferences?.[key]})):[];
    const verify=feedback==='writeFailed'||feedback==='verifyFailed'||feedback==='verifying';
    const status=feedback||(settings.kind==='ready'?!settings.writable?'readOnly':dirty&&!busy?'changed':'':settings.kind==='loading'?'loading':'loadFail');
    const tone=feedback==='saved'||feedback==='restored'?'success':['restoring','saving','verifying'].includes(feedback)?'busy':['writeFailed','verifyFailed','restoreFailed','denied','loadFail','differs'].includes(feedback)?'error':'muted';
    const statusText=t(status==='saved'?'saved':feedback==='writeFailed'?'conflict':status);
    const glassGlow=event=>{const el=event.currentTarget;if(!el?.getBoundingClientRect)return;const r=el.getBoundingClientRect();el.style.setProperty('--gx',Math.round((event.clientX-r.left)/r.width*100)+'%');el.style.setProperty('--gy',Math.round((event.clientY-r.top)/r.height*100)+'%');};
    const glassLeave=event=>{const el=event.currentTarget;el?.style?.setProperty?.('--gx','24%');el?.style?.setProperty?.('--gy','0%');};
    const displayToggle=(key,label,desc,checked,onChange,disabled=false)=>{const inputId=uid+'-'+key;return h('label',{className:'lv-settings-toggle'+(checked?' is-on':'')+(disabled?' is-disabled':''),htmlFor:inputId,'data-pref':key},h('span',{className:'lv-settings-copy'},h('strong',null,label),h('small',{id:inputId+'-help'},desc)),h('input',{type:'checkbox',role:'switch',id:inputId,'aria-describedby':inputId+'-help',checked:Boolean(checked),disabled,onChange:event=>onChange(event.target.checked)}),h('span',{className:'lv-settings-switch','aria-hidden':'true'},h('i',null)));};
    const ambientGlow=e=>{try{if(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;const el=e.currentTarget,r=el.getBoundingClientRect();el.style.setProperty('--omni-light-x',Math.round(e.clientX-r.left)+'px');el.style.setProperty('--omni-light-y',Math.round(e.clientY-r.top)+'px')}catch{}};
    const ambientLeave=e=>{try{e.currentTarget.style.removeProperty('--omni-light-x');e.currentTarget.style.removeProperty('--omni-light-y')}catch{}};
    const main = h('section',{className:'lanverse-omni-dash',onPointerMove:ambientGlow,onPointerLeave:ambientLeave,'aria-labelledby':uid+'-heading','data-testid':'lanverse-omni-settings'},
      h('header',{className:'omni-top'},h('div',{className:'omni-id'},h('span',{className:'omni-mark'},h(Icon,{name:'brand',size:27})),h('div',{className:'omni-brand'},h('h2',{id:uid+'-heading'},t('panel'),h('span',{className:'omni-version'},'v'+OMNI_UI_VERSION)),h('p',null,t('tagline')))),h('div',{className:'omni-command'},h('p',{className:'omni-feedback',role:'status','aria-live':'polite','aria-atomic':'true','data-tone':tone,'aria-label':t('statusLabel')},['success','error','busy'].includes(tone)&&h('span',{className:'omni-feedback-icon','aria-hidden':true},h(Icon,{name:tone==='success'?'check':tone==='busy'?'spinner':'alert',size:15})),h('span',null,statusText)),h('div',{className:'omni-actions'},(settings.kind==='loadFail'||verify)&&h('button',{type:'button','data-secondary':true,disabled:busy,onClick:()=>refreshSettings(verify?draft:null)},t(feedback==='verifying'?'verifying':verify?'verify':'retry')),dirty&&!busy&&h('button',{type:'button','data-ghost':true,disabled,onClick:()=>{setFeedback('');setDraft(settings.preferences);}},t('discard')),h('button',{type:'submit','data-primary':true,form:uid+'-form',disabled:disabled||!dirty},t(feedback==='restoring'?'restoring':busy&&feedback!=='verifying'?'saving':'save'))))),
      h('form',{id:uid+'-form',onSubmit:save,noValidate:true},draft?h('div',{className:'omni-tools'},
        h('section',{className:'omni-display-glass lv-settings','aria-labelledby':uid+'-display-title'},
          h('header',{className:'lv-settings-head'},h('span',{className:'lv-settings-kicker'},t('displayKicker')),h('h3',{id:uid+'-display-title'},t('displayTitle')),h('p',null,t('displayIntro'))),
          h('div',{className:'lv-settings-grid'},
            displayToggle('titles',t('names'),t('namesHint'),draft.showTitles,value=>{setFeedback('');setDraft({...draft,showTitles:value});},disabled),
            h('div',{className:'lv-settings-row omni-refresh-row','data-pref':'refresh'},h('span',{className:'lv-settings-copy'},h('strong',{id:uid+'-refresh'},t('refresh')),h('small',{id:uid+'-refresh-help'},t('refreshHint'))),h('div',{className:'lv-settings-segmented',role:'radiogroup','aria-label':t('refresh'),'aria-describedby':uid+'-refresh-help'},[2,5,10].map(value=>h('label',{className:'lv-settings-segment',key:value},h('input',{type:'radio',name:uid+'-refresh-choice',value:String(value),checked:draft.refreshSeconds===value,disabled,'aria-label':value+' '+t('seconds'),onChange:()=>{setFeedback('');setDraft({...draft,refreshSeconds:value});}}),h('span',null,value+' '+t('seconds')))))),
            displayToggle('balance',t('balance'),balanceStore?t('balanceHint'):t('balanceUnavailable'),balanceReport.enabled,value=>{if(!balanceStore||typeof balanceStore.set!=='function')return;try{balanceStore.set(Boolean(value));setBalanceReport(balanceStore.getSnapshot());}catch(_){}},!balanceStore),
            displayToggle('nextAction',t('nextAction'),nextActionStore?t('nextActionHint'):t('nextActionUnavailable'),nextAction.enabled,value=>{if(!nextActionStore||typeof nextActionStore.set!=='function')return;try{nextActionStore.set(Boolean(value));setNextAction(nextActionStore.getSnapshot());}catch(_){}},!nextActionStore)),
          h('p',{className:'lv-settings-note',role:'status'},(balanceReport.temporary||nextAction.temporary)?t('displayNoteTemp'):t('displayNote'))),
        h('button',{type:'button',ref:triggerRef,className:'omni-tile omni-backup-tile omni-span-1','aria-haspopup':'dialog','aria-expanded':backupOpen,onPointerMove:glassGlow,onPointerLeave:glassLeave,onClick:()=>{setFeedback('');setConfirmRestore(false);setBackupOpen(true);}},h('span',{className:'omni-tile-top'},h('span',{className:'omni-tile-icon'},h(Icon,{name:'archive'})),h('span',{className:'omni-pill'},settings.backup?.available?t('openBackup'):t('noBackup'))),h('h3',null,t('backup')),settings.backup?.available?h('p',{className:'omni-backup-meta'},h('b',null,t('backupMeta')),' '+readTime(settings.backup.savedAt),' · ',t('backupVersion')+' '+settings.backup.version):h('p',null,t('noBackup')),h('span',{className:'omni-tile-foot omni-backup-cta'},h('span',{className:'omni-backup-cta-label'},t('viewBackup')),h('span',{className:'omni-chevron'},h(Icon,{name:'chevron'}))))
      ):h('p',{className:'omni-readonly-note',role:'status'},t(settings.kind==='loading'?'loading':settings.kind==='ready'?'readOnly':'loadFail'))),
      OmniMemoryPanel&&h(OmniMemoryPanel,{key:'omni-memory',lang,generation}),
      OmniEventInbox&&h(OmniEventInbox,{key:'omni-event-inbox',lang,generation})
    );
    const modal = backupOpen&&settings.backup?.available ? h('div',{className:'omni-backdrop',onMouseDown:event=>{if(event.target===event.currentTarget)setBackupOpen(false);}},h('section',{className:'omni-modal',role:'dialog','aria-modal':true,'aria-labelledby':uid+'-backup-title',tabIndex:-1,ref:dialogRef},h('div',{className:'omni-modal-head'},h('div',{className:'omni-modal-title'},h('span',{className:'omni-modal-kicker'},t('panel')),h('h3',{id:uid+'-backup-title'},t('backup')),h('p',null,t('backupMeta')+' '+readTime(settings.backup.savedAt)+' · '+t('backupVersion')+' '+settings.backup.version)),h('button',{type:'button',className:'omni-close','aria-label':t('close'),'data-secondary':true,onClick:()=>setBackupOpen(false)},h(Icon,{name:'close',size:16}))),h('div',{className:'omni-modal-body'},h('div',{className:'omni-diff-card'},h('p',{className:'omni-diff-label'},t('backupDiff')),backupChangesRows.length?h('div',{className:'omni-diff',role:'list','aria-label':t('backupDiff')},backupChangesRows.map(change=>{const {label,from,to}=changeDisplay(change);return h('div',{className:'omni-diff-row',role:'listitem',key:change.key},h('b',null,label),h('span',{className:'omni-before'},from),h('span',{className:'omni-arrow','aria-hidden':true},'→'),h('span',{className:'omni-after'},to));})):h('p',{className:'omni-hint'},t('noBackupDiff'))),h('p',{className:'omni-readonly-note'},t('backupSafety')),h('label',{className:'omni-confirm',htmlFor:uid+'-confirm-restore'},h('span',{className:'omni-check'},h('input',{type:'checkbox',id:uid+'-confirm-restore',checked:confirmRestore,disabled,onChange:event=>setConfirmRestore(event.target.checked)}),h('span',{className:'omni-check-box','aria-hidden':true},h(Icon,{name:'check',size:13}))),h('span',null,t('confirm'))),h('div',{className:'omni-modal-actions'},h('button',{type:'button','data-ghost':true,onClick:()=>setBackupOpen(false)},t('discard')),h('button',{type:'button','data-secondary':true,disabled:disabled||!confirmRestore,onClick:()=>{void restoreBackup();}},t(feedback==='restoring'?'restoring':'restore')))))) : null;
    const overlay = modal ? h('div',{className:'lanverse-omni-overlay-root'},modal) : null;
    const portal = overlay && ReactDOM?.createPortal ? ReactDOM.createPortal(overlay, document.body) : overlay;
    return h(React.Fragment, null, main, portal);
  }
  function SidebarIcon({size=16}){const edge=typeof size==='number'&&size>=12&&size<=24?size:16;return h('span',{className:'lanverse-omni-sidebar-icon','aria-hidden':true,'data-omni-sidebar-mark':'mono-badge-full','data-brand-visual-size':edge,style:{width:edge,height:edge,flex:'0 0 '+edge+'px',display:'inline-flex',alignItems:'center',justifyContent:'center',overflow:'visible',lineHeight:0}},h('img',{className:'lanverse-omni-sidebar-glyph',src:OMNI_SIDEBAR_BADGE,width:edge,height:edge,alt:'',draggable:false,'data-brand-sha256':OMNI_SIDEBAR_BADGE_META.badgeSha256,'data-brand-master-sha256':OMNI_SIDEBAR_BADGE_META.masterSha256,style:{width:edge,height:edge,display:'block',flex:'none',objectFit:'contain',filter:'drop-shadow(0 0 0.35px rgba(255,255,255,.30))'}}));}
  function removeStoreListener(store,listener){try{return store&&typeof store.subscribe==='function'?store.subscribe(listener):undefined;}catch(_){return undefined;}}
  const ContinuityCard=typeof createContinuityCard==='function'?createContinuityCard(React,ReactDOM):null;
  const GlassAtelier071=typeof createGlassAtelier036==='function'?createGlassAtelier036(React,ReactDOM):(typeof createGlassAtelier094==='function'?createGlassAtelier094(React,ReactDOM):(typeof createGlassAtelier071==='function'?createGlassAtelier071(React,ReactDOM):null));
  return function mount(ctx){
    ctx.effect(()=>ctx.locale.register(ns,dictionaries),'lanverse-omni: locale');
    ctx.effect(()=>{const sheet=document.createElement('style');sheet.textContent=styles;document.head.append(sheet);return()=>sheet.remove();},'lanverse-omni: settings styles');
    const key='lanverse-omni';
    // DSH 0.4's main/plugins.bundle.config slots do not pass a lang prop. Read the active language from the official client locale service on every render (t updates re-render the slot), with a DOM/undefined fallback for minimal hosts.
    const pageLanguage=()=>{
      try{const active=ctx.locale?.getSnapshot?.()?.active;if(typeof active==='string'&&active)return active;}catch(_){}
      try{const htmlLang=typeof document!=='undefined'&&document.documentElement?document.documentElement.lang:undefined;if(typeof htmlLang==='string'&&htmlLang)return htmlLang;}catch(_){}
      return undefined;
    };
    const renderPage=({t})=>h(GlassAtelier071,{t,lang:pageLanguage(),generation:ctx.connection.generation,MemoryPanel:OmniMemoryPanel,EventInbox:OmniEventInbox,WorkbenchPanel:OmniWorkbench,Icon});
    ctx.slots.inject('main',()=>ctx.slots.register({name:'main',key,locale:ns,registrant:id},renderPage));
    if(ContinuityCard){try{ctx.slots.inject('conversation.hero.options',()=>ctx.slots.register({name:'conversation.hero.options',id:'lanverse-omni.continuity',order:60,label:'上次进度'},props=>h(ContinuityCard,{...props})));}catch(_){}}
    ctx.slots.inject('sidebar.panellist',()=>ctx.slots.register({name:'sidebar.panellist',id:key,order:42,label:'Lanverse Omni',locale:ns,registrant:id},SidebarIcon));
    ctx.slots.inject(slot,()=>ctx.slots.register({name:slot,key:id,locale:ns,registrant:id},props=>props.view==='page'?renderPage(props):null));
  };
}
