/**
 * The shape of the settings data tools/settings-data writes into settings-data.g.ts beside this file: each
 * look's picture name, and the folders the phone serves the pictures from.
 */

/** Everything the generator writes. */
export interface SettingsData {
  /**
   * Each look's picture file name without `.png`, such as `win95-dark`, by desktop and then look: the VS Code
   * theme for VS Code, the Desktop Theme for the rest. The card and the Build watch picture share it.
   */
  looks: string[][];
  /**
   * Each folder the page asks for pictures from, by the asset name it is served under, with its path from the
   * face's root. settingsPage.assets in the appinfo serves each of these.
   */
  assets: Record<string, string>;
}
