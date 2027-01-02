/* Lanverse Omni · Omni 小鲸鱼 UI (0.16.1 — Lanlan live rig + token-only light bubble)
 * Original overlay pet on the official shell.overlay slot. The face/body comes from the embedded, unmodified user
 * Lanlan v2 rig (canvas 230x360, persistent single instance/timeline) plus a lossless 480x753 transcode of the user
 * base image. Old four-state Lanverse images are archived and no longer embedded or swapped at runtime.
 * rc3 desktop visibility: root sits at z-index 15 — above host composerSeat z-index 9/white fade and below host
 * overlayLayer/diagnostics z-index 20. The original z-index 1 was painted underneath real active-conversation chrome.
 */
const OMNI_WHALE_CSS = ".lv-wh-root,.lv-wh-root *{box-sizing:border-box}\n.lv-wh-root{position:fixed!important;inset:0!important;z-index:15!important;pointer-events:none!important;-webkit-app-region:initial!important;app-region:initial!important;isolation:isolate;color-scheme:light;--wh-focus:#087b95;--wh-accent:#067c99;--wh-accent-2:#149fbd;--wh-ink:#0c2b36;--wh-dim:#4c7480;--wh-bubble-top:#ffffff;--wh-bubble-bottom:#eeeeef;--wh-bubble-border:rgba(10,112,134,.22);--wh-bubble-tail:rgba(10,112,134,.22);--wh-bubble-shadow:0 18px 32px -18px rgba(8,62,78,.36),0 3px 10px -4px rgba(8,62,78,.16);--wh-menu-bg:rgba(249,255,254,.97);--wh-menu-border:rgba(8,108,128,.22);--wh-menu-hover:rgba(8,126,150,.09);--wh-chip:#0b7b94;--wh-gear-bg:rgb(249,249,250,.93);--wh-gear-border:rgba(9,105,125,.26);--wh-gear-ink:#0b5d72;--wh-gear-shadow:0 6px 16px -8px rgba(5,56,72,.45);--wh-launcher-bg:rgb(247,247,248,.95);--wh-launcher-border:rgba(8,112,134,.26);--wh-art-glow:drop-shadow(0 10px 14px rgba(7,71,96,.24))}\n.lv-wh-root[data-wh-theme=\"dark\"]{color-scheme:dark;--wh-focus:#7ce7ff;--wh-accent:#62e1ff;--wh-accent-2:#9df2ff;--wh-ink:#e8f9ff;--wh-dim:#8abccc;--wh-bubble-top:#0d2838;--wh-bubble-bottom:#071a26;--wh-bubble-border:rgba(110,224,255,.3);--wh-bubble-tail:rgba(110,224,255,.3);--wh-bubble-shadow:0 20px 38px -18px rgba(0,4,10,.78),0 0 26px -14px rgba(60,204,255,.5);--wh-menu-bg:rgba(8,29,42,.97);--wh-menu-border:rgba(110,224,255,.28);--wh-menu-hover:rgba(115,225,255,.1);--wh-chip:#7ee8ff;--wh-gear-bg:rgba(7,30,43,.9);--wh-gear-border:rgba(116,226,255,.36);--wh-gear-ink:#d9f8ff;--wh-gear-shadow:0 6px 16px -8px rgba(0,0,0,.7);--wh-launcher-bg:rgba(8,30,42,.93);--wh-launcher-border:rgba(110,224,255,.34);--wh-art-glow:drop-shadow(0 12px 16px rgba(0,12,24,.5))}\n.lv-wh-root :focus{outline:none}\n.lv-wh-root button{font:inherit;margin:0;-webkit-tap-highlight-color:transparent}\n.lv-wh-pet{position:fixed;width:var(--wh-size,150px);height:var(--wh-size,150px);pointer-events:none!important;z-index:2;transition:filter .2s ease}\n.lv-wh-character{position:relative;display:block;width:100%;height:100%;padding:0;border:0;background:none;cursor:grab;pointer-events:auto!important;touch-action:none;user-select:none;-webkit-user-select:none;border-radius:50%;isolation:isolate}\n.lv-wh-character:focus-visible{outline:3px solid var(--wh-focus);outline-offset:5px}\n.lv-wh-pet[data-dragging=\"true\"] .lv-wh-character{cursor:grabbing}\n.lv-wh-character:active{cursor:grabbing}\n.lv-wh-aura{position:absolute;left:9%;right:9%;bottom:1%;height:18%;border-radius:50%;background:radial-gradient(ellipse at center,rgba(45,190,240,.34),rgba(45,190,240,0) 72%);filter:blur(2px);pointer-events:none}\n.lv-wh-root[data-wh-theme=\"dark\"] .lv-wh-aura{background:radial-gradient(ellipse at center,rgba(64,214,255,.3),rgba(64,214,255,0) 72%)}\n.lv-wh-bob{position:absolute;inset:0;display:block;transform-origin:50% 62%;animation:lv-wh-float var(--wh-float,4.8s) ease-in-out infinite;will-change:transform;pointer-events:none}\n.lv-wh-pet[data-pet-state=\"report-happy\"] .lv-wh-bob{--wh-float:2.9s}\n.lv-wh-pet[data-pet-state=\"sleepy\"] .lv-wh-bob{--wh-float:6.2s}\n.lv-wh-pet[data-dragging=\"true\"] .lv-wh-bob{animation:none!important;transform:translateY(-4px) rotate(-4deg) scale(1.04)}\n.lv-wh-pet:not([data-dragging=\"true\"]) .lv-wh-character:active .lv-wh-bob{animation:none!important;transform:translateY(1px) scale(.965)}\n.lv-wh-facing{position:absolute;inset:0;display:block;transform:scaleX(1);transform-origin:50% 55%;pointer-events:none}\n.lv-wh-facing[data-facing=\"right\"]{transform:scaleX(-1)}\n.lv-wh-art-img{display:block;width:100%;height:100%;object-fit:contain;filter:var(--wh-art-glow);pointer-events:none;user-select:none;-webkit-user-drag:none}\n.lv-wh-pet[data-pet-state=\"report-happy\"] .lv-wh-art-img{filter:var(--wh-art-glow) brightness(1.035)}\n.lv-wh-pet[data-art-source=\"placeholder\"] .lv-wh-facing[data-facing=\"right\"],.lv-wh-pet[data-art-source=\"placeholder\"] .lv-wh-facing{transform:none}\n.lv-wh-slot{position:absolute;inset:4%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;border-radius:42% 46% 44% 48%/44% 40% 48% 46%;background:radial-gradient(120% 110% at 30% 18%,#53d8ff 0%,#2688ec 36%,#1049b5 70%,#0a277d 100%);border:1.5px dashed rgba(224,250,255,.72);box-shadow:inset 0 2px 10px rgba(203,247,255,.35),0 10px 22px -14px rgba(5,26,86,.7);color:#f6f6f7;text-align:center;overflow:hidden;pointer-events:none}\n.lv-wh-slot::before{content:\"\";position:absolute;inset:-30% -10% auto -10%;height:56%;border-radius:50%;background:radial-gradient(ellipse at center,rgba(255,255,255,.36),rgba(255,255,255,0) 70%);transform:rotate(-12deg)}\n.lv-wh-slot-kicker{position:relative;font-size:clamp(8px,.72em,10px);letter-spacing:.14em;text-transform:uppercase;opacity:.82;line-height:1.2}\n.lv-wh-slot-name{position:relative;font-size:clamp(15px,1.42em,22px);font-weight:750;letter-spacing:.02em;line-height:1.25;text-shadow:0 1px 5px rgba(4,28,86,.45)}\n.lv-wh-slot-note{position:relative;margin-top:3px;padding:1px 7px;border-radius:999px;background:rgba(4,27,72,.42);border:1px solid rgba(184,242,255,.36);font-size:clamp(8px,.72em,10px);line-height:1.5;letter-spacing:.06em;white-space:nowrap}\n.lv-wh-slot-state{position:absolute;left:50%;bottom:6%;transform:translateX(-50%);font-size:clamp(7px,.62em,9px);letter-spacing:.04em;opacity:.74;white-space:nowrap}\n.lv-wh-ripple{position:absolute;inset:6%;border-radius:50%;border:1.5px solid rgba(112,228,255,.7);pointer-events:none;animation:lv-wh-ripple .7s ease-out forwards}\n.lv-wh-root[data-wh-theme=\"light\"] .lv-wh-ripple{border-color:rgba(14,139,171,.55)}\n.lv-wh-mote{position:absolute;border-radius:50%;background:radial-gradient(circle at 32% 30%,#f5f5f6 0%,#78e3ff 44%,rgba(56,167,255,.28) 72%,rgba(56,167,255,0) 100%);box-shadow:0 0 8px rgba(98,220,255,.52);opacity:.72;pointer-events:none;animation:lv-wh-mote var(--wh-mote-dur,7s) ease-in-out infinite}\n.lv-wh-mote.m1{width:9px;height:9px;left:2%;top:34%;--wh-mote-dur:6.8s;animation-delay:-1.2s}\n.lv-wh-mote.m2{width:6px;height:6px;right:1%;top:15%;--wh-mote-dur:8.2s;animation-delay:-3.6s}\n.lv-wh-mote.m3{width:4px;height:4px;right:10%;bottom:4%;--wh-mote-dur:9s;animation-delay:-5s;opacity:.55}\n.lv-wh-root[data-wh-theme=\"light\"] .lv-wh-mote{box-shadow:0 0 7px rgba(47,183,222,.4);opacity:.62}\n.lv-wh-state-chip{position:absolute;left:-2px;top:-2px;z-index:4;pointer-events:none;display:inline-flex;align-items:center;height:20px;padding:0 7px;border-radius:999px;font:650 10px/1 -apple-system,BlinkMacSystemFont,\"PingFang SC\",\"Microsoft YaHei\",system-ui,sans-serif;letter-spacing:.03em;color:var(--wh-chip);background:var(--wh-menu-bg);border:1px solid var(--wh-menu-border);box-shadow:var(--wh-gear-shadow);white-space:nowrap}\n.lv-wh-bubble-wrap{position:absolute;z-index:8;width:min(304px,calc(100vw - 24px));pointer-events:auto!important;cursor:pointer;animation:lv-wh-pop .36s cubic-bezier(.2,.9,.25,1.12) both;transform-origin:calc(100% - 32px) 100%;outline:none}\n.lv-wh-pet[data-anchor-y=\"b\"] .lv-wh-bubble-wrap{bottom:calc(100% + 12px)}\n.lv-wh-pet[data-anchor-y=\"t\"] .lv-wh-bubble-wrap{top:calc(100% + 12px)}\n.lv-wh-pet[data-anchor-x=\"r\"] .lv-wh-bubble-wrap{right:-4px}\n.lv-wh-pet[data-anchor-x=\"l\"] .lv-wh-bubble-wrap{left:-4px;transform-origin:32px 100%}\n.lv-wh-pet[data-anchor-x=\"r\"][data-anchor-y=\"t\"] .lv-wh-bubble-wrap{transform-origin:calc(100% - 32px) 0%}\n.lv-wh-pet[data-anchor-x=\"l\"][data-anchor-y=\"t\"] .lv-wh-bubble-wrap{transform-origin:32px 0%}\n.lv-wh-bubble{position:relative;display:block;width:100%;padding:11px 14px 11px 14px;border-radius:20px;border:1px solid var(--wh-bubble-border);background:linear-gradient(155deg,var(--wh-bubble-top) 0%,var(--wh-bubble-bottom) 100%);box-shadow:var(--wh-bubble-shadow);color:var(--wh-ink);font:500 13.5px/1.56 -apple-system,BlinkMacSystemFont,\"SF Pro Text\",\"PingFang SC\",\"Hiragino Sans GB\",\"Microsoft YaHei\",system-ui,sans-serif;letter-spacing:.005em;text-align:left;overflow-wrap:anywhere;-webkit-backdrop-filter:blur(14px) saturate(130%);backdrop-filter:blur(14px) saturate(130%)}\n.lv-wh-tail{position:absolute;width:14px;height:14px;background:var(--wh-bubble-bottom);border:1px solid var(--wh-bubble-border);transform:rotate(45deg);pointer-events:none}\n.lv-wh-pet[data-anchor-y=\"b\"] .lv-wh-tail{bottom:-7px;border-top:0;border-left:0}\n.lv-wh-pet[data-anchor-y=\"t\"] .lv-wh-tail{top:-7px;border-bottom:0;border-right:0;background:var(--wh-bubble-top)}\n.lv-wh-pet[data-anchor-x=\"r\"] .lv-wh-tail{right:31px}\n.lv-wh-pet[data-anchor-x=\"l\"] .lv-wh-tail{left:31px}\n.lv-wh-bubble-head{display:flex;align-items:center;gap:6px;margin-bottom:4px;min-width:0;line-height:1.3}\n.lv-wh-bubble-mark{flex:0 0 auto;width:7px;height:7px;border-radius:50%;background:radial-gradient(circle at 32% 30%,#c9f8ff,#32b5e8 62%,#0b7bae);box-shadow:0 0 0 2px color-mix(in srgb,var(--wh-accent) 16%,transparent)}\n.lv-wh-bubble-tag{flex:1 1 auto;min-width:0;font-size:11px;font-weight:700;line-height:1.35;letter-spacing:.06em;color:var(--wh-accent);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.lv-wh-bubble-text{display:block;font-variant-numeric:tabular-nums}\n.lv-wh-text-in{display:inline;animation:lv-wh-text-in .26s ease both}\n.lv-wh-menu{position:absolute;z-index:10;width:228px;padding:6px;border-radius:16px;border:1px solid var(--wh-menu-border);background:var(--wh-menu-bg);box-shadow:var(--wh-bubble-shadow);color:var(--wh-ink);font:500 12.5px/1.4 -apple-system,BlinkMacSystemFont,\"SF Pro Text\",\"PingFang SC\",\"Microsoft YaHei\",system-ui,sans-serif;pointer-events:auto!important;-webkit-backdrop-filter:blur(16px) saturate(135%);backdrop-filter:blur(16px) saturate(135%);animation:lv-wh-menu-in .2s ease both}\n.lv-wh-pet[data-anchor-y=\"b\"] .lv-wh-menu{bottom:calc(100% + 10px)}\n.lv-wh-pet[data-anchor-y=\"t\"] .lv-wh-menu{top:calc(100% + 10px)}\n.lv-wh-pet[data-anchor-x=\"r\"] .lv-wh-menu{right:-4px}\n.lv-wh-pet[data-anchor-x=\"l\"] .lv-wh-menu{left:-4px}\n.lv-wh-menu-head{display:flex;align-items:center;gap:8px;padding:7px 9px 8px;border-bottom:1px solid color-mix(in srgb,var(--wh-ink) 10%,transparent);margin-bottom:4px;min-width:0}\n.lv-wh-menu-head-mark{flex:0 0 auto;display:grid;place-items:center;width:26px;height:26px;border-radius:9px;background:linear-gradient(145deg,#28b9ee,#1454d8);color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.4)}\n.lv-wh-menu-head-mark svg{display:block;width:17px;height:17px}\n.lv-wh-menu-title{min-width:0;flex:1 1 auto;display:flex;flex-direction:column;gap:1px}\n.lv-wh-menu-title strong{font-size:12.5px;font-weight:750;line-height:1.3;color:var(--wh-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.lv-wh-menu-title small{font-size:10.5px;line-height:1.35;color:var(--wh-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.lv-wh-menu-item{display:flex;align-items:center;gap:8px;width:100%;height:34px;padding:0 9px;border:0;border-radius:10px;background:transparent;color:var(--wh-ink);font:inherit;font-weight:600;text-align:left;cursor:pointer}\n.lv-wh-menu-item:hover,.lv-wh-menu-item:focus-visible{background:var(--wh-menu-hover)}\n.lv-wh-menu-item:focus-visible{outline:2px solid var(--wh-focus);outline-offset:-2px}\n.lv-wh-menu-item svg{flex:0 0 auto;display:block;width:15px;height:15px;color:var(--wh-accent)}\n.lv-wh-menu-item .lv-wh-menu-label{flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.lv-wh-menu-item .lv-wh-menu-value{flex:0 0 auto;font-size:11px;font-weight:600;color:var(--wh-dim)}\n.lv-wh-menu-foot{padding:6px 9px 3px;margin-top:3px;border-top:1px solid color-mix(in srgb,var(--wh-ink) 10%,transparent);font-size:10.5px;line-height:1.45;color:var(--wh-dim)}\n@keyframes lv-wh-float{0%,100%{transform:translateY(0) rotate(-1.2deg)}50%{transform:translateY(-5px) rotate(1.2deg)}}\n@keyframes lv-wh-pop{0%{opacity:0;transform:translateY(8px) scale(.92)}62%{opacity:1;transform:translateY(-2px) scale(1.018)}100%{opacity:1;transform:translateY(0) scale(1)}}\n@keyframes lv-wh-menu-in{from{opacity:0;transform:translateY(4px) scale(.97)}to{opacity:1;transform:none}}\n@keyframes lv-wh-text-in{from{opacity:0;transform:translateY(3px)}to{opacity:1;transform:none}}\n@keyframes lv-wh-ripple{0%{opacity:.8;transform:scale(.86)}100%{opacity:0;transform:scale(1.22)}}\n@keyframes lv-wh-mote{0%,100%{transform:translate3d(0,0,0) scale(.9);opacity:.5}50%{transform:translate3d(1px,-7px,0) scale(1.06);opacity:.85}}\n@media(max-width:640px){.lv-wh-bubble{padding:10px 12px;border-radius:18px;font-size:13px}.lv-wh-menu{width:216px}.lv-wh-menu-item{height:38px}}\n@media(prefers-reduced-motion:reduce){.lv-wh-root *,.lv-wh-root *::before,.lv-wh-root *::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}.lv-wh-bob{transform:none!important}.lv-wh-mote{opacity:.45}.lv-wh-bubble-wrap{animation:none!important}.lv-wh-menu{animation:none!important}}\n\n/* ===== DEV-046 · 0.14.2 Lanlan live rig — compact tall corner, no large dock/overlay art ===== */\n.lv-wh-root{z-index:15!important;--wh-rig-glow:drop-shadow(0 8px 12px rgba(7,65,92,.22));--wh-rig-halo:rgba(64,205,230,.38);}\n.lv-wh-root[data-wh-theme=\"dark\"]{--wh-rig-glow:drop-shadow(0 10px 16px rgba(0,6,14,.56));--wh-rig-halo:rgb(108,156,228,.38);}\n.lv-wh-pet{width:var(--wh-width,150px);height:var(--wh-height,235px);isolation:isolate;}\n.lv-wh-character{overflow:visible;isolation:auto;}\n/* The real rig carries idle/sway/blink/glance/tail motion inside one timeline. No outer floating body animation and no whole-image swap. */\n.lv-wh-bob{animation:none!important;transform:none!important;will-change:auto!important;transform-origin:50% 82%;transition:transform .26s ease}\n.lv-wh-pet[data-dragging=\"true\"] .lv-wh-bob{animation:none!important;transform:translateY(-4px) rotate(-2.4deg) scale(1.015)!important}\n.lv-wh-pet:not([data-dragging=\"true\"]) .lv-wh-character:active .lv-wh-bob{animation:none!important;transform:translateY(1px) rotate(.5deg) scale(.985)!important}\n.lv-wh-rig-canvas,.lv-wh-rig-static{position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none!important;user-select:none;-webkit-user-select:none;-webkit-user-drag:none;object-fit:fill;filter:var(--wh-rig-glow);transform-origin:50% 72%;transition:transform .26s cubic-bezier(.2,.8,.2,1),filter .26s ease;}\n.lv-wh-rig-static{z-index:1}\n.lv-wh-character:hover .lv-wh-rig-canvas,.lv-wh-character:focus-visible .lv-wh-rig-canvas,.lv-wh-character:hover .lv-wh-rig-static,.lv-wh-character:focus-visible .lv-wh-rig-static{transform:translateY(-2px) scale(1.018);filter:var(--wh-rig-glow) drop-shadow(0 0 8px var(--wh-rig-halo)) brightness(1.035);}\n.lv-wh-aura{left:13%;right:4%;bottom:1%;height:11%;background:radial-gradient(ellipse at center,var(--wh-bay-soft, rgba(70,202,225,.24)) 0%,rgba(0,0,0,0) 72%);filter:blur(2px);opacity:.9;}\n.lv-wh-root[data-wh-theme=\"dark\"] .lv-wh-aura{background:radial-gradient(ellipse at center,rgba(64,214,230,.24) 0%,rgba(0,0,0,0) 72%);}\n.lv-wh-mote{display:none!important}\n.lv-wh-ripple{inset:auto;left:13%;right:8%;bottom:3%;height:12%;border-radius:50%;border:1px solid rgba(49,190,215,.52);box-shadow:0 0 8px rgba(85,226,232,.3);animation:lv-wh-ripple .9s ease-out forwards;}\n/* Compact bubble: frosted sea-salt/emerald foam above-left of her, circular page dots, tail aimed at her head. */\n.lv-wh-root{--wh-bubble-top:rgb(248,248,249,.94);--wh-bubble-bottom:rgb(232,232,233,.93);--wh-bubble-border:rgba(21,139,153,.24);--wh-bubble-tail:rgba(21,139,153,.24);--wh-bubble-shadow:0 16px 32px -18px rgba(8,84,103,.4),0 4px 12px -6px rgba(16,122,135,.18),inset 0 1px 0 rgba(255,255,255,.9);}\n.lv-wh-root[data-wh-theme=\"dark\"]{--wh-bubble-top:rgba(12,42,54,.92);--wh-bubble-bottom:rgba(7,25,34,.94);--wh-bubble-border:rgb(108,156,228,.34);--wh-bubble-tail:rgb(108,156,228,.34);--wh-bubble-shadow:0 18px 34px -18px rgba(0,4,10,.82),0 0 24px -14px rgba(63,210,220,.5),inset 0 1px 0 rgb(232,232,233,.1);}\n.lv-wh-bubble-wrap{width:min(332px,calc(100vw - 20px));}\n.lv-wh-bubble{padding:11px 15px 11px 15px;border-radius:20px;font-size:14px;line-height:1.56;letter-spacing:.005em;box-shadow:var(--wh-bubble-shadow);-webkit-backdrop-filter:blur(16px) saturate(132%);backdrop-filter:blur(16px) saturate(132%);}\n.lv-wh-pet[data-anchor-x=\"r\"] .lv-wh-tail{right:48px;}\n.lv-wh-pet[data-anchor-x=\"l\"] .lv-wh-tail{left:48px;}\n.lv-wh-bubble-tag{font-size:11.5px;letter-spacing:.055em}\n/* Gear is outside the artwork at its upper-left (upper-right when mirrored on the left); official diagnostics launcher is far right and untouched. */\n.lv-wh-state-chip{left:50%;top:-3px;transform:translateX(-50%);height:21px;padding:0 8px;font-size:10.5px;color:var(--wh-chip);background:var(--wh-menu-bg);border:1px solid var(--wh-menu-border);box-shadow:var(--wh-gear-shadow);z-index:7;}\n.lv-wh-menu{width:232px;border-radius:18px;padding:6px;font-size:12.5px;}\n.lv-wh-menu-item{height:36px;border-radius:11px;}\n@media(max-width:640px){\n  .lv-wh-bubble-wrap{width:min(332px,calc(100vw - 20px));}\n  .lv-wh-bubble{padding:10px 13px;border-radius:18px;font-size:13.5px;line-height:1.55;}\n  .lv-wh-menu{width:224px;padding:6px;font-size:12.5px;}\n  .lv-wh-menu-item{height:38px;}\n}\n@media(prefers-reduced-motion:reduce){\n  .lv-wh-rig-canvas,.lv-wh-rig-static,.lv-wh-bob{transition:none!important;transform:none!important;animation:none!important;}\n  .lv-wh-character:hover .lv-wh-rig-static,.lv-wh-character:focus-visible .lv-wh-rig-static{transform:none!important;filter:var(--wh-rig-glow)!important;}\n  .lv-wh-ripple{display:none!important;}\n}\n\n/* ===== DEV-046 fix — clean alpha compositing, feather cut edges into host, attach low-distraction gear ===== */\n/* No CSS filter on the WebGL canvas or fallback: only the untouched transparent pixels should composite with the host. */\n.lv-wh-root{--wh-rig-glow:none!important;}\n.lv-wh-rig-canvas,.lv-wh-rig-static{background:transparent!important;filter:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;box-shadow:none!important;transition:transform .24s cubic-bezier(.2,.8,.2,1);-webkit-mask-image:none;mask-image:none;}\n.lv-wh-character:hover .lv-wh-rig-canvas,.lv-wh-character:focus-visible .lv-wh-rig-canvas,.lv-wh-character:hover .lv-wh-rig-static,.lv-wh-character:focus-visible .lv-wh-rig-static{transform:translateY(-1.5px) scale(1.012);filter:none!important;}\n/* The rig is cropped by its author at the lower hand line; when it is not flush with the viewport bottom (top corners, lifted, dragged, left-docked) softly dissolve that cut instead of showing a hard horizontal edge. */\n.lv-wh-pet[data-anchor-y=\"t\"] .lv-wh-facing,.lv-wh-pet[data-anchor=\"lb\"] .lv-wh-facing,.lv-wh-pet[data-anchor-mode=\"lifted\"] .lv-wh-facing,.lv-wh-pet[data-dragging=\"true\"] .lv-wh-facing,.lv-wh-pet[data-anchor-mode=\"drag\"] .lv-wh-facing{-webkit-mask-image:linear-gradient(to bottom,#000 0,#000 calc(100% - 24px),rgba(0,0,0,0) 100%);mask-image:linear-gradient(to bottom,#000 0,#000 calc(100% - 24px),rgba(0,0,0,0) 100%);}\n/* Gear tucked into the lower inner edge as a quiet translucent bead; brightens on hover/focus and stays away from the official bottom-right diagnostics launcher. */\n@media(max-width:640px){.lv-wh-bubble{padding:10px 12px;border-radius:18px;font-size:13px}.lv-wh-menu{width:216px}.lv-wh-menu-item{height:38px}}\n\n/* Flush right/bottom in standard desktop: no horizontal fade. Only mirrored left-docked copy feathers its (locally right) cropped edge into the page. */\n.lv-wh-pet[data-anchor-x=\"l\"] .lv-wh-rig-canvas,.lv-wh-pet[data-anchor-x=\"l\"] .lv-wh-rig-static{-webkit-mask-image:linear-gradient(to right,#000 0,#000 calc(100% - 12px),rgba(0,0,0,0) 100%);mask-image:linear-gradient(to right,#000 0,#000 calc(100% - 12px),rgba(0,0,0,0) 100%);}\n.lv-wh-pet[data-anchor-x=\"r\"] .lv-wh-bubble-wrap{right:0;}\n\n/* Fixed report window: one predictable width and 108–132px height range; dots sit on a stable bottom baseline. */\n.lv-wh-bubble{min-height:108px;max-height:132px;height:auto;display:flex;flex-direction:column;overflow:hidden;}\n.lv-wh-bubble-text{flex:1 1 auto;min-height:0;}\n/* Small-window safe state: when the space above would meet composer/capsule controls, the same window docks just left of the flush pet, bottom-aligned, tail pointing right toward her. */\n.lv-wh-pet[data-anchor=\"rb\"][data-anchor-mode=\"flush-rb\"] .lv-wh-bubble-wrap[data-side=\"left\"]{right:calc(100% + 9px);left:auto;top:auto;bottom:0;transform-origin:100% 100%;animation:lv-wh-pop-left .32s cubic-bezier(.2,.9,.25,1.12) both;}\n.lv-wh-pet[data-anchor=\"rb\"][data-anchor-mode=\"flush-rb\"] .lv-wh-bubble-wrap[data-side=\"left\"] .lv-wh-tail{left:auto;right:-7px;top:auto;bottom:32px;background:var(--wh-bubble-bottom);border:1px solid var(--wh-bubble-border);border-left:0;border-bottom:0;transform:rotate(45deg);}\n@keyframes lv-wh-pop-left{from{opacity:0;transform:translate(8px,5px) scale(.94)}to{opacity:1;transform:none}}\n@media(prefers-reduced-motion:reduce){.lv-wh-pet[data-anchor=\"rb\"][data-anchor-mode=\"flush-rb\"] .lv-wh-bubble-wrap[data-side=\"left\"]{animation:none!important;}}\n\n/* ===== FINAL light bubble: small transient tail-band note, 188px wide, 82–104px tall ===== */\n.lv-wh-root{--wh-bubble-top:rgb(248,248,249,.965);--wh-bubble-bottom:rgb(233,233,234,.955);}\n.lv-wh-root[data-wh-theme=\"dark\"]{--wh-bubble-top:rgba(10,37,49,.975);--wh-bubble-bottom:rgba(6,22,31,.98);}\n.lv-wh-bubble-wrap{width:min(188px,calc(100vw - 20px));}\n.lv-wh-bubble{min-height:82px;max-height:104px;padding:9px 11px;border-radius:16px;font-size:12.5px;line-height:1.52;letter-spacing:.005em;box-shadow:var(--wh-bubble-shadow);-webkit-backdrop-filter:blur(14px) saturate(130%);backdrop-filter:blur(14px) saturate(130%);}\n.lv-wh-bubble-mark{display:none!important;}\n.lv-wh-bubble-head{gap:3px;min-height:13px;}\n.lv-wh-bubble-tag{font-size:10.5px;letter-spacing:.03em;opacity:.82;}\n.lv-wh-bubble-text{font-size:12.5px;}\n.lv-wh-tail{width:10px;height:10px;}\n.lv-wh-pet[data-anchor=\"rb\"][data-anchor-mode=\"flush-rb\"] .lv-wh-bubble-wrap[data-side=\"left\"]{top:var(--wh-bubble-tail-top,6px);bottom:auto;right:calc(100% + 9px);left:auto;transform-origin:100% 55%;}\n.lv-wh-pet[data-anchor=\"rb\"][data-anchor-mode=\"flush-rb\"] .lv-wh-bubble-wrap[data-side=\"left\"] .lv-wh-tail{right:-6px;bottom:22px;left:auto;top:auto;width:10px;height:10px;}\n.lv-wh-pet[data-anchor-y=\"t\"] .lv-wh-tail{top:-6px;}\n@media(max-width:640px){.lv-wh-bubble-wrap{width:min(188px,calc(100vw - 20px));}.lv-wh-bubble{padding:9px 11px;border-radius:16px;font-size:12.5px;line-height:1.52;min-height:82px;max-height:104px;}}\n\n/* DEV-048: DSH host stylesheet gives every direct body portal (:not(#root)) -webkit-app-region:no-drag. Our full-viewport root is a portal; explicitly reset the property to its initial none so it never subtracts host titlebar drag regions. pointer-events:none alone is not sufficient for Electron draggable-region calculation. */\n\n/* DEV-051: lifted/recovered same-rig views keep the same safe transient bubble. */\n.lv-wh-pet[data-anchor-mode=\"lifted\"] .lv-wh-bubble-wrap[data-side=\"left\"]{right:calc(100% + 9px);left:auto;top:var(--wh-bubble-tail-top,6px);bottom:auto;transform-origin:100% 55%;animation:lv-wh-pop-left .32s cubic-bezier(.2,.9,.25,1.12) both;}\n.lv-wh-pet[data-anchor-mode=\"lifted\"] .lv-wh-bubble-wrap[data-side=\"left\"] .lv-wh-tail{left:auto;right:-6px;top:auto;bottom:22px;width:10px;height:10px;background:var(--wh-bubble-bottom);border:1px solid var(--wh-bubble-border);border-left:0;border-bottom:0;transform:rotate(45deg);}\n@media(prefers-reduced-motion:reduce){.lv-wh-pet[data-anchor-mode=\"lifted\"] .lv-wh-bubble-wrap[data-side=\"left\"]{animation:none!important;}}\n/* ===== DEV-083 · 0.33.2 resident companion: larger default, persistent left balance plaque, single short bubble, no gear/launcher/dots/hidden ===== */\n.lv-wh-pet{width:var(--wh-width,150px);height:var(--wh-height,235px);pointer-events:none!important;}\n.lv-wh-character{pointer-events:auto!important;}\n.lv-wh-bubble-wrap{width:min(300px,calc(100vw - 20px));pointer-events:none!important;cursor:default;}\n.lv-wh-bubble{min-height:0;max-height:none;height:auto;display:block;overflow:visible;padding:10px 14px;border-radius:18px;font-size:13.5px;line-height:1.52;}\n.lv-wh-bubble-head{margin-bottom:2px;}\n.lv-wh-bubble-text{display:block;flex:none;min-height:0;}\n.lv-wh-balance{position:absolute;right:calc(100% + var(--wh-balance-gap,-2px));bottom:var(--wh-balance-bottom,30px);z-index:7;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:0;width:var(--wh-balance-width,248px);height:var(--wh-balance-height,100px);min-height:var(--wh-balance-height,100px);max-height:var(--wh-balance-height,100px);padding:0 22px 0 24px;border:0;border-radius:0;background:none;color:#0a3158;box-shadow:none;font:600 13px/1.2 -apple-system,BlinkMacSystemFont,\"PingFang SC\",\"Microsoft YaHei\",system-ui,sans-serif;letter-spacing:0;white-space:normal;overflow:visible;pointer-events:none!important;isolation:isolate;animation:lv-wh-report-pop .24s cubic-bezier(.2,.88,.3,1.08) both;transform-origin:calc(100% + 30px) 50%;}\n.lv-wh-balance-art{position:absolute;left:0;top:0;display:block;overflow:visible;pointer-events:none!important;user-select:none;-webkit-user-select:none;z-index:0;filter:drop-shadow(0 11px 14px rgba(12,91,145,.33));}\n.lv-wh-balance-label,.lv-wh-balance-value{position:relative;z-index:1;max-width:100%;}\n.lv-wh-balance-label{font-size:11.5px;line-height:14px;font-weight:690;color:#165b87;letter-spacing:.075em;white-space:nowrap;}\n.lv-wh-balance-value{display:block;max-width:100%;margin-top:1px;font-weight:810;line-height:1.03;letter-spacing:-.035em;color:#082e53;font-variant-numeric:tabular-nums;white-space:normal;overflow-wrap:anywhere;word-break:break-word;text-shadow:0 1px 0 rgba(255,255,255,.56);}\n.lv-wh-balance.is-usage .lv-wh-balance-label{color:#145b88;letter-spacing:.06em;}\n.lv-wh-balance-value.is-usage-value{display:flex;flex-wrap:wrap;align-items:baseline;column-gap:var(--wh-token-gap,3.2px);row-gap:0;width:100%;max-width:100%;margin-top:1px;font-size:inherit;font-weight:400;line-height:1.02;letter-spacing:normal;font-variant-numeric:normal;white-space:normal;overflow-wrap:normal;word-break:normal;text-shadow:none;}\n.lv-wh-balance-token-number{max-width:100%;font-size:var(--wh-token-font,32px);line-height:1.02;font-weight:820;color:#062b50;font-variant-numeric:tabular-nums;letter-spacing:-.045em;text-shadow:0 1px 0 rgba(255,255,255,.58);white-space:normal;overflow-wrap:anywhere;word-break:break-word;}\n.lv-wh-balance-token-unit{font-size:var(--wh-token-unit,14px);line-height:1.05;font-weight:690;color:#145984;letter-spacing:.005em;white-space:nowrap;}\n.lv-wh-balance-cost{position:relative;z-index:1;display:flex;align-items:baseline;gap:4px;margin-top:3.5px;white-space:nowrap;color:#0c577b;line-height:13px;}\n.lv-wh-balance-cost-prefix{font-size:10.4px;line-height:13px;font-weight:680;letter-spacing:.035em;color:#2e718f;}\n.lv-wh-balance-cost-value{font-size:11.4px;line-height:13px;font-weight:780;letter-spacing:-.01em;color:#0a4f75;font-variant-numeric:tabular-nums;}\n.lv-wh-balance-cost-suffix{font-size:10.4px;line-height:13px;font-weight:680;letter-spacing:.02em;color:#2e718f;}\n.lv-wh-balance-cost.is-pending .lv-wh-balance-cost-suffix{font-size:10.8px;font-weight:720;letter-spacing:.02em;color:#2e718f;}\n.lv-wh-balance-cost.is-partial{gap:3px;}\n.lv-wh-balance-cost.is-partial .lv-wh-balance-cost-prefix{font-size:10.2px;letter-spacing:0;}\n.lv-wh-balance-cost.is-partial .lv-wh-balance-cost-value{font-size:11px;letter-spacing:-.015em;}\n.lv-wh-balance-cost.is-partial .lv-wh-balance-cost-suffix{font-size:10px;letter-spacing:0;}\n.lv-wh-balance.is-completion{justify-content:center;}\n.lv-wh-completion-balance{position:relative;z-index:1;display:block;max-width:100%;margin-top:2.2px;font-size:9.2px;line-height:10.8px;font-weight:650;letter-spacing:0;color:#1b6088;white-space:normal;overflow-wrap:anywhere;text-shadow:0 1px 0 rgba(255,255,255,.45);}\n.lv-wh-completion-balance.is-stale{color:#426b82;}\n.lv-wh-completion-balance.is-unavailable{color:#3d6f88;font-weight:620;}\n.lv-wh-balance.is-stale{color:#264a67;}\n.lv-wh-balance.is-stale .lv-wh-balance-art{filter:drop-shadow(0 9px 12px rgba(45,93,128,.24));}\n.lv-wh-balance.is-stale .lv-wh-balance-label{color:#3e6683;}\n.lv-wh-balance.is-stale .lv-wh-balance-value{color:#294c66;text-shadow:none;}\n.lv-wh-balance.is-pending{opacity:.84;}\n.lv-wh-balance.is-pending .lv-wh-balance-art{filter:drop-shadow(0 8px 11px rgba(45,110,150,.16));}\n.lv-wh-balance.is-pending .lv-wh-balance-label{color:#4a7699;}\n.lv-wh-balance.is-pending .lv-wh-balance-value{color:#4a7699;text-shadow:none;}\n@media(prefers-reduced-motion:reduce){.lv-wh-balance,.lv-wh-balance-art{transition:none!important;animation:none!important;}}\n\n@keyframes lv-wh-report-pop{0%{opacity:0;transform:translateX(8px) scale(.22)}62%{opacity:1}100%{opacity:1;transform:translateX(0) scale(1)}}\n";
const OMNI_WHALE_LOCALE = {
  zh: { title: "Omni 小鲸鱼", menu: "小鲸鱼菜单", pause: "暂停自动汇报", resume: "恢复自动汇报", size: "尺寸", reset: "回到默认位置" },
  en: { title: "Omni Whale", menu: "Whale menu", pause: "Pause auto reports", resume: "Resume auto reports", size: "Size", reset: "Reset position" },
};
const OMNI_WHALE_UI_TEXT = {
  zh: {
    title: "Omni 小鲸鱼", autoOn: "自动汇报中 · 常常来冒个泡", autoOff: "自动汇报已暂停 · 正在打盹",
    pause: "暂停自动汇报", resume: "恢复自动汇报", size: "尺寸", reset: "回到默认位置",
    sizeName: { 128: "小", 150: "中", 176: "大" },
    menuFoot: "点击小鲸鱼开关菜单 · Esc 收起", pauseBadge: "暂停中",
    stateLabel: { idle: "待机陪伴中", "report-happy": "正在汇报", sleepy: "打盹暂停中", "surprise-drag": "被你拎起来啦" },
    characterAria: function (state, menuOpen) { return "Omni 小鲸鱼，" + this.stateLabel[state] + "。" + (menuOpen ? "菜单已打开；再点我或按 Esc 收起。" : "点我打开菜单，拖动可换位置。"); },
    pausedTag: "暂停中", pausedText: "自动汇报暂停中，我先打个盹。点我打开菜单，选「恢复自动汇报」叫醒我。",
    noArt: "立绘占位", slotKicker: "Omni", slotName: "小鲸鱼",
  },
  en: {
    title: "Omni Whale", autoOn: "Auto reports on · surfacing often", autoOff: "Auto reports paused · snoozing",
    pause: "Pause auto reports", resume: "Resume auto reports", size: "Size", reset: "Reset position",
    sizeName: { 128: "S", 150: "M", 176: "L" },
    menuFoot: "Click the whale to toggle this menu · Esc closes", pauseBadge: "Paused",
    stateLabel: { idle: "idle and keeping you company", "report-happy": "sharing an update", sleepy: "snoozing, auto reports paused", "surprise-drag": "picked up and surprised" },
    characterAria: function (state, menuOpen) { return "Omni Whale, " + this.stateLabel[state] + ". " + (menuOpen ? "The menu is open; click me again or press Esc to close it." : "Click me to open the menu, or drag to move."); },
    pausedTag: "Paused", pausedText: "Auto reports are paused while I nap. Click me to open the menu and choose Resume auto reports.",
    noArt: "art slot", slotKicker: "Omni", slotName: "little whale",
  },
};
function omniWhaleUiText(lang) { return omniWhaleZh(lang) ? OMNI_WHALE_UI_TEXT.zh : OMNI_WHALE_UI_TEXT.en; }

