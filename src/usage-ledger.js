// Lanverse Omni · headless token + local-cost ledger helpers (0.15.0).
// Pure, read-only functions only: no storage, account transport, timers, budgets or model calls.
// Money is derived exclusively from existing active local price revisions via usageEstimate; missing prices stay unknown.
const usageInt = n => Number.isSafeInteger(n) && n >= 0;
const USAGE_MAX_DATE = 8640000000000000;
const USAGE_KEY = "lanverse-omni:usage:3";
const USAGE_LEGACY_KEY = "lanverse-omni:usage:1";
const usageName = value => { if (typeof value !== "string") return null; const s=value.trim(); return s.length>=1 && s.length<=256 && !/[\u0000-\u001f\u007f]/.test(s) ? s : null; };
function usageRoute(meta) { const provider=usageName(meta?.provider), model=usageName(meta?.model); return provider && model ? {provider,model} : null; }
function usageModel(meta) { const r=usageRoute(meta); return r ? r.provider+"/"+r.model : null; }
function usageParse(u) {
  if (!u || typeof u!=="object" || Array.isArray(u)) return null;
  const {inputTokens:input, outputTokens:output}=u;
  if (!usageInt(input) || !usageInt(output)) return null;
  const optional=key=>{const v=u[key]; return v===undefined ? {ok:true,value:null} : usageInt(v) ? {ok:true,value:v} : {ok:false};};
  const read=optional("cacheReadTokens"), write=optional("cacheWriteTokens"), reasoning=optional("reasoningTokens");
  if (!read.ok || !write.ok || !reasoning.ok) return null;
  if (reasoning.value!==null && reasoning.value>output) return null;
  const counts=[input,read.value??0,write.value??0,output], total=counts.reduce((a,b)=>a+b,0);
  if (!Number.isSafeInteger(total)) return null;
  if (u.totalTokens!==undefined && (!usageInt(u.totalTokens) || u.totalTokens!==total)) return null;
  return {counts,total,reported:{cacheRead:read.value,cacheWrite:write.value,reasoning:reasoning.value}};
}
function usageRequests(requests) {
  // One session snapshot at a time. A correction replaces rather than adds.
  const rows=new Map();
  for (const r of requests??[]) {
    if (r?.purpose!=="assistant" || !usageInt(r.startSeq) || !usageInt(r.turn)) continue;
    const previous=rows.get(r.startSeq), settled=r.status==="complete"||r.status==="error";
    if (previous?.settled && (!settled || previous.seq>(r.resultSeq??-1))) continue;
    const parsed=settled ? usageParse(r.usage) : null;
    const route=usageRoute(r.providerMetadata);
    rows.set(r.startSeq,{turn:r.turn,start:r.startSeq,seq:r.resultSeq??-1,settled,
      at:settled && usageInt(r.completedAt) && r.completedAt<=USAGE_MAX_DATE ? r.completedAt : null,
      route,model:route ? route.provider+"/"+route.model : null,counts:parsed?.counts??null,tokens:parsed?.total??null,
      reported:parsed?.reported??null});
  }
  return [...rows.values()].sort((a,b)=>a.start-b.start);
}
const usageRate = value => { const s=typeof value==="string" ? value.trim() : ""; if (!/^\d{1,9}(?:\.\d{1,6})?$/.test(s)) return null;
  const [whole,fraction=""]=s.split("."), a=whole.replace(/^0+(?=\d)/,""), b=fraction.replace(/0+$/,""); return b ? a+"."+b : a; };
