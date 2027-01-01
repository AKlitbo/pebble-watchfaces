/**
 * The scripts the recorded saves run, and the scenes they run in: each face on each watch, opened fresh,
 * from the 2.0.0 Clay page, and with a full plugin library.
 *
 * A step works out what it taps from the page as it stands, such as the first free spot for a size, so one
 * script runs on both faces and both watches. The openings are literal files, so a change to how the page
 * reads or writes a Doc shows in what gets saved rather than in where it starts.
 */

import fs from 'node:fs';
import path from 'node:path';
import { pickOptions } from '../../../../paf/ts/readings/plugin-panels';
import type { PanelDef } from '../../../../paf/ts/readings/plugin-panels';
import type { SizeKey } from '../../../pkjs/types';
import { newEditId, variationEditId } from '../../../../paf/plugins/settings/app/plugins/editor/plugin-editor.ts';
import { stampedTile } from '../../../../paf/plugins/settings/app/plugins/plugin-view';
import { firstSpot } from '../../models/grid-spots';
import { spanOf } from '../../../../paf/plugins/settings/app/plugins/model';
import type { Placed, Tile } from '../../services/store/doc';
import { pinned } from '../../services/store/store';
import { headerBack } from '../../../../paf/plugins/settings/app/plugins/ports';
import { choose, enter, leave, options, tap, type } from './harness';
import type { FaceName, Run, Scene, Step } from './harness';

const OPENINGS = path.join(import.meta.dirname, 'openings');

/** The colours a Look colour step sets, one per channel, all five so the save moves to the ~7 string. */
const FIVE = { accent: 0xf0, value: 0xfc, icon: 0xc3, subtitle: 0xcc, background: 0xc0 };

/** More rows and columns than either face's grid has, so a scan for a spot covers the whole watch. */
const GRID_ROWS = 8;
const GRID_COLS = 6;

/** The layout open in the builder. */
function open(run: Run): number {
  return run.store().state.open;
}

/** The blocks on a layout. */
function blocksOf(run: Run, layout = open(run)): Placed[] {
  return run.store().doc.layouts[layout].blocks;
}

/** The built-in panels this watch offers, by id, leaving out Empty and the plugin panel ids. */
function builtIns(run: Run): { value: number; sizes: string[] }[] {
  const first = run.face.data.pluginFirstId;

  return run
    .store()
    .offered.filter((module) => module.value !== 0 && (first === null || module.value < first))
    .map((module) => ({ value: module.value, sizes: module.sizes || [] }));
}

/** The face's sizes, smallest first as the palette lists them. */
function sizes(run: Run): SizeKey[] {
  return run.face.sizes.map((size) => size.key);
}

/**
 * A built-in panel not on the layout and a free spot that takes it, smallest size first, or null when the
 * layout has room for none.
 */
function freeTile(run: Run, layout = open(run)): { tile: Tile; row: number; col: number } | null {
  const blocks = blocksOf(run, layout);

  for (const size of sizes(run)) {
    const spot = firstSpot(run.face, blocks, size);
    const module = builtIns(run).find((each) => each.sizes.includes(size) && !blocks.some((block) => block.module === each.value && !block.plugin));

    if (spot && module) {
      return { tile: { kind: 'module', module: module.value, size }, row: spot.row, col: spot.col };
    }
  }

  return null;
}

/** The first built-in block on the layout, which the look steps work on. */
function firstBuiltIn(run: Run): Placed {
  const found = blocksOf(run).find((block) => !block.plugin);

  if (!found) {
    throw new Error('the layout has no built-in panel');
  }

  return found;
}

/** The size key a block sits at. */
function sizeOf(block: Placed): SizeKey {
  return (block.h + 'x' + block.w) as SizeKey;
}

/** The library panel the steps made, by name. */
function panelNamed(run: Run, name: string): PanelDef {
  const found = run.store().doc.library.find((panel) => panel.name === name);

  if (!found) {
    throw new Error('the library has no panel named ' + name);
  }

  return found;
}

/** Makes room for a size on the open layout by taking off its last blocks until the size fits. */
function roomFor(run: Run, size: SizeKey): void {
  while (!firstSpot(run.face, blocksOf(run), size) && blocksOf(run).length > 0) {
    const blocks = blocksOf(run);

    run.act(() => run.store().change({ type: 'remove', layout: open(run), id: blocks[blocks.length - 1].id }));
  }
}

