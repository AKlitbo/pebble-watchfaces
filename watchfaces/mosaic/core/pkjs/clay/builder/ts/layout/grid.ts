/**
 * The grid every mosaic face's layout builder draws, four columns by five rows. Each face keeps its own rules
 * for which cells a panel may sit on.
 *
 * This is a Clay builder piece. esbuild bundles it into the component's initialize, which runs in the config
 * webview, so it sticks to browser APIs.
 */

export const GRID_ROWS = 5;
export const GRID_COLS = 4;
