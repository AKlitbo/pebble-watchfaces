// generated from core/pkjs/clay/builder/layout.manifest.ts by the Clay generator
// do not edit by hand: run `paf gen <face> clay` after changing the sources
/**
 * Clay custom component for the drag and drop layout builder.
 *
 * Shows the watch grid, a palette of modules in size and group tabs, preset
 * buttons and an import/export panel. The value it round trips is the LAYOUT
 * wire string the watch reads, one "module,row,col,w,h" entry per placed block.
 *
 * IMPORTANT: initialize and the manipulator run inside the Clay config
 * webview, a separate JS context. They must be self contained, which is why
 * the generator inlines every piece below into one initialize.
 */
module.exports = {
  name: "layoutBuilder",

  template: "<div class=\"component lb\">  <div class=\"lb-header\">    <p class=\"lb-desc\">Pick a layout, then drag panels onto the watch.<br>Drag a placed panel to move it, or drag it off to remove it. Switching layouts keeps your edits.</p>  </div>  <div class=\"lb-modes\"></div>  <div class=\"lb-middle-wrap\">    <div class=\"lb-bezel\">      <div class=\"lb-grid\"></div>      <div class=\"lb-actions-side\">        <button type=\"button\" class=\"lb-btn lb-preset\" data-preset=\"default\">Default</button>        <button type=\"button\" class=\"lb-btn lb-preset\" data-preset=\"1\">Activity</button>        <button type=\"button\" class=\"lb-btn lb-preset\" data-preset=\"2\">Weather</button>        <button type=\"button\" class=\"lb-btn lb-preset\" data-preset=\"3\">Data</button>        <button type=\"button\" class=\"lb-btn lb-preset\" data-preset=\"4\">Sleep</button>        <button type=\"button\" class=\"lb-btn lb-preset\" data-preset=\"5\">Creator</button>        <div class=\"lb-actions-tools\">          <button type=\"button\" class=\"lb-btn lb-btn-undo\" disabled>Undo</button>          <button type=\"button\" class=\"lb-btn lb-btn-io\">Import / Export</button>          <button type=\"button\" class=\"lb-btn lb-btn-clear\">Clear</button>        </div>      </div>    </div>  </div>  <div class=\"lb-palette-container\"></div>  <input type=\"hidden\" class=\"lb-value\"></div>",

  style: ".lb{padding:12px 0;user-select:none;font-family:ui-monospace,'Cascadia Mono',Menlo,Consolas,monospace}.lb-header{text-align:center;margin-bottom:12px}.lb-desc{font-size:11px;line-height:1.4;margin:0}.lb-middle-wrap{display:flex;justify-content:center;margin-bottom:12px;width:100%;box-sizing:border-box;padding:0 8px}.lb-bezel{background:#191c22;border-radius:0;padding:8px;border:2px solid var(--mo-line);box-shadow:0 4px 12px rgba(0,0,0,0.4);display:flex;align-items:stretch;gap:8px}.lb-actions-side{display:flex;flex-direction:column;justify-content:flex-start;gap:2px;width:74px;box-sizing:border-box;border-left:1px solid #2c3038;padding-left:8px}.lb-actions-tools{display:flex;flex-direction:column;gap:2px;margin-top:auto;padding-top:6px;border-top:1px solid #2c3038}.lb-actions-side .lb-btn{line-height:1.3}.lb-actions-tools .lb-btn-io{white-space:normal}.lb-btn{padding:5px !important;margin:0 !important;box-sizing:border-box;min-width:0 !important;width:100%;border-radius:0;font-size:9px;border:1px solid;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lb-grid{position:relative;display:grid;align-self:flex-start;grid-template-columns:repeat(4,52px);grid-template-rows:repeat(5,45px);gap:3px;padding:5px;background:#000;border-radius:0;overflow:hidden}.lb-round .lb-bezel{flex-direction:column;align-items:center}.lb-round .lb-grid{align-self:center;width:260px;height:260px;box-sizing:border-box;grid-template-columns:repeat(4,62px);grid-template-rows:56px 42px 42px 42px 56px;gap:4px;padding:3px 0;border-radius:50%}.lb-round .lb-block{box-shadow:none;padding:0;image-rendering:pixelated}.lb-round .lb-actions-side{order:-1;width:260px;border-left:0;padding-left:0;flex-direction:row;flex-wrap:wrap}.lb-round .lb-actions-side .lb-preset{width:85px}.lb-round .lb-actions-tools{flex-direction:row;width:100%}.lb-cell{background:var(--mo-inset);border:1px dashed var(--mo-line);border-radius:0;transition:background 0.12s;display:flex;align-items:center;justify-content:center;position:relative}.lb-cell.occupied{pointer-events:none;opacity:0}.lb-cell.selecting{background:#ff6a1f30;border:1px solid #ff6a1f}.lb-block-img{width:100%;height:100%;object-fit:contain;display:block}.lb-block{border-radius:0;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:grab;text-align:center;padding:4px;overflow:hidden;position:relative;box-shadow:inset 0 0 0 1px rgba(255,255,255,0.1);touch-action:none}.lb-block:active{transform:scale(0.96)}.lb-icon{font-size:20px;line-height:1}.lb-name{font-size:9px;font-weight:600;text-transform:uppercase;letter-spacing:0.3px;margin-top:2px;line-height:1.2}.lb-block.big .lb-icon{font-size:26px}.lb-block.big .lb-name{font-size:10px}.lb-ghost{position:fixed;pointer-events:none;z-index:99999;opacity:0.9;transform:translate(-50%,-50%);border-radius:0;box-shadow:0 10px 25px rgba(0,0,0,0.6);display:flex;flex-direction:column;align-items:center;justify-content:center}.lb-overlay{position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(8,9,11,0.8);z-index:50000}.lb-panel{position:fixed;z-index:50001;background:var(--mo-card);border:2px solid var(--mo-line);border-radius:0;padding:14px;box-sizing:border-box;box-shadow:0 20px 60px -20px rgba(0,0,0,0.9);min-width:240px;max-width:300px;left:50%;top:50%;transform:translate(-50%,-50%);max-height:80vh;display:flex;flex-direction:column}.lb-title{font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:1px;color:#ff6a1f;font-family:ui-monospace,'Cascadia Mono',Menlo,Consolas,monospace;margin-bottom:10px}.lb-io-textarea{width:100%;height:100px;padding:8px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:11px;border:2px solid var(--mo-line);border-radius:0;margin-bottom:12px;resize:none;box-sizing:border-box;background:var(--mo-inset);color:#eceef2}.lb-io-note{font-size:11px;line-height:1.4;margin:-4px 0 12px}.lb-io-btns{display:flex;gap:8px;justify-content:flex-end}.lb-io-btn{padding:8px 16px !important;margin:0 !important;min-width:0 !important;flex:1;box-sizing:border-box;border-radius:0;font-size:12px;text-transform:uppercase;border:2px solid}.platform-ios .button,.platform-ios button{padding:0px}.lb-ltabs{display:flex;gap:4px;padding:0 12px;margin-bottom:8px}.lb-ltab{flex:1;min-width:0;padding:8px 4px;border:2px solid;border-radius:0;font-size:11px}.lb-assign{display:flex;gap:8px;padding:0 12px;margin-bottom:10px}.lb-assign-row{flex:1;display:flex;flex-direction:column;align-items:stretch;gap:4px;min-width:0}.lb-assign-lbl{flex-shrink:0;font-family:ui-monospace,'Cascadia Mono',Menlo,Consolas,monospace;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px}.lb-assign-sel{width:100%;box-sizing:border-box;min-width:0;padding:6px 4px;border:2px solid var(--mo-line-control);border-radius:0;background:var(--mo-inset);color:var(--mo-ink);font-family:var(--mo-mono);font-size:11px}.pf-palette{padding:0 var(--pf-palette-gutter,12px);margin-top:8px;width:100%;box-sizing:border-box}.pf-palette-sizes{display:flex;gap:4px;position:relative;z-index:1}.pf-palette-size{flex:1;min-width:0;padding:9px 4px;border:none;border-radius:0;font-size:10px;text-transform:uppercase;margin-bottom:-1px}.pf-palette-groups{display:flex;flex-wrap:wrap;gap:3px;margin-bottom:10px}.pf-palette-groups[hidden]{display:none}.pf-palette-group{flex:1 1 auto;display:flex;align-items:center;justify-content:center;gap:4px;min-width:0 !important;margin:0 !important;padding:5px 6px 3px !important;border:none;border-bottom:2px solid;border-radius:0;font-size:9px;text-transform:uppercase}.pf-palette-group-icon{font-size:12px;line-height:1}.pf-palette-group-svg{display:block;width:1.2em;height:1.2em}.pf-palette-group-name{white-space:nowrap}.pf-palette-box{background:var(--pf-palette-panel,transparent);border-radius:0;padding:10px 8px;border:1px solid var(--pf-palette-line,rgba(128,128,128,0.4))}.pf-palette-status{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;padding-top:8px;border-top:1px solid var(--pf-palette-line,rgba(128,128,128,0.4));font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;font-family:ui-monospace,'Cascadia Mono',Menlo,Consolas,monospace}.pf-palette-all{flex-shrink:0;min-width:0 !important;margin:0 !important;padding:4px 8px !important;border:1px solid;border-radius:0;font:inherit}.pf-palette-tiles{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}.pf-palette-tile{min-height:42px;flex-shrink:0;box-sizing:border-box;padding:2px;border-radius:0;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:grab;touch-action:none;position:relative;box-shadow:inset 0 0 0 1px rgba(255,255,255,0.1);transition:opacity 0.2s}.pf-palette-tile.narrow{width:calc((100% - 24px) / 4);max-width:94px}.pf-palette-tile.wide{width:calc((100% - 8px) / 2);max-width:192px}.pf-palette-tile:active{opacity:0.7}.pf-palette-tile.placed{opacity:0.3;pointer-events:none}.pf-palette-icon{font-size:20px;line-height:1;color:#fff}.pf-palette-shot{width:100%;height:auto;display:block}",

  manipulator: {
    set: function (value) {
      this.$element[0]._lbSet(value || '');
    },
    get: function () {
      return this.$element[0]._lbGet();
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

      // paf/ts/clay/builder/ts/shared/thumbs.ts
      var thumbs_exports = {};
      __export(thumbs_exports, {
        thumbByLabel: () => thumbByLabel,
        withSet: () => withSet
      });
      function thumbByLabel(thumbs, label, size) {
        const byModule = thumbs[label];
        return byModule && byModule[size] || null;
      }
      function withSet(thumbs, sets, name) {
        const set = name !== null && sets && Object.prototype.hasOwnProperty.call(sets, name) ? sets[name] : null;
        if (!set) {
          return thumbs;
        }
        const merged = {};
        Object.keys(thumbs).forEach(function(label) {
          merged[label] = Object.assign({}, thumbs[label]);
        });
        Object.keys(set).forEach(function(label) {
          merged[label] = Object.assign(merged[label] || {}, set[label]);
        });
        return merged;
      }
      var init_thumbs = __esm({
        "paf/ts/clay/builder/ts/shared/thumbs.ts"() {
        }
      });

      // paf/ts/clay/builder/ts/shared/overlay.ts
      var overlay_exports = {};
      __export(overlay_exports, {
        createOverlayHost: () => createOverlayHost
      });
      function createOverlayHost(overlayClass, panelClass, dismissOnTap) {
        let backdrop = null;
        let panel = null;
        function close() {
          if (backdrop && backdrop.parentNode) {
            backdrop.parentNode.removeChild(backdrop);
          }
          if (panel && panel.parentNode) {
            panel.parentNode.removeChild(panel);
          }
          backdrop = null;
          panel = null;
        }
        function open() {
          close();
          backdrop = document.createElement("div");
          backdrop.className = overlayClass;
          if (dismissOnTap) {
            backdrop.addEventListener("click", close);
          }
          panel = document.createElement("div");
          panel.className = panelClass;
          document.body.appendChild(backdrop);
          document.body.appendChild(panel);
          return panel;
        }
        return { open, close };
      }
      var init_overlay = __esm({
        "paf/ts/clay/builder/ts/shared/overlay.ts"() {
        }
      });

      // paf/ts/clay/builder/ts/shared/io-panel.ts
      var io_panel_exports = {};
      __export(io_panel_exports, {
        buildIoPanel: () => buildIoPanel
      });
      function buildIoPanel(panel, opts) {
        const title = document.createElement("div");
        title.className = opts.css.title;
        title.textContent = opts.title;
        panel.appendChild(title);
        const textarea = document.createElement("textarea");
        textarea.className = opts.css.textarea;
        textarea.value = opts.value;
        panel.appendChild(textarea);
        const buttons = document.createElement("div");
        buttons.className = opts.css.buttons;
        const copyButton = document.createElement("button");
        copyButton.type = "button";
        copyButton.className = opts.css.button;
        copyButton.textContent = "Copy";
        copyButton.addEventListener("click", function() {
          textarea.select();
          document.execCommand("copy");
          copyButton.textContent = "Copied!";
          setTimeout(function() {
            copyButton.textContent = "Copy";
          }, opts.copyResetMs);
        });
        buttons.appendChild(copyButton);
        const applyButton = document.createElement("button");
        applyButton.type = "button";
        applyButton.className = opts.css.button + " primary";
        applyButton.textContent = "Apply";
        applyButton.addEventListener("click", function() {
          opts.onApply(textarea.value);
        });
        buttons.appendChild(applyButton);
        panel.appendChild(buttons);
      }
      var init_io_panel = __esm({
        "paf/ts/clay/builder/ts/shared/io-panel.ts"() {
        }
      });

      // core/pkjs/clay/builder/ts/layout/wire.ts
      var wire_exports = {};
      __export(wire_exports, {
        EMPTY_LAYOUT: () => EMPTY_LAYOUT
      });
      var EMPTY_LAYOUT;
      var init_wire = __esm({
        "core/pkjs/clay/builder/ts/layout/wire.ts"() {
          EMPTY_LAYOUT = "0";
        }
      });

      // gridlock/src/pkjs/clay/builder/ts/layout/geometry.ts
      var geometry_exports = {};
      __export(geometry_exports, {
        BLOCK_SIZES: () => BLOCK_SIZES,
        GRID_COLS: () => GRID_COLS,
        GRID_ROWS: () => GRID_ROWS,
        canPlace: () => canPlace,
        occupancyGrid: () => occupancyGrid,
        sizeKey: () => sizeKey,
        snapDrop: () => snapDrop
      });
      function sizeKey(w, h) {
        for (let i = 0; i < BLOCK_SIZES.length; i++) {
          if (BLOCK_SIZES[i].w === w && BLOCK_SIZES[i].h === h) {
            return BLOCK_SIZES[i].key;
          }
        }
        return null;
      }
      function occupancyGrid(blocks) {
        const grid = [];
        for (let r = 0; r < GRID_ROWS; r++) {
          grid[r] = [null, null, null, null];
        }
        for (let i = 0; i < blocks.length; i++) {
          const block = blocks[i];
          for (let row = block.row; row < block.row + block.h; row++) {
            for (let col = block.col; col < block.col + block.w; col++) {
              if (row < GRID_ROWS && col < GRID_COLS) {
                grid[row][col] = i;
              }
            }
          }
        }
        return grid;
      }
      function canPlace(blocks, row, col, w, h, ignoreIdx) {
        if (row < 0 || col < 0 || row + h > GRID_ROWS || col + w > GRID_COLS) {
          return false;
        }
        if (w === 2 && col !== 0 && col !== 2) {
          return false;
        }
        if (w === 4 && col !== 0) {
          return false;
        }
        const grid = occupancyGrid(blocks);
        for (let r = row; r < row + h; r++) {
          for (let c = col; c < col + w; c++) {
            if (grid[r][c] !== null && grid[r][c] !== ignoreIdx) {
              return false;
            }
          }
        }
        return true;
      }
      function snapDrop(target, w, h) {
        let col = target.c < 2 ? 0 : 2;
        if (w === 4) {
          col = 0;
        }
        let row = target.r;
        if (row + h > GRID_ROWS) {
          row = GRID_ROWS - h;
        }
        return { row, col };
      }
      var GRID_ROWS, GRID_COLS, BLOCK_SIZES;
      var init_geometry = __esm({
        "gridlock/src/pkjs/clay/builder/ts/layout/geometry.ts"() {
          GRID_ROWS = 5;
          GRID_COLS = 4;
          BLOCK_SIZES = [
            { w: 2, h: 1, label: "Small", key: "1x2" },
            { w: 4, h: 1, label: "Wide Small", key: "1x4" },
            { w: 2, h: 2, label: "Big", key: "2x2" },
            { w: 4, h: 2, label: "Wide Big", key: "2x4" }
          ];
        }
      });

      // gridlock/src/pkjs/clay/builder/ts/layout/codec.ts
      var codec_exports = {};
      __export(codec_exports, {
        EMPTY_LAYOUT: () => EMPTY_LAYOUT,
        parseLayoutString: () => parseLayoutString,
        serializeLayout: () => serializeLayout
      });
      function serializeLayout(blocks) {
        const sorted = blocks.slice().sort(function(a, b) {
          return a.row - b.row || a.col - b.col;
        });
        const out = [];
        for (let i = 0; i < sorted.length; i++) {
          const block = sorted[i];
          out.push(block.module + "," + block.row + "," + block.col + "," + block.w + "," + block.h);
        }
        return out.length ? out.join(";") : EMPTY_LAYOUT;
      }
      function parseLayoutString(str) {
        const blocks = [];
        const segs = (str || "").split(";");
        for (let i = 0; i < segs.length; i++) {
          const seg = segs[i];
          if (!seg) {
            continue;
          }
          const parts = seg.split(",");
          if (parts.length < 5) {
            continue;
          }
          const module = parseInt(parts[0], 10) || 0;
          if (!module) {
            continue;
          }
          const w = parseInt(parts[3], 10) >= 4 ? 4 : 2;
          const h = parseInt(parts[4], 10) >= 2 ? 2 : 1;
          const col = w === 4 ? 0 : parseInt(parts[2], 10) >= 2 ? 2 : 0;
          let row = parseInt(parts[1], 10) || 0;
          if (row < 0) {
            row = 0;
          }
          if (row + h > GRID_ROWS) {
            row = GRID_ROWS - h;
          }
          blocks.push({ module, row, col, w, h });
        }
        return blocks;
      }
      var init_codec = __esm({
        "gridlock/src/pkjs/clay/builder/ts/layout/codec.ts"() {
          init_geometry();
          init_wire();
        }
      });

      // gridlock/src/data/layout-presets.json
      var layout_presets_default;
      var init_layout_presets = __esm({
        "gridlock/src/data/layout-presets.json"() {
          layout_presets_default = {
            default: "2,0,0,2,2;12,0,2,2,1;13,1,2,2,1;1,2,0,4,1;3,3,0,2,2;6,3,2,2,2",
            "1": "2,0,0,2,1;18,0,2,2,1;5,1,0,2,2;6,1,2,2,2;9,3,0,2,2;7,3,2,2,2",
            "2": "17,0,0,2,1;28,0,2,2,2;18,1,0,2,1;25,2,0,4,1;22,3,0,2,1;21,3,2,2,1;11,4,0,2,1;23,4,2,2,1",
            "3": "3,0,0,2,2;12,0,2,2,1;10,1,2,2,1;1,2,0,4,1;6,3,0,2,1;5,4,0,2,1;11,3,2,2,1;13,4,2,2,1",
            "4": "2,0,0,2,1;5,0,2,2,1;1,1,0,4,1;9,2,0,2,1;6,2,2,2,1;8,3,0,2,2;28,3,2,2,2",
            "5": "52,0,0,2,1;17,0,2,2,1;18,1,0,2,1;19,1,2,2,1;3,2,0,2,2;28,2,2,2,2;6,4,0,2,1;5,4,2,2,1"
          };
        }
      });

      // gridlock/src/data/layout-presets-round.json
      var layout_presets_round_default;
      var init_layout_presets_round = __esm({
        "gridlock/src/data/layout-presets-round.json"() {
          layout_presets_round_default = {
            default: "2,0,0,2,2;12,0,2,2,1;13,1,2,2,1;1,2,0,4,1;3,3,0,2,2;6,3,2,2,2",
            "1": "6,0,0,2,2;7,0,2,2,2;1,2,0,4,1;9,3,0,2,2;8,3,2,2,2",
            "2": "1,0,0,2,2;3,0,2,2,2;25,2,0,4,1;15,3,0,2,2;21,3,2,2,2",
            "3": "3,0,0,2,2;12,0,2,2,1;13,1,2,2,1;1,2,0,4,1;6,3,0,2,1;11,3,2,2,1;7,4,0,2,1;10,4,2,2,1",
            "4": "8,0,0,2,2;33,0,2,2,2;1,2,0,4,1;28,3,0,2,2;56,3,2,2,2",
            "5": "52,0,0,2,1;17,0,2,2,1;18,1,0,2,1;19,1,2,2,1;3,2,0,2,2;28,2,2,2,2;6,4,0,2,1;9,4,2,2,1"
          };
        }
      });

      // gridlock/src/pkjs/clay/builder/ts/layout/presets.ts
      var presets_exports = {};
      __export(presets_exports, {
        LAYOUT_PRESETS: () => LAYOUT_PRESETS,
        ROUND_PRESETS: () => ROUND_PRESETS
      });
      var LAYOUT_PRESETS, ROUND_PRESETS;
      var init_presets = __esm({
        "gridlock/src/pkjs/clay/builder/ts/layout/presets.ts"() {
          init_layout_presets();
          init_layout_presets_round();
          LAYOUT_PRESETS = layout_presets_default;
          ROUND_PRESETS = layout_presets_round_default;
        }
      });

      // core/pkjs/clay/builder/ts/layout/visuals.ts
      var visuals_exports = {};
      __export(visuals_exports, {
        buildModuleList: () => buildModuleList,
        fillBlockVisual: () => fillBlockVisual,
        modInfo: () => modInfo,
        thumbFor: () => thumbFor
      });
      function buildModuleList(rawModules) {
        return rawModules.filter(function(m) {
          return m.value !== 0;
        }).map(function(m) {
          return {
            value: m.value,
            label: m.label,
            icon: m.icon || "\xB7",
            color: m.color || "#999",
            sizes: m.sizes || [],
            // themeRows maps a size to the module whose screenshot it shows (the 2x2 digital
            // clock's shot lives under "Time + Date"). thumbFor needs it to find that thumbnail
            themeRows: m.themeRows,
            group: m.group
          };
        });
      }
      function modInfo(modules, value) {
        for (let i = 0; i < modules.length; i++) {
          if (modules[i].value === value) {
            return modules[i];
          }
        }
        return { value, label: "Unknown", icon: "?", color: "#999", sizes: [] };
      }
      function thumbFor(thumbs, modules, value, key) {
        const mod = modInfo(modules, value);
        let label = mod.label;
        if (mod.themeRows) {
          for (let i = 0; i < mod.themeRows.length; i++) {
            if (mod.themeRows[i].size === key && mod.themeRows[i].thumb) {
              label = mod.themeRows[i].thumb;
              break;
            }
          }
        }
        return thumbByLabel(thumbs, label, key);
      }
      function fillBlockVisual(el, thumb, display, w) {
        if (thumb) {
          el.style.background = "#000";
          el.style.padding = "0";
          el.style.borderRadius = "0";
          const img = document.createElement("img");
          img.className = "lb-block-img";
          img.src = thumb;
          if (w === 4) {
            img.style.objectFit = "fill";
          }
          el.appendChild(img);
        } else {
          el.style.background = display.color;
          const icon = document.createElement("div");
          icon.className = "lb-icon";
          icon.textContent = display.icon;
          icon.style.color = "#fff";
          el.appendChild(icon);
          if (display.label) {
            const name = document.createElement("div");
            name.className = "lb-name";
            name.textContent = display.label;
            name.style.color = "#fff";
            el.appendChild(name);
          }
        }
      }
      var init_visuals = __esm({
        "core/pkjs/clay/builder/ts/layout/visuals.ts"() {
          init_thumbs();
        }
      });

      // paf/ts/clay/builder/ts/drag.ts
      function createDrag(spec, doc = document) {
        const threshold = spec.threshold === void 0 ? DEFAULT_THRESHOLD : spec.threshold;
        let armed = null;
        let active = null;
        let owner;
        function place(ghost, x, y) {
          if (spec.anchor === "pointer") {
            ghost.style.left = x + "px";
            ghost.style.top = y + "px";
            return;
          }
          const box = ghost.getBoundingClientRect();
          ghost.style.left = x - box.width / 2 + "px";
          ghost.style.top = y - box.height / 2 + "px";
        }
        function foreign(event) {
          return (armed !== null || active !== null) && event.pointerId !== owner;
        }
        function begin(payload, x, y) {
          const ghost = spec.ghost(payload);
          doc.body.appendChild(ghost);
          active = { payload, ghost };
          place(ghost, x, y);
          track(x, y);
        }
        function track(x, y) {
          if (!active) {
            return;
          }
          place(active.ghost, x, y);
          const target = spec.hitTest(x, y);
          const allowed = target !== null && spec.allows(active.payload, target);
          spec.highlight(active.payload, target, allowed);
        }
        function end() {
          if (active) {
            active.ghost.remove();
            active = null;
          }
          armed = null;
          spec.highlight(null, null, false);
        }
        function abandon() {
          if (!armed && !active) {
            return;
          }
          const payload = active && active.payload;
          end();
          if (payload === null || payload === void 0) {
            return;
          }
          if (spec.cancel) {
            spec.cancel(payload);
            return;
          }
          spec.dropOutside(payload);
        }
        doc.addEventListener("pointermove", (event) => {
          if (foreign(event)) {
            return;
          }
          if (armed) {
            const moved = Math.abs(event.clientX - armed.x) > threshold || Math.abs(event.clientY - armed.y) > threshold;
            if (moved) {
              const payload = armed.payload;
              armed = null;
              if (spec.lift) {
                spec.lift(payload);
              }
              begin(payload, event.clientX, event.clientY);
            }
          }
          if (active) {
            track(event.clientX, event.clientY);
            event.preventDefault();
          }
        });
        doc.addEventListener("pointerup", (event) => {
          if (foreign(event)) {
            return;
          }
          if (!active) {
            armed = null;
            return;
          }
          const payload = active.payload;
          const target = spec.hitTest(event.clientX, event.clientY);
          end();
          if (target !== null && spec.allows(payload, target)) {
            spec.drop(payload, target);
            return;
          }
          spec.dropOutside(payload);
        });
        doc.addEventListener("pointercancel", (event) => {
          if (foreign(event)) {
            return;
          }
          abandon();
        });
        return {
          start(payload, event) {
            abandon();
            owner = event.pointerId;
            begin(payload, event.clientX, event.clientY);
            event.preventDefault();
          },
          arm(payload, event) {
            abandon();
            owner = event.pointerId;
            armed = { payload, x: event.clientX, y: event.clientY };
            event.preventDefault();
          }
        };
      }
      var DEFAULT_THRESHOLD;
      var init_drag = __esm({
        "paf/ts/clay/builder/ts/drag.ts"() {
          DEFAULT_THRESHOLD = 10;
        }
      });

      // core/pkjs/clay/builder/ts/layout/drag.ts
      var drag_exports = {};
      __export(drag_exports, {
        createDragEngine: () => createDragEngine
      });
      function createDragEngine(env) {
        const rules = env.geometry;
        let lifted = null;
        let overGrid = false;
        function putBack() {
          if (lifted) {
            env.getBlocks().splice(lifted.idx, 0, lifted.block);
            lifted = null;
          }
          env.render();
        }
        function cellAt(x, y) {
          const rect = env.gridEl.getBoundingClientRect();
          const localX = x - rect.left;
          const localY = y - rect.top;
          if (localX < -10 || localX > rect.width + 10 || localY < -10 || localY > rect.height + 10) {
            return null;
          }
          if (rules.cellAt) {
            return rules.cellAt(localX, localY);
          }
          const c = Math.max(0, Math.min(rules.cols - 1, Math.floor((localX - 5) / 55)));
          const r = Math.max(0, Math.min(rules.rows - 1, Math.floor((localY - 5) / 48)));
          return { r, c };
        }
        function clearHighlight() {
          const cells = env.gridEl.querySelectorAll(".lb-cell");
          for (let i = 0; i < cells.length; i++) {
            cells[i].classList.remove("selecting");
          }
        }
        const drag = createDrag({
          anchor: "pointer",
          ghost(dragged) {
            const ghost = document.createElement("div");
            ghost.className = "lb-ghost lb-block";
            if (dragged.h >= 2) {
              ghost.classList.add("big");
            }
            if (env.drawGhost && env.drawGhost(ghost, dragged)) {
              return ghost;
            }
            fillBlockVisual(
              ghost,
              env.thumbFor(dragged.value, rules.sizeKey(dragged.w, dragged.h) || ""),
              dragged,
              dragged.w
            );
            ghost.style.width = dragged.w * 52 + (dragged.w - 1) * 3 + "px";
            ghost.style.height = dragged.h * 45 + (dragged.h - 1) * 3 + "px";
            return ghost;
          },
          hitTest: cellAt,
          allows(dragged, cell) {
            const snap = rules.snapDrop(cell, dragged.w, dragged.h);
            return rules.canPlace(env.getBlocks(), snap.row, snap.col, dragged.w, dragged.h);
          },
          highlight(dragged, cell, allowed) {
            clearHighlight();
            if (dragged) {
              overGrid = cell !== null;
            }
            if (!dragged || cell === null || !allowed) {
              return;
            }
            const snap = rules.snapDrop(cell, dragged.w, dragged.h);
            const cells = env.gridEl.querySelectorAll(".lb-cell");
            for (let i = 0; i < cells.length; i++) {
              const cr = parseInt(cells[i].dataset.row, 10);
              const cc = parseInt(cells[i].dataset.col, 10);
              if (cr >= snap.row && cr < snap.row + dragged.h && cc >= snap.col && cc < snap.col + dragged.w) {
                cells[i].classList.add("selecting");
              }
            }
          },
          drop(dragged, cell) {
            const snap = rules.snapDrop(cell, dragged.w, dragged.h);
            lifted = null;
            env.getBlocks().push({
              module: dragged.value,
              row: snap.row,
              col: snap.col,
              w: dragged.w,
              h: dragged.h
            });
            env.render();
          },
          dropOutside() {
            if (!overGrid) {
              lifted = null;
            }
            putBack();
          },
          // the webview took the touch to scroll, so the block was never let go anywhere
          cancel() {
            putBack();
          },
          lift(dragged) {
            overGrid = true;
            if (dragged.blockIdx !== null) {
              const idx = dragged.blockIdx;
              lifted = { block: env.getBlocks()[idx], idx };
              env.getBlocks().splice(idx, 1);
              env.render();
            }
          }
        });
        return {
          startDragFromPalette(m, sizeGroupKey, e) {
            drag.start({
              value: m.value,
              icon: m.icon,
              color: m.color,
              label: m.label,
              w: parseInt(sizeGroupKey[2], 10),
              h: parseInt(sizeGroupKey[0], 10),
              blockIdx: null
            }, e);
          },
          // armed rather than started: a press on a placed block only becomes a drag once the pointer
          // has moved far enough that it is clearly not a tap
          armBlockDrag(idx, e) {
            const block = env.getBlocks()[idx];
            const mod = env.modInfo(block.module);
            drag.arm({
              value: block.module,
              icon: mod.icon,
              color: mod.color,
              label: mod.label,
              w: block.w,
              h: block.h,
              blockIdx: idx
            }, e);
          }
        };
      }
      var init_drag2 = __esm({
        "core/pkjs/clay/builder/ts/layout/drag.ts"() {
          init_visuals();
          init_drag();
        }
      });

      // paf/ts/clay/builder/ts/shared/palette.ts
      var palette_exports = {};
      __export(palette_exports, {
        OTHER_GROUP: () => OTHER_GROUP,
        createPalette: () => createPalette,
        groupsForSize: () => groupsForSize
      });
      function parseIcon(markup) {
        const parsed = new DOMParser().parseFromString('<svg xmlns="' + SVG_NS + '" viewBox="0 0 24 24">' + markup + "</svg>", "image/svg+xml");
        const root = parsed.documentElement;
        if (root.namespaceURI !== SVG_NS || root.getElementsByTagName("parsererror").length > 0) {
          return null;
        }
        const svg = document.importNode(root, true);
        svg.setAttribute("class", "pf-palette-group-svg");
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute("focusable", "false");
        return svg;
      }
      function parseFill(colour) {
        const match = /^rgba?\(([^)]*)\)$/.exec(colour.trim());
        if (!match) {
          return null;
        }
        const parts = match[1].split(/[\s,/]+/).filter(Boolean).map(Number);
        if (parts.length < 3 || parts.some(isNaN)) {
          return null;
        }
        return { red: parts[0], green: parts[1], blue: parts[2], alpha: parts.length > 3 ? parts[3] : 1 };
      }
      function shownFill(element) {
        const layers = [];
        let node = element;
        while (node) {
          const fill = parseFill(window.getComputedStyle(node).backgroundColor);
          if (fill && fill.alpha > 0) {
            layers.push(fill);
            if (fill.alpha >= 1) {
              break;
            }
          }
          node = node.parentElement;
        }
        let red = 0;
        let green = 0;
        let blue = 0;
        for (let index = layers.length - 1; index >= 0; index--) {
          const layer = layers[index];
          red = layer.red * layer.alpha + red * (1 - layer.alpha);
          green = layer.green * layer.alpha + green * (1 - layer.alpha);
          blue = layer.blue * layer.alpha + blue * (1 - layer.alpha);
        }
        return "rgb(" + Math.round(red) + ", " + Math.round(green) + ", " + Math.round(blue) + ")";
      }
      function setIconCuts(row) {
        const tabs = row.querySelectorAll(".pf-palette-group");
        for (let index = 0; index < tabs.length; index++) {
          if (tabs[index].querySelector(".pf-palette-group-svg")) {
            tabs[index].style.setProperty("--pf-icon-cut", shownFill(tabs[index]));
          }
        }
      }
      function groupsForSize(modules, groups, size) {
        const known = {};
        const sections = [];
        const atSize = modules.filter(function(module) {
          return module.sizes.indexOf(size) !== -1;
        });
        for (let index = 0; index < groups.length; index++) {
          const group = groups[index];
          if (known[group.name]) {
            continue;
          }
          const members = atSize.filter(function(module) {
            return module.group === group.name;
          });
          known[group.name] = true;
          if (members.length > 0) {
            sections.push({ group, modules: members });
          }
        }
        const others = atSize.filter(function(module) {
          return !module.group || !known[module.group];
        });
        if (others.length > 0) {
          sections.push({ group: OTHER_GROUP, modules: others });
        }
        return sections;
      }
      function createPalette(env) {
        const chosen = {};
        let placed = [];
        let activeSize = "";
        let activeWide = false;
        let cutWaiting = false;
        const wrap = document.createElement("div");
        wrap.className = "pf-palette";
        const tabBar = document.createElement("div");
        tabBar.className = "pf-palette-sizes";
        const groupBar = document.createElement("div");
        groupBar.className = "pf-palette-groups";
        const box = document.createElement("div");
        box.className = "pf-palette-box";
        const pane = document.createElement("div");
        pane.className = "pf-palette-pane";
        box.appendChild(groupBar);
        box.appendChild(pane);
        function buildTile(module, size) {
          const tile = document.createElement("div");
          const shot = env.thumbFor(module.value, size);
          tile.className = "pf-palette-tile " + (activeWide ? "wide" : "narrow");
          tile.dataset.value = String(module.value);
          tile.title = module.label;
          if (shot) {
            const img = document.createElement("img");
            tile.style.background = "#000";
            img.className = "pf-palette-shot";
            img.src = shot;
            img.alt = module.label;
            tile.appendChild(img);
          } else {
            const icon = document.createElement("div");
            tile.style.background = module.color;
            icon.className = "pf-palette-icon";
            icon.textContent = module.icon;
            tile.appendChild(icon);
          }
          tile.addEventListener("pointerdown", function(event) {
            env.onPick(module, size, event);
          });
          return tile;
        }
        function buildGroupTab(group, pressed) {
          const tab = document.createElement("button");
          const icon = document.createElement("span");
          const name = document.createElement("span");
          tab.type = "button";
          tab.className = "pf-palette-group";
          tab.title = group ? group.name : "Every panel";
          tab.setAttribute("aria-pressed", String(pressed));
          icon.className = "pf-palette-group-icon";
          const svg = group && group.iconSvg ? parseIcon(group.iconSvg) : null;
          if (svg) {
            if (!pressed && group && group.iconColor) {
              svg.style.color = group.iconColor;
            }
            icon.appendChild(svg);
          } else {
            icon.textContent = group ? group.icon : "\u25A6";
          }
          name.className = "pf-palette-group-name";
          name.textContent = group ? group.name : ALL;
          tab.appendChild(icon);
          tab.appendChild(name);
          tab.addEventListener("click", function() {
            chosen[activeSize] = group ? group.name : ALL;
            draw();
          });
          return tab;
        }
        function cutIcons() {
          if (document.documentElement.contains(groupBar)) {
            setIconCuts(groupBar);
          } else if (!cutWaiting) {
            cutWaiting = true;
            waitForPage(CUT_FRAMES_MAX);
          }
        }
        function waitForPage(framesLeft) {
          window.requestAnimationFrame(function() {
            if (document.documentElement.contains(groupBar)) {
              cutWaiting = false;
              setIconCuts(groupBar);
            } else if (framesLeft > 1) {
              waitForPage(framesLeft - 1);
            } else {
              cutWaiting = false;
            }
          });
        }
        function applyPlaced() {
          const tiles = pane.querySelectorAll(".pf-palette-tile");
          for (let index = 0; index < tiles.length; index++) {
            const value = parseInt(tiles[index].dataset.value || "", 10);
            tiles[index].classList.toggle("placed", placed.indexOf(value) !== -1);
          }
        }
        function draw() {
          const sections = groupsForSize(env.modules, env.groups, activeSize);
          const single = sections.length < 2;
          let pick = chosen[activeSize];
          let total = 0;
          for (let index = 0; index < sections.length; index++) {
            total += sections[index].modules.length;
          }
          if (single) {
            pick = ALL;
          } else if (pick !== ALL && !sections.some(function(section) {
            return section.group.name === pick;
          })) {
            pick = sections[0].group.name;
          }
          while (groupBar.firstChild) {
            groupBar.removeChild(groupBar.firstChild);
          }
          groupBar.hidden = single;
          for (let index = 0; index < sections.length && !single; index++) {
            groupBar.appendChild(buildGroupTab(sections[index].group, sections[index].group.name === pick));
          }
          if (!single) {
            groupBar.appendChild(buildGroupTab(null, pick === ALL));
          }
          cutIcons();
          while (pane.firstChild) {
            pane.removeChild(pane.firstChild);
          }
          const showing = pick === ALL ? null : sections.filter(function(section) {
            return section.group.name === pick;
          })[0];
          const tiles = document.createElement("div");
          tiles.className = "pf-palette-tiles";
          const listed2 = showing ? [showing] : sections;
          for (let index = 0; index < listed2.length; index++) {
            for (let moduleIndex = 0; moduleIndex < listed2[index].modules.length; moduleIndex++) {
              tiles.appendChild(buildTile(listed2[index].modules[moduleIndex], activeSize));
            }
          }
          pane.appendChild(tiles);
          if (showing) {
            const status = document.createElement("div");
            const what = document.createElement("span");
            const all = document.createElement("button");
            status.className = "pf-palette-status";
            what.textContent = showing.group.name + " \xB7 " + showing.modules.length + " of " + total;
            all.type = "button";
            all.className = "pf-palette-all";
            all.textContent = "Show all";
            all.addEventListener("click", function() {
              chosen[activeSize] = ALL;
              draw();
            });
            status.appendChild(what);
            status.appendChild(all);
            pane.appendChild(status);
          }
          applyPlaced();
        }
        function selectSize(size) {
          const tabs = tabBar.querySelectorAll(".pf-palette-size");
          activeSize = size.key;
          activeWide = size.wide;
          for (let index = 0; index < tabs.length; index++) {
            tabs[index].classList.toggle("active", tabs[index].dataset.size === size.key);
          }
          draw();
        }
        let first = null;
        for (let index = 0; index < env.sizes.length; index++) {
          const size = env.sizes[index];
          if (groupsForSize(env.modules, env.groups, size.key).length === 0) {
            continue;
          }
          const tab = document.createElement("button");
          tab.type = "button";
          tab.className = "pf-palette-size";
          tab.dataset.size = size.key;
          tab.textContent = size.key;
          tab.addEventListener("click", function() {
            selectSize(size);
          });
          tabBar.appendChild(tab);
          if (!first) {
            first = size;
          }
        }
        wrap.appendChild(tabBar);
        wrap.appendChild(box);
        env.container.appendChild(wrap);
        if (first) {
          selectSize(first);
        }
        return {
          markPlaced: function(values) {
            placed = values.slice();
            applyPlaced();
          },
          redraw: function() {
            if (activeSize) {
              draw();
            }
          }
        };
      }
      var OTHER_GROUP, ALL, SVG_NS, CUT_FRAMES_MAX;
      var init_palette = __esm({
        "paf/ts/clay/builder/ts/shared/palette.ts"() {
          OTHER_GROUP = { name: "Other", icon: "\xB7" };
          ALL = "All";
          SVG_NS = "http://www.w3.org/2000/svg";
          CUT_FRAMES_MAX = 60;
        }
      });

      // paf/ts/clay/callout-style.ts
      var CALLOUT_BOX, CALLOUT_BADGE;
      var init_callout_style = __esm({
        "paf/ts/clay/callout-style.ts"() {
          CALLOUT_BOX = "position: relative; margin: 0.7rem 0 0.15rem; padding: 0.5rem 0.6rem 0.5rem 2.1rem; background: rgba(255, 71, 0, 0.1); background: color-mix(in srgb, var(--pf-note-accent, #ff4700) 10%, transparent); border-left: 3px solid var(--pf-note-accent, #ff4700); font-size: 0.85em; line-height: 1.4;";
          CALLOUT_BADGE = 'content: "!"; position: absolute; left: 0.6rem; top: 0.65rem; width: 1.15em; height: 1.15em; border: 1px solid var(--pf-note-accent, #ff4700); border-radius: 50%; color: var(--pf-note-accent, #ff4700); font-size: 0.95em; font-weight: 700; line-height: 1.1em; text-align: center;';
        }
      });

      // core/pkjs/clay/builder/ts/layout/modes.ts
      var modes_exports = {};
      __export(modes_exports, {
        LAYOUT_COUNT: () => LAYOUT_COUNT,
        ROLE_NONE: () => ROLE_NONE,
        buildModesBar: () => buildModesBar,
        readLibrary: () => readLibrary,
        seedLibrary: () => seedLibrary,
        storePresent: () => storePresent,
        writeLibrary: () => writeLibrary
      });
      function clampIndex(value, fallback) {
        const index = typeof value === "number" ? value : parseInt(String(value), 10);
        if (isNaN(index) || index < 0 || index >= LAYOUT_COUNT) {
          return fallback;
        }
        return index;
      }
      function storeInput() {
        return document.querySelector(".gl-library");
      }
      function storePresent() {
        return storeInput() !== null;
      }
      function readLibrary() {
        const input = storeInput();
        let raw = {};
        if (input) {
          try {
            raw = JSON.parse(input.value || "") || {};
          } catch (error) {
            raw = {};
          }
        }
        const layouts = [];
        for (let i = 0; i < LAYOUT_COUNT; i++) {
          const value = raw.layouts && raw.layouts[i];
          layouts.push(typeof value === "string" && value ? value : EMPTY_LAYOUT);
        }
        return {
          layouts,
          day: clampIndex(raw.day, 0),
          night: clampIndex(raw.night, ROLE_NONE),
          quiet: clampIndex(raw.quiet, ROLE_NONE)
        };
      }
      function writeLibrary(library) {
        const input = storeInput();
        if (!input) {
          return false;
        }
        input.value = JSON.stringify(library);
        input.dispatchEvent(new Event("change"));
        return true;
      }
      function seedLibrary(library, existing) {
        const untouched = library.layouts.every(function(layout) {
          return layout === EMPTY_LAYOUT;
        });
        if (!untouched || !existing || existing === EMPTY_LAYOUT) {
          return library;
        }
        const layouts = library.layouts.slice();
        layouts[0] = existing;
        return { layouts, day: 0, night: library.night, quiet: library.quiet };
      }
      function buildModesBar(host, library, opts) {
        let selected = library.day;
        const tabs = document.createElement("div");
        tabs.className = "lb-ltabs";
        const assignments = document.createElement("div");
        assignments.className = "lb-assign";
        const quietWanted = document.querySelector(".gl-quiet") !== null;
        const nightNote = document.createElement("div");
        const nightBadge = document.createElement("span");
        const nightWords = document.createElement("span");
        nightNote.className = "lb-assign-note";
        nightNote.setAttribute("style", CALLOUT_BOX + " margin: 0 12px 10px;");
        nightBadge.setAttribute("style", CALLOUT_BADGE);
        nightBadge.textContent = "!";
        nightWords.textContent = "Your Night layout only shows once Swap Day & Night Layouts is on, below the grid.";
        nightNote.appendChild(nightBadge);
        nightNote.appendChild(nightWords);
        nightNote.hidden = true;
        function nightModeSelect() {
          return document.querySelector("select[data-night-mode]");
        }
        function updateNightNote() {
          const mode = nightModeSelect();
          nightNote.hidden = !mode || mode.value !== "0" || library.night === ROLE_NONE;
        }
        function keep() {
          library.layouts[selected] = opts.getCurrent();
          opts.save();
        }
        function label(index) {
          const marks = (library.day === index ? "\u2600" : "") + (library.night === index ? "\u263D" : "") + (library.quiet === index ? "\u2298" : "");
          return marks ? index + 1 + " " + marks : String(index + 1);
        }
        function redraw() {
          const buttons = tabs.querySelectorAll(".lb-ltab");
          for (let i = 0; i < buttons.length; i++) {
            buttons[i].textContent = label(i);
            if (i === selected) {
              buttons[i].classList.add("active");
            } else {
              buttons[i].classList.remove("active");
            }
          }
          const order = quietWanted ? ["day", "night", "quiet"] : ["day", "night"];
          const selects = assignments.querySelectorAll("select");
          for (let i = 0; i < selects.length && i < order.length; i++) {
            selects[i].value = String(library[order[i]]);
          }
          updateNightNote();
        }
        for (let i = 0; i < LAYOUT_COUNT; i++) {
          (function(index) {
            const tab = document.createElement("button");
            tab.type = "button";
            tab.className = "lb-ltab";
            tab.addEventListener("click", function() {
              if (index === selected) {
                return;
              }
              keep();
              selected = index;
              opts.onSelect(library.layouts[index], index);
              redraw();
            });
            tabs.appendChild(tab);
          })(i);
        }
        function assignRow(name, role) {
          const row = document.createElement("div");
          row.className = "lb-assign-row";
          const caption = document.createElement("span");
          caption.className = "lb-assign-lbl";
          caption.textContent = name;
          const select = document.createElement("select");
          select.className = "lb-assign-sel";
          if (role !== "day") {
            const none = document.createElement("option");
            none.value = String(ROLE_NONE);
            none.textContent = "None";
            select.appendChild(none);
          }
          for (let i = 0; i < LAYOUT_COUNT; i++) {
            const option = document.createElement("option");
            option.value = String(i);
            option.textContent = "Layout " + (i + 1);
            select.appendChild(option);
          }
          select.addEventListener("change", function() {
            keep();
            library[role] = clampIndex(select.value, role === "day" ? 0 : ROLE_NONE);
            opts.save();
            redraw();
            opts.onAssign();
          });
          row.appendChild(caption);
          row.appendChild(select);
          assignments.appendChild(row);
        }
        assignRow("Day", "day");
        assignRow("Night", "night");
        if (quietWanted) {
          assignRow("Quiet Time", "quiet");
        }
        host.appendChild(tabs);
        host.appendChild(assignments);
        host.appendChild(nightNote);
        redraw();
        setTimeout(function() {
          const mode = nightModeSelect();
          if (mode) {
            mode.addEventListener("change", updateNightNote);
          }
          updateNightNote();
        }, 0);
        return {
          selected: function() {
            return selected;
          },
          refresh: redraw
        };
      }
      var LAYOUT_COUNT, ROLE_NONE;
      var init_modes = __esm({
        "core/pkjs/clay/builder/ts/layout/modes.ts"() {
          init_wire();
          init_callout_style();
          LAYOUT_COUNT = 5;
          ROLE_NONE = -1;
        }
      });

      // gridlock/src/pkjs/clay/builder/ts/layout/round.ts
      function panelHeight(row, h) {
        return h === 1 ? ROW_HEIGHTS[row] : ROW_HEIGHTS[row] + GAP + ROW_HEIGHTS[row + 1];
      }
      function roundCellAt(x, y) {
        let r = 0;
        while (r < GRID_ROWS - 1 && y >= ROW_TOPS[r + 1]) {
          r++;
        }
        const c = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(x / (WATCH / GRID_COLS))));
        return { r, c };
      }
      function roundSize(w, h) {
        return { width: w === GRID_COLS ? WATCH : RIGHT - GAP, height: panelHeight(1, h) };
      }
      function pictureAt(strip, row, col, w, h) {
        const corner = strip.split(",").map(Number);
        let y = corner[1];
        for (let above = 0; above < row; above++) {
          y += panelHeight(above, h);
        }
        return { x: corner[0] + (w < GRID_COLS && col >= GRID_COLS / 2 ? RIGHT : 0), y };
      }
      function addRoundPictures(root, panels) {
        const style = document.createElement("style");
        style.textContent = ".lb-round-pic{background:#000 url(" + panels.image + ") no-repeat;background-size:" + panels.width + "px " + panels.height + "px}";
        root.appendChild(style);
        root.classList.add("lb-round");
      }
      function fillRoundVisual(el, strip, spot) {
        const corner = pictureAt(strip, spot.row, spot.col, spot.w, spot.h);
        el.classList.add("lb-round-pic");
        el.style.backgroundPosition = -corner.x + "px " + -corner.y + "px";
      }
      var ROW_TOPS, ROW_HEIGHTS, GAP, WATCH, RIGHT;
      var init_round = __esm({
        "gridlock/src/pkjs/clay/builder/ts/layout/round.ts"() {
          init_geometry();
          ROW_TOPS = [3, 63, 109, 155, 201];
          ROW_HEIGHTS = [56, 42, 42, 42, 56];
          GAP = 4;
          WATCH = 260;
          RIGHT = 132;
        }
      });

      // core/pkjs/clay/builder/ts/layout/palette-groups.ts
      var GROUP_ICONS, PALETTE_GROUPS;
      var init_palette_groups = __esm({
        "core/pkjs/clay/builder/ts/layout/palette-groups.ts"() {
          GROUP_ICONS = {
            "Clock": "\u23F0",
            "Date": "\u{1F4C5}",
            "Progress": "\u{1F4CA}",
            "Weather": "\u{1F324}",
            "Sky": "\u{1F317}",
            "Health": "\u2764\uFE0F",
            "Goals": "\u{1F3AF}",
            "Calendar & Stocks": "\u{1F4C8}",
            "Status": "\u{1F50B}"
          };
          PALETTE_GROUPS = Object.keys(GROUP_ICONS).map(function(name) {
            return { name, icon: GROUP_ICONS[name] };
          });
        }
      });

      // core/pkjs/clay/builder/ts/layout/plugin-panels.ts
      function assignedLabels(library, parse, labelOf) {
        const labels = [];
        [library.day, library.night, library.quiet].forEach(function(index) {
          if (index === ROLE_NONE) {
            return;
          }
          parse(library.layouts[index] || EMPTY_LAYOUT).forEach(function(block) {
            const label = labelOf(block.module);
            if (labels.indexOf(label) < 0) {
              labels.push(label);
            }
          });
        });
        return labels;
      }
      var PANEL_KINDS;
      var init_plugin_panels = __esm({
        "core/pkjs/clay/builder/ts/layout/plugin-panels.ts"() {
          init_modes();
          init_wire();
          PANEL_KINDS = {
            "Phone Battery": "phone",
            "Battery Battery": "phone",
            "Now Playing": "music",
            "Weather": "weather",
            "Conditions": "weather",
            "Temperature": "weather",
            "Feels Like": "weather",
            "Hi/Low": "weather",
            "Humidity": "weather",
            "Precipitation": "weather",
            "Dew Point": "weather",
            "Wind Speed": "weather",
            "Pressure": "weather",
            "UV": "weather",
            "Forecast (Hourly)": "weather",
            "Forecast (4-Day)": "weather",
            "Sun": "weather",
            "Sunrise": "weather",
            "Sunset": "weather",
            "Daylight": "weather",
            "Stock": "stocks",
            "Watchlist": "stocks",
            "Next Event": "calendar",
            "Agenda": "calendar",
            "Timeline": "calendar"
          };
        }
      });

      // core/pkjs/clay/builder/ts/layout/watch.ts
      function watchPlatform() {
        const meta = window.clayMeta;
        return meta && meta.activeWatchInfo && meta.activeWatchInfo.platform || "";
      }
      function panelsFor(panels, platform) {
        if (!platform) {
          return panels;
        }
        const missing = platform === "gabbro" ? HEART_PANELS : ROUND_PANELS;
        return panels.filter(function(panel) {
          return missing.indexOf(panel.label) < 0;
        }).map(function(panel) {
          if (!panel.themeRows) {
            return panel;
          }
          return Object.assign({}, panel, {
            themeRows: panel.themeRows.filter(function(row) {
              return missing.indexOf(row.thumb || "") < 0;
            }).map(function(row) {
              return platform === "gabbro" && row.roundHeader ? Object.assign({}, row, { alwaysHeaderless: false }) : row;
            })
          });
        });
      }
      var HEART_PANELS, ROUND_PANELS;
      var init_watch = __esm({
        "core/pkjs/clay/builder/ts/layout/watch.ts"() {
          HEART_PANELS = [
            "Heart Rate",
            "HR Graph",
            "BPM Today",
            "HRV",
            "HRV Trend",
            "Heart",
            "Night HRV",
            "HRV History",
            "Still vs Walking",
            "HRV Today",
            "HRV Tuning"
          ];
          ROUND_PANELS = ["Stacked Clock"];
        }
      });

      // paf/ts/clay/control-style.ts
      var LINK;
      var init_control_style = __esm({
        "paf/ts/clay/control-style.ts"() {
          LINK = "color: var(--pf-accent, #ff4700); text-decoration: underline; text-underline-offset: 2px;";
        }
      });

      // paf/ts/clay/builder/ts/shared/plugin-warnings.ts
      function pluginWarnings(panels, panelKinds, states, picked, suggestions = {}) {
        const off = [];
        const offKinds = [];
        const missing = {};
        panels.forEach(function(panel) {
          const kind = panelKinds[panel];
          if (!kind || CHOSEN_KINDS.indexOf(kind) >= 0 && !picked[kind]) {
            return;
          }
          const state = states[kind];
          let named;
          if (state === "off") {
            named = off;
            if (offKinds.indexOf(kind) < 0) {
              offKinds.push(kind);
            }
          } else if (state === "missing") {
            named = missing[kind] = missing[kind] || [];
          }
          if (named && named.indexOf(panel) < 0) {
            named.push(panel);
          }
        });
        const warnings = [];
        const suggest = function(warning, kinds) {
          const plugins = [];
          kinds.forEach(function(kind) {
            const plugin = suggestions[kind];
            if (plugin && !plugins.some((known) => known.listing === plugin.listing)) {
              plugins.push(plugin);
            }
          });
          if (plugins.length) {
            warning.suggested = plugins;
          }
          return warning;
        };
        if (off.length) {
          warnings.push(suggest({ state: "off", kind: null, panels: off }, offKinds));
        }
        KIND_NEEDS.forEach(function(entry) {
          const named = missing[entry[0]];
          if (named) {
            warnings.push(suggest({ state: "missing", kind: entry[0], panels: named }, [entry[0]]));
          }
        });
        return warnings;
      }
      function listed(items) {
        const pieces = [];
        items.forEach(function(item, index) {
          if (index > 0) {
            pieces.push(index < items.length - 1 ? ", " : items.length > 2 ? ", and " : " and ");
          }
          pieces.push(item);
        });
        return pieces;
      }
      function warningPieces(warning) {
        const subject = listed(warning.panels).join("") + (warning.panels.length > 1 ? " need " : " needs ");
        let sentence;
        if (warning.state === "off") {
          sentence = subject + "plugins turned on in the Pebble app, under Settings, Plugins.";
        } else {
          let needs = "a plugin";
          KIND_NEEDS.forEach(function(entry) {
            if (entry[0] === warning.kind) {
              needs = entry[1];
            }
          });
          sentence = subject + needs + " in the Pebble app, and your phone has none yet.";
        }
        const suggested = warning.suggested || [];
        if (!suggested.length) {
          return [sentence];
        }
        return [sentence + " Get ", ...listed(suggested), "."];
      }
      function readObject(text) {
        if (!text) {
          return {};
        }
        try {
          const parsed = JSON.parse(text);
          return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
        } catch (e) {
          return {};
        }
      }
      function kindsRow() {
        return document.querySelector("." + KINDS_ROW_CLASS);
      }
      function readStates() {
        const store = kindsRow();
        return readObject(store ? store.value : null);
      }
      function readSuggestions() {
        const store = kindsRow();
        const read = readObject(store ? store.getAttribute(SUGGESTED_ATTRIBUTE) : null);
        const suggestions = {};
        Object.keys(read).forEach(function(kind) {
          const entry = read[kind];
          if (entry && typeof entry.name === "string" && entry.name && typeof entry.listing === "string" && entry.listing.indexOf("https://") === 0) {
            suggestions[kind] = { name: entry.name, listing: entry.listing };
          }
        });
        return suggestions;
      }
      function readOpener() {
        const host = window.Pebble;
        return host && typeof host.openUrl === "function" ? host : null;
      }
      function pluginName(plugin, opener) {
        if (!opener) {
          const name = document.createElement("span");
          name.className = "pf-plugin-name";
          name.textContent = plugin.name;
          return name;
        }
        const link = document.createElement("a");
        link.className = "pf-plugin-link";
        link.setAttribute("style", LINK);
        link.href = plugin.listing;
        link.textContent = plugin.name;
        link.addEventListener("click", function(event) {
          event.preventDefault();
          try {
            const asked = opener.openUrl(plugin.listing);
            if (asked && typeof asked.then === "function") {
              asked.then(null, function() {
              });
            }
          } catch (e) {
          }
        });
        return link;
      }
      function addressLine(plugin) {
        const line = document.createElement("span");
        line.className = "pf-plugin-address";
        line.setAttribute("style", "display: block; opacity: 0.7; font-size: 0.9em; word-break: break-all;");
        line.textContent = plugin.listing.slice("https://".length);
        return line;
      }
      function createPluginWarnings(env) {
        const states = readStates();
        const suggestions = readSuggestions();
        const opener = readOpener();
        const box = document.createElement("div");
        let panels = [];
        let picked = {};
        box.className = "pf-plugin-warnings";
        box.setAttribute("style", "padding: 0 var(--pf-palette-gutter, 12px);");
        if (env.after.parentNode) {
          env.after.parentNode.insertBefore(box, env.after.nextSibling);
        }
        function draw() {
          box.innerHTML = "";
          pluginWarnings(panels, env.panelKinds, states, picked, suggestions).forEach(function(warning) {
            const note = document.createElement("div");
            const badge = document.createElement("span");
            const words = document.createElement("span");
            note.className = "pf-plugin-warning";
            note.setAttribute("style", CALLOUT_BOX);
            badge.setAttribute("style", CALLOUT_BADGE);
            badge.textContent = "!";
            warningPieces(warning).forEach(function(piece) {
              words.appendChild(typeof piece === "string" ? document.createTextNode(piece) : pluginName(piece, opener));
            });
            if (!opener) {
              (warning.suggested || []).forEach(function(plugin) {
                words.appendChild(addressLine(plugin));
              });
            }
            note.appendChild(badge);
            note.appendChild(words);
            box.appendChild(note);
          });
          box.hidden = !box.firstChild;
        }
        function setPicked(next) {
          picked = next;
          draw();
        }
        env.root._pfPluginSources = setPicked;
        draw();
        return {
          update: function(next) {
            panels = next;
            draw();
          },
          setPicked
        };
      }
      var KINDS_ROW_CLASS, SUGGESTED_ATTRIBUTE, CHOSEN_KINDS, KIND_NEEDS;
      var init_plugin_warnings = __esm({
        "paf/ts/clay/builder/ts/shared/plugin-warnings.ts"() {
          init_callout_style();
          init_control_style();
          KINDS_ROW_CLASS = "pf-plugin-kinds";
          SUGGESTED_ATTRIBUTE = "data-pf-suggested";
          CHOSEN_KINDS = ["weather", "stocks", "calendar"];
          KIND_NEEDS = [
            ["phone", "the Phone plugin"],
            ["music", "a music plugin"],
            ["weather", "a weather plugin"],
            ["stocks", "a stock plugin"],
            ["crypto", "a crypto plugin"],
            ["calendar", "a calendar plugin"]
          ];
        }
      });

      // core/pkjs/clay/builder/ts/shared/import-note.ts
      function showImportNote(panel, noteClass, buttonsClass, message) {
        let note = panel.querySelector("." + noteClass);
        if (!note) {
          note = document.createElement("div");
          note.className = noteClass + " mo-io-note";
          note.setAttribute("role", "alert");
          const buttons = panel.querySelector("." + buttonsClass);
          panel.insertBefore(note, buttons);
          const textarea = panel.querySelector("textarea");
          const shown = note;
          if (textarea) {
            textarea.addEventListener("input", function() {
              if (shown.parentNode) {
                shown.parentNode.removeChild(shown);
              }
            });
          }
        }
        note.textContent = message;
      }
      var init_import_note = __esm({
        "core/pkjs/clay/builder/ts/shared/import-note.ts"() {
        }
      });

      // gridlock/src/pkjs/clay/builder/ts/layout/init.ts
      var init_exports = {};
      __export(init_exports, {
        init: () => init
      });
      function init() {
        const self = this;
        const root = self.$element[0];
        const cfg = self.config || {};
        const rawModules = cfg.moduleOptions || [];
        const THUMBS = cfg.moduleThumbnails || {};
        const ROUND = cfg.roundPanels;
        if (ROUND) {
          addRoundPictures(root, ROUND);
        }
        const hidden = root.querySelector(".lb-value");
        const gridEl = root.querySelector(".lb-grid");
        const paletteContainer = root.querySelector(".lb-palette-container");
        const modesHost = root.querySelector(".lb-modes");
        const warnings = createPluginWarnings({
          root,
          after: root.querySelector(".lb-middle-wrap"),
          panelKinds: PANEL_KINDS
        });
        let blocks = [];
        const library = seedLibrary(readLibrary(), hidden.value || "");
        let loaded = storePresent();
        function save() {
          if (loaded) {
            writeLibrary(library);
          }
        }
        function publish() {
          library.layouts[selected()] = serializeLayout(blocks);
          save();
          hidden.value = library.layouts[library.day] || EMPTY_LAYOUT;
          self.trigger("change");
          pushAssigned(".gl-night", library.night);
          pushAssigned(".gl-quiet", library.quiet);
          warnings.update(assignedLabels(library, parseLayoutString, function(module) {
            return modInfo(MODULES, module).label;
          }));
        }
        function pushAssigned(selector, index) {
          const input = document.querySelector(selector);
          if (!input) {
            return;
          }
          const value = index === ROLE_NONE ? EMPTY_LAYOUT : library.layouts[index] || EMPTY_LAYOUT;
          if (input.value !== value) {
            input.value = value;
            input.dispatchEvent(new Event("change"));
          }
        }
        let modes = null;
        function selected() {
          return modes ? modes.selected() : library.day;
        }
        const MODULES = buildModuleList(rawModules);
        const undoBtn = root.querySelector(".lb-btn-undo");
        let undoBlocks = null;
        let undoAfter = "";
        function replaceAll(next) {
          undoBlocks = blocks;
          blocks = next;
          undoAfter = serializeLayout(blocks);
          render();
        }
        function canUndo() {
          return undoBlocks !== null && serializeLayout(blocks) === undoAfter;
        }
        function stripFor(module, key) {
          return ROUND ? thumbFor(ROUND.at, MODULES, module, key) : null;
        }
        function render() {
          if (undoBtn) {
            undoBtn.disabled = !canUndo();
          }
          gridEl.innerHTML = "";
          const grid = occupancyGrid(blocks);
          for (let r = 0; r < GRID_ROWS; r++) {
            for (let c = 0; c < GRID_COLS; c++) {
              const cell = document.createElement("div");
              cell.className = "lb-cell" + (grid[r][c] !== null ? " occupied" : "");
              cell.style.gridRow = String(r + 1);
              cell.style.gridColumn = String(c + 1);
              cell.dataset.row = String(r);
              cell.dataset.col = String(c);
              gridEl.appendChild(cell);
            }
          }
          for (let i = 0; i < blocks.length; i++) {
            (function(idx) {
              const b = blocks[idx];
              const info = modInfo(MODULES, b.module);
              const el = document.createElement("div");
              el.className = "lb-block" + (b.h >= 2 ? " big" : "");
              el.style.gridRow = b.row + 1 + " / span " + b.h;
              el.style.gridColumn = b.col + 1 + " / span " + b.w;
              const key = sizeKey(b.w, b.h) || "";
              const strip = stripFor(b.module, key);
              if (strip) {
                fillRoundVisual(el, strip, b);
              } else {
                fillBlockVisual(el, ROUND ? null : thumbFor(THUMBS, MODULES, b.module, key), info, b.w);
              }
              el.addEventListener("pointerdown", function(e) {
                engine.armBlockDrag(idx, e);
              });
              gridEl.appendChild(el);
            })(i);
          }
          publish();
          palette.markPlaced(blocks.map(function(b) {
            return b.module;
          }));
        }
        const engine = createDragEngine({
          gridEl,
          // the grid rules are this face's, so the shared engine is told them rather than importing them
          geometry: {
            rows: GRID_ROWS,
            cols: GRID_COLS,
            sizeKey,
            canPlace,
            snapDrop,
            cellAt: ROUND ? roundCellAt : void 0
          },
          getBlocks: function() {
            return blocks;
          },
          render,
          modInfo: function(value) {
            return modInfo(MODULES, value);
          },
          thumbFor: function(value, key) {
            return thumbFor(THUMBS, MODULES, value, key);
          },
          drawGhost: function(ghost, dragged) {
            const strip = stripFor(dragged.value, sizeKey(dragged.w, dragged.h) || "");
            if (!strip) {
              return false;
            }
            const size = roundSize(dragged.w, dragged.h);
            fillRoundVisual(ghost, strip, { row: 1, col: 2, w: dragged.w, h: dragged.h });
            ghost.style.width = size.width + "px";
            ghost.style.height = size.height + "px";
            return true;
          }
        });
        const palette = createPalette({
          container: paletteContainer,
          // only the palette leaves them out. a layout from a watch with the sensor still names its panels
          modules: panelsFor(MODULES, watchPlatform()),
          groups: PALETTE_GROUPS,
          sizes: BLOCK_SIZES.map(function(size) {
            return { key: size.key, wide: size.w === GRID_COLS };
          }),
          thumbFor: function(value, key) {
            return thumbFor(THUMBS, MODULES, value, key);
          },
          onPick: function(module, key, event) {
            engine.startDragFromPalette(module, key, event);
          }
        });
        root.querySelector(".lb-btn-clear").addEventListener("click", function() {
          replaceAll([]);
        });
        if (undoBtn) {
          undoBtn.addEventListener("click", function() {
            if (undoBlocks && canUndo()) {
              blocks = undoBlocks;
              undoBlocks = null;
              render();
            }
          });
        }
        const presets = ROUND ? ROUND_PRESETS : LAYOUT_PRESETS;
        const presetBtns = root.querySelectorAll(".lb-preset");
        for (let i = 0; i < presetBtns.length; i++) {
          presetBtns[i].addEventListener("click", function(e) {
            const id = e.target.getAttribute("data-preset") || "";
            if (presets[id]) {
              replaceAll(parseLayoutString(presets[id]));
            }
          });
        }
        if (modesHost) {
          modes = buildModesBar(modesHost, library, {
            getCurrent: function() {
              return serializeLayout(blocks);
            },
            onSelect: function(layout) {
              undoBlocks = null;
              blocks = parseLayoutString(layout);
              render();
            },
            onAssign: function() {
              publish();
            },
            save
          });
        }
        const overlay = createOverlayHost("lb-overlay", "lb-panel", true);
        const ioBtn = root.querySelector(".lb-btn-io");
        if (ioBtn) {
          ioBtn.addEventListener("click", function() {
            const panel = overlay.open();
            buildIoPanel(panel, {
              title: "Import / Export Layout",
              css: { title: "lb-title", textarea: "lb-io-textarea", buttons: "lb-io-btns", button: "lb-io-btn" },
              value: serializeLayout(blocks),
              copyResetMs: 2e3,
              onApply: function(text) {
                const parsed = parseLayoutString(text);
                if (parsed.length === 0 && text.trim() !== "" && text.trim() !== EMPTY_LAYOUT) {
                  showImportNote(panel, "lb-io-note", "lb-io-btns", "No panels found in that text, so your layout is unchanged.");
                  return;
                }
                replaceAll(parsed);
                overlay.close();
              }
            });
          });
        }
        root._lbSet = function(value) {
          library.layouts[library.day] = value || EMPTY_LAYOUT;
          undoBlocks = null;
          if (selected() === library.day) {
            blocks = parseLayoutString(library.layouts[library.day]);
            render();
          } else {
            publish();
          }
        };
        root._lbGet = function() {
          return library.layouts[library.day] || EMPTY_LAYOUT;
        };
        blocks = parseLayoutString(library.layouts[library.day]);
        render();
        if (!loaded) {
          setTimeout(function() {
            if (!storePresent()) {
              return;
            }
            const saved = readLibrary();
            if (saved.layouts.some(function(layout) {
              return layout !== EMPTY_LAYOUT;
            })) {
              library.layouts = saved.layouts;
              library.day = saved.day;
              library.night = saved.night;
              library.quiet = saved.quiet;
              undoBlocks = null;
              blocks = parseLayoutString(library.layouts[library.day]);
              if (modes) {
                modes.refresh();
              }
            }
            loaded = true;
            render();
          }, 0);
        }
      }
      var init_init = __esm({
        "gridlock/src/pkjs/clay/builder/ts/layout/init.ts"() {
          init_geometry();
          init_round();
          init_codec();
          init_presets();
          init_visuals();
          init_drag2();
          init_palette_groups();
          init_plugin_panels();
          init_watch();
          init_palette();
          init_plugin_warnings();
          init_overlay();
          init_io_panel();
          init_import_note();
          init_modes();
        }
      });

      // core/pkjs/clay/builder/component-entry.js
      var require_component_entry = __commonJS({
        "core/pkjs/clay/builder/component-entry.js"(exports, module) {
          init_thumbs();
          init_overlay();
          init_io_panel();
          init_wire();
          init_geometry();
          init_codec();
          init_presets();
          init_visuals();
          init_drag2();
          init_palette();
          init_modes();
          init_init();
          module.exports = (init_init(), __toCommonJS(init_exports));
        }
      });
      return require_component_entry();
    })();

    __clayComponent.init.call(this);
  }
};