const usageMicros = value => { const [whole,fraction=""]=value.split("."); return BigInt(whole)*1000000n+BigInt(fraction.padEnd(6,"0")); };
const usageDecimals = value => { let rounded=(value+500000n)/1000000n, whole=rounded/1000000n, fraction=(rounded%1000000n).toString().padStart(6,"0").replace(/0+$/,""); if (fraction.length<2) fraction=fraction.padEnd(2,"0"); return whole.toString()+"."+fraction; };
function usageMoney(value) { if (value===null) return null; return value>0n && value<1000000n ? "< ¥0.000001" : "¥"+usageDecimals(value); }
function usageAmount(value,currency) { if (value===null) return null; if (currency==="CNY") return usageMoney(value); return value>0n && value<1000000n ? "< "+currency+" 0.000001" : currency+" "+usageDecimals(value); }
function usagePercent(part,total) {
  if (typeof part!=="bigint" || typeof total!=="bigint" || part<0n || total<=0n || part>total) return null;
  if (part===total) return "100";
  const units=(part*2000n+total)/(total*2n), whole=units/10n, tenths=units%10n;
  return tenths===0n ? whole.toString() : whole.toString()+"."+tenths.toString();
}
// Official chat display rounds a hit share to one decimal, but a partial hit never becomes 100%.
function usageHitPercent(read,totalInput) {
  if (typeof read!=="bigint" || typeof totalInput!=="bigint" || read<0n || totalInput<=0n || read>totalInput) return null;
  if (read===totalInput) return "100";
  for (let places=1; places<=100; places++) {
    const scale=10n**BigInt(places), units=(read*200n*scale+totalInput)/(totalInput*2n);
    if (units<100n*scale) { const digits=units.toString().padStart(places+1,"0"), fraction=digits.slice(-places).replace(/0+$/,""); return fraction ? digits.slice(0,-places)+"."+fraction : digits.slice(0,-places); }
  }
  return null;
}
function usageBreakdown(rows) {
  const keys=["input","cacheRead","cacheWrite","output"], sums=[0n,0n,0n,0n], reported=[0,0,0,0];
  let known=0,pending=0,invalid=0,tokens=0n,at=null;
  for (const row of rows) {
    if (!row.settled) { pending++; continue; }
    if (row.at!==null) at=Math.max(at??0,row.at);
    if (!row.counts) { invalid++; continue; }
    known++; tokens+=BigInt(row.tokens);
    row.counts.forEach((n,i)=>{sums[i]+=BigInt(n);});
    reported[0]++; reported[3]++; if (row.reported?.cacheRead!==null) reported[1]++; if (row.reported?.cacheWrite!==null) reported[2]++;
  }
  const buckets=keys.map((key,i)=>({key,reported:reported[i],known,status:known===0?"unknown":reported[i]===known?"complete":reported[i]>0?"partial":"unknown",tokens:known>0 && (reported[i]===known || i===0 || i===3) ? sums[i] : reported[i]>0 ? sums[i] : null}));
  let cacheHit={status:"unknown",reason:"",read:null,totalInput:null,percent:null};
  if (pending+invalid>0) cacheHit.reason="incomplete";
  else if (known===0) cacheHit.reason="empty";
  else if (rows.some(row=>row.reported?.cacheRead===null || row.reported?.cacheWrite===null)) cacheHit.reason="missing-cache";
  else {
    const read=sums[1], totalInput=sums[0]+sums[1]+sums[2], percent=usageHitPercent(read,totalInput);
    if (percent===null) cacheHit.reason="zero-denominator";
    else cacheHit={status:"observed",reason:"",read,totalInput,percent};
  }
  return {requests:rows.length,known,pending,invalid,tokens:known>0?tokens:null,at,buckets,cacheHit};
}
function usagePriceDraft(input) {
  const provider=usageName(input?.provider), model=usageName(input?.model), currency=typeof input?.currency==="string" ? input.currency.trim().toUpperCase() : "";
  if (!provider || !model || !/^[A-Z]{3,8}$/.test(currency) || !Array.isArray(input.rates) || input.rates.length!==4 || !usageInt(input.effectiveFrom) || input.effectiveFrom>USAGE_MAX_DATE) return null;
  const rates=input.rates.map(usageRate); if (rates.some(r=>r===null)) return null;
  return {provider,model,currency,rates,effectiveFrom:input.effectiveFrom};
}

