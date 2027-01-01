/**
 * The readout sheet's chips and the tiles each one offers, in Gridlock's order: Complications and Plugins
 * first, then Runtime's own groups, then All.
 *
 * The sheet opens on the first of Runtime's own groups, as Gridlock's palette does while no picked
 * complication is waiting to be placed. The chip picked stays picked from one slot's sheet to the next.
 */

import { GROUP_ICONS } from '../../../paf/plugins/settings/app/components/tile-palette/group-icons';
import type { GroupIconName } from '../../../paf/plugins/settings/app/components/tile-palette/group-icons';
import { READOUT_GROUPS, everyReading, readoutsIn } from './readouts';
import type { Readout, ReadoutGroup } from './readouts';

/** The chip for the five complications. */
export const COMPLICATIONS = 'Complications' as const;

/** The chip for the wearer's own plugin readouts. */
export const PLUGINS = 'Plugins' as const;

/** The chip for every readout. */
export const ALL = 'All' as const;

/** Every chip, in the order they show. */
export const CHIPS: readonly GroupIconName[] = [COMPLICATIONS, PLUGINS, ...READOUT_GROUPS, ALL];

/**
 * The chips as the palette draws them, each with the drawing every face's chip of that kind wears. The
 * drawings take the chip's black ink rather than their own colours, which are made for a dark chip and fade
 * into the 95 grey.
 */
export const PALETTE_CHIPS: { name: string; label: string; icon: string; iconSvg: string }[] = CHIPS.map((name) => ({ name, label: name, icon: GROUP_ICONS[name].icon, iconSvg: GROUP_ICONS[name].iconSvg }));

/** The chip the sheet opens on. */
export const FIRST_CHIP: string = READOUT_GROUPS[0];

/**
 * The chip to show: the one picked, or the first of Runtime's own groups for a name the sheet does not offer.
 *
 * @param picked The chip picked last.
 * @return The chip's name.
 */
export function chipFor(picked: string | null): string {
  return picked !== null && (CHIPS as readonly string[]).includes(picked) ? picked : FIRST_CHIP;
}

/**
 * The readouts a chip offers.
 *
 * @param chip The chip.
 * @return The readouts, in their list order.
 */
export function tilesFor(chip: string): Readout[] {
  // TODO: offer the complications and the library's plugin readouts once plugin readouts reach the slots
  if (chip === COMPLICATIONS || chip === PLUGINS) {
    return [];
  }

  return chip === ALL ? everyReading() : readoutsIn(chip as ReadoutGroup);
}

/**
 * What a chip with no tiles says.
 *
 * @param chip The chip.
 * @return The line.
 */
export function emptyText(chip: string): string {
  if (chip === COMPLICATIONS) {
    return 'Complications come to the slots soon. Set each one up in the Pebble app, under Watch Settings, Complications.';
  }

  return chip === PLUGINS ? 'Plugin readouts come to the slots soon.' : 'Nothing here.';
}

/**
 * The button beside the count line that goes back to All, which says how many All would show.
 *
 * @param chip The chip.
 * @return The button's words, such as Show All 22 Readouts, or null under All.
 */
export function showAllText(chip: string): string | null {
  return chip === ALL ? null : 'Show All ' + everyReading().length + ' Readouts';
}

/**
 * The count line along the palette's foot.
 *
 * @param chip The chip.
 * @param count How many tiles it shows.
 * @return The line.
 */
export function countText(chip: string, count: number): string {
  const readouts = count + (count === 1 ? ' readout' : ' readouts');

  return chip === ALL ? readouts : readouts + ' in ' + chip;
}
