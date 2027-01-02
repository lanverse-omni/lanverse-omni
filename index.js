import Schema from '@deepseek-ai/schemastery';
import { inject as islandServices, mountTaskIsland } from './runtime/task-island/index.js';
import { mountCollab } from './runtime/collab/index.js';
import { mountMessages } from './runtime/messages/index.js';
import { mountHistory } from './runtime/history/index.js';
import { mountDeliveryCheck } from './runtime/delivery-check/index.js';
import { mountWorkshop } from './runtime/workshop/index.js';
import { mountWorklog } from './runtime/worklog/index.js';
import { mountMemoryRestore } from './runtime/memory-restore/index.js';
import { mountVision } from './runtime/vision/m0.js';
import { mountMemory } from './runtime/memory/index.js';
import { mountPreferences } from './preferences.js';
import { attachDeepSeekPricingHost } from './runtime/pricing/deepseek-pricing.js';
import { attachGlobalProgressRule } from './runtime/progress-rule/index.js';
import { mountProjectContinuity } from './runtime/continuity/index.js';
import { mountFileCheckpoints } from './runtime/checkpoints/index.js';
import { mountEventRules } from './runtime/event-rules/index.js';
import { mountUpdateCheck } from './runtime/update-check/index.js';

export const name = '@lanverse/dsh-omni';
// Memory routing authorizes against the official workspace registry. Declare it on this same Cordis fiber so the real Proxy permits access and waits for the stable service before activation.
export const inject = [...new Set([...islandServices, 'workspaceRegistry'])];
export const Config = Schema.object({
  showTitles: Schema.boolean().default(true).volatile(),
  refreshSeconds: Schema.union([2, 5, 10]).default(2).volatile(),
  // Pure display preferences. Cross-window messaging and structured collaboration are built-in capabilities:
  // they have no enable flag, no per-project grant map and no owner toggle. Unknown legacy raw keys are ignored.
});

export function apply(ctx, config) {
  const read = () => ({ showTitles:config.showTitles.get(), refreshSeconds:config.refreshSeconds.get() });
  mountPreferences(ctx, read);
  // DEV-094: additive plugin-owned global progress-report rule; equivalent existing user rules are no-op and HMR/dispose never removes it.
  attachGlobalProgressRule(ctx);
  // DEV-093: read-only Host broadcaster of official DeepSeek public list pricing (fixed official GET, traceable cache, no account/model calls).
  attachDeepSeekPricingHost(ctx);
  // DEV-112: read-only update check (fixed npm registry GET, in-memory cache/backoff, no install/restart; route is GET-only and owner-gated by the host).
  mountUpdateCheck(ctx);
  // DEV-114: deterministic same-workspace project work continuity; no extra model/network calls.
  mountProjectContinuity(ctx);
  // DEV-115: explicit user-invoked local file restore points; own private content-addressed repo, never automatic snapshots.
  mountFileCheckpoints(ctx);
  // DEV-116: explicit user-enabled event rules -> Omni inbox notification or pending-confirmation draft only. No automatic model/send/project write.
  mountEventRules(ctx);
  mountTaskIsland(ctx, read);
  // Vision M0 only uses public services: llm (capability lookup) and attachments (authorized bytes), plus public agent/pre-step.
  if (typeof ctx.inject === 'function') ctx.inject(['llm', 'attachments'], visionCtx => {
    if (typeof visionCtx.effect === 'function') visionCtx.effect(() => mountVision(visionCtx), 'lanverse-omni: local Apple Vision OCR M0');
    else mountVision(visionCtx);
  });
  // Independent project-memory ledger; explicit owner-only route, no model tools or prompt contribution.
  if (typeof ctx.connection?.fetch?.register === 'function') mountMemory(ctx);
  // Collaboration and lightweight messages are built-in profile-local capabilities whenever the host services exist.
  // Older hosts without these services keep Task Island and settings; installing/enabling the plugin needs no extra switch.
  if (typeof ctx.inject === 'function') ctx.inject(['tools', 'sessionController', 'workspaceRegistry'], collabCtx => {
    mountCollab(collabCtx);
    mountMessages(collabCtx);
    // DEV-095 G0: Omni-owned read-only global history tools/entry over official ctx.sessionQuery/FTS. No official tool override, no writes, ordinary owner windows only.
    mountHistory(collabCtx);
    // DEV-099: explicit user-invoked, read-only, zero-model delivery evidence check. No background watcher, timers or HUD.
    mountDeliveryCheck(collabCtx);
    // DEV-103: explicit user-invoked, deterministic project skill draft workshop. Preview/update/cancel are zero-write; only explicit confirmed commit exclusively creates one project-local SKILL.md.
    mountWorkshop(collabCtx);
    // DEV-105: explicit selected-session, read-only deterministic worklog preview/download. Zero model/network/disk writes/background scanning.
    mountWorklog(collabCtx);
    // DEV-107: strict Omni-owned memory backup validation and read-only restore diff preview. Applying restore is deliberately blocked.
    mountMemoryRestore(collabCtx);
  });
}
