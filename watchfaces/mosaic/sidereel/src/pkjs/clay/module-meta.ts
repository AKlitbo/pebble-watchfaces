/**
 * The panels this face has, keyed by label as the mosaic core's module-panels.ts names them. A panel with no
 * row here is not on the page. Each row's slug is the name its pictures start with, as in
 * resources/thumbnails/<slug>-<size>.png, which the thumbnails plugin and the settings data generator read.
 */

import type { ModuleMeta } from '../../../../core/pkjs/types';

const moduleMeta: Record<string, ModuleMeta> = {
  'Battery': { slug: 'battery' },
  'Weather': { slug: 'weather' },
  'Temperature': { slug: 'temp' },
  'Heart Rate': { slug: 'heartrate' },
  'Steps': { slug: 'steps' },
  'Distance': { slug: 'distance' },
  'Calories': { slug: 'calories' },
  'Sleep': { slug: 'sleep' },
  'Activity': { slug: 'activity' },
  'Step Goal': { slug: 'step-goal' },
  'Distance Goal': { slug: 'distance-goal' },
  'Calorie Goal': { slug: 'calorie-goal' },
  'Sleep Goal': { slug: 'sleep-goal' },
  'Activity Goal': { slug: 'activity-goal' },
  'Humidity': { slug: 'humidity' },
  'Wind Speed': { slug: 'wind' },
  'Sunrise': { slug: 'sunrise' },
  'Sunset': { slug: 'sunset' },
  'Daylight': { slug: 'daylight' },
  'Sun': { slug: 'sun' },
  'Conditions': { slug: 'conditions' },
  'Beats': { slug: 'beats' },
  'Date': { slug: 'date' },
  'Time Zone 1': { slug: 'tz1' },
  'UV': { slug: 'uv' },
  'Hi/Low': { slug: 'hilo' },
  'Precipitation': { slug: 'precip' },
  'HR Graph': { slug: 'hrgraph' },
  'Steps Graph': { slug: 'stepsgraph' },
  'Moon': { slug: 'moon' },
  'Feels Like': { slug: 'feels' },
  'Pressure': { slug: 'pressure' },
  'Dew Point': { slug: 'dew' },
  'Week Number': { slug: 'weeknum' },
  'Day of Year': { slug: 'dayofyear' },
  'Epoch Clock': { slug: 'epoch' },
  'Days Left': { slug: 'daysleft' },
  'Weekday Dots': { slug: 'weekday-dots' },
  'Next Moon': { slug: 'next-moon' },
  'Julian Date': { slug: 'julian' },
  'Weeks Left': { slug: 'weeksleft' },
  'Next Alarm': { slug: 'alarm' },
  'Year Progress': { slug: 'year-progress' },
  'Day Progress': { slug: 'day-progress' },
  'Hour Progress': { slug: 'hour-progress' },
  'Week Progress': { slug: 'week-progress' },
  'Watch & Phone Battery': { slug: 'battery-battery' },
  'Phone Battery': { slug: 'phone-battery' },
};

// the block sizes this face's layout places, and so the sizes its thumbnails come in.
// embed-thumbnails.ts refuses a png in any other size
export const thumbnailSizes = ['1x2', '2x2'];

export default moduleMeta;
