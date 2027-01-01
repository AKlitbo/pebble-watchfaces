/**
 * The font Sketchbook Horizon's settings skin loads, for `startSettingsApp`'s `skin`.
 *
 * Sketchbook Hand is a Latin subset of Patrick Hand, the hand the watch draws its clock with, and it sets every
 * word on the page. `npm run gen:page-font` cuts it into resources/settings. The face has to serve the file under
 * its own name through `settingsPage.assets`, or the host never hands it over and the page draws in the phone's
 * own sans.
 */

import type { Skin } from '../../../paf/plugins/settings/app/app.models';

/** The hand font's family, which the skin's stylesheet asks for first. */
export const HAND_FAMILY = 'Sketchbook Hand';

/** The skin's font, loaded from the file of the same name beside the page. */
export const HORIZON_SKIN: Skin = {
  fonts: [{ family: HAND_FAMILY, asset: 'sketchbook-hand.woff2', weight: 400 }],
};
