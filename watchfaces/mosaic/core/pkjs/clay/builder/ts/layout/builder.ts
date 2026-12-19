/**
 * The layout builder itself, shared by every mosaic face: reads the config Clay hands in, keeps the
 * placed blocks, renders the grid and the palette, and hooks up the buttons, the drag engine, and the
 * manipulator handles. Each face's init hands in its grid rules, its starters, and its help text.
 *
 * This is a Clay builder piece. esbuild bundles it into the component's initialize, so it reaches
 * siblings through the imports below and sticks to browser APIs.
 */

import { GRID_ROWS, GRID_COLS, occupancyGrid, sizeKey } from './grid';
import { addRoundPictures, fillRoundVisual, roundCellAt, roundGrid, roundSize } from './round';
import type { RoundPanels, RoundRing } from './round';
import { addSquareFace, squareCellAt, squareSize } from './square';
import type { SquareField } from './square';
import { buildModuleList, modInfo, thumbFor, fillBlockVisual } from './visuals';
import { createDragEngine } from './drag';
import { EMPTY_LAYOUT, serializeLayout } from './wire';
import { ALL_ICON, PALETTE_GROUPS } from './palette-groups';
import { assignedLabels, PANEL_KINDS } from './plugin-panels';
import { panelsFor, watchPlatform } from './watch';
import { createPalette } from '../../../../../../paf/ts/clay/builder/ts/shared/palette';
import { createPluginWarnings } from '../../../../../../paf/ts/clay/builder/ts/shared/plugin-warnings';
import { createOverlayHost } from '../../../../../../paf/ts/clay/builder/ts/shared/overlay';
import { buildIoPanel } from '../../../../../../paf/ts/clay/builder/ts/shared/io-panel';
import { showImportNote } from '../shared/import-note';
import { buildLayoutList } from './layout-list';
import type { LayoutList } from './layout-list';
import { readLibrary, seedLibrary, writeLibrary, storePresent, ROLE_NONE, THEME_DAY } from './library';
import type { LayoutLibrary, WatchLayouts } from './library';
import type { Block, ClayComponentInstance, ModuleInfo, RawModule, SizeKey, Thumbs } from '../types';

/** One starter button. */
export interface Starter {
  id: string;
  name: string;
}

/** What a face's builder does differently from its siblings. */
export interface BuilderFace {
  /** The line of help over the grid. */
  help: string;
  /** The sizes its panels come in, in the order of the palette's tabs. */
  sizes: Array<{ w: number; h: number; label: string; key: SizeKey }>;
  /** The starter buttons, in order. */
  starters: Starter[];
  /** The starter layouts by id. */
  layouts: Record<string, string>;
  /** The face on a round watch: the starters by the same ids, and the ring its panels follow. */
  round: { layouts: Record<string, string>; ring: RoundRing };
  /** Where the panels sit on the square watch, for a face whose grid is drawn over its own picture. */
  square?: SquareField;
  parse(layout: string): Block[];
  canPlace(blocks: Block[], row: number, col: number, w: number, h: number, ignoreIdx?: number): boolean;
  snapDrop(target: { r: number; c: number }, w: number, h: number): { row: number; col: number };
  /**
   * The class of a cell the face draws itself, so no panel goes there, or empty for a free one. Those cells
   * show, so the grid reads as the whole screen.
   */
  ownCell?(row: number, col: number): string;
}

/** The set/get handles init hangs on the root element for the manipulator. */
interface LbHooks {
  _lbSet(value: string): void;
  _lbGet(): string;
}

/**
 * Builds the layout editor into the component's element and hangs the set and get hooks the manipulator
 * reads.
 *
 * @param self The component Clay is setting up.
 * @param face What this face does its own way.
 */
