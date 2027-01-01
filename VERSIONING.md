# Versioning policy / 版本规则

Lanverse Omni uses **one continuous three-part version line `x.y.z`** for internal development, candidates, and public releases. There is no separate internal “0.x” or divergent dev label.

Lanverse Omni 只有**一条连续的 `x.y.z` 版本线**：内部 dev、候选 tgz、页面/自检/`package.json`/`package-lock`、公开正式版都使用同一个版本号；不再使用 0.x 内部开发版号，也不会出现内部 dev 版本号与公开版本号不同的命名分叉。

## Rules / 规则

1. **One version everywhere / 始终同一版本**：内部开发（dev）、候选包、交付版本、页面显示、自检、package/lock、正式发布以及报告/回执/证据记录使用同一个真实 `x.y.z`。开发候选、发布 tag、npm 版本和页面版本必须对应同一发布号。
2. **Small fixes / maintenance / internal test iterations = `z + 1` only**：bug fixes, maintenance, and every internal test/refinement iteration increment only the third digit, even before the next public release. Example: after `1.0.40` is released, internal dev continues `1.0.41`, `1.0.42` … up to `1.0.904`. 小修小补、维护、每轮内部测试完善只让第三位 `z+1`；即使尚未再次公开，dev 也持续递增记录迭代。
3. **New capability = `y + 1`, keeping `z` unchanged (never reset to 0)**：for example `1.0.2 → 1.1.2`; a later fix gives `1.1.3`; another capability gives `1.2.3`. **Major capability update = `x + 1` only**, keeping the other two digits: `1.2.3 → 2.2.3`. **The third digit is never reset to zero.** 新增能力只让第二位加 1 且第三位保持不归零；只有特大能力更新才第一位加 1、其余两位保留；第三位永不归零。
4. **Release closure / 再次发布收口**：when the latest dev is `1.0.904`, the next increment for publishing is `1.0.905`; both the public release and the dev workspace/candidate/report must be `1.0.905`. They must be advanced together — never publish only the public package or update only dev. After release, the next internal dev iteration starts at `1.0.906`. 从最新 dev `1.0.904` 再进一号到 `1.0.905`；公开正式版、dev 工作区、交付版本、candidate、report 都必须是 `1.0.905`，不可只改一边；发布后下一轮 dev 从 `1.0.906` 继续。
5. **Current release / 当前版本**：the current release is `1.0.2` — the quality, reliability and security maintenance iteration after the 1.0.1 compatibility release (the first public release was `1.0.0`). Workspace/dev candidate, public package, README, self-check, and report are all `1.0.2`. 当前版本为 `1.0.2`（首个公开发布 `1.0.0` 之后的 1.0.1 兼容迭代，再由 1.0.2 做质量/安全维护）；workspace/dev 候选、公开包、README、自检与报告全部为 `1.0.2`。
6. **Planning labels / 规划标注**：planning labels the “development iteration version” and “final release version” for each assignment/acceptance, and classifies each update as maintenance / capability / major. Version bumps and syncing this document are normal release-required changes. 规划在每次派单/验收时标注“开发迭代号”与“最终发布号”，并标注小修/能力/重大；版本号与文档同步是正常发布必要修改。

## Examples / 示例

| Situation / 情况 | Version / 版本 |
| --- | --- |
| First public release / 首次公开发布 | `1.0.0` |
| Patch or internal test iteration / 小修或内部测试迭代 | `1.0.0 → 1.0.1` |
| Internal iterations after `1.0.40` / 持续内部迭代 | `1.0.41 … 1.0.904` |
| Release closure from dev `1.0.904` / 从 dev 收口发布 | `1.0.905` (dev, candidate, public package, report all equal) |
| Next dev after that release / 发布后下一轮 dev | `1.0.906` |
| New capability / 新增能力 | `1.0.2 → 1.1.2` |
| Fix after capability / 能力后修复 | `1.1.2 → 1.1.3` |
| Another capability / 再加能力 | `1.1.3 → 1.2.3` |
| Major capability update / 特大能力更新 | `1.2.3 → 2.2.3` |