function OmniWhaleGlyph({ h, name, size }) {
  const p = { width: size || 16, height: size || 16, viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true, focusable: "false" };
  if (name === "pause") return h("svg", p, h("path", { d: "M7 5.2v9.6M13 5.2v9.6" }));
  if (name === "play") return h("svg", p, h("path", { d: "M7.2 5.2 14 10l-6.8 4.8Z", fill: "currentColor", stroke: "none" }));
  if (name === "size") return h("svg", p, h("path", { d: "M4 12.5V8m0 4.5h4.5M4 12.5l4-4M16 7.5V12m0-4.5h-4.5M16 7.5l-4 4" }));
  if (name === "reset") return h("svg", p, h("path", { d: "M4.3 8.2A6.1 6.1 0 1 1 4 11.5M4.3 8.2V4.4M4.3 8.2h3.8" }));
  if (name === "whale") return h("svg", p, h("path", { d: "M2.8 11.2c1.5 2.6 4 3.8 7 3.8 3.3 0 5.8-1.6 7-4.3-1.2.2-2.2-.1-3-1 .2-1.2-.3-2.1-1.2-2.9-.6 1.1-1.4 1.6-2.5 1.7-2.6.2-5.5.8-7.3 2.7Z", fill: "currentColor", stroke: "none", opacity: ".92" }), h("circle", { cx: 13.3, cy: 11.1, r: 1.9, stroke: "none", fill: "rgba(255,255,255,.24)" }));
  return null;
}

