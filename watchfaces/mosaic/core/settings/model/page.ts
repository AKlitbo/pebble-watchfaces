/**
 * Reads the settings page the phone hands over into the sections and rows the app draws.
 *
 * The phone folds the face's page each time the settings open: the plugin features add their choice to a
 * provider select, notes under it, and the supported plugins panel, and mark rows that mean nothing while
 * a plugin is picked. The app draws the page as folded, so a row a feature adds needs no app code.
 */

import type { ClayConfigItem, VisibilityCondition, VisibilityRule } from '../../../paf/ts/clay/types';
import type { SettingValue } from '../data';

/** One row the app draws, the fields of its Clay item it reads. */
export interface Row {
  type: string;
  key?: string;
  label?: string;
  help?: string;
  value?: SettingValue;
  options?: { label: string; value: string | number }[];
  visibleWhen?: VisibilityRule | VisibilityRule[];
  pluginSourceHides?: string;
  attributes?: Record<string, unknown>;
  timeZone?: boolean;
  tone?: string;
  resetKeys?: string[];
  panel?: ClayConfigItem['panel'];
  link?: RowLink;
}

/**
 * A link a page item can carry to a plugin's page in the Pebble app store, drawn as a button under the
 * row. Clay ignores the field, so the Clay page shows the row without it.
 */
export interface RowLink {
  label: string;
  url: string;
}

/**
 * The ids of the page's own Layout and Appearance sections, made from their headings. The Layouts sheet and
 * the Look page draw their rows, and a backup files their keys under Layouts and Look.
 */
export const LAYOUT_SECTION = 'layout';
export const LOOK_SECTION = 'appearance';

/** One section of the page. */
export interface Section {
  id: string;
  title: string;
  rows: Row[];
}

/** The page as the app draws it. */
export interface Page {
  sections: Section[];
  /** The default of every key the page holds, the hidden stores and builders included. */
  defaults: Record<string, SettingValue>;
  /** The row types on the page the app has no drawing for. */
  unknown: string[];
}

/** The rows the app draws, by Clay type. */
const ROW_TYPES = ['text', 'heading', 'select', 'toggle', 'input', 'locationsearch', 'color', 'resetButton', 'pluginNote', 'pluginPanel'];

/** Rows the page keeps for itself, or builders the app draws in its own way, so none gets a row. */
const KEPT_BY_APP = ['hiddenStore', 'layoutBuilder', 'themeBuilder', 'pluginPanelCatalogue', 'pluginKinds'];

/** The value a provider select saves when the wearer picks the Pebble app plugin. */
const PLUGIN_VALUE = 'plugin';

/** What a watch has, for Clay's capability filter. */
const PLATFORMS: Record<string, string[]> = {
  emery: ['PLATFORM_EMERY', 'RECT', 'COLOR', 'HEALTH', 'MICROPHONE', 'SPEAKER', 'TOUCH', 'RGB_BACKLIGHT'],
  gabbro: ['PLATFORM_GABBRO', 'ROUND', 'COLOR', 'HEALTH', 'MICROPHONE', 'SPEAKER', 'TOUCH', 'RGB_BACKLIGHT'],
};

/**
 * Whether Clay's capability filter keeps an item on this watch. A name takes a NOT_ prefix to invert.
 * A name not in the list for the watch reads as missing, the same as Clay.
 *
 * @param item The item.
 * @param platform The watch the page opened from.
 * @return True to keep it.
 */
export function hasCapabilities(item: { capabilities?: string[] }, platform: string): boolean {
  const has = PLATFORMS[platform] || PLATFORMS.emery;

  return (item.capabilities || []).every((name) => (name.startsWith('NOT_') ? !has.includes(name.slice(4)) : has.includes(name)));
}