/** A step that sends one change, worked out from the page as it stands. */
function change(name: string, make: (run: Run) => Parameters<ReturnType<Run['store']>['change']>[0] | null): Step {
  return {
    name,
    run(run) {
      const made = make(run);

      if (made) {
        run.act(() => run.store().change(made));
      }
    },
  };
}

/** A step that dispatches one action. */
function action(name: string, make: (run: Run) => Parameters<ReturnType<Run['store']>['dispatch']>[0]): Step {
  return { name, run: (run) => run.act(() => run.store().dispatch(make(run))) };
}

const undo = (): Step => action('undo', () => ({ type: 'undo' }));
const redo = (): Step => action('redo', () => ({ type: 'redo' }));

/** The Home Hub plugin from the dev page's made up phone, with its sensors and the living room. */
function homeHub(run: Run) {
  const plugin = pickOptions(run.catalogue).plugins.find((each) => each.name === 'Home Hub');

  if (!plugin) {
    throw new Error('the made up phone has no Home Hub');
  }

  const source = plugin.sources[0];

  return { plugin, source, living: source.instances[0], garage: source.instances[1] };
}

/**
 * Places a complication at Small the way the Plugins page does: its Edit opens the edit view at that size, Place
 * puts it on the open layout, and back closes the view.
 */
function placeComplication(name: string, complication: number): Step {
  return {
    name,
    run(run) {
      run.act(() => run.store().dispatch({ type: 'page', page: 'plugins' }));
      run.act(() => run.store().dispatch({ type: 'areaTab', tab: 'complications' }));
      run.act(() => run.store().dispatch({ type: 'edit', id: variationEditId(run.store().doc.library, complication, '1x2') }));
      run.act(() => run.editor().place());
      run.act(() => run.editor().done());
    },
  };
}

/** The steps on Build: placing, moving, swapping, removing, sizing, and each panel's header, border, and colours. */
const BUILD: Step[] = [
  change('remove the last panel', (run) => ({ type: 'remove', layout: open(run), id: blocksOf(run)[blocksOf(run).length - 1].id })),
  change('remove the first panel', (run) => ({ type: 'remove', layout: open(run), id: blocksOf(run)[0].id })),
  change('place a panel in the open spot', (run) => {
    const free = freeTile(run);

    return free && { type: 'place', layout: open(run), ...free };
  }),
  change('move the panel just placed', (run) => {
    const blocks = blocksOf(run);
    const index = blocks.length - 1;
    const block = blocks[index];

    // any other spot it fits, read across each row from the top
    for (let row = 0; row < GRID_ROWS; row++) {
      for (let col = 0; col < GRID_COLS; col++) {
        if ((row !== block.row || col !== block.col) && run.face.canPlace(blocks, row, col, block.w, block.h, index)) {
          return { type: 'move', layout: open(run), id: block.id, row, col };
        }
      }
    }

    return null;
  }),
  change('drop a panel on top of another', (run) => ({ type: 'move', layout: open(run), id: blocksOf(run)[0].id, row: blocksOf(run)[1].row, col: blocksOf(run)[1].col })),
  change('swap the first panel for another', (run) => {
    const block = firstBuiltIn(run);
    const size = sizeOf(block);
    const module = builtIns(run).find((each) => each.sizes.includes(size) && !blocksOf(run).some((other) => other.module === each.value));

    return module ? { type: 'swap', layout: open(run), id: block.id, tile: { kind: 'module', module: module.value, size } } : null;
  }),
  change('resize a panel to another size', (run) => {
    for (const block of blocksOf(run).filter((each) => !each.plugin)) {
      const module = builtIns(run).find((each) => each.value === block.module);

      for (const size of module ? module.sizes : []) {
        const span = spanOf(size as SizeKey);
        const others = blocksOf(run).map((each) => (each.id === block.id ? { ...each, w: 0, h: 0 } : each));

        if (size !== sizeOf(block) && run.face.canPlace(others, block.row, block.col, span.w, span.h)) {
          return { type: 'resize', layout: open(run), id: block.id, size: size as SizeKey };
        }
      }
    }

    return null;
  }),
  change('turn a panel header off', (run) => ({ type: 'flag', module: firstBuiltIn(run).module, size: sizeOf(firstBuiltIn(run)), flag: 'header', on: false })),
  change('turn a panel border off', (run) => ({ type: 'flag', module: firstBuiltIn(run).module, size: sizeOf(firstBuiltIn(run)), flag: 'border', on: false })),
  change('turn the header back on', (run) => ({ type: 'flag', module: firstBuiltIn(run).module, size: sizeOf(firstBuiltIn(run)), flag: 'header', on: true })),
  change('give a panel all five Look colours', (run) => ({ type: 'colours', module: firstBuiltIn(run).module, record: FIVE })),
  change('reset its background to the theme', (run) => ({ type: 'colours', module: firstBuiltIn(run).module, record: { ...FIVE, background: null } })),
  change('reset all its colours', (run) => ({ type: 'colours', module: firstBuiltIn(run).module, record: { accent: null, value: null, icon: null, subtitle: null, background: null } })),
  undo(),
  undo(),
  redo(),
  change('pick a theme for the layout', (run) => ({ type: 'theme', layout: open(run), theme: 3 })),
  { name: 'keep the watch in view', run: (run) => run.act(() => run.store().set(pinned(true))) },
  change('tap a tile to add it', (run) => {
    roomFor(run, sizes(run)[0]);

    const free = freeTile(run);

    return free && { type: 'add', layout: open(run), tile: free.tile };
  }),
  undo(),
  redo(),
];

