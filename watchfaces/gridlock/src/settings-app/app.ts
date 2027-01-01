/** Gridlock's settings app as the settings plugin's dev page and site build start it. */

import { face } from './face';
import { settingsEntry } from '../../../../libs/panel-kit/src/settings-app/app.start';

export const app = settingsEntry(face);
