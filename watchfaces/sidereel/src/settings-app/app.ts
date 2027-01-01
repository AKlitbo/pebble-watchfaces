/** Sidereel's settings app as the settings plugin's dev page and site build start it. */

import { face } from './main';
import { settingsEntry } from '../../../../libs/panel-kit/src/settings-app/main';

export const app = settingsEntry(face);
