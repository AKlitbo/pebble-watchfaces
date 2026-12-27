/**
 * What the settings app asks of the phone. On a phone the face's phone code answers over the settings
 * page bridge. In a browser browser-host.ts answers in its place and keeps the settings in the browser.
 *
 * The bridge hands a failure back as an answer with an error rather than throwing, so every call that
 * can fail resolves either way.
 */

import type { ClayConfigItem } from '../../paf/ts/clay/types';
import type { PanelCatalogue } from '../../paf/ts/readings/plugin-panels';
import type { SettingValue } from './data';

/** What the page opens with. */
export interface Opened {
  /** The settings page as the phone folded it this time, with the plugin features' rows added. */
  page: ClayConfigItem[];
  /** The settings the phone keeps, by key. A value can come wrapped as `{ value }`, the way Clay keeps some. */
  values: Record<string, unknown>;
  /** The watch the page opened from, such as emery or gabbro. One build serves both. */
  platform: string;
  /** True when the phone keeps nothing yet and the watch did not send its settings in time, so the values are only defaults. */
  awaitingWatch?: boolean;
}

/**
 * How a host with no phone behind it words the save, such as the browser's. The top bar says these in place
 * of the phone's Synced and Offline.
 */
export interface AwayWords {
  /** What the save chip says once a save is kept, such as "Saved in this browser". */
  saved: string;
  /** What the save chip says while saves fail. */
  failed: string;
  /** The line under the top bar while saves fail. */
  failedLine: string;
}

export interface Host {
  /**
   * Set by a host with no phone behind it, such as the browser's. The top bar uses its words, and the plugin
   * editor says plugin panels are made on the phone. Left out on the phone.
   */
  away?: AwayWords;
  getSettings(): Promise<Opened>;
  /**
   * Keeps the values on the phone and sends them on to the watch. Only the keys the app holds go, and the
   * phone lays them over what it keeps.
   */
  saveSettings(values: Record<string, SettingValue>): Promise<{ error?: string } | void>;
  /** The installed plugins, the phone's last copy of their readings, and the complication picks. */
  readCatalogue(): Promise<PanelCatalogue>;
  /** Reads one plugin afresh and hands back the catalogue with its readings folded in. */
  readPlugin(uuid: string): Promise<PanelCatalogue>;
  /** Places a location search offers for what the wearer typed. A time zone field needs each place's zone. */
  searchPlaces(text: string, timeZone?: boolean): Promise<{ label: string; value: string }[]>;
  /** Hands over one panel picture by name, as an address an img can show, for a host that holds the pictures itself. */
  picture?(name: string): Promise<string>;
  /**
   * Opens a web page outside the settings page, such as a plugin's page in the Pebble app store, so the
   * settings stay open behind it.
   */
  openLink(url: string): void;
}
