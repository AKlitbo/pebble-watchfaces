// generated from core/pkjs/clay/builder/theme.manifest.ts by the Clay generator
// do not edit by hand: run `paf gen <face> clay` after changing the sources
/**
 * Clay custom component for per-module appearance: colours plus header and
 * border on/off toggles.
 *
 * Shows an "Edit Panel Colours and Headers" button. Tapping it opens a full screen
 * editor that lists every module with four colour swatches (accent, value,
 * icon, sub) and per size Header/Border toggles. Tapping a swatch opens the
 * 64 colour Pebble palette. A channel left alone stays mono (a striped
 * swatch). Colour All Panels opens the same palette for every panel at
 * once, and only the channels touched there change.
 *
 * The value it round trips is the APPEARANCE_CUSTOM_COLORS wire string the
 * watch parses. The sparse "~3" format is a colour section then "|" then a
 * flag section. A colour record is an id + four channels, a colour char is
 * one url-safe base64 symbol holding the palette index 0..63 or "." to leave
 * that channel mono. A flag record is an id + two packed flag chars. An id
 * is one symbol, and "~4" is the same but writes an id from 64 up as "!" and
 * one more symbol. "0" means nothing set. The colours apply under the
 * Custom theme, the header and border flags in every theme. The codec also
 * reads and migrates the two older formats, see ts/theme/codec.ts.
 *
 * IMPORTANT: initialize and the manipulator run inside the Clay config
 * webview, a separate JS context. They must be self contained, which is why
 * the generator inlines every piece below into one initialize.
 */