export function buildLayoutEditor(self: ClayComponentInstance, face: BuilderFace): void {
  const root = self.$element[0] as HTMLElement & LbHooks;
  const cfg = self.config || {};
  const rawModules: RawModule[] = cfg.moduleOptions || [];
  const THUMBS: Thumbs = cfg.moduleThumbnails || {}; // label -> { sizeKey -> data url } of real panel shots

  // only a page opened for a round watch has these, and then the grid is drawn as that watch
  const ROUND = (cfg as { roundPanels?: RoundPanels }).roundPanels;
  const RING = roundGrid(face.round.ring);

  if (ROUND) {
    addRoundPictures(root, RING, ROUND);
  }

  // the bare face on the square watch, for a face that draws more than its panels
  const picture = (cfg as { squareFace?: string }).squareFace;
  const SQUARE = !ROUND && picture ? face.square : undefined;

  if (SQUARE && picture) {
    addSquareFace(root, SQUARE, picture);
  }

  /** The cell under a point on a grid drawn as the watch itself, or undefined to let the drag engine work it out. */
  function watchCellAt(): ((x: number, y: number) => { r: number; c: number }) | undefined {
    if (ROUND) {
      return (x, y) => roundCellAt(RING, x, y);
    }

    return SQUARE ? (x, y) => squareCellAt(SQUARE, x, y) : undefined;
  }

  const hidden = root.querySelector('.lb-value') as HTMLInputElement;
  const gridEl = root.querySelector('.lb-grid') as HTMLElement;
  const paletteContainer = root.querySelector('.lb-palette-container') as HTMLElement;

  // the warning for a placed panel the phone has no plugin for sits under the watch, above the palette
  const warnings = createPluginWarnings({
    root: root,
    after: root.querySelector('.lb-watch') as HTMLElement,
    panelKinds: PANEL_KINDS,
  });

  (root.querySelector('.lb-help') as HTMLElement).textContent = face.help;

  let blocks: Block[] = [];

  /** One of the page's hidden stores, by its class, or an empty string for one the page does not have. */
  function storeValue(selector: string): string {
    const input = document.querySelector(selector) as HTMLInputElement | null;

    return input ? input.value : '';
  }

  /** What the watch wears, which has to be read before the first publish writes over the stores. */
  function readWorn(): WatchLayouts {
    return {
      day: hidden.value,
      night: storeValue('.gl-night'),
      quiet: storeValue('.gl-quiet'),
      dayTheme: storeValue('.gl-theme'),
      nightTheme: storeValue('.gl-night-theme'),
      quietTheme: storeValue('.gl-quiet-theme'),
    };
  }

  let worn = readWorn();

  // the saved layouts, and which one shows by day, at night, and during Quiet Time
  const library = seedLibrary(readLibrary(), worn);

  /** Takes on another library, in the one object the list and everything here share. */
  function adopt(next: LayoutLibrary): void {
    Object.assign(library, next);
  }

  // whether the library above came from the page or is just the empty default. Clay builds page
  // items in order and attaches each only after setting it, so if this component is ever built
  // before its stores the read above finds nothing. writing that back would wipe every saved layout
  // on the first edit, so nothing is written until a read has actually worked
  let loaded = storePresent();

  /**
   * The only place the library is written, so the guard above cannot be routed around.
   *
   * Everything that changes the library comes through here, whether it is a drag, a preset, an
   * import, a layout opened, or a job given. Before the store has been read, a write would land blank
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
   * open one would publish the wrong layout the moment you opened another.
   */
  function publish(): void {
    library.layouts[selected()] = serializeLayout(blocks);
    save();

    hidden.value = library.layouts[library.day] || EMPTY_LAYOUT;
    self.trigger('change');

    pushAssigned('.gl-night', library.night);
    pushAssigned('.gl-quiet', library.quiet);
    pushStore('.gl-theme', String(library.themes[library.day]));
    pushStore('.gl-night-theme', themeFor(library.night));
    pushStore('.gl-quiet-theme', themeFor(library.quiet));

    // every layout the watch shows, since the watch starts a panel's readings on any of them
    warnings.update(assignedLabels(library, face.parse, function (module) {
      return modInfo(MODULES, module).label;
    }));
  }

  /** The theme the watch is sent for a job. With no layout on the job the watch keeps the day's. */
  function themeFor(index: number): string {
    return String(index === ROLE_NONE ? THEME_DAY : library.themes[index]);
  }

  /**
   * Writes one assigned layout into the hidden store the watch reads it from.
   *
   * An unassigned job sends the empty layout, which is how the watch is told to stop using it.
   */
  function pushAssigned(selector: string, index: number): void {
    pushStore(selector, index === ROLE_NONE ? EMPTY_LAYOUT : library.layouts[index] || EMPTY_LAYOUT);
  }

  /** Writes a hidden store. A page without it just skips it, which is what a face with no such layout looks like. */
  function pushStore(selector: string, value: string): void {
    const input = document.querySelector(selector) as HTMLInputElement | null;

    // only when it moved, so dragging around the day grid does not spam Clay with saves
    if (input && input.value !== value) {
      input.value = value;
      input.dispatchEvent(new Event('change'));
    }
  }

  // the list owns which layout is being edited. asking it, rather than keeping a second copy
  // here, is what stops the two drifting apart and writing an edit into the wrong layout
  let list: LayoutList | null = null;

  function selected(): number {
    return list ? list.selected() : library.day;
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

  /** Lays a placed panel over its cells and draws it, on the grid or in a layout's picture. */
  function drawBlock(el: HTMLElement, b: Block): void {
    const key = sizeKey(b.w, b.h);
    const strip = stripFor(b.module, key);

    el.style.gridRow = b.row + 1 + ' / span ' + b.h;
    el.style.gridColumn = b.col + 1 + ' / span ' + b.w;

    if (strip) {
      fillRoundVisual(el, RING, strip, b);
    } else {
      // a round watch has no picture of a panel it can't show, so that one is drawn as its icon and name
      fillBlockVisual(el, ROUND ? null : thumbFor(THUMBS, MODULES, b.module, key), modInfo(MODULES, b.module), b.w);
    }
  }

  /** Draws a whole layout as a picture for its row in the list, with the parts the face draws itself. */
  function drawPicture(host: HTMLElement, layout: string): void {
    const pic = document.createElement('div');

    pic.className = 'lb-pic';

    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const own = face.ownCell ? face.ownCell(r, c) : '';

        if (own) {
          const cell = document.createElement('div');

          cell.className = 'lb-cell ' + own;
          cell.style.gridRow = String(r + 1);
          cell.style.gridColumn = String(c + 1);
          pic.appendChild(cell);
        }
      }
    }

    face.parse(layout).forEach(function (b) {
      const el = document.createElement('div');

      el.className = 'lb-pic-block';
      drawBlock(el, b);
      pic.appendChild(el);
    });

    host.appendChild(pic);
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

        const own = face.ownCell ? face.ownCell(r, c) : '';

        cell.className = 'lb-cell' + (own && ' blocked ' + own) + (grid[r][c] !== null ? ' occupied' : '');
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
        const el = document.createElement('div');

        el.className = 'lb-block' + (b.h >= 2 ? ' big' : '');
        drawBlock(el, b);

        el.addEventListener('pointerdown', function (e) {
          engine.armBlockDrag(idx, e as PointerEvent);
        });

        gridEl.appendChild(el);
      })(i);
    }

    (root.querySelector('.lb-watch') as HTMLElement).className = 'lb-watch lb-theme-' + library.themes[selected()];

    if (list) {
      list.redrawOpen();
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
      canPlace: face.canPlace,
      snapDrop: face.snapDrop,
      cellAt: watchCellAt(),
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
      if (SQUARE) {
        fillBlockVisual(ghost, thumbFor(THUMBS, MODULES, dragged.value, sizeKey(dragged.w, dragged.h)), modInfo(MODULES, dragged.value), dragged.w);
        Object.assign(ghost.style, squareSize(SQUARE, dragged.h));
        return true;
      }

      const strip = stripFor(dragged.value, sizeKey(dragged.w, dragged.h));

      if (!strip) {
        return false;
      }

      // the panel as it looks in the second row, where the ring leaves it nearly whole, or the nearest spot the
      // face lets it go, since a strip has no picture of it anywhere else
      const spot = face.snapDrop({ r: 1, c: 2 }, dragged.w, dragged.h);
      const size = roundSize(RING, spot.row, dragged.w, dragged.h);

      fillRoundVisual(ghost, RING, strip, { row: spot.row, col: spot.col, w: dragged.w, h: dragged.h });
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
    sizes: face.sizes.map(function (size) {
      return { key: size.key, wide: size.w === GRID_COLS, label: size.label };
    }),
    allIcon: ALL_ICON,
    showNames: true,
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

  const layouts = ROUND ? face.round.layouts : face.layouts;
  const startersHost = root.querySelector('.lb-starters') as HTMLElement;

  face.starters.forEach(function (starter) {
    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'lb-btn lb-preset';
    button.dataset.preset = starter.id;
    button.textContent = starter.name;
    button.addEventListener('click', function () {
      replaceAll(face.parse(layouts[starter.id]));
    });
    startersHost.appendChild(button);
  });

  list = buildLayoutList(root, library, {
    getCurrent: function () {
      return serializeLayout(blocks);
    },
    drawPicture: drawPicture,
    onOpen: function () {
      // the kept grid belongs to the layout being left
      undoBlocks = null;
      blocks = face.parse(library.layouts[selected()]);
      render();
    },
    // a theme changes how the grid looks as well as what is sent
    onChange: render,
  });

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
          const parsed = face.parse(text);

          // text with no panels in it, such as a colours string pasted here, would empty the grid.
          // the popup stays open and says why. a blank box clears the grid
          if (parsed.length === 0 && text.trim() !== '' && text.trim() !== EMPTY_LAYOUT) {
            showImportNote(panel, 'lb-io-note', 'lb-io-btns', 'That text has no layout in it, so yours has not changed.');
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
    const blank = library.layouts.every(function (layout) { return layout === EMPTY_LAYOUT; });

    // a library with nothing in it takes on everything the watch wears, not only the day layout
    if (blank) {
      worn.day = value || '';
      adopt(seedLibrary(library, worn));
    } else {
      library.layouts[library.day] = value || EMPTY_LAYOUT;
    }

    undoBlocks = null;

    // only follow it onto the grid while the day layout is the one being edited. Clay seeds this
    // at open, and yanking the user off the layout they were on would be its own small betrayal
    if (blank || selected() === library.day) {
      showDay();
    } else {
      publish();
    }
  };

  /** Opens the day layout on the grid and in the list. The list goes first, since it says which layout the grid is. */
  function showDay(): void {
    blocks = face.parse(library.layouts[library.day]);

    if (list) {
      list.openDay();
    }

    render();
  }

  root._lbGet = function () {
    return library.layouts[library.day] || EMPTY_LAYOUT;
  };

  showDay();

  // and once the page has finished building, pick up anything that arrived late. this is the
  // safety net for the ordering above: if the stores were not there at initialize, they are now
  if (!loaded) {
    setTimeout(function () {
      if (!storePresent()) {
        return; // no store on this page at all, so there is nothing to lose
      }

      const saved = readLibrary();

      if (saved.layouts.some(function (layout) { return layout !== EMPTY_LAYOUT; })) {
        worn = readWorn();
        adopt(seedLibrary(saved, worn));
        undoBlocks = null;
      }

      loaded = true;
      showDay();
    }, 0);
  }
}
