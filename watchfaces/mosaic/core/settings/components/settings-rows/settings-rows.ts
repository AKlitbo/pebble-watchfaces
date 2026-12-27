/**
 * The settings rows' logic: which rows of a section show, each row's value, and the value a control
 * hands back in the form the Clay page saves it.
 */

import type { SettingValue } from '../../data';
import { shows } from '../../model/page';
import type { Row, RowLink, Section } from '../../model/page';
import { useStore } from '../../store/context';

/**
 * A toggle's value as a true or false, whichever form it was kept in.
 *
 * @param value The kept value.
 * @return True for on.
 */
export function isOn(value: SettingValue | undefined): boolean {
  return value === true || value === 'true' || value === 1 || value === '1';
}

/** The Custom Vibration Pattern box's key, which the watch plays as a comma list of milliseconds. */
const VIBE_PATTERN_KEY = 'HEALTH_GOAL_VIBE_CUSTOM';

// the shortest and longest step the watch plays, GOAL_VIBE_PATTERN_MIN_MS and GOAL_VIBE_PATTERN_MAX_MS in the
// framework's health/goal_vibe_pattern.h. the box's maxlength already keeps a list inside the 40 steps it plays
const VIBE_STEP_MIN = 10;
const VIBE_STEP_MAX = 10000;

/**
 * The line under an input row whose text the watch would not play as written, or null when it reads fine.
 *
 * Only the Custom Vibration Pattern box has a rule. The watch reads any char but a digit as a gap between
 * steps and holds each step to what it plays, so a typo still buzzes something, just not what the wearer
 * wrote. The text is saved either way, and this says what form it takes.
 *
 * @param row The row.
 * @param value The text it holds.
 * @return The line, or null.
 */
export function inputWarning(row: Row, value: SettingValue | undefined): string | null {
  const text = value === undefined ? '' : String(value);

  if (row.key !== VIBE_PATTERN_KEY || text === '') {
    return null;
  }

  const steps = text.split(',').map(Number);
  const plays = /^\d+( *, *\d+)*$/.test(text) && steps.every((step) => step >= VIBE_STEP_MIN && step <= VIBE_STEP_MAX);

  return plays ? null : 'Write whole milliseconds from ' + VIBE_STEP_MIN + ' to ' + VIBE_STEP_MAX + ', separated by commas, such as 100,80,300.';
}

/**
 * The place a location row holds, as its label.
 *
 * @param value The kept value, the place as JSON.
 * @return The label, or empty for none.
 */
export function placeLabel(value: SettingValue | undefined): string {
  if (typeof value !== 'string' || value === '') {
    return '';
  }

  try {
    const place = JSON.parse(value);

    return place && typeof place.label === 'string' ? place.label : '';
  } catch {
    // a time zone row kept as "offset,label"
    return value.includes(',') ? value.slice(value.indexOf(',') + 1) : value;
  }
}

/** A place the phone found for a search, with the value a location row saves for it. */
export interface Place {
  label: string;
  value: string;
}

/** Where a location row's search stands: nothing asked, waiting on the phone, the places found, or a failed ask. */
export type SearchState = { kind: 'idle' } | { kind: 'searching' } | { kind: 'found'; places: Place[] } | { kind: 'failed' };

/**
 * A location row's search, which keeps only the latest ask's reply. A wearer who searches again before the
 * first reply lands would otherwise see the older places come in last and cover the ones they asked for.
 *
 * @param search Asks the phone for the places matching the text.
 * @param show Takes each new state of the search.
 * @return find to search for a text, and clear to drop the results and forget any ask still out.
 */
export function placeSearch(search: (text: string) => Promise<Place[]>, show: (state: SearchState) => void) {
  let latest = 0;

  return {
    find: (text: string) => {
      const ask = ++latest;

      show({ kind: 'searching' });
      search(text).then(
        (places) => {
          if (ask === latest) {
            show({ kind: 'found', places });
          }
        },
        () => {
          if (ask === latest) {
            show({ kind: 'failed' });
          }
        }
      );
    },
    clear: () => {
      latest++;
      show({ kind: 'idle' });
    },
  };
}

/**
 * What a screen reader says for a store link: its label without the trailing arrow, and that it opens the
 * plugin's store page, since the arrow alone does not say the settings page is being left.
 *
 * @param link The link a row carries.
 * @return The accessible name.
 */
export function linkName(link: RowLink): string {
  return link.label.replace(/\s*›\s*$/, '') + ", opens the plugin's store page";
}

/**
 * A store link's tap: the phone opens the page outside the settings page. The link's own navigation is
 * stopped, since on a phone it would load the store into the settings page and lose the page.
 *
 * @param open Opens a web page outside the settings page, the host's openLink.
 * @param link The link a row carries.
 * @return The click handler.
 */
export function followLink(open: (url: string) => void, link: RowLink) {
  return (event: { preventDefault: () => void }) => {
    event.preventDefault();
    open(link.url);
  };
}

/**
 * A section's rows that show for the settings as they stand. A row hidden by visibleWhen, or by a plugin
 * choice, does not apply and is left out. The Settings page draws no card for a section left with none,
 * such as Weather Location while the weather comes from a plugin.
 *
 * @param section The section.
 * @param values Every setting's value, by key.
 * @return The rows that show.
 */
export function rowsShown(section: Section, values: Record<string, SettingValue>): Row[] {
  return section.rows.filter((row) => shows(row, values));
}

/**
 * The shown rows as the section draws them. A plain note holds the help the phone's plugin fold moved out
 * of the select above it, so the note goes back under that control as its help. The control's store link
 * then follows the help, as it does on any other row. A plain note with no control above it, or under one
 * that has help of its own, stays a row of its own.
 *
 * @param rows The rows that show, in page order.
 * @return The rows to draw.
 */
export function withPlainHelp(rows: Row[]): Row[] {
  const drawn: Row[] = [];

  rows.forEach((row) => {
    const above = drawn[drawn.length - 1];

    if (row.type === 'pluginNote' && row.tone === 'plain' && above && above.key && !above.help) {
      drawn[drawn.length - 1] = { ...above, help: String(row.value || '') };
      return;
    }

    drawn.push(row);
  });

  return drawn;
}

/**
 * One section's rows as they show now, with what each row reads and the changes it sends.
 *
 * @param section The section.
 * @return The rows and the actions the view calls.
 */
export function useSettingsRows(section: Section) {
  const { doc, page, host, change } = useStore();
  const values = doc.settings;

  return {
    rows: withPlainHelp(rowsShown(section, values)),
    value: (row: Row) => (row.key ? values[row.key] : undefined),
    set: (key: string, value: SettingValue) => change({ type: 'setting', key, value }),
    reset: (keys: string[], label: string) => {
      const reset: Record<string, SettingValue> = {};

      keys.forEach((key) => {
        if (key in page.defaults) {
          reset[key] = page.defaults[key];
        }
      });

      change({ type: 'reset', values: reset, note: 'Reset ' + label.replace(/^Reset /, '').toLowerCase() });
    },
    search: (text: string, timeZone: boolean) => host.searchPlaces(text, timeZone),
    openLink: (url: string) => host.openLink(url),
  };
}
