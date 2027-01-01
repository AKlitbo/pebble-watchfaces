/**
 * Mosaic's side of the full backup: its Layouts and Look groups, the keys that belong to this phone, and how a
 * backup's layouts and Plugin panel library are checked and read. The shell's backup.ts does the rest, and the
 * write is the one mosaic's model saves with.
 *
 * Layouts holds the five layouts with their roles and themes, the Plugin panel library, and the Layout section's
 * own rows. A layout names its Plugin panels by watch number, and the numbers only mean something next to the
 * library they came with, so the two never import apart. Look holds the Look string and the Appearance
 * section's rows. Settings holds every other row on the page.
 *
 * Left out always: the pin, the readings handout, and the pick each complication panel was made for, which
 * belong to this phone. Neither mosaic face draws an API key row, so a backup holds no keys.
 */

import { PAGE_KEYS_FIELD } from '../../../paf/ts/pkjs/provider-keys';
import { PANELS_FORMAT } from '../../../paf/ts/readings/plugin-panels';
import type { FaceSetup } from '../face';
import { fitBlocks, fitNote, sizesLine, takesSize } from '../layout/fit';
import { LAYOUT_NOUN } from '../layout/library';
import { LAYOUT_SECTION, LOOK_SECTION } from '../mosaic/sections';
import * as shell from '../../../paf/plugins/settings/app/backup/backup';
import type { BackupApp, BackupModel } from '../../../paf/plugins/settings/app/backup/backup';
import type { SettingValue } from '../../../paf/plugins/settings/app/store/values';
import { joinNames } from '../../../paf/plugins/settings/app/words';
import { looksLikeAppearance, savedTag } from '../theme/codec';
import { openDoc } from './codec';
import type { MosaicDoc, MosaicFace } from './doc';

/**
 * The app a face's backups carry.
 *
 * @param face The face.
 * @return Its uuid and name.
 */
export function backupApp(face: Pick<FaceSetup, 'name' | 'uuid'>): BackupApp {
  return { uuid: face.uuid, name: face.name };
}

/** The layout library and the Plugin panel library, which the save writes as JSON text. */
const LAYOUTS_KEY = 'LAYOUT_SLOTS';
const LIBRARY_KEY = 'READINGS_PANEL_LIBRARY';
const LOOK_KEY = 'APPEARANCE_CUSTOM_COLORS';

/**
 * The keys no backup carries, whatever a row says: the pin, the readings handout, and the hidden store the
 * page's save carries every provider's key in. The watch's own layout and theme values are left out too, since
 * the save works them out of the layout library again.
 */
export const LOCAL_KEYS = ['LAYOUT_PIN', 'READINGS_PANELS', 'READINGS_PANELS_KEPT', PAGE_KEYS_FIELD, 'LAYOUT', 'LAYOUT_NIGHT', 'LAYOUT_QUIET', 'APPEARANCE_THEME', 'LAYOUT_NIGHT_THEME', 'LAYOUT_QUIET_THEME'];

/** The library text with each panel's pick stamp taken off, since the pick belongs to the phone it was made on. */
function withoutStamps(text: string): string {
  try {
    const parsed = JSON.parse(text);

    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.panels)) {
      return text;
    }

    const panels = parsed.panels.map((panel: unknown) => {
      if (!panel || typeof panel !== 'object') {
        return panel;
      }

      const copy = { ...(panel as Record<string, unknown>) };

      delete copy.madeFor;

      return copy;
    });

    return JSON.stringify({ ...parsed, panels });
  } catch {
    return text;
  }
}

/**
 * Why the layout library or the Plugin panel library in a Layouts group cannot be read, or null when both read.
 * On a face with Plugin panels the two go together, since the layouts name their panels by watch number.
 */
function libraryError(face: FaceSetup, layouts: Record<string, SettingValue>): string | null {
  if (layouts[LAYOUTS_KEY] !== undefined) {
    let parsed: unknown;

    try {
      parsed = JSON.parse(String(layouts[LAYOUTS_KEY]));
    } catch {
      parsed = null;
    }

    if (!parsed || typeof parsed !== 'object' || !Array.isArray((parsed as { layouts?: unknown }).layouts)) {
      return 'The layouts in this backup do not read, so nothing was imported. Export a fresh backup and paste that.';
    }
  }

  return shell.libraryError({ name: face.name, library: layouts[LIBRARY_KEY], looks: { noun: LAYOUT_NOUN, held: layouts[LAYOUTS_KEY] !== undefined } });
}

