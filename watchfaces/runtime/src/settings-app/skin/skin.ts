/**
 * The fonts Runtime's settings skin loads, for `startSettingsApp`'s `skin`.
 *
 * VT323 sets the window titles and Runtime Mono, a subset of Share Tech Mono, sets everything else, the two
 * faces the desktops draw with. Runtime Gothic, a subset of News Cycle, sets Desktop 2000's slots on the Build
 * watch in place of the firmware's Gothic. All are cut into resources/settings by `npm run gen:settings-fonts`.
 * The face has to serve each file under its own name through `settingsPage.assets`, or the host never hands it
 * over and every title draws in the phone's monospace.
 */

import type { Skin } from '../../../paf/plugins/settings/app/types';

/** The skin's fonts, each loaded from the file of the same name beside the page. */
export const RUNTIME_SKIN: Skin = {
  fonts: [
    { family: 'VT323', asset: 'vt323.woff2', weight: 400 },
    { family: 'Runtime Mono', asset: 'runtime-mono.woff2', weight: 400 },
    { family: 'Runtime Gothic', asset: 'runtime-gothic.woff2', weight: 400 },
    { family: 'Runtime Gothic', asset: 'runtime-gothic-bold.woff2', weight: 700 },
  ],
};
