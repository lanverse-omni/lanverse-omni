window.__ModuleLoader__.load({
  id: '@local/dsh-task-island',
  factory(require, owner = { namespace:'local-task-island', registrant:'@local/dsh-task-island', priority:0 }) {
    const React = require('react');
    const ReactDOM = require('react-dom');
    const { createElement: h, useId, useRef, useLayoutEffect, useEffect, useSyncExternalStore, useState } = React;
    const HEADER_UTILITIES = 'conversation.session.header.utilities';
    const NS = owner.namespace;
    const metrics = ['running', 'suspected', 'failed'];
    const MAX_STALE_MS = 10000;
    const refreshInterval = data => [2, 5, 10].includes(data?.preferences?.refreshSeconds) ? data.preferences.refreshSeconds * 1000 : 2000;
    const styles = "\n@font-face{font-family:'Task Island Rounded';src:url('api/dsh-task-island/ui-medium-v1.woff2') format('woff2');font-style:normal;font-weight:500;font-display:swap}\n/* DEV-065 Lanlan-sampled palette tokens. Source assets/whale/lanlan-v2/masters/lanlan.png SHA f5d1cb7c…; sampled real PNG pixels. Surfaces are DSH-neutral, never green. */\n.dsh-ti--top{--lan-blue:#5484d8;--lan-blue-deep:#3060b4;--lan-blue-hi:#6c9ce4;--lan-blue-bright:#78a8f0;--lan-ice:#b4d8e4;--lan-peach:#fcd8cc;--ti-surface:#ffffff;--ti-text:#1d1d1f;--ti-muted:#6e6e73;--ti-line:rgba(0,0,0,.12);--ti-soft:rgba(84,132,216,.09);--ti-shadow:rgba(0,0,0,.14);--ti-ok:#248a3d;--ti-warn:#b25000;--ti-err:#d70015;--ti-island-radius:24px}\nbody[data-ds-dark-theme] .dsh-ti--top,html[data-ds-dark-theme] .dsh-ti--top{--ti-surface:#2c2c2e;--ti-text:#f5f5f7;--ti-muted:#a1a1a6;--ti-line:rgba(255,255,255,.14);--ti-soft:rgba(120,168,240,.14);--ti-shadow:rgba(0,0,0,.42);--ti-ok:#30d158;--ti-warn:#ffd60a;--ti-err:#ff6961;--lan-blue-deep:#78a8f0;--lan-blue-hi:#b4d8e4}\n.dsh-ti.dsh-ti--top{position:fixed;top:var(--ti-top,51px);left:var(--ti-left,8px);width:var(--ti-width,680px);max-width:calc(100vw - 8px);max-height:var(--ti-max,calc(100dvh - 64px));z-index:80;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;overflow:visible;visibility:hidden;pointer-events:none;isolation:isolate;container-type:inline-size;color:var(--ti-text);font:500 12px/1.35 -apple-system,BlinkMacSystemFont,\"Segoe UI\",\"PingFang SC\",\"Hiragino Sans GB\",sans-serif;font-variant-numeric:tabular-nums;-webkit-app-region:no-drag;background:transparent;border:0;border-radius:var(--ti-island-radius);box-shadow:none}\n.dsh-ti--top[data-open=true]{align-items:stretch;overflow:hidden;pointer-events:auto;background:var(--ti-surface);border:1px solid var(--ti-line);border-radius:var(--ti-island-radius);box-shadow:0 18px 44px -18px var(--ti-shadow),0 3px 10px rgba(0,0,0,.07)}\n.dsh-ti--top .dsh-ti-trigger{appearance:none;-webkit-appearance:none;box-sizing:border-box;margin:0 auto;display:flex;align-items:center;justify-content:center;flex:none;width:max-content;max-width:100%;min-width:0;height:34px;min-height:34px;padding:0 11px 0 9px;overflow:hidden;white-space:nowrap;cursor:pointer;pointer-events:auto;color:var(--ti-text);font:inherit;background:var(--ti-surface);border:1px solid var(--ti-line);border-radius:999px;box-shadow:0 2px 8px -2px var(--ti-shadow),inset 0 1px 0 rgba(255,255,255,.65)}\nbody[data-ds-dark-theme] .dsh-ti--top .dsh-ti-trigger,html[data-ds-dark-theme] .dsh-ti--top .dsh-ti-trigger{box-shadow:0 3px 12px -3px var(--ti-shadow),inset 0 1px 0 rgba(255,255,255,.08)}\n.dsh-ti--top .dsh-ti-trigger:hover{background:color-mix(in srgb,var(--ti-surface) 92%,var(--lan-blue) 8%);border-color:color-mix(in srgb,var(--ti-line) 65%,var(--lan-blue) 35%)}\n.dsh-ti--top .dsh-ti-trigger:focus-visible{outline:2px solid var(--lan-blue);outline-offset:2px}\n.dsh-ti--top[data-open=true] .dsh-ti-trigger{width:100%;max-width:none;height:42px;min-height:42px;margin:0;justify-content:flex-start;padding:0 14px;background:transparent;border:0;border-radius:0;box-shadow:none;cursor:pointer}\n.dsh-ti--top[data-open=true] .dsh-ti-trigger:hover{background:var(--ti-soft)}\n.dsh-ti--top .dsh-ti-trigger-row{display:flex;align-items:center;gap:9px;width:auto;min-width:0}\n.dsh-ti--top[data-open=true] .dsh-ti-trigger-row{width:100%}\n.dsh-ti--top .dsh-ti-title{display:inline-flex;align-items:center;gap:5px;flex:none;color:var(--lan-blue-deep);font:650 11.5px/1.2 -apple-system,BlinkMacSystemFont,\"PingFang SC\",sans-serif;letter-spacing:.02em}\n.dsh-ti--top .dsh-ti-title::before{content:\"✦\";display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;color:#fff;background:linear-gradient(145deg,var(--lan-blue-hi),var(--lan-blue) 55%,var(--lan-blue-deep));box-shadow:0 1px 3px rgba(48,96,180,.28);font-size:10px;line-height:1}\nbody[data-ds-dark-theme] .dsh-ti--top .dsh-ti-title::before,html[data-ds-dark-theme] .dsh-ti--top .dsh-ti-title::before{color:#12233f}\n.dsh-ti--top .dsh-ti-session{display:inline-flex;align-items:center;gap:4px;flex:none;color:var(--ti-muted);font-weight:500;white-space:nowrap}\n.dsh-ti--top .dsh-ti-session-state{color:var(--ti-text);font-weight:600}\n.dsh-ti--top .dsh-ti-session[data-tone=running] .dsh-ti-session-state{color:var(--lan-blue-deep)}\n.dsh-ti--top .dsh-ti-session b{color:var(--lan-blue-deep);font-weight:600}\n.dsh-ti--top .dsh-ti-dot{display:inline-block;flex:none;width:6px;height:6px;border-radius:50%;background:#8e8e93}\n.dsh-ti--top [data-tone=running]>.dsh-ti-dot{background:var(--lan-blue)}\n.dsh-ti--top [data-tone=suspected]>.dsh-ti-dot{background:var(--ti-warn)}\n.dsh-ti--top [data-tone=failed]>.dsh-ti-dot{background:var(--ti-err)}\n.dsh-ti--top .dsh-ti-trigger .dsh-ti-metrics{display:flex;align-items:center;gap:8px;flex-wrap:nowrap;flex:0 1 auto;min-width:0;padding-inline-start:9px;border-inline-start:1px solid var(--ti-line);color:var(--ti-muted);font-size:11px}\n.dsh-ti--top[data-open=true] .dsh-ti-trigger .dsh-ti-metrics{flex:1 1 auto;gap:11px}\n.dsh-ti--top .dsh-ti-metric{display:inline-flex;align-items:center;gap:3px;flex:none}\n.dsh-ti--top .dsh-ti-metric b{color:var(--ti-text);font-weight:650}\n.dsh-ti--top .dsh-ti-short{display:inline}\n.dsh-ti--top .dsh-ti-label{display:none}\n.dsh-ti--top .dsh-ti-metric[data-tone=running] .dsh-ti-short{color:var(--lan-blue-deep)}\n.dsh-ti--top .dsh-ti-metric[data-tone=suspected] .dsh-ti-short{color:var(--ti-warn)}\n.dsh-ti--top .dsh-ti-metric[data-tone=failed] .dsh-ti-short{color:var(--ti-err)}\n.dsh-ti--top .dsh-ti-chevron{flex:none;width:12px;height:12px;margin-inline-start:1px;color:var(--ti-muted);transition:transform .26s cubic-bezier(.2,.8,.2,1),color .18s ease}\n.dsh-ti--top .dsh-ti-trigger:hover .dsh-ti-chevron{color:var(--lan-blue-deep)}\n.dsh-ti--top[data-open=true] .dsh-ti-chevron{transform:rotate(180deg);margin-inline-start:auto;color:var(--ti-muted)}\n.dsh-ti--top[data-open=true] .dsh-ti-label{display:inline}.dsh-ti--top[data-open=true] .dsh-ti-short{display:none}\n.dsh-ti--top .dsh-ti-panel{display:grid;grid-template-rows:0fr;opacity:0;visibility:hidden;pointer-events:none;min-height:0;margin:0;border:0;padding:0;overflow:hidden;transition:grid-template-rows .28s cubic-bezier(.2,.8,.2,1),opacity .2s ease,visibility 0s linear .28s}\n.dsh-ti--top[data-open=true] .dsh-ti-panel{grid-template-rows:1fr;opacity:1;visibility:visible;pointer-events:auto;transition:grid-template-rows .28s cubic-bezier(.2,.8,.2,1),opacity .2s ease,visibility 0s}\n.dsh-ti--top .dsh-ti-panel-inner{min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable;padding:0 16px;max-height:calc(var(--ti-max,calc(100dvh - 64px)) - 43px);color:var(--ti-text);font:400 12.5px/1.58 -apple-system,BlinkMacSystemFont,\"Segoe UI\",\"PingFang SC\",\"Hiragino Sans GB\",sans-serif;font-variant-numeric:tabular-nums;background:var(--ti-surface)}\n.dsh-ti--top[data-open=true] .dsh-ti-panel-inner{padding-top:10px;padding-bottom:15px;border-top:1px solid var(--ti-line)}\n.dsh-ti--top .dsh-ti-panel h2{font-size:13.5px;line-height:1.4;margin:0 0 8px;color:var(--ti-text);font-weight:650;letter-spacing:.015em}\n.dsh-ti--top .dsh-ti-panel h3{font-size:11px;line-height:1.45;margin:12px 0 3px;color:var(--lan-blue-deep);font-weight:650;letter-spacing:.05em;text-transform:uppercase}\n.dsh-ti--top .dsh-ti-section+.dsh-ti-section{border-top:1px solid var(--ti-line);margin-top:12px;padding-top:12px}\n.dsh-ti--top .dsh-ti-facts{display:grid;grid-template-columns:minmax(86px,auto) minmax(0,1fr);gap:4px 14px;margin:0}\n.dsh-ti--top .dsh-ti-facts dt,.dsh-ti--top .dsh-ti-row-meta,.dsh-ti--top .dsh-ti-notice{color:var(--ti-muted)}\n.dsh-ti--top .dsh-ti-facts dd{color:var(--ti-text);margin:0}\n.dsh-ti--top .dsh-ti-panel .dsh-ti-metrics{gap:16px;flex-wrap:wrap;padding:2px 0 4px;border:0;display:flex;align-items:center;font-size:11.5px;color:var(--ti-muted)}\n.dsh-ti--top .dsh-ti-panel .dsh-ti-label{display:inline}.dsh-ti--top .dsh-ti-panel .dsh-ti-short{display:none}\n.dsh-ti--top .dsh-ti-panel p{margin:5px 0;color:var(--ti-text)}\n.dsh-ti--top .dsh-ti-panel ul{list-style:none;padding:0;margin:4px 0 0}\n.dsh-ti--top .dsh-ti-panel li{padding:7px 0;border-top:1px solid var(--ti-line);overflow-wrap:anywhere}\n.dsh-ti--top .dsh-ti-panel li:first-child{border-top:0;padding-top:3px}\n.dsh-ti--top .dsh-ti-row-title{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;color:var(--ti-text);font-weight:600}\n.dsh-ti--top .dsh-ti-row-meta{margin-top:1px;font-size:11.5px}\n@container (max-width:400px){.dsh-ti--top .dsh-ti-trigger{height:32px;min-height:32px;padding:0 9px 0 7px}.dsh-ti--top .dsh-ti-title::before{width:18px;height:18px;font-size:9px}.dsh-ti--top .dsh-ti-trigger-row{gap:6px}.dsh-ti--top .dsh-ti-title{font-size:0;gap:0}.dsh-ti--top .dsh-ti-trigger .dsh-ti-metrics{gap:6px;padding-inline-start:6px;font-size:10.5px}.dsh-ti--top .dsh-ti-session{font-size:10.8px;gap:3px}.dsh-ti--top[data-open=true] .dsh-ti-trigger{height:40px;min-height:40px;padding:0 11px}.dsh-ti--top[data-open=true] .dsh-ti-title{font-size:11.5px}.dsh-ti--top[data-open=true] .dsh-ti-panel-inner{padding-inline:12px}.dsh-ti--top .dsh-ti-facts{grid-template-columns:minmax(74px,auto) minmax(0,1fr);gap:4px 9px}}\n@media(prefers-reduced-motion:reduce){.dsh-ti--top,.dsh-ti--top .dsh-ti-trigger,.dsh-ti--top .dsh-ti-chevron,.dsh-ti--top .dsh-ti-panel{transition:none!important;animation:none!important}}\n\n/* DEV-067 continuous morph: same visible surface/root animates width around fixed horizontal centre, radius capsule→card, header height and downward grid together. */\n.dsh-ti.dsh-ti--top{left:calc(var(--ti-left,8px) + (var(--ti-width,680px) - var(--ti-compact,292px))/2);width:var(--ti-compact,292px);align-items:stretch;overflow:hidden;pointer-events:none;background:var(--ti-surface);border:1px solid var(--ti-line);border-radius:999px;box-shadow:0 2px 8px -2px var(--ti-shadow),inset 0 1px 0 rgba(255,255,255,.65);transition:width .36s cubic-bezier(.2,.8,.2,1),left .36s cubic-bezier(.2,.8,.2,1),border-radius .36s cubic-bezier(.2,.8,.2,1),box-shadow .24s ease,background-color .22s ease}\nbody[data-ds-dark-theme] .dsh-ti.dsh-ti--top,html[data-ds-dark-theme] .dsh-ti.dsh-ti--top{box-shadow:0 3px 12px -3px var(--ti-shadow),inset 0 1px 0 rgba(255,255,255,.08)}\n.dsh-ti--top:not([data-open=true]):hover{background:color-mix(in srgb,var(--ti-surface) 94%,var(--lan-blue) 6%);border-color:color-mix(in srgb,var(--ti-line) 70%,var(--lan-blue) 30%)}\n.dsh-ti--top[data-open=true]{left:var(--ti-left,8px);width:var(--ti-width,680px);align-items:stretch;overflow:hidden;pointer-events:auto;background:var(--ti-surface);border:1px solid var(--ti-line);border-radius:var(--ti-island-radius);box-shadow:0 18px 44px -18px var(--ti-shadow),0 3px 10px rgba(0,0,0,.07)}\n.dsh-ti--top .dsh-ti-trigger,.dsh-ti--top[data-open=true] .dsh-ti-trigger{width:100%;max-width:none;height:34px;min-height:34px;margin:0;padding:0 10px;justify-content:center;background:transparent;border:0;border-radius:inherit;box-shadow:none;cursor:pointer;color:var(--ti-text);transition:height .36s cubic-bezier(.2,.8,.2,1),padding .36s cubic-bezier(.2,.8,.2,1),background-color .2s ease}\n.dsh-ti--top[data-open=true] .dsh-ti-trigger{height:42px;min-height:42px;padding:0 14px;justify-content:center;border-radius:0}\n.dsh-ti--top .dsh-ti-trigger:hover,.dsh-ti--top[data-open=true] .dsh-ti-trigger:hover{background:transparent}\n.dsh-ti--top .dsh-ti-trigger-row,.dsh-ti--top[data-open=true] .dsh-ti-trigger-row{display:flex;align-items:center;justify-content:center;gap:9px;width:max-content;max-width:none;min-width:0;flex:none;margin:0 auto;transition:gap .36s cubic-bezier(.2,.8,.2,1)}\n.dsh-ti--top[data-open=true] .dsh-ti-trigger-row{gap:11px}\n.dsh-ti--top .dsh-ti-trigger .dsh-ti-metrics,.dsh-ti--top[data-open=true] .dsh-ti-trigger .dsh-ti-metrics{display:flex;align-items:center;gap:8px;flex:0 0 auto;min-width:0;padding-inline-start:9px;border-inline-start:1px solid var(--ti-line);color:var(--ti-muted);font-size:11px}\n.dsh-ti--top .dsh-ti-trigger .dsh-ti-label,.dsh-ti--top[data-open=true] .dsh-ti-trigger .dsh-ti-label{display:none}\n.dsh-ti--top .dsh-ti-trigger .dsh-ti-short,.dsh-ti--top[data-open=true] .dsh-ti-trigger .dsh-ti-short{display:inline}\n.dsh-ti--top[data-open=true] .dsh-ti-chevron{transform:rotate(180deg);margin-inline-start:1px}\n.dsh-ti--top .dsh-ti-panel{transition:grid-template-rows .36s cubic-bezier(.2,.8,.2,1),opacity .22s ease,visibility 0s linear .36s}\n.dsh-ti--top[data-open=true] .dsh-ti-panel{transition:grid-template-rows .36s cubic-bezier(.2,.8,.2,1),opacity .24s ease,visibility 0s}\n.dsh-ti--top .dsh-ti-panel-inner{width:100%;box-sizing:border-box;transition:padding .26s ease}\n.dsh-ti--top[data-open=true] .dsh-ti-panel-inner{padding-top:10px;padding-bottom:15px}\n@media(prefers-reduced-motion:reduce){.dsh-ti.dsh-ti--top,.dsh-ti--top *{transition:none!important;animation:none!important}}\n\n/* DEV-074 concave shoulders + original avatar on one neutral SVG surface; root never paints border/shadow/bg. */\n.dsh-ti.dsh-ti--top{background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important;overflow:hidden!important;align-items:stretch;isolation:isolate}\n.dsh-ti.dsh-ti--top[data-open=true]{background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important;overflow:hidden!important}\n.dsh-ti--top .dsh-ti-shape{position:absolute;left:0;top:0;display:block;overflow:visible;pointer-events:none;z-index:0}\n.dsh-ti--top .dsh-ti-shape path{fill:#f4f5f7;stroke:none}\nbody[data-ds-dark-theme] .dsh-ti--top .dsh-ti-shape path,html[data-ds-dark-theme] .dsh-ti--top .dsh-ti-shape path{fill:#2c2c2e}\n.dsh-ti--top .dsh-ti-trigger,.dsh-ti--top[data-open=true] .dsh-ti-trigger{position:relative;z-index:1;background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important}\n.dsh-ti--top .dsh-ti-trigger:hover,.dsh-ti--top[data-open=true] .dsh-ti-trigger:hover{background:transparent!important;border:0!important}\n.dsh-ti--top .dsh-ti-panel{position:relative;z-index:1;transition:grid-template-rows .36s cubic-bezier(.2,.8,.2,1),visibility 0s linear .36s!important;will-change:opacity}\n.dsh-ti--top[data-open=true] .dsh-ti-panel{transition:grid-template-rows .36s cubic-bezier(.2,.8,.2,1),visibility 0s!important}\n.dsh-ti--top .dsh-ti-panel-inner{background:transparent!important;border-top:0!important}\n@media(prefers-reduced-motion:reduce){.dsh-ti--top,.dsh-ti--top *{transition:none!important;animation:none!important}}\n.dsh-ti--top .dsh-ti-title::before,.dsh-ti--top[data-open=true] .dsh-ti-title::before{display:none!important;content:none!important}\n.dsh-ti--top .dsh-ti-title{color:var(--lan-blue-deep)}\n.dsh-ti--top .dsh-ti-avatar{display:block;flex:none;width:24px;height:24px;object-fit:contain;object-position:center;border:0;border-radius:0;padding:0;margin:0;background:transparent;box-shadow:none;filter:none;opacity:1;-webkit-user-drag:none}\n.dsh-ti--top[data-open=true] .dsh-ti-avatar{width:26px;height:26px}\n@media(max-width:370px){.dsh-ti--top .dsh-ti-avatar{width:23px;height:23px}.dsh-ti--top[data-open=true] .dsh-ti-avatar{width:25px;height:25px}}\n\n.dsh-ti--top .dsh-ti-trigger{transition:height .36s cubic-bezier(.2,.8,.2,1),min-height .36s cubic-bezier(.2,.8,.2,1),padding .36s cubic-bezier(.2,.8,.2,1)!important}\n\n@media(prefers-reduced-motion:reduce){.dsh-ti--top,.dsh-ti--top *,.dsh-ti--top *::before,.dsh-ti--top *::after{transition:none!important;animation:none!important}}\n\n@media(prefers-reduced-motion:reduce){.dsh-ti.dsh-ti--top,.dsh-ti.dsh-ti--top[data-open=true],.dsh-ti--top .dsh-ti-trigger,.dsh-ti--top[data-open=true] .dsh-ti-trigger,.dsh-ti--top .dsh-ti-panel,.dsh-ti--top[data-open=true] .dsh-ti-panel,.dsh-ti--top .dsh-ti-chevron,.dsh-ti--top .dsh-ti-panel-inner,.dsh-ti--top *{transition:none!important;animation:none!important}}\n\n/* DEV-076 frozen header: root/surface grows below, the original compact row never reflows or rescales. */\n.dsh-ti.dsh-ti--top .dsh-ti-trigger,.dsh-ti.dsh-ti--top[data-open=true] .dsh-ti-trigger{width:var(--ti-compact,292px)!important;max-width:100%!important;min-width:0!important;height:34px!important;min-height:34px!important;margin:0 auto!important;padding:0 10px!important;justify-content:center!important;flex:0 0 34px!important;gap:0!important;transition:none!important}\n.dsh-ti--top .dsh-ti-trigger-row,.dsh-ti--top[data-open=true] .dsh-ti-trigger-row{display:flex!important;align-items:center!important;justify-content:center!important;width:max-content!important;max-width:none!important;min-width:0!important;flex:none!important;gap:9px!important;margin:0 auto!important;transition:none!important}\n.dsh-ti--top .dsh-ti-title,.dsh-ti--top[data-open=true] .dsh-ti-title{display:inline-flex!important;align-items:center!important;flex:none!important;font-size:0!important;line-height:1.2!important;font-weight:650!important;letter-spacing:.02em!important;gap:0!important;width:auto!important;height:24px!important;color:var(--lan-blue-deep)!important}\n.dsh-ti--top .dsh-ti-title::before,.dsh-ti--top[data-open=true] .dsh-ti-title::before{display:none!important;content:none!important}\n.dsh-ti--top .dsh-ti-avatar,.dsh-ti--top[data-open=true] .dsh-ti-avatar{display:block!important;flex:none!important;width:24px!important;height:24px!important;min-width:24px!important;max-width:24px!important;object-fit:contain!important;object-position:center!important;border:0!important;border-radius:0!important;padding:0!important;margin:0!important;background:transparent!important;box-shadow:none!important;filter:none!important;transform:none!important}\n.dsh-ti--top .dsh-ti-session,.dsh-ti--top[data-open=true] .dsh-ti-session{display:inline-flex!important;align-items:center!important;gap:3px!important;flex:none!important;font-size:10.8px!important;white-space:nowrap!important}\n.dsh-ti--top .dsh-ti-trigger .dsh-ti-metrics,.dsh-ti--top[data-open=true] .dsh-ti-trigger .dsh-ti-metrics{display:flex!important;align-items:center!important;gap:8px!important;flex-wrap:nowrap!important;flex:0 0 auto!important;min-width:0!important;padding-inline-start:9px!important;border-inline-start:1px solid var(--ti-line)!important;font-size:11px!important}\n.dsh-ti--top .dsh-ti-trigger .dsh-ti-short,.dsh-ti--top[data-open=true] .dsh-ti-trigger .dsh-ti-short{display:inline!important}\n.dsh-ti--top .dsh-ti-trigger .dsh-ti-label,.dsh-ti--top[data-open=true] .dsh-ti-trigger .dsh-ti-label{display:none!important}\n.dsh-ti--top .dsh-ti-chevron,.dsh-ti--top[data-open=true] .dsh-ti-chevron{flex:none!important;width:12px!important;height:12px!important;min-width:12px!important;max-width:12px!important;margin-inline-start:1px!important;transform-origin:50% 50%!important}\n@media(max-width:370px){.dsh-ti--top .dsh-ti-avatar,.dsh-ti--top[data-open=true] .dsh-ti-avatar{width:23px!important;height:23px!important;min-width:23px!important;max-width:23px!important}.dsh-ti--top .dsh-ti-title,.dsh-ti--top[data-open=true] .dsh-ti-title{height:23px!important}}\n\n/* DEV-076 chevron outer hit/box stays exactly fixed; only its inner glyph rotates around the box centre. */\n.dsh-ti--top .dsh-ti-chevron,.dsh-ti--top[data-open=true] .dsh-ti-chevron{transform:none!important;transition:none!important}\n.dsh-ti--top .dsh-ti-chevron path{transform-origin:50% 50%!important;transform-box:fill-box!important;transform:rotate(0deg);transition:transform .26s cubic-bezier(.2,.8,.2,1)!important}\n.dsh-ti--top[data-open=true] .dsh-ti-chevron path{transform:rotate(180deg)!important}\n@media(prefers-reduced-motion:reduce){.dsh-ti--top .dsh-ti-chevron path{transition:none!important}}\n";
    const dictionaries = {
      zh: { title:'任务状态', here:'当前会话', across:'跨会话任务', sessionStatus:'状态', active:'运行中', idle:'空闲', queued:'队列',
        plan:'计划', goal:'目标', continuation:'可继续', on:'进行中', off:'未启用', none:'无', yes:'可继续',
        goalPaused:'已暂停', goalBlocked:'受阻', goalComplete:'已完成', goalRounds:'轮',
        running:'运行', suspected:'疑似卡住', failed:'失败 · 24h', slow:'偏慢', waiting:'等你处理', unknown:'状态未知',
        compactRunning:'运行', compactSuspected:'疑卡', compactFailed:'失败', narrow:'任务', unnamed:'未命名对话', naming:'正在读取对话名称…', nameUnavailable:'对话名称暂不可用', current:'当前任务',
        empty:'当前没有任务', noFailures:'近 24 小时暂无观测到的失败', history:'近 24 小时 · 已观测失败', first:'等首个输出', streaming:'输出中',
        retry:'等待恢复或重试', tools:'执行工具', starting:'准备下一步', loading:'正在连接…', unavailable:'暂时取不到任务状态', denied:'任务状态仅对所有者可见',
        partial:'部分任务状态待确认', historyLoading:'正在加载失败记录…', degraded:'失败记录可能不完整',
        cutoff:'仅显示部分明细', last:'上次进展', stale:'正在更新 · 显示上次状态' },
      en: { title:'Task status', here:'This conversation', across:'Across conversations', sessionStatus:'Status', active:'Running', idle:'Idle', queued:'Queued',
        plan:'Plan', goal:'Goal', continuation:'Resume', on:'Active', off:'Not set', none:'None', yes:'Available',
        goalPaused:'Paused', goalBlocked:'Blocked', goalComplete:'Completed', goalRounds:'rounds',
        running:'Running', suspected:'Suspected stall', failed:'Failed · 24h', slow:'Slow', waiting:'Waiting for you', unknown:'Unknown',
        compactRunning:'Run', compactSuspected:'Stall?', compactFailed:'Failed', narrow:'Tasks', unnamed:'Untitled conversation', naming:'Reading conversation name…', nameUnavailable:'Conversation name unavailable', current:'Current tasks',
        empty:'No current tasks', noFailures:'No failures observed in the past 24 hours', history:'Observed failures · past 24h', first:'Waiting for first output', streaming:'Streaming',
        retry:'Waiting for recovery or retry', tools:'Running tools', starting:'Preparing next step', loading:'Connecting…', unavailable:'Task status is unavailable', denied:'Task status is visible to the owner only',
        partial:'Some task states are unconfirmed', historyLoading:'Loading failure history…', degraded:'Failure history may be incomplete',
        cutoff:'Some details are omitted', last:'Last progress', stale:'Updating · showing the last known status' },
    };
    const compactLabels = { running:'compactRunning', suspected:'compactSuspected', failed:'compactFailed' };
    const sameTitles = (a, b) => a.size === b.size && [...a].every(([id, title]) => b.get(id) === title);
    function createFeed(connection) {
      const generation = connection.generation;
      const listeners = new Set();
      let value = { state:'loading', data:null };
      let timer, expiry, request, lastReadAt;
      let owner = generation.getSnapshot();
      const expanded = new Set();
      let disposed = false;
      const publish = (state, data = null) => {
        if (value.state === state && value.data === data) return;
        value = { state, data };
        for (const notify of listeners) notify();
      };
      const forget = (state) => {
        clearTimeout(expiry);
        lastReadAt = undefined;
        publish(state);
      };
      const hold = (next) => {
        clearTimeout(expiry);
        const remaining = MAX_STALE_MS - (performance.now() - lastReadAt);
        if (!value.data || !(remaining > 0)) { forget(next); return; }
        publish('stale', value.data);
        expiry = setTimeout(() => forget(next), remaining);
      };
      const stop = () => { clearTimeout(timer); request?.abort(); request = undefined; };
      const poll = async () => {
        const current = generation.getSnapshot();
        if (disposed || !current || !listeners.size || document.hidden || !navigator.onLine) return;
        const controller = new AbortController();
        request = controller;
        const timeout = setTimeout(() => controller.abort(), 4000);
        try {
          const url = new URL('api/dsh-task-island/snapshot', document.baseURI);
          if (url.origin !== location.origin) throw new Error('not same origin');
          // Ask while expanded even when disabled: Host enforces the current preference.
          if (expanded.size) url.searchParams.set('titles', '1');
          const response = await fetch(url, { credentials:'same-origin', mode:'same-origin', redirect:'error', cache:'no-store', signal:controller.signal });
          if (response.status === 401 || response.status === 403) {
            if (controller === request) forget('denied');
            return;
          }
          if (!response.ok) throw new Error('snapshot unavailable');
          const data = await response.json();
          if (data.version !== 1 || !data.counts || !Array.isArray(data.rows) || !Array.isArray(data.failures)) throw new Error('invalid snapshot');
          if (controller === request && current === generation.getSnapshot()) {
            clearTimeout(expiry);
            lastReadAt = performance.now();
            publish('ready', data);
          }
        } catch {
          if (controller === request && value.state !== 'denied') hold('unavailable');
        } finally {
          clearTimeout(timeout);
          if (controller === request) {
            request = undefined;
            timer = setTimeout(poll, value.state === 'ready' ? refreshInterval(value.data) : 5000);
          }
        }
      };
      const reset = () => {
        stop();
        const current = generation.getSnapshot();
        const next = navigator.onLine ? 'loading' : 'unavailable';
        if (owner !== current) { owner = current; forget(next); }
        else if (value.state !== 'denied') hold(next);
        void poll();
      };
      const detach = generation.subscribe(reset);
      document.addEventListener('visibilitychange', reset);
      window.addEventListener('online', reset);
      window.addEventListener('offline', reset);
      return {
        getSnapshot: () => value,
        setExpanded(owner, open) {
          const before = expanded.size > 0;
          if (open) expanded.add(owner);
          else expanded.delete(owner);
          if (!before && expanded.size) { stop(); void poll(); }
        },
        subscribe(notify) {
          listeners.add(notify);
          if (listeners.size === 1) reset();
          return () => { listeners.delete(notify); if (!listeners.size) { stop(); forget('loading'); } };
        },
        dispose() {
          disposed = true;
          detach(); stop(); listeners.clear(); expanded.clear(); forget('loading');
          document.removeEventListener('visibilitychange', reset);
          window.removeEventListener('online', reset);
          window.removeEventListener('offline', reset);
        },
      };
    }
    function contextFigure(pressure) {
      const used = pressure?.projectedTokens ?? pressure?.pressureTokens;
      const limit = pressure?.contextWindow;
      if (!Number.isFinite(used) || !Number.isFinite(limit) || limit <= 0) return null;
      return { used, limit, percent:Math.min(100, Math.max(0, Math.round(used / limit * 100))) };
    }
    // GoalProjection is null without a goal, otherwise { goal: GoalSnapshot, roundsStarted, ... }.
    // The projection carries the durable phase only; a present goal may be paused, blocked or complete.
    const goalLabels = { active:'on', paused:'goalPaused', blocked:'goalBlocked', complete:'goalComplete' };
    function goalFigure(projection) {
      const snapshot = projection?.goal;
      if (!Object.hasOwn(goalLabels, snapshot?.phase)) return null;
      const started = Number.isSafeInteger(projection.roundsStarted) && projection.roundsStarted >= 0 ? projection.roundsStarted : null;
      const limit = Number.isSafeInteger(snapshot.maxGoalRounds) && snapshot.maxGoalRounds > 0 ? snapshot.maxGoalRounds : null;
      return { phase:snapshot.phase, started, limit };
    }
    // Match QueueDock during the handoff from optimistic submissions to the inbox.
    function queueSize(pending, inbox) {
      if (!pending) return undefined;
      const inChat = new Set(), queued = new Set();
      let count = 0;
      for (const item of pending) {
        if (item.placement === 'transcript') inChat.add(item.requestId);
        else if (item.requestId == null) count++;
        else queued.add(item.requestId);
      }
      for (const { source } of inbox?.['next-turn'] ?? []) {
        if (source?.kind === 'user' && source.rpcId != null) {
          if (inChat.has(source.rpcId)) continue;
          queued.delete(source.rpcId);
        }
        count++;
      }
      return count + queued.size;
    }
    function panelBounds(left, width, viewport, centered) {
      // In the stock utilities slot the collapsed trigger may be only a few glyphs wide.
      if (centered) return { left, width };
      const available = Math.max(0, viewport - 16);
      const size = Math.min(available, Math.max(width, 304));
      return { left:Math.max(8, Math.min(left + width - size, viewport - 8 - size)), width:size };
    }
    const fact = (label, value) => h(React.Fragment, { key:label }, h('dt', null, label), h('dd', null, value));
    function SessionDetails({ useProjection, sessionState, queued, t, numbers }) {
      const plan = useProjection('plan');
      const goal = useProjection('goal');
      const continuation = useProjection('conversationContinuation');
      const planActive = plan && (plan.pending ? !plan.active : plan.active);
      const format = value => Number.isFinite(value) ? numbers.format(Math.round(value)) : '—';
      const goalView = goalFigure(goal);
      const rounds = goalView?.started > 0
        ? `${numbers.format(goalView.started)}${goalView.limit ? `/${numbers.format(goalView.limit)}` : ''} ${t('goalRounds')}` : '';
      const goalState = goalView ? [t(goalLabels[goalView.phase]), rounds].filter(Boolean).join(' · ') : t('none');
      return h('section', { className:'dsh-ti-section', 'data-testid':'task-console', 'aria-label':t('here') },
        h('h2', null, t('here')),
        h('dl', { className:'dsh-ti-facts' },
          fact(t('sessionStatus'), sessionState),
          fact(t('queued'), format(queued)),
          fact(t('plan'), planActive ? t('on') : t('off')),
          fact(t('goal'), goalState),
          fact(t('continuation'), continuation ? t('yes') : t('none'))));
    }
    function makeWidget(ctx, feed) {
      const translate = ctx.locale.bind(NS);
      const subscribeLocale = listener => ctx.locale.subscribe(listener);
      const readLocale = () => ctx.locale.getSnapshot();
    // DEV-074 single concave shoulder silhouette; progress only changes width/height and gently shoulder depth/bottom radius.
    function tiShapePath(w,h,p){
      const q=Math.max(0,Math.min(1,p)), k=0.55228475, n=7*(1-0.35*q);
      // The body is inset by n on both sides; tangency to that body (never to original w/0) prevents any out-bulge at the foot.
      const rb=Math.min(15+(Math.min(24,h/2)-15)*q,Math.max(0,(w-2*n)/2-0.01));
      const c1=n*0.343, c2=n*0.743, cy=n*0.286, by=n+1, f=x=>x.toFixed(2);
      const right=w-n, left=n, rightCtrl=right-rb+rb*k, leftCtrl=left+rb-rb*k;
      return 'M 0 0 L '+f(w)+' 0 C '+f(w-c1)+' 0 '+f(w-c2)+' '+f(cy)+' '+f(right)+' '+f(by)+' L '+f(right)+' '+f(h-rb)+' C '+f(right)+' '+f(h-rb+rb*k)+' '+f(rightCtrl)+' '+f(h)+' '+f(right-rb)+' '+f(h)+' L '+f(left+rb)+' '+f(h)+' C '+f(leftCtrl)+' '+f(h)+' '+f(left)+' '+f(h-rb+rb*k)+' '+f(left)+' '+f(h-rb)+' L '+f(left)+' '+f(by)+' C '+f(c2)+' '+f(cy)+' '+f(c1)+' 0 0 0 Z';
    }
      return function TaskIsland({ sessionId, useSessions, useSession, useProjection }) {
        const lang = useSyncExternalStore(subscribeLocale, readLocale).active;
        const { state, data } = useSyncExternalStore(feed.subscribe, feed.getSnapshot);
        const root = useRef(null), trigger = useRef(null);
        const shapeSvg = useRef(null), shapeFill = useRef(null), shapePanel = useRef(null);
        const shape = useRef({ p:0, from:0, to:0, start:0, raf:0 });
        const [open, setOpen] = useState(false);
        const uid = useId(), panelId = uid + '-panel';
        const t = key => translate(key);
        const running = useSession(session => session.running);
        const queued = queueSize(useSession(session => session.pendingSubmissions), useProjection('inbox'));
        const sessionState = running === true ? t('active') : running === false ? t('idle') : t('unknown');
        const liveComplete = data?.live === 'ready';
        const nativeTitles = useSessions(list => {
          const result = new Map();
          if (data?.preferences?.showTitles === false) return result;
          for (const { sessionId: rowId } of [...(data?.rows ?? []), ...(data?.failures ?? [])]) {
            const title = list.byId[rowId]?.title?.trim();
            if (title && title !== rowId) result.set(rowId, title);
          }
          return result;
        }, sameTitles);
        const numbers = new Intl.NumberFormat(lang);
        const count = key => {
          if (!data) return '—';
          const exact = key === 'failed' ? data.history === 'ready' : liveComplete || key === 'unknown';
          return (exact ? '' : '≥') + numbers.format(data.counts[key]);
        };
        const shortTime = new Intl.DateTimeFormat(lang, { hour:'2-digit', minute:'2-digit' });
        const longTime = new Intl.DateTimeFormat(lang, { month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' });
        const today = new Date(data?.now ?? Date.now()).toDateString();
        const time = value => {
          if (!Number.isFinite(value)) return null;
          const date = new Date(value);
          if (!Number.isFinite(date.getTime())) return null;
          return h('time', { dateTime:date.toISOString(), title:longTime.format(date) }, (date.toDateString() === today ? shortTime : longTime).format(date));
        };
        const paintShape = (w,h,p) => { if (!w||!h||!shapeFill.current||!shapeSvg.current) return; const d=tiShapePath(w,h,p); shapeFill.current.setAttribute('d',d); shapeSvg.current.setAttribute('width',w); shapeSvg.current.setAttribute('height',h); shapeSvg.current.setAttribute('viewBox','0 0 '+w+' '+h); if(shapePanel.current){const op=Math.max(0,Math.min(1,(p-0.88)/0.10));shapePanel.current.style.opacity=op.toFixed(3);shapePanel.current.style.pointerEvents=op>0.5?'auto':'none';} };
        const drawShape = timestamp => { const el=root.current; if(!el) return; const a=shape.current; if(!a.start)a.start=timestamp; const raw=Math.max(0,Math.min(1,(timestamp-a.start)/360)); let lo=0,hi=1,tt=raw; for(let i=0;i<12;i++){tt=(lo+hi)/2;const z=1-tt;const x=3*z*z*tt*.2+3*z*tt*tt*.8+tt*tt*tt;if(x<raw)lo=tt;else hi=tt;} const z=1-tt,eu=3*z*z*tt*.8+3*z*tt*tt+tt*tt*tt; a.p=a.from+(a.to-a.from)*eu; const r=el.getBoundingClientRect(); paintShape(r.width,r.height,a.p); if(raw<1){a.raf=requestAnimationFrame(drawShape);}else{a.p=a.to;a.start=0;a.raf=0;paintShape(r.width,r.height,a.p);} };
        const expand = next => { const a=shape.current; const target=next?1:0; if(a.raf)cancelAnimationFrame(a.raf); a.from=a.p; a.to=target; a.start=0; setOpen(next); feed.setExpanded(uid,next); const paint=()=>{const el=root.current;if(el){const r=el.getBoundingClientRect();paintShape(r.width,r.height,a.p);}}; if(typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches){a.p=target;a.from=target;a.raf=0;requestAnimationFrame(paint);}else{a.raf=requestAnimationFrame(drawShape);} };
        // Public accessible layout only: semantic <header> supplies the separator lower edge, and official unhashed data-chat-flow nodes give the actual conversation reading column. No private class names, stores, or DOM writes.
        useLayoutEffect(() => {
          const el = root.current;
          if (!el) return undefined;
          let frame = 0, timer = null, last = '', ro = null, bound = [];
          const hiddenNow = () => { try { return typeof document !== 'undefined' && document.hidden === true; } catch (_) { return false; } };
          const bindTargets = (header, editor, columns) => {
            if (typeof ResizeObserver !== 'function') return;
            const targets = [document.body, header, ...(columns || []), editor].filter(Boolean);
            if (ro && targets.length === bound.length && targets.every((node, i) => node === bound[i])) return;
            try { ro?.disconnect(); } catch (_) {}
            ro = new ResizeObserver(measure);
            for (const node of targets) { try { ro.observe(node); } catch (_) {} }
            bound = targets;
          };
          const apply = () => {
            let header = null, editor = null, cols = [];
            try {
              header = [...document.querySelectorAll('header')].find(node => { const r = node.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0; }) || null;
              editor = document.querySelector('[contenteditable="true"][role="textbox"]');
              cols = [...document.querySelectorAll('[data-chat-flow]')];
              const hide = state => { bindTargets(header, editor, cols); const key = 'hidden:' + state; if (key === last) return; last = key; el.style.visibility = 'hidden'; el.dataset.tiAnchor = state; };
              if (!header) { hide('hidden-no-header'); return; }
              const hr = header.getBoundingClientRect();
              const er = editor?.getBoundingClientRect();
              // rc4 ships data-chat-flow only as an internal ChatView read-only marker, not a documented public layout API. Treat it as an observed, optional hint; never write it. If absent, use an accessible composer-based fallback; if neither yields a sane rectangle, hide instead of guessing or polluting the UI.
              const columns = cols.map(node => ({ node, rect: node.getBoundingClientRect() })).filter(item => item.rect.width > 0 && item.rect.height > 0 && item.node.getClientRects().length > 0);
              let left, width, anchor;
              if (columns.length) {
                const col = columns.reduce((best, item) => item.rect.width > best.rect.width ? item : best).rect;
                left = col.left; width = col.width; anchor = 'observed-chat-flow';
              } else if (er && Number.isFinite(er.width) && er.width >= 240) {
                // Fallback only: rc4 visible reading column is 32px narrower than the composer card measured from the public editable textbox. Center within the semantic header.
                width = Math.round(er.width + 4 - 32);
                left = hr.left + (hr.width - width) / 2;
                anchor = 'accessible-composer-fallback';
              } else { hide('hidden-no-anchor'); return; }
              const top = Math.max(0, Math.round(hr.bottom * 100) / 100);
              left = Math.max(4, left);
              width = Math.min(width, Math.max(80, window.innerWidth - left - 4));
              if (!Number.isFinite(top) || !Number.isFinite(left) || !Number.isFinite(width) || width < 240 || top >= window.innerHeight) { hide('hidden-invalid-geometry'); return; }
              const budget = er && er.top > top + 120 ? er.top - top - 14 : window.innerHeight - top - 16;
              const max = Math.max(140, Math.floor(budget));
              bindTargets(header, editor, cols);
              // DEV-113 perf: only a changed geometry signature writes CSS variables/styles; scroll/resize/RO are rAF-coalesced.
              const key = ['v', top, left, width, max, window.innerWidth, window.innerHeight, anchor].join('|');
              if (key === last) return;
              last = key;
              el.dataset.tiAnchor = anchor;
              el.style.setProperty('--ti-top', top + 'px');
              el.style.setProperty('--ti-left', left + 'px');
              el.style.setProperty('--ti-width', width + 'px');
              el.style.setProperty('--ti-max', max + 'px');
              el.style.display = 'flex';
              el.style.visibility = 'visible';
              const row = el.querySelector('.dsh-ti-trigger-row');
              const natural = row ? row.getBoundingClientRect().width : 0;
              if (!openRef.current && natural > 0) { const compact = Math.min(width, Math.ceil(natural + 22)); if (el.style.getPropertyValue('--ti-compact') !== compact + 'px') el.style.setProperty('--ti-compact', compact + 'px'); }
              feed.setExpanded(uid, openRef.current);
            } catch (_) {
              try { bindTargets(header, editor, cols); } catch (_) {}
              const key = 'hidden:hidden-measure-error';
              if (key !== last) { last = key; el.style.visibility = 'hidden'; el.dataset.tiAnchor = 'hidden-measure-error'; }
            }
          };
          const measure = () => {
            if (hiddenNow() || frame) return;
            if (typeof requestAnimationFrame !== 'function') { apply(); return; }
            frame = requestAnimationFrame(() => { frame = 0; apply(); });
          };
          const onVisibility = () => {
            if (hiddenNow()) { if (frame) { cancelAnimationFrame(frame); frame = 0; } if (timer !== null) { clearInterval(timer); timer = null; } }
            else { measure(); if (timer === null) timer = setInterval(measure, 1500); }
          };
          window.addEventListener('resize', measure);
          window.addEventListener('scroll', measure, true);
          document.addEventListener('visibilitychange', onVisibility);
          if (!hiddenNow()) { apply(); timer = setInterval(measure, 1500); }
          return () => { if (frame) cancelAnimationFrame(frame); if (ro) ro.disconnect(); if (timer !== null) clearInterval(timer); window.removeEventListener('resize', measure); window.removeEventListener('scroll', measure, true); document.removeEventListener('visibilitychange', onVisibility); };
        }, [uid, sessionId]);
        const openRef = useRef(open); openRef.current = open;
        useEffect(() => { setOpen(false); feed.setExpanded(uid, false); }, [sessionId]);
        useEffect(() => () => feed.setExpanded(uid, false), [uid]);
        useEffect(() => { const paint=()=>{const el=root.current;if(el){const r=el.getBoundingClientRect();if(r.width>0)paintShape(r.width,r.height,shape.current.p);}}; const ro=typeof ResizeObserver==='function'?new ResizeObserver(paint):null; if(ro&&root.current)ro.observe(root.current); requestAnimationFrame(paint); return ()=>{if(ro)ro.disconnect();if(shape.current.raf)cancelAnimationFrame(shape.current.raf);}; }, []);
        useEffect(() => {
          if (!open) return undefined;
          const outside = event => { const r = root.current; if (r && event.target instanceof Node && !r.contains(event.target)) expand(false); };
          const key = event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); expand(false); trigger.current?.focus(); } };
          document.addEventListener('pointerdown', outside, true);
          document.addEventListener('keydown', key);
          return () => { document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', key); };
        }, [open, uid]);
        const notices = data ? [state === 'stale' && t('stale'), !liveComplete && t('partial'), data.history === 'degraded' && t('degraded'), data.history === 'loading' && t('historyLoading')].filter(Boolean) : [t(state)];
        const status = [...notices, data?.truncated && t('cutoff')].filter(Boolean).join(' · ');
        const rowDetails = (row, failure) => {
          const hostTitle = row.title?.trim();
          const title = data?.preferences?.showTitles === false ? t(failure ? 'failed' : 'current') : nativeTitles.get(row.sessionId) || (hostTitle !== row.sessionId && hostTitle) || t(row.titleUnavailable ? 'nameUnavailable' : row.title === null || hostTitle === row.sessionId ? 'unnamed' : 'naming');
          const stage = row.status && row.status !== 'waiting' && row.status !== 'unknown' && t(row.stage);
          const progress = (row.status === 'slow' || row.status === 'suspected') && time(row.lastProgressAt);
          return h('li', { key:row.sessionId + ':' + row.turn }, h('strong', null, h('bdi', { className:'dsh-ti-row-title', title }, title)), h('div', { className:'dsh-ti-row-meta' }, failure ? time(row.endedAt) : h(React.Fragment, null, t(row.status), stage && ' · ' + stage, progress && h(React.Fragment, null, ' · ' + t('last') + ' ', progress))));
        };
        const counts = compact => h(compact ? 'span' : 'div', { className:'dsh-ti-metrics', 'aria-hidden':compact || undefined }, metrics.map(key => h('span', { key, className:'dsh-ti-metric', 'data-tone':data?.counts[key] > 0 ? key : 'quiet' }, h('span', { className:'dsh-ti-dot', 'aria-hidden':true }), h('span', { className:'dsh-ti-label' }, t(key)), compact && h('span', { className:'dsh-ti-short' }, t(compactLabels[key])), h('b', null, count(key)))));
        const summary = [t('here'), sessionState, queued > 0 && t('queued') + ' ' + numbers.format(queued), t('across'), ...metrics.map(key => t(key) + ' ' + count(key))];
        const summaryId = uid + '-summary';
        const details = h(React.Fragment, null, h(SessionDetails, { useProjection, sessionState, queued, t, numbers }), h('section', { className:'dsh-ti-section', 'aria-label':t('across') }, h('h2', null, t('across')), counts(false), status && h('p', { className:'dsh-ti-notice', role:'status' }, status), data && h(React.Fragment, null, data.rows.length ? h('ul', { 'aria-label':t('current') }, data.rows.map(row => rowDetails(row, false))) : liveComplete && h('p', null, t('empty')), data.failures.length ? h(React.Fragment, null, h('h3', null, t('history')), h('ul', null, data.failures.map(row => rowDetails(row, true)))) : !data.rows.length && data.history === 'ready' && h('p', null, t('noFailures')))));
        const capsule = h('div', { className:'dsh-ti dsh-ti--top', ref:root, 'data-testid':'task-notch', 'data-open':open ? 'true' : 'false' },
          h('svg',{className:'dsh-ti-shape','aria-hidden':true,ref:shapeSvg},h('path',{ref:shapeFill})),
          h('span', { id:summaryId, hidden:true }, summary.filter(Boolean).join(' · ')),
          h('button', { ref:trigger, type:'button', className:'dsh-ti-trigger', 'aria-expanded':open, 'aria-controls':panelId, 'aria-describedby':summaryId, onClick:() => expand(!open) }, h('span', { className:'dsh-ti-trigger-row' }, h('span', { className:'dsh-ti-title' }, h('img',{className:'dsh-ti-avatar',src:'/api/dsh-task-island/avatar-v1.png',alt:'',draggable:false}),t('narrow')), h('span', { className:'dsh-ti-session', 'data-tone':running ? 'running' : 'quiet', 'aria-hidden':true }, h('span', { className:'dsh-ti-dot' }), h('span', { className:'dsh-ti-session-state' }, sessionState)), counts(true), h('svg', { className:'dsh-ti-chevron', viewBox:'0 0 12 12', width:12, height:12, fill:'none', 'aria-hidden':true }, h('path', { d:'M3 4.5L6 7.5L9 4.5', stroke:'currentColor', strokeWidth:1.5, strokeLinecap:'round', strokeLinejoin:'round' })))),
          h('section', { id:panelId, ref:shapePanel, className:'dsh-ti-panel', 'aria-label':t('title'), 'aria-hidden':!open, tabIndex:open ? 0 : -1 }, h('div', { className:'dsh-ti-panel-inner' }, details)));
        return ReactDOM.createPortal(capsule, document.body);
      };
    }
    return {
      inject:['slots', 'locale', 'connection'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, dictionaries), 'task-island: locale');
        ctx.effect(() => { const sheet = document.createElement('style'); sheet.textContent = styles; document.head.append(sheet); return () => sheet.remove(); }, 'task-island: styles');
        const feed = createFeed(ctx.connection);
        ctx.effect(() => () => feed.dispose(), 'task-island: snapshot feed');
        // DEV-064 top critical-information island: registered once in the public session header utilities as an activity anchor; the visible card portals to document.body and is fixed to the semantic header separator / conversation reading column. Old top-right pill and bottom island are gone.
        ctx.slots.inject(HEADER_UTILITIES, () => ctx.slots.register({ name:HEADER_UTILITIES, id:'dsh-task-island', order:8, priority:owner.priority, registrant:owner.registrant }, makeWidget(ctx, feed)));
      },
    };
  },
});
