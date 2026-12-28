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
  /** True when the host already knows it cannot keep a save, such as a browser with its storage turned off, so the top bar says so from the start. */
  notKept?: boolean;
}

/**
 * How a host with no phone behind it words the save, such as the browser's. The top bar says these in place
 * of the phone's Synced and Offline.
 */
export interface AwayWords {
  /** What the save chip says once a save is kept, such as "Saved". It is short, since the chip shares a phone's width with the layout. */
  saved: string;
  /** What the save chip says while saves fail. */
  failed: string;
  /** The line under the top bar while saves fail. */
  failedLine: string;
}

/**
 * The Pebble app store's plugin list, for a host with no phone behind it. The plugin editor lists every plugin
 * in it, links each to its listing, and looks up one more from a store link the wearer pastes.
 */
export interface AppStore {
  /** When the list was taken, as YYYY-MM-DD, or null when it did not load. */
  taken(): string | null;
  /** The address of a plugin's store listing, or null for a plugin the list does not hold. */
  link(uuid: string): string | null;
  /**
   * Looks up the plugin a store link names and adds it to the catalogue, so the next read hands it back. It is
   * the only call that asks the store anything.
   */
  lookUp(text: string): Promise<{ uuid: string; name: string } | { error: string }>;
}

export interface Host {
  /**
   * Set by a host with no phone behind it, such as the browser's. The top bar uses its words, and the plugin
   * editor makes panels from the store's plugin list in place of the phone's plugins. Left out on the phone.
   */
  away?: AwayWords;
  /** The store's plugin list, on a host with no phone behind it. Left out on the phone, which lists its own plugins. */
  appStore?: AppStore;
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
