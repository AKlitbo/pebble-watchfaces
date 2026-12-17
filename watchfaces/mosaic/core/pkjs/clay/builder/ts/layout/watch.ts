/**
 * The panels a watch can't show. The Pebble Round 2 has no heart rate sensor, so its palette and its
 * Custom Colours leave the heart rate and HRV panels out.
 *
 * reads_heart_sensor in gridlock's layouts.c lists the same panels, so one saved from a Pebble Time 2
 * is left off the round watch rather than drawn with no reading in it.
 *
 * This is a Clay builder piece. esbuild bundles it into the component's initialize, which runs in
 * the config webview, so it sticks to browser APIs.
 */

/** The panels that read the heart rate sensor, by label like module-groups.ts. */
export const HEART_PANELS = [
  'Heart Rate',
  'HR Graph',
  'BPM Today',
  'HRV',
  'HRV Trend',
  'Heart',
  'Night HRV',
  'HRV History',
  'Still vs Walking',
  'HRV Today',
  'HRV Tuning',
];

/** What Clay puts on the page about the watch it was opened from. */
interface PageWindow {
  clayMeta?: { activeWatchInfo?: { platform?: string } | null };
}

/**
 * The platform of the watch the page was opened from.
 *
 * @return The platform, such as emery, or empty when the phone did not say.
 */
export function watchPlatform(): string {
  const meta = (window as PageWindow).clayMeta;

  return (meta && meta.activeWatchInfo && meta.activeWatchInfo.platform) || '';
}

/**
 * Takes out the panels a watch has no sensor for, along with their rows under another panel's colours.
 *
 * An unknown watch keeps everything, so a wearer's heart rate panels never go missing on a guess.
 *
 * @param panels The panels, as the page lists them.
 * @param platform The watch's platform, or empty when it is not known.
 * @return The panels to offer. The list itself is left as it was.
 */
export function panelsFor<Panel extends { label: string; themeRows?: Array<{ thumb?: string }> }>(panels: Panel[], platform: string): Panel[] {
  if (platform !== 'gabbro') {
    return panels;
  }

  return panels
    .filter(function (panel) {
      return HEART_PANELS.indexOf(panel.label) < 0;
    })
    .map(function (panel) {
      if (!panel.themeRows) {
        return panel;
      }

      return Object.assign({}, panel, {
        themeRows: panel.themeRows.filter(function (row) {
          return HEART_PANELS.indexOf(row.thumb || '') < 0;
        }),
      });
    });
}