function OmniWhalePlaceholder({ h, state, text, lang }) {
  return h("span", { className: "lv-wh-slot", "data-wh-placeholder": "true", "aria-hidden": true },
    h("span", { className: "lv-wh-slot-kicker" }, text.slotKicker),
    h("span", { className: "lv-wh-slot-name" }, text.slotName),
    h("span", { className: "lv-wh-slot-note" }, lang === "zh" ? text.noArt : text.noArt),
    h("span", { className: "lv-wh-slot-state" }, state));
}

function omniWhaleArtFor(state) {
  const art = typeof OMNI_WHALE_ART !== "undefined" && OMNI_WHALE_ART ? OMNI_WHALE_ART : null;
  if (!art) return null;
  return art[state] || art.idle || null;
}

function useOmniWhaleTheme(React) {
  const read = () => { try { return typeof document !== "undefined" && document.body && document.body.hasAttribute("data-ds-dark-theme") ? "dark" : "light"; } catch (_) { return "light"; } };
  const [theme, setTheme] = React.useState(read);
  React.useEffect(() => {
    if (typeof document === "undefined" || !document.body || typeof MutationObserver !== "function") return undefined;
    const node = document.body;
    const update = () => setTheme(read());
    const observer = new MutationObserver(update);
    observer.observe(node, { attributes: true, attributeFilter: ["data-ds-dark-theme"] });
    update();
    return () => observer.disconnect();
  }, []);
  return theme;
}

function useOmniWhaleReduced(React) {
  const read = () => { try { return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (_) { return false; } };
  const [reduced, setReduced] = React.useState(read);
  React.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return undefined;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(Boolean(mq.matches));
    update();
    if (typeof mq.addEventListener === "function") { mq.addEventListener("change", update); return () => mq.removeEventListener("change", update); }
    if (typeof mq.addListener === "function") { mq.addListener(update); return () => mq.removeListener(update); }
    return undefined;
  }, []);
  return reduced;
}

