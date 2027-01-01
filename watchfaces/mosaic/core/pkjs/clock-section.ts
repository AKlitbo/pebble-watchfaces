/**
 * The Clock section of the settings page.
 *
 * Every face in the family asks the same questions and stores them under the same keys, so the rows are built
 * once here.
 */

import configBuilder from '../../paf/ts/pkjs/config-builder';
import type { ClayConfigItem } from '../../paf/ts/clay/types';
import { heading, select, VIBE_OPTIONS } from '../../paf/ts/pkjs/config-rows';

/**
 * The alternate time zone row, searched the same way as the weather's manual location. It sits in the Clock
 * section, since the clock reads it whatever the weather source.
 *
 * @return The time zone search that sets the Time Zone 1 panel.
 */
export function timeZoneItem(): ClayConfigItem {
  return {
    type: 'locationsearch',
    messageKey: 'CLOCK_TIMEZONE_1',
    timeZone: true,
    label: 'Alternate Time Zone',
    description: 'Shown on the Time Zone 1 panel. Search a city or a zone such as Europe/London, or type an offset such as UTC+05:30.',
  };
}

/**
 * The whole section, ready to drop into the page.
 *
 * @param options.dateFormat The date format the face starts on.
 * @param options.weekStartHelp Which of the face's panels the first day of the week changes.
 * @return The Clock section.
 */
export function clockSection(options: { dateFormat: string; weekStartHelp: string }): ClayConfigItem {
  return {
    type: 'section',
    items: [
      heading('Clock'),
      select('CLOCK_TIME_FORMAT', 'Time Format', [
        { label: 'System Default', value: 0 },
        { label: '12-hour (08:30)', value: 1 },
        { label: '12-hour (8:30)', value: 4 },
        { label: '24-hour (20:30)', value: 2 },
      ], 0),
      select('CLOCK_DATE_FORMAT', 'Date Format', configBuilder.defaultDateOptions, options.dateFormat),
      select('CLOCK_WEEK_START', 'Week Starts On', [
        { label: 'Sunday', value: 0 },
        { label: 'Monday', value: 1 },
      ], 0, options.weekStartHelp),
      timeZoneItem(),
      select('CLOCK_HOURLY_VIBE', 'Hourly Vibration', VIBE_OPTIONS, 0, 'Vibrates at the top of each hour, except during Quiet Time.'),
    ],
  };
}
