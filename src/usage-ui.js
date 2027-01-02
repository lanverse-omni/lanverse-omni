/* Lanverse Omni · headless usage telemetry for Lanlan (0.15.0)
 * Renders NO DOM, injects no styles, owns no preferences, timers, history DB, budgets or account transport.
 * Existing real trajectory requests are normalized by the pure ledger. Tokens are always reported when DSH usage is valid.
 * Cost is derived only from existing ACTIVE local price revisions the user already configured for exact provider/model;
 * there are no built-in guesses, no third-party scraping. Missing prices stay unknown.
 * Official DeepSeek account balance is fetched only by the separate official read-only Remote broadcaster.
 */
const USAGE_PRICE_STORE_KEYS = Object.freeze(["lanverse-omni:usage:3", "lanverse-omni:usage:2"]);
function usageLocalPriceRules(storage=()=>globalThis.window?.localStorage){
  let bag;try{bag=storage();if(!bag||typeof bag.getItem!=="function")return [];}catch(_){return [];}
  for(let i=0;i<USAGE_PRICE_STORE_KEYS.length;i++){
    let raw;try{raw=bag.getItem(USAGE_PRICE_STORE_KEYS[i]);}catch(_){return [];}
    if(raw===null||raw===undefined)continue;
    let p;try{p=JSON.parse(raw);}catch(_){return [];}
    if(!p||typeof p!=="object"||Array.isArray(p)||p.version!==(i===0?3:2)||!Array.isArray(p.prices))return [];
    const rules=[];
    for(const rawRule of p.prices){
      if(!rawRule||typeof rawRule!=="object"||rawRule.active!==true||!usageInt(rawRule.order)||rawRule.order<1||rawRule.id!=="p"+rawRule.order)continue;
      const draft=usagePriceDraft(rawRule);if(!draft)continue;
      rules.push({id:rawRule.id,order:rawRule.order,active:true,...draft});
    }
    return rules;
  }
  return [];
}
function usageCostSummary(rows, rules=[], officialPricing=null){
  const est=usageEstimate(rows||[],rules||[],officialPricing);
  const currencies=[];
  for(const [currency,group] of Object.entries(est.byCurrency||{})){
    const text=usageAmount(group.amount,currency);
    if(text)currencies.push(Object.freeze({currency,amount:String(group.amount),text,requests:group.requests,tokens:String(group.tokens)}));
  }
  const costText=currencies.length?currencies.map(item=>item.text).join(" + "):null;
  const officialPriced=Number(est.officialPriced)||0,localPriced=Number(est.localPriced)||0;
  return Object.freeze({requests:est.requests,settled:est.settled,known:est.known,pending:est.pending,invalid:est.invalid,priced:est.priced,unpriced:est.unpriced,costText,currencies:Object.freeze(currencies),partial:Boolean(est.priced>0&&(est.unpriced>0||est.pending>0||est.invalid>0)),complete:Boolean(est.known>0&&est.priced===est.known&&est.unpriced===0&&est.pending===0&&est.invalid===0),officialPriced,localPriced,officialFreshRequests:Number(est.officialFreshRequests)||0,officialStaleRequests:Number(est.officialStaleRequests)||0,officialTimingUncertainRequests:Number(est.officialTimingUncertainRequests)||0,officialScheduleLabels:Object.freeze([...(est.officialScheduleLabels||[])]),officialUnmatched:Object.freeze([...(est.officialUnmatched||[])]),pricingBasis:officialPriced>0?(localPriced>0?'mixed-local-and-official-deepseek':'official-deepseek-public'):(est.priced>0?'local-price-book':'none'),officialPricing:est.officialPricing||null});
}
function usageEmptyEstimate(){return usageCostSummary([],[]);}
function usageTokenRound(rows, turn, rules=[], officialPricing=null){
  const turnRows=Number.isInteger(turn)?(rows||[]).filter(row=>row&&row.turn===turn):[];
  const b=usageBreakdown(turnRows);
  return Object.freeze({requests:b.requests,known:b.known,pending:b.pending,invalid:b.invalid,tokens:b.tokens===null?null:String(b.tokens),tokensText:b.tokens===null?null:b.tokens.toLocaleString("en-US"),estimate:usageCostSummary(turnRows,rules,officialPricing)});
}
function usageSessionTotal(rows, rules=[], officialPricing=null){
  const b=usageBreakdown(rows||[]);
  return Object.freeze({requests:b.requests,known:b.known,pending:b.pending,invalid:b.invalid,tokens:b.tokens===null?null:String(b.tokens),tokensText:b.tokens===null?null:b.tokens.toLocaleString("en-US"),estimate:usageCostSummary(rows||[],rules,officialPricing)});
}
function usageReportFor(rows, turn, rules=[], officialPricing=null) {
  return Object.freeze({ round: usageTokenRound(rows, turn, rules, officialPricing), session: usageSessionTotal(rows, rules, officialPricing) });
}
function usageEmptyRound(){return Object.freeze({requests:0,known:0,pending:0,invalid:0,tokens:null,tokensText:null,estimate:usageEmptyEstimate()});}
function usageEmptySession(){return Object.freeze({requests:0,known:0,pending:0,invalid:0,tokens:null,tokensText:null,estimate:usageEmptyEstimate()});}
function usageTokenPayload(input){
  const sessionId=typeof input?.sessionId==="string"&&input.sessionId?input.sessionId:null;
  const turn=Number.isInteger(input?.turn)?input.turn:null;
  if(!input?.connected){
    return Object.freeze({status:"unavailable",reason:input?.reason||"disconnected",sessionId,turn,turnClosed:false,round:usageEmptyRound(),session:usageEmptySession()});
  }
  const round=input.round&&typeof input.round==="object"?input.round:usageTokenRound(input.rows||[],turn,input.prices||[],input.officialPricing||null);
  const session=input.session&&typeof input.session==="object"?input.session:usageSessionTotal(input.rows||[],input.prices||[],input.officialPricing||null);
  return Object.freeze({status:"ready",reason:null,sessionId,turn,turnClosed:Boolean(input.turnClosed),round,session});
}

