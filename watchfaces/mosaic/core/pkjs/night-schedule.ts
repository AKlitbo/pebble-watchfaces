/**
 * The Clay rows that set when the night layout takes over, the framework's night schedule rows in the
 * family's keys and words.
 *
 * The wording names both ends of the swap. Naming only sunset reads as a one-way trip into night with no way
 * back. The two clocks double as the fixed schedule and as the fallback whenever the watch has no sun
 * readings, so nobody has to be asked what happens before the weather has arrived.
 */

import type { ClayConfigItem } from '../../paf/ts/clay/types';
import { NIGHT_MODE, nightScheduleRows } from '../../paf/ts/clay/night-schedule-rows';

/**
 * The three rows, ready to drop into a config section under the layout builder.
 *
 * @return The mode picker and the two clocks, in the order they should appear.
 */
export function nightScheduleItems(): ClayConfigItem[] {
  return nightScheduleRows({
    keys: { mode: 'LAYOUT_NIGHT_MODE', start: 'LAYOUT_NIGHT_START', end: 'LAYOUT_NIGHT_END' },
    labels: { mode: 'Swap Day & Night Layouts', start: 'Night Starts', end: 'Night Ends' },
    help: {
      mode: 'Switches between your Day and Night layouts on its own. At Sunset & Sunrise uses your weather source, and the Night Starts and Night Ends times until it has them.',
      start: 'When to switch to the Night layout. At Sunset & Sunrise uses it too, until the watch has a sunset time.',
      end: 'When to return to the Day layout. At Sunset & Sunrise uses it too, until the watch has a sunrise time.',
    },
    modes: { never: 'Never', sun: 'At Sunset & Sunrise', custom: 'At Custom Times' },
    // 21:00 and 07:00
    defaults: { mode: NIGHT_MODE.never, start: 42, end: 14 },
  });
}
