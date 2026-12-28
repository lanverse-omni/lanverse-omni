/* Lanverse Omni · Omni 小鲸鱼 (0.16.1)
 * Original pet companion: own preferences, read-only state bridge, bubble copy and scheduling.
 * No host DOM reads, no model calls, no reference-plugin assets/code/storage keys.
 * This file is concatenated into client.js by scripts/build.mjs; it loads no third-party runtime.
 */
const OMNI_WHALE_PREF_KEY = "lanverse-omni.whale.v1";
const OMNI_WHALE_PREF_VERSION = 2;
const OMNI_WHALE_ANCHORS = Object.freeze(["rb", "lb", "rt", "lt"]);
const OMNI_WHALE_SIZES = Object.freeze([128, 150, 176]);
const OMNI_WHALE_LEGACY_SIZE_MAP = Object.freeze({ 96: 128, 115: 150, 128: 176 });
const OMNI_WHALE_TIMING = Object.freeze({
  initialIdleMinMs: 5000,
  initialIdleMaxMs: 8000,
  idleMinMs: 9000,
  idleMaxMs: 14000,
  autoHideMs: 6000,
});
const OMNI_WHALE_DEFAULT_PREFS = Object.freeze({ anchor: "rb", size: 150, paused: false });

function omniWhaleSafePrefs(raw) {
  const out = { ...OMNI_WHALE_DEFAULT_PREFS };
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  const legacy = raw.version === 1, current = raw.version === OMNI_WHALE_PREF_VERSION;
  if (!legacy && !current) return out;
  if (OMNI_WHALE_ANCHORS.includes(raw.anchor)) out.anchor = raw.anchor;
  if (legacy) { if (Object.prototype.hasOwnProperty.call(OMNI_WHALE_LEGACY_SIZE_MAP, raw.size)) out.size = OMNI_WHALE_LEGACY_SIZE_MAP[raw.size]; }
  else if (OMNI_WHALE_SIZES.includes(raw.size)) out.size = raw.size;
  if (typeof raw.paused === "boolean") out.paused = raw.paused;
  return out;
}
function createOmniWhalePreferenceStore(storage) {
  const defaultStorage = () => (typeof window !== "undefined" ? window.localStorage : null);
  const bag = typeof storage === "function" ? storage : defaultStorage;
  let current = { ...OMNI_WHALE_DEFAULT_PREFS };
  let temporary = false;
  let error = null;
  const listeners = new Set();
  try {
    const host = bag();
    if (!host || typeof host.getItem !== "function") throw new Error("storage-unavailable");
    const raw = host.getItem(OMNI_WHALE_PREF_KEY);
    if (raw !== null && raw !== undefined) {
      let parsed;
      try { parsed = JSON.parse(raw); } catch (_) { parsed = null; error = "corrupt"; }
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && (parsed.version === 1 || parsed.version === OMNI_WHALE_PREF_VERSION)) current = omniWhaleSafePrefs(parsed);
      else if (!error) error = "corrupt";
    }
  } catch (_) {
    temporary = true;
    error = "read";
    current = { ...OMNI_WHALE_DEFAULT_PREFS };
  }
  let snapshot = Object.freeze({ ...current, temporary, error });
  const notify = () => { for (const fn of [...listeners]) { try { fn(); } catch (_) {} } };
  const store = {
    getSnapshot: () => snapshot,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    set(patch) {
      const next = { ...current };
      if (patch && typeof patch === "object") {
        if (OMNI_WHALE_ANCHORS.includes(patch.anchor)) next.anchor = patch.anchor;
        if (OMNI_WHALE_SIZES.includes(patch.size)) next.size = patch.size;
        if (typeof patch.paused === "boolean") next.paused = patch.paused;
      }
      let persisted = false;
      try {
        const host = bag();
        if (!host || typeof host.setItem !== "function") throw new Error("storage-unavailable");
        host.setItem(OMNI_WHALE_PREF_KEY, JSON.stringify({ version: OMNI_WHALE_PREF_VERSION, ...next }));
        persisted = true;
        temporary = false;
        error = null;
      } catch (_) {
        temporary = true;
        error = "write";
      }
      current = next;
      snapshot = Object.freeze({ ...current, temporary, error });
      notify();
      return { ok: true, persisted, value: snapshot };
    },
  };
  return store;
}

const omniWhalePreferences = createOmniWhalePreferenceStore();

/* Read-only state bus. Existing Omni modules publish small, already-derived summaries here;
 * the whale NEVER reads trajectories, hidden reasoning, raw message text or another plugin's DOM. */