/** The steps on Plugins & Complications: a plugin panel made, edited, copied, and deleted, and a complication placed. */
const PLUGINS: Step[] = [
  action('open Plugins & Complications', () => ({ type: 'page', page: 'plugins' })),
  {
    name: 'make a plugin panel and place it',
    run(run) {
      const hub = homeHub(run);

      roomFor(run, '1x2');
      run.act(() => run.store().dispatch({ type: 'areaTab', tab: 'plugins' }));
      run.act(() => run.store().dispatch({ type: 'edit', id: newEditId('1x2') }));
      run.act(() => run.editor().toggle(hub.plugin, hub.source, hub.living, hub.living.fields[0]));
      run.act(() => run.editor().rename('Lounge'));
      run.act(() => run.editor().done());
    },
  },
  {
    name: 'edit its colours and border',
    run(run) {
      run.act(() => run.store().dispatch({ type: 'page', page: 'plugins' }));
      run.act(() => run.store().dispatch({ type: 'edit', id: panelNamed(run, 'Lounge').id as string }));
      run.act(() => run.editor().set({ colours: { accent: '#FF0000', value: '#FFFF00', icon: '#0000FF', sub: '#00FF00', background: '#000055' }, border: false }));
      run.act(() => run.editor().done());
    },
  },
  {
    name: 'give it its own header text',
    run(run) {
      run.act(() => run.store().dispatch({ type: 'edit', id: panelNamed(run, 'Lounge').id as string }));
      run.act(() => run.editor().set({ header: 'own', ownText: 'HOME' }));
      run.act(() => run.editor().done());
    },
  },
  change('turn its header off from its sheet', (run) => ({ type: 'panelLook', id: panelNamed(run, 'Lounge').id as string, look: { header: 'off' } })),
  change('turn its header back on', (run) => ({ type: 'panelLook', id: panelNamed(run, 'Lounge').id as string, look: { header: headerBack(run.store().state, panelNamed(run, 'Lounge')) } })),
  change('duplicate it', (run) => ({ type: 'duplicatePanel', id: panelNamed(run, 'Lounge').id as string })),
  {
    name: 'delete the copy from its editor',
    run(run) {
      const copy = run.store().doc.library.find((panel) => panel.name !== 'Lounge' && panel.name.startsWith('Lounge'));

      if (!copy) {
        throw new Error('the library has no copy of Lounge');
      }

      run.act(() => run.store().dispatch({ type: 'edit', id: copy.id as string }));
      run.act(() => run.editor().remove());
    },
  },
  {
    name: 'make a two field panel that only saves',
    run(run) {
      const hub = homeHub(run);

      run.act(() => run.store().dispatch({ type: 'edit', id: newEditId('2x2') }));
      run.act(() => run.editor().toggle(hub.plugin, hub.source, hub.garage, hub.garage.fields[0]));
      run.act(() => run.editor().toggle(hub.plugin, hub.source, hub.garage, hub.garage.fields[1]));
      run.act(() => run.editor().rename('Garage'));
      run.act(() => run.editor().done());
    },
  },
  {
    name: 'make room for a complication',
    run: (run) => roomFor(run, '1x2'),
  },
  placeComplication('place a complication from its edit view', 2),
  change('resize the complication', (run) => {
    const block = blocksOf(run).find((each) => each.plugin && run.store().doc.library.some((panel) => panel.id === each.plugin && panel.complication === 2));

    return block ? { type: 'resize', layout: open(run), id: block.id, size: '1x4' } : null;
  }),
  undo(),
  redo(),
  action('back to Build', () => ({ type: 'page', page: null })),
];

