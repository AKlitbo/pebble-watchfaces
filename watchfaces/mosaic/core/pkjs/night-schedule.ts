/**
 * The Clay rows that set when the night layout takes over, the framework's night schedule rows in the
 * family's keys. The framework's shared words name the looks as layouts unless a face gives another noun.
 *
 * The two clocks double as the fixed schedule and as the fallback whenever the watch has no sun readings, so
 * nobody has to be asked what happens before the weather has arrived.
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
    // 21:00 and 07:00
    defaults: { mode: NIGHT_MODE.never, start: 42, end: 14 },
  });
}
