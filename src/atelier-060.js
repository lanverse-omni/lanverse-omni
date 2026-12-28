const omniAtelier060Style = `/* Lanverse Omni · DEV-051 Atelier 长期记忆 v1 (0.16.0)
 * One restrained, collapsible smoke-glass card below the display glass. Compact by default; expands to show what
 * was remembered, source summary, correction/delete/clear, manual add and the default-on pause control.
 */
.lanverse-omni-dash .omni-memory-glass{grid-column:1/-1!important;grid-row:4!important;display:flex!important;flex-direction:column!important;min-width:0!important;width:100%!important;margin:18px 0 0!important;padding:20px 24px!important;border-radius:22px!important;box-sizing:border-box!important;font-family:var(--dsw-font-family,-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",sans-serif)!important;text-align:left!important;overflow-wrap:anywhere!important;transition:background .2s ease,border-color .2s ease!important}
.lanverse-omni-dash .omni-memory-glass *{box-sizing:border-box!important}
body[data-ds-dark-theme] .lanverse-omni-dash .omni-memory-glass{--m-text:#f4f4f5;--m-muted:#e8e8e9;--m-faint:#78a8f0;--m-border:rgb(232,232,233,.2);--m-border-strong:rgb(232,232,233,.36);--m-soft:rgb(232,232,233,.08);--m-soft-2:rgb(232,232,233,.14);--m-field:rgb(36,84,168,.5);--m-field-text:#ffffff;--m-button:rgb(232,232,233,.1);--m-button-hover:rgb(232,232,233,.18);--m-accent:#f1f1f2;--m-accent-text:#2454a8;--m-danger:#ffb9ad;--m-danger-bg:rgba(255,120,102,.14);--m-ok:#e8e8e9;background:radial-gradient(90% 120% at 8% 0%,rgb(120,168,240,.12),transparent 55%),linear-gradient(140deg,rgb(28,28,30,.84),rgb(36,84,168,.9))!important;border:1px solid var(--m-border)!important;box-shadow:inset 0 1px 0 rgb(238,238,239,.12),0 18px 30px -24px rgba(0,0,0,.7)!important;color:var(--m-text)!important}
body:not([data-ds-dark-theme]) .lanverse-omni-dash .omni-memory-glass{--m-text:#2454a8;--m-muted:#3a3a3c;--m-faint:#4878cc;--m-border:rgb(48,96,180,.2);--m-border-strong:rgb(48,96,180,.34);--m-soft:rgb(48,96,180,.06);--m-soft-2:rgb(48,96,180,.1);--m-field:#ffffff;--m-field-text:#2454a8;--m-button:rgb(48,96,180,.07);--m-button-hover:rgb(48,96,180,.14);--m-accent:#3060b4;--m-accent-text:#ffffff;--m-danger:#9c2b1b;--m-danger-bg:rgba(156,43,27,.08);--m-ok:#3060b4;background:linear-gradient(140deg,rgba(255,255,255,.9),rgb(238,238,239,.92))!important;border:1px solid var(--m-border)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.75),0 18px 30px -26px rgb(36,84,168,.35)!important;color:var(--m-text)!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-head{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:16px 22px!important;flex-wrap:wrap!important;min-width:0!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-heading{flex:1 1 300px!important;min-width:0!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-kicker{display:block!important;margin:0 0 5px!important;font-size:9.5px!important;line-height:1.4!important;font-weight:700!important;letter-spacing:.16em!important;color:var(--m-muted)!important}
.lanverse-omni-dash .omni-memory-glass h3{margin:0 0 4px!important;font-size:18px!important;line-height:1.3!important;font-weight:700!important;letter-spacing:0!important;color:var(--m-text)!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-summary{margin:0!important;font-size:12px!important;line-height:1.55!important;color:var(--m-muted)!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-head-actions{display:flex!important;align-items:center!important;gap:14px!important;flex-wrap:wrap!important;flex:0 1 auto!important;min-width:0!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-toggle{position:relative!important;display:flex!important;align-items:center!important;gap:12px!important;cursor:pointer!important;min-height:44px!important;padding:5px 8px 5px 4px!important;border-radius:12px!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-toggle.is-disabled{cursor:default!important;opacity:.66!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-toggle-copy{display:flex!important;flex-direction:column!important;gap:1px!important;min-width:0!important;max-width:260px!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-toggle-copy strong{font-size:12.5px!important;line-height:1.35!important;font-weight:650!important;color:var(--m-text)!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-toggle-copy small{font-size:10.5px!important;line-height:1.4!important;color:var(--m-faint)!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-toggle input[type=checkbox]{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;margin:0!important;padding:0!important;opacity:0!important;cursor:pointer!important;z-index:2!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-toggle.is-disabled input[type=checkbox]{cursor:default!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-switch{position:relative!important;display:block!important;flex:0 0 auto!important;width:40px!important;height:23px!important;border-radius:999px!important;border:1px solid var(--m-border-strong)!important;background:var(--m-field)!important;transition:background .2s ease!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-switch i{position:absolute!important;left:3px!important;top:3px!important;display:block!important;width:15px!important;height:15px!important;border-radius:50%!important;background:var(--m-muted)!important;transition:transform .22s cubic-bezier(.3,1.3,.5,1),background .2s!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-toggle.is-on .lv-mem2-switch{background:#3060b4!important;border-color:rgb(232,232,233,.72)!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-toggle.is-on .lv-mem2-switch i{transform:translateX(17px)!important;background:#ffffff!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-toggle input:focus-visible+.lv-mem2-switch{outline:2px solid var(--m-accent)!important;outline-offset:3px!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-btn{appearance:none!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;min-height:34px!important;padding:6px 13px!important;border-radius:10px!important;border:1px solid var(--m-border-strong)!important;background:var(--m-button)!important;color:var(--m-text)!important;font:inherit!important;font-size:12px!important;line-height:1.3!important;font-weight:650!important;cursor:pointer!important;white-space:nowrap!important;box-shadow:none!important;transition:background .16s ease,border-color .16s ease!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-btn:hover:not(:disabled){background:var(--m-button-hover)!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-btn:focus-visible{outline:2px solid var(--m-accent)!important;outline-offset:2px!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-btn:disabled{opacity:.52!important;cursor:default!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-btn.is-primary{background:var(--m-accent)!important;color:var(--m-accent-text)!important;border-color:transparent!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-btn.is-danger{color:var(--m-danger)!important;border-color:var(--m-border-strong)!important;background:var(--m-danger-bg)!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-btn.is-danger-solid{background:#a13220!important;color:#ffffff!important;border-color:transparent!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-expand{min-width:104px!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-body{display:flex!important;flex-direction:column!important;gap:10px!important;margin-top:12px!important;padding-top:14px!important;border-top:1px solid var(--m-border)!important;min-width:0!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-transparency{margin:0!important;padding:10px 12px!important;border-radius:12px!important;background:var(--m-soft)!important;font-size:11px!important;line-height:1.6!important;color:var(--m-muted)!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-alert{margin:0!important;padding:9px 12px!important;border-radius:10px!important;border:1px solid rgba(255,150,130,.36)!important;background:var(--m-danger-bg)!important;color:var(--m-danger)!important;font-size:11.5px!important;line-height:1.55!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-ok{margin:0!important;padding:8px 12px!important;border-radius:10px!important;border:1px solid var(--m-border)!important;background:var(--m-soft)!important;color:var(--m-ok)!important;font-size:11.5px!important;line-height:1.5!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-toolbar{display:flex!important;align-items:flex-end!important;gap:10px!important;flex-wrap:wrap!important;min-width:0!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-field{display:flex!important;flex-direction:column!important;gap:4px!important;min-width:0!important;font-size:11px!important;line-height:1.4!important;color:var(--m-muted)!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-field>span{font-weight:650!important;letter-spacing:.01em!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-field input,.lanverse-omni-dash .omni-memory-glass .lv-mem2-field select,.lanverse-omni-dash .omni-memory-glass .lv-mem2-field textarea{width:100%!important;min-width:0!important;margin:0!important;padding:8px 10px!important;border-radius:9px!important;border:1px solid var(--m-border-strong)!important;background:var(--m-field)!important;color:var(--m-field-text)!important;font:inherit!important;font-size:12.5px!important;line-height:1.5!important;box-shadow:none!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-field textarea{resize:vertical!important;min-height:58px!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-field input:focus-visible,.lanverse-omni-dash .omni-memory-glass .lv-mem2-field select:focus-visible,.lanverse-omni-dash .omni-memory-glass .lv-mem2-field textarea:focus-visible{outline:2px solid var(--m-accent)!important;outline-offset:1px!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-field select{max-width:100%!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-toolbar>.lv-mem2-field{flex:0 1 300px!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-grow{flex:1 1 180px!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-row{display:flex!important;gap:10px!important;align-items:flex-end!important;flex-wrap:wrap!important;min-width:0!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-check{display:flex!important;align-items:center!important;gap:7px!important;min-height:34px!important;font-size:11.5px!important;color:var(--m-muted)!important;cursor:pointer!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-check input{accent-color:#3060b4!important;width:15px!important;height:15px!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-add{display:flex!important;flex-direction:column!important;gap:10px!important;padding:14px!important;border-radius:14px!important;border:1px solid var(--m-border)!important;background:var(--m-soft)!important;min-width:0!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-add>strong{font-size:12.5px!important;color:var(--m-text)!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-actions{display:flex!important;gap:8px!important;flex-wrap:wrap!important;align-items:center!important;min-width:0!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-status,.lanverse-omni-dash .omni-memory-glass .lv-mem2-count,.lanverse-omni-dash .omni-memory-glass .lv-mem2-empty,.lanverse-omni-dash .omni-memory-glass .lv-mem2-foot,.lanverse-omni-dash .omni-memory-glass .lv-mem2-hint{margin:0!important;font-size:11px!important;line-height:1.55!important;color:var(--m-faint)!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-empty{padding:14px!important;border-radius:12px!important;border:1px dashed var(--m-border-strong)!important;color:var(--m-muted)!important;font-size:12px!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-list{list-style:none!important;display:flex!important;flex-direction:column!important;gap:8px!important;margin:0!important;padding:0 4px 0 0!important;max-height:360px!important;overflow-y:auto!important;overscroll-behavior:contain!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-item{display:flex!important;flex-direction:column!important;gap:7px!important;margin:0!important;padding:12px 14px!important;border-radius:13px!important;border:1px solid var(--m-border)!important;background:var(--m-soft)!important;min-width:0!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-item-head{display:flex!important;align-items:center!important;gap:6px!important;flex-wrap:wrap!important;min-width:0!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-tag{display:inline-block!important;padding:2px 8px!important;border-radius:999px!important;border:1px solid var(--m-border-strong)!important;font-size:10px!important;line-height:1.5!important;font-weight:650!important;color:var(--m-muted)!important;background:var(--m-soft)!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-tag.is-kind{background:var(--m-accent)!important;color:var(--m-accent-text)!important;border-color:transparent!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-rev{margin-left:auto!important;font-size:10px!important;color:var(--m-faint)!important;white-space:nowrap!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-item-title{display:block!important;margin:0 0 2px!important;font-size:12.5px!important;line-height:1.45!important;font-weight:700!important;color:var(--m-text)!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-item-body p{margin:0!important;font-size:13px!important;line-height:1.6!important;color:var(--m-text)!important;white-space:pre-wrap!important;word-break:break-word!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-source{font-size:10.5px!important;line-height:1.45!important;color:var(--m-faint)!important;word-break:break-word!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-correct,.lanverse-omni-dash .omni-memory-glass .lv-mem2-confirm{display:flex!important;flex-direction:column!important;gap:8px!important;padding:10px!important;border-radius:11px!important;border:1px solid var(--m-border-strong)!important;background:var(--m-soft-2)!important;min-width:0!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-confirm p{margin:0!important;font-size:12px!important;line-height:1.55!important;color:var(--m-text)!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-clear{display:flex!important;flex-direction:column!important;align-items:flex-start!important;gap:8px!important;margin-top:2px!important;min-width:0!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-clear .lv-mem2-confirm{width:100%!important}
.lanverse-omni-dash .omni-memory-glass .lv-mem2-foot{margin-top:2px!important;padding-top:8px!important;border-top:1px solid var(--m-border)!important}
@media(max-width:640px){.lanverse-omni-dash .omni-memory-glass{padding:17px 14px!important;border-radius:18px!important}.lanverse-omni-dash .omni-memory-glass .lv-mem2-head{flex-direction:column!important;align-items:stretch!important;gap:10px!important}.lanverse-omni-dash .omni-memory-glass .lv-mem2-heading{flex:0 0 auto!important;padding-right:60px!important}.lanverse-omni-dash .omni-memory-glass .lv-mem2-head-actions{justify-content:space-between!important}.lanverse-omni-dash .omni-memory-glass .lv-mem2-toggle-copy{max-width:180px!important}.lanverse-omni-dash .omni-memory-glass .lv-mem2-list{max-height:50vh!important}.lanverse-omni-dash .omni-memory-glass .lv-mem2-toolbar>.lv-mem2-field{flex:1 1 100%!important}.lanverse-omni-dash .omni-memory-glass .lv-mem2-btn{min-height:38px!important}}
@media(prefers-reduced-motion:reduce){.lanverse-omni-dash .omni-memory-glass,.lanverse-omni-dash .omni-memory-glass *{animation:none!important;transition:none!important;transform:none!important}}

/* DEV-065 unified Lanlan-blue on DSH-neutral surfaces for Omni-owned Atelier/memory/bubbles. Official DSH UI remains untouched. */
body:not([data-ds-dark-theme]) .lanverse-omni-dash{background:#ffffff!important;color:#1d1d1f!important;border-color:rgba(0,0,0,.1)!important;box-shadow:0 1px 3px rgba(0,0,0,.06)!important}
body[data-ds-dark-theme] .lanverse-omni-dash{background:#1c1c1e!important;color:#f5f5f7!important;border-color:rgba(255,255,255,.12)!important;box-shadow:none!important}
.lanverse-omni-dash::before,.lanverse-omni-dash::after{background:none!important;opacity:0!important}
body:not([data-ds-dark-theme]) .lanverse-omni-dash .omni-top{background:#ffffff!important;border-color:rgba(0,0,0,.1)!important;box-shadow:0 1px 3px rgba(0,0,0,.05)!important}
body[data-ds-dark-theme] .lanverse-omni-dash .omni-top{background:#2c2c2e!important;border-color:rgba(255,255,255,.12)!important;box-shadow:none!important}
body:not([data-ds-dark-theme]) .lanverse-omni-dash .omni-tile,body:not([data-ds-dark-theme]) .lanverse-omni-dash .omni-command,body:not([data-ds-dark-theme]) .lanverse-omni-dash .omni-memory-glass{background:#f5f5f7!important;color:#1d1d1f!important;border-color:rgba(0,0,0,.1)!important;box-shadow:none!important;--m-text:#1d1d1f;--m-muted:#6e6e73;--m-faint:#3060b4;--m-border:rgba(0,0,0,.12);--m-border-strong:rgba(0,0,0,.2);--m-soft:rgba(0,0,0,.04);--m-soft-2:rgba(0,0,0,.07);--m-field:#ffffff;--m-accent:#3060b4;--m-accent-ink:#2454a8}
body[data-ds-dark-theme] .lanverse-omni-dash .omni-tile,body[data-ds-dark-theme] .lanverse-omni-dash .omni-command,body[data-ds-dark-theme] .lanverse-omni-dash .omni-memory-glass{background:#2c2c2e!important;color:#f5f5f7!important;border-color:rgba(255,255,255,.12)!important;box-shadow:none!important;--m-text:#f5f5f7;--m-muted:#a1a1a6;--m-faint:#78a8f0;--m-border:rgba(255,255,255,.14);--m-border-strong:rgba(255,255,255,.22);--m-soft:rgba(255,255,255,.06);--m-soft-2:rgba(255,255,255,.1);--m-field:#1c1c1e;--m-accent:#78a8f0;--m-accent-ink:#12233f}
body:not([data-ds-dark-theme]) .lanverse-omni-dash .omni-tile:hover,body:not([data-ds-dark-theme]) .lanverse-omni-dash .omni-tile:hover:after{background:#eef2f9!important;box-shadow:inset 2px 0 0 #5484d8!important}
body[data-ds-dark-theme] .lanverse-omni-dash .omni-tile:hover{background:#3a3a3c!important;box-shadow:inset 2px 0 0 #78a8f0!important}
.lanverse-omni-dash .omni-tile p,.lanverse-omni-dash .omni-brand p,.lanverse-omni-dash .omni-feedback{color:#6e6e73!important}
body[data-ds-dark-theme] .lanverse-omni-dash .omni-tile p,body[data-ds-dark-theme] .lanverse-omni-dash .omni-brand p{color:#a1a1a6!important}
.lanverse-omni-dash .omni-tile h3,.lanverse-omni-dash .omni-brand h2{color:inherit!important;text-shadow:none!important}
.lanverse-omni-dash .omni-mark{background:linear-gradient(145deg,#78a8f0,#5484d8 50%,#3060b4)!important;box-shadow:0 8px 18px -8px rgba(84,132,216,.5)!important}
.lanverse-omni-dash .omni-actions button[data-primary]{background:#3060b4!important;color:#fff!important;border-color:#3060b4!important;box-shadow:0 4px 12px -5px rgba(48,96,180,.5)!important}
body[data-ds-dark-theme] .lanverse-omni-dash .omni-actions button[data-primary]{background:#78a8f0!important;color:#12233f!important;border-color:#78a8f0!important}
.lanverse-omni-dash .omni-actions button[data-secondary],.lanverse-omni-dash .omni-actions button[data-ghost]{background:#f5f5f7!important;color:#1d1d1f!important;border-color:rgba(0,0,0,.12)!important}
body[data-ds-dark-theme] .lanverse-omni-dash .omni-actions button[data-secondary],body[data-ds-dark-theme] .lanverse-omni-dash .omni-actions button[data-ghost]{background:#3a3a3c!important;color:#f5f5f7!important;border-color:rgba(255,255,255,.14)!important}
.lanverse-omni-dash input[type=checkbox],.lanverse-omni-dash button:focus-visible{accent-color:#5484d8}
.lanverse-omni-dash .lv-mem2-switch,.lanverse-omni-dash [role=switch][aria-checked=true]{background:#5484d8!important;border-color:#5484d8!important}
body[data-ds-dark-theme] .lanverse-omni-dash .lv-mem2-switch,body[data-ds-dark-theme] .lanverse-omni-dash [role=switch][aria-checked=true]{background:#78a8f0!important;border-color:#78a8f0!important}
.lv-wh-bubble,.lv-wh-bubble *{--lv-wh-accent:#3060b4}body[data-ds-dark-theme] .lv-wh-bubble{--lv-wh-accent:#78a8f0}

body:not([data-ds-dark-theme]) .lanverse-omni-dash .omni-tools .omni-tile[class],body:not([data-ds-dark-theme]) .lanverse-omni-dash .omni-tools .omni-tile[class]:hover,body:not([data-ds-dark-theme]) .lanverse-omni-dash .omni-tools .omni-tile[class]::before{background:#f5f5f7!important;background-image:none!important;color:#1d1d1f!important;box-shadow:none!important}
body[data-ds-dark-theme] .lanverse-omni-dash .omni-tools .omni-tile[class],body[data-ds-dark-theme] .lanverse-omni-dash .omni-tools .omni-tile[class]:hover,body[data-ds-dark-theme] .lanverse-omni-dash .omni-tools .omni-tile[class]::before{background:#2c2c2e!important;background-image:none!important;color:#f5f5f7!important;box-shadow:none!important}
body:not([data-ds-dark-theme]) .lanverse-omni-dash .omni-tools .omni-tile[class]:hover{box-shadow:inset 2px 0 0 #5484d8!important}
body[data-ds-dark-theme] .lanverse-omni-dash .omni-tools .omni-tile[class]:hover{background:#3a3a3c!important;box-shadow:inset 2px 0 0 #78a8f0!important}
body:not([data-ds-dark-theme]) .lanverse-omni-dash .omni-tools .omni-tile[class] p{color:#6e6e73!important}
body[data-ds-dark-theme] .lanverse-omni-dash .omni-tools .omni-tile[class] p{color:#a1a1a6!important}

body:not([data-ds-dark-theme]) .lanverse-omni-dash .omni-display-glass.lv-settings,body:not([data-ds-dark-theme]) .lanverse-omni-dash .lv-settings-grid{background:#ffffff!important;background-image:none!important;color:#1d1d1f!important;border-color:rgba(0,0,0,.1)!important;box-shadow:none!important}
body[data-ds-dark-theme] .lanverse-omni-dash .omni-display-glass.lv-settings{background:#2c2c2e!important;background-image:none!important;color:#f5f5f7!important;border-color:rgba(255,255,255,.12)!important;box-shadow:none!important}
.lanverse-omni-dash .omni-display-glass.lv-settings h1,.lanverse-omni-dash .omni-display-glass.lv-settings h2,.lanverse-omni-dash .omni-display-glass.lv-settings h3,.lanverse-omni-dash .omni-display-glass.lv-settings strong,.lanverse-omni-dash .omni-display-glass.lv-settings label{color:inherit!important}
.lanverse-omni-dash .omni-display-glass.lv-settings p,.lanverse-omni-dash .omni-display-glass.lv-settings small,.lanverse-omni-dash .omni-display-glass.lv-settings .lv-settings-desc{color:#6e6e73!important}
body[data-ds-dark-theme] .lanverse-omni-dash .omni-display-glass.lv-settings p,body[data-ds-dark-theme] .lanverse-omni-dash .omni-display-glass.lv-settings small,body[data-ds-dark-theme] .lanverse-omni-dash .omni-display-glass.lv-settings .lv-settings-desc{color:#a1a1a6!important}
.lanverse-omni-dash .omni-display-glass.lv-settings .lv-settings-toggle, .lanverse-omni-dash .omni-display-glass.lv-settings .lv-settings-row{border-color:rgba(0,0,0,.1)!important}
body[data-ds-dark-theme] .lanverse-omni-dash .omni-display-glass.lv-settings .lv-settings-toggle, body[data-ds-dark-theme] .lanverse-omni-dash .omni-display-glass.lv-settings .lv-settings-row{border-color:rgba(255,255,255,.12)!important}
.lanverse-omni-dash .omni-display-glass.lv-settings [aria-pressed=true],.lanverse-omni-dash .omni-display-glass.lv-settings [aria-checked=true]{background:#3060b4!important;color:#fff!important}
body[data-ds-dark-theme] .lanverse-omni-dash .omni-display-glass.lv-settings [aria-pressed=true],body[data-ds-dark-theme] .lanverse-omni-dash .omni-display-glass.lv-settings [aria-checked=true]{background:#78a8f0!important;color:#12233f!important}

body:not([data-ds-dark-theme]) .lanverse-omni-dash .omni-display-glass.lv-settings *:not(button):not(svg):not(path){color:#1d1d1f!important}
body[data-ds-dark-theme] .lanverse-omni-dash .omni-display-glass.lv-settings *:not(button):not(svg):not(path){color:#f5f5f7!important}
body:not([data-ds-dark-theme]) .lanverse-omni-dash .omni-display-glass.lv-settings p,body:not([data-ds-dark-theme]) .lanverse-omni-dash .omni-display-glass.lv-settings small{color:#6e6e73!important}
body[data-ds-dark-theme] .lanverse-omni-dash .omni-display-glass.lv-settings p,body[data-ds-dark-theme] .lanverse-omni-dash .omni-display-glass.lv-settings small{color:#a1a1a6!important}

body:not([data-ds-dark-theme]) .lanverse-omni-dash .lv-settings-segment:has(input:checked){background:#3060b4!important;border-color:#3060b4!important}
body:not([data-ds-dark-theme]) .lanverse-omni-dash .lv-settings-segment:has(input:checked) span{color:#ffffff!important}
body[data-ds-dark-theme] .lanverse-omni-dash .lv-settings-segment:has(input:checked){background:#78a8f0!important;border-color:#78a8f0!important}
body[data-ds-dark-theme] .lanverse-omni-dash .lv-settings-segment:has(input:checked) span{color:#12233f!important}

body:not([data-ds-dark-theme]) .lanverse-omni-dash .omni-display-glass.lv-settings .lv-settings-segment:has(input:checked) span{color:#ffffff!important}
body[data-ds-dark-theme] .lanverse-omni-dash .omni-display-glass.lv-settings .lv-settings-segment:has(input:checked) span{color:#12233f!important}
body:not([data-ds-dark-theme]) .lanverse-omni-dash .omni-actions button[data-primary],body:not([data-ds-dark-theme]) .lanverse-omni-dash .omni-actions button[data-primary]:disabled{background:#3060b4!important;color:#ffffff!important;border-color:#3060b4!important}
body:not([data-ds-dark-theme]) .lanverse-omni-dash .omni-actions button[data-primary]:disabled{background:#476a9e!important;border-color:#476a9e!important;color:#ffffff!important}
body[data-ds-dark-theme] .lanverse-omni-dash .omni-actions button[data-primary],body[data-ds-dark-theme] .lanverse-omni-dash .omni-actions button[data-primary]:disabled{background:#78a8f0!important;color:#12233f!important;border-color:#78a8f0!important}

body:not([data-ds-dark-theme]) .lanverse-omni-dash .omni-display-glass.lv-settings .lv-settings-segment:has(input:checked) span{color:#12233f!important}
body:not([data-ds-dark-theme]) .lanverse-omni-dash .omni-top .omni-actions button[data-primary],body:not([data-ds-dark-theme]) .lanverse-omni-dash .omni-top .omni-actions button[data-primary]:disabled{background:#3060b4!important;background-image:none!important;color:#ffffff!important;border-color:#3060b4!important;filter:none!important;opacity:1!important}
body:not([data-ds-dark-theme]) .lanverse-omni-dash .omni-top .omni-actions button[data-primary]:disabled{background:#476a9e!important;color:#ffffff!important;border-color:#476a9e!important}

.lv-wh-gear{background:rgba(0,0,0,.42)!important;color:#f5f5f7!important;border-color:rgba(255,255,255,.18)!important}
body:not([data-ds-dark-theme]) .lv-wh-gear{background:rgba(255,255,255,.78)!important;color:#1d1d1f!important;border-color:rgba(0,0,0,.1)!important}

.lv-wh-bubble{color:#1d1d1f!important}
.lv-wh-bubble-head,.lv-wh-bubble-count{color:#6e6e73!important}
.lv-wh-bubble-tag{color:#3060b4!important}
.lv-wh-bubble-mark{background:radial-gradient(circle at 32% 30%,#b4d8e4,#5484d8 62%,#3060b4)!important;box-shadow:0 0 0 2px rgba(84,132,216,.16)!important}
body[data-ds-dark-theme] .lv-wh-bubble{color:#f5f5f7!important}
body[data-ds-dark-theme] .lv-wh-bubble-head,body[data-ds-dark-theme] .lv-wh-bubble-count{color:#a1a1a6!important}
body[data-ds-dark-theme] .lv-wh-bubble-tag{color:#78a8f0!important}

.lv-wh-bubble{background:linear-gradient(155deg,#f8f8f9 0%,#e9e9ea 100%)!important;border-color:rgba(0,0,0,.1)!important}
body[data-ds-dark-theme] .lv-wh-bubble{background:linear-gradient(155deg,#2c2c2e 0%,#242426 100%)!important;border-color:rgba(255,255,255,.14)!important}
`;