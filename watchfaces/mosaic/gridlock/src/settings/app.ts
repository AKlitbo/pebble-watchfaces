/** Gridlock's settings app as the settings plugin's dev page and site build start it. */

import { face } from './main';
import { settingsEntry } from '../../../core/settings/main';

export const app = settingsEntry(face);
