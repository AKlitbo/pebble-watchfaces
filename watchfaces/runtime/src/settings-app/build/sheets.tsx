/** The sheets the Build page opens by name, for the app's sheet list. */

import { SetupShare } from './setup-share.tsx';
import { SetupsSheet } from './setups-sheet.tsx';
import { SETUPS_SHEET, SETUP_EXPORT_SHEET, SETUP_IMPORT_SHEET } from './setups';

/** The Setups sheet, and the setup's import and export that open in its place. */
export const SETUP_SHEETS = {
  [SETUPS_SHEET]: SetupsSheet,
  [SETUP_IMPORT_SHEET]: SetupShare,
  [SETUP_EXPORT_SHEET]: SetupShare,
};