/** The Layouts group's line: what it replaces, and how much the backup holds. */
function layoutsLine(read: MosaicFace): string {
  const used = read.layouts.filter((layout) => layout.blocks.length > 0).length;

  return 'Replaces all five layouts with their roles and themes, and the plugin panel library. ' + shell.backupHas(LAYOUT_NOUN, used, read.library);
}

/** The Look group's line. */
function lookLine(read: MosaicFace): string {
  const coloured = Object.values(read.colors).filter((record) => record && (record.accent !== null || record.value !== null || record.icon !== null || record.subtitle !== null || (record.background ?? null) !== null)).length;

  return 'Replaces every panel colour, header, and border, and the rest of the Look settings. The backup has ' + shell.count(coloured, 'coloured panel') + '.';
}

/**
 * A backup's read with only what this face and this watch can place. A plugin panel at a size the face does not
 * take goes with every block placing it, since it would sit in the library with nowhere to go. A block naming a
 * panel this watch leaves out, one the face does not have, or one overlapping a block before it goes too, as a
 * pasted layout's does.
 */
function fitImport(face: FaceSetup, doc: MosaicDoc, platform: string): { doc: MosaicDoc; note: string } {
  const sized = doc.face.library.filter((panel) => !takesSize(face, panel.size));
  const library = doc.face.library.filter((panel) => takesSize(face, panel.size));
  const left = { notOnWatch: [] as string[], overlapped: 0, unknown: 0 };
  const layouts = doc.face.layouts.map((layout) => {
    const fit = fitBlocks(
      face,
      layout.blocks.filter((block) => !block.plugin || library.some((panel) => panel.id === block.plugin)),
      platform
    );

    fit.notOnWatch.forEach((name) => {
      if (!left.notOnWatch.includes(name)) {
        left.notOnWatch.push(name);
      }
    });
    left.overlapped += fit.overlapped;
    left.unknown += fit.unknown;

    return fit.blocks.length === layout.blocks.length ? layout : { ...layout, blocks: fit.blocks };
  });
  const sizeNote = sized.length === 0 ? '' : joinNames(sized.map((panel) => panel.name)) + (sized.length === 1 ? ' was' : ' were') + ' left out, since ' + sizesLine(face).replace(/\.$/, '') + '.';

  return { doc: { ...doc, face: { ...doc.face, layouts, library } }, note: [fitNote(left, platform), sizeNote].filter(Boolean).join(' ') };
}

/**
 * Mosaic's backup for one face.
 *
 * @param face The face, for its sizes and its panels.
 * @return The backup's model.
 */
export function mosaicBackup(face: FaceSetup): BackupModel<MosaicFace> {
  return {
    groups: [
      {
        id: 'layouts',
        label: 'Layouts',
        keys: [LAYOUTS_KEY, LIBRARY_KEY],
        sections: [LAYOUT_SECTION],
        // an imported panel id can name a different panel on this phone, so the read takes each panel's watch
        // number from the backup's own library
        clears: { READINGS_PANELS: '', READINGS_PANELS_KEPT: '' },
        fresh: true,
        line: layoutsLine,
        take: (part, read) => ({ ...part, layouts: read.layouts, day: read.day, night: read.night, quiet: read.quiet, library: read.library }),
      },
      {
        id: 'look',
        label: 'Look',
        keys: [LOOK_KEY],
        sections: [LOOK_SECTION],
        line: lookLine,
        take: (part, read) => ({ ...part, colors: read.colors, headerless: read.headerless, borderless: read.borderless }),
      },
    ],
    local: LOCAL_KEYS,
    holds: 'every layout, colour, and setting',
    waits: 'Export waits until your layouts can save.',
    otherFormat: { format: PANELS_FORMAT, words: shell.PANELS_NOT_A_BACKUP },
    refuse: (group, values) => (group === 'layouts' ? libraryError(face, values) : null),
    exportValue: (key, value) => (key === LIBRARY_KEY ? withoutStamps(String(value)) : value),
    // a Look string has to be the empty table or tagged and whole records, since the read takes an untagged one,
    // or one with a space in front, as no colours, which would wipe every panel's
    holdsValue: (key, value) => (key === LOOK_KEY ? value === '' || value === '0' || (typeof value === 'string' && savedTag(value) !== null && looksLikeAppearance(value)) : undefined),
    read: (values, page, platform, catalogue) => {
      // an older Look string in the backup has its groups split with nothing left off, since importing it is the
      // wearer's own choice, as a colour paste is
      const kept = fitImport(face, openDoc(face, page, values, catalogue, false).doc, platform);

      return { doc: kept.doc, notes: { layouts: kept.note } };
    },
  };
}
