/**
 * The Health section of the settings page.
 *
 * Both faces in the family ask for the same goals, the same units and the same celebration buzz,
 * and store them under the same keys, so the rows are built once here rather than written out
 * twice and drifting.
 *
 * The goal rows are the framework's, from goal-rows.ts, with this family's own rows between them.
 * The goal tables send an index rather than the number itself. The watch keeps the real figures in
 * the framework's goals.h, so a picker only has to agree with it on the order.
 */

import type { ClayConfigItem, ClayOption } from '../../paf/ts/clay/types';
import { select, heading, subheading } from '../../paf/ts/pkjs/config-rows';
import {
  activityHeading,
  stepGoalRow,
  distanceGoalRow,
  distanceUnitRow,
  calorieGoalRow,
  activityGoalRow,
  sleepHeading,
  sleepGoalRow,
  heartHeading,
  heartRateLimitRow,
  goalAlertRows,
} from '../../paf/ts/pkjs/goal-rows';

// the family's own Goal Met Vibration picks, offered after the framework's None, Short, Long, and
// Double. each value is a comma list of milliseconds the watch buzzes straight through, so the tune
// lives here in the config rather than in the watch binary. the numerals are the tunes' own names, so they stay in
// this order and the gaps between them are right
const FANFARES: ClayOption[] = [
  { label: 'Fanfare VII', value: '50,50,50,50,50,50,250,150,250,150,250,150,100,100,100,100,600' },
  { label: 'Fanfare VIII', value: '50,60,50,60,50,60,300,180,300,180,300,180,110,110,110,110,700' },
  { label: 'Fanfare X', value: '60,50,60,50,60,50,350,250,350,250,350,250,120,100,120,100,800' },
  { label: 'Fanfare XII', value: '70,60,70,60,70,60,400,200,400,200,400,200,150,100,150,100,900' },
  { label: 'Fanfare XIII', value: '40,40,40,40,40,40,200,100,200,100,200,100,80,80,80,80,500' },
];

// the Pebble Round 2 has no heart rate sensor, so the rows that set one up stay off its page
const HEART_WATCHES = ['NOT_PLATFORM_GABBRO'];

const HRV_STILL = [30, 40, 50, 60, 80, 100, 150, 200].map((n, i) => ({ label: String(n), value: i }));
const HRV_WALK = [5, 10, 15, 20, 30].map((n, i) => ({ label: n + ' steps', value: i }));
/**
 * The gaps between heartbeats each HRV reading leaves out at its start, in the order the page sends
 * them. The page sends the index and the watch keeps the counts, so its table has to match this one.
 */
const HRV_SETTLE_GAPS = [3, 5, 8, 10, 12, 15, 20];

/** The index the settle choice starts on, which is 10 gaps, the framework's own default. */
const HRV_SETTLE_DEFAULT = 3;

const HRV_SETTLE = HRV_SETTLE_GAPS.map((n, i) => ({ label: n + ' gaps', value: i }));

/** The HRV settings under their own subheading, for a face that has HRV panels. */
function hrvItems(): ClayConfigItem[] {
  const rows = [
    subheading('HRV'),
    select('HEALTH_HRV_COUNT', 'HRV Readings', [
      { label: 'Not While Walking', value: 0 },
      { label: 'Only When Still', value: 1 },
      { label: 'Any Time', value: 2 },
    ], 0, 'Which readings count toward your HRV. Walking makes it read high, so Not While Walking is a good place to start.'),
    select('HEALTH_HRV_STILL', 'Still Up To', HRV_STILL, 3, 'How much your wrist can move and still count as still. A higher number lets more readings in. The HRV Tuning panel shows the movement in each of yours.'),
    select('HEALTH_HRV_WALK', 'Walking From', HRV_WALK, 1, 'How many steps during a reading count as walking, since typing moves your wrist too. The HRV Tuning panel shows the steps in each of yours.'),
    select('HEALTH_HRV_SETTLE', 'Skip at Start', HRV_SETTLE, HRV_SETTLE_DEFAULT, 'How many gaps between heartbeats to skip while the sensor settles. Raise it if your readings start out uneven. KEPT on the HRV Tuning panel shows how much of each reading counted.'),
  ];

  return rows.map((row) => ({ ...row, capabilities: HEART_WATCHES }));
}

/**
 * The whole section, ready to drop into the page.
 *
 * @param options What the face has. `hrv` adds the HRV settings for a face with HRV panels.
 * @return The Health section with its goals, units and the goal-met buzz.
 */
export function healthSection(options: { hrv?: boolean } = {}): ClayConfigItem {
  return {
    type: 'section',
    items: [
      heading('Health'),
      // steps lead since that is the goal most people set, and each unit sits beside its goal
      activityHeading(),
      stepGoalRow(),
      select('HEALTH_STEPS_MODE', 'Steps Panel Shows', [
        { label: 'Steps', value: 0 },
        { label: 'Miles', value: 1 },
        { label: 'Kilometres', value: 2 },
      ], 0, 'Whether the Steps panel shows your step count or the distance you walked.'),
      distanceGoalRow(),
      distanceUnitRow({ description: 'The unit on the Distance and Distance Goal panels.' }),
      calorieGoalRow(),
      activityGoalRow(),
      sleepHeading(),
      sleepGoalRow(),
      heartHeading(HEART_WATCHES),
      heartRateLimitRow({ description: 'The heart rate that fills the bar on the 2x2 Heart Rate panel.', capabilities: HEART_WATCHES }),
      ...(options.hrv ? hrvItems() : []),
      ...goalAlertRows({
        description: 'Vibrates once a day for each step, distance, calorie, and activity goal you reach. The fanfares are longer rhythms, and Custom plays your own.',
        vibePicks: FANFARES,
        custom: true,
      }),
    ],
  };
}