/* DEV-093 rev5: Omni-owned bounded settlement snapshots. Only derived usage/cost metadata is stored here; no prompts, keys, tokens(credentials) or raw account data. Local price book/history keys are never touched. */
const OMNI_USAGE_SETTLEMENT_KEY = "lanverse-omni:usage:settlements:v1";
const OMNI_USAGE_SETTLEMENT_SCHEMA = "lanverse-omni.usage.settlement.v1";
const OMNI_USAGE_SETTLEMENT_MAX = 200;
function omniUsageSettlementEstimate(est) {
  if (!est || typeof est !== "object") return null;
  const copy = obj => obj && typeof obj === "object" ? { ...obj } : null;
  return { requests: Number(est.requests) || 0, settled: Number(est.settled) || 0, known: Number(est.known) || 0, pending: Number(est.pending) || 0, invalid: Number(est.invalid) || 0, priced: Number(est.priced) || 0, unpriced: Number(est.unpriced) || 0, costText: typeof est.costText === "string" ? est.costText : null, currencies: (Array.isArray(est.currencies) ? est.currencies : []).map(item => ({ currency: String(item.currency || ""), amount: String(item.amount || ""), text: String(item.text || ""), requests: Number(item.requests) || 0, tokens: String(item.tokens || "0") })), partial: Boolean(est.partial), complete: Boolean(est.complete), officialPriced: Number(est.officialPriced) || 0, localPriced: Number(est.localPriced) || 0, officialFreshRequests: Number(est.officialFreshRequests) || 0, officialStaleRequests: Number(est.officialStaleRequests) || 0, officialScheduleLabels: [...(Array.isArray(est.officialScheduleLabels) ? est.officialScheduleLabels : [])], officialUnmatched: [...(Array.isArray(est.officialUnmatched) ? est.officialUnmatched : [])], pricingBasis: typeof est.pricingBasis === "string" ? est.pricingBasis : "none", officialPricing: copy(est.officialPricing) };
}
function omniUsageSettlementRecord(event) {
  const e = event && typeof event === "object" ? event : {}, est = omniUsageSettlementEstimate(e.estimate), cny = est && est.currencies.find(item => item.currency === "CNY");
  const official = est && est.officialPricing ? { sha256: est.officialPricing.sha256 || null, fetchedAt: est.officialPricing.fetchedAt ?? null, sourceUrl: est.officialPricing.sourceUrl || null, parserVersion: est.officialPricing.parserVersion ?? null, status: est.officialPricing.status || null, schedule: [...(est.officialScheduleLabels || [])] } : null;
  return { schema: OMNI_USAGE_SETTLEMENT_SCHEMA, version: 1, eventId: String(e.id || ""), sessionId: typeof e.sessionId === "string" ? e.sessionId : null, turn: Number.isInteger(e.turn) ? e.turn : null, request: { requests: Number(e.requests) || 0, known: Number(e.known) || 0, pending: Number(e.pending) || 0, invalid: Number(e.invalid) || 0 }, tokens: { value: typeof e.tokens === "string" && /^[0-9]+$/.test(e.tokens) ? e.tokens : null, text: typeof e.tokensText === "string" ? e.tokensText : null }, settledAt: Number.isFinite(e.at) ? e.at : null, cost: { currency: cny ? "CNY" : null, amount: cny ? cny.text : null, unknown: !cny, estimate: est }, priceSnapshot: official };
}
function omniUsageSettlementsRead(storage = () => globalThis.localStorage) {
  try { const bag = storage(), raw = bag && typeof bag.getItem === "function" ? bag.getItem(OMNI_USAGE_SETTLEMENT_KEY) : null; if (!raw) return []; const parsed = JSON.parse(raw); if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.records)) return []; return parsed.records.filter(item => item && item.schema === OMNI_USAGE_SETTLEMENT_SCHEMA && typeof item.eventId === "string" && item.cost && item.cost.estimate); } catch (_) { return []; }
}
function omniUsageSettlementSave(event, storage = () => globalThis.localStorage) {
  const record = omniUsageSettlementRecord(event), existing = omniUsageSettlementsRead(storage).find(item => item.eventId === record.eventId);
  if (existing) return existing;
  const next = [...omniUsageSettlementsRead(storage), record].slice(-OMNI_USAGE_SETTLEMENT_MAX);
  try { const bag = storage(); if (bag && typeof bag.setItem === "function") bag.setItem(OMNI_USAGE_SETTLEMENT_KEY, JSON.stringify({ version: 1, records: next })); } catch (_) {}
  return record;
}
function omniUsageSettlementClear(storage = () => globalThis.localStorage) { try { const bag = storage(); if (bag && typeof bag.removeItem === "function") bag.removeItem(OMNI_USAGE_SETTLEMENT_KEY); } catch (_) {} }
function omniUsageSettlementEvent(record) {
  if (!record || record.schema !== OMNI_USAGE_SETTLEMENT_SCHEMA || !record.cost || !record.cost.estimate) return null;
  return Object.freeze({ id: record.eventId, sessionId: record.sessionId, turn: record.turn, at: record.settledAt, tokensText: record.tokens && record.tokens.text, tokens: record.tokens && record.tokens.value, known: record.request?.known || 0, requests: record.request?.requests || 0, pending: record.request?.pending || 0, invalid: record.request?.invalid || 0, estimate: Object.freeze(omniUsageSettlementEstimate(record.cost.estimate)) });
}
function createOmniWhaleBridge() {
  const listeners = new Set();
  let snapshot = Object.freeze({ activeSessionId: null, usage: null, balance: null, consumption: null });
  let activeOwner = null;
  const usageOwner = { token: null, ready: false, baselineClosedTurn: null, pendingCloseTurn: null, emitted: new Set() };
  let balanceOwner = null;
  let eventSeq = 0, released = false;
  const notify = () => { for (const fn of [...listeners]) { try { fn(); } catch (_) {} } };
  const commit = patch => {
    let changed = false;
    for (const key of Object.keys(patch)) if (!Object.is(snapshot[key], patch[key])) { changed = true; break; }
    if (!changed) return;
    snapshot = Object.freeze({ ...snapshot, ...patch });
    notify();
  };
  const resetUsageOwner = token => { usageOwner.token = token || null; usageOwner.ready = false; usageOwner.baselineClosedTurn = null; usageOwner.pendingCloseTurn = null; usageOwner.emitted = new Set(); };
  function consumedEvent(data) {
    const r = data && data.round ? data.round : {};
    const event = Object.freeze({
      id: "whale-turn-" + (++eventSeq) + "-" + String(data.sessionId || "session") + "-" + String(data.turn),
      sessionId: data.sessionId || null, turn: data.turn, at: Date.now(),
      tokensText: r.tokensText ?? null, tokens: r.tokens ?? null, known: r.known ?? 0, requests: r.requests ?? 0, pending: r.pending ?? 0, invalid: r.invalid ?? 0,
      estimate: r.estimate && typeof r.estimate === "object" ? Object.freeze({ ...r.estimate }) : null,
    });
    try { omniUsageSettlementSave(event); } catch (_) {}
    return event;
  }
  return {
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    getSnapshot: () => snapshot,
    release() { released = true; listeners.clear(); },
    setActiveSession(sessionId, token) {
      if (released || typeof sessionId !== "string" || !sessionId) return;
      const owner = token || activeOwner || Symbol("active");
      if (activeOwner !== owner || snapshot.activeSessionId !== sessionId) { activeOwner = owner; resetUsageOwner(null); commit({ activeSessionId: sessionId, usage: null, consumption: null }); }
    },
    clearActiveSession(token) {
      if (released || token && token !== activeOwner) return;
      activeOwner = null; resetUsageOwner(null);
      commit({ activeSessionId: null, usage: null, consumption: null });
    },
    publishUsage(token, data) {
      if (released || !token || !data || typeof data !== "object") return;
      // DEV-093 rev5: only the currently active window token/session may write this window's usage/consumption. Late parallel-window updates are dropped, never cross-window.
      if (token !== activeOwner) return;
      if (snapshot.activeSessionId && typeof data.sessionId === "string" && data.sessionId && data.sessionId !== snapshot.activeSessionId) return;
      let consumption = snapshot.consumption;
      if (usageOwner.token !== token) resetUsageOwner(token);
      if (data.status === "ready") {
        if (!usageOwner.ready) {
          usageOwner.ready = true;
          usageOwner.baselineClosedTurn = data.turnClosed && Number.isInteger(data.turn) ? data.turn : null;
        } else if (data.turnClosed && Number.isInteger(data.turn) && data.turn !== usageOwner.baselineClosedTurn && !usageOwner.emitted.has(data.turn)) {
          if (usageOwner.pendingCloseTurn === null) usageOwner.pendingCloseTurn = data.turn;
        }
        if (usageOwner.pendingCloseTurn !== null) {
          const pending = usageOwner.pendingCloseTurn;
          if (Number.isInteger(data.turn) && data.turn !== pending) usageOwner.pendingCloseTurn = null;
          else if (data.turnClosed && data.turn === pending && data.round && data.round.known > 0 && data.round.requests > 0) {
            const event = consumedEvent(data);
            usageOwner.emitted.add(pending);
            usageOwner.pendingCloseTurn = null;
            consumption = event;
            commit({ consumption });
          }
        }
      } else {
        usageOwner.ready = false;
        usageOwner.pendingCloseTurn = null;
      }
      commit({ usage: Object.freeze({ ...data }) });
    },
    clearUsage(token, reason) {
      if (released || token !== activeOwner || usageOwner.token !== token) return;
      resetUsageOwner(null);
      commit({ usage: reason ? Object.freeze({ status: "unavailable", reason }) : null });
    },
    ackConsumption(id) {
      if (released || !id || !snapshot.consumption || snapshot.consumption.id !== id) return;
      commit({ consumption: null });
    },
    publishBalance(token, data) {
      if (released || !token || !data || typeof data !== "object") return;
      const clean = list => (Array.isArray(list) ? list : []).filter(w => w && typeof w.display === "string" && w.display).map(w => Object.freeze({ currency: String(w.currency || ""), display: w.display }));
      balanceOwner = token;
      commit({ balance: Object.freeze({ status: data.status === "stale" ? "stale" : "valid", wallets: Object.freeze(clean(data.wallets)), bonusWallets: Object.freeze(clean(data.bonusWallets)), fetchedAt: Number.isFinite(data.fetchedAt) ? data.fetchedAt : null }) });
    },
    clearBalance(token) {
      if (released || token && balanceOwner !== token) return;
      balanceOwner = null;
      commit({ balance: null });
    },
  };
}
const omniWhaleBridge = createOmniWhaleBridge();

