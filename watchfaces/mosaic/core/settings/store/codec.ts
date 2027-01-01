/**
 * Turns the settings the phone keeps into the Doc the app edits, and mosaic's part back into those settings.
 *
 * Every key keeps the value form the Clay page writes, so a wearer moving from the Clay page to the app
 * finds their layouts, panels, theme, and settings as they left them. The shell reads the settings rows, and
 * this file reads mosaic's part. The readers and writers of the layout library, the appearance string, and
 * the Plugin panel stores live in layout/, theme/, and plugins/, and this file calls them.
 */

import { serializeLayout } from '../layout/wire';
import { ROLE_NONE, parseLibrary, seedLibrary, watchValues } from '../layout/library';
import { ownTag, parseAppearance, savedTag, serializeAppearance } from '../theme/codec';
import { THEME_CUSTOM, THEME_MONO } from '../model/colours';
import { PANEL_NUMBERS, newPanelId } from '../../../paf/plugins/settings/app/plugins/model';
import { PANEL_FIELDS, assignmentFrom, panelSettings, panelsFromKept, readKeptPanels, readLibraryState } from '../../../paf/ts/readings/plugin-panels';
import type { PanelCatalogue, PanelDef, PanelSize, SlotAssignment } from '../../../paf/ts/readings/plugin-panels';
import { sizeKey } from '../layout/grid';
import { readReadingsPanels } from '../../../paf/ts/pkjs/wire';
import type { Block } from '../../pkjs/types';
import type { FaceSetup } from '../face';
import type { SettingValue } from '../data';
import type { Page } from '../../../paf/plugins/settings/app/rows/page';
import { writeDoc } from '../../../paf/plugins/settings/app/store/doc';
import { keptText, keptValue, readSettings } from '../../../paf/plugins/settings/app/store/values';
import type { Written } from '../../../paf/plugins/settings/app/types';
import { isPluginModule, placedFrom } from './doc';
import type { MosaicDoc, MosaicFace, Placed } from './doc';
import { migrateLook } from './migrate';
import type { Moved } from './migrate';
import { moduleOf } from '../model/catalogue';

/** The appearance editor's key. */
const COLOURS_KEY = 'APPEARANCE_CUSTOM_COLORS';

/**
 * A placed Plugin panel is a block whose module is a watch number's id, `firstId` for number 1 and the next
 * fifteen after it.
 */

/** The watch number a block's module names, 1 to `PANEL_NUMBERS`, or 0 for a panel of the face's own. */
function numberOf(module: number, firstId: number): number {
  const number = module - firstId + 1;

  return number >= 1 && number <= PANEL_NUMBERS ? number : 0;
}

/**
 * Each placed panel's size, by watch number, as the layouts place it, for rebuilding the library from
 * what the watch kept.
 *
 * @param layouts The blocks of each layout.
 * @param firstId The id of watch number 1.
 * @return The sizes, the first layout to place a number deciding its size.
 */
export function sizesByNumber(layouts: readonly (readonly Block[])[], firstId: number): Record<number, PanelSize> {
  const sizes: Record<number, PanelSize> = {};

  layouts.forEach(function (blocks) {
    blocks.forEach(function (block) {
      const number = numberOf(block.module, firstId);
      const key = sizeKey(block.w, block.h);

      if (number && sizes[number] === undefined && Object.prototype.hasOwnProperty.call(PANEL_FIELDS, key)) {
        sizes[number] = key as PanelSize;
      }
    });
  });

  return sizes;
}


/**
 * The Doc for the settings the phone keeps. A key the phone has nothing for reads as the page's default,
 * so a fresh install opens on the face's own starting layout.
 *
 * An empty library with layouts on the watch is a reinstall, or a phone that lost its settings and got
 * the watch's back, and seedLibrary rebuilds the library from the watch's own layouts and themes. The
 * Plugin panels come back the same way, from the kept text the watch handed back, as the Clay builder
 * rebuilds them. Without them every placed Plugin panel would drop off its layout and the first save
 * would write it away.
 *
 * A layout saved with the old Custom theme reads as Mono Dark, marked so the save keeps it
 * written as Custom. A Look string from an older page, tagged ~3, ~4, or ~5, has its colours moved onto each
 * panel's own here, before the wearer sees the Doc, and what the move left off comes back beside it. An
 * untagged or bare ~ one reads as nothing, the way the watch reads it.
 *
 * @param face The face.
 * @param page The page as the phone folded it.
 * @param kept The settings by key, as the host hands them over.
 * @param catalogue The phone's plugins, which name a rebuilt panel by its plugin's reading.
 * @param leaveOff Whether the move takes off the colours no Custom layout showed. An import the wearer picked
 *   keeps them all, as a colour paste does.
 * @return The Doc, the colours the move left off, and the line the page opens with, or null for none.
 */
