/**
 * The layout builder's wiring: reads the config Clay hands in, keeps the
 * placed blocks, renders the grid and the palette, and hooks up the
 * buttons, the drag engine, and the manipulator handles.
 *
 * This is a Clay builder piece. esbuild bundles it into the component's
 * initialize and calls init there with the component as this, so it reaches
 * siblings through the imports below and sticks to browser APIs.
 */

import { BLOCK_SIZES, GRID_ROWS, GRID_COLS, sizeKey, canPlace, snapDrop, occupancyGrid } from './geometry';
import { addRoundPictures, fillRoundVisual, roundCellAt, roundSize } from './round';
import type { RoundPanels } from './round';
import { serializeLayout, parseLayoutString, EMPTY_LAYOUT } from './codec';
import { LAYOUT_PRESETS, ROUND_PRESETS } from './presets';
import { buildModuleList, modInfo, thumbFor, fillBlockVisual } from '../../../../../../../core/pkjs/clay/builder/ts/layout/visuals';
import { createDragEngine } from '../../../../../../../core/pkjs/clay/builder/ts/layout/drag';
import { PALETTE_GROUPS } from '../../../../../../../core/pkjs/clay/builder/ts/layout/palette-groups';
import { assignedLabels, PANEL_KINDS } from '../../../../../../../core/pkjs/clay/builder/ts/layout/plugin-panels';
import { panelsFor, watchPlatform } from '../../../../../../../core/pkjs/clay/builder/ts/layout/watch';
import { createPalette } from '../../../../../../../paf/ts/clay/builder/ts/shared/palette';
import { createPluginWarnings } from '../../../../../../../paf/ts/clay/builder/ts/shared/plugin-warnings';
import { createOverlayHost } from '../../../../../../../paf/ts/clay/builder/ts/shared/overlay';
import { buildIoPanel } from '../../../../../../../paf/ts/clay/builder/ts/shared/io-panel';
import { showImportNote } from '../../../../../../../core/pkjs/clay/builder/ts/shared/import-note';
import { buildModesBar, readLibrary, seedLibrary, writeLibrary, storePresent, ROLE_NONE } from '../../../../../../../core/pkjs/clay/builder/ts/layout/modes';
import type { ModesBar } from '../../../../../../../core/pkjs/clay/builder/ts/layout/modes';
import type { Block, ClayComponentInstance, ModuleInfo, RawModule, Thumbs } from '../../../../../../../core/pkjs/clay/builder/ts/types';

/** The set/get handles init hangs on the root element for the manipulator. */
interface LbHooks {
  _lbSet(value: string): void;
  _lbGet(): string;
}

/**
 * Builds the layout editor into the component's element and hangs the set/get
 * hooks the manipulator reads. Clay serializes this and re-runs it inside the
 * config webview, so everything it needs has to be inlined by the generator.
 */
