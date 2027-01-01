/**
 * The readout sheet's chips and the tiles each one offers, in Gridlock's order: Complications and Plugins
 * first, then Runtime's own groups, then All, which holds every one of Runtime's own readouts.
 *
 * The sheet opens on Complications while a complication picked in the Pebble app waits for a slot on the open
 * setup, and on the first of Runtime's own groups otherwise, as Gridlock's palette does. The chip picked stays
 * picked from one slot's sheet to the next. The Complications and Plugins tiles come from pick-list.ts.
 */

import { GROUP_ICONS } from '../../../../../../paf/plugins/settings/app/components/tile-palette/group-icons';
import type { GroupIconName } from '../../../../../../paf/plugins/settings/app/components/tile-palette/group-icons';
import { READOUT_GROUPS, everyReading, readoutsIn } from '../../../../models/readouts';
import type { Readout, ReadoutGroup } from '../../../../models/readouts';

/** The chip for the five complications. */
export const COMPLICATIONS = 'Complications' as const;

/** The chip for the wearer's own plugin readouts. */
export const PLUGINS = 'Plugins' as const;

/** The chip for every readout. */
export const ALL = 'All' as const;

/** Every chip, in the order they show. */
export const CHIPS: readonly GroupIconName[] = [COMPLICATIONS, PLUGINS, ...READOUT_GROUPS, ALL];

/** A chip as the palette draws it, with a count of what waits under it. */
export interface Chip {
  name: string;
  label: string;
  icon: string;
  iconSvg: string;
  count?: { value: number; spoken: string };
}

/**
 * The chips as the palette draws them, each with the drawing every face's chip of that kind wears. The
 * drawings take the chip's black ink rather than their own colours, which are made for a dark chip and fade
 * into the 95 grey.
 */
export const PALETTE_CHIPS: Chip[] = CHIPS.map((name) => ({ name, label: name, icon: GROUP_ICONS[name].icon, iconSvg: GROUP_ICONS[name].iconSvg }));

/**
 * The chips with the count of complications waiting for a slot on the Complications chip.
 *
 * @param waiting How many complications picked in the Pebble app the open setup does not show yet.
 * @return The chips.
 */
export function chipsWith(waiting: number): Chip[] {
  const spoken = waiting + (waiting === 1 ? ' complication' : ' complications') + ' to place';

  return PALETTE_CHIPS.map((chip) => (chip.name === COMPLICATIONS && waiting > 0 ? { ...chip, count: { value: waiting, spoken } } : chip));
}

/** The chip the sheet opens on with nothing waiting. */
export const FIRST_CHIP: string = READOUT_GROUPS[0];

/**
 * The chip to show: the one picked, or for nothing picked yet or a name the sheet does not offer, Complications
 * while one waits for a slot and the first of Runtime's own groups otherwise.
 *
 * @param picked The chip picked last.
 * @param waiting Whether a complication picked in the Pebble app waits for a slot on the open setup.
 * @return The chip's name.
 */
export function chipFor(picked: string | null, waiting: boolean = false): string {
  if (picked !== null && (CHIPS as readonly string[]).includes(picked)) {
    return picked;
  }

  return waiting ? COMPLICATIONS : FIRST_CHIP;
}

/**
 * Whether a chip offers complications or plugin readouts rather than Runtime's own readouts.
 *
 * @param chip The chip.
 * @return True for Complications and Plugins.
 */
export function isPanelChip(chip: string): boolean {
  return chip === COMPLICATIONS || chip === PLUGINS;
}

/**
 * Runtime's own readouts a chip offers.
 *
 * @param chip The chip.
 * @return The readouts, in their list order, and none for Complications and Plugins.
 */
export function tilesFor(chip: string): Readout[] {
  if (isPanelChip(chip)) {
    return [];
  }

  return chip === ALL ? everyReading() : readoutsIn(chip as ReadoutGroup);
}

/**
 * What a chip with no tiles says.
 *
 * @param chip The chip.
 * @param phonePlugins Whether the phone has a plugin a new plugin readout can read from.
 * @return The line.
 */
export function emptyText(chip: string, phonePlugins: boolean = false): string {
  if (chip === COMPLICATIONS) {
    return 'No complications to show. Assign one in the Pebble app under Settings, Plugins, Complications.';
  }

  if (chip === PLUGINS) {
    return phonePlugins ? 'No plugin readouts yet.' : 'No plugin readouts yet. Install a plugin on your phone to show its readings here.';
  }

  return 'Nothing here.';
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
 * The count line along the palette's foot, which counts the tiles as readouts under every chip, an unassigned
 * complication's greyed tile included.
 *
 * @param chip The chip.
 * @param count How many tiles it shows.
 * @return The line, such as 5 readouts in Complications.
 */
export function countText(chip: string, count: number): string {
  const readouts = count + (count === 1 ? ' readout' : ' readouts');

  return chip === ALL ? readouts : readouts + ' in ' + chip;
}
