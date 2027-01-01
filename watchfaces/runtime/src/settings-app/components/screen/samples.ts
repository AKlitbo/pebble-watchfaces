/**
 * The reading each readout shows on the Build page's watch, written the way readout.c writes it.
 *
 * The page has no live readings, so each readout shows one made up value, the dev fixture's where it has one:
 * 21C and partly cloudy, a heart rate of 72, and 8431 steps. The desktops whose readouts sit in a tight column
 * squeeze the spaces out, as readout.c does, so 12 km/h reads 12kmh there.
 */

import type { Form } from '../../data/slots.g';

/**
 * Each readout's value written out, by ReadoutId, with its tight form where readout.c writes that apart rather
 * than squeezing the spaces out. Default and Nothing write nothing.
 */
const SAMPLES: Record<number, string | { full: string; tight: string }> = {
  1: 'PCLDY',
  2: '21C',
  3: '72',
  4: '8431',
  5: '26/14',
  6: '23C',
  7: '48%',
  8: { full: '12 km/h', tight: '12kmh' },
  9: '6',
  10: '20%',
  11: { full: '1016 hPa', tight: '1016' },
  12: '9C',
  13: '06:31',
  14: '20:14',
  15: '7h 11m',
  16: '1840',
  17: '42m',
  18: '06:30',
  19: '25',
  20: '169',
  22: '6.2 KM',
  23: '3.9 MI',
};

/** The Heart Rate readout, which names its unit beside a full name or a word. */
const READOUT_HEART = 3;

/**
 * What a readout shows on the page's watch, as readout.c writes it for a desktop's form.
 *
 * @param readout The ReadoutId the slot shows, never Default.
 * @param form How the desktop names its readouts.
 * @return The value, or empty for Nothing.
 */
export function sampleText(readout: number, form: Form): string {
  // a full name or a word leaves the number bare, so those two forms say what it counts
  if (readout === READOUT_HEART && (form === 'title' || form === 'word')) {
    return '72 bpm';
  }

  const tight = form === 'code' || form === 'word' || form === 'variable';
  const sample = SAMPLES[readout] ?? '';

  if (typeof sample !== 'string') {
    return tight ? sample.tight : sample.full;
  }

  return tight ? sample.replace(/ /g, '') : sample;
}