/** The Layouts sheet, tapped as the wearer taps it: another layout, a starter, its name, its jobs, a copy, and a clear. */
const LAYOUTS: Step[] = [
  action('open the Layouts sheet', () => ({ type: 'sheet', sheet: 'layouts' })),
  { name: 'open layout 2', run: (run) => tap(run, run.find('.layouts-sheet-layout', /^2/)) },
  { name: 'start layout 2 from a starter', run: (run) => tap(run, run.find('.layouts-sheet-starter:not(.is-copy)')) },
  {
    name: 'name layout 2 and press Enter',
    run(run) {
      const box = run.find('.layouts-sheet-field input') as HTMLInputElement;

      type(run, box, 'Gym Day');
      enter(run, box);
    },
  },
  { name: 'use layout 2 for Night', run: (run) => tap(run, run.find('.layouts-sheet-chip', 'Night')) },
  { name: 'use layout 2 for Quiet Time', run: (run) => tap(run, run.find('.layouts-sheet-chip', 'Quiet Time')) },
  { name: 'open layout 3', run: (run) => tap(run, run.find('.layouts-sheet-layout', /^3/)) },
  { name: 'copy a layout into layout 3', run: (run) => tap(run, run.find('.layouts-sheet-starter.is-copy')) },
  {
    name: 'name layout 3 and tap away',
    run(run) {
      const box = run.find('.layouts-sheet-field input') as HTMLInputElement;

      type(run, box, 'Spare');
      leave(run, box);
    },
  },
  { name: 'clear layout 3', run: (run) => tap(run, run.find('.layouts-sheet-tool.is-danger')) },
  { name: 'open layout 2 again', run: (run) => tap(run, run.find('.layouts-sheet-layout', /^2/)) },
  { name: 'tap Night again', run: (run) => tap(run, run.find('.layouts-sheet-chip', 'Night')) },
  undo(),
  undo(),
  action('close the Layouts sheet', () => ({ type: 'sheet', sheet: null })),
  action('open layout 1', () => ({ type: 'open', layout: 0 })),
];

/** The value after the one a select holds, wrapping round, so a pick always changes it. */
function nextOption(run: Run, key: string): string {
  const all = options(run, key);
  const now = (run.row(key).querySelector('select') as HTMLSelectElement).value;

  return all[(all.indexOf(now) + 1) % all.length];
}

/** Searches a location row and picks the first place found. */
function searchAndPick(key: string, text: string): Step {
  return {
    name: 'search ' + key + ' for ' + text + ' and pick it',
    async run(run) {
      const box = run.row(key).querySelector('input[type="search"]') as HTMLInputElement;

      type(run, box, text);
      tap(run, run.row(key).querySelector('.settings-rows-find') as HTMLElement);
      await run.settle();
      tap(run, run.row(key).querySelector('.settings-rows-place') as HTMLElement);
    },
  };
}

