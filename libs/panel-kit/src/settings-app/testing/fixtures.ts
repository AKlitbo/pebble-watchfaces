/**
 * The Docs the panel-kit specs start from: a fresh panel-kit part with every layout blank, and a whole Doc read from
 * the settings the phone keeps. Also what a whole Doc writes, as a save sends it.
 */

import { LAYOUT_COUNT, ROLE_NONE } from '../services/library/layout-library';
import { openDoc, writeFace } from '../services/codec/settings-codec';
import type { PanelKitDoc, PanelKitFace } from '../services/store/doc';
import type { Settings, Written } from '../../../paf/plugins/settings/app/app.models';
import type { FaceSetup } from '../models/face.models';
import type { Page } from '../../../paf/plugins/settings/app/rows/page';
import type { PanelCatalogue, SlotAssignment } from '../../../paf/ts/readings/plugin-panels';
import { writeDoc } from '../../../paf/plugins/settings/app/store/doc';

/**
 * The Doc for the settings the phone keeps, as openDoc reads it, without what the move off an older Look
 * string left off.
 *
 * @param face The face.
 * @param page The page as the phone folded it.
 * @param kept The settings by key, as the host hands them over.
 * @param catalogue The phone's plugins, which name a rebuilt panel by its plugin's reading.
 * @return The Doc.
 */
export function readDoc(face: FaceSetup, page: Page, kept: Record<string, unknown>, catalogue: PanelCatalogue | null = null): PanelKitDoc {
  return openDoc(face, page, kept, catalogue).doc;
}

/**
 * A fresh panel-kit part with every layout blank, for a page that read nothing.
 *
 * @return The part.
 */
export function emptyDoc(): PanelKitFace {
  return {
    layouts: Array.from({ length: LAYOUT_COUNT }, () => ({ blocks: [], name: '', theme: 1, style: 0 })),
    day: 0,
    night: ROLE_NONE,
    quiet: ROLE_NONE,
    library: [],
    colors: {},
    headerless: {},
    borderless: {},
    pin: false,
  };
}

/**
 * A whole Doc around a panel-kit part, for a spec that drives the store.
 *
 * @param face The part.
 * @param settings The settings rows' values.
 * @return The Doc.
 */
export function docOf(face: PanelKitFace, settings: Settings = {}): PanelKitDoc {
  return { settings, face };
}

/**
 * Every setting the whole Doc stands for, the settings rows with panel-kit's own keys laid over them, as a save
 * sends them.
 *
 * @param face The face.
 * @param doc The Doc.
 * @param last What the last save handed out, or null to start from the library's own numbers.
 * @return The values by key, and whether the layouts were left out.
 */
export function writeValues(face: FaceSetup, doc: PanelKitDoc, last: SlotAssignment | null = null): Written {
  return writeDoc({ write: (part: PanelKitFace, _settings, handout) => writeFace(face, part, handout) }, doc, last);
}
