/**
 * What a slot can show, as the Build page finds and groups it, from the one table the phone's list of settings
 * reads too. The groups give the readout sheet its chips.
 */

import { READOUTS } from '../../pkjs/look-names';
import type { Readout, ReadoutGroup } from '../../pkjs/look-names';
import { READOUT_COUNT } from './runtime-look';

export type { Readout, ReadoutGroup };

/** The slot pick that leaves the slot blank. */
export const READOUT_NOTHING = 21;

/** The groups in the order their chips show. */
export const READOUT_GROUPS: readonly ReadoutGroup[] = ['Weather', 'Health', 'Clock'];

/**
 * One readout by its id.
 *
 * @param id The watch's `ReadoutId`.
 * @return The readout, or undefined for an id past the list.
 */
export function readoutOf(id: number): Readout | undefined {
  return id >= 0 && id < READOUT_COUNT ? READOUTS.find((readout) => readout.id === id) : undefined;
}

/**
 * The readouts one group holds, in their list order.
 *
 * @param group The group.
 * @return The readouts.
 */
export function readoutsIn(group: ReadoutGroup): Readout[] {
  return READOUTS.filter((readout) => readout.group === group);
}

/**
 * Every reading a slot can show, Default and Nothing left out, in their list order.
 *
 * @return The readouts.
 */
export function everyReading(): Readout[] {
  return READOUTS.filter((readout) => readout.group !== null);
}
