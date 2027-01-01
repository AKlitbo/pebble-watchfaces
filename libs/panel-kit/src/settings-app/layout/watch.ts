/**
 * The panels a watch can't show. The Pebble Round 2 has no heart rate sensor, so its palette and its
 * Custom Colours leave the heart rate and HRV panels out. The Stacked Clock is only drawn for a round
 * watch, so the Pebble Time 2 leaves that one out.
 *
 * panel_kit_module_defs in each face's catalog.c leaves out the same panels, so one saved from the other watch is
 * left off rather than drawn with nothing in it.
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

/** The panels only drawn for a round watch. */
export const ROUND_PANELS = ['Stacked Clock'];

/**
 * Takes out the panels a watch can't show, along with their rows under another panel's colours, and gives a
 * panel that only has a header on a round watch its header switch there.
 *
 * An unknown watch keeps everything, so a wearer's panels never go missing on a guess.
 *
 * @param panels The panels, as the page lists them.
 * @param platform The watch's platform, or empty when it is not known.
 * @return The panels to offer. The list itself is left as it was.
 */
export function panelsFor<Panel extends { label: string; themeRows?: Array<{ thumb?: string; alwaysHeaderless?: boolean; roundHeader?: boolean }> }>(panels: Panel[], platform: string): Panel[] {
  if (!platform) {
    return panels;
  }

  const missing = platform === 'gabbro' ? HEART_PANELS : ROUND_PANELS;

  return panels
    .filter(function (panel) {
      return missing.indexOf(panel.label) < 0;
    })
    .map(function (panel) {
      if (!panel.themeRows) {
        return panel;
      }

      return Object.assign({}, panel, {
        themeRows: panel.themeRows
          .filter(function (row) {
            return missing.indexOf(row.thumb || '') < 0;
          })
          .map(function (row) {
            // a panel with no header on a square watch can have one on a round one, and then its switch shows
            return platform === 'gabbro' && row.roundHeader ? Object.assign({}, row, { alwaysHeaderless: false }) : row;
          }),
      });
    });
}
