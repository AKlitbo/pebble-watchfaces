/**
 * Panel-kit's side of the full backup: its Layouts and Look groups, the keys that belong to this phone, and how a
 * backup's layouts are checked and read. The shell's backup.ts does the rest, the Plugin panel library included,
 * and the write is the one panel-kit's model saves with.
 *
 * Layouts holds the five layouts with their jobs and themes, the Plugin panel library, and the Layout section's
 * own rows. A layout names its Plugin panels by watch number, and the numbers only mean something next to the
 * library they came with, so the two never import apart. Look holds the Look string and the Appearance
 * section's rows. Settings holds every other row on the page.
 *
 * Left out always: the pin, the readings handout, and the pick each complication panel was made for, which
 * belong to this phone.
 */

import type { FaceSetup } from '../models/face.models';
import { fitBlocks, fitNote, sizesLine, takesSize } from './library/layout-fit';
import { LAYOUT_NOUN } from './library/layout-library';
import { LAYOUT_SECTION, LOOK_SECTION } from '../app.sections';
import * as shell from '../../../paf/plugins/settings/app/backup/backup';
import { KEPT_KEY, PANELS_KEY } from '../../../paf/plugins/settings/app/plugins/numbered-panels';
import type { BackupModel } from '../../../paf/plugins/settings/app/backup/backup';
import type { SettingValue } from '../../../paf/plugins/settings/app/store/values';
import { joinNames } from '../../../paf/plugins/settings/app/words';
import { looksLikeAppearance, savedTag } from './codec/look-codec';
import { openDoc } from './codec/settings-codec';
import type { PanelKitDoc, PanelKitFace } from './store/doc';

/** The layout library, which the save writes as JSON text. */
const LAYOUTS_KEY = 'LAYOUT_SLOTS';
const LOOK_KEY = 'APPEARANCE_CUSTOM_COLORS';

/**
 * The keys no backup carries, whatever a row says: the pin and the readings handout. The watch's own layout and
 * theme values are left out too, since the save works them out of the layout library again. So are the styles, for a
 * face with them.
 */
export const LOCAL_KEYS = ['LAYOUT_PIN', PANELS_KEY, KEPT_KEY, 'LAYOUT', 'LAYOUT_NIGHT', 'LAYOUT_QUIET', 'APPEARANCE_THEME', 'LAYOUT_NIGHT_THEME', 'LAYOUT_QUIET_THEME'];

/**
 * Why the layout library in a Layouts group cannot be read, or null when it reads. The shell checks the Plugin
 * panel library that goes with it.
 */
function layoutsError(layouts: Record<string, SettingValue>): string | null {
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

  return null;
}

/** The Layouts group's line: what it replaces, and how much the backup holds. */
function layoutsLine(face: FaceSetup, read: PanelKitFace): string {
  const used = read.layouts.filter((layout) => layout.blocks.length > 0).length;

  return 'Replaces all five layouts with their Day, Night, and Quiet Time jobs and their themes' + (face.styles ? ' and styles' : '') + ', and the plugin panel library. ' + shell.backupHas(LAYOUT_NOUN, used, read.library);
}

/** The Look group's line. */
function lookLine(read: PanelKitFace): string {
  const coloured = Object.values(read.colors).filter((record) => record && (record.accent !== null || record.value !== null || record.icon !== null || record.subtitle !== null || (record.background ?? null) !== null)).length;

  return 'Replaces every panel colour, header, and border, and the rest of the Look settings. The backup has ' + shell.count(coloured, 'coloured panel') + '.';
}

/**
 * A backup's read with only what this face and this watch can place. A plugin panel at a size the face does not
 * take goes with every block placing it, since it would sit in the library with nowhere to go. A block naming a
 * panel this watch leaves out, one the face does not have, or one overlapping a block before it goes too, as a
 * pasted layout's does.
 */
function fitImport(face: FaceSetup, doc: PanelKitDoc, platform: string): { doc: PanelKitDoc; note: string } {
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
 * Panel-kit's backup for one face.
 *
 * @param face The face, for its sizes and its panels.
 * @return The backup's model.
 */
export function panelKitBackup(face: FaceSetup): BackupModel<PanelKitFace> {
  return {
    groups: [
      {
        id: 'layouts',
        label: 'Layouts',
        keys: [LAYOUTS_KEY],
        sections: [LAYOUT_SECTION],
        library: { looks: LAYOUTS_KEY },
        line: (read) => layoutsLine(face, read),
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
    local: [...LOCAL_KEYS, ...(face.styles ? Object.values(face.styles.keys) : [])],
    holds: 'every layout, colour, and setting',
    noun: LAYOUT_NOUN,
    refuse: (group, values) => (group === 'layouts' ? layoutsError(values) : null),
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
