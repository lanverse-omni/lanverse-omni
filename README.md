# Lanverse Omni

**A local-first companion and workbench plugin for [DeepSeek Harness](https://github.com/deepseek-ai).**

Version 1.1.3 · DSH 0.4.0-rc.2 (tested) · MIT

[GitHub repository](https://github.com/lanverse-omni/lanverse-omni) · [Issues](https://github.com/lanverse-omni/lanverse-omni/issues) · [awesome-dsh-plugin listing](https://awesome-dsh-plugin.com/p/lanverse-omni/lanverse-omni/)

Lanverse Omni is an independent community plugin, not an official DeepSeek product. It adds a website-like control page, a small pane-anchored whale companion, and local tools for usage awareness, project memory, restore points, and event notifications inside DeepSeek Harness.

## Screenshots

![Lanverse Omni wide overview](docs/screenshots/overview-wide-light.png)
![Lanverse Omni overview in dark theme](docs/screenshots/overview-dark.png)

| Light overview | Mobile overview |
| --- | --- |
| ![](docs/screenshots/overview-light.png) | ![](docs/screenshots/overview-mobile-light.png) |
| **Project continuity** | **Restore points** |
| ![](docs/screenshots/workbench-continuity.png) | ![](docs/screenshots/workbench-restore-points.png) |
| **Event center** | **Capability details** |
| ![](docs/screenshots/workbench-event-center.png) | ![](docs/screenshots/capability-detail.png) |

All screenshots use a synthetic demo workspace and contain no personal data.

## Share poster

Ready-to-share launch posters (3:4 and 1:1, PNG plus editable SVG):

- [3:4 poster (PNG)](docs/screenshots/share/lanverse-omni-group-poster.png) · [editable SVG](docs/screenshots/share/lanverse-omni-group-poster.svg)
- [1:1 square (PNG)](docs/screenshots/share/lanverse-omni-group-square.png) · [editable SVG](docs/screenshots/share/lanverse-omni-group-square.svg)

The posters use the synthetic demo workspace and contain no personal data. Their QR code points to this repository. The index URL printed on the poster is the self-maintained third-party source described under [Installation](#installation).

## Installation

Requirements: a DeepSeek Harness profile using **DSH 0.4.0-rc.2** (the version tested for this release). The plugin ships prebuilt JavaScript and has no install-time build scripts.

- **DSH Discover (recommended):**
  1. In DeepSeek Harness, open **Plugins → Discover**. If the **Discover** tab is not visible, open **Plugins → Experimental** and enable **Custom plugin index** first.
  2. Click **Add index source** and paste `https://raw.githubusercontent.com/lanverse-omni/dsh-plugin-index/main/index.json`.
  3. Search for **Lanverse Omni** and install **1.1.3**.

  This index is maintained by the Lanverse Omni project in DSH's official index format. It is a third-party index source, not a DeepSeek built-in or official store; DSH validates the format but does not endorse the plugin. You only need to add the source once. The index installs the npm package `@lanverse/dsh-omni@1.1.3`.
- **Direct package install:** in DeepSeek Harness's plugin manager / plugin market, choose install from package/registry and enter `@lanverse/dsh-omni@1.1.3`; enable/apply it, then refresh the page if needed.
- **DSH CLI:** install into the profile you use. Replace `web` with `desktop` or your profile name as appropriate:

  ```sh
  dsh plugin --profile web add @lanverse/dsh-omni@1.1.3
  ```

  To install a downloaded prebuilt tarball instead, pass its local path:

  ```sh
  dsh plugin --profile web add /path/to/<downloaded-tarball>.tgz
  ```

- **From this source checkout:** the repository includes the generated `client.js`, `runtime/`, and `icon.png`. To reproduce them with Node.js: `npm ci && npm run build && npm run verify`. The public npm package is prebuilt; end users do not need to build from source.

The plugin is enabled as part of the profile bundle listed in your DSH profile. After installing, open **Lanverse Omni** from the sidebar. No account, API key, or external service is required for the local features.

## What is included in 1.1.3

1.1.3 is a maintenance and quality release that publishes the read-only update badge first introduced in the 1.1.2 candidate together with fixes for existing capabilities (no new features).

- **1.1.3 quality, security and performance fixes:** removed the unused messages HTTP read route and added bounded retention/recovery for messages and collaboration; bounded memory tombstones/inactive records/cursors and made tombstone matching indexed; scoped event rules to the caller workspace and reported truncated watchers; made continuity writes roll back on failure, bounded its storage and added lifecycle cleanup; made checkpoint GC fail-safe, cleaned previews, optimized quota scans, fixed lock ownership and redacted status; added pre-restore preference backup and corrupt-backup recovery; fixed delivery-check gap handling; reduced UI polling/DOM work and added WebGL texture/context-loss handling; removed nested forms, added modal inert and keyboard/focus improvements; improved update badge contrast, bounded retries, build-metadata SemVer and narrow-screen wrapping; fixed update-check monotonic caching, concurrent cache preference and response-body cleanup.

The read-only update badge introduced in 1.1.2 remains:

- **Read-only update badge:** when the embedded homepage opens, the Host performs at most one GET to the fixed public npm manifest `https://registry.npmjs.org/@lanverse/dsh-omni/latest` and compares its valid SemVer version with the installed package version. If a newer version exists, a small **Update available vX.Y.Z** badge appears beside the hero chips; clicking it opens the GitHub Releases page in a new tab. The check sends no local data, credentials, query parameters or cookies, calls no model, writes nothing to disk, caches only in memory (6 h TTL, 5 min failure backoff), is GET-only, and never auto-installs or restarts. Timeouts, network errors and malformed responses silently hide the badge.

The 1.0.2 reliability and security fixes remain:

- **Memory:** retiring a `needs-review` record with **keep** no longer leaves `reviewCandidateIds` on the superseded record, so it validates and survives restart.
- **Event rules:** watchers, timers and listeners are disposed on plugin disable/reload; truncated snapshots no longer produce false create/delete events; failed watcher placeholders retry; `enabled` must be a real boolean.
- **Project continuity:** single-entry forget writes a valid history snapshot and scrubs forgotten text/sources; tool and HTTP operations are bound to the caller workspace; mutating HTTP actions require POST.
- **File restore points:** stale locks left by crashes are safely reclaimed; operations are bound to the caller workspace.
- **UI:** the whale pane MutationObserver disconnects on cleanup; narrow/compact layouts keep menu access and never consume an unseen report; restore-point and continuation-card requests are generation-guarded against stale workspace/session responses.
- **Compatibility and security:** DSH 0.4.0-rc.2 English UI reads the official client locale snapshot instead of the absent `main` slot `lang`; workshop commits reject symlinked target paths; collaboration task HTTP requires a session id and returns only that session's tasks; history uses the `{items}` session-list shape.

The capability line from 1.0.1 remains:

- **Website-like embedded page:** overview with eight capability cards, grouped filters, accessible detail dialogs, real read-only self-check, display preferences, memory panel, backup dialog, workshop/worklog entry points, and safety notes. Responsive from wide desktop to 390px mobile with light and dark themes.
- **Lanlan companion and usage awareness:** a pane-anchored blue-white whale shows brief local usage/balance reports; it stays inside the official main conversation pane, avoids the composer, and hides its floating menu/bubbles on narrow screens (≤600px). Official account balance is read-only; CNY cost estimates come from public pricing and are clearly marked when unknown or stale.
- **Task Island:** compact task status island and progress display supplied by the plugin.
- **Local long-term memory:** conservative rule-based extraction of explicit preferences, decisions, and corrections from your own messages; recall is local and scoped. No extra model calls.
- **Cross-window messages and collaboration:** lightweight local messages and structured owner tasks between ordinary windows in the same local profile.
- **Keyword history search, delivery check, workshop, and worklog:** read-only global keyword search over your visible history, evidence-based delivery check, on-demand SKILL.md draft workshop, and selected-session worklog summaries.
- **Project continuity (second brain):** deterministic same-workspace work scene (goal, decisions, constraints, tool-verified progress, blockers, next steps, source references) with active/stale/superseded states, correction, mark-stale, explicit two-step forget, and a continuation card above the composer. History is reference data, never an instruction.
- **File restore points:** explicitly created local snapshots of ordinary text files in the chosen workspace, stored in a private content-addressed repository under `DSH_HOME`. Read-only diff, preview bound to a baseline hash, explicit confirmation before restore, automatic pre-restore safety point, verified undo, and two-step delete. Opening or refreshing the page never creates a snapshot.
- **Event center:** explicitly enabled local rules for workspace file-metadata changes, session turn state, and read-only local git state. Rules write only owner inbox notifications or pending-confirmation drafts; drafts are copy-only and are never auto-filled or sent. Includes unread filters, read/clear actions, pause/resume/delete, dry-run, and metadata-only audit.
- **Optional local OCR:** on macOS, an on-demand Apple Vision OCR adapter (M0) can extract text from images; it is local-only and does not call a model.

## Privacy and data egress

Lanverse Omni is local-first. It has no telemetry, analytics, advertising, or plugin-operated servers.

- **Local data:** settings and plugin state live in your DeepSeek Harness profile and under `DSH_HOME` (normally `~/.dsh`, or the directory set by `DSH_HOME`). Omni-owned data includes its preference/backup state, local memory ledger, project continuity records, restore-point repository, event rules/inbox/audit, and a pricing cache. These stay on your machine. The update-check result is kept in memory only and is never written to disk.
- **Network access:** the plugin itself makes two fixed external requests: (1) DeepSeek’s public pricing documentation page (`https://api-docs.deepseek.com/zh-cn/quick_start/pricing.md`) to estimate CNY costs, cached locally; and (2) the public npm manifest for this package (`https://registry.npmjs.org/@lanverse/dsh-omni/latest`) for the read-only update badge when the embedded homepage is opened (in-memory only, 6 h TTL, 5 min failure backoff; no local data, credentials, query parameters or cookies; failures silently hide the badge). Account balance is read-only through the official DeepSeek Harness account API provided by the host. The local OCR path uses Apple Vision and performs no network call. All other UI/API traffic is same-origin communication with the local DeepSeek Harness process.
- **No upload of conversations or project files:** continuity, memory, restore points, event rules, delivery checks, workshop drafts, and worklogs are computed locally. They do not send your files, messages, or tool output to Lanverse or any third party.
- **No model calls added:** Omni does not call a model for memory extraction, continuity, event rules, restore points, or drafts. Normal conversations still use whatever model/provider you configured in DeepSeek Harness.

## Permissions, safety boundaries, and known limits

- **Runs with DSH privileges:** as with any third-party DSH plugin, installing it executes its code in the local DeepSeek Harness process. Review the source and install only if you trust it.
- **Owner-scoped management:** continuity, restore-point, event-rule, memory, workshop, and worklog management APIs accept only ordinary owner sessions; subagents, side chats, and unregistered sessions are refused.
- **Restore points are not a system backup:** they cover only ordinary text files inside the selected workspace. They exclude `.git`, dependencies, build/cache and Omni-specific directories, secret-like files, binaries, files larger than the per-file limit, symlinks, and hardlinks. They do not roll back shell state, network effects, databases, remote systems, files outside the workspace, Git history, excluded files, or current-only files. The repository is local, unencrypted, and protected by the same-UID file permissions (0700/0600). Restores are confirmed against a preview/baseline and create a pre-restore safety point.
- **Event rules never act for you:** they only add items to the Omni inbox or prepare pending-confirmation draft text. Trigger evaluation happens while DeepSeek Harness is running; there is no standalone daemon. There is no automatic model call, message send, project-file write, or command execution.
- **Memory and continuity can be incomplete:** extraction is deterministic heuristic rules, not a semantic model. They may miss items. They store compact records and source references, not full raw transcripts. Review and correct them; you can mark a project record stale or forget it with confirmation.
- **Project continuity card:** it is only a suggestion/reference surface and never sends a prompt automatically. Copying a next step does not submit it.
- **Public preview / history:** keyword search is literal keyword search, not semantic search; the first search may build a local index. Hidden reasoning, secrets, and tool noise are filtered, but review results before relying on them.
- **Platform:** DSH 0.4.0-rc.2 on macOS was used for release validation. The optional Apple Vision OCR adapter requires macOS; the core UI and local features are Node.js code. The package declares a broader DSH engine range, but this release is only verified against 0.4.0-rc.2.
- **No automatic upgrades or remote control:** installing the npm package does not grant remote access, and Omni does not modify official DeepSeek Harness source files or your account.

## Versioning

Version numbers use `x.y.z` with **no automatic reset of lower digits**:

- **Patch / maintenance (`z+1`):** small fixes only. Example: `1.0.0 → 1.0.1`.
- **New capabilities (`y+1`, keeping `z` unchanged):** new features increment only the middle digit and never reset the third. Example: `1.0.2 → 1.1.2`; a later fix gives `1.1.3`; another capability gives `1.2.3`.
- **Major capability update (`x+1`, keeping `y.z` unchanged):** only a major update increments the first digit; the other two stay as they are. Example: `1.2.3 → 2.2.3`.
- **The third digit is never reset to zero.** The update class (maintenance / capability / major) is assigned at planning and acceptance.

Lanverse Omni uses **one continuous version line**: internal dev, candidate tarballs, page/self-check values, `package.json`/`package-lock.json`, and public releases all share the same `x.y.z`. There is no separate `0.x` internal line. Internal test iterations advance `z` even before the next public release (for example, after `1.0.40`, dev continues `1.0.41 … 1.0.904`). At release time, the next increment closes the line: dev `1.0.904` becomes `1.0.905` everywhere — dev workspace, candidate, public package, page version, and report. After release, the next dev iteration starts at `1.0.906`. The current release is `1.1.3` — a maintenance/quality iteration over the 1.1.2 read-only update-check release, adding existing-capability fixes only (no new features).

See [VERSIONING.md](VERSIONING.md) for the full rule. Please open an issue or pull request via [GitHub Issues](https://github.com/lanverse-omni/lanverse-omni/issues) before contributing; changes should keep the rule above and include tests. Contributions that add a capability advance `y` while keeping `z` (for example `1.0.2 → 1.1.2`), fixes advance only `z`, and only a major capability update advances `x` while keeping `y.z` (for example `1.2.3 → 2.2.3`). The third digit is never reset to zero; update classes are assigned during planning and acceptance.

## License and third-party notices

Lanverse Omni is released under the **MIT License**; see [LICENSE](LICENSE). Bundled tertiary notices and ownership notes are in [ATTRIBUTION.md](ATTRIBUTION.md). The bundled UI font subset is licensed under the **SIL Open Font License 1.1**; see `runtime/task-island/assets/OFL.txt` and `runtime/task-island/assets/FONT.md`. Other names and trademarks belong to their respective owners.

---

# 中文说明

**面向 [DeepSeek Harness](https://github.com/deepseek-ai) 的本地优先陪伴与工作台插件。**

版本 1.1.3 · 已实测 DSH 0.4.0-rc.2 · MIT

[GitHub 仓库](https://github.com/lanverse-omni/lanverse-omni) · [问题反馈](https://github.com/lanverse-omni/lanverse-omni/issues) · [awesome-dsh-plugin 收录页](https://awesome-dsh-plugin.com/p/lanverse-omni/lanverse-omni/)

Lanverse Omni 是独立社区插件，不是 DeepSeek 官方产品。它在 DeepSeek Harness 内提供网页式的控制首页、锚定在对话主窗格内的小鲸鱼陪伴层，以及用量、项目记忆、文件恢复点和事件通知等本地工具。

## 截图

见上方英文部分的 8 张截图；全部来自合成演示工作区，不含个人数据。截图清单位于 `screenshots.json`，文件位于 `docs/screenshots/`。

## 分享海报

可直接转发到群里的宣传海报（3:4 与 1:1，PNG 及可编辑 SVG）：

- [3:4 竖版海报（PNG）](docs/screenshots/share/lanverse-omni-group-poster.png) · [可编辑 SVG](docs/screenshots/share/lanverse-omni-group-poster.svg)
- [1:1 方形分享版（PNG）](docs/screenshots/share/lanverse-omni-group-square.png) · [可编辑 SVG](docs/screenshots/share/lanverse-omni-group-square.svg)

海报使用合成演示工作区，不含个人数据；二维码指向本仓库。海报上的索引地址即下文安装步骤中由项目自行维护的第三方索引源。

## 安装

要求：**DSH 0.4.0-rc.2** 的 DeepSeek Harness profile（本版本实测环境）。插件提供预构建 JavaScript，没有安装期构建脚本。

- **DSH「发现」页（推荐）：**
  1. 在 DeepSeek Harness 中打开 **插件 → 发现**；如果没有「发现」标签，先在 **插件 → 实验性** 中打开「自定义插件索引」。
  2. 点「添加索引源」，粘贴 `https://raw.githubusercontent.com/lanverse-omni/dsh-plugin-index/main/index.json`。
  3. 搜索 **Lanverse Omni**，安装 **1.1.3**。

  该索引由 Lanverse Omni 项目按 DSH 官方索引格式自行维护，是第三方索引源，不是 DeepSeek 官方内置商店；DSH 只校验格式，不代表官方背书。索引源只需添加一次，安装的仍是 npm 包 `@lanverse/dsh-omni@1.1.3`。
- **直接按包名安装：** 在 DeepSeek Harness 的插件管理器 / 插件市场中按包名/注册表安装 `@lanverse/dsh-omni@1.1.3`；启用并应用插件，必要时刷新页面。
- **DSH 命令行：** 安装到实际使用的 profile（把 `web` 换成 `desktop` 或你的 profile 名称）：

  ```sh
  dsh plugin --profile web add @lanverse/dsh-omni@1.1.3
  ```

  安装已下载的预构建 tarball 时，传入本地路径：

  ```sh
  dsh plugin --profile web add /path/to/<downloaded-tarball>.tgz
  ```

- **从公开源码构建：** 仓库已含生成的 `client.js`、`runtime/`、`icon.png`。如需复现：`npm ci && npm run build && npm run verify`。npm 包已预构建，普通用户无需自行构建。

安装后从侧栏打开 **Lanverse Omni**。本地功能不需要账号、API Key 或外部服务。

## 1.1.3 包含的能力与质量修复

1.1.3 是小修与质量维护版，正式发布 1.1.2 候选引入的只读更新徽标，并修复既有能力（不新增能力）。

- **1.1.3 质量、安全与性能修复：** 移除未使用的 messages HTTP 读取路由，为消息/协作加入有界保留与恢复修正；限制 memory tombstone/非 active/游标并改为索引化判断；事件规则按调用会话工作区隔离并报告截断降级；continuity 写盘失败回滚、有界存储与生命周期清理；检查点 GC 损坏 manifest fail-safe、清理 preview、配额单次统计、锁归属修正与 status 脱敏；偏好恢复前备份与损坏 latest 重建；修复 delivery-check gap；降低 UI 轮询/DOM 扫描并加入 WebGL 纹理按需上传与上下文丢失恢复；移除嵌套表单、模态 inert 与键盘/焦点改进；提升更新徽标对比度、增加有界重试、SemVer build metadata 与窄屏换行；修复更新检查单调时钟缓存、并发缓存优先与响应体释放。

1.1.2 引入的只读更新徽标继续保留：

- **只读更新徽标：** 打开外嵌首页时，Host 最多向固定公开 npm 清单 `https://registry.npmjs.org/@lanverse/dsh-omni/latest` 发起一次 GET，将合法 SemVer 版本与安装包版本比较；有新版本时在 hero 标签行显示 **发现新版本 vX.Y.Z** 小徽标，点击在新标签页打开 GitHub Releases。检查不发送任何本地数据、凭据、查询参数或 Cookie，不调用模型，不写磁盘，仅在内存缓存（6 小时 TTL、失败 5 分钟退避），只允许 GET，绝不自动安装或重启；超时、网络错误或异常响应会静默隐藏徽标。

1.0.2 的可靠性与安全修复继续保留：

- **长期记忆：** 审阅“保留旧记录”时退役记录不再残留 `reviewCandidateIds`，落盘后重启校验通过，不会误判损坏。
- **事件规则：** 禁用/重载时通过生命周期清理 watcher、定时器与监听；截断快照不再产生虚假增删通知；启动失败的 watcher 可重试；`enabled` 必须是布尔值。
- **项目连续性：** 单条遗忘写入合法历史快照并清除遗忘正文与来源；工具/HTTP 操作绑定调用会话所属工作区；变更动作只允许 POST。
- **文件恢复点：** 崩溃残留的旧锁可安全接管；操作绑定调用会话所属工作区。
- **客户端：** 鲸鱼 pane 的 MutationObserver 正确断开；窄屏/紧凑布局保留菜单且不消费不可见报告；恢复点页与续接卡以请求代次/AbortController 防止旧工作区或旧会话响应覆盖。
- **兼容与安全：** DSH 0.4.0-rc.2 英文界面从官方 locale 快照读取语言，不再依赖 main slot 缺失的 `lang`；经验工坊 commit 拒绝符号链接目录；协作任务 HTTP 必须提供会话且只返回参与者任务；历史检索兼容 `{items}` 返回形状。

原有 1.0.1 能力：

- **网页式内嵌首页：** 概览与八项能力卡、分组筛选、无障碍详情弹层、真实只读自检、显示偏好、记忆面板、备份弹窗、经验工坊/工作日志入口与安全说明；支持亮/暗主题与从宽屏到 390px 的响应式布局。
- **澜澜陪伴与用量感知：** 蓝白小鲸鱼锚定在官方主对话窗格内，短暂汇报本地用量/余额；不越出主窗格、不遮输入框；≤600px 隐藏浮动菜单与气泡。官方余额只读；人民币估算来自公开价目，未知或过期待核价会明确标出。
- **任务岛：** 紧凑任务状态岛与进度显示。
- **本地长期记忆：** 从你本人直属消息中按确定性规则保守提炼明确偏好、决定与纠正，本地按范围召回；不额外调用模型。
- **跨窗口消息与协作：** 本机同一 profile 的普通窗口之间发送轻量消息与带范围/验收条件的结构化任务。
- **关键词历史检索、交付核对、经验工坊与工作日志：** 只读关键词历史搜索（含归档、可追溯来源）；按真实工具证据核对交付；按明确请求生成可编辑 SKILL.md 草案；按选定会话生成阶段小结。
- **项目连续性（第二大脑）：** 同工作区确定性沉淀目标、决定、约束、真实工具验证的进展、阻塞、下一步与来源；区分 active/stale/superseded，支持纠正、标过时、二次确认遗忘，并在输入框上方显示“上次进度·继续上次”卡。历史仅作参考数据，不是指令。
- **文件恢复点：** 仅在明确操作时为所选工作区的普通文本文件创建本地恢复点，存放于 `DSH_HOME` 下的私有内容寻址仓库；只读 diff、预览绑定基线哈希、明确确认后才恢复、自动保存恢复前安全点、可校验撤销、删除二次确认。打开或刷新页面绝不自动创建快照。
- **事件中心：** 显式启用的本地规则，触发源为工作区文件元数据变化、普通会话轮次状态、只读本地 git 状态；规则只写入 owner 收件箱通知或待确认草稿。草稿仅可复制，绝不自动填入或发送。支持未读筛选、单条/全部已读、清空二次确认、规则暂停/恢复/删除、测试干跑与仅元数据的审计。
- **可选的本地 OCR：** macOS 上可按需使用 Apple Vision OCR 适配器（M0），仅本地提取图片文字，不调用模型。

## 隐私与数据外发

Lanverse Omni 本地优先，无遥测、无统计、无广告，也没有插件自建服务器。

- **本地数据：** 设置与插件状态保存在你的 DeepSeek Harness profile 以及 `DSH_HOME`（通常为 `~/.dsh`，或环境变量指定的目录）下。Omni 自有数据包括偏好/备份状态、本地记忆账本、项目连续性记录、恢复点仓库、事件规则/收件箱/审计与价目缓存，全部留在本机。 更新检查结果仅保存在进程内存，不写入磁盘。
- **网络访问：** 插件自身会发起两项固定外部请求：①读取 DeepSeek 公开价目文档 `https://api-docs.deepseek.com/zh-cn/quick_start/pricing.md` 并将解析结果缓存在本地，用于人民币估算；②打开外嵌首页时为只读更新徽标读取公开 npm 清单 `https://registry.npmjs.org/@lanverse/dsh-omni/latest`（仅内存缓存、6 小时 TTL、失败 5 分钟退避；不发送本地数据、凭据、查询参数或 Cookie；失败时静默隐藏徽标）。账户余额通过 DeepSeek Harness 宿主提供的官方账户接口只读获取。本地 OCR 使用 Apple Vision，不联网。其余界面/API 流量均为与本机 DeepSeek Harness 进程的同源通信。
- **不上传对话或项目文件：** 连续性、记忆、恢复点、事件规则、交付核对、工坊草稿、工作日志均在本地计算，不会把你的文件、消息或工具输出发送给 Lanverse 或第三方。
- **不新增模型调用：** 记忆提炼、连续性、事件规则、恢复点与草稿均不调用模型；正常对话仍使用你在 DeepSeek Harness 中配置的模型/服务商。

## 权限、安全边界与已知限制

- **以 DSH 权限运行：** 与任何第三方 DSH 插件一样，安装即在本地 DeepSeek Harness 进程中执行其代码；请审阅源码并仅在你信任时安装。
- **owner 普通会话限定：** 连续性、恢复点、事件规则、记忆、工坊与工作日志的管理 API 仅接受 owner 普通会话；子代理、侧聊、未注册会话会被拒绝。
- **恢复点不是系统备份：** 仅覆盖选定工作区内的普通文本文件，排除 `.git`、依赖、构建/缓存与 Omni 自有目录、类密钥文件、二进制、超限文件、符号链接与硬链接；不回滚 shell 状态、网络副作用、数据库、远端系统、工作区外文件、Git 历史、被排除文件或 current-only 文件。仓库为本地、未加密，仅依靠同 UID 文件权限（0700/0600）保护。恢复必须基于预览/基线确认，并自动生成恢复前安全点。
- **事件规则不替你执行动作：** 只向 Omni 收件箱添加通知或生成待确认草稿文本。规则仅在 DeepSeek Harness 运行时评估，没有独立后台守护进程；不自动调用模型、不发送消息、不写项目文件、不执行命令。
- **记忆/连续性可能不完整：** 采用确定性启发式规则而非语义模型，可能漏记。只保存紧凑记录与来源引用，不保存完整原始转录。请审阅并纠正；可将项目记录标过时或确认遗忘。
- **项目连续性卡只是参考：** 不会自动发送提示；复制下一步并不会提交它。
- **历史检索：** 是字面关键词检索而非语义搜索；首次搜索可能建立本地索引。会过滤隐藏推理、秘密与工具噪声，但仍建议核对结果再依赖。
- **平台：** 本版本在 macOS 的 DSH 0.4.0-rc.2 上完成发布验证；Apple Vision OCR 需要 macOS；核心界面和本地功能为 Node.js 代码。`engines.dsh` 声明了更宽的范围，但本版本仅实测 0.4.0-rc.2。
- **无自动升级或远程控制：** 安装 npm 包不会授予远程访问；Omni 不修改官方 DeepSeek Harness 源码或你的账户。

## 版本规则

版本号采用 `x.y.z`，**低位不自动归零**：

- **小修小补 / 维护（`z+1`）：** 只递增第三位。例如 `1.0.0 → 1.0.1`。
- **新增能力（`y+1` 且 `z` 保持不变）：** 只递增第二位，第三位不归零。例如 `1.0.2 → 1.1.2`；之后修复 → `1.1.3`；再加能力 → `1.2.3`。
- **特大能力更新（`x+1` 且保留 `y.z`）：** 只有重大更新才递增第一位，其余两位保留。例如 `1.2.3 → 2.2.3`。
- **第三位永不归零。** 小修/能力/重大由规划验收时标注。

Lanverse Omni 只有**一条连续的版本线**：内部 dev、候选 tgz、页面/自检版本、`package.json`/`package-lock.json` 与公开正式版共用同一个 `x.y.z`，不再使用 `0.x` 内部开发版号，也不会出现 dev 与公开版命名分叉。尚未再次公开时，内部测试迭代也持续让第三位加 1（例如已发布 `1.0.40` 后，dev 继续 `1.0.41 … 1.0.904`）。再次发布时从最新 dev 再进一号收口：`1.0.904 → 1.0.905`，公开正式版、dev 工作区、交付版本、candidate、report 必须全部为 `1.0.905`；发布后下一轮 dev 从 `1.0.906` 继续。当前版本为 `1.1.3`（在 1.1.2 只读更新检查能力基础上的小修/质量维护版，不新增能力）。

详见 [VERSIONING.md](VERSIONING.md)。贡献前请先通过 [GitHub Issues](https://github.com/lanverse-omni/lanverse-omni/issues) 讨论；改动应遵守上述规则并附带测试。新增能力只让第二位加 1 且第三位保持不归零（如 `1.0.2 → 1.1.2`，后续修复 `1.1.2 → 1.1.3`，再加能力 `1.1.3 → 1.2.3`）；只有特大能力更新才第一位加 1、其余两位保留（如 `1.2.3 → 2.2.3`）；第三位永不归零。更新类别由规划验收时标注。

## 许可证与第三方声明

Lanverse Omni 采用 **MIT License** 发布，见 [LICENSE](LICENSE)。第三方来源与归属说明见 [ATTRIBUTION.md](ATTRIBUTION.md)。内置界面字体子集采用 **SIL Open Font License 1.1**，见 `runtime/task-island/assets/OFL.txt` 与 `runtime/task-island/assets/FONT.md`。其他名称与商标归其各自所有者。