/* ---------------- Bubble copy: real tokens, local cost estimates when priced, official balance when available. ---------------- */
const OMNI_WHALE_TAGS = Object.freeze({
  zh: { usage: "本轮", cost: "费用", total: "累计", balance: "余额", consumption: "收工" },
  en: { usage: "Turn", cost: "Cost", total: "Total", balance: "Balance", consumption: "Wrapped" },
});
function omniWhaleZh(lang) { return !lang || String(lang).toLowerCase().startsWith("zh"); }
function omniWhaleSay(lang, zh, en) { return omniWhaleZh(lang) ? zh : en; }

function omniWhaleDescribeUsage(usage, lang) {
  if (!usage || usage.status !== "ready") return null;
  const r = usage.round || {};
  const tokens = typeof r.tokensText === "string" && r.tokensText && r.known ? r.tokensText : null;
  if (!tokens) return null;
  if (!usage.turnClosed) return omniWhaleSay(lang, "本轮已用 " + tokens + " tokens。", "This turn: " + tokens + " tokens so far.");
  if (Number(r.pending) > 0) return omniWhaleSay(lang, "本轮已记 " + tokens + " tokens，仍在结算。", "This turn: " + tokens + " tokens recorded; still settling.");
  return omniWhaleSay(lang, "本轮用了 " + tokens + " tokens。", "This turn used " + tokens + " tokens.");
}