function useOmniWhalePageVisible(React) {
  const read = () => { try { return typeof document === "undefined" || document.visibilityState !== "hidden"; } catch (_) { return true; } };
  const [visible, setVisible] = React.useState(read);
  React.useEffect(() => {
    if (typeof document === "undefined") return undefined;
    const update = () => setVisible(read());
    document.addEventListener("visibilitychange", update);
    update();
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  return visible;
}

function useOmniWhaleViewport(React) {
  const read = () => { try { return { w: Math.max(1, window.innerWidth || 1024), h: Math.max(1, window.innerHeight || 768) }; } catch (_) { return { w: 1024, h: 768 }; } };
  const [viewport, setViewport] = React.useState(read);
  React.useEffect(() => {
    if (typeof window === "undefined") return undefined;
    let frame = 0;
    const update = () => { frame = 0; const next = read(); setViewport(prev => prev.w === next.w && prev.h === next.h ? prev : next); };
    const onResize = () => { if (frame) return; if (typeof requestAnimationFrame === "function") frame = requestAnimationFrame(update); else update(); };
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);
    update();
    return () => { window.removeEventListener("resize", onResize); window.removeEventListener("orientationchange", onResize); if (frame && typeof cancelAnimationFrame === "function") cancelAnimationFrame(frame); };
  }, []);
  return viewport;
}

/* 0.14.2 Lanlan live rig: conservative tall canvas, 230:360 aspect. "size" is CSS width; height follows. */
function omniWhalePetHeight(width) { return Math.round(width * 360 / 230); }
const OMNI_WHALE_BADGE_WIDTH = 248;
// DEV-085: negative gap lets only the panel bbox enter 2px of the pet transparent edge; the chirp tail reaches toward the mouth without covering opaque art.
const OMNI_WHALE_BADGE_GAP = -2;
// Left-side pet faces the other way: its opaque flipped art reaches almost to pet bbox left. Keep the glass right edge31px before that bbox so the chirp tail tip stops in transparent whitespace with a small safety margin.
const OMNI_WHALE_BADGE_GAP_LEFT = 31;
const OMNI_WHALE_BALANCE_INPUT_GAP = 14;
const OMNI_WHALE_BALANCE_HEIGHT = 100;
const OMNI_WHALE_BALANCE_BOTTOM = 30;
const OMNI_WHALE_BALANCE_MIN_WIDTH = 150;
const OMNI_WHALE_BALANCE_RESERVE = OMNI_WHALE_BADGE_WIDTH + OMNI_WHALE_BADGE_GAP;
function omniWhaleBalanceHeight(obstacles = {}) { const m = omniWhaleRect(obstacles?.composer), h = m ? Math.round(m.bottom - m.top) : OMNI_WHALE_BALANCE_HEIGHT; return Math.max(88, Math.min(OMNI_WHALE_BALANCE_HEIGHT, h || OMNI_WHALE_BALANCE_HEIGHT)); }
const OMNI_WHALE_MIN_VISIBLE_WIDTH = 128;
function omniWhaleBalanceWidth(viewportWidth, petWidth) { const W = Number(viewportWidth) || 1024, w = Number(petWidth) || 150; return Math.max(190, Math.min(OMNI_WHALE_BADGE_WIDTH, Math.floor(W - w - 20))); }
function omniWhalePetSize(prefs, viewport) {
  const requested = Number.isFinite(prefs?.size) && OMNI_WHALE_SIZES.includes(prefs.size) ? prefs.size : OMNI_WHALE_DEFAULT_PREFS.size;
  return requested;
}
function omniWhaleInsets(viewport) {
  const narrow = (Number(viewport?.w) || 1024) <= (viewport?.paneMode ? 320 : 640);
  return narrow ? { x: 0, right: 0, left: 10, bottom: 116, top: 64, leftBottom: 116 } : { x: 0, right: 0, left: 22, bottom: 0, top: 14, leftBottom: 70 };
}
function omniWhaleAnchorFromRect(rect, viewport) {
  const cx = rect.x + rect.width / 2, cy = rect.y + rect.height / 2;
  return (cx < viewport.w / 2 ? "l" : "r") + (cy < viewport.h / 2 ? "t" : "b");
}
function omniWhaleClamp(n, min, max) { return Math.max(min, Math.min(Math.max(min, max), n)); }
function omniWhaleRect(value) {
  if (!value) return null;
  const left = Number(value.left), top = Number(value.top), right = Number(value.right), bottom = Number(value.bottom);
  if (![left, top, right, bottom].every(Number.isFinite) || right - left < 1 || bottom - top < 1) return null;
  return { left, top, right, bottom };
}
function omniWhaleRectsOverlap(a, b, pad = 0) {
  return Boolean(a && b && a.left < b.right + pad && a.right > b.left - pad && a.top < b.bottom + pad && a.bottom > b.top - pad);
}
function readOmniWhaleObstacles(viewport, pane) {
  if (typeof document === "undefined") return {};
  const ox = Number(pane?.left) || 0, oy = Number(pane?.top) || 0;
  const local = r => ({ left: r.left - ox, top: r.top - oy, right: r.right - ox, bottom: r.bottom - oy });
  const rectOf = selector => { try { const el = document.querySelector(selector); if (!el) return null; const style = getComputedStyle(el); if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") return null; const r = el.getBoundingClientRect(); return r.width > 0.5 && r.height > 0.5 ? local({ left: r.left, top: r.top, right: r.right, bottom: r.bottom }) : null; } catch (_) { return null; } };
  const w = Number(viewport?.w) || 1024, h = Number(viewport?.h) || 768;
  const composerEl = document.querySelector('[data-composer-card="true"]');
  const composer = rectOf('[data-composer-card="true"]');
  const controls = [];
  // Only the real host composer chrome and our transient next-action bar are hard obstacles. All geometry is pane-local.
  try {
    const own = document.querySelector('[data-lv-wh-root]');
    const floor = composer ? composer.top - 2 : h * 0.58;
    for (const el of document.querySelectorAll('button,input,textarea,select,[role="textbox"],[contenteditable="true"]')) {
      if (own && (own.contains(el) || el === own)) continue;
      if (composerEl) { if (!composerEl.contains(el)) continue; } else continue;
      const label = String(el.getAttribute("aria-label") || el.getAttribute("title") || ""), cls = String(el.className || ""); if (/NodeJS|Host CPU|诊断|采样|刷新|reload/i.test(label) || /(?:^|_)launcher(?:$|_)/i.test(cls)) continue;
      const r = el.getBoundingClientRect(), lr = local({ left: r.left, top: r.top, right: r.right, bottom: r.bottom }); if (lr.right - lr.left < 3 || lr.bottom - lr.top < 3 || lr.bottom < floor || lr.top > h || lr.right < 0 || lr.left > w) continue;
      const style = getComputedStyle(el); if (style.display === "none" || style.visibility === "hidden" || style.pointerEvents === "none" || style.opacity === "0") continue;
      controls.push(lr);
    }
  } catch (_) {}
  const nextSuggestion = rectOf('[data-omni-next-action="root"]');
  // Host diagnostics launcher guard stays inside the main pane; it is never rendered or controlled here.
  return { composer, controls, suggestion: nextSuggestion, launcher: w > 320 ? { left: w - 50, right: w - 16, top: h - 50, bottom: h - 16 } : null };
}
function readOmniWhalePane(viewport) {
  const vw = Math.max(1, Number(viewport?.w) || 1024), vh = Math.max(1, Number(viewport?.h) || 768);
  let rect = null;
  try { const el = document.querySelector('[class*="_centerCol"]') || document.querySelector('[class*="centerCol"]'); if (el) { const r = el.getBoundingClientRect(); if (r.width > 1 && r.height > 1 && Number.isFinite(r.left) && Number.isFinite(r.top)) rect = r; } } catch (_) {}
  if (!rect) return { left: 0, top: 0, w: vw, h: vh, found: false };
  const left = Math.max(0, Math.min(vw, rect.left)), top = Math.max(0, Math.min(vh, rect.top));
  const right = Math.max(left, Math.min(vw, rect.right)), bottom = Math.max(top, Math.min(vh, rect.bottom));
  const w = Math.round((right - left) * 100) / 100, h = Math.round((bottom - top) * 100) / 100;
  if (w < 1 || h < 1) return { left: 0, top: 0, w: vw, h: vh, found: false };
  return { left: Math.round(left * 100) / 100, top: Math.round(top * 100) / 100, w, h, found: true };
}
function sameOmniWhalePane(a, b) { return Boolean(a && b && Math.abs(a.left - b.left) < 0.25 && Math.abs(a.top - b.top) < 0.25 && Math.abs(a.w - b.w) < 0.25 && Math.abs(a.h - b.h) < 0.25); }
function useOmniWhalePane(React, viewport) {
  const [pane, setPane] = React.useState(() => readOmniWhalePane(viewport));
  React.useEffect(() => {
    if (typeof window === "undefined") return undefined;
    let raf = 0, timer = null, observer = null, mo = null, bound = [];
    const commit = () => { const next = readOmniWhalePane(viewport); setPane(prev => sameOmniWhalePane(prev, next) ? prev : next); return next; };
    const schedule = () => { if (raf) return; if (typeof requestAnimationFrame !== "function") { commit(); bind(); return; } raf = requestAnimationFrame(() => { raf = 0; commit(); bind(); }); };
    const bind = () => {
      const frame = document.querySelector('[class*="_frame"]') || document.querySelector('[class*="frame"]');
      const col = document.querySelector('[class*="_centerCol"]') || document.querySelector('[class*="centerCol"]');
      const targets = [col, frame, document.querySelector('[class*="sidebarCol"]'), document.querySelector('[class*="rightbarCol"]')].filter(Boolean);
      if (typeof ResizeObserver === "function") {
        if (observer && targets.length === bound.length && targets.every((el, i) => el === bound[i])) return;
        try { observer?.disconnect(); } catch (_) {}
        observer = new ResizeObserver(schedule); for (const el of targets) { try { observer.observe(el); } catch (_) {} }
        bound = targets.slice();
      }
    };
    const onWin = () => schedule();
    const startTimer = () => { if (timer !== null || (typeof document !== "undefined" && document.hidden)) return; timer = setInterval(schedule, 1600); };
    const stopTimer = () => { if (timer !== null) { clearInterval(timer); timer = null; } };
    const onVis = () => { if (typeof document !== "undefined" && document.hidden) { stopTimer(); if (raf) { cancelAnimationFrame(raf); raf = 0; } } else { schedule(); startTimer(); } };
    window.addEventListener("resize", onWin); window.addEventListener("orientationchange", onWin);
    if (typeof document !== "undefined") { document.addEventListener("visibilitychange", onVis); }
    try { if (typeof MutationObserver === "function") { const root = document.querySelector('[class*="_frame"]') || document.body; mo = new MutationObserver(() => schedule()); if (root) mo.observe(root, { attributes: true, attributeFilter: ["style", "class", "hidden"], subtree: false }); } } catch (_) {}
    commit(); bind();
    if (typeof document === "undefined" || !document.hidden) startTimer();
    return () => { stopTimer(); if (raf) cancelAnimationFrame(raf); window.removeEventListener("resize", onWin); window.removeEventListener("orientationchange", onWin); if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVis); try { observer?.disconnect(); } catch (_) {} try { mo?.disconnect(); } catch (_) {} };
  }, [viewport.w, viewport.h]);
  return pane;
}

/*
 * DEV-083 resident layout: the selected pet is never collapsed or hidden. The left balance plaque is a permanent part of the footprint.
 * Try the preferred berth at full requested size; if real input chrome overlaps, lift the same size above it or use another safe corner.
 * Only extremely narrow viewports may step below the requested size, never below 128px. The character never shrinks to a dot or disappears.
 */
function omniWhaleHardObstacles(obstacles = {}) {
  return [omniWhaleRect(obstacles?.composer), omniWhaleRect(obstacles?.suggestion), ...(Array.isArray(obstacles?.controls) ? obstacles.controls.map(omniWhaleRect) : [])].filter(Boolean);
}
function omniWhaleBerth(anchor, width, viewport, obstacles = {}, lift = false) {
  const w = Math.max(1, Number(viewport?.w) || 1024), h = Math.max(1, Number(viewport?.h) || 768), insets = omniWhaleInsets({ w, h, paneMode: Boolean(viewport?.paneMode) });
  const ax = anchor[0], ay = anchor[1], height = omniWhalePetHeight(width), gap = 5, badgeHeight = omniWhaleBalanceHeight(obstacles);
  const initialBadgeWidth = omniWhaleBalanceWidth(w, width), anchorGap = ax === "l" ? OMNI_WHALE_BADGE_GAP_LEFT : OMNI_WHALE_BADGE_GAP, initialReserve = initialBadgeWidth + anchorGap;
  const x = ax === "r" ? w - insets.right - width : insets.left + initialReserve;
  const bottomInset = ax === "l" ? (insets.leftBottom ?? insets.bottom) : insets.bottom;
  let y = ay === "b" ? h - bottomInset - height : insets.top;
  if (ay === "b" && lift) {
    let bottomLimit = h - bottomInset;
    const probe = { left: x - initialReserve, right: x + width, top: 0, bottom: bottomLimit };
    for (const o of omniWhaleHardObstacles(obstacles)) if (o.right > probe.left && o.left < probe.right) bottomLimit = Math.min(bottomLimit, o.top - gap);
    y = bottomLimit - height;
  }
  // DEV-084: the plaque shares the default composer height and vertical band at the flush bottom berth. If the wide 248px plaque would cover the official input, use the full corridor between input and whale instead of covering controls; absurdly tight corridors raise the plaque above the input.
  const pet = { left: Math.round(x), top: Math.round(y), right: Math.round(x) + width, bottom: Math.round(y) + height };
  let badgeWidth = initialBadgeWidth, badgeGap = anchorGap, bottomOffset = OMNI_WHALE_BALANCE_BOTTOM;
  const composer = omniWhaleRect(obstacles?.composer);
  const band = () => ({ left: pet.left - badgeGap - badgeWidth, right: pet.left - badgeGap, top: pet.bottom - bottomOffset - badgeHeight, bottom: pet.bottom - bottomOffset });
  let badge = band();
  if (composer && omniWhaleRectsOverlap(badge, composer, 4)) {
    const corridor = Math.floor(pet.left - badgeGap - (composer.right + OMNI_WHALE_BALANCE_INPUT_GAP));
    if (corridor >= OMNI_WHALE_BALANCE_MIN_WIDTH && corridor < badgeWidth) { badgeWidth = corridor; badge = band(); }
    if (omniWhaleRectsOverlap(badge, composer, 4)) { bottomOffset = Math.max(bottomOffset, Math.ceil(pet.bottom - (composer.top - 4))); badge = band(); }
  }
  const reserve = badgeWidth + badgeGap, footprint = { left: x - reserve, right: x + width, top: y, bottom: y + height };
  const panelClear = !omniWhaleRectsOverlap(pet, omniWhaleRect(obstacles?.composer), 2) && !omniWhaleRectsOverlap(badge, omniWhaleRect(obstacles?.composer), 4) && (Array.isArray(obstacles?.controls) ? obstacles.controls : []).every(c => { const o = omniWhaleRect(c); return !o || (!omniWhaleRectsOverlap(pet, o, 2) && !omniWhaleRectsOverlap(badge, o, 4)); }) && !omniWhaleRectsOverlap(badge, omniWhaleRect(obstacles?.suggestion), 4);
  const inside = x >= 6 && x + width <= w && footprint.left >= 6 && footprint.left <= w && y >= 6 && y + height <= h;
  return { width, height, x: Math.round(x), y: Math.round(y), right: Math.round(x) + width, bottom: Math.round(y) + height, anchor, rawAnchor: anchor, anchorX: ax, anchorY: ay, insets, footprint, inside: inside && panelClear, lift, badgeWidth, badgeHeight, badgeBottom: bottomOffset, badgeGap, badge, balanceReserve: reserve, pet };
}
function computeOmniWhaleLayout(viewport, prefs = {}, obstacles = {}) {
  const w = Math.max(1, Number(viewport?.w) || 1024), h = Math.max(1, Number(viewport?.h) || 768), vp = { w, h, paneMode: Boolean(viewport?.paneMode) };
  const rawAnchor = ["rb", "lb", "rt", "lt"].includes(prefs?.anchor) ? prefs.anchor : "rb";
  const narrow = w <= (viewport?.paneMode ? 320 : 640), desired = narrow ? rawAnchor[0] + "t" : rawAnchor;
  const requested = omniWhalePetSize(prefs, vp), requestedHeight = omniWhalePetHeight(requested), insets = omniWhaleInsets(vp), hard = omniWhaleHardObstacles(obstacles);
  const order = [desired, "rb", "lb", "rt", "lt"].filter((a, i, list) => list.indexOf(a) === i);
  for (let width = requested; width >= OMNI_WHALE_MIN_VISIBLE_WIDTH; width--) {
    const height = omniWhalePetHeight(width);
    for (const anchor of order) {
      for (const lift of (anchor[1] === "b" ? [false, true] : [false])) {
        const c = omniWhaleBerth(anchor, width, vp, obstacles, lift);
        if (!c.inside) continue;
        const mode = anchor !== desired ? "safe-mirror" : (width < requested ? "adaptive-small" : (lift ? "lifted" : (c.anchorX === "r" && c.anchorY === "b" ? "flush-rb" : "anchor")));
        return { width, height, x: c.x, y: c.y, right: c.right, bottom: c.bottom, anchor, rawAnchor, anchorX: c.anchorX, anchorY: c.anchorY, mode, insets, requestedWidth: requested, requestedHeight, collapsed: false, lifted: Boolean(lift), fitReason: mode, balanceWidth: c.badgeWidth, balanceHeight: c.badgeHeight, balanceBottom: c.badgeBottom, balanceGap: c.badgeGap, balanceBox: c.badge, balanceReserve: c.balanceReserve, footprint: c.footprint };
      }
    }
  }
  // Extreme fallback: remain fully drawn and clamped on-screen, with the smallest recognizable tier and the plaque kept in bounds where possible.
  const width = Math.min(requested, OMNI_WHALE_MIN_VISIBLE_WIDTH), height = omniWhalePetHeight(width);
  let best = null;
  for (const anchor of order) {
    const c = omniWhaleBerth(anchor, width, vp, obstacles, false);
    const overlap = hard.reduce((sum, o) => { const x = Math.max(0, Math.min(c.pet.right, o.right) - Math.max(c.pet.left, o.left)), y = Math.max(0, Math.min(c.pet.bottom, o.bottom) - Math.max(c.pet.top, o.top)); return sum + x * y; }, 0);
    if (!best || overlap < best.overlap) best = { c, overlap };
  }
  const c = best.c, badgeWidth = c.badgeWidth, badgeHeight = c.badgeHeight, badgeBottom = c.badgeBottom, badgeGap = c.badgeGap, reserve = c.balanceReserve, maxX = Math.max(6, w - width - 6), x = omniWhaleClamp(c.x, 6, maxX), y = omniWhaleClamp(c.y, 6, Math.max(6, h - height - 6));
  return { width, height, x, y, right: x + width, bottom: y + height, anchor: c.anchor, rawAnchor, anchorX: c.anchorX, anchorY: c.anchorY, mode: "fallback-visible", insets, requestedWidth: requested, requestedHeight, collapsed: false, lifted: false, fitReason: "fallback-visible", balanceWidth: badgeWidth, balanceHeight: badgeHeight, balanceBottom: badgeBottom, balanceGap: badgeGap, balanceReserve: reserve, footprint: { left: x - reserve, right: x + width, top: y, bottom: y + height } };
}
function omniWhaleRigBase() { return typeof OMNI_LANLAN_BASE !== "undefined" && OMNI_LANLAN_BASE ? OMNI_LANLAN_BASE : ""; }
function omniWhaleBubblePlacement(viewport, layout, obstacles = {}) {
  // Light, short-lived bubble: 188px wide, 82–104px high. Standard desktop anchors it in a small berth to the LEFT of the tail:
  // right edge = pet.left−9, top starts at pet.top+6 and may settle lower inside the tail/body band to avoid hard controls.
  // It may transiently cover chat messages (user-approved). Composer, its buttons, diagnostics launcher and lower-right
  // interactive controls are hard obstacles. There is no usage capsule obstacle anymore. If no in-band berth is clear, a right-gutter berth above inputs is
  // available to explicit clicks only (auto=false); otherwise auto is suppressed completely.
  const width = 188, maxHeight = 104, vw = Number(viewport?.w) || 1024, vh = Number(viewport?.h) || 768, pad = 2;
  const hard = [omniWhaleRect(obstacles?.composer), omniWhaleRect(obstacles?.launcher), omniWhaleRect(obstacles?.suggestion), ...(Array.isArray(obstacles?.controls) ? obstacles.controls.map(omniWhaleRect) : [])].filter(Boolean);
  const hit = r => hard.some(o => omniWhaleRectsOverlap(r, o, pad));
  const inside = r => r.left >= 6 && r.top >= 6 && r.right <= vw && r.bottom <= vh;
  if (layout.anchor === "rb" && (layout.mode === "flush-rb" || layout.mode === "lifted")) {
    const left = layout.x - 9 - width, right = layout.x - 9, maxOffset = layout.bottom - maxHeight - layout.y;
    if (left >= 6 && maxOffset >= 0) {
      for (const off of [6, 14, 24, 34, 42, 50, 58, 66, 74, 76]) {
        if (off < 6 || off > maxOffset) continue;
        const r = { left, right, top: layout.y + off, bottom: layout.y + off + maxHeight };
        if (inside(r) && !hit(r)) return { side: "tail-left", topOffset: off, auto: true };
      }
    }
    // DEV-084: when the composer shares the lower band with the enlarged balance panel, the short periodic bubble settles ABOVE the pet/panel (still left of the tail), never over inputs or the balance panel.
    let bottom = Math.min(layout.y, ...hard.map(o => o.top)) - 8;
    const r = { left: vw - width, right: vw, top: bottom - maxHeight, bottom };
    if (inside(r) && !hit(r)) return { side: "tail-left", topOffset: Math.round(r.top - layout.y), auto: true, fallback: "above-input-gutter" };
    return { side: "none", auto: false };
  }
  if (layout.anchorY === "t") {
    const r = { left: layout.right - width, right: layout.right, top: layout.bottom + 10, bottom: layout.bottom + 10 + maxHeight };
    if (inside(r) && !hit(r)) return { side: "below", topOffset: 10, auto: true };
    return { side: "none", auto: false };
  }
  const above = { left: layout.right - width, right: layout.right, top: layout.y - 10 - maxHeight, bottom: layout.y - 10 };
  if (inside(above) && !hit(above)) return { side: "above", topOffset: 0, auto: layout.mode !== "manual-recovery" ? true : false, fallback: layout.mode === "manual-recovery" ? "recovered" : undefined };
  return { side: "none", auto: false };
}

/* DEV-091 B-refined soft-ink jelly comic balloon: ONE closed silhouette (plump asymmetric body + wide-root tapered up-swept speech tail).
 * The tail grows from the lower-right belly with smooth broad concave root transitions, narrows monotonically to a rounded up-swept tip near Lanlan's mouth.
 * One cool jelly fill gradient across body+tail, one thin blue character-hair rim, one shadow. No separate leaf/fin, neck, seam or inner dividing line. */
const OMNI_WHALE_GLASS_PALETTES = Object.freeze({
  valid: Object.freeze({ dash: undefined, stroke: "rgba(18,105,160,.78)", strokeWidth: "1.25", shadow: "drop-shadow(0 11px 14px rgba(12,91,145,.33))", fill: Object.freeze([["0", "#f7feff"], [".22", "#d8f6ff"], [".48", "#9fe5fc"], [".68", "#71d1f3"], [".84", "#4dbbeb"], [".93", "#64c9f0"], ["1", "#d2f5ff"]]) }),
  usage: Object.freeze({ dash: undefined, stroke: "rgba(14,104,164,.78)", strokeWidth: "1.25", shadow: "drop-shadow(0 11px 15px rgba(8,105,170,.32))", fill: Object.freeze([["0", "#f5fdff"], [".22", "#d2f6ff"], [".48", "#96e3fc"], [".68", "#68d0f3"], [".84", "#45b9eb"], [".93", "#5dc7f0"], ["1", "#cdf3ff"]]) }),
  stale: Object.freeze({ dash: "6 4", stroke: "rgba(66,111,145,.56)", strokeWidth: "1.25", shadow: "drop-shadow(0 9px 12px rgba(45,93,128,.24))", fill: Object.freeze([["0", "#f7fafc"], [".22", "#e5eff6"], [".48", "#c9dfed"], [".68", "#b7d0e1"], [".84", "#abc9d9"], [".93", "#b7d1df"], ["1", "#e1eff7"]]) }),
  unavailable: Object.freeze({ dash: undefined, stroke: "rgba(61,126,170,.44)", strokeWidth: "1.25", shadow: "drop-shadow(0 8px 11px rgba(45,110,150,.16))", fill: Object.freeze([["0", "#fbfdff"], [".22", "#eef9ff"], [".48", "#d7effd"], [".68", "#c0e4f8"], [".84", "#afdcf4"], [".93", "#bfe5f8"], ["1", "#e5f5ff"]]) }),
});
function omniWhaleGlassStroke(tone) { return (OMNI_WHALE_GLASS_PALETTES[tone] || OMNI_WHALE_GLASS_PALETTES.valid).stroke; }
/* Panel width is the real HTML layout width (177 in the wide composer band, up to 248 on wide docks). Tip reaches W+~35 and remains in the transparent pet side; the HTML box/geometry is unchanged. */
function omniWhaleBalanceArtPath(panelWidth) {
  const W = Math.round(Math.max(120, Number(panelWidth) || 248) * 100) / 100, n = v => String(Math.round(v * 100) / 100), x = v => n(W + v);
  return "M 28.5 2.4 C 66 -1.6 " + n(W - 33) + " 0.4 " + n(W - 19) + " 4.8 " +
    "C " + n(W - 3) + " 10.8 " + x(2) + " 24.5 " + x(0.9) + " 38.5 " +
    "C " + x(0.5) + " 48 " + x(0.6) + " 58 " + x(0.8) + " 65 " +
    "C " + x(12) + " 72 " + x(28.5) + " 63 " + x(33.5) + " 44 " +
    "C " + x(35) + " 39 " + x(35) + " 34.8 " + x(32.4) + " 32.8 " +
    "C " + x(30.8) + " 31.4 " + x(29) + " 32.8 " + x(27) + " 35.6 " +
    "C " + x(20) + " 43 " + x(7) + " 61 " + x(-8) + " 78 " +
    "C " + x(-12) + " 83 " + x(-16) + " 87 " + x(-20) + " 89.2 " +
    "C " + x(-38) + " 98 86 101.4 51 99.7 " +
    "C 28 98.4 6.5 87.2 1.8 65.5 " +
    "C -1.2 45 1.2 20 16.4 8.8 " +
    "C 19.4 6.3 23.8 3.4 28.5 2.4 Z";
}
const OMNI_WHALE_GLASS_VIEW_PAD = 40;

const OMNI_WHALE_PANE_CSS = "\n/* DEV-113: overlay is exactly the main conversation pane, not the window; pet absolute inside it. */\n.lv-wh-root[data-wh-pane-anchored=\"true\"]{position:fixed!important;inset:auto!important;left:var(--wh-pane-left,0px)!important;top:var(--wh-pane-top,0px)!important;width:var(--wh-pane-w,100vw)!important;height:var(--wh-pane-h,100vh)!important;right:auto!important;bottom:auto!important;overflow:visible!important}\n.lv-wh-root[data-wh-pane-anchored=\"true\"] .lv-wh-pet{position:absolute!important}\n.lv-wh-root[data-wh-layout-mode=\"pane-compact\"] .lv-wh-balance{display:none!important}\n.lv-wh-pet[data-anchor-x=\"r\"] .lv-wh-menu{right:0!important}\n.lv-wh-pet[data-anchor-x=\"l\"] .lv-wh-menu{left:0!important}\n.lv-wh-root .lv-wh-menu{max-width:calc(var(--wh-pane-width,232px) - 8px)!important;box-sizing:border-box!important}\n.lv-wh-pet .lv-wh-bubble-wrap{max-width:calc(var(--wh-pane-width,188px) - 8px)!important}\n.lv-wh-pet[data-wh-menu-side='left'] .lv-wh-menu{left:auto!important;right:calc(100% + 10px)!important;top:auto!important;bottom:0!important;animation:none!important}\n.lv-wh-pet[data-wh-menu-side='right'] .lv-wh-menu{right:auto!important;left:calc(100% + 10px)!important;top:auto!important;bottom:0!important;animation:none!important}\n@media(max-width:600px){.lv-wh-root .lv-wh-balance,.lv-wh-root .lv-wh-bubble-wrap{display:none!important}.lv-wh-root .lv-wh-menu{width:min(228px,calc(var(--wh-pane-width,228px) - 8px))!important;max-width:calc(var(--wh-pane-width,228px) - 8px)!important}}";
function createOmniWhale(React, ReactDOM, bridge = omniWhaleBridge, prefStore = omniWhalePreferences) {
  const h = React.createElement;
  const ORDER = 48, ID = "lanverse-omni-whale", SLOT = "shell.overlay";
  let diagnostics = Object.freeze({ status: "idle", code: "NOT_MOUNTED", message: "Omni 小鲸鱼尚未挂载。", slot: SLOT, id: ID, order: ORDER });
  const setDiag = next => { diagnostics = Object.freeze({ ...diagnostics, ...next }); };
  function OmniWhaleWidget({ ctx, hostLang }) {
    const lang = hostLang || "zh", zh = omniWhaleZh(lang), text = omniWhaleUiText(lang);
    const uid = typeof React.useId === "function" ? React.useId() : "omni";
    const safeUid = String(uid).replace(/[^a-zA-Z0-9_-]/g, "");
    const bubbleId = "lanverse-omni-whale-bubble-" + safeUid, menuId = "lanverse-omni-whale-menu-" + safeUid;
    const bridgeSnapshot = React.useSyncExternalStore(bridge.subscribe, bridge.getSnapshot);
    const prefSnapshot = React.useSyncExternalStore(prefStore.subscribe, prefStore.getSnapshot);
    const balancePolicy = (typeof balanceReportPreferences !== "undefined" && balanceReportPreferences && typeof balanceReportPreferences.subscribe === "function") ? React.useSyncExternalStore(balanceReportPreferences.subscribe, balanceReportPreferences.getSnapshot) : { enabled: true };
    const theme = useOmniWhaleTheme(React), reduced = useOmniWhaleReduced(React), pageVisible = useOmniWhalePageVisible(React), viewport = useOmniWhaleViewport(React);
    const pane = useOmniWhalePane(React, viewport);
    // All whale math runs in the main conversation pane’s own coordinate space, never window.right/bottom.
    const vp = { w: Math.max(1, pane.w), h: Math.max(1, pane.h), paneMode: true };
    const paneCompact = vp.w < 350 || vp.h < 300;
    const [shownReport, setShownReport] = React.useState(null);
    const [menuOpen, setMenuOpen] = React.useState(false);
    const [hover, setHover] = React.useState(false);
    const [focusWithin, setFocusWithin] = React.useState(false);
    const [dragging, setDragging] = React.useState(false);
    const [dragPos, setDragPos] = React.useState(null);
    const [pulse, setPulse] = React.useState(0);
    const [ackedConsumption, setAckedConsumption] = React.useState(null);
    const [layoutEpoch, setLayoutEpoch] = React.useState(0);
    const [rigStatus, setRigStatus] = React.useState("loading");
    const rootRef = React.useRef(null), petRef = React.useRef(null), whaleBtnRef = React.useRef(null), menuRef = React.useRef(null), canvasRef = React.useRef(null);
    const schedulerRef = React.useRef(null), gestureRef = React.useRef(null), dragPosRef = React.useRef(null), longPressRef = React.useRef(null), suppressTimerRef = React.useRef(null);
    const suppressClickRef = React.useRef(false), longPressFiredRef = React.useRef(false), tickRef = React.useRef(-1), obstacleSigRef = React.useRef(""), rigRef = React.useRef(null), rigKindRef = React.useRef("loading"), reportingRef = React.useRef(false), talkTimerRef = React.useRef(null), reducedRef = React.useRef(false), pageVisibleRef = React.useRef(true);
    const handledConsumptionRef = React.useRef(null), ackedConsumptionRef = React.useRef(null), openRef = React.useRef(false), shownReportRef = React.useRef(null), balanceEnabledRef = React.useRef(true), prefsRef = React.useRef(prefSnapshot), langRef = React.useRef(lang), suppressedRef = React.useRef(false);
    const onIdleRef = React.useRef(null), onAutoHideRef = React.useRef(null);
    prefsRef.current = prefSnapshot; langRef.current = lang; shownReportRef.current = shownReport; ackedConsumptionRef.current = ackedConsumption;
    reducedRef.current = reduced; pageVisibleRef.current = pageVisible;

    // DEV-113 perf: obstacle geometry is measured once per pane/viewport key and refreshed in rAF batches.
    // Drag frames reuse the pointerdown snapshot; a fresh measurement runs once after the drag settles.
    const obstacleCacheRef = React.useRef({ key: "", sig: "", value: null }), dragObstacleRef = React.useRef(null);
    const obstacleKey = [vp.w, vp.h, pane.left, pane.top, pane.w, pane.h].join("|");
    let obstacles;
    if (dragging && dragObstacleRef.current) {
      obstacles = dragObstacleRef.current;
    } else if (obstacleCacheRef.current.value && obstacleCacheRef.current.key === obstacleKey) {
      obstacles = obstacleCacheRef.current.value;
      obstacleSigRef.current = obstacleCacheRef.current.sig;
    } else {
      obstacles = readOmniWhaleObstacles(vp, pane);
      const sig = JSON.stringify(obstacles);
      obstacleCacheRef.current = { key: obstacleKey, sig, value: obstacles };
      obstacleSigRef.current = sig;
    }
    const layout = paneCompact ? (() => {
      const requested = omniWhalePetSize(prefSnapshot, vp);
      const fitW = Math.min(requested, Math.max(24, Math.floor(vp.w - 12)), Math.max(24, Math.floor((vp.h - 12) * 230 / 360)));
      const width = Math.max(1, fitW), height = omniWhalePetHeight(width);
      const raw = ["rb","lb","rt","lt"].includes(prefSnapshot?.anchor) ? prefSnapshot.anchor : "rb";
      const ax = raw[0] === "l" ? "l" : "r", ay = raw[1] === "t" ? "t" : "b";
      const x = ax === "l" ? 6 : Math.max(6, Math.round(vp.w - width - 6));
      const y = ay === "t" ? 6 : Math.max(6, Math.round(vp.h - height - 6));
      return { width, height, x, y, right: x + width, bottom: y + height, anchor: ax + ay, rawAnchor: raw, anchorX: ax, anchorY: ay, mode: "pane-compact", insets: { left: 6, right: 6, top: 6, bottom: 6 }, requestedWidth: requested, requestedHeight: omniWhalePetHeight(requested), collapsed: false, lifted: false, fitReason: "pane-compact: plaque and bubbles suppressed; pet kept inside pane", balanceWidth: 0, balanceHeight: 0, balanceBottom: 0, balanceGap: 0, balanceBox: null, balanceReserve: 0, footprint: { left: x, right: x + width, top: y, bottom: y + height } };
    })() : computeOmniWhaleLayout(vp, prefSnapshot, obstacles);
    const hideFloatPanels = (Number(viewport?.w)||0) <= 600;
    const panelAllowed = !paneCompact;
    const reportsSuppressed = hideFloatPanels || paneCompact;
    suppressedRef.current = reportsSuppressed;
    void layoutEpoch;
    const size = layout.width, petHeight = layout.height, insets = layout.insets;
    const balanceEnabled = balancePolicy?.enabled !== false;
    const balanceView = balanceEnabled ? omniWhaleBalanceBadge(bridgeSnapshot.balance, lang) : null;
    const rigBase = omniWhaleRigBase();
    balanceEnabledRef.current = balanceEnabled;
    // DEV-088 comic speech balloon: the one blue-white glass SVG exists ONLY while a complete real report is on stage. Resting renders no report node at all (no empty shell, no persistent balance card).
    const open = panelAllowed && !prefSnapshot.paused && Boolean(shownReport) && omniWhaleReportReady(shownReport) && (shownReport.kind === "usage" || balanceEnabled);
    const item = open ? shownReport : null;
    openRef.current = open;
    const rawAnchor = dragPos && dragging ? omniWhaleAnchorFromRect({ x: dragPos.x, y: dragPos.y, width: size, height: petHeight }, vp) : prefSnapshot.anchor;
    // Narrow screens reserve the top corners for the pet so the chat composer and send controls stay reachable; desktop keeps the user's snapped corner.
    const anchor = vp.w <= 320 && !(dragPos && dragging) ? rawAnchor[0] + "t" : rawAnchor;
    const anchorX = anchor[0], anchorY = anchor[1];
    const petState = dragging ? "surprise-drag" : prefSnapshot.paused ? "sleepy" : open ? "report-happy" : "idle";
    const artSource = rigBase ? "lanlan-rig" : "placeholder";
    const hold = hover || focusWithin || menuOpen || dragging;

    function showReport(next) {
      if (suppressedRef.current) return false;
      if (!next || !omniWhaleReportReady(next) || (next.kind === "balance" && !balanceEnabledRef.current)) return false;
      const prev = shownReportRef.current;
      if (prev && prev.kind === "usage" && prev.consumptionId && prev.consumptionId !== next.consumptionId) ackConsumption(prev.consumptionId);
      shownReportRef.current = next; setShownReport(next); openRef.current = true; setPulse(p => p + 1);
      return true;
    }
    function ackConsumption(id) {
      if (!id) return;
      handledConsumptionRef.current = id;
      ackedConsumptionRef.current = id;
      setAckedConsumption(id);
      bridge.ackConsumption(id);
    }
    function clearLongPress() { if (longPressRef.current !== null) { clearTimeout(longPressRef.current); longPressRef.current = null; } }
    function closeBubbleCore(manual) {
      const cur = shownReportRef.current;
      if (cur && cur.kind === "usage" && cur.consumptionId) ackConsumption(cur.consumptionId);
      shownReportRef.current = null; setShownReport(null);
      openRef.current = false;
      if (manual) schedulerRef.current?.dismiss();
    }
    function closeBubbleRef(manual) { closeBubbleCore(manual); }
    function resetGesture() {
      clearLongPress();
      gestureRef.current = null;
      dragPosRef.current = null;
      dragObstacleRef.current = null;
      setDragging(false);
      setDragPos(null);
    }
    function openMenu() {
      clearLongPress();
      if (openRef.current || shownReportRef.current) closeBubbleCore(false);
      setMenuOpen(true);
    }
    function closeMenu(refocus) {
      setMenuOpen(false);
      if (refocus) queueMicrotask(() => { try { whaleBtnRef.current?.focus(); } catch (_) {} });
    }
    function togglePause() {
      const next = !prefsRef.current.paused;
      if (next) closeBubbleCore(false);
      prefStore.set({ paused: next });
      setMenuOpen(false);
      queueMicrotask(() => { try { whaleBtnRef.current?.focus(); } catch (_) {} });
    }
    function cycleSize() {
      const current = prefsRef.current.size;
      const idx = OMNI_WHALE_SIZES.indexOf(current);
      const next = OMNI_WHALE_SIZES[(idx + 1 + OMNI_WHALE_SIZES.length) % OMNI_WHALE_SIZES.length];
      prefStore.set({ size: next });
    }
    function resetPosition() {
      if (openRef.current || shownReportRef.current) closeBubbleCore(false);
      prefStore.set({ anchor: "rb" });
      setMenuOpen(false);
      queueMicrotask(() => { try { whaleBtnRef.current?.focus(); } catch (_) {} });
    }

    onIdleRef.current = function () {
      const prefs = prefsRef.current;
      if (prefs.paused || !pageVisibleRef.current || suppressedRef.current) { schedulerRef.current?.setBubble(false); return; }
      const nextTick = tickRef.current + 1;
      const snap = bridge.getSnapshot();
      const candidate = buildOmniWhaleReport({ ...snap, balance: balanceEnabledRef.current ? snap.balance : null }, { lang: langRef.current, tick: nextTick, acknowledgedConsumption: ackedConsumptionRef.current });
      if (!candidate.length || !omniWhaleReportReady(candidate[0])) { schedulerRef.current?.setBubble(false); return; }
      tickRef.current = nextTick;
      // Even ticks lead with real balance, odd ticks with real turn tokens. If one topic is unavailable, the other carries that round; if neither has real content, nothing appears.
      if (!showReport(candidate[0])) schedulerRef.current?.setBubble(false);
    };
    onAutoHideRef.current = function () {
      if (suppressedRef.current) { schedulerRef.current?.setBubble(false); return; }
      const cur = shownReportRef.current;
      if (cur && cur.kind === "usage" && cur.consumptionId) ackConsumption(cur.consumptionId);
      shownReportRef.current = null; setShownReport(null); openRef.current = false;
      if (prefsRef.current.paused) schedulerRef.current?.dismiss();
    };

    React.useEffect(() => {
      const sched = createOmniWhaleScheduler({
        allowed: readVisibleSafe(),
        hold,
        onIdle: () => { try { onIdleRef.current?.(); } catch (_) {} },
        onAutoHide: () => { try { onAutoHideRef.current?.(); } catch (_) {} },
      });
      schedulerRef.current = sched;
      if (prefStore.getSnapshot().paused) sched.dismiss();
      return () => { sched.dispose(); schedulerRef.current = null; };
    }, []);
    // Narrow/compact layouts hide the report surface: clear any on-stage report synchronously (before paint) without acking it,
    // so the old open expression is false for every effect and the one-shot consumption can return when space is available again.
    React.useLayoutEffect(() => {
      if (!reportsSuppressed) return;
      schedulerRef.current?.setBubble(false);
      const cur = shownReportRef.current;
      if (!cur) return;
      if (cur.kind === "usage" && cur.consumptionId && handledConsumptionRef.current === cur.consumptionId) handledConsumptionRef.current = null;
      shownReportRef.current = null; openRef.current = false; setShownReport(null);
    }, [reportsSuppressed]);
    function readVisibleSafe() { try { return typeof document === "undefined" || document.visibilityState !== "hidden"; } catch (_) { return true; } }
    function readReducedSafe() { try { return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (_) { return false; } }

    // Watch only the measured real obstacles (host composer card/controls); rAF-batched, cached by signature, paused while hidden or dragging.
    React.useEffect(() => {
      if (dragging) return undefined;
      if (typeof window === "undefined") return undefined;
      let raf = 0, timer = null;
      const hiddenNow = () => { try { return typeof document !== "undefined" && document.hidden === true; } catch (_) { return false; } };
      const keyNow = () => [vp.w, vp.h, pane.left, pane.top, pane.w, pane.h].join("|");
      const check = () => { try {
        if (hiddenNow()) return;
        const next = readOmniWhaleObstacles(vp, pane), sig = JSON.stringify(next);
        if (sig !== obstacleSigRef.current) {
          obstacleSigRef.current = sig;
          obstacleCacheRef.current = { key: keyNow(), sig, value: next };
          setLayoutEpoch(v => v + 1);
        }
      } catch (_) {} };
      const schedule = () => { if (raf) return; if (typeof requestAnimationFrame !== "function") { check(); return; } raf = requestAnimationFrame(() => { raf = 0; check(); }); };
      const stop = () => { if (timer !== null) { clearInterval(timer); timer = null; } };
      const start = () => { if (timer !== null || hiddenNow()) return; timer = setInterval(schedule, 2400); };
      const onVis = () => { if (hiddenNow()) { stop(); if (raf) { cancelAnimationFrame(raf); raf = 0; } } else { schedule(); start(); } };
      window.addEventListener("resize", schedule); window.addEventListener("orientationchange", schedule);
      if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVis);
      if (!hiddenNow()) { schedule(); start(); }
      return () => { stop(); if (raf) cancelAnimationFrame(raf); window.removeEventListener("resize", schedule); window.removeEventListener("orientationchange", schedule); if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVis); };
    }, [viewport.w, viewport.h, pane.left, pane.top, pane.w, pane.h, dragging]);
    // One persistent live rig instance for the life of the overlay. The canvas, timeline and phase are never replaced
    // when bubbles, task state, pause, drag, theme or size change. Only true unmount/hot update destroys WebGL + events.
    React.useEffect(() => {
      let cancel = false, instance = null;
      const canvas = canvasRef.current, base = omniWhaleRigBase();
      const staticMode = kind => { if (cancel) return; rigKindRef.current = kind; rigRef.current = null; setRigStatus("static"); setDiag({ rig: kind, art: base ? "lanlan-static-fallback" : "placeholder" }); };
      if (!canvas || !base) { staticMode("placeholder-no-base"); return undefined; }
      let api = null; try { api = typeof window !== "undefined" ? window.Lanlan : null; } catch (_) {}
      if (!api || typeof api.mount !== "function") { staticMode("static-rig-unavailable"); return undefined; }
      (async () => {
        try {
          const img = new Image(); img.decoding = "sync"; img.src = base;
          if (typeof img.decode === "function") await img.decode();
          else await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = () => reject(new Error("base image failed")); });
          if (cancel) return;
          let rig = null;
          // DEV-113 perf: WebGL context loss shows the untouched static art; restore rebuilds GL and resumes the live rig.
          const rigEvents = {
            onContextLost: () => { if (cancel) return; rigKindRef.current = "webgl2-context-lost"; setRigStatus("static"); setDiag({ rig: "webgl2-context-lost", art: base ? "lanlan-static-fallback" : "placeholder" }); },
            onContextRestored: () => { if (cancel) return; rigKindRef.current = "webgl2-live"; setDiag({ rig: "webgl2-live", art: "lanlan-rig" }); setRigStatus("live"); },
          };
          try { rig = api.mount(canvas, img, rigEvents); } catch (_) { staticMode("static-webgl2-unavailable"); return; }
          if (cancel) { try { rig.destroy(); } catch (_) {} return; }
          instance = rig; rigRef.current = rig; rigKindRef.current = "webgl2-live";
          try { rig.setReporting(Boolean(reportingRef.current)); } catch (_) {}
          try { if (reducedRef.current || !pageVisibleRef.current || (typeof document !== "undefined" && document.hidden)) rig.pause(); } catch (_) {}
          setDiag({ rig: "webgl2-live", art: "lanlan-rig" });
          if (!cancel) setRigStatus("live");
        } catch (_) { staticMode("static-base-decode-failed"); }
      })();
      return () => { cancel = true; try { if (instance && typeof instance.destroy === "function") instance.destroy(); } catch (_) {} if (rigRef.current === instance) rigRef.current = null; };
    }, []);
    // Hidden or reduced motion: stop rAF. Reduced/static rendering shows the untouched base image (open-eyed, looking up-left at first frame).
    React.useEffect(() => {
      const rig = rigRef.current; if (!rig) return;
      try { if (reduced || !pageVisible || (typeof document !== "undefined" && document.hidden)) rig.pause(); else rig.play(); } catch (_) {}
    }, [rigStatus, reduced, pageVisible]);
    // Speaking phase is brief and follows real bubble opening/advancing/auto reminders. After it settles the rig smiles/closes mouth naturally.
    React.useEffect(() => {
      const stopTalk = () => { if (talkTimerRef.current !== null) { clearTimeout(talkTimerRef.current); talkTimerRef.current = null; } reportingRef.current = false; try { rigRef.current?.setReporting(false); } catch (_) {} };
      if (!open || !item || prefSnapshot.paused || reduced || rigStatus !== "live") { stopTalk(); return undefined; }
      const duration = Math.max(620, Math.min(1050, 560 + String(item.text || "").length * 11));
      reportingRef.current = true; try { rigRef.current?.setReporting(true); } catch (_) {}
      if (talkTimerRef.current !== null) clearTimeout(talkTimerRef.current);
      talkTimerRef.current = setTimeout(() => { talkTimerRef.current = null; reportingRef.current = false; try { rigRef.current?.setReporting(false); } catch (_) {} }, duration);
      return () => { if (talkTimerRef.current !== null) { clearTimeout(talkTimerRef.current); talkTimerRef.current = null; } reportingRef.current = false; try { rigRef.current?.setReporting(false); } catch (_) {} };
    }, [open, item && item.id, pulse, prefSnapshot.paused, reduced, rigStatus]);
    React.useEffect(() => {
      const sched = schedulerRef.current; if (!sched) return;
      sched.setAllowed(pageVisible);
      if (!pageVisible || reportsSuppressed) sched.setAllowed(false);
    }, [pageVisible, reportsSuppressed]);
    React.useEffect(() => {
      schedulerRef.current?.setHold(hover || focusWithin || menuOpen || dragging);
    }, [hover, focusWithin, menuOpen, dragging]);
    React.useEffect(() => {
      schedulerRef.current?.setBubble(open);
      if (open) schedulerRef.current?.touch();
    }, [open, shownReport && shownReport.id]);
    const prevPausedRef = React.useRef(prefSnapshot.paused);
    React.useEffect(() => {
      const was = prevPausedRef.current, now = prefSnapshot.paused;
      prevPausedRef.current = now;
      if (now) schedulerRef.current?.dismiss();
      else if (was) schedulerRef.current?.rearm();
      if (now && (openRef.current || shownReportRef.current)) closeBubbleCore(false);
    }, [prefSnapshot.paused]);
    React.useEffect(() => { if (!pageVisible && (openRef.current || shownReportRef.current)) closeBubbleCore(false); }, [pageVisible]);
    React.useEffect(() => { if (!balanceEnabled && shownReportRef.current && shownReportRef.current.kind === "balance") closeBubbleCore(false); }, [balanceEnabled]);
    // DEV-093 rev5: a different active conversation immediately dismisses any previous-window completion; late updates are also rejected by the bridge token/session gate.
    React.useEffect(() => { if (openRef.current || shownReportRef.current) closeBubbleCore(false); }, [bridgeSnapshot.activeSessionId]);
    React.useEffect(() => {
      if (!prefSnapshot.paused) return;
      setMenuOpen(false);
    }, [prefSnapshot.paused]);
    React.useEffect(() => {
      const event = bridgeSnapshot.consumption;
      if (!event || handledConsumptionRef.current === event.id) return;
      // Narrow/compact layouts hide the report surface: keep the one-shot consumption pending, never ack it unseen.
      if (suppressedRef.current) return;
      if (prefSnapshot.paused || !pageVisible || !omniWhaleUsageBadge(event, lang)) { handledConsumptionRef.current = event.id; ackConsumption(event.id); return; }
      const one = buildOmniWhaleReport({ consumption: event }, { lang, tick: 0, acknowledgedConsumption: null })[0];
      if (!omniWhaleReportReady(one)) { handledConsumptionRef.current = event.id; ackConsumption(event.id); return; }
      // A real turn ending immediately puts this turn's complete token report on the same transient comic bubble (never a second bubble, never an empty shell).
      setMenuOpen(false);
      showReport(one);
      handledConsumptionRef.current = event.id;
    }, [bridgeSnapshot.consumption, prefSnapshot.paused, pageVisible, reportsSuppressed]);
    React.useEffect(() => {
      if (!menuOpen) return undefined;
      queueMicrotask(() => { try { const first = menuRef.current?.querySelector("button"); first?.focus(); } catch (_) {} });
      return undefined;
    }, [menuOpen]);
    React.useEffect(() => {
      if (!menuOpen) return undefined;
      const onDown = event => {
        const root = rootRef.current;
        if (root && event.target && typeof root.contains === "function" && root.contains(event.target)) return;
        setMenuOpen(false);
      };
      document.addEventListener("pointerdown", onDown, true);
      return () => document.removeEventListener("pointerdown", onDown, true);
    }, [menuOpen]);
    React.useEffect(() => {
      if (!open && !menuOpen) return undefined;
      const onKey = event => {
        if (event.key !== "Escape" || event.defaultPrevented) return;
        const root = rootRef.current, active = typeof document !== "undefined" ? document.activeElement : null;
        const targetInside = Boolean(root && event.target && typeof root.contains === "function" && root.contains(event.target));
        const activeInside = Boolean(root && active && typeof root.contains === "function" && root.contains(active));
        if (!targetInside && !activeInside && active && active !== document.body) return;
        event.preventDefault(); event.stopPropagation();
        if (menuOpen) { setMenuOpen(false); if (targetInside || activeInside) queueMicrotask(() => { try { whaleBtnRef.current?.focus(); } catch (_) {} }); }
        else if (open) { closeBubbleCore(true); queueMicrotask(() => { try { whaleBtnRef.current?.focus(); } catch (_) {} }); }
      };
      document.addEventListener("keydown", onKey, true);
      return () => document.removeEventListener("keydown", onKey, true);
    }, [open, menuOpen]);
    React.useEffect(() => () => {
      clearLongPress();
      if (suppressTimerRef.current !== null) { clearTimeout(suppressTimerRef.current); suppressTimerRef.current = null; }
      if (schedulerRef.current) { schedulerRef.current.dispose(); schedulerRef.current = null; }
    }, []);

    function onPointerDown(event) {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const rect = petRef.current?.getBoundingClientRect?.();
      if (!rect) return;
      dragObstacleRef.current = readOmniWhaleObstacles(vp, pane);
      gestureRef.current = { id: event.pointerId, startX: event.clientX, startY: event.clientY, offsetX: event.clientX - rect.left, offsetY: event.clientY - rect.top, moved: false };
      try { event.currentTarget.setPointerCapture?.(event.pointerId); } catch (_) {}
      clearLongPress();
      longPressRef.current = setTimeout(() => {
        longPressRef.current = null;
        if (gestureRef.current && !gestureRef.current.moved) { longPressFiredRef.current = true; suppressClickRef.current = true; openMenu(); }
      }, 560);
    }
    function onPointerMove(event) {
      const g = gestureRef.current;
      if (!g || g.id !== event.pointerId) return;
      const dx = event.clientX - g.startX, dy = event.clientY - g.startY;
      if (!g.moved && Math.sqrt(dx * dx + dy * dy) >= 6) {
        g.moved = true; clearLongPress(); suppressClickRef.current = true;
        if (openRef.current) closeBubbleCore(false);
        setMenuOpen(false);
        setDragging(true);
      }
      if (!g.moved) return;
      if (event.cancelable) event.preventDefault();
      const next = { x: omniWhaleClamp(event.clientX - pane.left - g.offsetX, layout.balanceReserve + 4, Math.max(layout.balanceReserve + 4, vp.w - size - 4)), y: omniWhaleClamp(event.clientY - pane.top - g.offsetY, 4, Math.max(4, vp.h - petHeight - 4)) };
      dragPosRef.current = next; setDragPos(next);
    }
    function finishPointer(event, cancelled) {
      const g = gestureRef.current; if (!g || g.id !== event.pointerId) return;
      clearLongPress();
      try { event.currentTarget.releasePointerCapture?.(event.pointerId); } catch (_) {}
      gestureRef.current = null;
      if (g.moved) {
        if (!cancelled) {
          const pos = dragPosRef.current || { x: 0, y: 0 };
          const nextAnchor = omniWhaleAnchorFromRect({ x: pos.x, y: pos.y, width: size, height: petHeight }, vp);
          prefStore.set({ anchor: nextAnchor });
        }
        dragPosRef.current = null; dragObstacleRef.current = null; setDragPos(null); setDragging(false);
        if (suppressTimerRef.current !== null) clearTimeout(suppressTimerRef.current);
        suppressTimerRef.current = setTimeout(() => { suppressClickRef.current = false; suppressTimerRef.current = null; }, 90);
      } else dragObstacleRef.current = null;
    }
    function onWhaleClick(event) {
      if (event.detail > 1) return; // the second click of a double-click is ignored: never hide, never double-toggle
      if (suppressClickRef.current) { suppressClickRef.current = false; longPressFiredRef.current = false; return; }
      if (longPressFiredRef.current) { longPressFiredRef.current = false; return; }
      if (menuOpen) closeMenu(true); else openMenu();
    }
    function onWhaleContextMenu(event) { event.preventDefault?.(); openMenu(); }

    // The sole report surface is a transient comic balloon: ONLY a complete report on stage may render the glass SVG and its text. No resting balance card, no unavailable placeholder.
    // DEV-091: while the token report is on stage, refresh its token/cost text in place from the latest ready bridge round (price edits/real usage updates). The scheduled hide timer/id is untouched.
    const liveUsage = open && item && item.kind === "usage" && !item.oneShot ? omniWhaleUsageBadge(bridgeSnapshot.usage, lang) : null;
    const activeUsage = liveUsage || (open && item && item.kind === "usage" ? item.badge : null);
    const activeBalance = open && item && item.kind === "balance" ? item.badge : null;
    const activePanel = activeUsage || activeBalance;
    const panelTopic = activeUsage ? "usage" : activeBalance ? "balance" : "none";
    const panelState = activeUsage ? "valid" : activeBalance ? activeBalance.status : "idle";
    const tokenLayout = activeUsage ? omniWhaleTokensLayout(activeUsage.number, layout.balanceWidth) : null;
    const glassTone = activeUsage ? "usage" : activeBalance && activeBalance.stale ? "stale" : "valid";
    const completionBalance = open && item && item.kind === "usage" && item.oneShot ? (balanceEnabled ? omniWhaleGlobalBalanceLine(bridgeSnapshot.balance, lang) : Object.freeze({ status: "disabled", fetchedAt: null, text: zh ? "账户全局 余额播报已关闭" : "Account-wide balance reporting is off", aria: zh ? "账户全局余额播报已关闭，本插件未读取官方账户" : "Account-wide balance reporting is off; official account was not read" })) : null;
    const reportAria = activePanel ? ((activePanel.aria || activePanel.text) + (completionBalance ? "；" + completionBalance.aria : "")) : "";
    const glassPalette = OMNI_WHALE_GLASS_PALETTES[glassTone];
    const glassPath = omniWhaleBalanceArtPath(layout.balanceWidth);
    const glassViewWidth = layout.balanceWidth + OMNI_WHALE_GLASS_VIEW_PAD;
    if (typeof document === "undefined") return null;
    const bottomInset = anchorX === "l" ? (insets.leftBottom ?? insets.bottom) : insets.bottom;
    const draggingNow = Boolean(dragPos && dragging);
    const activeX = draggingNow ? dragPos.x : layout.x, activeY = draggingNow ? dragPos.y : layout.y;
    const anchorStyle = { left: activeX + "px", top: activeY + "px" };
    const effectiveState = petState;
    const facing = anchorX === "l" ? "right" : "left";
    const liveView = rigStatus === "live" && !reduced;
    let content;
    {
      const character = h("button", {
        ref: whaleBtnRef, type: "button", className: "lv-wh-character", "data-lv-wh-character": "true", "data-pet-state": effectiveState, "data-art-source": artSource, "data-rig-status": rigStatus,
        "aria-label": text.characterAria(effectiveState, menuOpen), "aria-haspopup": "menu", "aria-expanded": menuOpen, "aria-controls": menuId, "aria-describedby": undefined, title: text.characterAria(effectiveState, menuOpen),
        onClick: onWhaleClick, onContextMenu: onWhaleContextMenu,
        onPointerDown, onPointerMove, onPointerUp: event => finishPointer(event, false), onPointerCancel: event => finishPointer(event, true),
      },
        h("span", { className: "lv-wh-aura", "aria-hidden": true }),
        h("span", { className: "lv-wh-bob", "aria-hidden": true },
          h("span", { className: "lv-wh-facing", "data-facing": facing, "aria-hidden": true },
            rigBase ? [
              h("canvas", { key: "lanlan-rig", ref: canvasRef, className: "lv-wh-rig-canvas", width: 230, height: 360, "data-rig-canvas": "lanlan-v2", "data-rig-instance": "persistent", "aria-hidden": true, style: { visibility: liveView ? "visible" : "hidden" } }),
              !liveView ? h("img", { key: "lanlan-static", className: "lv-wh-rig-static", src: rigBase, alt: "", draggable: false, decoding: "sync", "data-rig-fallback": rigStatus === "live" ? "reduced-motion" : rigStatus }) : null,
            ] : h(OmniWhalePlaceholder, { h, state: effectiveState, text, lang: zh ? "zh" : "en" }))),
        h("span", { className: "lv-wh-mote m1", "aria-hidden": true }), h("span", { className: "lv-wh-mote m2", "aria-hidden": true }), h("span", { className: "lv-wh-mote m3", "aria-hidden": true }),
        open ? h("span", { key: pulse, className: "lv-wh-ripple", "aria-hidden": true }) : null
      );
      const menu = menuOpen ? h("div", { ref: menuRef, id: menuId, className: "lv-wh-menu", role: "menu", "aria-label": text.title, "data-lv-wh-menu": "true" },
        h("div", { className: "lv-wh-menu-head", role: "presentation" },
          h("span", { className: "lv-wh-menu-head-mark", "aria-hidden": true }, h(OmniWhaleGlyph, { h, name: "whale" })),
          h("span", { className: "lv-wh-menu-title" }, h("strong", null, text.title), h("small", null, prefSnapshot.paused ? text.autoOff : text.autoOn))),
        h("button", { type: "button", role: "menuitem", className: "lv-wh-menu-item", "data-lv-wh-action": "pause", onClick: togglePause }, h(OmniWhaleGlyph, { h, name: prefSnapshot.paused ? "play" : "pause" }), h("span", { className: "lv-wh-menu-label" }, prefSnapshot.paused ? text.resume : text.pause)),
        h("button", { type: "button", role: "menuitem", className: "lv-wh-menu-item", "data-lv-wh-action": "size", onClick: cycleSize }, h(OmniWhaleGlyph, { h, name: "size" }), h("span", { className: "lv-wh-menu-label" }, text.size), h("span", { className: "lv-wh-menu-value" }, text.sizeName[prefSnapshot.size] + " · " + prefSnapshot.size + "px")),
        h("button", { type: "button", role: "menuitem", className: "lv-wh-menu-item", "data-lv-wh-action": "reset", onClick: resetPosition }, h(OmniWhaleGlyph, { h, name: "reset" }), h("span", { className: "lv-wh-menu-label" }, text.reset)),
        h("div", { className: "lv-wh-menu-foot", role: "presentation" }, text.menuFoot)) : null;
      // DEV-091 B-refined: ONE soft-ink jelly speech balloon. The SVG exists only while a complete real report is on stage.
      // A single closed path paints the plump asymmetric body and its broad-root, monotonically tapering up-swept tail.
      // One cool jelly fill, one thin blue rim, one shadow; soft water-film highlights live inside the same clip (no bubble rings, no tail piece).
      const glassRound = v => String(Math.round(v * 100) / 100), gw = layout.balanceWidth, gh = layout.balanceHeight;
      const reportPanelView = activePanel ? h("div", { className: "lv-wh-balance" + (activeUsage ? " is-usage" : activeBalance.stale ? " is-stale" : "") + (completionBalance ? " is-completion" : ""), "data-lv-wh-balance": "true", "data-lv-wh-report-panel": "true", "data-art-shape": "unified-single-path", "data-topic": panelTopic, "data-state": panelState, "data-cost-state": activeUsage ? activeUsage.cost.state : undefined, "data-cost-basis": activeUsage ? activeUsage.cost.basis || "local-price-book" : undefined, "data-completion": completionBalance ? "true" : undefined, "data-global-balance-status": completionBalance ? completionBalance.status : undefined, "data-global-balance-fetched-at": completionBalance && completionBalance.fetchedAt !== null ? new Date(completionBalance.fetchedAt).toISOString() : undefined, "data-currency": activeUsage ? undefined : activeBalance.currency || undefined, role: "status", "aria-live": "polite", "aria-atomic": "true", "aria-label": reportAria, title: reportAria },
        h("svg", { className: "lv-wh-balance-art", "data-lv-wh-balance-art": "true", "data-art-kind": "unified-single-path", "data-tone": glassTone, "data-tip-reach": "35", "data-root-width": "broad-concave", viewBox: "0 0 " + glassViewWidth + " " + gh, width: glassViewWidth, height: gh, style: { filter: glassPalette.shadow }, "aria-hidden": "true", focusable: "false", preserveAspectRatio: "none" },
          h("defs", null,
            h("linearGradient", { id: "lv-wh-balance-union-fill", x1: "6", y1: "12", x2: glassRound(gw + 34), y2: "56", gradientUnits: "userSpaceOnUse" }, glassPalette.fill.map(([offset, color], i) => h("stop", { key: i, offset, stopColor: color }))),
            h("clipPath", { id: "lv-wh-balance-union-clip" }, h("path", { d: glassPath }))),
          h("path", { className: "lv-wh-balance-union-shape", d: glassPath, fill: "url(#lv-wh-balance-union-fill)", stroke: glassPalette.stroke, strokeWidth: glassPalette.strokeWidth, strokeLinejoin: "round", strokeDasharray: glassPalette.dash }),
          h("g", { clipPath: "url(#lv-wh-balance-union-clip)", "data-lv-wh-highlight": "water-film", "aria-hidden": "true", opacity: glassTone === "stale" ? "0.55" : glassTone === "unavailable" ? "0.6" : "1" },
            h("ellipse", { cx: glassRound(gw * 0.36), cy: "19", rx: glassRound(gw * 0.36), ry: "15", fill: "#ffffff", opacity: ".24", transform: "rotate(-5 " + glassRound(gw * 0.36) + " 19)" }),
            h("path", { d: "M 22 27 C 40 12 86 6 " + glassRound(gw - 24) + " 11.5", fill: "none", stroke: "#ffffff", strokeWidth: "5", strokeLinecap: "round", opacity: ".50" }),
            h("path", { d: "M 26 24 C 46 10.5 86 6.5 " + glassRound(gw - 34) + " 9.7", fill: "none", stroke: "#f7feff", strokeWidth: "1.9", strokeLinecap: "round", opacity: ".92" }),
            h("path", { d: "M 27 80 C 56 92 103 92 " + glassRound(gw - 25) + " 84", fill: "none", stroke: "#e8fbff", strokeWidth: "1.8", strokeLinecap: "round", opacity: ".25" }),
            h("path", { d: "M " + glassRound(gw + 4) + " 66 C " + glassRound(gw + 13) + " 63 " + glassRound(gw + 21) + " 53 " + glassRound(gw + 27) + " 42", fill: "none", stroke: "#ffffff", strokeWidth: "1.7", strokeLinecap: "round", opacity: ".48" }))),
        h("span", { className: "lv-wh-balance-label" }, activePanel.label),
        activeUsage ? [
          h("strong", { key: "tokens", className: "lv-wh-balance-value is-usage-value", "data-lv-wh-usage-value": "true", style: { "--wh-token-font": tokenLayout.numberFont + "px", "--wh-token-unit": tokenLayout.unitFont + "px", "--wh-token-gap": tokenLayout.gap + "px" } },
            h("span", { className: "lv-wh-balance-token-number" }, activeUsage.number), h("span", { className: "lv-wh-balance-token-unit" }, activeUsage.unit)),
          h("div", { key: "cost", className: "lv-wh-balance-cost" + (activeUsage.cost.state === "pending" ? " is-pending" : activeUsage.cost.state === "partial" ? " is-partial" : ""), "data-lv-wh-cost": activeUsage.cost.state, "aria-hidden": "true" },
            h("span", { className: "lv-wh-balance-cost-prefix" }, activeUsage.cost.prefix),
            activeUsage.cost.value ? h("span", { className: "lv-wh-balance-cost-value" }, activeUsage.cost.value) : null,
            activeUsage.cost.suffix ? h("span", { className: "lv-wh-balance-cost-suffix" }, activeUsage.cost.suffix) : null),
          completionBalance ? h("div", { key: "global-balance", className: "lv-wh-completion-balance" + (completionBalance.status === "stale" ? " is-stale" : completionBalance.status === "unavailable" || completionBalance.status === "disabled" ? " is-unavailable" : ""), "data-lv-wh-global-balance": completionBalance.status, "aria-hidden": "true" }, completionBalance.text) : null
        ] : h("strong", { className: "lv-wh-balance-value", style: { fontSize: omniWhaleBalanceAmountFont(activeBalance.value, layout.balanceWidth) + "px" } }, activeBalance.value)) : null;
      let menuSide = "default";
      try { const mw=232,mh=210,mg=10,pad=2; const hr=[obstacles.composer,...(Array.isArray(obstacles.controls)?obstacles.controls:[]),obstacles.suggestion].map(omniWhaleRect).filter(Boolean); const clear=r=>r.left>=0&&r.top>=0&&r.right<=vp.w&&r.bottom<=vp.h&&!hr.some(o=>omniWhaleRectsOverlap(r,o,2)); const topR=anchorX==="l"?{left:layout.x-4,right:layout.x-4+mw,top:layout.top-mg-mh,bottom:layout.top-mg}:{left:layout.right+4-mw,right:layout.right+4,top:layout.top-mg-mh,bottom:layout.top-mg}; if(!clear(topR)){ const leftR={left:layout.x-mg-mw,right:layout.x-mg,top:layout.bottom-mh,bottom:layout.bottom}; const rightR={left:layout.right+mg,right:layout.right+mg+mw,top:layout.bottom-mh,bottom:layout.bottom}; if(clear(leftR))menuSide="left"; else if(clear(rightR))menuSide="right"; } } catch (_) {}
      const pet = h("div", {
        "data-wh-menu-side": menuSide, ref: petRef, className: "lv-wh-pet", style: { ...anchorStyle, "--wh-size": size + "px", "--wh-width": size + "px", "--wh-height": petHeight + "px", "--wh-balance-reserve": layout.balanceReserve + "px", "--wh-balance-width": layout.balanceWidth + "px", "--wh-balance-height": layout.balanceHeight + "px", "--wh-balance-bottom": layout.balanceBottom + "px", "--wh-balance-gap": layout.balanceGap + "px" }, "data-lv-wh-pet": "true", "data-anchor": anchor, "data-anchor-x": anchorX, "data-anchor-y": anchorY, "data-anchor-mode": draggingNow ? "drag" : layout.mode,  "data-requested-width": layout.requestedWidth, "data-fit-reason": layout.fitReason, "data-pet-state": effectiveState, "data-art-source": artSource, "data-rig-status": rigStatus, "data-rig-kind": rigKindRef.current, "data-wh-reduced": reduced ? "true" : "false", "data-dragging": dragging ? "true" : "false", "data-paused": prefSnapshot.paused ? "true" : "false", "data-open": open ? "true" : "false", "data-facing": facing, "data-balance-state": balanceEnabled ? balanceView.status : "disabled", "data-balance-reserve": layout.balanceReserve, "data-balance-width": layout.balanceWidth,
      }, reportPanelView, character, prefSnapshot.paused ? h("span", { className: "lv-wh-state-chip", "aria-hidden": true }, text.pauseBadge) : null, menu);
      content = pet;
    }
    const root = h("div", {
      ref: rootRef, className: "lv-wh-root", "data-lv-wh-root": "true", "data-wh-pane-anchored": "true", "data-wh-pane-left": pane.left, "data-wh-pane-top": pane.top, "data-wh-pane-width": pane.w, "data-wh-pane-height": pane.h, "data-wh-pane-found": pane.found ? "true" : "false", "data-wh-layout-mode": layout.mode, style: { "--wh-pane-left": pane.left + "px", "--wh-pane-top": pane.top + "px", "--wh-pane-w": pane.w + "px", "--wh-pane-h": pane.h + "px", "--wh-pane-width": vp.w + "px" }, "data-wh-theme": theme, "data-wh-paused": prefSnapshot.paused ? "true" : "false", "data-wh-resident": "true", "data-wh-balance-enabled": balanceEnabled ? "true" : "false", "data-wh-balance-state": balanceEnabled ? balanceView.status : "disabled", "data-wh-reduced": reduced ? "true" : "false", "data-wh-open": activePanel ? "true" : "false", "data-wh-report-open": activePanel ? "true" : "false", "data-wh-panel-topic": panelTopic, "data-wh-usage-font": tokenLayout ? tokenLayout.numberFont : undefined, "data-wh-hover": hover ? "true" : "false", "data-wh-focus": focusWithin ? "true" : "false", "data-wh-menu": menuOpen ? "true" : "false", "data-wh-dragging": dragging ? "true" : "false", "data-wh-lang": zh ? "zh" : "en", "data-wh-version": "1.1.3", "data-wh-rig": rigStatus, "data-wh-rig-kind": rigKindRef.current, "data-wh-viewport": viewport.w + "x" + viewport.h, "data-wh-pane": pane.w + "x" + pane.h,
      onPointerEnter: event => { if (!event.pointerType || event.pointerType === "mouse" || event.pointerType === "pen") setHover(true); },
      onPointerLeave: () => setHover(false),
      onFocusCapture: () => setFocusWithin(true),
      onBlurCapture: event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocusWithin(false); },
    }, content);
    return ReactDOM && typeof ReactDOM.createPortal === "function" ? ReactDOM.createPortal(root, document.body) : root;
  }
  function WhaleOverlay(props) {
    let current = "zh";
    try { current = props.lang || (ctxLocaleCurrent()) || "zh"; } catch (_) {}
    return h(OmniWhaleWidget, { ctx: mountContext, hostLang: current });
  }
  let mountContext = null;
  function ctxLocaleCurrent() { try { return mountContext?.locale?.current || null; } catch (_) { return null; } }
  function mount(ctx) {
    mountContext = ctx;
    if (diagnostics.status === "active") return () => {};
    const setup = () => {
      const style = document.createElement("style");
      style.textContent = OMNI_WHALE_CSS + OMNI_WHALE_PANE_CSS;
      if (style.dataset) style.dataset.lvWhaleStyle = "omni-whale";
      try { style.setAttribute?.("data-lv-whale-style", "true"); } catch (_) {}
      try { document.head.append(style); } catch (_) {}
      let localeDisposer = null;
      try { if (ctx.locale && typeof ctx.locale.register === "function") localeDisposer = ctx.locale.register("lanverse-omni-whale", OMNI_WHALE_LOCALE); } catch (_) {}
      let slotDisposer = null;
      try {
        slotDisposer = ctx.slots.inject(SLOT, () => ctx.slots.register({ name: SLOT, id: ID, order: ORDER, locale: "lanverse-omni-whale", registrant: "@lanverse/dsh-omni" }, WhaleOverlay));
        setDiag({ status: "active", code: "REGISTERED", message: "Omni 小鲸鱼已通过官方 shell.overlay 插槽注册；用户委托 Codex 原创 Lanlan v2 实时 rig，只读 Omni 已有状态。", registeredSlot: true });
      } catch (error) {
        setDiag({ status: "disabled", code: "SLOT_REGISTRATION_FAILED", message: "shell.overlay 注册失败；其他 Omni 功能不受影响。", registeredSlot: false, detail: String(error && error.name || "Error") });
      }
      let disposed = false;
      return () => {
        if (disposed) return; disposed = true;
        try { if (typeof slotDisposer === "function") slotDisposer(); } catch (_) {}
        try { if (typeof localeDisposer === "function") localeDisposer(); } catch (_) {}
        try { style.remove(); } catch (_) {}
        if (diagnostics.status === "active") setDiag({ status: "disposed", code: "DISPOSED", registeredSlot: false });
      };
    };
    if (typeof ctx.effect === "function") return ctx.effect(setup, "lanverse-omni: whale");
    return setup();
  }
  return {
    mount, bridge, preferences: prefStore, getDiagnostics: () => ({ ...diagnostics, art: diagnostics.art || (omniWhaleRigBase() ? "lanlan-rig" : "placeholder"), states: ["lanlan-v2"], rig: diagnostics.rig || "not-mounted", version: "1.1.3" }),
    id: ID, slot: SLOT, order: ORDER, originalCss: OMNI_WHALE_CSS, deriveQueue: buildOmniWhaleQueue, describeUsage: omniWhaleDescribeUsage,
    settlements: { key: OMNI_USAGE_SETTLEMENT_KEY, schema: OMNI_USAGE_SETTLEMENT_SCHEMA, read: omniUsageSettlementsRead, save: omniUsageSettlementSave, clear: omniUsageSettlementClear, replayEvent: omniUsageSettlementEvent, describe: (record, lang) => { const event = omniUsageSettlementEvent(record); return event ? omniWhaleUsageBadge(event, lang || "zh") : null; } },
  };
}