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

  template: "<div class=\"component lb\">  <p class=\"lb-desc\">Tap a layout to edit it below. Switching layouts keeps your changes, and saving the page sends them to the watch.</p>  <div class=\"lb-list\"></div>  <div class=\"lb-roles\"></div>  <p class=\"lb-editing\"></p>  <div class=\"lb-theme\"></div>  <p class=\"lb-desc lb-help\"></p>  <p class=\"lb-lbl\">Start from</p>  <div class=\"lb-starters\"></div>  <div class=\"lb-tools\">    <button type=\"button\" class=\"lb-btn lb-btn-undo\" disabled>Undo</button>    <button type=\"button\" class=\"lb-btn lb-btn-io\">Import / Export</button>    <button type=\"button\" class=\"lb-btn lb-btn-clear\">Clear</button>  </div>  <div class=\"lb-watch\">    <div class=\"lb-grid\"></div>  </div>  <div class=\"lb-palette-container\"></div>  <input type=\"hidden\" class=\"lb-value\"></div>",

  style: ".lb{--pf-palette-gutter:0px;user-select:none}.lb-desc{margin:0 0 14px;font-size:14px;line-height:1.5}.lb-lbl{margin:0 0 6px}.lb-list{margin-bottom:8px}.lb-row{display:flex;flex-wrap:wrap;align-items:stretch;margin-bottom:8px;border:1px solid transparent;background:var(--mo-inset)}.lb-row.open{border-color:var(--mo-accent)}.lb-row-main{flex:1;display:flex;align-items:center;gap:12px;min-width:0 !important;margin:0 !important;padding:10px !important;border:0;border-radius:0;text-align:left}.lb-row-more{flex:none;min-width:0 !important;margin:0 !important;padding:0 16px !important;border:0;border-radius:0;font-size:22px}.lb-row-words{min-width:0}.lb-row-name{font-size:16px;font-weight:600;line-height:1.35;overflow-wrap:anywhere}.lb-row-about{font-size:14px;line-height:1.4}.lb-row-jobs{font-weight:600}.lb-row-pic{position:relative;flex:none;width:60px;height:64px;overflow:hidden;background:#000}.lb-pic{position:absolute;left:0;top:0;transform:scale(0.26);transform-origin:0 0}.lb-pic-block{overflow:hidden}.lb-square .lb-row-pic{height:68px}.lb-square .lb-pic{box-sizing:border-box;transform:scale(0.225)}.lb-round .lb-row-pic{width:64px;border-radius:50%}.lb-round .lb-pic{transform:scale(0.2462)}.lb-round .lb-pic-block{image-rendering:pixelated}.lb-row-tools{display:flex;gap:8px;width:100%;padding:0 10px 10px}.lb-row-tools input{flex:1;width:auto;min-width:0}.lb-row-add{display:block;width:100%;min-width:0 !important;margin:0 !important;padding:13px !important;border:1px dashed;border-radius:0;font-size:15px;line-height:1.3}.lb-pick.component{margin:0 -12px;padding:0}.lb-roles .lb-pick{border-bottom:1px solid var(--mo-line)}.lb-editing{margin:20px 0 0;font-size:17px;font-weight:700;line-height:1.35}.lb-starters,.lb-tools{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px}.lb-tools{margin-bottom:18px}.lb-btn{box-sizing:border-box;min-width:0 !important;margin:0 !important;padding:10px 8px !important;border:1px solid;border-radius:0;font-size:14px;line-height:1.3;text-align:center;white-space:nowrap}.lb-starters .lb-btn{width:calc((100% - 16px) / 3)}.lb-tools .lb-btn{flex:1 1 auto}.lb-watch{display:flex;justify-content:center}.lb-grid,.lb-pic{display:grid;grid-template-columns:repeat(4,52px);grid-template-rows:repeat(5,45px);gap:3px;padding:5px;background:#000}.lb-grid{position:relative;overflow:hidden}.lb-theme-0 .lb-grid,.lb-row-pic.lb-theme-0{filter:grayscale(1) brightness(1.35)}.lb-theme-3 .lb-grid,.lb-row-pic.lb-theme-3{filter:grayscale(1) brightness(1.35) invert(1)}.lb-round .lb-grid,.lb-round .lb-pic{width:260px;height:260px;box-sizing:border-box;grid-template-columns:repeat(2,var(--lb-left)) repeat(2,var(--lb-right));grid-template-rows:56px 42px var(--lb-middle) 42px 56px;gap:4px;padding:var(--lb-top) 0;border-radius:50%}.lb-cell{background:var(--mo-inset);border:1px dashed var(--mo-line);transition:background 0.12s;display:flex;align-items:center;justify-content:center;position:relative}.lb-cell.occupied{pointer-events:none;opacity:0}.lb-cell.selecting{background:var(--mo-accent-tint);border:1px solid var(--mo-accent)}.lb-cell.blocked{border-style:solid;cursor:not-allowed}.lb-cell.reel{background:#d8d8d8;border-color:#bbb}.lb-cell.pointer{background:#7a1f1f;border-color:#a33}.lb-block{display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:grab;text-align:center;padding:4px;overflow:hidden;position:relative;box-shadow:inset 0 0 0 1px rgba(255,255,255,0.1);touch-action:none}.lb-face .lb-cell.reel,.lb-face .lb-cell.pointer{background:none;border:0}.lb-round.lb-face .lb-grid,.lb-round.lb-face .lb-pic{image-rendering:pixelated}.lb-round.lb-face .lb-grid::after,.lb-round.lb-face .lb-pic::after{content:'';position:absolute;inset:0;background:inherit;-webkit-mask-image:radial-gradient(circle,transparent 124px,#000 124px);mask-image:radial-gradient(circle,transparent 124px,#000 124px);pointer-events:none}.lb-square .lb-grid{box-sizing:border-box}.lb-square .lb-block{box-shadow:none;padding:0}.lb-round .lb-block{box-shadow:none;padding:0;image-rendering:pixelated}.lb-block:active{transform:scale(0.96)}.lb-block-img{width:100%;height:100%;object-fit:contain;display:block}.lb-icon{font-size:20px;line-height:1}.lb-name{font-size:10px;font-weight:600;margin-top:2px;line-height:1.2}.lb-block.big .lb-icon{font-size:26px}.lb-block.big .lb-name{font-size:12px}.lb-ghost{position:fixed;pointer-events:none;z-index:99999;opacity:0.9;transform:translate(-50%,-50%);box-shadow:0 10px 25px rgba(0,0,0,0.6);display:flex;flex-direction:column;align-items:center;justify-content:center}.lb .pf-palette{margin-top:18px}.lb .pf-palette-sizes{gap:0;padding:4px 4px 0;background:var(--mo-inset)}.lb .pf-palette-size{min-width:0 !important;margin:0 !important;padding:8px 2px 10px !important;font-size:14px;line-height:1.3;text-transform:none;white-space:nowrap}.lb .pf-palette-box{border:0;padding:14px 10px}.lb .pf-palette-groups{gap:8px;margin-bottom:16px}.lb .pf-palette-group{gap:8px;padding:10px 11px !important;border:0;font-size:14px;line-height:1.3;text-transform:none}.lb .pf-palette-group-svg{width:18px;height:18px}.lb .pf-palette-tiles{gap:14px 10px}.lb .pf-palette-tile{min-height:0;padding:0;box-shadow:none}.lb .pf-palette-tile.narrow{width:calc((100% - 20px) / 3);max-width:104px}.lb .pf-palette-tile.wide{width:calc((100% - 10px) / 2)}.lb .pf-palette-tile-name{margin-top:6px;font-size:13px}.lb .pf-palette-status{border-top-color:var(--mo-line);font-family:inherit;font-size:14px;font-weight:500;letter-spacing:0;text-transform:none}.lb .pf-palette-all{padding:8px 12px !important;font-size:14px;line-height:1.3}.lb-overlay{position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(8,9,11,0.8);z-index:50000}.lb-panel{position:fixed;z-index:50001;background:var(--mo-card);border:1px solid var(--mo-line);padding:16px;box-sizing:border-box;box-shadow:0 20px 60px -20px rgba(0,0,0,0.9);width:320px;max-width:92vw;left:50%;top:50%;transform:translate(-50%,-50%);max-height:80vh;display:flex;flex-direction:column}.lb-title{font-size:17px;font-weight:700;color:var(--mo-ink);margin-bottom:12px}.lb-io-textarea{width:100%;height:110px;padding:10px;font-family:var(--mo-mono) !important;font-size:16px;border:1px solid var(--mo-line-control);margin-bottom:14px;resize:none;box-sizing:border-box;background:var(--mo-inset);color:var(--mo-ink)}.lb-io-note{font-size:14px;line-height:1.45;margin:-4px 0 14px}.lb-io-btns{display:flex;gap:8px;justify-content:flex-end}.lb-io-btn{padding:11px 12px !important;margin:0 !important;min-width:0 !important;flex:1;box-sizing:border-box;border:1px solid;border-radius:0;font-size:15px;line-height:1.3}.pf-palette{padding:0 var(--pf-palette-gutter,12px);margin-top:8px;width:100%;box-sizing:border-box}.pf-palette-sizes{display:flex;gap:4px;position:relative;z-index:1}.pf-palette-size{flex:1;min-width:0;padding:9px 4px;border:none;border-radius:0;font-size:10px;text-transform:uppercase;margin-bottom:-1px}.pf-palette-size-key{display:block;font-size:12px;font-weight:400}.pf-palette-groups{display:flex;flex-wrap:wrap;gap:3px;margin-bottom:10px}.pf-palette-groups[hidden]{display:none}.pf-palette-group{flex:1 1 auto;display:flex;align-items:center;justify-content:center;gap:4px;min-width:0 !important;margin:0 !important;padding:5px 6px 3px !important;border:none;border-bottom:2px solid;border-radius:0;font-size:9px;text-transform:uppercase}.pf-palette-group-icon{font-size:12px;line-height:1}.pf-palette-group-svg{display:block;width:1.2em;height:1.2em}.pf-palette-group-name{white-space:nowrap}.pf-palette-box{background:var(--pf-palette-panel,transparent);border-radius:0;padding:10px 8px;border:1px solid var(--pf-palette-line,rgba(128,128,128,0.4))}.pf-palette-status{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;padding-top:8px;border-top:1px solid var(--pf-palette-line,rgba(128,128,128,0.4));font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;font-family:ui-monospace,'Cascadia Mono',Menlo,Consolas,monospace}.pf-palette-all{flex-shrink:0;min-width:0 !important;margin:0 !important;padding:4px 8px !important;border:1px solid;border-radius:0;font:inherit}.pf-palette-tiles{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}.pf-palette-tile{min-height:42px;flex-shrink:0;box-sizing:border-box;padding:2px;border-radius:0;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:grab;touch-action:none;position:relative;box-shadow:inset 0 0 0 1px rgba(255,255,255,0.1);transition:opacity 0.2s}.pf-palette-tile.narrow{width:calc((100% - 24px) / 4);max-width:94px}.pf-palette-tile.wide{width:calc((100% - 8px) / 2);max-width:192px}.pf-palette-tile:active{opacity:0.7}.pf-palette-tile.placed{opacity:0.3;pointer-events:none}.pf-palette-icon{font-size:20px;line-height:1;color:#fff}.pf-palette-shot{width:100%;height:auto;display:block}.pf-palette-tile-face{width:100%;min-height:38px;display:flex;align-items:center;justify-content:center}.pf-palette-tile-name{width:100%;margin-top:4px;font-size:12px;line-height:1.25;text-align:center;overflow-wrap:anywhere}",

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

      // core/pkjs/clay/builder/ts/layout/grid.ts
      var grid_exports = {};
      __export(grid_exports, {
        GRID_COLS: () => GRID_COLS,
        GRID_ROWS: () => GRID_ROWS,
        occupancyGrid: () => occupancyGrid,
        sizeKey: () => sizeKey
      });
      function sizeKey(w, h) {
        return h + "x" + w;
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
      var GRID_ROWS, GRID_COLS;
      var init_grid = __esm({
        "core/pkjs/clay/builder/ts/layout/grid.ts"() {
          GRID_ROWS = 5;
          GRID_COLS = 4;
        }
      });

      // core/pkjs/clay/builder/ts/layout/round.ts
      var round_exports = {};
      __export(round_exports, {
        addRoundPictures: () => addRoundPictures,
        fillRoundVisual: () => fillRoundVisual,
        pictureAt: () => pictureAt,
        roundCellAt: () => roundCellAt,
        roundGrid: () => roundGrid,
        roundSize: () => roundSize
      });
      function roundGrid(face) {
        return {
          top: WATCH / 2 - face.ring,
          middle: face.ring * 2 - (END_ROW + SIDE_ROW + GAP * 2) * 2,
          left: WATCH / 2 - face.inner
        };
      }
      function rowHeight(grid, row) {
        if (row === MIDDLE_ROW) {
          return grid.middle;
        }
        return row === 0 || row === GRID_ROWS - 1 ? END_ROW : SIDE_ROW;
      }
      function panelHeight(grid, row, h) {
        return h === 1 ? rowHeight(grid, row) : rowHeight(grid, row) + GAP + rowHeight(grid, row + 1);
      }
      function roundCellAt(grid, x, y) {
        let r = 0;
        let next = grid.top + rowHeight(grid, 0) + GAP;
        while (r < GRID_ROWS - 1 && y >= next) {
          r++;
          next += rowHeight(grid, r) + GAP;
        }
        const c = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(x / (WATCH / GRID_COLS))));
        return { r, c };
      }
      function roundSize(grid, row, w, h) {
        return { width: w === GRID_COLS ? WATCH : grid.left, height: panelHeight(grid, row, h) };
      }
      function pictureAt(grid, strip, row, col, w, h) {
        const corner = strip.split(",").map(Number);
        let y = corner[1];
        for (let above = 0; above < row; above++) {
          y += panelHeight(grid, above, h);
        }
        return { x: corner[0] + (w < GRID_COLS && col >= GRID_COLS / 2 ? grid.left + GAP : 0), y };
      }
      function addRoundPictures(root, grid, panels) {
        const style = document.createElement("style");
        style.textContent = ".lb-round-pic,.lb-round.lb-face .lb-grid,.lb-round.lb-face .lb-pic{background:#000 url(" + panels.image + ") no-repeat;background-size:" + panels.width + "px " + panels.height + "px}";
        if (panels.face) {
          const corner = panels.face.split(",").map(Number);
          style.textContent += ".lb-round.lb-face .lb-grid,.lb-round.lb-face .lb-pic{background-position:" + -corner[0] + "px " + -corner[1] + "px}";
          root.classList.add("lb-face");
        }
        root.appendChild(style);
        root.classList.add("lb-round");
        root.style.setProperty("--lb-top", grid.top + "px");
        root.style.setProperty("--lb-middle", grid.middle + "px");
        root.style.setProperty("--lb-left", (grid.left - GAP) / 2 + "px");
        root.style.setProperty("--lb-right", (WATCH - grid.left - GAP * 2) / 2 + "px");
      }
      function fillRoundVisual(el, grid, strip, spot) {
        const corner = pictureAt(grid, strip, spot.row, spot.col, spot.w, spot.h);
        el.classList.add("lb-round-pic");
        el.style.backgroundPosition = -corner.x + "px " + -corner.y + "px";
      }
      var END_ROW, SIDE_ROW, GAP, WATCH, MIDDLE_ROW;
      var init_round = __esm({
        "core/pkjs/clay/builder/ts/layout/round.ts"() {
          init_grid();
          END_ROW = 56;
          SIDE_ROW = 42;
          GAP = 4;
          WATCH = 260;
          MIDDLE_ROW = 2;
        }
      });

      // core/pkjs/clay/builder/ts/layout/wire.ts
      var wire_exports = {};
      __export(wire_exports, {
        EMPTY_LAYOUT: () => EMPTY_LAYOUT,
        serializeLayout: () => serializeLayout
      });
      function serializeLayout(blocks) {
        const sorted = blocks.slice().sort(function(a, b) {
          return a.row - b.row || a.col - b.col;
        });
        const out = sorted.map(function(block) {
          return [block.module, block.row, block.col, block.w, block.h].join(",");
        });
        return out.join(";") || EMPTY_LAYOUT;
      }
      var EMPTY_LAYOUT;
      var init_wire = __esm({
        "core/pkjs/clay/builder/ts/layout/wire.ts"() {
          EMPTY_LAYOUT = "0";
        }
      });

      // sidereel/src/pkjs/clay/builder/ts/layout/geometry.ts
      var geometry_exports = {};
      __export(geometry_exports, {
        BLOCK_COL: () => BLOCK_COL,
        BLOCK_SIZES: () => BLOCK_SIZES,
        POINTER_ROW: () => POINTER_ROW,
        REEL_COL: () => REEL_COL,
        canPlace: () => canPlace,
        isBlocked: () => isBlocked,
        snapDrop: () => snapDrop,
        spansPointer: () => spansPointer
      });
      function isBlocked(row, col) {
        return col >= REEL_COL || row === POINTER_ROW;
      }
      function canPlace(blocks, row, col, w, h, ignoreIdx) {
        if (row < 0 || col < 0 || row + h > GRID_ROWS || col + w > GRID_COLS) {
          return false;
        }
        if (col !== BLOCK_COL) {
          return false;
        }
        const grid = occupancyGrid(blocks);
        for (let r = row; r < row + h; r++) {
          for (let c = col; c < col + w; c++) {
            if (isBlocked(r, c)) {
              return false;
            }
            if (grid[r][c] !== null && grid[r][c] !== ignoreIdx) {
              return false;
            }
          }
        }
        return true;
      }
      function snapDrop(target, w, h) {
        let row = target.r;
        if (row + h > GRID_ROWS) {
          row = GRID_ROWS - h;
        }
        while (row >= 0 && row + h <= GRID_ROWS && spansPointer(row, h)) {
          row = target.r < POINTER_ROW ? row - 1 : row + 1;
        }
        if (row < 0) {
          row = 0;
        }
        if (row + h > GRID_ROWS) {
          row = GRID_ROWS - h;
        }
        return { row, col: BLOCK_COL };
      }
      function spansPointer(row, h) {
        return row <= POINTER_ROW && row + h > POINTER_ROW;
      }
      var BLOCK_COL, POINTER_ROW, REEL_COL, BLOCK_SIZES;
      var init_geometry = __esm({
        "sidereel/src/pkjs/clay/builder/ts/layout/geometry.ts"() {
          init_grid();
          BLOCK_COL = 0;
          POINTER_ROW = 2;
          REEL_COL = 2;
          BLOCK_SIZES = [
            { w: 2, h: 1, label: "Small", key: "1x2" },
            { w: 2, h: 2, label: "Big", key: "2x2" }
          ];
        }
      });

      // sidereel/src/pkjs/clay/builder/ts/layout/codec.ts
      var codec_exports = {};
      __export(codec_exports, {
        parseLayoutString: () => parseLayoutString
      });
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
          const w = 2;
          const h = parseInt(parts[4], 10) >= 2 ? 2 : 1;
          let row = parseInt(parts[1], 10) || 0;
          if (row < 0) {
            row = 0;
          }
          if (row + h > GRID_ROWS) {
            row = GRID_ROWS - h;
          }
          if (spansPointer(row, h)) {
            row = row < POINTER_ROW ? POINTER_ROW - h : POINTER_ROW + 1;
          }
          if (row < 0) {
            row = 0;
          }
          if (row + h > GRID_ROWS) {
            row = GRID_ROWS - h;
          }
          blocks.push({ module, row, col: BLOCK_COL, w, h });
        }
        return blocks;
      }
      var init_codec = __esm({
        "sidereel/src/pkjs/clay/builder/ts/layout/codec.ts"() {
          init_grid();
          init_geometry();
        }
      });

      // sidereel/src/data/layout-presets.json
      var layout_presets_default;
      var init_layout_presets = __esm({
        "sidereel/src/data/layout-presets.json"() {
          layout_presets_default = {
            default: "2,0,0,2,1;17,1,0,2,1;3,3,0,2,2",
            "1": "32,0,0,2,2;39,3,0,2,2",
            "2": "3,0,0,2,2;15,3,0,2,2",
            "3": "28,0,0,2,2;33,3,0,2,2",
            "4": "6,0,0,2,1;9,1,0,2,1;8,3,0,2,2"
          };
        }
      });

      // sidereel/src/data/layout-presets-round.json
      var layout_presets_round_default;
      var init_layout_presets_round = __esm({
        "sidereel/src/data/layout-presets-round.json"() {
          layout_presets_round_default = {
            default: "2,0,0,2,1;17,1,0,2,1;3,3,0,2,2",
            "1": "8,0,0,2,2;39,3,0,2,2",
            "2": "3,0,0,2,2;15,3,0,2,2",
            "3": "28,0,0,2,2;33,3,0,2,2",
            "4": "6,0,0,2,1;9,1,0,2,1;8,3,0,2,2"
          };
        }
      });

      // sidereel/src/pkjs/clay/builder/ts/layout/presets.ts
      var presets_exports = {};
      __export(presets_exports, {
        LAYOUT_PRESETS: () => LAYOUT_PRESETS,
        ROUND_PRESETS: () => ROUND_PRESETS,
        STARTERS: () => STARTERS
      });
      var LAYOUT_PRESETS, ROUND_PRESETS, STARTERS;
      var init_presets = __esm({
        "sidereel/src/pkjs/clay/builder/ts/layout/presets.ts"() {
          init_layout_presets();
          init_layout_presets_round();
          LAYOUT_PRESETS = layout_presets_default;
          ROUND_PRESETS = layout_presets_round_default;
          STARTERS = [
            { id: "default", name: "Default" },
            { id: "1", name: "Health" },
            { id: "2", name: "Weather" },
            { id: "3", name: "Solar" },
            { id: "4", name: "Activity" }
          ];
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
      function edgeScroll(y, height, area) {
        const step = (depth) => Math.ceil(Math.min(1, depth / SCROLL_EDGE) * SCROLL_STEP_MAX);
        if (y < SCROLL_EDGE && area.top < 0) {
          return Math.max(Math.floor(area.top), -step(SCROLL_EDGE - y));
        }
        if (y > height - SCROLL_EDGE && area.bottom > height) {
          return Math.min(Math.ceil(area.bottom - height), step(y - (height - SCROLL_EDGE)));
        }
        return 0;
      }
      function createDrag(spec, doc = document) {
        const threshold = spec.threshold === void 0 ? DEFAULT_THRESHOLD : spec.threshold;
        let armed = null;
        let active = null;
        let owner;
        let at = { x: 0, y: 0 };
        let pressed = { x: 0, y: 0 };
        let travelled = false;
        let scrolling = null;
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
        function press(event) {
          owner = event.pointerId;
          pressed = { x: event.clientX, y: event.clientY };
          travelled = false;
        }
        function isPastTap(x, y) {
          return Math.abs(x - pressed.x) > threshold || Math.abs(y - pressed.y) > threshold;
        }
        function begin(payload, x, y) {
          const ghost = spec.ghost(payload);
          doc.body.appendChild(ghost);
          active = { payload, ghost };
          place(ghost, x, y);
          track(x, y);
        }
        function stopScroll() {
          if (scrolling !== null) {
            clearInterval(scrolling);
            scrolling = null;
          }
        }
        function scrollStep() {
          const view = doc.defaultView;
          return view && spec.area ? edgeScroll(at.y, view.innerHeight, spec.area.getBoundingClientRect()) : 0;
        }
        function scrollAtEdge() {
          if (!travelled || scrollStep() === 0) {
            stopScroll();
            return;
          }
          if (scrolling === null) {
            scrolling = setInterval(() => {
              doc.defaultView.scrollBy(0, scrollStep());
              track(at.x, at.y);
            }, SCROLL_TICK_MS);
          }
        }
        function track(x, y) {
          if (!active) {
            return;
          }
          at = { x, y };
          place(active.ghost, x, y);
          const target = spec.hitTest(x, y);
          const allowed = target !== null && spec.allows(active.payload, target);
          spec.highlight(active.payload, target, allowed);
          scrollAtEdge();
        }
        function end() {
          stopScroll();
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
            if (isPastTap(event.clientX, event.clientY)) {
              const payload = armed.payload;
              armed = null;
              if (spec.lift) {
                spec.lift(payload);
              }
              begin(payload, event.clientX, event.clientY);
            }
          }
          if (active) {
            travelled = travelled || isPastTap(event.clientX, event.clientY);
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
            press(event);
            begin(payload, event.clientX, event.clientY);
            event.preventDefault();
          },
          arm(payload, event) {
            abandon();
            press(event);
            armed = { payload };
            event.preventDefault();
          }
        };
      }
      var DEFAULT_THRESHOLD, SCROLL_EDGE, SCROLL_TICK_MS, SCROLL_STEP_MAX;
      var init_drag = __esm({
        "paf/ts/clay/builder/ts/drag.ts"() {
          DEFAULT_THRESHOLD = 10;
          SCROLL_EDGE = 80;
          SCROLL_TICK_MS = 16;
          SCROLL_STEP_MAX = 16;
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
          const c = Math.max(0, Math.min(GRID_COLS - 1, Math.floor((localX - 5) / 55)));
          const r = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor((localY - 5) / 48)));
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
          area: env.gridEl,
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
              env.thumbFor(dragged.value, sizeKey(dragged.w, dragged.h)),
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
          init_grid();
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
          const face = env.showNames ? document.createElement("div") : tile;
          tile.className = "pf-palette-tile " + (activeWide ? "wide" : "narrow");
          tile.dataset.value = String(module.value);
          tile.title = module.label;
          if (shot) {
            const img = document.createElement("img");
            face.style.background = "#000";
            img.className = "pf-palette-shot";
            img.src = shot;
            img.alt = module.label;
            face.appendChild(img);
          } else {
            const icon = document.createElement("div");
            face.style.background = module.color;
            icon.className = "pf-palette-icon";
            icon.textContent = module.icon;
            face.appendChild(icon);
          }
          if (env.showNames) {
            const name = document.createElement("div");
            face.className = "pf-palette-tile-face";
            name.className = "pf-palette-tile-name";
            name.textContent = module.label;
            tile.appendChild(face);
            tile.appendChild(name);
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
          const look = group || env.allIcon || { icon: ALL_ICON };
          tab.type = "button";
          tab.className = "pf-palette-group";
          tab.title = group ? group.name : "Every panel";
          tab.setAttribute("aria-pressed", String(pressed));
          icon.className = "pf-palette-group-icon";
          const svg = look.iconSvg ? parseIcon(look.iconSvg) : null;
          if (svg) {
            if (!pressed && look.iconColor) {
              svg.style.color = look.iconColor;
            }
            icon.appendChild(svg);
          } else {
            icon.textContent = look.icon;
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
          tab.textContent = size.label || size.key;
          if (size.label) {
            const key = document.createElement("small");
            key.className = "pf-palette-size-key";
            key.textContent = size.key;
            tab.appendChild(key);
          }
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
      var OTHER_GROUP, ALL, ALL_ICON, SVG_NS, CUT_FRAMES_MAX;
      var init_palette = __esm({
        "paf/ts/clay/builder/ts/shared/palette.ts"() {
          OTHER_GROUP = { name: "Other", icon: "\xB7" };
          ALL = "All";
          ALL_ICON = "\u25A6";
          SVG_NS = "http://www.w3.org/2000/svg";
          CUT_FRAMES_MAX = 60;
        }
      });

      // core/pkjs/clay/builder/ts/layout/library.ts
      var library_exports = {};
      __export(library_exports, {
        LAYOUT_COUNT: () => LAYOUT_COUNT,
        NAME_MAX: () => NAME_MAX,
        ROLE_NONE: () => ROLE_NONE,
        THEMES: () => THEMES,
        THEME_DAY: () => THEME_DAY,
        THEME_UNKNOWN: () => THEME_UNKNOWN,
        cleanName: () => cleanName,
        freePlace: () => freePlace,
        inUse: () => inUse,
        nameOf: () => nameOf,
        readLibrary: () => readLibrary,
        removeLayout: () => removeLayout,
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
      function themeOr(value, fallback) {
        const theme = typeof value === "number" ? value : parseInt(String(value), 10);
        return !isNaN(theme) && theme >= 0 && theme < THEMES.length ? theme : fallback;
      }
      function cleanName(name) {
        return name.trim().slice(0, NAME_MAX).trim();
      }
      function nameOf(library, index) {
        return library.names[index] || "Layout " + (index + 1);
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
        const names = [];
        const themes = [];
        for (let i = 0; i < LAYOUT_COUNT; i++) {
          const value = raw.layouts && raw.layouts[i];
          const name = raw.names && raw.names[i];
          layouts.push(typeof value === "string" && value ? value : EMPTY_LAYOUT);
          names.push(typeof name === "string" ? cleanName(name) : "");
          themes.push(themeOr(raw.themes && raw.themes[i], THEME_UNKNOWN));
        }
        return {
          layouts,
          names,
          themes,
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
      function seedLibrary(library, watch) {
        const dayTheme = themeOr(watch.dayTheme, 0);
        const seeded = {
          layouts: library.layouts.slice(),
          names: library.names.slice(),
          themes: library.themes.slice(),
          day: library.day,
          night: library.night,
          quiet: library.quiet
        };
        const untouched = library.layouts.every(function(layout) {
          return layout === EMPTY_LAYOUT;
        });
        if (untouched && (isLayout(watch.day) || isLayout(watch.night) || isLayout(watch.quiet))) {
          let next = 0;
          const add = function(layout, theme) {
            seeded.layouts[next] = layout;
            seeded.themes[next] = theme;
            return next++;
          };
          seeded.day = add(isLayout(watch.day) ? watch.day : EMPTY_LAYOUT, dayTheme);
          if (isLayout(watch.night)) {
            seeded.night = add(watch.night, themeOr(watch.nightTheme, dayTheme));
          }
          if (isLayout(watch.quiet)) {
            seeded.quiet = add(watch.quiet, themeOr(watch.quietTheme, dayTheme));
          }
        }
        seeded.themes = seeded.themes.map(function(theme) {
          return theme === THEME_UNKNOWN ? dayTheme : theme;
        });
        return seeded;
      }
      function isLayout(layout) {
        return Boolean(layout) && layout !== EMPTY_LAYOUT;
      }
      function inUse(library, index) {
        return isLayout(library.layouts[index]) || library.names[index] !== "" || library.day === index || library.night === index || library.quiet === index;
      }
      function freePlace(library, keep) {
        for (let index = 0; index < LAYOUT_COUNT; index++) {
          if (index !== keep && !inUse(library, index)) {
            return index;
          }
        }
        return ROLE_NONE;
      }
      function removeLayout(library, index) {
        if (library.day === index) {
          return;
        }
        library.layouts[index] = EMPTY_LAYOUT;
        library.names[index] = "";
        library.night = library.night === index ? ROLE_NONE : library.night;
        library.quiet = library.quiet === index ? ROLE_NONE : library.quiet;
      }
      var LAYOUT_COUNT, ROLE_NONE, NAME_MAX, THEME_UNKNOWN, THEME_DAY, THEMES;
      var init_library = __esm({
        "core/pkjs/clay/builder/ts/layout/library.ts"() {
          init_wire();
          LAYOUT_COUNT = 5;
          ROLE_NONE = -1;
          NAME_MAX = 20;
          THEME_UNKNOWN = -1;
          THEME_DAY = 31;
          THEMES = [
            { value: 0, name: "Mono (White on Black)" },
            { value: 3, name: "Mono (Black on White)" },
            { value: 1, name: "Vibrant" },
            { value: 2, name: "Custom" }
          ];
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

      // core/pkjs/clay/builder/ts/layout/layout-list.ts
      var layout_list_exports = {};
      __export(layout_list_exports, {
        buildLayoutList: () => buildLayoutList
      });
      function button(className, text, onClick) {
        const el = document.createElement("button");
        el.type = "button";
        el.className = className;
        el.textContent = text;
        el.addEventListener("click", onClick);
        return el;
      }
      function pickRow(name, className, onPick) {
        const row = document.createElement("div");
        const label = document.createElement("label");
        const caption = document.createElement("span");
        const value = document.createElement("span");
        const select = document.createElement("select");
        row.className = "component component-select lb-pick";
        label.className = "tap-highlight";
        caption.className = "label";
        caption.textContent = name;
        value.className = "value";
        select.className = className;
        label.appendChild(caption);
        label.appendChild(value);
        label.appendChild(select);
        row.appendChild(label);
        select.addEventListener("change", function() {
          onPick(parseInt(select.value, 10));
        });
        return {
          row,
          fill: function(options, chosen) {
            select.innerHTML = "";
            options.forEach(function(entry) {
              const option = document.createElement("option");
              option.value = String(entry.value);
              option.textContent = entry.name;
              select.appendChild(option);
              if (entry.value === chosen) {
                value.textContent = entry.name;
              }
            });
            select.value = String(chosen);
          }
        };
      }
      function buildLayoutList(root, library, opts) {
        const rowsEl = root.querySelector(".lb-list");
        const rolesEl = root.querySelector(".lb-roles");
        const editingEl = root.querySelector(".lb-editing");
        const themeEl = root.querySelector(".lb-theme");
        let selected = library.day;
        let openTools = ROLE_NONE;
        let removing = false;
        let pictures = [];
        function keep() {
          library.layouts[selected] = opts.getCurrent();
        }
        function open(index) {
          if (index !== selected) {
            keep();
            selected = index;
            opts.onOpen();
          }
        }
        function toggleTools(index) {
          openTools = openTools === index ? ROLE_NONE : index;
          removing = false;
          redraw();
        }
        function add() {
          const place = freePlace(library, selected);
          if (place !== ROLE_NONE) {
            library.themes[place] = library.themes[selected];
            openTools = ROLE_NONE;
            open(place);
            redraw();
          }
        }
        function copy(index) {
          keep();
          const place = freePlace(library, selected);
          if (place !== ROLE_NONE) {
            library.layouts[place] = library.layouts[index];
            library.themes[place] = library.themes[index];
            library.names[place] = cleanName(nameOf(library, index).slice(0, NAME_MAX - 5) + " Copy");
            openTools = ROLE_NONE;
            open(place);
            redraw();
          }
        }
        function remove(index) {
          if (!removing) {
            removing = true;
            redraw();
            return;
          }
          removeLayout(library, index);
          openTools = ROLE_NONE;
          removing = false;
          if (selected === index) {
            selected = library.day;
            opts.onOpen();
          }
          redraw();
          opts.onChange();
        }
        function jobsOf(index) {
          const jobs = [];
          if (library.day === index) {
            jobs.push("Day");
          }
          if (library.night === index) {
            jobs.push("Night");
          }
          if (library.quiet === index) {
            jobs.push("Quiet Time");
          }
          return jobs.join(", ");
        }
        function themeName(theme) {
          const match = THEMES.filter(function(entry) {
            return entry.value === theme;
          })[0];
          return match ? match.name : "";
        }
        function drawPicture(index) {
          const pic = pictures[index];
          if (pic) {
            pic.innerHTML = "";
            pic.className = "lb-row-pic lb-theme-" + library.themes[index];
            opts.drawPicture(pic, index === selected ? opts.getCurrent() : library.layouts[index]);
          }
        }
        function buildRow(index) {
          const row = document.createElement("div");
          const name = nameOf(library, index);
          const main = button("lb-row-main", "", function() {
            open(index);
            redraw();
          });
          const pic = document.createElement("div");
          const words = document.createElement("div");
          const title = document.createElement("div");
          const about = document.createElement("div");
          const jobs = jobsOf(index);
          row.className = "lb-row" + (index === selected ? " open" : "");
          main.setAttribute("aria-pressed", String(index === selected));
          pictures[index] = pic;
          words.className = "lb-row-words";
          title.className = "lb-row-name";
          title.textContent = name;
          about.className = "lb-row-about";
          about.textContent = themeName(library.themes[index]);
          if (jobs) {
            const tag = document.createElement("span");
            tag.className = "lb-row-jobs";
            tag.textContent = jobs;
            about.appendChild(document.createTextNode(" \xB7 "));
            about.appendChild(tag);
          }
          words.appendChild(title);
          words.appendChild(about);
          main.appendChild(pic);
          main.appendChild(words);
          row.appendChild(main);
          const more = button("lb-row-more", "\u22EE", function() {
            toggleTools(index);
          });
          more.setAttribute("aria-label", "Rename, copy, or remove " + name);
          more.setAttribute("aria-expanded", String(openTools === index));
          row.appendChild(more);
          if (openTools === index) {
            row.appendChild(buildTools(index));
          }
          return row;
        }
        function buildTools(index) {
          const tools = document.createElement("div");
          const name = document.createElement("input");
          tools.className = "lb-row-tools";
          name.type = "text";
          name.className = "lb-row-rename";
          name.maxLength = NAME_MAX;
          name.value = library.names[index];
          name.placeholder = "Layout " + (index + 1);
          name.setAttribute("aria-label", "Name");
          name.addEventListener("keydown", function(event) {
            if (event.key === "Enter") {
              event.preventDefault();
              name.blur();
            }
          });
          name.addEventListener("change", function() {
            library.names[index] = cleanName(name.value);
            const title = rowsEl.querySelector('.lb-row-name[data-index="' + index + '"]');
            if (title) {
              title.textContent = nameOf(library, index);
            }
            fillPickers();
            opts.onChange();
          });
          const copyButton = button("lb-btn", "Copy", function() {
            copy(index);
          });
          const removeButton = button("lb-btn lb-btn-remove", removing ? "Confirm Remove" : "Remove", function() {
            remove(index);
          });
          copyButton.disabled = freePlace(library, selected) === ROLE_NONE;
          removeButton.disabled = library.day === index;
          tools.appendChild(name);
          tools.appendChild(copyButton);
          tools.appendChild(removeButton);
          return tools;
        }
        function assign(role) {
          return function(value) {
            library[role] = value;
            redraw();
            opts.onChange();
          };
        }
        const quietWanted = document.querySelector(".gl-quiet") !== null;
        const dayPick = pickRow("Day Layout", "lb-role-day", assign("day"));
        const nightPick = pickRow("Night Layout", "lb-role-night", assign("night"));
        const quietPick = pickRow("Quiet Time Layout", "lb-role-quiet", assign("quiet"));
        const themePick = pickRow("Theme", "lb-theme-pick", function(value) {
          library.themes[selected] = value;
          redraw();
          opts.onChange();
        });
        const nightNote = document.createElement("div");
        const nightBadge = document.createElement("span");
        const nightWords = document.createElement("span");
        nightNote.className = "lb-night-note";
        nightNote.setAttribute("style", CALLOUT_BOX + " margin: 10px 0 12px;");
        nightBadge.setAttribute("style", CALLOUT_BADGE);
        nightBadge.textContent = "!";
        nightWords.textContent = "To use your Night layout, change Swap Day & Night Layouts from Never. It is below the grid.";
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
        rolesEl.appendChild(dayPick.row);
        rolesEl.appendChild(nightPick.row);
        rolesEl.appendChild(nightNote);
        if (quietWanted) {
          rolesEl.appendChild(quietPick.row);
        }
        themeEl.appendChild(themePick.row);
        function fillPickers() {
          const layouts = [];
          for (let index = 0; index < LAYOUT_COUNT; index++) {
            if (index === selected || inUse(library, index)) {
              layouts.push({ value: index, name: nameOf(library, index) });
            }
          }
          const orNone = [{ value: ROLE_NONE, name: "None" }].concat(layouts);
          dayPick.fill(layouts, library.day);
          nightPick.fill(orNone, library.night);
          quietPick.fill(orNone, library.quiet);
          themePick.fill(THEMES, library.themes[selected]);
          editingEl.textContent = "Editing " + nameOf(library, selected);
          updateNightNote();
        }
        function redraw() {
          rowsEl.innerHTML = "";
          pictures = [];
          for (let index = 0; index < LAYOUT_COUNT; index++) {
            if (index === selected || inUse(library, index)) {
              const row = buildRow(index);
              row.querySelector(".lb-row-name").dataset.index = String(index);
              rowsEl.appendChild(row);
              drawPicture(index);
            }
          }
          if (freePlace(library, selected) !== ROLE_NONE) {
            rowsEl.appendChild(button("lb-row-add", "+ Add a Layout", add));
          }
          fillPickers();
        }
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
          openDay: function() {
            selected = library.day;
            redraw();
          },
          redrawOpen: function() {
            drawPicture(selected);
          }
        };
      }
      var init_layout_list = __esm({
        "core/pkjs/clay/builder/ts/layout/layout-list.ts"() {
          init_library();
          init_callout_style();
        }
      });

      // core/pkjs/clay/builder/ts/layout/square.ts
      function px(length) {
        return length * SCALE + "px";
      }
      function squareCellAt(field, x, y) {
        let r = 0;
        let next = field.edge + field.row + GAP2;
        while (r < GRID_ROWS - 1 && y / SCALE >= next) {
          r++;
          next += (r === MIDDLE_ROW2 ? field.middle : field.row) + GAP2;
        }
        const half = field.edge + field.panel + GAP2;
        const across = x / SCALE;
        const c = across < half ? (across - field.edge) / (field.panel / 2) : GRID_COLS / 2 + (across - half) / ((WATCH_W - half) / 2);
        return { r, c: Math.max(0, Math.min(GRID_COLS - 1, Math.floor(c))) };
      }
      function squareSize(field, h) {
        return { width: px(field.panel), height: px(field.row * h + GAP2 * (h - 1)) };
      }
      function addSquareFace(root, field, picture) {
        const style = document.createElement("style");
        const left = px((field.panel - GAP2) / 2);
        const right = px((WATCH_W - field.edge - field.panel - GAP2 * 2) / 2);
        const row = px(field.row);
        style.textContent = ".lb-square .lb-grid,.lb-square .lb-pic{" + [
          "width:" + px(WATCH_W),
          "height:" + px(WATCH_H),
          "padding:" + px(field.edge) + " 0 0 " + px(field.edge),
          "gap:" + px(GAP2),
          "grid-template-columns:" + [left, left, right, right].join(" "),
          "grid-template-rows:" + [row, row, px(field.middle), row, row].join(" "),
          "background:#000 url(" + picture + ") 0 0/100% 100% no-repeat"
        ].join(";") + "}";
        root.appendChild(style);
        root.classList.add("lb-square", "lb-face");
      }
      var WATCH_W, WATCH_H, GAP2, SCALE, MIDDLE_ROW2;
      var init_square = __esm({
        "core/pkjs/clay/builder/ts/layout/square.ts"() {
          init_grid();
          WATCH_W = 200;
          WATCH_H = 228;
          GAP2 = 3;
          SCALE = 4 / 3;
          MIDDLE_ROW2 = 2;
        }
      });

      // core/pkjs/clay/builder/ts/layout/palette-groups.ts
      var GROUP_ICONS, PALETTE_GROUPS, ALL_ICON2;
      var init_palette_groups = __esm({
        "core/pkjs/clay/builder/ts/layout/palette-groups.ts"() {
          GROUP_ICONS = {
            "Clock": {
              icon: "\u23F0",
              iconColor: "#4cb4db",
              iconSvg: '<path fill="currentColor" fill-rule="evenodd" d="M2 2h20v20H2zM5 5v14h14V5z"/><path fill="currentColor" d="M10.6 7h2.8v4h3.6v2.8h-6.4z"/>'
            },
            "Date": {
              icon: "\u{1F4C5}",
              iconColor: "#6cb2ea",
              iconSvg: '<path fill="currentColor" d="M6 1h3v3h6V1h3v3h4v6H2V4h4z"/><path fill="currentColor" fill-rule="evenodd" d="M2 11.4h20V22H2zM4.8 14v5.4h14.4V14z"/><path fill="currentColor" d="M13.6 15.2h3.6v3h-3.6z"/>'
            },
            "Progress": {
              icon: "\u{1F4CA}",
              iconColor: "#4fc39a",
              iconSvg: '<path fill="currentColor" fill-rule="evenodd" d="M2 3h20v5H2zM15 4.6v1.8h5.4V4.6z"/><path fill="currentColor" fill-rule="evenodd" d="M2 9.5h20v5H2zM9 11.1v1.8h11.4v-1.8z"/><path fill="currentColor" fill-rule="evenodd" d="M2 16h20v5H2zM18.4 17.6v1.8h2v-1.8z"/>'
            },
            "Weather": {
              icon: "\u{1F324}",
              iconColor: "#97ecc0",
              iconSvg: '<path fill="currentColor" opacity=".65" d="M13 2h5v1.6h2V8.6h-2v1.6h-5V8.6h-2V3.6h2z"/><path fill="currentColor" stroke="var(--pf-icon-cut)" stroke-width="1.6" d="M7 8.2h6.6v2h2v2.2H20v2.2h2.4V20H20v2.2H4V20H1.6v-5.4H4v-2.2h1.2v-2.2H7z"/>'
            },
            "Sky": {
              icon: "\u{1F317}",
              iconColor: "#ffeeab",
              iconSvg: '<path fill="currentColor" d="M14.5 2.2A10 10 0 1 0 21.8 14.6A8.4 8.4 0 0 1 14.5 2.2z"/><path fill="currentColor" d="M18 3h2.2v2.2H18zM20.5 8.2H22v1.5h-1.5z"/>'
            },
            "Health": {
              icon: "\u2764\uFE0F",
              iconColor: "#ef7b85",
              iconSvg: '<path fill="currentColor" d="M4 3h5v2.2h6V3h5v2.2h2.2V12H20v2.4h-2.4v2.4h-2.4v2.4H13V21.6h-2v-2.4H8.8v-2.4H6.4v-2.4H4V12H1.8V5.2H4z"/><path fill="none" stroke="var(--pf-icon-cut)" stroke-width="2" d="M1.6 10.6h5.8l1.8-3.2 2.8 6.4 1.8-3.2h8.6"/>'
            },
            "Goals": {
              icon: "\u{1F3AF}",
              iconColor: "#b9e386",
              iconSvg: '<path fill="currentColor" fill-rule="evenodd" d="M2 2h20v20H2zM5 5v14h14V5z"/><path fill="currentColor" fill-rule="evenodd" d="M7.2 7.2h9.6v9.6H7.2zM10.4 10.4v3.2h3.2v-3.2z"/>'
            },
            "Calendar & Stocks": {
              icon: "\u{1F4C8}",
              iconColor: "#cf9ad4",
              iconSvg: '<path fill="currentColor" d="M2 15h4.6v7H2zM9.7 10.5h4.6V22H9.7zM17.4 6H22v16h-4.6z"/><path fill="currentColor" d="M2 9.8 8.6 3.8l3.4 2.8L16.6 2h-2.8V0H20v6.2h-2V3.6l-6 5.8-3.4-2.8L2 12.4z"/>'
            },
            "Status": {
              icon: "\u{1F50B}",
              iconColor: "#8ee391",
              iconSvg: '<path fill="currentColor" fill-rule="evenodd" d="M1 6h19v12H1zM3.6 8.6v6.8h13.8V8.6z"/><path fill="currentColor" d="M21.2 9.6H23v4.8h-1.8zM5 10h2.8v4H5zM8.9 10h2.8v4H8.9zM12.8 10h1.4v4h-1.4z"/>'
            }
          };
          PALETTE_GROUPS = Object.keys(GROUP_ICONS).map(function(name) {
            return Object.assign({ name }, GROUP_ICONS[name]);
          });
          ALL_ICON2 = {
            icon: "\u25A6",
            iconColor: "#c3c9d3",
            iconSvg: '<path fill="currentColor" d="M2 2h9.2v9.2H2zM12.8 2H22v3.8h-9.2zM12.8 7.4H22v3.8h-9.2zM2 12.8h20v3.8H2zM2 18.2h9.2V22H2zM12.8 18.2H22V22h-9.2z"/>'
          };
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
          init_library();
          init_wire();
          PANEL_KINDS = {
            "Phone Battery": "phone",
            "Battery Battery": "phone",
            "Now Playing": "music",
            "Weather": "weather",
            "Weather Now": "weather",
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
          sentence = subject + "a newer Pebble app, or its plugins enabled from its Apps list.";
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
          CHOSEN_KINDS = ["weather"];
          KIND_NEEDS = [
            ["phone", "the Phone plugin"],
            ["music", "a music plugin"],
            ["weather", "a weather plugin"],
            ["stocks", "a stock plugin"],
            ["crypto", "a crypto plugin"],
            ["calendar", "a calendar plugin"],
            ["readings", "the Preferences plugin"]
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

      // core/pkjs/clay/builder/ts/layout/builder.ts
      var builder_exports = {};
      __export(builder_exports, {
        buildLayoutEditor: () => buildLayoutEditor
      });
      function buildLayoutEditor(self, face) {
        const root = self.$element[0];
        const cfg = self.config || {};
        const rawModules = cfg.moduleOptions || [];
        const THUMBS = cfg.moduleThumbnails || {};
        const ROUND = cfg.roundPanels;
        const RING = roundGrid(face.round.ring);
        if (ROUND) {
          addRoundPictures(root, RING, ROUND);
        }
        const picture = cfg.squareFace;
        const SQUARE = !ROUND && picture ? face.square : void 0;
        if (SQUARE && picture) {
          addSquareFace(root, SQUARE, picture);
        }
        function watchCellAt() {
          if (ROUND) {
            return (x, y) => roundCellAt(RING, x, y);
          }
          return SQUARE ? (x, y) => squareCellAt(SQUARE, x, y) : void 0;
        }
        const hidden = root.querySelector(".lb-value");
        const gridEl = root.querySelector(".lb-grid");
        const paletteContainer = root.querySelector(".lb-palette-container");
        const warnings = createPluginWarnings({
          root,
          after: root.querySelector(".lb-watch"),
          panelKinds: PANEL_KINDS
        });
        root.querySelector(".lb-help").textContent = face.help;
        let blocks = [];
        function storeValue(selector) {
          const input = document.querySelector(selector);
          return input ? input.value : "";
        }
        function readWorn() {
          return {
            day: hidden.value,
            night: storeValue(".gl-night"),
            quiet: storeValue(".gl-quiet"),
            dayTheme: storeValue(".gl-theme"),
            nightTheme: storeValue(".gl-night-theme"),
            quietTheme: storeValue(".gl-quiet-theme")
          };
        }
        let worn = readWorn();
        const library = seedLibrary(readLibrary(), worn);
        function adopt(next) {
          Object.assign(library, next);
        }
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
          pushStore(".gl-theme", String(library.themes[library.day]));
          pushStore(".gl-night-theme", themeFor(library.night));
          pushStore(".gl-quiet-theme", themeFor(library.quiet));
          warnings.update(assignedLabels(library, face.parse, function(module) {
            return modInfo(MODULES, module).label;
          }));
        }
        function themeFor(index) {
          return String(index === ROLE_NONE ? THEME_DAY : library.themes[index]);
        }
        function pushAssigned(selector, index) {
          pushStore(selector, index === ROLE_NONE ? EMPTY_LAYOUT : library.layouts[index] || EMPTY_LAYOUT);
        }
        function pushStore(selector, value) {
          const input = document.querySelector(selector);
          if (input && input.value !== value) {
            input.value = value;
            input.dispatchEvent(new Event("change"));
          }
        }
        let list = null;
        function selected() {
          return list ? list.selected() : library.day;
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
        function drawBlock(el, b) {
          const key = sizeKey(b.w, b.h);
          const strip = stripFor(b.module, key);
          el.style.gridRow = b.row + 1 + " / span " + b.h;
          el.style.gridColumn = b.col + 1 + " / span " + b.w;
          if (strip) {
            fillRoundVisual(el, RING, strip, b);
          } else {
            fillBlockVisual(el, ROUND ? null : thumbFor(THUMBS, MODULES, b.module, key), modInfo(MODULES, b.module), b.w);
          }
        }
        function drawPicture(host, layout) {
          const pic = document.createElement("div");
          pic.className = "lb-pic";
          for (let r = 0; r < GRID_ROWS; r++) {
            for (let c = 0; c < GRID_COLS; c++) {
              const own = face.ownCell ? face.ownCell(r, c) : "";
              if (own) {
                const cell = document.createElement("div");
                cell.className = "lb-cell " + own;
                cell.style.gridRow = String(r + 1);
                cell.style.gridColumn = String(c + 1);
                pic.appendChild(cell);
              }
            }
          }
          face.parse(layout).forEach(function(b) {
            const el = document.createElement("div");
            el.className = "lb-pic-block";
            drawBlock(el, b);
            pic.appendChild(el);
          });
          host.appendChild(pic);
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
              const own = face.ownCell ? face.ownCell(r, c) : "";
              cell.className = "lb-cell" + (own && " blocked " + own) + (grid[r][c] !== null ? " occupied" : "");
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
              const el = document.createElement("div");
              el.className = "lb-block" + (b.h >= 2 ? " big" : "");
              drawBlock(el, b);
              el.addEventListener("pointerdown", function(e) {
                engine.armBlockDrag(idx, e);
              });
              gridEl.appendChild(el);
            })(i);
          }
          root.querySelector(".lb-watch").className = "lb-watch lb-theme-" + library.themes[selected()];
          if (list) {
            list.redrawOpen();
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
            canPlace: face.canPlace,
            snapDrop: face.snapDrop,
            cellAt: watchCellAt()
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
            if (SQUARE) {
              fillBlockVisual(ghost, thumbFor(THUMBS, MODULES, dragged.value, sizeKey(dragged.w, dragged.h)), modInfo(MODULES, dragged.value), dragged.w);
              Object.assign(ghost.style, squareSize(SQUARE, dragged.h));
              return true;
            }
            const strip = stripFor(dragged.value, sizeKey(dragged.w, dragged.h));
            if (!strip) {
              return false;
            }
            const spot = face.snapDrop({ r: 1, c: 2 }, dragged.w, dragged.h);
            const size = roundSize(RING, spot.row, dragged.w, dragged.h);
            fillRoundVisual(ghost, RING, strip, { row: spot.row, col: spot.col, w: dragged.w, h: dragged.h });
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
          sizes: face.sizes.map(function(size) {
            return { key: size.key, wide: size.w === GRID_COLS, label: size.label };
          }),
          allIcon: ALL_ICON2,
          showNames: true,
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
        const layouts = ROUND ? face.round.layouts : face.layouts;
        const startersHost = root.querySelector(".lb-starters");
        face.starters.forEach(function(starter) {
          const button2 = document.createElement("button");
          button2.type = "button";
          button2.className = "lb-btn lb-preset";
          button2.dataset.preset = starter.id;
          button2.textContent = starter.name;
          button2.addEventListener("click", function() {
            replaceAll(face.parse(layouts[starter.id]));
          });
          startersHost.appendChild(button2);
        });
        list = buildLayoutList(root, library, {
          getCurrent: function() {
            return serializeLayout(blocks);
          },
          drawPicture,
          onOpen: function() {
            undoBlocks = null;
            blocks = face.parse(library.layouts[selected()]);
            render();
          },
          // a theme changes how the grid looks as well as what is sent
          onChange: render
        });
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
                const parsed = face.parse(text);
                if (parsed.length === 0 && text.trim() !== "" && text.trim() !== EMPTY_LAYOUT) {
                  showImportNote(panel, "lb-io-note", "lb-io-btns", "That text has no layout in it, so yours has not changed.");
                  return;
                }
                replaceAll(parsed);
                overlay.close();
              }
            });
          });
        }
        root._lbSet = function(value) {
          const blank = library.layouts.every(function(layout) {
            return layout === EMPTY_LAYOUT;
          });
          if (blank) {
            worn.day = value || "";
            adopt(seedLibrary(library, worn));
          } else {
            library.layouts[library.day] = value || EMPTY_LAYOUT;
          }
          undoBlocks = null;
          if (blank || selected() === library.day) {
            showDay();
          } else {
            publish();
          }
        };
        function showDay() {
          blocks = face.parse(library.layouts[library.day]);
          if (list) {
            list.openDay();
          }
          render();
        }
        root._lbGet = function() {
          return library.layouts[library.day] || EMPTY_LAYOUT;
        };
        showDay();
        if (!loaded) {
          setTimeout(function() {
            if (!storePresent()) {
              return;
            }
            const saved = readLibrary();
            if (saved.layouts.some(function(layout) {
              return layout !== EMPTY_LAYOUT;
            })) {
              worn = readWorn();
              adopt(seedLibrary(saved, worn));
              undoBlocks = null;
            }
            loaded = true;
            showDay();
          }, 0);
        }
      }
      var init_builder = __esm({
        "core/pkjs/clay/builder/ts/layout/builder.ts"() {
          init_grid();
          init_round();
          init_square();
          init_visuals();
          init_drag2();
          init_wire();
          init_palette_groups();
          init_plugin_panels();
          init_watch();
          init_palette();
          init_plugin_warnings();
          init_overlay();
          init_io_panel();
          init_import_note();
          init_layout_list();
          init_library();
        }
      });

      // sidereel/src/pkjs/clay/builder/ts/layout/init.ts
      var init_exports = {};
      __export(init_exports, {
        init: () => init
      });
      function ownCell(row, col) {
        if (!isBlocked(row, col)) {
          return "";
        }
        return col >= REEL_COL ? "reel" : "pointer";
      }
      function init() {
        buildLayoutEditor(this, {
          help: "Vibrant colours each panel by what it shows and makes the pointer red. Custom uses your own colours from Appearance. Drag panels above or below the pointer. Drag a placed one to move it, or off the watch to remove it.",
          sizes: BLOCK_SIZES,
          starters: STARTERS,
          layouts: LAYOUT_PRESETS,
          round: { layouts: ROUND_PRESETS, ring: { ring: 123, inner: -2 } },
          square: { edge: 7, panel: 94, row: 40, middle: 42 },
          parse: parseLayoutString,
          canPlace,
          snapDrop,
          ownCell
        });
      }
      var init_init = __esm({
        "sidereel/src/pkjs/clay/builder/ts/layout/init.ts"() {
          init_geometry();
          init_codec();
          init_presets();
          init_builder();
        }
      });

      // core/pkjs/clay/builder/component-entry.js
      var require_component_entry = __commonJS({
        "core/pkjs/clay/builder/component-entry.js"(exports, module) {
          init_thumbs();
          init_overlay();
          init_io_panel();
          init_grid();
          init_round();
          init_wire();
          init_geometry();
          init_codec();
          init_presets();
          init_visuals();
          init_drag2();
          init_palette();
          init_library();
          init_layout_list();
          init_builder();
          init_init();
          module.exports = (init_init(), __toCommonJS(init_exports));
        }
      });
      return require_component_entry();
    })();

    __clayComponent.init.call(this);
  }
};
