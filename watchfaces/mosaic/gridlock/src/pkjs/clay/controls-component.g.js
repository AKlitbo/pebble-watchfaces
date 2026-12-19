// generated from core/pkjs/clay/builder/controls.manifest.ts by the Clay generator
// do not edit by hand: run `paf gen <face> clay` after changing the sources
/**
 * Clay custom component that carries the look every mosaic settings page
 * control shares: the colour tokens and one rule per role, from controls.css.
 *
 * A face registers it beside its builders and never places it on the page.
 * Clay adds a registered component's style to the page whether or not the
 * page uses it, so the layout builder and the appearance editor both pick it
 * up, and it appears once however many builders the page holds.
 */
module.exports = {
  name: "mosaicControls",

  template: "<div class=\"component\"></div>",

  style: ":root{--mo-page:#0c0e11;--mo-card:#15181d;--mo-panel:#1b1f26;--mo-inset:#0f1115;--mo-raise:#262b34;--mo-raise-press:#303743;--mo-line:#343a45;--mo-line-control:#757e8c;--mo-ink:#f4f6f9;--mo-ink-2:#c9cfd9;--mo-ink-muted:#b4bbc7;--mo-accent:#ff6a1f;--mo-accent-press:#e85e15;--mo-accent-tint:rgba(255,106,31,0.2);--mo-on-accent:#140903;--mo-picked:#ffb98f;--mo-danger-line:#c25a4c;--mo-danger-ink:#ff9a8e;--mo-grid:linear-gradient(rgba(255,255,255,0.05) 1px,transparent 1px) 0 0 / 22px 22px,linear-gradient(90deg,rgba(255,255,255,0.05) 1px,transparent 1px) 0 0 / 22px 22px;--mo-font:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;--mo-mono:ui-monospace,'Cascadia Mono',Menlo,Consolas,monospace;--pf-accent:var(--mo-accent);--pf-on-accent:var(--mo-on-accent);--pf-palette-panel:var(--mo-panel);--pf-palette-line:var(--mo-line)}:root .lb-btn,:root .lb-io-btn,:root .tb-io-btn,:root .tb-bar-btn,:root .pf-palette-all,:root .pf-palette-group,:root .lb-row-main,:root .lb-row-more,:root .lb-row-add,:root .component-button button{font-weight:600;letter-spacing:0;text-transform:none}:root .pf-palette-size,:root .tb-edit-btn,:root .lb-io-btn.primary,:root .tb-io-btn.primary,:root .component-submit button{font-weight:700;letter-spacing:0;text-transform:none}:root .lb-btn,:root .lb-io-btn,:root .tb-io-btn,:root .tb-bar-btn,:root .tb-nav-btn,:root .tb-edit-btn,:root .pf-palette-all,:root .component-button button,:root .component-submit button{cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background-color 0.12s,border-color 0.12s}:root .lb-btn,:root .lb-io-btn,:root .tb-io-btn,:root .tb-bar-btn.ghost,:root .tb-bar-btn.io,:root .tb-nav-btn,:root .pf-palette-all,:root .component-button button{background:var(--mo-raise);border-color:var(--mo-line-control);color:var(--mo-ink)}:root .lb-btn:active,:root .lb-io-btn:active,:root .tb-io-btn:active,:root .tb-bar-btn.ghost:active,:root .tb-bar-btn.io:active,:root .tb-nav-btn:active,:root .pf-palette-all:active,:root .component-button button:active{background:var(--mo-raise-press);border-color:var(--mo-ink-2)}:root .tb-edit-btn,:root .tb-bar-btn,:root .lb-io-btn.primary,:root .tb-io-btn.primary,:root .component-submit button{background:var(--mo-accent);border-color:var(--mo-accent);color:var(--mo-on-accent)}:root .tb-edit-btn:active,:root .tb-bar-btn:active,:root .lb-io-btn.primary:active,:root .tb-io-btn.primary:active,:root .component-submit button:active{background:var(--mo-accent-press);border-color:var(--mo-accent-press)}:root .lb-tools .lb-btn{background:none}:root .lb-tools .lb-btn:active{background:var(--mo-raise)}:root .lb-tools .lb-btn-clear{border-color:var(--mo-danger-line);color:var(--mo-danger-ink)}:root .lb-row-main,:root .lb-row-more,:root .lb-row-add{background:none;color:var(--mo-ink);cursor:pointer;-webkit-tap-highlight-color:transparent}:root .lb-row-main:active,:root .lb-row-more:active,:root .lb-row-add:active{background:var(--mo-raise)}:root .lb-row-add{border-color:var(--mo-line-control)}:root .lb-row-about{color:var(--mo-ink-muted)}:root .lb-row-jobs{color:var(--mo-picked)}:root .lb-btn-remove:not(:disabled){border-color:var(--mo-danger-line);color:var(--mo-danger-ink)}:root .lb-btn:disabled,:root .lb-btn:disabled:active{background:none;border-color:var(--mo-line);color:var(--mo-ink-muted);opacity:0.6;cursor:default}:root .pf-palette-size,:root .tb-mv-opt{background:none;color:var(--mo-ink-2);cursor:pointer;-webkit-tap-highlight-color:transparent}:root .pf-palette-size:active,:root .tb-mv-opt:active{background:var(--mo-raise)}:root .tb-mv-opt.sel{background:var(--mo-accent);color:var(--mo-on-accent)}:root .pf-palette-size.active{background:var(--mo-panel);box-shadow:inset 0 3px 0 var(--mo-accent);color:var(--mo-ink)}:root .pf-palette-group{background:var(--mo-inset);color:var(--mo-ink);cursor:pointer;-webkit-tap-highlight-color:transparent}:root .pf-palette-group:active{background:var(--mo-raise-press)}:root .pf-palette-group[aria-pressed='true']{background:var(--mo-accent);color:var(--mo-on-accent)}:root .pf-palette-status{color:var(--mo-ink-muted)}:root .pf-palette-tile-name{color:var(--mo-ink-2)}:root .tb-swatch,:root .tb-toggle{border-color:var(--mo-line-control)}:root .lb-desc,:root .tb-hint,:root .tb-chip-lbl,:root .sz-noshot{color:var(--mo-ink-muted)}:root .lb-lbl{color:var(--mo-ink-muted);font-size:13px;font-weight:600;line-height:1.4}:root .mo-io-note{color:var(--mo-danger-ink)}@media (hover:hover) and (pointer:fine){:root .lb-btn:not(.lb-btn-clear):not(:disabled):hover,:root .lb-io-btn:not(.primary):hover,:root .tb-io-btn:not(.primary):hover,:root .tb-bar-btn.ghost:hover,:root .tb-bar-btn.io:hover,:root .tb-nav-btn:hover,:root .pf-palette-all:hover,:root .component-button button:hover{border-color:var(--mo-accent)}:root .pf-palette-size:not(.active):hover,:root .pf-palette-group:not([aria-pressed='true']):hover{background:var(--mo-raise)}}:root button:focus-visible,:root summary:focus-visible,:root select:focus-visible,:root input:focus-visible,:root textarea:focus-visible,:root a:focus-visible{outline:2px solid var(--mo-accent);outline-offset:2px}:root .component-input input:not([type]){background:var(--mo-inset);border:1px solid var(--mo-line-control);border-radius:0;padding:10px;color:var(--mo-ink);font-size:16px}",

  manipulator: {
    set: function (value) {
      this.$element[0]._mcSet(value || '');
    },
    get: function () {
      return this.$element[0]._mcGet();
    }
  },

  initialize: function () {
    var __clayComponent = (() => {
      var __defProp = Object.defineProperty;
      var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
      var __getOwnPropNames = Object.getOwnPropertyNames;
      var __hasOwnProp = Object.prototype.hasOwnProperty;
      var __esm = (fn, res, err) => function __init() {
        if (err) throw err[0];
        try {
          return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
        } catch (e) {
          throw err = [e], e;
        }
      };
      var __commonJS = (cb, mod) => function __require() {
        try {
          return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
        } catch (e) {
          throw mod = 0, e;
        }
      };
      var __export = (target, all) => {
        for (var name in all)
          __defProp(target, name, { get: all[name], enumerable: true });
      };
      var __copyProps = (to, from, except, desc) => {
        if (from && typeof from === "object" || typeof from === "function") {
          for (let key of __getOwnPropNames(from))
            if (!__hasOwnProp.call(to, key) && key !== except)
              __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
        }
        return to;
      };
      var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

      // core/pkjs/clay/builder/ts/controls/init.ts
      var init_exports = {};
      __export(init_exports, {
        init: () => init
      });
      function init() {
        const root = this.$element[0];
        root._mcSet = function() {
        };
        root._mcGet = function() {
          return "";
        };
      }
      var init_init = __esm({
        "core/pkjs/clay/builder/ts/controls/init.ts"() {
        }
      });

      // core/pkjs/clay/builder/component-entry.js
      var require_component_entry = __commonJS({
        "core/pkjs/clay/builder/component-entry.js"(exports, module) {
          init_init();
          module.exports = (init_init(), __toCommonJS(init_exports));
        }
      });
      return require_component_entry();
    })();

    __clayComponent.init.call(this);
  }
};
