/* Lanverse Omni 0.17.0 — next-step suggestion (Phase 1 rule-only).
 * A separate, opt-out public dock entry above the official composer card. It only reads public Session hooks,
 * never edits the official editor, never sends and never calls a model. Only a trusted click / native keyboard
 * activation of its own "Fit to draft" button calls inputActions.captureInsertion() + insertText(text, span).
 */
const NEXT_SUGGESTION_ID = "lanverse-omni-next-suggestion";
const NEXT_SUGGESTION_SLOT = "conversation.input.dock";
const NEXT_SUGGESTION_ORDER = 28;
const NEXT_SUGGESTION_PREFERENCE_KEY = "lanverse-omni.next-action.v1";

const NEXT_SUGGESTION_CSS = `
.lv-na,.lv-na *{box-sizing:border-box}
/* Attached prediction strip: same visible width as official composer card (16px inset in the public dock), no floating gap, top rounded, bottom intentionally extends behind the official rounded card to avoid a seam. */
.lv-na{position:relative;z-index:0;align-self:center;display:flex;align-items:center;gap:12px;width:712px;max-width:calc(100vw - 16px);min-width:0;margin:0 0 -20px;padding:9px 16px 21px;border:0;border-radius:28px 28px 0 0;background:#fff;color:#0f1115;font:400 13px/1.46 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;box-shadow:0 0 0 .5px rgba(0,0,0,.1),0 4px 16px 0 rgba(0,0,0,.03),0 0 24px 0 rgba(0,0,0,.03)}
body[data-ds-dark-theme] .lv-na,html[data-ds-dark-theme] .lv-na{background:#2c2c2e;color:#f9fafb;box-shadow:0 0 0 .5px rgba(255,255,255,.12),0 4px 16px 0 rgba(0,0,0,.03),0 0 24px 0 rgba(0,0,0,.03)}
.lv-na-copy{display:flex;flex-direction:column;gap:2px;flex:1 1 auto;min-width:0}
.lv-na-head{display:flex;align-items:center;flex-wrap:wrap;gap:2px 6px;min-width:0;font-size:10.8px;line-height:1.35;color:#3060b4}
body[data-ds-dark-theme] .lv-na-head,html[data-ds-dark-theme] .lv-na-head{color:#78a8f0}
.lv-na-title{font-weight:720;color:#3060b4;letter-spacing:.025em}
body[data-ds-dark-theme] .lv-na-title,html[data-ds-dark-theme] .lv-na-title{color:#78a8f0}
.lv-na-sep{opacity:.5}
.lv-na-text{margin:0;font-size:13px;line-height:1.5;color:inherit;overflow-wrap:anywhere;white-space:normal;word-break:break-word}
.lv-na-actions{display:flex;align-items:center;gap:5px;flex:0 0 auto}
.lv-na button{appearance:none;-webkit-appearance:none;font:inherit;cursor:pointer;border-radius:999px;white-space:nowrap;min-height:32px;transition:background-color .16s ease,color .16s ease,border-color .16s ease}
.lv-na-ignore{border:1px solid transparent;background:transparent;color:#3060b4;padding:5px 9px;font-size:11.5px}
.lv-na-ignore:hover{background:rgba(0,0,0,.055);color:#1d1d1f}
body[data-ds-dark-theme] .lv-na-ignore,html[data-ds-dark-theme] .lv-na-ignore{color:#e8e8e9}
body[data-ds-dark-theme] .lv-na-ignore:hover,html[data-ds-dark-theme] .lv-na-ignore:hover{background:rgba(255,255,255,.075);color:#fff}
.lv-na-fill{border:1px solid #3060b4;background:#3060b4;color:#fff;padding:5px 12px;font-size:12px;font-weight:650;line-height:1.4}
.lv-na-fill:hover{background:#2454a8;border-color:#2454a8}
body[data-ds-dark-theme] .lv-na-fill,html[data-ds-dark-theme] .lv-na-fill{background:#78a8f0;border-color:#78a8f0;color:#2454a8}
body[data-ds-dark-theme] .lv-na-fill:hover,html[data-ds-dark-theme] .lv-na-fill:hover{background:#b4d8e4;border-color:#b4d8e4}
.lv-na button:focus-visible{outline:2px solid #3060b4;outline-offset:2px}
body[data-ds-dark-theme] .lv-na button:focus-visible,html[data-ds-dark-theme] .lv-na button:focus-visible{outline-color:#e8e8e9}
@media(max-width:640px){.lv-na{flex-wrap:wrap;gap:6px 10px;padding:9px 14px 21px}.lv-na-actions{width:100%;justify-content:flex-end}.lv-na-text{font-size:13px}}
@media(prefers-reduced-motion:reduce){.lv-na,.lv-na *{animation:none!important;transition:none!important}}
`;

const NEXT_SUGGESTION_UI_TEXT = {
  zh: { title:"下一步建议", badge:"规则建议 · 未发送", fill:"填入输入框", ignore:"忽略", region:"下一步建议，未发送，仅填入草稿", basis:{ todo:"依据：当前未完成待办", "next-step":"依据：上一条回复的明确下一步", acceptance:"依据：上一条回复在等你验收" } },
  en: { title:"Next-step suggestion", badge:"Rule-based · not sent", fill:"Fit to draft", ignore:"Ignore", region:"Next-step suggestion, not sent; fills the draft only", basis:{ todo:"Based on an open todo", "next-step":"Based on an explicit next step in the last reply", acceptance:"The last reply is waiting for your review" } },
};

