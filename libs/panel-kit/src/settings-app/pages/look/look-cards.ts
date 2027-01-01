/**
 * The Look page's cards, read straight off the panels the watch offers: a card for each built-in panel, a size
 * tab for each size it comes in, and the picture pictureOf gives at that size. A panel's themeRows add the two
 * things its sizes do not carry, a size that never draws a header and a picture named for something other than
 * the panel.
 */

import type { RawModule } from '../../models/panel.models';

/** A panel with a card on the Look page, which comes in at least one size. */
export type LookPanel<Panel extends RawModule = RawModule> = Panel & { sizes: string[] };

/**
 * The panels with a card on the Look page: every built-in panel that can be placed, Empty skipped.
 *
 * @param panels The panels the watch offers.
 * @return The panels in the order they came.
 */
export function lookPanels<Panel extends RawModule>(panels: Panel[]): LookPanel<Panel>[] {
  return panels.filter((panel): panel is LookPanel<Panel> => panel.value !== 0 && (panel.sizes || []).length > 0);
}

/**
 * Whether a panel at a size never draws a header, so its header switch is left out. It reads the panel's own
 * themeRows row at the size, and the round watch's list has already cleared it on a panel that gains a header
 * there.
 *
 * @param module The panel, as the watch offers it.
 * @param size The size key, such as 2x4.
 * @return True when it has no header to switch.
 */
export function headerlessAt(module: RawModule, size: string): boolean {
  const rows = (module.themeRows || []).filter((each) => each.size === size);
  const own = rows.find((each) => !each.thumb || each.thumb === module.label) || rows[0];

  return Boolean(own && own.alwaysHeaderless !== undefined ? own.alwaysHeaderless : module.alwaysHeaderless);
}

/**
 * The name a size's picture goes by when it is not the panel's own, such as the Digital Clock's Time + Date.
 *
 * @param module The panel.
 * @param size The size key.
 * @return The picture's name, or null when the picture is the panel's own.
 */
export function captionAt(module: RawModule, size: string): string | null {
  const row = (module.themeRows || []).find((each) => each.size === size && each.thumb);

  return row && row.thumb && row.thumb !== module.label ? row.thumb : null;
}