/* DEV-093: consumes a Host-verified, versioned snapshot fetched from the official public pricing page. No model ids, numeric prices, dates, schedules or aliases are hardcoded in this client ledger. */
function usageDeepSeekOfficialQuote(row, pricing) {
  if (!pricing || typeof pricing !== "object" || pricing.schema !== "lanverse-omni.deepseek-pricing.v1" || (pricing.status !== "fresh" && pricing.status !== "stale") || pricing.currency !== "CNY" || pricing.unit !== "CNY per 1,000,000 tokens" || !Array.isArray(pricing.models) || !pricing.time || pricing.time.zone !== "Asia/Shanghai" || pricing.time.utcOffsetMinutes !== 480) return null;
  const route=row?.route;if(!route||!Array.isArray(pricing.providers)||!pricing.providers.includes(route.provider))return null;
  const model=pricing.models.find(item=>item&&item.id===route.model)||pricing.models.find(item=>item&&Array.isArray(item.aliases)&&item.aliases.includes(route.model));if(!model)return null;
  if(row.at===null||typeof row.at!=="number"||!Number.isFinite(row.at)||row.at<0||row.at>USAGE_MAX_DATE)return null;
  const d=new Date(row.at+480*60000);if(!Number.isFinite(d.getTime()))return null;const day=d.getUTCDay(),minute=d.getUTCHours()*60+d.getUTCMinutes(),dateKey=d.toISOString().slice(0,10),holidays=Array.isArray(pricing.time.holidays)?pricing.time.holidays:[];
  const weekendOff=holidays.includes(dateKey);const inPeak=!weekendOff&&Array.isArray(pricing.time.peakWeekdays)&&pricing.time.peakWeekdays.includes(day)&&Array.isArray(pricing.time.peakWindowsMinutes)&&pricing.time.peakWindowsMinutes.some(win=>Array.isArray(win)&&minute>=win[0]&&minute<win[1]);const kind=inPeak?"weeklyPeak":"weeklyOffPeak";
  const schedule=Array.isArray(model.schedules)?model.schedules.find(item=>item&&item.kind===kind):null;if(!schedule||!schedule.rates)return null;const r=schedule.rates,rates=[r.input,r.cacheRead,r.cacheWrite,r.output];if(rates.some(x=>usageRate(x)===null))return null;
  const guard=Number.isFinite(pricing.time.boundaryGuardMinutes)&&pricing.time.boundaryGuardMinutes>=0?pricing.time.boundaryGuardMinutes:0;const msOfDay=d.getUTCHours()*3600000+d.getUTCMinutes()*60000+d.getUTCSeconds()*1000+d.getUTCMilliseconds();const edges=[0,1440000];for(const win of pricing.time.peakWindowsMinutes||[])if(Array.isArray(win)){edges.push(win[0]*60000,win[1]*60000);}const distance=Math.min(...edges.map(edge=>Math.abs(msOfDay-edge)));const timingUncertain=guard>0&&distance<=guard*60000;
  return {officialBuiltin:true,active:true,provider:route.provider,model:route.model,canonicalModel:model.id,currency:"CNY",rates,priceBand:schedule.id||kind,priceLabel:schedule.label||schedule.id||kind,effectiveFrom:0,source:pricing.sourceUrl,fetchedAt:pricing.fetchedAt,sha256:pricing.sha256,parserVersion:pricing.parserVersion,mayBeOutdated:pricing.status!=="fresh",timingBasis:"completion-time-estimate",timingUncertain,locallyUncertain:timingUncertain};
}
function usageDeepSeekOfficialDiagnostic(row,pricing){
  const route=row?.route;if(!route||!pricing||!Array.isArray(pricing.providers)||!pricing.providers.includes(route.provider))return null;if(pricing.status!=='fresh'&&pricing.status!=='stale')return route.provider+'/'+route.model+':official-pricing-unavailable';if(!pricing.models.some(item=>item&&(item.id===route.model||(Array.isArray(item.aliases)&&item.aliases.includes(route.model)))))return route.provider+'/'+route.model+':unmapped-official-model';return route.provider+'/'+route.model+':unconfirmed-official-time-or-schedule';
}
function usageEstimate(rows,rules,officialPricing) {
  let known=0,settled=0,pending=0,invalid=0,priced=0,unpriced=0,pricedTokens=0n,unpricedTokens=0n,knownTokens=0n,officialPriced=0,localPriced=0,officialStaleRequests=0,officialFreshRequests=0,officialTimingUncertainRequests=0,officialPricedTokens=0n;const byCurrency={},officialUnmatched=new Set(),officialScheduleLabels=new Set();
  for(const row of rows){
    if(!row.settled){pending++;continue;}settled++;if(!row.counts){invalid++;continue;}known++;knownTokens+=BigInt(row.tokens);let best=null;
    if(row.at!==null&&row.route)for(const rule of rules??[])if(rule.active&&rule.provider===row.route.provider&&rule.model===row.route.model&&rule.effectiveFrom<=row.at&&(!best||rule.effectiveFrom>best.effectiveFrom||(rule.effectiveFrom===best.effectiveFrom&&rule.order>best.order)))best=rule;
    if(!best)best=usageDeepSeekOfficialQuote(row,officialPricing);
    if(!best){const diagnostic=usageDeepSeekOfficialDiagnostic(row,officialPricing);if(diagnostic)officialUnmatched.add(diagnostic);unpriced++;unpricedTokens+=BigInt(row.tokens);continue;}
    priced++;pricedTokens+=BigInt(row.tokens);let amount=0n;row.counts.forEach((n,i)=>{amount+=BigInt(n)*usageMicros(best.rates[i]);});if(best.officialBuiltin){officialPriced++;officialPricedTokens+=BigInt(row.tokens);if(best.mayBeOutdated)officialStaleRequests++;else officialFreshRequests++;if(best.timingUncertain)officialTimingUncertainRequests++;officialScheduleLabels.add(String(best.priceLabel||best.priceBand));}else localPriced++;
    const group=byCurrency[best.currency]??(byCurrency[best.currency]={requests:0,tokens:0n,amount:0n});group.requests++;group.tokens+=BigInt(row.tokens);group.amount+=amount;
  }
  const usedOfficial=officialPriced>0;
  return {requests:rows.length,settled,known,pending,invalid,priced,unpriced,pricedTokens,unpricedTokens,knownTokens,coverage:usagePercent(BigInt(priced),BigInt(priced+unpriced)),byCurrency,officialPriced,localPriced,officialPricedTokens,officialFreshRequests,officialStaleRequests,officialTimingUncertainRequests,officialScheduleLabels:Object.freeze([...officialScheduleLabels]),officialUnmatched:Object.freeze([...officialUnmatched].sort()),officialPricing:usedOfficial?Object.freeze({status:officialPricing.status,fetchedAt:officialPricing.fetchedAt,sourceUrl:officialPricing.sourceUrl,sha256:officialPricing.sha256,parserVersion:officialPricing.parserVersion,expiresAt:officialPricing.expiresAt,hardExpiresAt:officialPricing.hardExpiresAt,lastError:officialPricing.lastError?{...officialPricing.lastError}:null}):null};
}