function createNextSuggestionPreferenceStore(storage=()=>window.localStorage){
  let enabled=true, temporary=false, error=null;
  const listeners=new Set();
  try {
    const raw=storage().getItem(NEXT_SUGGESTION_PREFERENCE_KEY);
    if(raw!==null){
      const value=JSON.parse(raw);
      if(value && typeof value==="object" && value.version===1 && typeof value.enabled==="boolean") enabled=value.enabled;
      else { temporary=true; error="read"; enabled=true; }
    }
  } catch (failure) {
    if(!(failure && failure.name==="SecurityError")) temporary=true;
    enabled=true; error="read";
  }
  let snapshot={enabled,temporary,error};
  return {
    getSnapshot:()=>snapshot,
    subscribe(fn){ listeners.add(fn); return ()=>listeners.delete(fn); },
    set(next){
      const value=Boolean(next);
      try { storage().setItem(NEXT_SUGGESTION_PREFERENCE_KEY, JSON.stringify({version:1,enabled:value})); temporary=false; error=null; }
      catch(_) { temporary=true; error="write"; }
      enabled=value; snapshot={enabled,temporary,error};
      for(const fn of [...listeners]){ try { fn(); } catch(_) {} }
      return {ok:true,persisted:!temporary,value};
    },
  };
}
const nextSuggestionPreferences=createNextSuggestionPreferenceStore();

function nextSuggestionUiLang(){
  try {
    const lang=String((typeof document!=="undefined"&&document.documentElement&&document.documentElement.lang)||(typeof navigator!=="undefined"&&navigator.language)||"zh").toLowerCase();
    return lang.startsWith("en")?"en":"zh";
  } catch(_) { return "zh"; }
}