/** Every kind of settings row, tapped and typed into on the page as the wearer does. */
function settingsSteps(face: FaceName): Step[] {
  const steps: Step[] = [
    { name: 'pick another time format', run: (run) => choose(run, 'CLOCK_TIME_FORMAT', nextOption(run, 'CLOCK_TIME_FORMAT')) },
    { name: 'pick another date format', run: (run) => choose(run, 'CLOCK_DATE_FORMAT', nextOption(run, 'CLOCK_DATE_FORMAT')) },
    { name: 'pick another temperature unit', run: (run) => choose(run, 'WEATHER_TEMPERATURE_UNIT', nextOption(run, 'WEATHER_TEMPERATURE_UNIT')) },
    { name: 'turn GPS off', run: (run) => tap(run, run.row('LOCATION_USE_GPS').querySelector('[role="switch"]') as HTMLElement) },
    searchAndPick('LOCATION_NAME', 'London'),
    searchAndPick('CLOCK_TIMEZONE_1', 'Tokyo'),
    { name: 'clear the weather location', run: (run) => tap(run, run.row('LOCATION_NAME').querySelector('.settings-rows-clear') as HTMLElement) },
    { name: 'pick the Pebble app as the weather source', run: (run) => choose(run, 'WEATHER_PROVIDER', 'plugin') },
    { name: 'pick night mode by time', run: (run) => choose(run, 'LAYOUT_NIGHT_MODE', nextOption(run, 'LAYOUT_NIGHT_MODE')) },
    {
      name: 'pick a custom goal buzz',
      run(run) {
        const custom = [...(run.row('HEALTH_GOAL_VIBE').querySelectorAll('option') as NodeListOf<HTMLOptionElement>)].find((option) => /custom/i.test(option.textContent || ''));

        choose(run, 'HEALTH_GOAL_VIBE', custom ? custom.value : nextOption(run, 'HEALTH_GOAL_VIBE'));
      },
    },
    {
      name: 'type a buzz pattern and press Enter',
      run(run) {
        const box = run.row('HEALTH_GOAL_VIBE_CUSTOM').querySelector('input') as HTMLInputElement;

        type(run, box, '200 100 200');
        enter(run, box);
      },
    },
    {
      name: 'type another pattern and tap away',
      run(run) {
        const box = run.row('HEALTH_GOAL_VIBE_CUSTOM').querySelector('input') as HTMLInputElement;

        type(run, box, '400');
        leave(run, box);
      },
    },
    { name: 'pick another step goal', run: (run) => choose(run, 'HEALTH_GOAL_STEPS', nextOption(run, 'HEALTH_GOAL_STEPS')) },
    { name: 'pick another disconnect buzz', run: (run) => choose(run, 'CONNECTION_VIBE_DISCONNECT', nextOption(run, 'CONNECTION_VIBE_DISCONNECT')) },
    { name: 'pick another header font', run: (run) => choose(run, 'APPEARANCE_HEADER_FONT', nextOption(run, 'APPEARANCE_HEADER_FONT')) },
  ];

  if (face === 'sidereel') {
    steps.push(
      { name: 'turn face colours on', run: (run) => tap(run, run.row('APPEARANCE_FACE_COLORS').querySelector('[role="switch"]') as HTMLElement) },
      {
        name: 'paint the pointer yellow',
        run(run) {
          tap(run, run.row('APPEARANCE_POINTER_COLOR').querySelector('.settings-rows-colour') as HTMLElement);
          tap(run, run.find('.colour-picker-swatch[aria-label="Yellow"]'));
        },
      },
      {
        name: 'paint the reel ink blue',
        run(run) {
          tap(run, run.row('APPEARANCE_REEL_INK').querySelector('.settings-rows-colour') as HTMLElement);
          tap(run, run.find('.colour-picker-swatch[aria-label="Blue"]'));
        },
      },
      { name: 'reset the face colours', run: (run) => tap(run, run.find('[data-section="appearance"] .settings-rows-button')) },
      { name: 'turn reduce motion on', run: (run) => tap(run, run.row('APPEARANCE_REDUCE_MOTION').querySelector('[role="switch"]') as HTMLElement) }
    );
  }

  steps.push(undo(), undo(), redo());

  return steps;
}

/** The backup taken as the page opened, which the import steps paste back in. */
const opening = { backup: '' };

/** Takes the opening backup through the Backup card's Export, as the first step of a scene that imports it later. */
const EXPORT: Step = {
  name: 'export a backup',
  run(run) {
    tap(run, run.find('.backup-card-button', 'Export All Settings'));
    opening.backup = run.store().state.exportText;
    run.act(() => run.store().dispatch({ type: 'sheet', sheet: null }));
  },
};

/** Pastes the opening backup into the Backup card's import, reads it, and ticks the groups given before Apply. */
function importBackup(name: string, tick: string[] = []): Step {
  return {
    name,
    run(run) {
      tap(run, run.find('.backup-card-button', 'Import Settings'));
      type(run, run.find('.backup-card-text') as HTMLTextAreaElement, opening.backup);
      tap(run, run.find('.backup-card-button', 'Read Backup'));

      for (const group of tick) {
        tap(run, run.find('.backup-card-tick', new RegExp(group + '$')));
      }

      tap(run, run.find('.backup-card-button', 'Apply'));
    },
  };
}