export function openDoc(face: FaceSetup, page: Page, kept: Record<string, unknown>, catalogue: PanelCatalogue | null = null, leaveOff = true): Moved {
  const get = (key: string): SettingValue | undefined => keptValue(page, kept, key);
  const text = (key: string): string => keptText(page, kept, key);

  const library = seedLibrary(parseLibrary(text('LAYOUT_SLOTS')), {
    day: text('LAYOUT'),
    night: text('LAYOUT_NIGHT'),
    quiet: text('LAYOUT_QUIET'),
    dayTheme: get('APPEARANCE_THEME'),
    nightTheme: get('LAYOUT_NIGHT_THEME'),
    quietTheme: get('LAYOUT_QUIET_THEME'),
  });

  // a library panel saved without an id gets one, since a layout's blocks find their panel by it
  let panels: PanelDef[] = [];
  const firstId = face.data.pluginFirstId;

  if (firstId !== null) {
    readLibraryState(text('READINGS_PANEL_LIBRARY')).panels.forEach((panel) => {
      panels.push(panel.id ? panel : { ...panel, id: newPanelId(panels) });
    });

    const keptPanels = panels.length === 0 ? readKeptPanels(text('READINGS_PANELS_KEPT')) : [];

    if (keptPanels.length > 0) {
      const made: PanelDef[] = [];
      const sizes = sizesByNumber(library.layouts.map((layout) => face.parse(layout)), firstId);

      panels = panelsFromKept(keptPanels, readReadingsPanels(text('READINGS_PANELS')), sizes, catalogue, () => {
        const id = newPanelId(made);

        made.push({ id } as PanelDef);
        return id;
      });
    }
  }

  const colours = text(COLOURS_KEY);
  const tag = savedTag(colours);
  const appearance = parseAppearance(tag === null ? '' : colours);
  const doc: MosaicDoc = {
    settings: readSettings(page, kept),
    face: {
      layouts: library.layouts.map((layout, index) => ({
        blocks: blocksOf(face, face.parse(layout), panels),
        name: library.names[index],
        ...(library.themes[index] === THEME_CUSTOM ? { theme: THEME_MONO, fromCustom: true } : { theme: library.themes[index] }),
      })),
      day: library.day,
      night: library.night,
      quiet: library.quiet,
      library: panels,
      colors: appearance.colors,
      headerless: appearance.headerless,
      borderless: appearance.borderless,
      pin: text('LAYOUT_PIN') === '1',
    },
  };

  // only a string keyed by colour group has any to move
  return tag !== null && !ownTag(tag) && Object.keys(doc.face.colors).length > 0 ? migrateLook(face, doc, tag, leaveOff) : { doc, leftOff: {}, note: null };
}

/**
 * The Look string a Doc writes, with only the face's own built-in panels in it. A Plugin panel picks its colours
 * in the panel editor, and an id the face does not have, such as one from another face's export, would only fill
 * the watch's room.
 *
 * @param face The face.
 * @param doc The Doc, for its colours and switches.
 * @return The string, tagged ~6, or ~7 once a panel has a background, or 0 when nothing is set.
 */
export function writeLook(face: FaceSetup, doc: Pick<MosaicFace, 'colors' | 'headerless' | 'borderless'>): string {
  return serializeAppearance(doc.colors, doc.headerless, doc.borderless, (id) => isPluginModule(face, id) || id === 0 || moduleOf(face.data, id) === undefined);
}

/**
 * A saved layout's blocks with their ids, each Plugin panel block tied to the library panel with its
 * watch number. A block naming a number no library panel has is dropped, since the watch has nothing to
 * draw for it.
 */
function blocksOf(face: FaceSetup, blocks: Block[], library: PanelDef[]): Placed[] {
  const firstId = face.data.pluginFirstId;

  return placedFrom(blocks).flatMap((block) => {
    if (firstId === null || !isPluginModule(face, block.module)) {
      return [block];
    }

    const panel = library.find((each) => each.number === block.module - firstId + 1);

    return panel && panel.id ? [{ ...block, plugin: panel.id }] : [];
  });
}

/**
 * Where the watch reads each placed Plugin panel from, as the last save left it, which the next save
 * hands out from so a reading keeps its slot.
 *
 * @param doc Mosaic's part as read.
 * @param page The page as the phone folded it, for its defaults.
 * @param kept The settings by key, as the host hands them over.
 * @return The assignment the phone's `READINGS_PANELS` describes.
 */
