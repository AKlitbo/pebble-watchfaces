/** Sketchbook Horizon's settings page on the phone, which the framework builds into the face's phone code. */

import { startOnPhone } from '../../paf/plugins/settings/app/host/on-phone';
import { startHorizon } from './app.start.tsx';

startOnPhone(startHorizon);