module.exports = {
  name: "themeBuilder",

  template: "<div class=\"component tb\">  <button type=\"button\" class=\"tb-edit-btn\">Edit Panel Colours and Headers</button>  <p class=\"tb-hint\">Each panel's colours for the Custom theme, and its header and border for every theme.</p>  <input type=\"hidden\" class=\"tb-value\"></div>",

  style: "body{background-color:var(--mo-page) !important;background-image:linear-gradient(rgba(255,255,255,0.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.05) 1px,transparent 1px);background-size:22px 22px;padding-top:0.7rem !important;padding-bottom:40px !important}.section{background:var(--mo-card) !important;border:2px solid var(--mo-line) !important;border-radius:0 !important;box-shadow:none !important}.component-heading{color:#ff6a1f !important;font-family:ui-monospace,'Cascadia Mono',Menlo,Consolas,monospace !important;letter-spacing:2px !important}.component-heading:first-child{background:var(--mo-panel) !important;border-radius:0 !important}.section>.component:first-child{margin-top:0 !important}select{background:var(--mo-inset) !important;color:var(--mo-ink) !important;border:1px solid var(--mo-line-control) !important;border-radius:0 !important;font-family:var(--mo-mono) !important}input[type='text'],input[type='email'],input[type='url'],input[type='search'],input[type='number'],input[type='password']{background:var(--mo-inset) !important;color:var(--mo-ink) !important;border:1px solid var(--mo-line-control) !important;border-radius:0 !important;font-family:var(--mo-mono) !important}.component-submit button,button[type='submit']{display:block !important;width:100% !important;min-width:0 !important;box-sizing:border-box !important;margin:0 !important;padding:13px !important;border-width:2px !important;border-style:solid !important;border-radius:0 !important}.component-submit{padding-bottom:0.7rem !important}.component-button button{display:block !important;width:100% !important;min-width:0 !important;box-sizing:border-box !important;margin:0 !important;padding:10px 14px !important;border-width:2px !important;border-style:solid !important;border-radius:0 !important;font-size:12px !important;text-transform:uppercase !important}.pf-loc-search .pf-loc-list{background:var(--mo-card);color:#eceef2;border:2px solid var(--mo-line);border-radius:0}.pf-loc-search .pf-loc-item{border-bottom:1px solid #2c3038}.pf-loc-search .pf-loc-item:hover,.pf-loc-search .pf-loc-item:active{background:#ff6a1f;color:#1a0c03}.pf-loc-search .pf-loc-note{background:rgba(255,106,31,0.1) !important;border-left-color:#ff6a1f !important}.pf-loc-search .pf-loc-note:before{border-color:#ff6a1f !important;border-radius:0 !important;color:#ff6a1f !important}.tb{padding:12px 0;user-select:none;font-family:ui-monospace,'Cascadia Mono',Menlo,Consolas,monospace}.tb-edit-btn{display:block;width:100%;box-sizing:border-box;min-width:0 !important;margin:0 !important;padding:10px 14px !important;border:2px solid;border-radius:0;font-size:12px;text-transform:uppercase}.tb-hint{font-size:11px;line-height:1.4;margin:8px 2px 0}.tb-overlay{position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(8,9,11,0.8);z-index:50000}.tb-sheet{position:fixed;top:0;left:0;right:0;bottom:0;z-index:50001;background-color:#131519;background-image:linear-gradient(rgba(255,255,255,0.045) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.045) 1px,transparent 1px);background-size:22px 22px;display:flex;flex-direction:column}.tb-bar{display:flex;gap:10px;padding:12px;flex-shrink:0;background:#191c22;border-bottom:2px solid var(--mo-line)}.tb-bar-bottom{border-bottom:none;border-top:2px solid var(--mo-line)}.tb-bar-btn{flex:1;min-width:0 !important;margin:0 !important;padding:10px 6px !important;border:2px solid;border-radius:0;font-size:11px;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tb-io-textarea{width:100%;height:90px;padding:8px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:11px;border:2px solid var(--mo-line);border-radius:0;margin-bottom:12px;resize:none;box-sizing:border-box;background:var(--mo-inset);color:#eceef2}.tb-io-note{font-size:11px;line-height:1.4;margin:-4px 0 12px}.tb-io-btns{display:flex;gap:8px}.tb-io-btn{flex:1;min-width:0 !important;margin:0 !important;padding:10px 12px !important;border:2px solid;border-radius:0;font-size:12px;text-transform:uppercase}.tb-legend{flex-shrink:0;padding:12px;border-bottom:2px solid var(--mo-line);background:var(--mo-panel)}.tb-legend-ttl{font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:2px;color:#ff6a1f;margin-bottom:8px;font-family:ui-monospace,'Cascadia Mono',Menlo,Consolas,monospace}.tb-legend-grid{display:grid;grid-template-columns:74px 1fr;column-gap:4px;row-gap:6px;align-items:start}.tb-lg-term{font-size:11px;color:#eceef2;font-weight:700;white-space:nowrap;padding-right:8px;font-family:ui-monospace,'Cascadia Mono',Menlo,Consolas,monospace}.tb-lg-dot{display:inline-block;width:8px;height:8px;margin-right:8px;vertical-align:middle;background:#ff6a1f}.tb-lg-dot.empty{background:transparent}.tb-lg-desc{font-size:11px;color:#a3a9b3;line-height:1.45;font-family:ui-monospace,'Cascadia Mono',Menlo,Consolas,monospace}.tb-scroll{flex:1;overflow-y:auto;display:flex;flex-direction:column}.tb-list{padding:12px;display:flex;flex-direction:column;gap:10px}.tb-row{display:flex;flex-direction:column;padding:0 0 2px;border-radius:0;background:var(--mo-card);border:2px solid var(--mo-line)}.tb-row-head{display:flex;align-items:center;gap:11px;padding:10px 12px 8px;border-bottom:1px solid #2c3038}.tb-row-ic{font-size:16px;width:28px;height:28px;flex-shrink:0;display:flex;align-items:center;justify-content:center;border-radius:0;background:var(--mo-inset);border:1px solid var(--mo-line)}.tb-row-nm{font-size:12px;font-weight:700;color:#eceef2;flex:1;min-width:0;letter-spacing:1px;text-transform:uppercase;font-family:ui-monospace,'Cascadia Mono',Menlo,Consolas,monospace}.tb-chips{display:flex;gap:6px;flex-shrink:0}.tb-chip{display:flex;flex-direction:column;align-items:center;gap:3px}.tb-chip-lbl{font-size:8px;font-weight:700;text-transform:uppercase;letter-spacing:0.4px;font-family:ui-monospace,'Cascadia Mono',Menlo,Consolas,monospace}.tb-swatch{width:26px;height:26px;border-radius:0;border:2px solid;cursor:pointer;box-sizing:border-box}.tb-swatch:active{transform:scale(0.94)}.tb-toggle{width:30px;height:28px;border-radius:0;border:1px solid;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;font-family:ui-monospace,'Cascadia Mono',Menlo,Consolas,monospace;color:#fff;cursor:pointer;box-sizing:border-box}.tb-toggle:active{transform:scale(0.92)}.sz-list{margin:0;padding:8px 12px 10px;display:flex;flex-direction:column;gap:8px}.sz{display:flex;align-items:center;gap:11px;padding:0}.sz-shot{background:#000;border-radius:0;flex-shrink:0;display:flex;align-items:center;justify-content:center;overflow:hidden;border:2px solid var(--mo-line)}.sz-shot img{max-width:100%;max-height:100%;width:auto;height:auto;display:block;image-rendering:pixelated;border-radius:0}.sz-noshot{font-size:9px}.sz-lbl{font-size:11px;font-weight:700;letter-spacing:1px;color:#a3a9b3;min-width:30px;font-family:ui-monospace,'Cascadia Mono',Menlo,Consolas,monospace}.sz-tog{display:flex;gap:6px;margin-left:auto}.row-note{font-size:10px;padding:0 12px 4px;font-family:ui-monospace,'Cascadia Mono',Menlo,Consolas,monospace}.tb-pick-overlay{position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(8,9,11,0.7);z-index:60000}.tb-pick{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:60001;background:var(--mo-card);border:2px solid var(--mo-line);border-radius:0;padding:14px;box-shadow:0 20px 60px -20px rgba(0,0,0,0.9);width:280px;max-width:90vw}.tb-pick-title{font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:1px;color:#ff6a1f;margin-bottom:10px;font-family:ui-monospace,'Cascadia Mono',Menlo,Consolas,monospace}.tb-grid{display:grid;grid-template-columns:repeat(8,1fr);gap:4px}.tb-cell{width:100%;padding-bottom:100%;border-radius:0;border:1px solid rgba(255,255,255,0.18);cursor:pointer;box-sizing:border-box;position:relative}.tb-cell.sel{outline:2px solid #ff6a1f;outline-offset:1px}.tb-cell-mono{background:repeating-linear-gradient(45deg,#fff,#fff 3px,#cfcfcf 3px,#cfcfcf 6px)}.tb-mv{display:flex;align-items:stretch;margin-bottom:10px;border-radius:0;overflow:hidden;border:2px solid}.tb-mv-opt{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;padding:9px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:1px;font-family:ui-monospace,'Cascadia Mono',Menlo,Consolas,monospace}.tb-mv-opt + .tb-mv-opt{border-left:2px solid}.tb-mv-ind{width:18px;height:18px;border-radius:0;flex-shrink:0;box-sizing:border-box;border:1px solid rgba(255,255,255,0.25)}.tb-ex{width:130px;margin:0 auto 12px;background:#000;border:1px solid #fff;border-radius:0;overflow:hidden;font-family:system-ui,-apple-system,sans-serif}.tb-ex-hdr{font-size:9px;font-weight:700;letter-spacing:0.5px;padding:2px 5px;background:#fff;color:#000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tb-ex-val{font-size:20px;font-weight:700;text-align:center;color:#fff;padding:3px 4px 0}.tb-ex-sub{font-size:8px;font-weight:700;letter-spacing:0.4px;text-align:center;color:#aaa;padding:1px 4px 0}.tb-ex-icon{font-size:13px;line-height:1;text-align:center;color:#fff;padding:3px 4px 5px}.tb-pick-bar{display:flex;gap:8px;margin-top:12px}.tb-pick-nav{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}.tb-pick-nav .tb-pick-title{margin-bottom:0;flex:1;text-align:center}.tb-nav-btn{min-width:0 !important;margin:0 !important;padding:2px 12px !important;border:1px solid;border-radius:0;font-size:16px;font-weight:700;line-height:1.3}",

  manipulator: {
    set: function (value) {
      this.$element[0]._tbSet(value || '');
    },
    get: function () {
      return this.$element[0]._tbGet();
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

      // core/pkjs/clay/builder/ts/shared/import-note.ts
      var import_note_exports = {};
      __export(import_note_exports, {
        showImportNote: () => showImportNote
      });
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

      // core/pkjs/clay/builder/ts/theme/palette.ts
      var palette_exports = {};
      __export(palette_exports, {
        PEBBLE_COLORS_CSV: () => PEBBLE_COLORS_CSV,
        argbToCss: () => argbToCss,
        buildArgbByName: () => buildArgbByName,
        buildPalette: () => buildPalette,
        rgbToCss: () => rgbToCss,
        toHexByte: () => toHexByte
      });
      function buildPalette(csv) {
        const entries = csv.split(",");
        const palette = [];
        for (let i = 0; i < entries.length; i++) {
          const entry = entries[i];
          const hex = entry.substr(0, 6);
          const red = parseInt(hex.substr(0, 2), 16);
          const green = parseInt(hex.substr(2, 2), 16);
          const blue = parseInt(hex.substr(4, 2), 16);
          const argb = 192 + Math.round(red / 85) * 16 + Math.round(green / 85) * 4 + Math.round(blue / 85);
          palette.push({ argb, css: "#" + hex, name: entry.substr(7) });
        }
        return palette;
      }
      function buildArgbByName(palette) {
        const argbByName = {};
        for (let i = 0; i < palette.length; i++) {
          argbByName[palette[i].name] = palette[i].argb;
        }
        return argbByName;
      }
      function toHexByte(number) {
        const text = number.toString(16).toUpperCase();
        return text.length < 2 ? "0" + text : text;
      }
      function rgbToCss(red, green, blue) {
        return "#" + toHexByte(red) + toHexByte(green) + toHexByte(blue);
      }
      function argbToCss(argb) {
        const red = (argb >> 4 & 3) * 85;
        const green = (argb >> 2 & 3) * 85;
        const blue = (argb & 3) * 85;
        return rgbToCss(red, green, blue);
      }
      var PEBBLE_COLORS_CSV;
      var init_palette = __esm({
        "core/pkjs/clay/builder/ts/theme/palette.ts"() {
          PEBBLE_COLORS_CSV = "000000 Black,000055 Oxford Blue,0000AA Duke Blue,0000FF Blue,005500 Dark Green,005555 Midnight Green,0055AA Cobalt Blue,0055FF Blue Moon,00AA00 Islamic Green,00AA55 Jaeger Green,00AAAA Tiffany Blue,00AAFF Vivid Cerulean,00FF00 Green,00FF55 Malachite,00FFAA Medium Spring Green,00FFFF Cyan,550000 Bulgarian Rose,550055 Imperial Purple,5500AA Indigo,5500FF Electric Ultramarine,555500 Army Green,555555 Dark Gray,5555AA Liberty,5555FF Very Light Blue,55AA00 Kelly Green,55AA55 May Green,55AAAA Cadet Blue,55AAFF Picton Blue,55FF00 Bright Green,55FF55 Screamin Green,55FFAA Medium Aquamarine,55FFFF Electric Blue,AA0000 Dark Candy Apple Red,AA0055 Jazzberry Jam,AA00AA Purple,AA00FF Vivid Violet,AA5500 Windsor Tan,AA5555 Rose Vale,AA55AA Purpureus,AA55FF Lavender Indigo,AAAA00 Limerick,AAAA55 Brass,AAAAAA Light Gray,AAAAFF Baby Blue Eyes,AAFF00 Spring Bud,AAFF55 Inchworm,AAFFAA Mint Green,AAFFFF Celeste,FF0000 Red,FF0055 Folly,FF00AA Fashion Magenta,FF00FF Magenta,FF5500 Orange,FF5555 Sunset Orange,FF55AA Brilliant Rose,FF55FF Shocking Pink,FFAA00 Chrome Yellow,FFAA55 Rajah,FFAAAA Melon,FFAAFF Rich Brilliant Lavender,FFFF00 Yellow,FFFF55 Icterine,FFFFAA Pastel Yellow,FFFFFF White";
        }
      });

      // core/pkjs/clay/builder/ts/theme/codec.ts
      var codec_exports = {};
      __export(codec_exports, {
        COLOR_ALPHABET: () => COLOR_ALPHABET,
        FORMAT_MARKER: () => FORMAT_MARKER,
        ID_ESCAPE: () => ID_ESCAPE,
        MAX_WIRE_ID: () => MAX_WIRE_ID,
        SIZE_ORDER: () => SIZE_ORDER,
        channelToken: () => channelToken,
        decodeChannel: () => decodeChannel,
        flagOn: () => flagOn,
        flagToken: () => flagToken,
        flagValue: () => flagValue,
        idToken: () => idToken,
        looksLikeAppearance: () => looksLikeAppearance,
        packFlags: () => packFlags,
        parseAppearance: () => parseAppearance,
        readColours: () => readColours,
        readIdToken: () => readIdToken,
        serializeAppearance: () => serializeAppearance,
        setFlag: () => setFlag,
        unpackFlags: () => unpackFlags
      });
      function channelToken(byte) {
        return byte == null ? "." : COLOR_ALPHABET.charAt(byte & 63);
      }
      function flagToken(sixBits) {
        return sixBits === 0 ? "." : COLOR_ALPHABET.charAt(sixBits & 63);
      }
      function flagValue(ch) {
        const idx = COLOR_ALPHABET.indexOf(ch);
        return idx < 0 ? 0 : idx;
      }
      function idToken(id) {
        return id < 64 ? COLOR_ALPHABET.charAt(id) : ID_ESCAPE + COLOR_ALPHABET.charAt(id - 64);
      }
      function readIdToken(text, offset) {
        if (text.charAt(offset) === ID_ESCAPE) {
          const low = COLOR_ALPHABET.indexOf(text.charAt(offset + 1));
          return { id: low < 0 ? -1 : 64 + low, length: 2 };
        }
        return { id: COLOR_ALPHABET.indexOf(text.charAt(offset)), length: 1 };
      }
      function decodeChannel(ch) {
        const idx = COLOR_ALPHABET.indexOf(ch);
        return idx < 0 ? null : 192 + idx;
      }
      function flagOn(map, moduleValue, size) {
        return Boolean(map[moduleValue] && map[moduleValue][size]);
      }
      function setFlag(map, moduleValue, size, on) {
        if (!map[moduleValue]) {
          map[moduleValue] = {};
        }
        map[moduleValue][size] = on;
      }
      function packFlags(headerless, borderless, id) {
        let byte = 0;
        for (let s = 0; s < SIZE_ORDER.length; s++) {
          const size = SIZE_ORDER[s];
          if (flagOn(headerless, id, size)) {
            byte |= 1 << s;
          }
          if (flagOn(borderless, id, size)) {
            byte |= 1 << 4 + s;
          }
        }
        return byte;
      }
      function unpackFlags(headerless, borderless, id, byte) {
        for (let s = 0; s < SIZE_ORDER.length; s++) {
          const size = SIZE_ORDER[s];
          if (byte & 1 << s) {
            setFlag(headerless, id, size, true);
          }
          if (byte & 1 << 4 + s) {
            setFlag(borderless, id, size, true);
          }
        }
      }
      function readColours(colors, text, id, offset) {
        const accent = decodeChannel(text.charAt(offset));
        const value = decodeChannel(text.charAt(offset + 1));
        const icon = decodeChannel(text.charAt(offset + 2));
        const subtitle = decodeChannel(text.charAt(offset + 3));
        if (accent != null || value != null || icon != null || subtitle != null) {
          colors[id] = { accent, value, icon, subtitle };
        }
      }
      function serializeAppearance(colors, headerless, borderless) {
        const colorIds = Object.keys(colors).sort(function(a, b) {
          return parseInt(a, 10) - parseInt(b, 10);
        });
        const colorRecs = [];
        for (let i = 0; i < colorIds.length; i++) {
          const id = parseInt(colorIds[i], 10);
          const c = colors[id];
          if (id > MAX_WIRE_ID || !c || c.accent == null && c.value == null && c.icon == null && c.subtitle == null) {
            continue;
          }
          colorRecs.push(idToken(id) + channelToken(c.accent) + channelToken(c.value) + channelToken(c.icon) + channelToken(c.subtitle));
        }
        const flagSeen = {};
        let key;
        for (key in headerless) {
          flagSeen[key] = true;
        }
        for (key in borderless) {
          flagSeen[key] = true;
        }
        const flagIds = Object.keys(flagSeen).sort(function(a, b) {
          return parseInt(a, 10) - parseInt(b, 10);
        });
        const flagRecs = [];
        for (let j = 0; j < flagIds.length; j++) {
          const fid = parseInt(flagIds[j], 10);
          const byte = packFlags(headerless, borderless, fid);
          if (fid > MAX_WIRE_ID || byte === 0) {
            continue;
          }
          flagRecs.push(idToken(fid) + flagToken(byte & 63) + flagToken(byte >> 6 & 63));
        }
        if (colorRecs.length === 0 && flagRecs.length === 0) {
          return "0";
        }
        const body = colorRecs.join("") + "|" + flagRecs.join("");
        return FORMAT_MARKER + (body.indexOf(ID_ESCAPE) < 0 ? "3" : "4") + body;
      }
      function parseAppearance(text) {
        const colors = {};
        const headerless = {};
        const borderless = {};
        const result = { colors, headerless, borderless };
        if (!text || text === "0") {
          return result;
        }
        const tag = text.charAt(1);
        if (text.charAt(0) === FORMAT_MARKER && (tag === "3" || tag === "4")) {
          const sparse = text.substring(2);
          const bar = sparse.indexOf("|");
          const colorPart = bar < 0 ? sparse : sparse.substring(0, bar);
          const flagPart = bar < 0 ? "" : sparse.substring(bar + 1);
          const readId = (part, at) => tag === "4" ? readIdToken(part, at) : { id: COLOR_ALPHABET.indexOf(part.charAt(at)), length: 1 };
          let o = 0;
          while (o < colorPart.length) {
            const token = readId(colorPart, o);
            if (o + token.length + 4 > colorPart.length) {
              break;
            }
            if (token.id > 0) {
              readColours(colors, colorPart, token.id, o + token.length);
            }
            o += token.length + 4;
          }
          o = 0;
          while (o < flagPart.length) {
            const token = readId(flagPart, o);
            if (o + token.length + 2 > flagPart.length) {
              break;
            }
            if (token.id > 0) {
              const at = o + token.length;
              const fbyte = flagValue(flagPart.charAt(at)) | flagValue(flagPart.charAt(at + 1)) << 6;
              unpackFlags(headerless, borderless, token.id, fbyte);
            }
            o += token.length + 2;
          }
          return result;
        }
        if (text.charAt(0) === FORMAT_MARKER) {
          const body = text.substring(1);
          for (let offset = 0; offset + 6 <= body.length; offset += 6) {
            const id = offset / 6;
            if (id === 0) {
              continue;
            }
            readColours(colors, body, id, offset);
            const byte = flagValue(body.charAt(offset + 4)) | flagValue(body.charAt(offset + 5)) << 6;
            unpackFlags(headerless, borderless, id, byte);
          }
          return result;
        }
        for (let oldOffset = 0; oldOffset + 5 <= text.length; oldOffset += 5) {
          const oldId = oldOffset / 5;
          if (oldId === 0) {
            continue;
          }
          readColours(colors, text, oldId, oldOffset);
          const flag = text.charAt(oldOffset + 4);
          const hideHeader = flag === "H" || flag === "X";
          const hideBorder = flag === "B" || flag === "X";
          for (let s = 0; s < SIZE_ORDER.length; s++) {
            if (hideHeader) {
              setFlag(headerless, oldId, SIZE_ORDER[s], true);
            }
            if (hideBorder) {
              setFlag(borderless, oldId, SIZE_ORDER[s], true);
            }
          }
        }
        return result;
      }
      function looksLikeAppearance(text) {
        if (text === "" || text === "0") {
          return true;
        }
        const plain = COLOR_ALPHABET + ".";
        function only(body, allowed) {
          for (let index = 0; index < body.length; index++) {
            if (allowed.indexOf(body.charAt(index)) < 0) {
              return false;
            }
          }
          return true;
        }
        const tag = text.charAt(1);
        if (text.charAt(0) === FORMAT_MARKER && (tag === "3" || tag === "4")) {
          return only(text.substring(2), plain + "|" + ID_ESCAPE);
        }
        if (text.charAt(0) === FORMAT_MARKER) {
          const body = text.substring(1);
          return body.length > 0 && body.length % 6 === 0 && only(body, plain);
        }
        return text.length % 5 === 0 && only(text, plain);
      }
      var COLOR_ALPHABET, FORMAT_MARKER, ID_ESCAPE, MAX_WIRE_ID, SIZE_ORDER;
      var init_codec = __esm({
        "core/pkjs/clay/builder/ts/theme/codec.ts"() {
          COLOR_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
          FORMAT_MARKER = "~";
          ID_ESCAPE = "!";
          MAX_WIRE_ID = 127;
          SIZE_ORDER = ["1x2", "2x2", "1x4", "2x4"];
        }
      });

      // core/pkjs/clay/builder/ts/theme/model.ts
      var model_exports = {};
      __export(model_exports, {
        allSizesHidden: () => allSizesHidden,
        buildOptionByLabel: () => buildOptionByLabel,
        buildThemeModules: () => buildThemeModules,
        sizeRowsFor: () => sizeRowsFor,
        vibrantByteFor: () => vibrantByteFor
      });
      function buildOptionByLabel(rawModules) {
        const optionByLabel = {};
        for (let i = 0; i < rawModules.length; i++) {
          if (rawModules[i]) {
            optionByLabel[rawModules[i].label] = rawModules[i];
          }
        }
        return optionByLabel;
      }
      function sizeRowsFor(option, optionByLabel) {
        if (option.themeRows) {
          return option.themeRows.map(function(row) {
            const src = optionByLabel[row.thumb || ""] || option;
            const panelHeaderless = row.alwaysHeaderless != null ? row.alwaysHeaderless : src.alwaysHeaderless || option.alwaysHeaderless;
            return {
              size: row.size,
              thumbLabel: row.thumb || option.label,
              value: src.value,
              alwaysHeaderless: Boolean(panelHeaderless),
              shotOnly: Boolean(row.shotOnly)
            };
          });
        }
        return (option.sizes || []).map(function(size) {
          return {
            size,
            thumbLabel: option.label,
            value: option.value,
            alwaysHeaderless: Boolean(option.alwaysHeaderless),
            shotOnly: false
          };
        });
      }
      function buildThemeModules(rawModules) {
        const optionByLabel = buildOptionByLabel(rawModules);
        const modules = [];
        for (let i = 0; i < rawModules.length; i++) {
          const option = rawModules[i];
          if (!option || option.value === 0 || option.themeHidden) {
            continue;
          }
          const sizeRows = sizeRowsFor(option, optionByLabel);
          modules.push({
            value: option.value,
            label: option.themeLabel || option.label,
            // themeLabel renames the row but thumbnails are keyed by the real label so keep it
            // for the lookup. the forecast row survives on the hourly panel (4-day is themeHidden)
            // so it shows the hourly shot
            thumbLabel: option.label,
            icon: option.icon || "\xB7",
            vibrant: option.vibrant,
            sizeRows,
            alwaysHeaderless: sizeRows.length > 0 && sizeRows.every(function(row) {
              return row.alwaysHeaderless;
            })
          });
        }
        return modules;
      }
      function vibrantByteFor(module, argbByName) {
        const byte = module.vibrant != null ? argbByName[module.vibrant] : void 0;
        return byte != null ? byte : null;
      }
      function allSizesHidden(module, map) {
        const rows = (module.sizeRows || []).filter(function(row) {
          return !row.shotOnly;
        });
        if (rows.length === 0) {
          return false;
        }
        for (let s = 0; s < rows.length; s++) {
          const row = rows[s];
          if (!flagOn(map, row.value, row.size)) {
            return false;
          }
        }
        return true;
      }
      var init_model = __esm({
        "core/pkjs/clay/builder/ts/theme/model.ts"() {
          init_codec();
        }
      });

      // core/pkjs/clay/builder/ts/theme/bulk.ts
      var bulk_exports = {};
      __export(bulk_exports, {
        colourAll: () => colourAll
      });
      function colourAll(colors, modules, picks, argbByName) {
        const keys = Object.keys(picks);
        for (let index = 0; index < modules.length; index++) {
          const module = modules[index];
          if (!colors[module.value]) {
            colors[module.value] = { accent: null, value: null, icon: null, subtitle: null };
          }
          for (let k = 0; k < keys.length; k++) {
            const pick = picks[keys[k]];
            colors[module.value][keys[k]] = pick === "vibrant" ? vibrantByteFor(module, argbByName) : pick != null ? pick : null;
          }
        }
      }
      var init_bulk = __esm({
        "core/pkjs/clay/builder/ts/theme/bulk.ts"() {
          init_model();
        }
      });

      // core/pkjs/clay/builder/ts/theme/preview.ts
      var preview_exports = {};
      __export(preview_exports, {
        buildExampleBox: () => buildExampleBox,
        channelCss: () => channelCss,
        contrastText: () => contrastText,
        paintSwatch: () => paintSwatch
      });
      function paintSwatch(swatch, byte) {
        if (byte == null) {
          swatch.style.background = "repeating-linear-gradient(45deg, #fff, #fff 4px, #ddd 4px, #ddd 8px)";
        } else {
          swatch.style.background = argbToCss(byte);
        }
      }
      function channelCss(channelKey, byte) {
        if (byte != null) {
          return argbToCss(byte);
        }
        return channelKey === "subtitle" ? "#AAAAAA" : "#FFFFFF";
      }
      function contrastText(byte) {
        if (byte == null) {
          return "#000000";
        }
        const red = (byte >> 4 & 3) * 85;
        const green = (byte >> 2 & 3) * 85;
        const blue = (byte & 3) * 85;
        const luma = (red * 299 + green * 587 + blue * 114) / 1e3;
        return luma > 140 ? "#000000" : "#FFFFFF";
      }
      function buildExampleBox(module, stagedColors, hideHeader, hideBorder) {
        const box = document.createElement("div");
        box.className = "tb-ex";
        const header = document.createElement("div");
        header.className = "tb-ex-hdr";
        header.textContent = (module.label || "Module").toUpperCase();
        const value = document.createElement("div");
        value.className = "tb-ex-val";
        value.textContent = "8,423";
        const subtitle = document.createElement("div");
        subtitle.className = "tb-ex-sub";
        subtitle.textContent = "OF 10,000";
        const icon = document.createElement("div");
        icon.className = "tb-ex-icon";
        icon.textContent = "\u25CF";
        if (!hideHeader) {
          box.appendChild(header);
        }
        box.appendChild(value);
        box.appendChild(subtitle);
        box.appendChild(icon);
        function paintChannel(key, byte) {
          if (key === "accent") {
            const accentCss = channelCss("accent", byte);
            if (!hideHeader) {
              header.style.background = accentCss;
              header.style.color = contrastText(byte);
            }
            box.style.border = "1px solid " + (hideBorder ? "transparent" : accentCss);
          } else if (key === "value") {
            value.style.color = channelCss("value", byte);
          } else if (key === "icon") {
            icon.style.color = channelCss("icon", byte);
          } else if (key === "subtitle") {
            subtitle.style.color = channelCss("subtitle", byte);
          }
        }
        ["accent", "value", "icon", "subtitle"].forEach(function(key) {
          paintChannel(key, stagedColors[key]);
        });
        return { box, paint: paintChannel };
      }
      var init_preview = __esm({
        "core/pkjs/clay/builder/ts/theme/preview.ts"() {
          init_palette();
        }
      });

      // core/pkjs/clay/builder/ts/theme/picker.ts
      var picker_exports = {};
      __export(picker_exports, {
        createPicker: () => createPicker
      });
      function createPicker(env) {
        const host = createOverlayHost("tb-pick-overlay", "tb-pick", true);
        function openSession(session) {
          const panel = host.open();
          const stagedColors = session.staged;
          const picks = {};
          let active = session.startOn;
          function labelFor(key) {
            for (let i = 0; i < env.channels.length; i++) {
              if (env.channels[i].key === key) {
                return env.channels[i].label;
              }
            }
            return key;
          }
          const nav = document.createElement("div");
          nav.className = "tb-pick-nav";
          const prevButton = document.createElement("button");
          prevButton.type = "button";
          prevButton.className = "tb-nav-btn";
          prevButton.textContent = "\u2039";
          const titleLabel = document.createElement("div");
          titleLabel.className = "tb-pick-title";
          const nextButton = document.createElement("button");
          nextButton.type = "button";
          nextButton.className = "tb-nav-btn";
          nextButton.textContent = "\u203A";
          nav.appendChild(prevButton);
          nav.appendChild(titleLabel);
          nav.appendChild(nextButton);
          panel.appendChild(nav);
          const cells = [];
          let monoOption = null;
          let vibrantOption = null;
          const vibrantByte = session.vibrantByte;
          const example = buildExampleBox(
            { label: session.previewLabel },
            stagedColors,
            session.hideHeader,
            session.hideBorder
          );
          panel.appendChild(example.box);
          function refreshHighlight() {
            const current = session.everyPanel ? picks[active] : stagedColors[active];
            if (monoOption) {
              monoOption.classList.toggle("sel", current === null);
            }
            if (vibrantOption) {
              vibrantOption.classList.toggle(
                "sel",
                session.everyPanel ? current === "vibrant" : vibrantByte != null && current === vibrantByte
              );
            }
            for (let k = 0; k < cells.length; k++) {
              cells[k].el.classList.toggle("sel", typeof current === "number" && cells[k].argb === current);
            }
          }
          function setActive(key) {
            active = key;
            titleLabel.textContent = session.titlePrefix + ": " + labelFor(key);
            refreshHighlight();
          }
          function step(delta) {
            const order = env.channels.map(function(channel) {
              return channel.key;
            });
            const at = order.indexOf(active);
            setActive(order[(at + delta + order.length) % order.length]);
          }
          prevButton.addEventListener("click", function() {
            step(-1);
          });
          nextButton.addEventListener("click", function() {
            step(1);
          });
          function stage(byte, pick) {
            stagedColors[active] = byte;
            picks[active] = pick;
            example.paint(active, byte);
            refreshHighlight();
          }
          const mvRow = document.createElement("div");
          mvRow.className = "tb-mv";
          monoOption = document.createElement("div");
          monoOption.className = "tb-mv-opt";
          monoOption.innerHTML = '<span class="tb-mv-ind tb-cell-mono"></span>Mono';
          monoOption.addEventListener("click", function() {
            stage(null, null);
          });
          mvRow.appendChild(monoOption);
          if (vibrantByte != null) {
            vibrantOption = document.createElement("div");
            vibrantOption.className = "tb-mv-opt";
            const vibrantDot = document.createElement("span");
            vibrantDot.className = "tb-mv-ind";
            vibrantDot.style.background = session.vibrantDot;
            vibrantOption.appendChild(vibrantDot);
            vibrantOption.appendChild(document.createTextNode("Vibrant"));
            vibrantOption.addEventListener("click", function() {
              stage(vibrantByte, session.everyPanel ? "vibrant" : vibrantByte);
            });
            mvRow.appendChild(vibrantOption);
          }
          panel.appendChild(mvRow);
          const grid = document.createElement("div");
          grid.className = "tb-grid";
          for (let index = 0; index < env.palette.length; index++) {
            (function(entry) {
              const cell = document.createElement("div");
              cell.className = "tb-cell";
              cell.style.background = entry.css;
              cell.title = entry.name;
              cell.addEventListener("click", function() {
                stage(entry.argb, entry.argb);
              });
              grid.appendChild(cell);
              cells.push({ el: cell, argb: entry.argb });
            })(env.palette[index]);
          }
          panel.appendChild(grid);
          const bar = document.createElement("div");
          bar.className = "tb-pick-bar";
          const cancelButton = document.createElement("button");
          cancelButton.type = "button";
          cancelButton.className = "tb-io-btn";
          cancelButton.textContent = "Cancel";
          cancelButton.addEventListener("click", host.close);
          bar.appendChild(cancelButton);
          const applyButton = document.createElement("button");
          applyButton.type = "button";
          applyButton.className = "tb-io-btn primary";
          applyButton.textContent = "Apply";
          applyButton.addEventListener("click", function() {
            session.commit(stagedColors, picks);
            host.close();
          });
          bar.appendChild(applyButton);
          panel.appendChild(bar);
          setActive(active);
        }
        function open(module, channelKey, swatchEls) {
          const committed = env.getColors()[module.value] || {};
          const vibrantByte = vibrantByteFor(module, env.argbByName);
          openSession({
            // a staged copy of all four channels. the arrows move between them and Apply writes them
            // all at once and Cancel throws them away so the whole panel edits as one with no
            // early commit
            staged: {
              accent: committed.accent != null ? committed.accent : null,
              value: committed.value != null ? committed.value : null,
              icon: committed.icon != null ? committed.icon : null,
              subtitle: committed.subtitle != null ? committed.subtitle : null
            },
            startOn: channelKey,
            titlePrefix: "Editing",
            previewLabel: module.label,
            // this preview is about colours so keep the header and border on as long as any size
            // still shows them (only hide when the module drops them everywhere) so the accent
            // stays visible
            hideHeader: module.alwaysHeaderless || allSizesHidden(module, env.getHeaderless()),
            hideBorder: allSizesHidden(module, env.getBorderless()),
            vibrantByte,
            vibrantDot: vibrantByte != null ? argbToCss(vibrantByte) : "",
            everyPanel: false,
            commit: function(staged) {
              env.channels.forEach(function(channel) {
                env.setChannel(module.value, channel.key, staged[channel.key]);
                paintSwatch(swatchEls[channel.key], staged[channel.key]);
              });
            }
          });
        }
        function openAll(modules, onApply) {
          const vibrantCss = [];
          let firstVibrant = null;
          for (let index = 0; index < modules.length && vibrantCss.length < 4; index++) {
            const byte = vibrantByteFor(modules[index], env.argbByName);
            if (byte == null) {
              continue;
            }
            if (firstVibrant == null) {
              firstVibrant = byte;
            }
            if (vibrantCss.indexOf(argbToCss(byte)) < 0) {
              vibrantCss.push(argbToCss(byte));
            }
          }
          openSession({
            // the example starts plain and a channel shows its colour once it has been picked
            staged: { accent: null, value: null, icon: null, subtitle: null },
            startOn: "accent",
            titlePrefix: "All Panels",
            previewLabel: "All Panels",
            hideHeader: false,
            hideBorder: false,
            vibrantByte: firstVibrant,
            vibrantDot: vibrantCss.length > 1 ? "linear-gradient(90deg, " + vibrantCss.join(", ") + ")" : vibrantCss[0] || "",
            everyPanel: true,
            commit: function(_staged, picks) {
              onApply(picks);
            }
          });
        }
        return { open, openAll, close: host.close };
      }
      var init_picker = __esm({
        "core/pkjs/clay/builder/ts/theme/picker.ts"() {
          init_overlay();
          init_palette();
          init_model();
          init_preview();
        }
      });

      // core/pkjs/clay/builder/ts/theme/rows.ts
      var rows_exports = {};
      __export(rows_exports, {
        createRowBuilder: () => createRowBuilder
      });
      function createRowBuilder(env) {
        function buildFlagToggle(getMap, flagId, size, letter) {
          const toggle = document.createElement("div");
          toggle.className = "tb-toggle";
          toggle.title = (letter === "H" ? "Header" : "Border") + " " + size;
          const paint = function() {
            const shown = !flagOn(getMap(), flagId, size);
            toggle.textContent = letter;
            toggle.style.background = shown ? "#7bd88f" : "#23262c";
            toggle.style.color = shown ? "#08210f" : "#666c76";
          };
          paint();
          toggle.addEventListener("click", function() {
            setFlag(getMap(), flagId, size, !flagOn(getMap(), flagId, size));
            paint();
            env.persist();
          });
          return toggle;
        }
        function buildSizeRow(row) {
          const size = row.size;
          const sizeRow = document.createElement("div");
          sizeRow.className = "sz";
          const shot = document.createElement("div");
          shot.className = "sz-shot";
          const src = thumbByLabel(env.thumbs, row.thumbLabel, size);
          if (src) {
            const shotImg = document.createElement("img");
            shotImg.src = src;
            shotImg.alt = row.thumbLabel + " " + size;
            shot.appendChild(shotImg);
          } else {
            const noshot = document.createElement("div");
            noshot.className = "sz-noshot";
            noshot.textContent = "No picture";
            shot.appendChild(noshot);
          }
          sizeRow.appendChild(shot);
          const label = document.createElement("div");
          label.className = "sz-lbl";
          label.textContent = size;
          sizeRow.appendChild(label);
          const toggles = document.createElement("div");
          toggles.className = "sz-tog";
          if (!row.shotOnly) {
            if (!row.alwaysHeaderless) {
              toggles.appendChild(buildFlagToggle(env.getHeaderless, row.value, size, "H"));
            }
            toggles.appendChild(buildFlagToggle(env.getBorderless, row.value, size, "B"));
          }
          sizeRow.appendChild(toggles);
          return sizeRow;
        }
        function buildRow(module) {
          const row = document.createElement("div");
          row.className = "tb-row";
          const head = document.createElement("div");
          head.className = "tb-row-head";
          const icon = document.createElement("div");
          icon.className = "tb-row-ic";
          icon.textContent = module.icon;
          head.appendChild(icon);
          const name = document.createElement("div");
          name.className = "tb-row-nm";
          name.textContent = module.label;
          head.appendChild(name);
          const cols = document.createElement("div");
          cols.className = "tb-chips";
          const swatchEls = {};
          for (let index = 0; index < env.channels.length; index++) {
            (function(channel) {
              const chip = document.createElement("div");
              chip.className = "tb-chip";
              const label = document.createElement("div");
              label.className = "tb-chip-lbl";
              label.textContent = channel.label;
              chip.appendChild(label);
              const swatch = document.createElement("div");
              swatch.className = "tb-swatch";
              const stored = env.getColors()[module.value] ? env.getColors()[module.value][channel.key] : null;
              paintSwatch(swatch, stored);
              swatch.addEventListener("click", function() {
                env.openPicker(module, channel.key, swatchEls);
              });
              chip.appendChild(swatch);
              swatchEls[channel.key] = swatch;
              cols.appendChild(chip);
            })(env.channels[index]);
          }
          head.appendChild(cols);
          row.appendChild(head);
          const sizeList = document.createElement("div");
          sizeList.className = "sz-list";
          for (let sizeIndex = 0; sizeIndex < module.sizeRows.length; sizeIndex++) {
            sizeList.appendChild(buildSizeRow(module.sizeRows[sizeIndex]));
          }
          row.appendChild(sizeList);
          return row;
        }
        return { buildRow };
      }
      var init_rows = __esm({
        "core/pkjs/clay/builder/ts/theme/rows.ts"() {
          init_thumbs();
          init_codec();
          init_preview();
        }
      });

      // core/pkjs/clay/builder/ts/theme/sheet.ts
      var sheet_exports = {};
      __export(sheet_exports, {
        createSheet: () => createSheet
      });
      function createSheet(env) {
        const sheetHost = createOverlayHost("tb-overlay", "tb-sheet", false);
        const ioHost = createOverlayHost("tb-pick-overlay", "tb-pick", true);
        let editorList = null;
        let bulkPainters = [];
        function renderList() {
          if (!editorList) {
            return;
          }
          while (editorList.firstChild) {
            editorList.removeChild(editorList.firstChild);
          }
          for (let index = 0; index < env.modules.length; index++) {
            editorList.appendChild(env.buildRow(env.modules[index]));
          }
          for (let index = 0; index < bulkPainters.length; index++) {
            bulkPainters[index]();
          }
        }
        function openIO() {
          const panel = ioHost.open();
          buildIoPanel(panel, {
            title: "Import / Export Colours",
            css: { title: "tb-pick-title", textarea: "tb-io-textarea", buttons: "tb-io-btns", button: "tb-io-btn" },
            value: env.serialize(),
            copyResetMs: 1500,
            onApply: function(text) {
              if (!env.applyImport(text)) {
                showImportNote(panel, "tb-io-note", "tb-io-btns", "No colours found in that text, so your panels are unchanged.");
                return;
              }
              renderList();
              ioHost.close();
            }
          });
        }
        function closeSheet() {
          env.picker.close();
          ioHost.close();
          sheetHost.close();
          editorList = null;
          document.documentElement.style.overflow = "";
          env.onDone();
        }
        function buildBulkBar() {
          const bar = document.createElement("div");
          bar.className = "tb-bar";
          function mapFor(which) {
            return which === "header" ? env.getHeaderless() : env.getBorderless();
          }
          function anyStillOn(which) {
            const map = mapFor(which);
            for (let index = 0; index < env.modules.length; index++) {
              const rows = env.modules[index].sizeRows;
              for (let sizeIndex = 0; sizeIndex < rows.length; sizeIndex++) {
                const subRow = rows[sizeIndex];
                if (which === "header" && subRow.alwaysHeaderless) {
                  continue;
                }
                if (!flagOn(map, subRow.value, subRow.size)) {
                  return true;
                }
              }
            }
            return false;
          }
          function setAll(which, on) {
            const map = mapFor(which);
            for (let index = 0; index < env.modules.length; index++) {
              const rows = env.modules[index].sizeRows;
              for (let sizeIndex = 0; sizeIndex < rows.length; sizeIndex++) {
                const subRow = rows[sizeIndex];
                if (which === "header" && subRow.alwaysHeaderless) {
                  continue;
                }
                setFlag(map, subRow.value, subRow.size, on);
              }
            }
          }
          function makeBulkButton(label, which) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "tb-bar-btn ghost";
            const paint = function() {
              button.textContent = anyStillOn(which) ? "All " + label + " Off" : "All " + label + " On";
            };
            paint();
            bulkPainters.push(paint);
            button.addEventListener("click", function() {
              setAll(which, anyStillOn(which));
              env.persist();
              paint();
              renderList();
            });
            return button;
          }
          bar.appendChild(makeBulkButton("borders", "border"));
          bar.appendChild(makeBulkButton("headers", "header"));
          return bar;
        }
        function buildColourBar() {
          const bar = document.createElement("div");
          bar.className = "tb-bar";
          const button = document.createElement("button");
          button.type = "button";
          button.className = "tb-bar-btn ghost";
          button.textContent = "Colour All Panels";
          button.addEventListener("click", function() {
            env.openColourAll(renderList);
          });
          bar.appendChild(button);
          return bar;
        }
        function buildBar(isBottom) {
          const bar = document.createElement("div");
          bar.className = "tb-bar" + (isBottom ? " tb-bar-bottom" : "");
          const resetButton = document.createElement("button");
          let beforeReset = null;
          resetButton.type = "button";
          resetButton.className = "tb-bar-btn ghost";
          resetButton.textContent = "Reset";
          env.watchEdits(function() {
            beforeReset = null;
            resetButton.textContent = "Reset";
          });
          resetButton.addEventListener("click", function() {
            if (beforeReset !== null) {
              env.restore(beforeReset);
            } else {
              const saved = env.serialize();
              env.resetAll();
              env.persist();
              beforeReset = saved;
              resetButton.textContent = "Undo";
            }
            renderList();
          });
          bar.appendChild(resetButton);
          const ioButton = document.createElement("button");
          ioButton.type = "button";
          ioButton.className = "tb-bar-btn io";
          ioButton.textContent = "Import/Export";
          ioButton.addEventListener("click", openIO);
          bar.appendChild(ioButton);
          const doneButton = document.createElement("button");
          doneButton.type = "button";
          doneButton.className = "tb-bar-btn";
          doneButton.textContent = "Done";
          doneButton.addEventListener("click", closeSheet);
          bar.appendChild(doneButton);
          return bar;
        }
        function open() {
          const panel = sheetHost.open();
          bulkPainters = [];
          const legend = document.createElement("div");
          legend.className = "tb-legend";
          legend.innerHTML = '<div class="tb-legend-ttl">What each control changes</div><div class="tb-legend-grid"><div class="tb-lg-term"><span class="tb-lg-dot empty"></span>H / B</div><div class="tb-lg-desc">shows or hides the header strip or the panel outline at each size. Green is shown, grey is hidden</div><div class="tb-lg-term"><span class="tb-lg-dot"></span>Accent</div><div class="tb-lg-desc">the header bar, border, and progress bar, the same at every size</div><div class="tb-lg-term"><span class="tb-lg-dot"></span>Value</div><div class="tb-lg-desc">the big number or readout</div><div class="tb-lg-term"><span class="tb-lg-dot"></span>Icon</div><div class="tb-lg-desc">the icon</div><div class="tb-lg-term"><span class="tb-lg-dot"></span>Sub</div><div class="tb-lg-desc">the small caption line, such as OF 10,000</div></div>';
          editorList = document.createElement("div");
          editorList.className = "tb-list";
          renderList();
          const scroller = document.createElement("div");
          scroller.className = "tb-scroll";
          scroller.appendChild(legend);
          scroller.appendChild(buildColourBar());
          scroller.appendChild(buildBulkBar());
          scroller.appendChild(editorList);
          panel.appendChild(scroller);
          panel.appendChild(buildBar(true));
          document.documentElement.style.overflow = "hidden";
        }
        return { open };
      }
      var init_sheet = __esm({
        "core/pkjs/clay/builder/ts/theme/sheet.ts"() {
          init_overlay();
          init_io_panel();
          init_import_note();
          init_codec();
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

      // core/pkjs/clay/builder/ts/theme/init.ts
      var init_exports = {};
      __export(init_exports, {
        init: () => init
      });
      function init() {
        const self = this;
        const root = self.$element[0];
        const config = self.config || {};
        const rawModules = config.moduleOptions || [];
        const THUMBS = config.moduleThumbnails || {};
        const hidden = root.querySelector(".tb-value");
        const editButton = root.querySelector(".tb-edit-btn");
        const modules = buildThemeModules(panelsFor(rawModules, watchPlatform()));
        const palette = buildPalette(PEBBLE_COLORS_CSV);
        const argbByName = buildArgbByName(palette);
        const channels = [
          { key: "accent", label: "Accent" },
          { key: "value", label: "Value" },
          { key: "icon", label: "Icon" },
          { key: "subtitle", label: "Sub" }
        ];
        let colors = {};
        let headerless = {};
        let borderless = {};
        let onEdit = function() {
        };
        function persist() {
          hidden.value = serializeAppearance(colors, headerless, borderless);
          onEdit();
        }
        function setChannel(moduleValue, channelKey, byte) {
          if (!colors[moduleValue]) {
            colors[moduleValue] = { accent: null, value: null, icon: null, subtitle: null };
          }
          colors[moduleValue][channelKey] = byte;
          persist();
        }
        const picker = createPicker({
          channels,
          palette,
          argbByName,
          getColors: function() {
            return colors;
          },
          getHeaderless: function() {
            return headerless;
          },
          getBorderless: function() {
            return borderless;
          },
          setChannel
        });
        const rowBuilder = createRowBuilder({
          thumbs: THUMBS,
          channels,
          getColors: function() {
            return colors;
          },
          getHeaderless: function() {
            return headerless;
          },
          getBorderless: function() {
            return borderless;
          },
          persist,
          openPicker: picker.open
        });
        const sheet = createSheet({
          modules,
          buildRow: rowBuilder.buildRow,
          getHeaderless: function() {
            return headerless;
          },
          getBorderless: function() {
            return borderless;
          },
          serialize: function() {
            return serializeAppearance(colors, headerless, borderless);
          },
          applyImport: function(text) {
            const trimmed = text.trim();
            if (!looksLikeAppearance(trimmed)) {
              return false;
            }
            const parsed = parseAppearance(trimmed);
            colors = parsed.colors;
            headerless = parsed.headerless;
            borderless = parsed.borderless;
            persist();
            return true;
          },
          restore: function(text) {
            root._tbSet(text);
          },
          watchEdits: function(listener) {
            onEdit = listener;
          },
          resetAll: function() {
            colors = {};
            headerless = {};
            borderless = {};
          },
          persist,
          openColourAll: function(onApplied) {
            picker.openAll(modules, function(picks) {
              if (Object.keys(picks).length === 0) {
                return;
              }
              colourAll(colors, modules, picks, argbByName);
              persist();
              onApplied();
            });
          },
          picker,
          onDone: function() {
            persist();
            self.trigger("change");
          }
        });
        editButton.addEventListener("click", sheet.open);
        root._tbSet = function(value) {
          const parsed = parseAppearance(value);
          colors = parsed.colors;
          headerless = parsed.headerless;
          borderless = parsed.borderless;
          persist();
        };
        root._tbGet = function() {
          return serializeAppearance(colors, headerless, borderless);
        };
        root._tbSet(hidden.value || "");
      }
      var init_init = __esm({
        "core/pkjs/clay/builder/ts/theme/init.ts"() {
          init_palette();
          init_codec();
          init_model();
          init_watch();
          init_bulk();
          init_picker();
          init_rows();
          init_sheet();
        }
      });

      // core/pkjs/clay/builder/component-entry.js
      var require_component_entry = __commonJS({
        "core/pkjs/clay/builder/component-entry.js"(exports, module) {
          init_thumbs();
          init_overlay();
          init_io_panel();
          init_import_note();
          init_palette();
          init_codec();
          init_model();
          init_bulk();
          init_preview();
          init_picker();
          init_rows();
          init_sheet();
          init_init();
          module.exports = (init_init(), __toCommonJS(init_exports));
        }
      });
      return require_component_entry();
    })();

    __clayComponent.init.call(this);
  }
};