/** A title as a section's id, `Calendar & Stocks` as `calendar-stocks`. */
function sectionId(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** An item's store link, kept only when it has a label and a web address to open. */
function linkOf(value: unknown): RowLink | null {
  if (!value || typeof value !== 'object') {
    return null;
  }

  const { label, url } = value as Record<string, unknown>;

  return typeof label === 'string' && typeof url === 'string' && /^https:\/\//.test(url) ? { label, url } : null;
}

/** One page item as the row the app draws. */
function rowOf(item: ClayConfigItem): Row {
  const row: Row = { type: item.type };
  const extra = item as ClayConfigItem & { resetKeys?: unknown; link?: unknown };
  const value = item.defaultValue;

  if (item.messageKey) {
    row.key = item.messageKey;
  }

  if (item.label) {
    row.label = item.label;
  }

  if (item.description) {
    row.help = item.description;
  }

  if (value !== undefined) {
    row.value = value;
  }

  if (item.options) {
    row.options = item.options.map((option) => ({ label: option.label, value: option.value }));
  }

  if (item.visibleWhen) {
    row.visibleWhen = item.visibleWhen;
  }

  if (item.pluginSourceHides) {
    row.pluginSourceHides = item.pluginSourceHides;
  }

  if (item.attributes) {
    row.attributes = item.attributes;
  }

  if (item.timeZone) {
    row.timeZone = true;
  }

  if (item.tone) {
    row.tone = item.tone;
  }

  if (Array.isArray(extra.resetKeys)) {
    row.resetKeys = extra.resetKeys.map(String);
  }

  if (item.panel) {
    row.panel = item.panel;
  }

  const link = linkOf(extra.link);

  if (link) {
    row.link = link;
  }

  return row;
}

/** Every item on the page, groups and sections opened up, in page order. */
function allItems(items: ClayConfigItem[]): ClayConfigItem[] {
  return items.flatMap((item) => [item, ...(item.items ? allItems(item.items) : [])]);
}

/**
 * Reads the folded page.
 *
 * @param page The page items, as the phone folded them.
 * @param platform The watch the page opened from.
 * @return The sections, the defaults, and any row type the app cannot draw.
 */
export function readPage(page: ClayConfigItem[], platform: string): Page {
  const unknown = new Set<string>();
  const defaults: Record<string, SettingValue> = {};

  allItems(page).forEach((item) => {
    const value = item.defaultValue;

    if (item.messageKey && (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')) {
      defaults[item.messageKey] = value;
    }
  });

  const rowsOf = (items: ClayConfigItem[], title: ClayConfigItem | undefined): Row[] =>
    items.flatMap((item) => {
      if (item === title || !hasCapabilities(item, platform)) {
        return [];
      }

      if (item.items) {
        return rowsOf(item.items, undefined);
      }

      if (KEPT_BY_APP.includes(item.type)) {
        return [];
      }

      if (!ROW_TYPES.includes(item.type)) {
        unknown.add(item.type);
      }

      return [rowOf(item)];
    });

  const sections = page
    .filter((item) => item.type === 'section' && hasCapabilities(item, platform))
    .map((section) => {
      const items = section.items || [];
      const heading = items.find((item) => item.type === 'heading');
      const title = heading ? String(heading.defaultValue) : 'Settings';

      return { id: sectionId(title), title, rows: rowsOf(items, heading) };
    });

  return { sections, defaults, unknown: [...unknown] };
}

/** A setting's value, compared as text, since Clay hands a select back as a string. */
function same(wanted: string | number | boolean, value: SettingValue | undefined): boolean {
  return value !== undefined && String(wanted) === String(value);
}

/** Whether one condition holds. A condition on a key the page has no value for never holds, as on the Clay page. */
function holds(condition: VisibilityCondition, values: Record<string, SettingValue>): boolean {
  const value = values[condition.key];

  if ('notIn' in condition) {
    return value !== undefined && !condition.notIn.some((wanted) => same(wanted, value));
  }

  return condition.in.some((wanted) => same(wanted, value));
}

/**
 * Whether a row shows, by the same rules the Clay page reads: every visibleWhen entry has to hold,
 * an anyOf entry holds when one of its conditions does, and a row marked with pluginSourceHides hides
 * while its select is on the plugin.
 *
 * @param row The row.
 * @param values Every setting's value, by key.
 * @return True to show it.
 */
export function shows(row: Row, values: Record<string, SettingValue>): boolean {
  if (row.pluginSourceHides && same(PLUGIN_VALUE, values[row.pluginSourceHides])) {
    return false;
  }

  const rules = Array.isArray(row.visibleWhen) ? row.visibleWhen : row.visibleWhen ? [row.visibleWhen] : [];

  return rules.every((rule) => ('anyOf' in rule ? rule.anyOf.some((condition) => holds(condition, values)) : holds(rule, values)));
}
