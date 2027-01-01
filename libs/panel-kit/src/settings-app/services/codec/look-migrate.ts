/**
 * Moves a Doc read with an older Look string onto each panel's own colours.
 *
 * A ~3, ~4, or ~5 string keeps a colour group's colours on the group's head, and every panel in the group wore
 * them, over any record of its own. The page keeps each panel's colours under its own id, so every built-in panel
 * the face has takes its group's colours here.
 *
 * A ~3 or ~4 string's colours only showed under the old Custom theme, and the page's show in every theme. A panel
 * drawn on a layout off Custom, and on no Custom layout, has its colours left off, since the watch never painted
 * them on it, and the page offers them back once. A panel a Custom layout draws keeps its colours, even where
 * another layout draws it too, since they are the wearer's picks on the layout they chose to see them on. A panel
 * no layout draws keeps them too, and they show once it is placed. Custom layouts are already held as Mono (White
 * on Black), which Custom always drew under its colours. A ~5 string's colours already showed everywhere, so
 * nothing is left off.
 *
 * It saves nothing by itself and is no undo step. The phone and the watch take it with the first change.
 */

import type { FaceSetup } from '../../models/face.models';
import type { SettingsData } from '../../models/settings-data.models';
import { colourGroupOf, innerOf } from '../../models/catalogue';
import type { ColorMap } from '../../models/panel.models';
import { isPluginModule } from '../store/doc';
import type { LayoutDoc, PanelKitDoc } from '../store/doc';
import type { Toast } from '../store/store';

/** What the move did: the Doc, the colours it left off, and what the page says about it once. */
export interface Moved {
  doc: PanelKitDoc;
  /** The colours left off, by panel id, which the opening toast's Bring Back puts on Look. */
  leftOff: ColorMap;
  /** The opening toast's line, or null when the move changed nothing the wearer sees. */
  note: string | null;
}

/**
 * Each built-in panel the face has in its colour group's colours, the group's head's record over any of the
 * panel's own, as the watch reads a string keyed by group. A panel whose group has no colours gets none, and an id
 * the face does not have goes.
 *
 * @param data The face's data, for each panel's colour group.
 * @param colors The colours by group head.
 * @return The colours by each panel's own id.
 */
export function splitGroups(data: SettingsData, colors: ColorMap): ColorMap {
  const split: ColorMap = {};

  data.modules.forEach((module) => {
    const record = colors[colourGroupOf(data, module.value)];

    if (module.value !== 0 && record) {
      split[module.value] = record;
    }
  });

  return split;
}

/** Every built-in panel a layout draws, its placed panels and the parts drawn inside them, by their own ids. */
function panelsDrawn(face: FaceSetup, layout: LayoutDoc): number[] {
  return layout.blocks.filter((block) => !block.plugin && !isPluginModule(face, block.module)).flatMap((block) => [block.module, ...innerOf(face.data, block.module)]);
}

/** The opening toast's line for colours left off this many panels. */
function leftOffNote(count: number): string {
  return count + (count === 1 ? ' panel' : ' panels') + ' had Custom colours your watch never showed.';
}

/** The opening toast's line when Custom colours kept on a panel now show on another layout that draws it. */
export const SPREAD_NOTE = 'Your Custom colours now show on every layout with those panels.';

/** The label on the opening toast's button that puts the left off colours back. */
export const BRING_BACK = 'Bring Back';

/**
 * The Doc read with an older Look string, on each panel's own colours.
 *
 * @param face The face, for its colour groups and the parts drawn inside its panels.
 * @param doc The Doc as read, its colours by group head and its Custom layouts marked fromCustom.
 * @param tag The saved string's tag, 3, 4, or 5.
 * @param leaveOff Whether colours no Custom layout showed come off, which an import the wearer picked skips.
 * @return The Doc on each panel's own colours, what was left off, and the opening toast's line.
 */
export function migrateLook(face: FaceSetup, doc: PanelKitDoc, tag: string, leaveOff = true): Moved {
  const split = splitGroups(face.data, doc.face.colors);

  // a ~5 string's colours already showed on every layout, so splitting them changes nothing on screen. an
  // import keeps every colour too, since bringing the backup in is the wearer's own choice
  if ((tag !== '3' && tag !== '4') || !leaveOff) {
    return { doc: { ...doc, face: { ...doc.face, colors: split } }, leftOff: {}, note: null };
  }

  const drawnOn = (custom: boolean) => new Set(doc.face.layouts.filter((layout) => Boolean(layout.fromCustom) === custom).flatMap((layout) => panelsDrawn(face, layout)));
  const custom = drawnOn(true);
  const other = drawnOn(false);
  const colors: ColorMap = {};
  const leftOff: ColorMap = {};
  let spread = false;

  Object.entries(split).forEach(([key, record]) => {
    const id = Number(key);

    if (other.has(id) && !custom.has(id)) {
      leftOff[id] = record;
      return;
    }

    colors[id] = record;
    spread = spread || (other.has(id) && custom.has(id));
  });

  const count = Object.keys(leftOff).length;
  const note = count > 0 ? leftOffNote(count) : spread ? SPREAD_NOTE : null;

  return { doc: { ...doc, face: { ...doc.face, colors } }, leftOff, note };
}

/**
 * The line the page opens with after the move, with Bring Back when it left colours off, so nothing comes off
 * Look without a way back. Bring Back puts the left off colours on Look as one undo step, beside the other panels'
 * colours and the switches as they stand when it is tapped. A line with Bring Back stays up until the wearer
 * closes it, takes it, changes a colour, or makes a change that takes something away, since it is the only way
 * back.
 *
 * @param moved What the move did.
 * @return The toast, or null when the move changed nothing the wearer sees.
 */
export function openingToast(moved: Moved): Toast | null {
  if (!moved.note) {
    return null;
  }

  const action = Object.keys(moved.leftOff).length > 0 ? { label: BRING_BACK, change: { type: 'bringBack' as const, colors: moved.leftOff } } : undefined;

  return { text: moved.note, undo: false, ...(action ? { action, stays: true } : {}) };
}
