# Changelog

## 1.1.3 — existing-capability quality fixes

- Maintenance/quality release; no new capability beyond the read-only update check first introduced in the 1.1.2 candidate, now published in 1.1.3.
- Removed the unused messages HTTP GET route; bounded message retention, per-query recovery timeout and accurate unknown/queued states; bounded collaboration requests/tasks; bounded memory tombstones/inactive records/cursors with indexed tombstone matching.
- Scoped event rules to the caller workspace and reported truncated watchers; continuity now rolls back failed writes, clears store-write degraded state, bounds storage and cleans up lifecycle; checkpoint GC is fail-safe on corrupt manifests, cleans previews, computes quota once, fixes lock ownership and redacts status; preferences restore saves a pre-restore backup and recovers from corrupt latest backups; fixed delivery-check gap pop.
- UI performance/accessibility: continuation card RO/rAF dedupe; whale obstacle caching/drag snapshots/lower polling; WebGL texture uploads only on pose changes with context-loss fallback; usage polling visibility/abort/stable subscriptions; Task Island rAF coalescing/rebinding; update badge contrast, bounded retries, build-metadata SemVer, overflow handling; removed nested forms, added modal inert and keyboard/focus improvements; legacy WebView AbortSignal fallback.
- Update-check monotonic cache/backoff, concurrent plain reads prefer fresh cache during force refresh, response bodies cancelled on early returns; locale metadata synced.

## 1.1.2 — read-only update check

- New capability: the embedded homepage now shows a small read-only **Update available vX.Y.Z** badge when a newer release exists on npm. A fixed GET to `https://registry.npmjs.org/@lanverse/dsh-omni/latest` compares SemVer with the installed version; clicking opens GitHub Releases in a new tab. In-memory 6 h cache / 5 min failure backoff, GET-only, no local data, credentials, query parameters or cookies, no model, no disk writes, no automatic install or restart; failures silently hide the badge.
- All reliability and security fixes from 1.0.2 remain; capability set otherwise unchanged.

## 1.0.2 — quality, reliability and security fixes

- Maintenance release; capability set unchanged from 1.0.1. Fixes audit findings:
  - **Memory:** retiring a `needs-review` record with **keep** no longer leaves `reviewCandidateIds` on the superseded record, so it validates and survives restart.
  - **Event rules:** watchers, timers and listeners are disposed on plugin disable/reload; truncated snapshots no longer produce false create/delete events; failed watcher placeholders retry; `enabled` requires a boolean.
  - **Project continuity:** single-entry forget writes a valid history snapshot and scrubs forgotten text/sources; tool and HTTP access is bound to the caller workspace; mutating HTTP actions require POST.
  - **File restore points:** stale locks left by a crash are safely reclaimed; tool and HTTP operations are bound to the caller workspace.
  - **UI:** the whale pane MutationObserver disconnects on cleanup; narrow/compact layouts keep menu access and never consume unseen reports; restore-point and continuation-card requests are generation-guarded against stale workspace/session responses.
  - **Compatibility and security:** DSH 0.4.0-rc.2 English UI reads the official client locale snapshot instead of the absent `main` slot `lang`; workshop commits reject symlinked target paths; collaboration task HTTP requires a session id and returns only that session's tasks; history uses the `{items}` session-list shape.
  - **Packaging and docs:** README Discover instructions and share posters now ship in the 1.0.2 package, resolving the 1.0.1 GitHub/npm package drift.

## 1.0.1 — DSH 0.4.0-rc.2 compatibility

- Maintenance/compatibility release for DeepSeek Harness 0.4.0-rc.2: `engines.dsh` now also accepts `0.4.0-rc.2` while keeping every previously verified release (`0.2.2-rc.5 || 0.3.0-rc.2 || 0.3.0-rc.3 || 0.3.0-rc.4 || 0.3.0-rc.5 || 0.4.0-rc.1 || 0.4.0-rc.2`).
- Verified against the installed DSH 0.4.0-rc.2 runtime and its upgrade guides in an isolated profile; no runtime API change was required. The only rc.2 upgrade note — new host-created text files defaulting to mode `0644` — does not affect Omni's own storage code.
- Package metadata, embedded page version and self-check are updated to `1.0.1`; the first public stable release remains `1.0.0`.

## 1.0.0 — first public stable release

> Versioning note: Lanverse Omni uses one continuous `x.y.z` line shared by internal dev, candidates, package metadata, page versions, and public releases. Patch/test iterations only advance `z`; new capabilities advance `y` while keeping `z`; only major capability updates advance `x` while keeping `y.z`; the third digit is never reset to zero. Release closure increments from the latest dev to the next patch for every artifact together. This first public release is `1.0.0`; the next development iteration is `1.0.1`. It consolidates the embedded-page redesign and the 0.36–0.40 capability line. See [VERSIONING.md](VERSIONING.md).

- First public MIT-licensed release. Consolidates the embedded-page redesign and the 0.36–0.40 capability line into one stable version for DeepSeek Harness 0.4.0-rc.1.
- **Website-like embedded page:** overview, eight capability cards, grouped filters, accessible detail dialogs with copyable examples, real read-only self-check, display preferences, memory panel, backup, workshop/worklog entries, safety notes, light/dark themes and responsive layouts (including 390px).
- **Unified local workbench:** project continuity (view sources, correct, mark stale, two-step forget), file restore points (explicit create, read-only diff, preview bound to a baseline, confirmed restore with pre-restore safety point and verified undo, two-step delete; never automatic), and event center (unread/filter, notifications and copy-only pending-confirmation drafts, read/clear, rule pause/resume/delete, dry-run, metadata-only audit).
- **Companion and layout polish:** pane-anchored Lanlan whale with usage/balance reports; workbench safe area keeps controls clear of the companion; menu avoids the composer; floating menu/bubbles hide at ≤600px; continuation card scrim hides background controls without covering the composer or companion; sticky mobile header and hidden-scrollbar wheel/PageDown behavior.
- **Usage and local tools:** official read-only balance and public-pricing CNY estimates with honest stale/unknown states; task island; local long-term memory; cross-window messages and structured collaboration; keyword history search; delivery evidence check; experience workshop and selected-session worklog; optional local Apple Vision OCR on macOS.
- **Safety boundaries:** local-first with no telemetry or plugin-operated servers; owner-scoped management APIs; restores are limited to selected workspace text files and are not a system backup; event rules only write inbox items/pending drafts and never call models, send, or write project files.
- **Packaging:** dual-language README, MIT LICENSE, public metadata, screenshots manifest, public tests, prebuilt client/runtime/icon, and documented non-resetting three-part version policy in VERSIONING.md.

### Earlier internal milestones consolidated into 1.0.0

- Embedded website-style redesign and pane-anchored companion (0.36 line).
- Project continuity “second brain” records and continuation card (0.37 line).
- Explicit local file restore points with diff/preview/safety-point/undo (0.38 line).
- Event rules, notifications, pending-confirmation drafts, and audit (0.39 line).
- Unified workbench and final responsive/visual polish (0.40 line).