export function init(this: ClayComponentInstance): void {
  // eslint-disable-next-line @typescript-eslint/no-this-alias
  const self = this;
  const root = self.$element[0] as HTMLElement & LbHooks;
  const cfg = self.config || {};
  const rawModules: RawModule[] = cfg.moduleOptions || [];
  const THUMBS: Thumbs = cfg.moduleThumbnails || {}; // label -> { sizeKey -> data url } of real panel shots

  // only a page opened for a round watch has these, and then the grid is drawn as that watch
  const ROUND = (cfg as { roundPanels?: RoundPanels }).roundPanels;

  if (ROUND) {
    addRoundPictures(root, ROUND);
  }

  const hidden = root.querySelector('.lb-value') as HTMLInputElement;
  const gridEl = root.querySelector('.lb-grid') as HTMLElement;
  const paletteContainer = root.querySelector('.lb-palette-container') as HTMLElement;
  const modesHost = root.querySelector('.lb-modes') as HTMLElement;

  // the warning for a placed panel the phone has no plugin for sits under the watch, above the palette
  const warnings = createPluginWarnings({
    root: root,
    after: root.querySelector('.lb-middle-wrap') as HTMLElement,
    panelKinds: PANEL_KINDS,
  });

  let blocks: Block[] = [];

  // the saved layouts, and which one shows by day, at night, and during Quiet Time. seeded from
  // whatever the watch already had, so an upgrade finds its existing design sitting in layout 1
  const library = seedLibrary(readLibrary(), hidden.value || '');

  // whether the library above came from the page or is just the empty default. Clay builds page
  // items in order and attaches each only after setting it, so if this component is ever built
  // before its stores the read above finds nothing. writing that back would wipe every saved layout
  // on the first edit, so nothing is written until a read has actually worked
  let loaded = storePresent();

  /**
   * The only place the library is written, so the guard above cannot be routed around.
   *
   * Everything that changes the library comes through here, whether it is a drag, a preset, an
   * import, a tab switch, or an assignment. Before the store has been read, a write would land blank
   * grids on top of the user's real ones.
   */
  function save(): void {
    if (loaded) {
      writeLibrary(library);
    }
  }

  /**
   * Push every wire value out: the day layout into the hidden input the manipulator reads, and
   * each assigned layout into the page item the watch takes it from.
   *
   * Called on every render whichever layout is being edited, because the grid on screen is only
   * one of several and the ones that ship are whichever the assignments name. Writing only the
   * selected one would publish the wrong layout the moment you tabbed away from the day grid.
   */
  function publish(): void {
    library.layouts[selected()] = serializeLayout(blocks);
    save();

    hidden.value = library.layouts[library.day] || EMPTY_LAYOUT;
    self.trigger('change');

    pushAssigned('.gl-night', library.night);
    pushAssigned('.gl-quiet', library.quiet);

    // every layout the watch shows, since the watch starts a panel's readings on any of them
    warnings.update(assignedLabels(library, parseLayoutString, function (module) {
      return modInfo(MODULES, module).label;
    }));
  }

  /**
   * Writes one assigned layout into the hidden store the watch reads it from.
   *
   * An unassigned job sends the empty layout, which is how the watch is told to stop using it. A
   * page without that store just skips it, which is what a face with no such layout looks like.
   */
  function pushAssigned(selector: string, index: number): void {
    const input = document.querySelector(selector) as HTMLInputElement | null;

    if (!input) {
      return;
    }

    const value = index === ROLE_NONE ? EMPTY_LAYOUT : library.layouts[index] || EMPTY_LAYOUT;

    // only when it moved, so dragging around the day grid does not spam Clay with saves
    if (input.value !== value) {
      input.value = value;
      input.dispatchEvent(new Event('change'));
    }
  }

  // the modes bar owns which layout is being edited. asking it, rather than keeping a second copy
  // here, is what stops the two drifting apart and writing an edit into the wrong layout
  let modes: ModesBar | null = null;

  function selected(): number {
    return modes ? modes.selected() : library.day;
  }

  const MODULES = buildModuleList(rawModules);

  const undoBtn = root.querySelector('.lb-btn-undo') as HTMLButtonElement | null;

  // the grid from before the last Clear, preset, or import, which each replace the whole layout at
  // once, and the layout that replace left. Undo only works while the grid still matches it, so a
  // drag that puts a panel back keeps it and an edit that sticks turns it off
  let undoBlocks: Block[] | null = null;
  let undoAfter = '';

  /** Swaps the whole grid for another, keeping the old one for Undo. */
  function replaceAll(next: Block[]): void {
    undoBlocks = blocks;
    blocks = next;
    undoAfter = serializeLayout(blocks);
    render();
  }

  /** Whether Undo would step back over the last replace, rather than over later edits too. */
  function canUndo(): boolean {
    return undoBlocks !== null && serializeLayout(blocks) === undoAfter;
  }

  /** Where a panel's round pictures start, or null on a square watch or for a panel with none. */
  function stripFor(module: number, key: string): string | null {
    return ROUND ? thumbFor(ROUND.at, MODULES, module, key) : null;
  }

  function render(): void {
    if (undoBtn) {
      undoBtn.disabled = !canUndo();
    }

    gridEl.innerHTML = '';
    const grid = occupancyGrid(blocks);

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const cell = document.createElement('div');

        cell.className = 'lb-cell' + (grid[r][c] !== null ? ' occupied' : '');
        cell.style.gridRow = String(r + 1);
        cell.style.gridColumn = String(c + 1);
        cell.dataset.row = String(r);
        cell.dataset.col = String(c);
        gridEl.appendChild(cell);
      }
    }

    for (let i = 0; i < blocks.length; i++) {
      (function (idx) {
        const b = blocks[idx];
        const info = modInfo(MODULES, b.module);
        const el = document.createElement('div');

        el.className = 'lb-block' + (b.h >= 2 ? ' big' : '');
        el.style.gridRow = b.row + 1 + ' / span ' + b.h;
        el.style.gridColumn = b.col + 1 + ' / span ' + b.w;

        const key = sizeKey(b.w, b.h) || '';
        const strip = stripFor(b.module, key);

        if (strip) {
          fillRoundVisual(el, strip, b);
        } else {
          // a round watch has no picture of a panel it can't show, so that one is drawn as its icon and name
          fillBlockVisual(el, ROUND ? null : thumbFor(THUMBS, MODULES, b.module, key), info, b.w);
        }

        el.addEventListener('pointerdown', function (e) {
          engine.armBlockDrag(idx, e as PointerEvent);
        });

        gridEl.appendChild(el);
      })(i);
    }

    publish();

    palette.markPlaced(blocks.map(function (b) {
      return b.module;
    }));
  }

  const engine = createDragEngine({
    gridEl: gridEl,
    // the grid rules are this face's, so the shared engine is told them rather than importing them
    geometry: {
      rows: GRID_ROWS,
      cols: GRID_COLS,
      sizeKey: sizeKey,
      canPlace: canPlace,
      snapDrop: snapDrop,
      cellAt: ROUND ? roundCellAt : undefined,
    },
    getBlocks: function () {
      return blocks;
    },
    render: render,
    modInfo: function (value): ModuleInfo {
      return modInfo(MODULES, value);
    },
    thumbFor: function (value, key) {
      return thumbFor(THUMBS, MODULES, value, key);
    },
    drawGhost: function (ghost, dragged) {
      const strip = stripFor(dragged.value, sizeKey(dragged.w, dragged.h) || '');

      if (!strip) {
        return false;
      }

      // the panel as it looks in the second row, where the ring leaves it nearly whole
      const size = roundSize(dragged.w, dragged.h);

      fillRoundVisual(ghost, strip, { row: 1, col: 2, w: dragged.w, h: dragged.h });
      ghost.style.width = size.width + 'px';
      ghost.style.height = size.height + 'px';
      return true;
    },
  });

  // the palette under the grid: a tab per size, then a group row so each list stays short
  const palette = createPalette({
    container: paletteContainer,
    // only the palette leaves them out. a layout from a watch with the sensor still names its panels
    modules: panelsFor(MODULES, watchPlatform()),
    groups: PALETTE_GROUPS,
    sizes: BLOCK_SIZES.map(function (size) {
      return { key: size.key, wide: size.w === GRID_COLS };
    }),
    thumbFor: function (value, key) {
      return thumbFor(THUMBS, MODULES, value, key);
    },
    onPick: function (module, key, event) {
      engine.startDragFromPalette(module, key, event);
    },
  });

  (root.querySelector('.lb-btn-clear') as HTMLElement).addEventListener('click', function () {
    replaceAll([]);
  });

  if (undoBtn) {
    undoBtn.addEventListener('click', function () {
      if (undoBlocks && canUndo()) {
        blocks = undoBlocks;
        undoBlocks = null;
        render();
      }
    });
  }

  const presets = ROUND ? ROUND_PRESETS : LAYOUT_PRESETS;
  const presetBtns = root.querySelectorAll<HTMLElement>('.lb-preset');

  for (let i = 0; i < presetBtns.length; i++) {
    presetBtns[i].addEventListener('click', function (e) {
      const id = (e.target as HTMLElement).getAttribute('data-preset') || '';

      if (presets[id]) {
        replaceAll(parseLayoutString(presets[id]));
      }
    });
  }

  if (modesHost) {
    modes = buildModesBar(modesHost, library, {
      getCurrent: function () {
        return serializeLayout(blocks);
      },
      onSelect: function (layout) {
        // the kept grid belongs to the layout being left
        undoBlocks = null;
        blocks = parseLayoutString(layout);
        render();
      },
      onAssign: function () {
        publish();
      },
      save: save,
    });
  }

  const overlay = createOverlayHost('lb-overlay', 'lb-panel', true);

  const ioBtn = root.querySelector('.lb-btn-io');

  if (ioBtn) {
    ioBtn.addEventListener('click', function () {
      const panel = overlay.open();

      buildIoPanel(panel, {
        title: 'Import / Export Layout',
        css: { title: 'lb-title', textarea: 'lb-io-textarea', buttons: 'lb-io-btns', button: 'lb-io-btn' },
        value: serializeLayout(blocks),
        copyResetMs: 2000,
        onApply: function (text) {
          const parsed = parseLayoutString(text);

          // text with no panels in it, such as a colours string pasted here, would empty the grid.
          // the popup stays open and says why. a blank box clears the grid
          if (parsed.length === 0 && text.trim() !== '' && text.trim() !== EMPTY_LAYOUT) {
            showImportNote(panel, 'lb-io-note', 'lb-io-btns', 'No panels found in that text, so your layout is unchanged.');
            return;
          }

          replaceAll(parsed);
          overlay.close();
        },
      });
    });
  }

  // the manipulator speaks the day layout only, which is what LAYOUT means. setting it writes
  // into whichever layout is assigned to day rather than whatever happens to be on screen
  root._lbSet = function (value) {
    library.layouts[library.day] = value || EMPTY_LAYOUT;
    undoBlocks = null;

    // only follow it onto the grid while the day layout is the one being edited. Clay seeds this
    // at open, and yanking the user off the tab they were on would be its own small betrayal
    if (selected() === library.day) {
      blocks = parseLayoutString(library.layouts[library.day]);
      render();
    } else {
      publish();
    }
  };

  root._lbGet = function () {
    return library.layouts[library.day] || EMPTY_LAYOUT;
  };

  blocks = parseLayoutString(library.layouts[library.day]);
  render();

  // and once the page has finished building, pick up anything that arrived late. this is the
  // safety net for the ordering above: if the stores were not there at initialize, they are now
  if (!loaded) {
    setTimeout(function () {
      if (!storePresent()) {
        return; // no store on this page at all, so there is nothing to lose
      }

      const saved = readLibrary();

      if (saved.layouts.some(function (layout) { return layout !== EMPTY_LAYOUT; })) {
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