/* One short, separate local price estimate. Unknown or incomplete cost is simply omitted from the periodic rotation. */
function omniWhaleDescribeCost(usage, lang) {
  if (!usage || usage.status !== "ready") return null;
  const r = usage.round || {}, est = r.estimate && typeof r.estimate === "object" ? r.estimate : null;
  if (!est || !r.known || !(typeof r.tokensText === "string" && r.tokensText)) return null;
  const price = est.priced > 0 && typeof est.costText === "string" && est.costText ? est.costText : null;
  if (!price) return null;
  return omniWhaleSay(lang, "本轮估算约 " + price + "（非账单）。", "Estimated this turn: " + price + " (not a bill).");
}


/* DEV-091: exact fixed-point equivalent of the official AccountSection formatBalance(amount, CNY ? '¥' : '$').
 * No Number/Big floating point or rounding of raw balance values: positive balances truncate (roundDown) to cents;
 * negative magnitudes use the official toFixed(2) half-up branch; zero and sub-cent sentinels stay literal. */
function omniOfficialFormatBalance(amount, symbol) {
  const original = String(amount ?? "").trim();
  const raw = original.replace(/,/g, "");
  const m = /^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d+))?$/.exec(raw);
  if (!m) return original;
  const sign = m[1] === "-" ? -1 : 1, intPart = m[2] ?? "", fracInput = m[3] ?? m[4] ?? "", expText = m[5] ?? "0";
  const exp = Number(expText);
  if (!Number.isFinite(exp) || Math.abs(exp) > 10000) return original;
  const digits = intPart + fracInput, point = intPart.length + exp;
  let whole, fraction;
  if (point <= 0) { whole = "0"; fraction = "0".repeat(-point) + digits; }
  else if (point >= digits.length) { whole = digits + "0".repeat(point - digits.length); fraction = ""; }
  else { whole = digits.slice(0, point); fraction = digits.slice(point); }
  whole = whole.replace(/^0+(?=\d)/, "") || "0";
  if (!/[1-9]/.test(digits)) return symbol + "0.00";
  const cents = (fraction + "00").slice(0, 2);
  const belowCent = whole === "0" && cents === "00";
  if (sign < 0) {
    if (belowCent) return "-" + symbol + "0.01";
    const third = fraction.charAt(2) || "0";
    let scaled = BigInt(whole) * 100n + BigInt(cents);
    if (third >= "5") scaled += 1n;
    const fixed = scaled.toString().padStart(3, "0");
    return "-" + symbol + omniOfficialGroupDigits(fixed.slice(0, -2)) + "." + fixed.slice(-2);
  }
  if (belowCent) return "<" + symbol + "0.01";
  return symbol + omniOfficialGroupDigits(whole) + "." + cents;
}
function omniOfficialGroupDigits(integer) { return String(integer).replace(/^0+(?=\d)/, "").replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
function omniWhaleBalanceCurrencySymbol(currency) { return String(currency || "").trim().toUpperCase() === "CNY" ? "¥" : "$"; }
/* The bridge carries only already-derived display strings. Normalize them through the same fixed-point formatter so
 * synthetic/legacy raw-looking display fixtures and official derived values share one badge/ARIA/spoken/stale result. */
function omniWhaleFormatBalanceDisplay(display, currency) {
  const symbol = omniWhaleBalanceCurrencySymbol(currency);
  let value = String(display ?? "").trim();
  if (/^<[¥$]0\.01$/.test(value)) return "<" + symbol + "0.01";
  let negative = value.startsWith("-");
  if (negative) value = value.slice(1);
  value = value.replace(/^(?:US\$|USD\s*|[¥$￥])\s*/, "").replace(/\s*[A-Z]{3}$/, "");
  if (negative) value = "-" + value;
  return omniOfficialFormatBalance(value, symbol);
}

/* The badge and periodic balance message both use only one primary official wallet value. Bonus/extra wallets are never stacked here. */
function omniWhalePrimaryBalance(balance) {
  if (!balance || (balance.status !== "valid" && balance.status !== "stale")) return null;
  const first = list => (Array.isArray(list) ? list : []).find(w => w && typeof w.display === "string" && w.display);
  const main = first(balance.wallets), extra = first(balance.bonusWallets), chosen = main || extra;
  if (!chosen) return null;
  const currency = typeof chosen.currency === "string" ? chosen.currency : "";
  const display = omniWhaleFormatBalanceDisplay(chosen.display, currency);
  return Object.freeze({ currency, display, status: balance.status === "stale" ? "stale" : "valid", source: main ? "wallet" : "bonus" });
}

function omniWhaleBalanceBadge(balance, lang) {
  const p = omniWhalePrimaryBalance(balance);
  if (!p) { const label = omniWhaleSay(lang, "余额", "Balance"); return Object.freeze({ status: "unavailable", stale: false, label, value: "—", suffix: "", text: label + " —" }); }
  const stale = p.status === "stale", label = stale ? omniWhaleSay(lang, "上次余额", "Last balance") : omniWhaleSay(lang, "当前余额", "Current balance");
  return Object.freeze({ status: stale ? "stale" : "valid", stale, label, value: p.display, suffix: "", text: label + " " + p.display, currency: p.currency, source: p.source });
}

/* Big blue-white plaque amount sizing: normal values stay 30–28px when the plaque has full width; longer official decimals step down
 * for the actual available inner width, and extreme values wrap inside the composer-height panel without losing key digits. */
function omniWhaleBalanceAmountFont(value, panelWidth) {
  const n = Array.from(String(value ?? "")).length, width = Number.isFinite(Number(panelWidth)) && Number(panelWidth) > 0 ? Number(panelWidth) : 248, inner = width - 46;
  const wide = width >= 220;
  const base = wide ? (n <= 9 ? 32 : n <= 12 ? 28 : n <= 14 ? 26 : n <= 18 ? 22 : n <= 24 ? 18 : n <= 36 ? 14 : 12) : (n <= 9 ? 29 : n <= 12 ? 25 : n <= 14 ? 23 : n <= 18 ? 20 : n <= 24 ? 16 : n <= 36 ? 13 : 11);
  const fit = Math.floor(inner / Math.max(1, n) / 0.60);
  return Math.max(10, Math.min(base, fit));
}

function omniWhaleDescribeBalance(balance, lang) {
  const p = omniWhalePrimaryBalance(balance);
  if (!p) return null;
  if (p.status === "stale") return omniWhaleSay(lang, "余额上次读到 " + p.display + "，可能已变化。", "Last balance: " + p.display + " — it may have changed.");
  return omniWhaleSay(lang, "当前官方余额 " + p.display + "。", "Current official balance: " + p.display + ".");
}

/* One concise turn-end sentence. Pending/invalid bookkeeping is left to the accounting surfaces, never stacked into the bubble. */
function omniWhaleDescribeConsumption(event, lang) {
  if (!event || typeof event.tokensText !== "string" || !event.tokensText) return null;
  return omniWhaleSay(lang, "本轮收工，用了 " + event.tokensText + " tokens。", "Turn wrapped: " + event.tokensText + " tokens.");
}

/* DEV-085 unified report panel: only two topics exist on the sole blue-white surface — current official balance and this turn's real token count. */
/* DEV-091: local-price cost is derived only from the existing usage round estimate. Explicit CNY appears only when
 * all known settled requests are CNY-priced; partial priced data stays marked pending, and no price data never becomes ¥0.00. */
/* DEV-093 rev5: turn-complete layout adds the latest account-wide balance observation. It is read-only display metadata and never offsets or corrects this window's independent usage estimate. */
function omniWhaleGlobalBalanceLine(balance, lang) {
  const zh = omniWhaleZh(lang), p = omniWhalePrimaryBalance(balance);
  if (!p) return Object.freeze({ status: "unavailable", fetchedAt: null, text: zh ? "账户全局 暂无余额观测" : "Account-wide — no observation yet", aria: zh ? "账户全局余额暂无可用观测，尚未成功查询" : "Account-wide balance unavailable; no successful observation yet" });
  const fetchedAt = Number.isFinite(balance?.fetchedAt) && balance.fetchedAt >= 0 ? balance.fetchedAt : null;
  const iso = fetchedAt !== null ? new Date(fetchedAt).toISOString() : null, hhmm = iso ? iso.slice(11, 16) + "Z" : null, stale = p.status === "stale";
  return Object.freeze({ status: stale ? "stale" : "valid", fetchedAt, fetchedAtIso: iso, text: zh ? (stale ? "账户全局(上次) " : "账户全局 ") + p.display + " · " + (hhmm || "时间未知") : (stale ? "Account-wide (last) " : "Account-wide ") + p.display + " · " + (hhmm || "time unknown"), aria: zh ? "账户全局余额 " + p.display + (iso ? "，上次查询时间 " + iso : "，上次查询时间未知") + (stale ? "，上次查询可能已过期" : "") : "Account-wide balance " + p.display + (iso ? ", last queried " + iso : ", last queried time unknown") + (stale ? ", previous observation may be outdated" : "") });
}
function omniWhaleUsageCost(estimate, lang) {
  const zh = omniWhaleZh(lang);
  const officialPriced = estimate && typeof estimate === "object" ? Number(estimate.officialPriced) || 0 : 0;
  const localPriced = estimate && typeof estimate === "object" ? Number(estimate.localPriced) || 0 : 0;
  const official = officialPriced > 0, mixed = official && localPriced > 0;
  const meta = official && estimate.officialPricing && typeof estimate.officialPricing === "object" ? estimate.officialPricing : {};
  const stale = official && Number(estimate.officialStaleRequests) > 0;
  const timingUncertain = official && Number(estimate.officialTimingUncertainRequests) > 0;
  const fetchedIso = Number.isFinite(meta.fetchedAt) ? new Date(meta.fetchedAt).toISOString() : null;
  const fetchedShort = fetchedIso ? fetchedIso.slice(0, 16).replace("T", " ") : "时间未记录";
  const version = typeof meta.sha256 === "string" && meta.sha256 ? meta.sha256.slice(0, 12) : meta.parserVersion ? "parser-v" + meta.parserVersion : "未记录";
  const schedule = estimate && Array.isArray(estimate.officialScheduleLabels) && estimate.officialScheduleLabels.length ? estimate.officialScheduleLabels.join("/") : "官方时段";
  const note = !official ? null : zh ? ((mixed ? "部分" : "") + "按DeepSeek官方公开价估算（" + (stale ? "上次成功抓取 " : "抓取 ") + fetchedShort + " UTC；版本 " + version + "；" + schedule + (stale ? "；可能已过期/待核验" : "") + (timingUncertain ? "；峰界±5分钟内保守标时刻待核" : "") + "；按请求完成时间估算，官方页未明确计时口径；非法定账单；法定节假日未计入日历）") : ((mixed ? "partly " : "") + "estimated from DeepSeek public list price (" + (stale ? "last success " : "fetched ") + fetchedShort + " UTC; version " + version + "; " + schedule + (stale ? "; may be outdated / needs revalidation" : "") + (timingUncertain ? "; within 5 minutes of a boundary is conservatively marked time-needs-revalidation" : "") + "; estimated by request completion time because the official page does not specify the billing timestamp; not an official bill; statutory-holiday calendar not included)");
  const basis = official ? (stale ? (mixed ? "mixed-local-and-stale-official-deepseek" : "official-deepseek-public-stale") : (mixed ? "mixed-local-and-official-deepseek" : "official-deepseek-public")) : "local-price-book";
  const provenance = official ? { basis, note, fetchedAt: meta.fetchedAt ?? null, version, schedule, stale, timingUncertain, timingBasis: "completion-time-estimate", sourceUrl: typeof meta.sourceUrl === "string" ? meta.sourceUrl : null } : null;
  let numeric = null, onlyCny = false;
  if (estimate && typeof estimate === "object") {
    const structured = Array.isArray(estimate.currencies);
    if (structured) {
      const currencies = estimate.currencies, cny = currencies.find(item => item && item.currency === "CNY" && typeof item.text === "string" && item.text.trim());
      if (cny && Number(estimate.priced) > 0) numeric = cny.text.trim();
      onlyCny = currencies.length === 1 && Boolean(cny);
    } else if (typeof estimate.costText === "string" && /^(?:¥|< ¥)/.test(estimate.costText.trim()) && !estimate.costText.includes("+") && Number(estimate.priced) > 0) {
      numeric = estimate.costText.trim(); onlyCny = true;
    }
    const allKnownPriced = estimate.complete === true && Number(estimate.priced) > 0 && (estimate.known === undefined || Number(estimate.priced) === Number(estimate.known)) && Number(estimate.unpriced || 0) === 0 && Number(estimate.pending || 0) === 0 && Number(estimate.invalid || 0) === 0;
    if (numeric && onlyCny && allKnownPriced && !stale && !timingUncertain) {
      const aria = zh ? "约消耗人民币 " + numeric + (official ? "（" + note + "）" : "") : "estimated cost CNY " + numeric + (official ? " (" + note + ")" : "");
      const cost = { state: "valid", prefix: zh ? "约消耗" : "Estimated", value: numeric, suffix: null, text: (zh ? "约消耗 " : "Estimated ") + numeric, aria };
      if (official) Object.assign(cost, provenance);
      return Object.freeze(cost);
    }
    if (numeric) {
      const staleOnly = stale && allKnownPriced, timingOnly = !staleOnly && timingUncertain && allKnownPriced;
      const suffix = zh ? (staleOnly ? "价目待核" : timingOnly ? "时刻待核" : "部分待核价") : (staleOnly ? "price needs revalidation" : timingOnly ? "time needs revalidation" : "partly TBD");
      const text = zh ? (staleOnly ? "约 " + numeric + " · 价目待核" : timingOnly ? "约 " + numeric + " · 时刻待核" : "约 " + numeric + " · 部分待核价") : (staleOnly ? "~ " + numeric + " · price needs revalidation" : timingOnly ? "~ " + numeric + " · time needs revalidation" : "~ " + numeric + " · partly TBD");
      const aria = zh ? (staleOnly ? "按上次成功价目估算约 " + numeric + "，可能已过期，费用待核验" : timingOnly ? "按完成时间估算约 " + numeric + "，临近峰谷边界，时刻待核" : "已定价部分约消耗人民币 " + numeric + "，费用部分待核价") + (official ? "（" + note + "）" : "") : (staleOnly ? "estimated from last successful price " + numeric + "; may be outdated; needs revalidation" : timingOnly ? "estimated by completion time " + numeric + "; near a tariff boundary; time needs revalidation" : "priced portion estimated at CNY " + numeric + "; cost partly pending price check") + (official ? " (" + note + ")" : "");
      const cost = { state: "partial", prefix: zh ? "约" : "~", value: numeric, suffix, text, aria };
      if (official) Object.assign(cost, provenance);
      return Object.freeze(cost);
    }
  }
  return Object.freeze({ state: "pending", prefix: zh ? "费用" : "Cost", value: null, suffix: zh ? "待核价" : "price check pending", text: zh ? "费用 待核价" : "Cost price check pending", aria: zh ? "费用待核价" : "cost pending price check" });
}
function omniWhaleUsageBadge(source, lang) {
  if (!source || typeof source !== "object") return null;
  let tokens = null;
  if (source.round && typeof source.round === "object") {
    if (source.status !== "ready") return null;
    const r = source.round;
    if (typeof r.tokensText === "string" && r.tokensText && r.known) tokens = r.tokensText;
  } else if (typeof source.tokensText === "string" && source.tokensText) tokens = source.tokensText;
  if (!tokens) return null;
  const label = omniWhaleSay(lang, "本轮已用", "This turn used");
  const estimate = source.estimate && typeof source.estimate === "object" ? source.estimate : source.round && source.round.estimate && typeof source.round.estimate === "object" ? source.round.estimate : null;
  const cost = omniWhaleUsageCost(estimate, lang);
  const base = label + " " + tokens + " tokens";
  const aria = omniWhaleZh(lang) ? base + "，" + cost.aria : base + "; " + cost.aria + ".";
  return Object.freeze({ status: "valid", topic: "usage", label, number: tokens, unit: "tokens", value: tokens + " tokens", text: base, tokensText: tokens, cost, aria });
}

/* Size the big turn-token number against the actual panel width, reserving room for the smaller unit on the same line. Very long real counts may wrap by CSS inside the same fixed 100px glass panel, never clipped and never stacked with costs/totals. */
function omniWhaleTokensLayout(tokensText, panelWidth) {
  const n = Array.from(String(tokensText ?? "")).length, width = Number.isFinite(Number(panelWidth)) && Number(panelWidth) > 0 ? Number(panelWidth) : 248;
  // DEV-091 jelly typography: calibrated against real rc4/rc5 DOM widths in the new 24px-left/22px-right body.
  // The label/number/cost hierarchy keeps ordinary token counts and the unit on one line; extremely long real counts shrink first and may wrap only when even 10px cannot fit.
  const wide = width >= 220, unitFont = wide ? 14 : width >= 150 ? 10.3 : 10, gap = wide ? 4 : 3.2, inner = width - 46;
  const unitWidth = unitFont * 3.48, perChar = 0.568;
  const availableNumber = Math.max(24, inner - unitWidth - gap);
  const base = wide ? (n <= 9 ? 32 : n <= 12 ? 28 : n <= 16 ? 24 : n <= 21 ? 20 : 16) : (n <= 9 ? 23 : n <= 12 ? 20 : n <= 16 ? 17 : 14);
  const fit = Math.floor(availableNumber / Math.max(1, n) / perChar), numberFont = Math.max(10, Math.min(base, fit));
  const estimatedWidth = Math.ceil(n * perChar * numberFont + gap + unitWidth);
  return Object.freeze({ numberFont, unitFont, gap, estimatedWidth, inner, wraps: estimatedWidth > inner });
}

/* Sole automatic report feed for DEV-085+. Returns at most one item: an unacknowledged real turn completion (one-shot, immediate), or alternating even=balance / odd=turn-tokens when both exist. No cost, total, progress, greeting, placeholder or paged content can enter this feed. */
function buildOmniWhaleReport(state, options = {}) {
  const lang = options.lang || "zh", tags = omniWhaleZh(lang) ? OMNI_WHALE_TAGS.zh : OMNI_WHALE_TAGS.en;
  const usage = state && state.usage ? state.usage : null, balance = state && state.balance ? state.balance : null, event = state && state.consumption ? state.consumption : null;
  if (event && event.id !== options.acknowledgedConsumption) {
    const eb = omniWhaleUsageBadge(event, lang);
    if (eb) return [{ id: "usage:" + event.id, kind: "usage", topic: "usage", tag: tags.usage, text: eb.text, badge: eb, consumptionId: event.id, oneShot: true }];
  }
  const bb = omniWhaleBalanceBadge(balance, lang), bi = bb.status !== "unavailable" ? { id: "balance", kind: "balance", topic: "balance", tag: tags.balance, text: bb.text, badge: bb } : null;
  const ub = omniWhaleUsageBadge(usage, lang), ui = ub ? { id: "usage", kind: "usage", topic: "usage", tag: tags.usage, text: ub.text, badge: ub } : null;
  const tick = Number.isFinite(options.tick) ? Math.max(0, Math.floor(options.tick)) : 0;
  if (ui && (tick % 2 === 1 || !bi)) return [ui];
  if (bi) return [bi];
  return [];
}

/* DEV-088: a report may only be presented when it carries complete real content. This is the single admission gate for the transient comic bubble. */
function omniWhaleReportReady(item) {
  if (!item || !item.badge || typeof item.text !== "string" || !item.text.trim()) return false;
  const b = item.badge, text = typeof b.text === "string" ? b.text.trim() : "";
  if (!text || !b.label || !String(b.label).trim()) return false;
  if (item.kind === "balance") return (b.status === "valid" || b.status === "stale") && typeof b.value === "string" && b.value.trim() !== "" && b.value.trim() !== "—";
  if (item.kind === "usage") {
    const c = b.cost;
    if (!(typeof b.number === "string" && b.number.trim() !== "" && b.unit === "tokens" && /^[0-9][0-9,]*$/.test(b.number) && b.text === b.label + " " + b.number + " " + b.unit)) return false;
    if (!c || typeof c !== "object" || typeof c.text !== "string" || !c.text.trim() || typeof c.aria !== "string" || !c.aria.trim() || typeof c.prefix !== "string" || !c.prefix.trim()) return false;
    if (c.state === "pending") return c.value === null && typeof c.suffix === "string" && c.suffix.trim() !== "";
    if (c.state !== "valid" && c.state !== "partial") return false;
    if (!(typeof c.value === "string" && c.value.trim() !== "")) return false;
    if (c.state === "partial" && !(typeof c.suffix === "string" && c.suffix.trim() !== "")) return false;
    return c.text.includes(c.value);
  }
  return false;
}

/* Exactly one short item per periodic round. With a real balance available it takes every even round (at least every two rounds);
 * odd rounds rotate a concise usage or local cost sentence. An unacknowledged turn wrap-up is one one-shot item. No totals/pages. */
function buildOmniWhaleQueue(state, options = {}) {
  const lang = options.lang || "zh", tags = omniWhaleZh(lang) ? OMNI_WHALE_TAGS.zh : OMNI_WHALE_TAGS.en;
  const usage = state && state.usage ? state.usage : null, balance = state && state.balance ? state.balance : null;
  const event = state && state.consumption;
  if (event && event.id !== options.acknowledgedConsumption) {
    const text = omniWhaleDescribeConsumption(event, lang);
    if (text) return [{ id: event.id, kind: "consumption", tag: tags.consumption, text }];
  }
  const tick = Number.isFinite(options.tick) ? Math.max(0, Math.floor(options.tick)) : 0;
  const balanceText = omniWhaleDescribeBalance(balance, lang);
  const usageText = omniWhaleDescribeUsage(usage, lang), costText = omniWhaleDescribeCost(usage, lang);
  const usageItem = usageText ? { id: "usage", kind: "usage", tag: tags.usage, text: usageText } : null;
  const costItem = costText ? { id: "cost", kind: "cost", tag: tags.cost, text: costText } : null;
  const balanceItem = balanceText ? { id: "balance", kind: "balance", tag: tags.balance, text: balanceText } : null;
  // Real balance is the lead topic: the first periodic round (tick 0) and every second round after it. If an odd round has no real usage/cost content, balance fills it rather than showing placeholder chatter.
  if (balanceItem) {
    if (tick % 2 === 0) return [balanceItem];
    const alt = Math.floor(tick / 2);
    return [costItem && alt % 2 === 1 ? costItem : (usageItem || costItem || balanceItem)];
  }
  if (costItem && tick % 2 === 1) return [costItem];
  if (usageItem) return [usageItem];
  return [];

}

/* ---------------- Timer ownership: one timer at a time, pause preserves remaining time, dispose is final. ---------------- */
function createOmniWhaleScheduler(options = {}) {
  const clock = options.clock || { now: () => Date.now(), setTimeout: (fn, ms) => setTimeout(fn, ms), clearTimeout: id => clearTimeout(id) };
  const random = typeof options.random === "function" ? options.random : Math.random;
  const cfg = { ...OMNI_WHALE_TIMING, ...options };
  const onIdle = typeof options.onIdle === "function" ? options.onIdle : () => {};
  const onAutoHide = typeof options.onAutoHide === "function" ? options.onAutoHide : () => {};
  const enabled = options.enabled !== false;
  let allowed = options.allowed !== false;
  let hold = Boolean(options.hold);
  let disposed = false;
  let bubbleVisible = false;
  let dismissed = false;
  let firstIdle = true;
  let timer = null, timerKind = null, startedAt = 0;
  let idleRemaining = null, hideRemaining = null;
  const rand = (min, max) => Math.round(min + Math.max(0, Math.min(1, random())) * Math.max(0, max - min));
  const clear = () => { if (timer !== null) { try { clock.clearTimeout(timer); } catch (_) {} timer = null; timerKind = null; } };
  const pauseRunning = () => {
    if (timer === null) return;
    const elapsed = Math.max(0, clock.now() - startedAt);
    if (timerKind === "idle") idleRemaining = Math.max(0, (idleRemaining === null ? 0 : idleRemaining) - elapsed);
    else if (timerKind === "hide") hideRemaining = Math.max(0, (hideRemaining === null ? 0 : hideRemaining) - elapsed);
    clear();
  };
  function arm(kind, delay) {
    clear();
    timerKind = kind;
    startedAt = clock.now();
    timer = clock.setTimeout(fire, Math.max(0, delay));
  }
  function reconcile() {
    if (disposed || !enabled) return;
    if (!allowed || hold) { pauseRunning(); return; }
    if (timer !== null) return;
    if (bubbleVisible) {
      if (cfg.autoHideMs === null || cfg.autoHideMs === undefined) return;
      if (hideRemaining === null) hideRemaining = cfg.autoHideMs;
      arm("hide", hideRemaining);
      return;
    }
    if (dismissed) return;
    if (idleRemaining === null) {
      idleRemaining = firstIdle ? rand(cfg.initialIdleMinMs, cfg.initialIdleMaxMs) : rand(cfg.idleMinMs, cfg.idleMaxMs);
      firstIdle = false;
    }
    arm("idle", idleRemaining);
  }
  function fire() {
    const kind = timerKind;
    timer = null;
    timerKind = null;
    if (disposed) return;
    if (kind === "idle") {
      idleRemaining = null;
      if (!allowed || hold || bubbleVisible || dismissed) { reconcile(); return; }
      bubbleVisible = true;
      hideRemaining = cfg.autoHideMs === null || cfg.autoHideMs === undefined ? null : cfg.autoHideMs;
      try { onIdle(); } catch (_) {}
      reconcile();
    } else if (kind === "hide") {
      hideRemaining = null;
      if (!allowed || hold || !bubbleVisible) { reconcile(); return; }
      bubbleVisible = false;
      idleRemaining = null;
      try { onAutoHide(); } catch (_) {}
      reconcile();
    }
  }
  reconcile();
  return {
    setAllowed(next) { if (disposed) return; allowed = Boolean(next); reconcile(); },
    setHold(next) { if (disposed) return; hold = Boolean(next); reconcile(); },
    setBubble(visible) {
      if (disposed) return;
      if (bubbleVisible === Boolean(visible)) { if (visible) reconcile(); return; }
      bubbleVisible = Boolean(visible);
      idleRemaining = null;
      hideRemaining = bubbleVisible ? (cfg.autoHideMs === null || cfg.autoHideMs === undefined ? null : cfg.autoHideMs) : null;
      clear();
      if (bubbleVisible) firstIdle = false;
      else idleRemaining = null;
      reconcile();
    },
    touch() {
      if (disposed || !bubbleVisible) return;
      hideRemaining = cfg.autoHideMs === null || cfg.autoHideMs === undefined ? null : cfg.autoHideMs;
      if (timerKind === "hide") clear();
      reconcile();
    },
    dismiss() {
      if (disposed) return;
      dismissed = true;
      idleRemaining = null;
      if (timerKind === "idle") clear();
    },
    rearm() { if (disposed) return; dismissed = false; firstIdle = true; idleRemaining = null; reconcile(); },
    snapshot() { return { disposed, bubbleVisible, dismissed, timerKind, idleRemaining, hideRemaining, allowed, hold }; },
    dispose() { disposed = true; clear(); idleRemaining = null; hideRemaining = null; bubbleVisible = false; },
  };
}