const NEXT_SUGGESTION_SECRET_PATTERNS = [
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/i,
  /\bsk-(?:proj-)?[A-Za-z0-9_-]{16,}\b/,
  /\bgh[pousr]_[A-Za-z0-9]{20,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/,
  /\bAIza[0-9A-Za-z_-]{20,}\b/,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{8,}\b/,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/i,
  /(?:api[\s_-]?key|access[\s_-]?token|refresh[\s_-]?token|client[\s_-]?secret|password|passwd|pwd|密码|口令|密钥)\s*(?:[:=：]|是|为)\s*["']?[A-Za-z0-9_\-./+=!@#$%^&*]{6,}/i,
  /\b(?:cookie|set-cookie)\s*:\s*[^\n]{6,}/i,
];
function nextSuggestionHasSensitiveText(value){
  if(typeof value!=="string"||!value) return false;
  return NEXT_SUGGESTION_SECRET_PATTERNS.some(pattern=>pattern.test(value));
}
function nextSuggestionNormalize(value){
  return String(value??"").replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim();
}
function nextSuggestionLength(value){ return Array.from(String(value??"")).length; }
function nextSuggestionTruncate(value,max){
  const chars=Array.from(nextSuggestionNormalize(value));
  return chars.length<=max?chars.join(""):chars.slice(0,Math.max(1,max-1)).join("").trimEnd()+"…";
}

const NEXT_SUGGESTION_RISKY_RE=/(?:上线|发布|部署|群发|发送|发给|推送给|付款|支付|转账|批准|审批|授权|删除|清空|覆盖|合并|推送|公开(?:发表|发布|上线)|\b(?:deploy|publish|launch|release|send|post|email|pay|transfer|approve|delete|remove|drop|merge|push)\w*\b)/i;
function nextSuggestionHasRiskyAction(value){ return NEXT_SUGGESTION_RISKY_RE.test(String(value??"")); }

function nextSuggestionSentenceSegments(value){
  return String(value??"").replace(/\r\n?/g,"\n").split(/\n+/).flatMap(line=>line.split(/(?<=[。！？!?；;])/)).flatMap(segment=>segment.split(/(?<=[.!?])\s+/)).map(part=>part.trim()).filter(Boolean);
}
const NEXT_SUGGESTION_CONSTRAINT_ZH=[
  /(?:发|发布|上线|部署|群发|发送|付款|支付|转账|删除|合并).{0,8}(?:之前|前).{0,10}(?:先)?(?:告诉|通知|跟我说|和我说|问我|发我|给我|让我|说一声|告知)/,
  /(?:先|得|要|必须).{0,4}(?:发我|发给我|给我|让我|交给我|通知我).{0,10}(?:验收|确认|过目|看看|检查|审阅|同意)/,
  /(?:先|务必|一定要).{0,6}(?:验收|确认|测试|检查|审阅|过目).{0,8}(?:再|才|后|然后).{0,8}(?:上线|发布|部署|发送|群发|合并|继续|推进)/,
  /(?:不要|别|先别|先不要|暂不|暂时不|不能|不可以|不许|勿|不得|禁止).{0,14}(?:群发|发送|上线|发布|部署|付款|支付|转账|批准|审批|授权|删除|清空|合并|直接发|自动|对外)/,
  /(?:群发|发送|上线|发布|部署|付款|支付|转账|批准|审批|授权|删除|清空|合并|对外).{0,8}(?:先别|先不要|暂不|暂时不|不要|别|不能|不可以|先不动|先不)/,
  /(?:未经|没经过|没有经过).{0,8}(?:我|本人).{0,6}(?:确认|同意|批准|许可|授权)/,
  /(?:必须|务必|要|得).{0,6}(?:先)?(?:征得|得到|获得).{0,6}我的?(?:确认|同意|批准|授权|验收)/,
];
const NEXT_SUGGESTION_CONSTRAINT_EN=[
  /\b(?:before|prior to)\b.{0,50}\b(?:tell|ask|notify|inform|check with|confirm with|send|show|share)\b.{0,20}\bme\b/i,
  /\b(?:don['’]?t|do not|never|avoid|hold off|wait before)\b.{0,50}\b(?:send|publish|deploy|post|email|launch|release|approve|pay|delete|merge|mass[- ]?send|group[- ]?send)\b/i,
  /\b(?:wait for|pending|until)\b.{0,30}\b(?:my|user)\s+(?:approval|confirmation|review|sign[- ]?off|inspection)\b/i,
  /\b(?:show|send|share|give)\b.{0,20}\b(?:with|to)\s+me\b.{0,30}\b(?:before|first|for (?:review|approval|inspection|confirmation))\b/i,
];
function nextSuggestionIsConstraintSentence(sentence){
  return NEXT_SUGGESTION_CONSTRAINT_ZH.some(pattern=>pattern.test(sentence)) || NEXT_SUGGESTION_CONSTRAINT_EN.some(pattern=>pattern.test(sentence));
}
function nextSuggestionExtractConstraints(userTexts){
  const found=[];
  for(const message of Array.isArray(userTexts)?userTexts:[]){
    if(typeof message!=="string"||!message.trim()) continue;
    for(const segment of nextSuggestionSentenceSegments(message)){
      if(nextSuggestionIsConstraintSentence(segment)) found.push(nextSuggestionNormalize(segment));
    }
  }
  const unique=[...new Set(found.filter(Boolean))];
  if(!unique.length) return {status:"none",quote:""};
  const quote=unique.join(" ");
  if(nextSuggestionLength(quote)>88 || unique.some(segment=>/https?:\/\/|www\.|\x60\x60\x60|<[^>]+>/.test(segment)) || nextSuggestionHasSensitiveText(quote)) return {status:"unpreservable",quote:""};
  return {status:"ok",quote};
}
function nextSuggestionLanguage(userTexts,fallbackLang){
  const joined=(Array.isArray(userTexts)?userTexts:[]).filter(text=>typeof text==="string").join("\n");
  const han=(joined.match(/[\u3400-\u9fff]/g)||[]).length;
  const latin=(joined.match(/[A-Za-z]/g)||[]).length;
  if(han>0 && han*2>=latin) return "zh";
  if(latin>0 && han===0) return "en";
  return String(fallbackLang||"").toLowerCase().startsWith("en")?"en":"zh";
}
function nextSuggestionConstraintSuffix(constraint,lang){
  if(!constraint || constraint.status!=="ok" || !constraint.quote) return "";
  const quote=constraint.quote;
  if(lang==="en"){
    const closed=/[.!?]["'”’]?$/.test(quote);
    return " Keep your constraint: “"+quote+"”"+(closed?"":".");
  }
  const closed=/[。！？.!?]["'”’]?$/.test(quote);
  return "仍按你的约束：「"+quote+"」"+(closed?"":"。");
}

function nextSuggestionExtractNextStep(text){
  const source=String(text??"").replace(/\r\n?/g,"\n");
  let inFence=false;
  for(const rawLine of source.split("\n")){
    const trimmed=rawLine.trim();
    if(/^```/.test(trimmed)){ inFence=!inFence; continue; }
    if(inFence||!trimmed) continue;
    let line=trimmed.replace(/^>\s?/,"").replace(/^(?:[-*+•]\s+|\d+[.)、]\s+)/,"").replace(/^#{1,6}\s+/,"");
    line=line.replace(/`/g,"").replace(/\*\*/g,"");
    const patterns=[
      /(?:^|[，,。！？!?；;]\s*)(?:[-*•]\s*)?(?:下一步|接下来|后续(?:可以|需要|建议)?|待办(?:事项)?)\s*(?:是|为|可以|需要|建议|应该|先|再|就|请|将|要|[:：，,])*\s*(?:我|我们)?\s*(?:会|将|要|可以|需要|应该|来)?\s*/g,
      /(?:^|[，,。！？!?；;]\s*)(?:[-*•]\s*)?(?:现在)?可以继续\s*(?:先|再|来)?\s*/g,
      /(?:^|[.!?;]\s+)(?:[-*•]\s*)?(?:Next(?:\s+step)?|After\s+that|Following\s+that)\b\s*[,:;—–-]?\s*(?:(?:we|I)\s+(?:can|should|will|need to|might)\s+|(?:is|would be|to)\s+)?/gi,
    ];
    for(const pattern of patterns){
      pattern.lastIndex=0; let match;
      while((match=pattern.exec(line))!==null){
        const rest=line.slice(match.index+match[0].length);
        if(!rest.trim()) continue;
        const stop=/[。！？!?；;]|\.(?=\s|$)/.exec(rest);
        const endIndex=stop?stop.index:rest.length;
        const delimiter=stop?stop[0]:"";
        if(delimiter==="？"||delimiter==="?"||delimiter==="？") continue;
        let clause=nextSuggestionNormalize(rest.slice(0,endIndex)).replace(/^[,，:：、;；\-—\s]+/,"").replace(/[,，、;；:：\s]+$/,"");
        clause=clause.replace(/^\*\*|\*\*$/g,"").trim();
        if(!clause) continue;
        const hasHan=/[\u3400-\u9fff]/.test(clause);
        if(hasHan && nextSuggestionLength(clause)<4) continue;
        if(!hasHan && (clause.split(/\s+/).length<2 || clause.length<8)) continue;
        if(/^(?:是否|要不要|能否|可否|怎么|如何|为什么|何时|什么时候)/.test(clause)) continue;
        if(/^(?:你|您|由你|由您)/.test(clause)) continue;
        if(/https?:\/\/|www\.|\]\(|<\/?[a-z][^>]*>/i.test(clause)) continue;
        const compact=clause.replace(/[\s，,。.!！?？、:：;；"'“”‘’]/g,"").toLowerCase();
        if(/^(?:继续|推进|继续推进|继续做|继续完成|继续努力|加油|按计划推进|按计划继续|视情况而定|看情况|待定|等待|等待中|等待结果|等待确认|等待通知|下一步|继续处理|处理完毕|再议|看后续|走一步看一步|continue|keepgoing|proceed|wait|tbd|pending)$/.test(compact)) continue;
        if(hasHan && /^(?:继续|推进|努力|加油)(?:一下)?$/.test(clause)) continue;
        return clause;
      }
    }
  }
  return null;
}

const NEXT_SUGGESTION_ACCEPTANCE_ZH=/(?:请|待|等|供|麻烦)(?:你|您)?(?:先|有空|方便时)?(?:验收|审阅|确认|过目)|(?:可以|建议)(?:先)?(?:验收|审阅|过目)|(?:验收|审阅|确认|过目)(?:后|之后|完毕|完).{0,16}(?:再|才|告诉我|继续)|等待(?:你|您)的(?:验收|确认|审阅)/;
const NEXT_SUGGESTION_ACCEPTANCE_EN=/\b(?:please|kindly)\s+(?:review|verify|confirm|approve|accept|inspect)\b|\b(?:awaiting|waiting for|pending)\s+your\s+(?:review|confirmation|approval|acceptance|sign-off|feedback)\b|\bonce you(?:'ve| have)?\s+(?:reviewed|confirmed|verified|approved)\b/i;

function deriveNextSuggestion(input={}){
  const todos=Array.isArray(input.todos)?input.todos.filter(item=>item&&typeof item==="object"&&typeof item.content==="string"&&(item.status==="in_progress"||item.status==="pending"||item.status==="completed")):[];
  const assistantText=typeof input.assistantText==="string"?input.assistantText:"";
  const userTexts=(Array.isArray(input.userTexts)?input.userTexts:[]).filter(text=>typeof text==="string").slice(-4);
  const scanned=[assistantText,...userTexts,...todos.map(item=>item.content)];
  if(scanned.some(nextSuggestionHasSensitiveText)) return null;
  const constraint=nextSuggestionExtractConstraints(userTexts);
  if(constraint.status==="unpreservable") return null;
  const lang=nextSuggestionLanguage(userTexts,input.fallbackLang);
  const suffix=nextSuggestionConstraintSuffix(constraint,lang);
  const todo=todos.find(item=>item.status==="in_progress"&&nextSuggestionNormalize(item.content))||todos.find(item=>item.status==="pending"&&nextSuggestionNormalize(item.content));
  if(todo){
    const raw=nextSuggestionNormalize(todo.content);
    const compact=raw.replace(/[\s，,。.!！?？、:：;；"'“”‘’]/g,"").toLowerCase();
    if(compact && !/^(?:继续|推进|其他|待定|同上)$/.test(compact)){
      const task=nextSuggestionTruncate(raw,46);
      const risky=nextSuggestionHasRiskyAction(raw);
      let text;
      if(lang==="en") text=risky?("Before moving ahead with “"+task+"”, send me the plan and check results for confirmation."):("Continue with “"+task+"” and show me the result when done.");
      else text=risky?("先别直接推进「"+task+"」，把准备情况和检查结果发我确认。"):("继续「"+task+"」，完成后把结果给我看。");
      return {text:text+suffix,rule:"todo",lang,todoStatus:todo.status};
    }
  }
  if(NEXT_SUGGESTION_ACCEPTANCE_ZH.test(assistantText)||NEXT_SUGGESTION_ACCEPTANCE_EN.test(assistantText)){
    const text=lang==="en"?"I'll review this version first; let's continue once it passes.":"先验收这版，通过后我再继续。";
    return {text:text+suffix,rule:"acceptance",lang};
  }
  const clause=nextSuggestionExtractNextStep(assistantText);
  if(clause){
    const task=nextSuggestionTruncate(clause,64);
    const risky=nextSuggestionHasRiskyAction(clause);
    let text;
    if(lang==="en") text=risky?("Before moving ahead with “"+task+"”, send me the plan and check results for confirmation."):("Continue with the next step: "+task+". Show me the result when done.");
    else text=risky?("在继续「"+task+"」之前，先把准备情况和检查结果发我确认。"):("继续下一步："+task+"。完成后把结果给我看。");
    return {text:text+suffix,rule:"next-step",lang};
  }
  return null;
}

function nextSuggestionObsActive(obs){
  if(!obs) return false;
  const open=obs.turnBoundary?obs.turnBoundary.openTurnStartSeq:null;
  return Boolean(obs.running || obs.pendingSubmissionCount>0 || obs.awaitingFirstTurn || (obs.input && obs.input.phase!=="plain") || (open!==null && open!==undefined));
}
function nextSuggestionCompletion(obs){
  const completion=obs&&obs.completion;
  if(!completion||typeof completion.key!=="string"||!completion.key||!Number.isFinite(completion.turn)||!Number.isFinite(completion.closedSeq)) return null;
  return completion;
}
function nextSuggestionInputReady(obs){
  if(!obs||obs.visible!==true||obs.baselineReady!==true||obs.chatReady!==true) return false;
  const input=obs.input, sessionValid=obs.sessionValid===true, inputValid=obs.inputValid===true;
  if(!sessionValid||!inputValid||!input||input.draft!==""||input.phase!=="plain"||input.attachmentCount!==0||input.queueCount!==0||!Number.isFinite(input.draftRev)) return false;
  if(obs.running!==false||obs.removed!==false||obs.openState!=="open"||obs.pendingSubmissionCount!==0||obs.awaitingFirstTurn!==false||obs.blank!==false) return false;
  if(obs.promptError!==false||obs.lastAgentError!==false||obs.subagent!==false||obs.pendingInteraction!==false||obs.statusKnown!==true||obs.accessAllowed===false) return false;
  if(obs.planPending!==false||obs.inboxNextTurn!==0||obs.inboxNextStepUser!==false||obs.continuationPending!==false) return false;
  if(obs.turnBoundaryKnown!==true||!obs.turnBoundary||!Number.isFinite(obs.turnBoundary.lastTurn)||obs.turnBoundary.lastTurn<=0||obs.turnBoundary.openTurnStartSeq!==null) return false;
  const completion=nextSuggestionCompletion(obs);
  return Boolean(completion && completion.turn===obs.turnBoundary.lastTurn && completion.normal===true && completion.hasAssistantText===true);
}
function nextSuggestionCandidateValid(state,obs){
  if(!state||state.phase!=="candidate"||!state.candidate) return false;
  if(!nextSuggestionInputReady(obs)||obs.sessionId!==state.sessionId) return false;
  const c=state.candidate, completion=nextSuggestionCompletion(obs);
  if(!completion||completion.key!==c.key||completion.turn!==c.turn||completion.closedSeq!==c.closedSeq) return false;
  if(obs.input.draftRev!==c.baselineDraftRev) return false;
  return true;
}
function nextSuggestionVisibleCandidate(state,obs){
  return nextSuggestionCandidateValid(state,obs)?state.candidate:null;
}
function nextSuggestionInitialState(obs){
  const sid=obs&&typeof obs.sessionId==="string"?obs.sessionId:null;
  const ready=Boolean(sid&&obs&&obs.baselineReady===true);
  const tb=ready&&obs&&obs.turnBoundary?obs.turnBoundary:{};
  const completion=ready?nextSuggestionCompletion(obs):null;
  const active=ready&&Boolean(obs&&nextSuggestionObsActive(obs));
  return Object.freeze({sessionId:sid,baselineReady:ready,phase:"idle",candidate:null,handledKey:null,lastTurn:Number.isFinite(tb.lastTurn)?tb.lastTurn:0,lastClosedKey:completion?completion.key:null,watching:active,lastRule:null});
}
function nextSuggestionReduce(prev,obs){
  const sid=obs&&typeof obs.sessionId==="string"?obs.sessionId:null;
  if(!sid) return nextSuggestionInitialState(obs);
  if(!prev||prev.sessionId!==sid) return nextSuggestionInitialState(obs);
  if(!prev.baselineReady){
    if(obs.baselineReady===true) return nextSuggestionInitialState(obs);
    return prev;
  }
  if(obs.baselineReady!==true){
    // A cold/replaced chat view must be baselined again; never mistake asynchronously loaded history for a fresh turn.
    return Object.freeze({...prev,baselineReady:false,phase:"idle",candidate:null,watching:false,lastTurn:0,lastClosedKey:null});
  }
  let state=prev;
  if(state.phase==="candidate"&&state.candidate){
    if(nextSuggestionCandidateValid(state,obs)) return state;
    state=Object.freeze({...state,phase:"idle",candidate:null,handledKey:state.handledKey||state.candidate.key});
  }
  const active=nextSuggestionObsActive(obs);
  const tb=obs.turnBoundary||{};
  const lastTurn=Number.isFinite(tb.lastTurn)?tb.lastTurn:state.lastTurn;
  const completion=nextSuggestionCompletion(obs);
  // A closed turn is evaluated once its durable boundary is closed, even if the user is already typing/sending
  // the next prompt. In that case inputReady is false and the completion is permanently skipped, never delayed.
  const closedNow=Boolean(tb.openTurnStartSeq===null&& !obs.running && completion && tb.lastTurn===completion.turn);
  const completionKey=completion&&closedNow?completion.key:null;
  const watching=state.watching||active;
  const lastTurnNext=Math.max(state.lastTurn,lastTurn);
  let lastClosedKey=state.lastClosedKey;
  const handledKey=state.handledKey;
  const isFresh=Boolean(closedNow&&completionKey&&completionKey!==state.lastClosedKey&&completionKey!==handledKey&&(watching||completion.turn>state.lastTurn));
  if(isFresh){
    const base={...state,watching:false,lastTurn:lastTurnNext,lastClosedKey:completionKey,handledKey:completionKey};
    if(nextSuggestionInputReady(obs)){
      const derived=deriveNextSuggestion(obs.ruleData||{});
      if(derived&&derived.text){
        const candidate=Object.freeze({key:completionKey,turn:completion.turn,closedSeq:completion.closedSeq,text:derived.text,rule:derived.rule,baselineDraftRev:obs.input.draftRev});
        return Object.freeze({...base,phase:"candidate",candidate,lastRule:derived.rule});
      }
    }
    return Object.freeze({...base,phase:"silent",candidate:null,lastRule:null});
  }
  let nextWatching=watching;
  if(closedNow&&completionKey&&completionKey!==lastClosedKey){
    lastClosedKey=completionKey;
    nextWatching=false;
  }
  if(state.watching!==nextWatching||state.lastTurn!==lastTurnNext||state.lastClosedKey!==lastClosedKey||state.handledKey!==handledKey){
    return Object.freeze({...state,watching:nextWatching,lastTurn:lastTurnNext,lastClosedKey,handledKey});
  }
  return state;
}
function nextSuggestionAcceptState(state,key){
  if(!state||state.phase!=="candidate"||!state.candidate||state.candidate.key!==key) return state;
  return Object.freeze({...state,phase:"accepted",candidate:null,handledKey:key});
}
function nextSuggestionDismissState(state,key){
  if(!state||state.phase!=="candidate"||!state.candidate||state.candidate.key!==key) return state;
  return Object.freeze({...state,phase:"ignored",candidate:null,handledKey:key});
}
function nextSuggestionTrustedEvent(event){
  const native=event&&(event.nativeEvent||event);
  return Boolean(native&&native.isTrusted===true);
}
function nextSuggestionAcceptWithActions(suggestion,inputActions){
  if(!suggestion||typeof suggestion.text!=="string"||!inputActions||typeof inputActions.captureInsertion!=="function"||typeof inputActions.insertText!=="function") return {ok:false,stage:"unavailable"};
  let span;
  try { span=inputActions.captureInsertion(); } catch(_) { return {ok:false,stage:"capture"}; }
  if(!span) return {ok:false,stage:"capture"};
  let ok=false;
  try { ok=inputActions.insertText(suggestion.text,span)===true; } catch(_) { ok=false; }
  return {ok,stage:ok?"inserted":"rejected"};
}

function nextSuggestionMapGet(map,key){
  if(!map||typeof map.get!=="function") return undefined;
  try { return map.get(key); } catch(_) { return undefined; }
}
function nextSuggestionReadVisibleText(node){
  if(!node||!node.data||node.visibility==="hidden") return "";
  const blocks=node.kind==="assistant-step"?node.data.blocks:Array.isArray(node.data.content)?node.data.content:null;
  if(!Array.isArray(blocks)) return "";
  return blocks.filter(block=>block&&((node.kind==="assistant-step"&&block.kind==="text")||(node.kind!=="assistant-step"&&block.type==="text"))&&typeof block.text==="string").map(block=>block.text).join("\n").trim();
}
function nextSuggestionObserve(args={}){
  const {sessionId,session,input,chat,pageVisible,status,promptAccess,projections,fallbackLang}=args;
  const tb=projections&&projections.turnBoundary;
  const projectionBoundaryKnown=Boolean(tb&&typeof tb==="object"&&Number.isFinite(tb.lastTurn));
  const sessionValid=Boolean(session&&typeof session==="object");
  const inputValid=Boolean(input&&typeof input==="object"&&typeof input.draft==="string"&&Number.isFinite(input.draftRev)&&typeof input.phase==="string"&&Array.isArray(input.attachmentIds));
  // rc3 does not deliver the turnBoundary projection to this third-party session slot. The public ChatSnapshot
  // timeline is the authoritative live source for open/closed turns; baseline only after both session and chat are ready.
  const timeline=chat&&chat.timeline;
  let chatReady=false, latestTurn=null, lastTurn=0, openTurnStartSeq=null;
  if(timeline&&Array.isArray(timeline.turnOrder)&&timeline.turns&&typeof timeline.turns.get==="function"){
    if(timeline.turnOrder.length===0 && (typeof timeline.turns.size!=="number" || timeline.turns.size===0)){
      chatReady=true;
    } else if(timeline.turnOrder.length>0){
      latestTurn=nextSuggestionMapGet(timeline.turns,timeline.turnOrder[timeline.turnOrder.length-1]);
      if(latestTurn&&Number.isFinite(latestTurn.turn)){
        chatReady=true; lastTurn=latestTurn.turn;
        if(latestTurn.status!=="closed") openTurnStartSeq=latestTurn.start&&Number.isFinite(latestTurn.start.seq)?latestTurn.start.seq:-1;
      }
    }
  }
  const turnBoundaryKnown=chatReady||projectionBoundaryKnown;
  const turnBoundary=chatReady?{lastTurn,openTurnStartSeq}:{lastTurn:projectionBoundaryKnown?tb.lastTurn:0,openTurnStartSeq:projectionBoundaryKnown&&tb.openTurnStartSeq!==undefined?tb.openTurnStartSeq:null};
  const baselineReady=Boolean(chatReady&&sessionValid&&session.openState==="open");
  const inbox=projections&&projections.inbox;
  const inboxNextTurn=Array.isArray(inbox&&inbox["next-turn"])?inbox["next-turn"].length:0;
  const inboxNextStep=Array.isArray(inbox&&inbox["next-step"])?inbox["next-step"]:[];
  const inboxNextStepUser=inboxNextStep.some(message=>Boolean(message&&message.source&&message.source.kind==="user"));
  const queued=Array.isArray(input&&input.queue)?input.queue.length:0;
  const continuation=projections?projections.conversationContinuation:null;
  const plan=projections?projections.plan:null;
  let completion=null,assistantText="",userTexts=[];
  if(chatReady&&latestTurn&&latestTurn.status==="closed"&&latestTurn.end&&typeof latestTurn.end==="object"&&Number.isFinite(latestTurn.end.seq)){
      const reasonKind=latestTurn.end.data&&latestTurn.end.data.reason&&latestTurn.end.data.reason.kind;
      const order=chat.order, nodes=chat.nodes;
      if(Array.isArray(order)&&nodes&&typeof nodes.get==="function"){
        let foundAssistant=false;
        const lower=Math.max(0,order.length-320);
        for(let i=order.length-1;i>=lower;i--){
          const node=nextSuggestionMapGet(nodes,order[i]);
          if(!node||node.visibility==="hidden") continue;
          if(!foundAssistant&&node.kind==="assistant-step"&&node.data&&node.data.turn===lastTurn&&node.data.status==="settled"&&node.data.finalNode&&node.data.finalNode.interrupted!==true){
            const text=nextSuggestionReadVisibleText(node);
            if(text){assistantText=text;foundAssistant=true;}
          }
        }
        for(let i=order.length-1;i>=lower&&userTexts.length<4;i--){
          const node=nextSuggestionMapGet(nodes,order[i]);
          if(!node||node.visibility==="hidden") continue;
          if(node.kind==="user"||node.kind==="steering"){
            const text=nextSuggestionReadVisibleText(node);
            if(text)userTexts.push(text);
          }
        }
        userTexts.reverse();
      }
      completion={key:lastTurn+":"+latestTurn.end.seq,turn:lastTurn,closedSeq:latestTurn.end.seq,normal:reasonKind==="completed",hasAssistantText:Boolean(assistantText)};
  }
  const statusKnown=Boolean(status&&typeof status==="object");
  return {
    sessionId:typeof sessionId==="string"?sessionId:null,
    visible:pageVisible===true,
    sessionValid,inputValid,chatReady,baselineReady,turnBoundaryKnown,turnBoundary,
    running:Boolean(session&&session.running),
    removed:Boolean(session&&session.removed),
    openState:session&&typeof session.openState==="string"?session.openState:"unknown",
    pendingSubmissionCount:Array.isArray(session&&session.pendingSubmissions)?session.pendingSubmissions.length:1,
    awaitingFirstTurn:session?Boolean(session.awaitingFirstTurn):true,
    blank:session?Boolean(session.blank):true,
    promptError:Boolean(session&&session.promptError),
    lastAgentError:Boolean(session&&session.lastAgentError),
    subagent:Boolean(session&&session.subagent),
    statusKnown,
    pendingInteraction:Boolean(statusKnown&&status.pendingInteraction),
    accessAllowed:promptAccess===true,
    input:input?{draft:typeof input.draft==="string"?input.draft:"\u0000",draftRev:Number.isFinite(input.draftRev)?input.draftRev:NaN,attachmentCount:Array.isArray(input.attachmentIds)?input.attachmentIds.length:1,phase:typeof input.phase==="string"?input.phase:"unknown",queueCount:queued}:null,
    planPending:Boolean(plan&&plan.pending===true),
    inboxNextTurn,inboxNextStepUser,continuationPending:continuation!==null&&continuation!==undefined,
    completion,ruleData:{todos:projections?projections.todos:null,assistantText,userTexts,fallbackLang:fallbackLang||"zh"},
  };
}

function useNextSuggestionPageVisible(React){
  const read=()=>{try{return typeof document!=="undefined"&&document.visibilityState==="visible";}catch(_){return false;}};
  const [visible,setVisible]=React.useState(read);
  React.useEffect(()=>{
    if(typeof document==="undefined"||typeof document.addEventListener!=="function") return undefined;
    const update=()=>setVisible(read());
    document.addEventListener("visibilitychange",update); update();
    return ()=>document.removeEventListener("visibilitychange",update);
  },[]);
  return visible;
}

function createNextSuggestion(React){
  const h=React.createElement;
  let diagnostics=Object.freeze({status:"idle",code:"NOT_MOUNTED",message:"下一步建议尚未挂载。",slot:NEXT_SUGGESTION_SLOT,id:NEXT_SUGGESTION_ID,order:NEXT_SUGGESTION_ORDER,registeredSlot:false,lastEvent:null,lastRule:null,acceptCount:0,ignoreCount:0});
  const setDiag=next=>{diagnostics=Object.freeze({...diagnostics,...next});};

  function NextSuggestionCore(props){
    const {sessionId,useSession,useSessionStatus,useAccess,useInput,useConversation,useProjection,inputActions,report}=props;
    const session=useSession(snapshot=>snapshot);
    const input=useInput(snapshot=>snapshot);
    const chat=useConversation(snapshot=>snapshot&&snapshot.views&&typeof snapshot.views.get==="function"?snapshot.views.get("chat"):undefined);
    const turnBoundary=useProjection("turnBoundary");
    const todos=useProjection("todos");
    const inbox=useProjection("inbox");
    const plan=useProjection("plan");
    const continuation=useProjection("conversationContinuation");
    const status=useSessionStatus(map=>nextSuggestionMapGet(map,sessionId));
    const promptAccess=useAccess("session/prompt");
    const pageVisible=useNextSuggestionPageVisible(React);
    const obs=nextSuggestionObserve({sessionId,session,input,chat,pageVisible,status,promptAccess,projections:{turnBoundary,todos,inbox,plan,conversationContinuation:continuation},fallbackLang:nextSuggestionUiLang()});
    const stateRef=React.useRef(null),obsRef=React.useRef(null);
    const [,forceTick]=React.useState(0);
    if(!stateRef.current||stateRef.current.sessionId!==obs.sessionId) stateRef.current=nextSuggestionInitialState(obs);
    else stateRef.current=nextSuggestionReduce(stateRef.current,obs);
    obsRef.current=obs;
    const candidate=nextSuggestionVisibleCandidate(stateRef.current,obs);
    const rerender=()=>forceTick(value=>value+1);
    const accept=event=>{
      if(!nextSuggestionTrustedEvent(event)) return;
      const state=stateRef.current;
      if(!nextSuggestionCandidateValid(state,obsRef.current)||!state.candidate) return;
      const suggestion=state.candidate;
      const result=nextSuggestionAcceptWithActions(suggestion,inputActions);
      if(!result.ok) return;
      stateRef.current=nextSuggestionAcceptState(state,suggestion.key);
      if(typeof report==="function"){ try{report({kind:"accepted",rule:suggestion.rule});}catch(_){} }
      rerender();
    };
    const ignore=event=>{
      if(!nextSuggestionTrustedEvent(event)) return;
      const state=stateRef.current;
      if(!nextSuggestionCandidateValid(state,obsRef.current)||!state.candidate) return;
      const suggestion=state.candidate;
      stateRef.current=nextSuggestionDismissState(state,suggestion.key);
      if(typeof report==="function"){ try{report({kind:"ignored",rule:suggestion.rule});}catch(_){} }
      rerender();
    };
    // DEV-064 coexist fix: in an active conversation the public input.dock can be wider than the centered visible composer card. Measure only the public accessible textbox (read-only) and keep this own root aligned to the same visible width as the official card; hero behavior is unchanged. No private official DOM/classes are read.
    const rootRef=React.useRef(null);
    React.useEffect(()=>{
      if(!candidate||typeof document==="undefined") return undefined;
      const el=rootRef.current;if(!el)return undefined;
      let observer=null;
      const align=()=>{try{const editor=document.querySelector('[contenteditable="true"][role="textbox"]');if(!editor||!el.isConnected)return;const width=Math.min(window.innerWidth-16,Math.max(240,Math.round(editor.getBoundingClientRect().width+4)));if(el.style.width!==width+"px")el.style.width=width+"px";}catch(_){}};
      align();
      if(typeof ResizeObserver==="function"){observer=new ResizeObserver(align);const editor=document.querySelector('[contenteditable="true"][role="textbox"]');if(editor)observer.observe(editor);}
      window.addEventListener("resize",align);
      return ()=>{window.removeEventListener("resize",align);if(observer)observer.disconnect();};
    }, [candidate?candidate.key:null]);
    if(!candidate) return null;
    const uiText=NEXT_SUGGESTION_UI_TEXT[nextSuggestionUiLang()]||NEXT_SUGGESTION_UI_TEXT.zh;
    const basis=uiText.basis[candidate.rule]||"";
    return h("section",{ref:rootRef,className:"lv-na","data-omni-next-action":"root","data-rule":candidate.rule,"aria-label":uiText.region},
      h("div",{className:"lv-na-copy"},
        h("div",{className:"lv-na-head"},h("span",{className:"lv-na-title"},uiText.title),h("span",{className:"lv-na-sep","aria-hidden":"true"},"·"),h("span",{className:"lv-na-badge"},uiText.badge),basis?h("span",{className:"lv-na-sep","aria-hidden":"true"},"·"):null,basis?h("span",{className:"lv-na-basis"},basis):null),
        h("p",{className:"lv-na-text"},candidate.text)
      ),
      h("div",{className:"lv-na-actions"},
        h("button",{type:"button",className:"lv-na-ignore","data-lv-na-action":"ignore",onClick:ignore},uiText.ignore),
        h("button",{type:"button",className:"lv-na-fill","data-lv-na-action":"fill",onClick:accept},uiText.fill)
      )
    );
  }

  function NextSuggestionRuntime(props){
    const {sessionId,useSession,useSessionStatus,useAccess,useInput,useConversation,useProjection,inputActions,report}=props;
    const hooksAvailable=typeof sessionId==="string"&&sessionId.length>0&&typeof useSession==="function"&&typeof useSessionStatus==="function"&&typeof useAccess==="function"&&typeof useInput==="function"&&typeof useConversation==="function"&&typeof useProjection==="function"&&inputActions&&typeof inputActions.captureInsertion==="function"&&typeof inputActions.insertText==="function";
    if(!hooksAvailable) return null;
    return h(NextSuggestionCore,{...props,report});
  }

  function NextSuggestionDock(props){
    const preference=React.useSyncExternalStore(nextSuggestionPreferences.subscribe,nextSuggestionPreferences.getSnapshot);
    if(!preference.enabled) return null;
    return h(NextSuggestionRuntime,{...props,key:String(props.sessionId||"")});
  }

  function report(event){
    if(!event) return;
    if(event.kind==="accepted") setDiag({lastEvent:"accepted",lastRule:event.rule||null,acceptCount:diagnostics.acceptCount+1});
    else if(event.kind==="ignored") setDiag({lastEvent:"ignored",lastRule:event.rule||null,ignoreCount:diagnostics.ignoreCount+1});
  }

  function mount(ctx){
    if(diagnostics.status==="active") return ()=>{};
    const setup=()=>{
      let disposed=false, style=null, slotDisposer=null;
      const cleanup=()=>{
        if(disposed) return; disposed=true;
        try { if(typeof slotDisposer==="function") slotDisposer(); else if(slotDisposer&&typeof slotDisposer.dispose==="function") slotDisposer.dispose(); } catch(_) {}
        slotDisposer=null;
        if(style){ try{style.remove();}catch(_){} style=null; }
        if(diagnostics.status==="active") setDiag({status:"disposed",code:"DISPOSED",message:"下一步建议已释放；不残留样式、监听或 DOM。",registeredSlot:false});
      };
      try {
        if(typeof document!=="undefined"&&document.head&&typeof document.createElement==="function"){
          try { if(typeof document.querySelectorAll==="function"){ for(const old of document.querySelectorAll('style[data-lv-next-action-style="true"]')){ try{old.remove();}catch(_){} } } } catch(_) {}
          style=document.createElement("style");
          if(style.dataset) style.dataset.lvNextActionStyle="true";
          if(typeof style.setAttribute==="function") style.setAttribute("data-lv-next-action-style","true");
          style.textContent=NEXT_SUGGESTION_CSS;
          document.head.append(style);
        }
      } catch(_) { style=null; }
      if(!ctx||!ctx.slots||typeof ctx.slots.inject!=="function"||typeof ctx.slots.register!=="function"){
        setDiag({status:"disabled",code:"SLOTS_UNAVAILABLE",message:"官方公开插槽不可用；下一步建议保持静默，其他功能不受影响。",registeredSlot:false});
        cleanup();
        return cleanup;
      }
      try {
        slotDisposer=ctx.slots.inject(NEXT_SUGGESTION_SLOT,()=>ctx.slots.register({name:NEXT_SUGGESTION_SLOT,id:NEXT_SUGGESTION_ID,order:NEXT_SUGGESTION_ORDER,registrant:"@lanverse/dsh-omni"},props=>h(NextSuggestionDock,{...props,report})));
        setDiag({status:"active",code:"REGISTERED",message:"下一步建议已通过官方 conversation.input.dock 公开插槽注册；仅规则、只填草稿、不发送、无模型调用。",registeredSlot:true});
      } catch(error){
        setDiag({status:"disabled",code:"SLOT_REGISTRATION_FAILED",message:"下一步建议插槽注册失败，保持静默；其他功能不受影响。",registeredSlot:false,detail:String(error&&error.name||"Error")});
        cleanup();
      }
      return cleanup;
    };
    if(ctx&&typeof ctx.effect==="function") return ctx.effect(setup,"lanverse-omni: next suggestion");
    return setup();
  }

  return {
    mount,id:NEXT_SUGGESTION_ID,slot:NEXT_SUGGESTION_SLOT,order:NEXT_SUGGESTION_ORDER,
    preferences:nextSuggestionPreferences,derive:deriveNextSuggestion,extractNextStep:nextSuggestionExtractNextStep,
    hasSensitiveText:nextSuggestionHasSensitiveText,
    getDiagnostics:()=>({...diagnostics,enabled:nextSuggestionPreferences.getSnapshot().enabled,effectiveStatus:!nextSuggestionPreferences.getSnapshot().enabled?"disabled-by-user":diagnostics.status}),
  };
}
