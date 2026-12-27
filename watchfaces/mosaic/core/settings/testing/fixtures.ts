/**
 * The Docs the mosaic specs start from: a fresh one with every layout blank, and one read from the settings
 * the phone keeps.
 */

import { LAYOUT_COUNT, ROLE_NONE } from '../layout/library';
import { openDoc } from '../store/codec';
import type { Doc } from '../store/doc';
import type { FaceSetup } from '../face';
import type { Page } from '../model/page';
import type { PanelCatalogue } from '../../../paf/ts/readings/plugin-panels';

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
export function readDoc(face: FaceSetup, page: Page, kept: Record<string, unknown>, catalogue: PanelCatalogue | null = null): Doc {
  return openDoc(face, page, kept, catalogue).doc;
}

/**
 * A fresh Doc with every layout blank, for a page that read nothing.
 *
 * @return The Doc.
 */
export function emptyDoc(): Doc {
  return {
    layouts: Array.from({ length: LAYOUT_COUNT }, () => ({ blocks: [], name: '', theme: 1 })),
    day: 0,
    night: ROLE_NONE,
    quiet: ROLE_NONE,
    library: [],
    colors: {},
    headerless: {},
    borderless: {},
    settings: {},
    pin: false,
  };
}