function createUsageUi(React) {
  const { createElement: h, useEffect, useMemo, useRef, useState, useSyncExternalStore } = React;
  const officialBalance=createOfficialBalance();
  let balanceReporter=null, balanceLocale="zh-CN";
  let officialPricingSnapshot=null; const pricingSubscribers=new Set();
  const emitPricing=next=>{officialPricingSnapshot=next;for(const fn of pricingSubscribers)try{fn();}catch(_){}};
  const subscribePricing=fn=>{pricingSubscribers.add(fn);return()=>{pricingSubscribers.delete(fn);};};
  const readPricingSnapshot=()=>officialPricingSnapshot;
  const readPricingServerSnapshot=()=>null;
  function TokenBridge(props) {
    const { useTrajectory, useChat, sessionId, session, generation, lang } = props;
    const whali=typeof omniWhaleBridge!=="undefined"?omniWhaleBridge:null;
    const whaleToken=useRef(null), lastSignature=useRef(""), [priceRevision,setPriceRevision]=useState(0);
    if(!whaleToken.current)whaleToken.current=Symbol("omni-whale-headless-bridge");
    const subscribeGeneration=useMemo(()=>fn=>generation&&typeof generation.subscribe==="function"?generation.subscribe(fn):()=>{},[generation]);
    const readGeneration=useMemo(()=>()=>generation&&typeof generation.getSnapshot==="function"?generation.getSnapshot():null,[generation]);
    const owner=useSyncExternalStore(subscribeGeneration,readGeneration);
    const requests=typeof useTrajectory==="function"?useTrajectory(s=>s?.requests):undefined;
    const turn=typeof useChat==="function"?useChat(s=>s?.timeline?.turnOrder?.at(-1)):undefined;
    const turnClosed=typeof useChat==="function"?useChat(s=>{
      const order=s?.timeline?.turnOrder,id=Array.isArray(order)?order[order.length-1]:undefined;
      if(!Number.isInteger(id))return false;
      try{return s.timeline.turns?.get?.(id)?.status==="closed";}catch(_){return false;}
    }):false;
    const rows=useMemo(()=>usageRequests(requests),[requests]);
    const connected=Boolean(usageInt(owner?.id)&&sessionId&&session?.sessionId===sessionId&&!session.removed&&!session.openError&&session.openState==="open");
    const currentTurn=Number.isInteger(turn)?turn:null;
    const rules=useMemo(()=>usageLocalPriceRules(),[priceRevision]);
    const officialPricing=useSyncExternalStore(subscribePricing,readPricingSnapshot,readPricingServerSnapshot);
    const report=useMemo(()=>usageReportFor(rows,currentTurn,rules,officialPricing),[rows,currentTurn,priceRevision,officialPricing]);
    useEffect(()=>{if(typeof window==="undefined"||typeof window.addEventListener!=="function")return undefined;const onStorage=event=>{if(!event||event.key===null||USAGE_PRICE_STORE_KEYS.includes(event.key))setPriceRevision(value=>value+1);};window.addEventListener("storage",onStorage);return()=>window.removeEventListener("storage",onStorage);},[]);
    useEffect(()=>{if(balanceReporter)balanceReporter.setLocale(String(lang??"zh").toLowerCase().startsWith("zh")?"zh-CN":"en-US");},[lang]);
    useEffect(()=>{
      if(!whali)return undefined;
      if(!connected||!sessionId){whali.clearActiveSession(whaleToken.current);return undefined;}
      whali.setActiveSession(sessionId,whaleToken.current);
      return ()=>{whali.clearActiveSession(whaleToken.current);};
    },[whali,connected,sessionId]);
    useEffect(()=>{
      if(!whali)return;
      const payload=usageTokenPayload({connected,sessionId,turn:currentTurn,turnClosed,round:connected?report.round:undefined,session:connected?report.session:undefined,reason:"disconnected"});
      const signature=JSON.stringify(payload);
      if(lastSignature.current===signature)return;
      lastSignature.current=signature;
      whali.publishUsage(whaleToken.current,payload);
    },[whali,connected,sessionId,currentTurn,turnClosed,report]);
    useEffect(()=>()=>{if(whali){whali.clearUsage(whaleToken.current,"bridge-lifetime-ended");whali.clearActiveSession(whaleToken.current);}}, [whali]);
    return null;
  }
  function mount(ctx) {
    const name="conversation.input.dock";
    ctx.slots.inject(name,()=>ctx.slots.register({name,id:"lanverse-omni-token-bridge",order:27,registrant:"@lanverse/dsh-omni"},
      props=>h(TokenBridge,{...props,generation:ctx.connection?.generation})));
    ctx.effect(()=>{
      let off=null, reporter=null;
      const whali=typeof omniWhaleBridge!=="undefined"?omniWhaleBridge:null;
      const balanceToken=Symbol("omni-whale-official-balance");
      const publish=payload=>{if(!whali)return;if(payload)whali.publishBalance(balanceToken,payload);else whali.clearBalance(balanceToken);};
      try{
        off=typeof officialBalance.connect==="function"?officialBalance.connect(ctx):null;
        reporter=createOfficialBalanceReporter({balance:officialBalance,policy:balanceReportPreferences,locale:balanceLocale,onPublish:publish});
        balanceReporter=reporter;
      }catch(error){console.error("[lanverse-omni] balance reporter isolated mount failure",error&&error.name);}
      return ()=>{if(balanceReporter===reporter)balanceReporter=null;try{reporter&&reporter.dispose();}catch(_){}try{if(typeof off==="function")off();}catch(_){}try{officialBalance.dispose();}catch(_){}publish(null);};
    },"lanverse-omni: headless balance report lifetime");
    ctx.effect(()=>{
      if(typeof fetch!=='function'||typeof setInterval!=='function')return ()=>{};
      let alive=true,inFlight=false,poll=null,controller=null;const url='/api/dsh-omni/deepseek-pricing';
      const isHidden=()=>{try{return typeof document!=='undefined'&&document.hidden===true;}catch(_){return false;}};
      const read=async()=>{if(!alive||inFlight||isHidden())return;inFlight=true;const ac=typeof AbortController==='function'?new AbortController():null;controller=ac;try{const route=typeof ctx.connection?.fetch?.route==='function'?ctx.connection.fetch.route(url):url;const res=await fetch(route,{method:'GET',credentials:'same-origin',cache:'no-store',...(ac?{signal:ac.signal}:{})});if(!res.ok)throw Error('pricing-http-'+res.status);const body=await res.json();if(!alive)return;if(body?.ok&&body.snapshot?.schema==='lanverse-omni.deepseek-pricing.v1')emitPricing(body.snapshot);else throw Error('pricing-response-invalid');}catch(error){if(!alive)return;const prev=officialPricingSnapshot;if(prev){const age=Date.now()-Number(prev.fetchedAt||0),usable=age>=0&&age<=24*60*60*1000;emitPricing({...prev,status:usable?'stale':'unavailable',usable,mayBeOutdated:true,lastError:{code:String(error?.message||'pricing-route-failed').slice(0,120),at:Date.now()}});}else emitPricing({schema:'lanverse-omni.deepseek-pricing.v1',status:'unavailable',usable:false,models:[],fetchedAt:null,lastError:{code:String(error?.message||'pricing-route-failed').slice(0,120),at:Date.now()}});}finally{if(controller===ac)controller=null;inFlight=false;}};
      const stop=()=>{if(poll!==null){clearInterval(poll);poll=null;}};
      const start=()=>{if(!alive||poll!==null||isHidden())return;poll=setInterval(()=>{if(isHidden())return;void read();},30000);};
      const onVisibility=()=>{if(isHidden()){stop();return;}void read();start();};
      if(typeof document!=='undefined'&&typeof document.addEventListener==='function'){document.addEventListener('visibilitychange',onVisibility);}
      if(!isHidden()){void read();start();}
      return ()=>{alive=false;stop();if(typeof document!=='undefined'&&typeof document.removeEventListener==='function'){document.removeEventListener('visibilitychange',onVisibility);}try{controller?.abort();}catch(_){}controller=null;};
    },"lanverse-omni: realtime official DeepSeek pricing reader");
  }
  return { mount, formatTokens: usageTokenRound, formatCost: usageSessionTotal, createPayload: usageTokenPayload, officialBalance, preferences: balanceReportPreferences };
}