export function readAssignment(doc: MosaicFace, page: Page, kept: Record<string, unknown>): SlotAssignment {
  return assignmentFrom(doc.library, readReadingsPanels(keptText(page, kept, 'READINGS_PANELS')));
}

/**
 * Every key mosaic's part stands for, in the form the Clay page writes them. The shell lays them over the
 * settings rows.
 *
 * Plugin panels take their watch numbers here, from the slot handout that also writes their three
 * stores, so a layout and the stores always agree on which number is which panel. The handout starts from
 * the last one, so a reading already on the watch keeps its slots and does not blink to dashes while the
 * watch catches up. When the layouts need more readings than the watch has, the layouts, the panel stores,
 * and the Look string are left out, so the watch keeps the last ones that fit.
 *
 * @param face The face.
 * @param doc Mosaic's part.
 * @param last What the last save handed out, or null to start from the library's own numbers.
 * @return The values by key, and whether the layouts were left out.
 */
export function writeFace(face: FaceSetup, doc: MosaicFace, last: SlotAssignment | null = null): Written {
  const values: Record<string, SettingValue> = {};
  const firstId = face.data.pluginFirstId;
  let numbers: Record<string, number> = {};
  let refused: string | null = null;
  let readings = 0;
  let assignment: SlotAssignment | null = null;

  if (firstId !== null) {
    const ids = doc.layouts.map((layout) => layout.blocks.filter((block) => block.plugin).map((block) => block.plugin as string));
    const watchIds = [doc.day, doc.night, doc.quiet].filter((index) => index !== ROLE_NONE).map((index) => ids[index]);
    const before: SlotAssignment = { numbers: {}, slots: { ...(last ? last.slots : {}) }, sizes: { ...(last ? last.sizes : {}) }, used: 0, over: false, repacked: false };

    doc.library.forEach((panel) => {
      if (panel.id && panel.number !== undefined) {
        before.numbers[panel.id] = panel.number;
      }
    });

    // the last save's numbers are what the watch wears, so they win over the ones the library was read with
    Object.assign(before.numbers, last ? last.numbers : {});

    const settings = panelSettings(ids, watchIds, doc.library, before);

    readings = settings.assignment.used;

    if (settings.assignment.over) {
      refused = 'Too many readings to save. Remove a reading or a plugin panel.';
    } else {
      assignment = settings.assignment;
      numbers = settings.assignment.numbers;
      values.READINGS_PANELS = settings.readingsPanels;
      values.READINGS_PANELS_KEPT = settings.kept;
      values.READINGS_PANEL_LIBRARY = settings.libraryText;
    }
  }

  // the Look string goes with the layouts or not at all, since the move off the Custom theme works its colours
  // out for the layouts the page shows, and the watch would paint them over the layouts it still wears
  if (!refused) {
    const library = {
      layouts: doc.layouts.map((layout) => serializeLayout(layout.blocks.map((block) => wireBlock(block, firstId, numbers)))),
      names: doc.layouts.map((layout) => layout.name),
      themes: doc.layouts.map((layout) => (layout.fromCustom ? THEME_CUSTOM : layout.theme)),
      day: doc.day,
      night: doc.night,
      quiet: doc.quiet,
    };
    const sent = watchValues(library);

    values.LAYOUT_SLOTS = JSON.stringify(library);
    values.LAYOUT = sent.day;
    values.LAYOUT_NIGHT = sent.night;
    values.LAYOUT_QUIET = sent.quiet;
    values.APPEARANCE_THEME = sent.dayTheme;
    values.LAYOUT_NIGHT_THEME = sent.nightTheme;
    values.LAYOUT_QUIET_THEME = sent.quietTheme;
    values[COLOURS_KEY] = writeLook(face, doc);
  }

  values.LAYOUT_PIN = doc.pin ? '1' : '0';

  return { values, refused, readings, assignment };
}

/**
 * Every setting the whole Doc stands for, the settings rows with mosaic's own keys laid over them, as a save
 * sends them.
 *
 * @param face The face.
 * @param doc The Doc.
 * @param last What the last save handed out, or null to start from the library's own numbers.
 * @return The values by key, and whether the layouts were left out.
 */
export function writeValues(face: FaceSetup, doc: MosaicDoc, last: SlotAssignment | null = null): Written {
  return writeDoc({ write: (part: MosaicFace, _settings, handout) => writeFace(face, part, handout) }, doc, last);
}

/** A block as the layout string writes it, a Plugin panel under its watch number. */
function wireBlock(block: Placed, firstId: number | null, numbers: Record<string, number>): Block {
  const { module, row, col, w, h } = block;
  const number = block.plugin ? numbers[block.plugin] : undefined;

  return { module: firstId !== null && number !== undefined ? firstId + number - 1 : module, row, col, w, h };
}
