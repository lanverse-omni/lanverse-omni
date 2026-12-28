// Lanverse Omni · official logged-account read-only balance, headless broadcaster (0.15.0).
// Uses only the official logged-in account Remote (ctx.remote.account.getBalance) through official accountUi metadata.
// No credentials, cookies, web scraping, provider queries for third parties, storage of balance values, or plan changes.
const OFFICIAL_BALANCE_SOURCE='DeepSeek 官方账户 · 只读';
const OFFICIAL_BALANCE_MAX=64;
const OFFICIAL_BALANCE_PREF_KEY='lanverse-omni.balance-report.v1';
const OFFICIAL_BALANCE_REFRESH_MS=60000;
function officialBalanceParse(value,now){
  if(value===null)return {status:'signed-out'};
  if(!value||typeof value!=='object'||Array.isArray(value))return {status:'error',reason:'malformed'};
  if(value.status==='failed')return {status:'error',reason:'official-failed'};
  if(value.status!=='ready')return {status:'error',reason:'malformed'};
  const decimal=/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;const currency=/^[A-Z]{3}$/;
  const read=(list,required)=>{if(list===undefined&&!required)return [];if(!Array.isArray(list))return null;const out=[];for(const w of list){if(!w||typeof w!=='object'||typeof w.currency!=='string'||!currency.test(w.currency)||typeof w.balance!=='string'||w.balance.length>OFFICIAL_BALANCE_MAX||!decimal.test(w.balance))return null;out.push({currency:w.currency,balance:w.balance});}return out;};
  const valueWallets=read(value.value,true),bonusWallets=read(value.bonusWallets,false);if(valueWallets===null||bonusWallets===null)return {status:'error',reason:'malformed'};
  return {status:'valid',value:valueWallets,bonusWallets,fetchedAt:now,source:OFFICIAL_BALANCE_SOURCE};
}
// DEV-091: official AccountSection formatBalance display (CNY ¥, every other currency $), fixed-point truncation/grouping without storing raw values.
function officialBalanceDisplay(currency,balance){
  return omniOfficialFormatBalance(String(balance??''),String(currency||'').trim().toUpperCase()==='CNY'?'¥':'$');
}
function officialBalanceIdentity(ctx){
  let ui;try{ui=typeof ctx?.get==='function'?ctx.get('accountUi'):ctx?.accountUi;}catch{return {kind:'unknown',key:null,ui:null};}
  if(!ui||typeof ui.getSnapshot!=='function'||typeof ui.clientMetadata!=='function')return {kind:'unknown',key:null,ui:null};
  let snap;try{snap=ui.getSnapshot();}catch{return {kind:'unknown',key:null,ui:null};}
  if(snap?.view?.status==='signed-out')return {kind:'signed-out',key:null,ui};
  if(snap?.view?.status!=='credential-stored')return {kind:'unknown',key:null,ui};
  const profile=snap?.details?.profile;if(profile?.status!=='ready'||profile.value?.id==null)return {kind:'unknown',key:null,ui};
  return {kind:'ready',key:'official-account:'+String(profile.value.id),ui};
}
function createOfficialBalance(options={}){
  const now=options.now||(()=>Date.now()),timeoutMs=options.timeoutMs??15000,setTimer=options.setTimeout||((fn,ms)=>globalThis.setTimeout(fn,ms)),clearTimer=options.clearTimeout||(id=>globalThis.clearTimeout(id));
  const listeners=new Set();let transport=null,identityProvider=()=>null,ctxRef=null,disposed=true,offAccount=null,inFlight=null,timer=null,generation=0,currentIdentity=Symbol('unset'),last=null;
  let snapshot={status:'disabled',identity:null,last:null};
  const emit=next=>{snapshot=next;for(const fn of [...listeners]){try{fn();}catch{}}};
  const info=()=>{try{return identityProvider()||{kind:'unknown',key:null};}catch{return {kind:'unknown',key:null};}};
  const cancelTimer=()=>{if(timer!==null){try{clearTimer(timer);}catch{}timer=null;}};
  const subscribe=fn=>{listeners.add(fn);return()=>listeners.delete(fn);};
  const getSnapshot=()=>snapshot;
  const syncIdentity=()=>{
    if(disposed)return snapshot;const who=info();if(who.key===currentIdentity)return snapshot;
    generation++;cancelTimer();inFlight=null;currentIdentity=who.key;last=null;
    emit({status:identityProvider?'idle':'disabled',identity:who.kind,reason:who.kind==='unknown'?'identity-unknown':who.kind==='signed-out'?'signed-out':null,last:null});return snapshot;
  };
  const query=locale=>{
    if(disposed)return Promise.resolve(getSnapshot());
    const who=info();if(who.key!==currentIdentity)syncIdentity();
    if(snapshot.status==='querying'&&inFlight)return inFlight;
    if(!transport||!who.ui||who.kind!=='ready'){emit({...snapshot,status:'idle',identity:who.kind,reason:who.kind==='signed-out'?'signed-out':'identity-unknown',last});return Promise.resolve(getSnapshot());}
    let metadata;try{metadata=who.ui.clientMetadata(locale);}catch{emit({...snapshot,status:'error',reason:'metadata-unavailable',last});return Promise.resolve(getSnapshot());}
    const my=++generation;emit({...snapshot,status:'querying',reason:null,last});
    let timeoutId=null;
    const work=Promise.resolve().then(()=>transport(metadata)).then(result=>{
      if(disposed||my!==generation)return;
      if(timer!==null){try{clearTimer(timer);}catch{}timer=null;}
      if(!result||typeof result!=='object'||typeof result.ok!=='boolean'){emit({...snapshot,status:'error',reason:'malformed-remote',last});return;}
      if(!result.ok){emit({...snapshot,status:'error',reason:'remote-'+(typeof result.error?.code==='string'?result.error.code:'unavailable'),last});return;}
      const parsed=officialBalanceParse(result.value,now());
      if(parsed.status==='valid'){last=parsed;emit({status:'valid',identity:who.kind,reason:null,last});return;}
      if(parsed.status==='signed-out'){last=null;emit({...snapshot,status:'signed-out',reason:'signed-out',last:null});return;}
      emit({...snapshot,status:'error',reason:parsed.reason,last});
    },()=>{if(disposed||my!==generation)return;if(timer!==null){try{clearTimer(timer);}catch{}timer=null;}emit({...snapshot,status:'error',reason:'rejected',last});});
    let signalTimeout;const timeoutGate=new Promise(resolve=>{signalTimeout=resolve;});
    const guarded=Promise.race([work,timeoutGate]).finally(()=>{if(my===generation)inFlight=null;});
    inFlight=guarded;
    if(timeoutMs>0&&Number.isFinite(timeoutMs)){timeoutId=setTimer(()=>{if(disposed||my!==generation)return;generation++;timer=null;inFlight=null;emit({...snapshot,status:'error',reason:'timeout',last});signalTimeout();},timeoutMs);timer=timeoutId;}
    return guarded;
  };
  const connect=ctx=>{
    disposed=false;ctxRef=ctx;const who=identityProvider=()=>officialBalanceIdentity(ctxRef);const read=ctx?.remote?.account?.getBalance;transport=typeof read==='function'?metadata=>read.call(ctx.remote.account,metadata):null;currentIdentity=Symbol('unset');syncIdentity();
    if(typeof ctx?.on==='function'){try{const off=ctx.on('account-ui/change',()=>syncIdentity());if(typeof off==='function')offAccount=off;}catch{}}
    return ()=>{if(typeof offAccount==='function'){try{offAccount();}catch{}offAccount=null;}};
  };
  const dispose=()=>{disposed=true;generation++;cancelTimer();inFlight=null;if(typeof offAccount==='function'){try{offAccount();}catch{}offAccount=null;}transport=null;last=null;listeners.clear();snapshot={status:'disabled',identity:null,reason:null,last:null};};
  // Explicit revocation: drop in-memory balance and invalidate an in-flight response without clearing official login.
  const forget=()=>{if(disposed){last=null;return snapshot;}generation++;cancelTimer();inFlight=null;last=null;currentIdentity=Symbol('unset');return syncIdentity();};
  return {subscribe,getSnapshot,syncIdentity,query,connect,dispose,forget};
}
// Browser-local, revocable broadcast policy. Default ON is meaningful only while the official account is logged in and ready.
function createBalanceReportPreferenceStore(storage=()=>{try{return typeof window!=='undefined'?window.localStorage:globalThis.window?.localStorage;}catch(_){return null;}}){
  let enabled=true,temporary=false,error=null;const listeners=new Set();
  try{const host=storage();if(!host||typeof host.getItem!=='function')throw Error('storage-unavailable');const raw=host.getItem(OFFICIAL_BALANCE_PREF_KEY);if(raw!==null&&raw!==undefined){const v=JSON.parse(raw);if(v&&typeof v==='object'&&!Array.isArray(v)&&typeof v.enabled==='boolean')enabled=v.enabled;else{error='corrupt';}}}catch(e){if(!(e&&e.message==='corrupt')){temporary=true;error='read';}}
  let snapshot=Object.freeze({enabled,temporary,error});
  const notify=()=>{for(const fn of [...listeners]){try{fn();}catch{}}};
  return {getSnapshot:()=>snapshot,subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);},
    set(next){const value=Boolean(next);let snapshotError=null;try{const host=storage();if(!host||typeof host.setItem!=='function')throw Error('storage-unavailable');host.setItem(OFFICIAL_BALANCE_PREF_KEY,JSON.stringify({version:1,enabled:value}));temporary=false;error=null;}catch(_){temporary=true;error='write';snapshotError='write';}enabled=value;snapshot=Object.freeze({enabled,temporary,error});notify();return {ok:true,persisted:!temporary,value:snapshot};}};
}
const balanceReportPreferences=createBalanceReportPreferenceStore();
// Derived, headless summary of the official read-only controller. Amounts are display strings from official decimal values; raw control data is never written to storage.
function officialBalanceBroadcast(snapshot,enabled=true){
  if(!enabled||!snapshot||!snapshot.last||snapshot.last.status!=='valid')return null;const last=snapshot.last;
  const convert=list=>(Array.isArray(list)?list:[{currency:'',balance:''}].slice(0,0)).map(w=>({currency:w.currency,display:officialBalanceDisplay(w.currency,w.balance)}));
  return Object.freeze({status:snapshot.status==='error'?'stale':'valid',wallets:Object.freeze(convert(last.value)),bonusWallets:Object.freeze(convert(last.bonusWallets)),fetchedAt:last.fetchedAt});
}
// Periodic read-only refresh while the page is visible, official account identity is ready and policy is enabled.
// Default cadence about 1 minute (DEV-083); one in-flight request max; stops immediately on revoke/hidden/sign-out/dispose; failures keep prior value marked stale and retry only after next cadence.
function createOfficialBalanceReporter(options={}){
  const balance=options.balance,policy=options.policy||balanceReportPreferences,intervalMs=Number.isFinite(options.intervalMs)&&options.intervalMs>0?options.intervalMs:OFFICIAL_BALANCE_REFRESH_MS;
  const now=options.now||(()=>Date.now()),setTimer=options.setTimeout||((fn,ms)=>globalThis.setTimeout(fn,ms)),clearTimer=options.clearTimeout||(id=>globalThis.clearTimeout(id));
  const doc=options.document!==undefined?options.document:(typeof document!=='undefined'?document:null);const onPublish=typeof options.onPublish==='function'?options.onPublish:()=>{};
  let disposed=false,timer=null,inFlight=false,lastAttemptAt=null,locale=options.locale||'zh-CN',wasEnabled=Boolean(policy.getSnapshot().enabled);
  let lastPublishKey=undefined;
  const visible=()=>!doc||doc.visibilityState!=='hidden';
  const clear=()=>{if(timer!==null){try{clearTimer(timer);}catch{}timer=null;}};
  const publish=()=>{if(disposed){return;}const next=officialBalanceBroadcast(balance.getSnapshot(),policy.getSnapshot().enabled),key=next?JSON.stringify(next):null;if(key===lastPublishKey)return;lastPublishKey=key;try{onPublish(next);}catch(_){}};
  const can=()=>!disposed&&visible()&&policy.getSnapshot().enabled&&balance.getSnapshot().identity==='ready';
  const schedule=()=>{
    if(disposed)return;clear();if(!can()||inFlight)return;
    if(lastAttemptAt===null){void run();return;}
    const delay=Math.max(0,intervalMs-(now()-lastAttemptAt));
    if(delay===0){void run();return;}
    timer=setTimer(()=>{timer=null;void run();},delay);
  };
  const run=async()=>{
    if(disposed||inFlight||!can())return;inFlight=true;lastAttemptAt=now();
    try{await balance.query(locale);}catch(_){}
    if(disposed||!policy.getSnapshot().enabled){inFlight=false;return;}inFlight=false;schedule();
  };
  const onBalance=()=>{if(disposed)return;publish();if(visible())schedule();};
  const onPolicy=()=>{if(disposed)return;const enabled=Boolean(policy.getSnapshot().enabled);if(!enabled){clear();if(wasEnabled){lastAttemptAt=null;try{balance.forget();}catch(_){}}inFlight=false;}else if(!wasEnabled){lastAttemptAt=null;}wasEnabled=enabled;publish();if(enabled)schedule();};
  const offBalance=balance.subscribe(onBalance),offPolicy=policy.subscribe(onPolicy);
  const onVisibility=()=>{if(disposed)return;publish();if(visible())schedule();else clear();};
  if(doc&&typeof doc.addEventListener==='function')doc.addEventListener('visibilitychange',onVisibility);
  publish();schedule();
  return {refresh(){if(disposed||inFlight||!can())return Promise.resolve();clear();if(lastAttemptAt!==null){lastAttemptAt=null;}return run();},setLocale(next){locale=typeof next==='string'&&next?next:'zh-CN';},getSnapshot:()=>({disposed,timer:timer!==null,inFlight,lastAttemptAt,locale,enabled:policy.getSnapshot().enabled,identity:balance.getSnapshot().identity}),
    dispose(){if(disposed)return;disposed=true;clear();inFlight=false;if(typeof offBalance==='function')offBalance();if(typeof offPolicy==='function')offPolicy();if(doc&&typeof doc.removeEventListener==='function')doc.removeEventListener('visibilitychange',onVisibility);try{onPublish(null);}catch(_){}}};
}