/** The whole script for a fresh install: Build, plugins, layouts, every row, a backup round trip, undo, and redo. */
function freshSteps(face: FaceName): Step[] {
  return [
    EXPORT,
    ...BUILD,
    ...PLUGINS,
    ...LAYOUTS,
    ...settingsSteps(face),
    importBackup('import the opening backup as it ticks'),
    undo(),
    importBackup('import it again with Layouts unticked', ['Layouts']),
    undo(),
    redo(),
    importBackup('import it whole again'),
    {
      name: 'hide the page',
      run(run) {
        run.act(() => window.dispatchEvent(new Event('pagehide')));
      },
    },
  ];
}

/** A wearer from the 2.0.0 Clay page: the opening Bring Back, a theme on the Custom layout, and undo around them. */
const CLAY_STEPS: Step[] = [
  change('pick a colour on Look', (run) => ({ type: 'colours', module: firstBuiltIn(run).module, record: { accent: 0xcc, value: null, icon: null, subtitle: null } })),
  undo(),
  {
    name: 'tap Bring Back',
    run(run) {
      const toast = run.store().state.toast;

      if (toast && toast.action) {
        const back = toast.action.change;

        run.act(() => run.store().change(back));
      }
    },
  },
  undo(),
  redo(),
  change('pick a theme for the Custom layout', () => ({ type: 'theme', layout: 0, theme: 1 })),
  undo(),
  change('turn a panel border off', (run) => ({ type: 'flag', module: firstBuiltIn(run).module, size: sizeOf(firstBuiltIn(run)), flag: 'border', on: false })),
  { name: 'pick another time format', run: (run) => choose(run, 'CLOCK_TIME_FORMAT', nextOption(run, 'CLOCK_TIME_FORMAT')) },
  change('remove the last panel', (run) => ({ type: 'remove', layout: open(run), id: blocksOf(run)[blocksOf(run).length - 1].id })),
  undo(),
];

/** A full plugin library: a complication turned away, a delete that makes room, and the cap reached again. */
const LIBRARY_STEPS: Step[] = [
  {
    name: 'make room for a complication',
    run: (run) => roomFor(run, '1x2'),
  },
  placeComplication('place a complication with the library full', 3),
  change('drop a complication tile with the library full', (run) => {
    const spot = firstSpot(run.face, blocksOf(run), '1x2');

    return spot && { type: 'place', layout: open(run), tile: stampedTile(run.catalogue, 4, '1x2'), row: spot.row, col: spot.col };
  }),
  change('delete the last library panel', (run) => ({ type: 'deletePanel', id: run.store().doc.library[run.store().doc.library.length - 1].id as string })),
  change('drop the complication tile now there is room', (run) => {
    const spot = firstSpot(run.face, blocksOf(run), '1x2');

    return spot && { type: 'place', layout: open(run), tile: stampedTile(run.catalogue, 4, '1x2'), row: spot.row, col: spot.col };
  }),
  change('duplicate with the library full again', () => ({ type: 'duplicatePanel', id: 'p1' })),
  undo(),
  undo(),
  redo(),
  {
    name: 'delete a placed panel from its editor',
    run(run) {
      run.act(() => run.store().dispatch({ type: 'page', page: 'plugins' }));
      run.act(() => run.store().dispatch({ type: 'edit', id: 'p1' }));
      run.act(() => run.editor().remove());
    },
  },
  undo(),
  change('header off on a library panel', () => ({ type: 'panelLook', id: 'p2', look: { header: 'off', border: false } })),
];

/** Reads an opening file. */
function openingOf(name: string): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(path.join(OPENINGS, name + '.json'), 'utf8'));
}

/** Every scene, by the name its recorded file goes under. */
export function scenes(): Record<string, Scene> {
  const all: Record<string, Scene> = {};

  for (const face of ['gridlock', 'sidereel'] as const) {
    for (const platform of ['emery', 'gabbro']) {
      all[`${face}-${platform}-fresh`] = { face, platform, kept: {}, steps: freshSteps(face) };
      all[`${face}-${platform}-v2.0.0-clay-page`] = { face, platform, kept: openingOf(`${face}-${platform}-v2.0.0-clay-page`), steps: CLAY_STEPS };
      all[`${face}-${platform}-full-library`] = { face, platform, kept: openingOf(`${face}-${platform}-full-library`), steps: LIBRARY_STEPS };
    }
  }

  return all;
}
