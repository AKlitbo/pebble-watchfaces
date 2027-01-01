/**
 * The plugin pages' picture of a plugin readout: the slot as the open setup's desktop draws it, its label and
 * value set from the glyph sheets over the look's own screen, so the editor shows the pixels the wrist will.
 */

import { useMemo } from 'preact/hooks';
import { useShell } from '../../../paf/plugins/settings/app/context.tsx';
import type { PanelDef } from '../../../paf/ts/readings/plugin-panels';
import { PaintedTile } from '../build/painted.tsx';
import { desktopSlots } from '../data/looks';
import type { RuntimeAction, RuntimeState } from '../face';
import type { RuntimeChange, RuntimeFace } from '../model/doc';
import { firstFreeSlot } from '../model/apply';
import type { RuntimeLook } from '../model/look';
import { PLUGIN_PICK_FIRST, panelOfPick } from '../model/plugins';
import { NO_PLUGINS, panelShow } from './plugin-shows';

/**
 * The slot a panel's picture is drawn in: the one on the open setup that shows it, the slot a new panel goes in,
 * the first slot on Nothing, or the first slot.
 *
 * @param look The open setup's look.
 * @param library The library, for the slots' panels.
 * @param panel The panel.
 * @param editAt The slot a new panel started from, or null.
 * @return The slot, 0 to 3.
 */
export function previewSlot(look: RuntimeLook, library: RuntimeFace['library'], panel: PanelDef, editAt: number | null): number {
  const holds = panel.id ? look.slots.findIndex((pick) => panelOfPick(library, pick)?.id === panel.id) : -1;

  if (holds >= 0) {
    return holds;
  }

  if (editAt !== null) {
    return editAt;
  }

  return Math.max(firstFreeSlot(look), 0);
}

/**
 * The picture, filling the box the plugin pages give it with the slot's own shape kept.
 *
 * @param props The panel, saved or the editor's draft, and the box it fills.
 * @return The picture.
 */
export function PluginPreview({ panel, width, height }: { panel: PanelDef; width: number; height: number }) {
  const { doc, state, catalogue } = useShell<RuntimeFace, RuntimeChange, RuntimeState, RuntimeAction>();
  const face = doc.face;
  const setup = face.setups[state.open] || face.setups[face.day];
  const look = setup ? setup.look : null;
  const slot = look ? previewSlot(look, face.library, panel, state.editAt) : 0;
  const form = look ? desktopSlots(look.desktop).form : 'glyph';
  const show = useMemo(() => panelShow(panel, PLUGIN_PICK_FIRST, form, catalogue), [panel, form, catalogue]);

  if (!look) {
    return null;
  }

  return (
    <span class="rp-preview" style={{ width: width + 'px', height: height + 'px' }}>
      <PaintedTile class="rb-tile-shot" readout={PLUGIN_PICK_FIRST} name={panel.name} look={look} slot={slot} words={NO_PLUGINS} show={show} />
    </span>
  );
}
