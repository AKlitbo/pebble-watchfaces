/**
 * The reel styles the settings page offers, and the colours each one gives the panels under Signature.
 *
 * The watch keeps its own copy of both. reel_style.h numbers the styles, and chrome.c holds every colour a style
 * has, of which the page only needs the ones its panel pictures are painted in.
 */

import type { FaceStyles } from '../../../../../libs/panel-kit/src/settings-app/models/face.models';
import { REEL_STYLE_KEYS } from '../../pkjs/reel-style-keys';

const list: FaceStyles['list'] = [
  { value: 0, name: 'Film', id: 'film', signature: { background: 'Black', status: 'Cadet Blue', time: 'Celeste', weather: 'Chrome Yellow' } },
  { value: 1, name: 'Tape Measure', id: 'tape-measure', signature: { background: 'Black', status: 'Icterine', time: 'White', weather: 'Rajah' } },
  { value: 2, name: 'Greenbar', id: 'greenbar', signature: { background: 'Black', status: 'Mint Green', time: 'Screamin Green', weather: 'Celeste' } },
  { value: 3, name: 'Metro Line', id: 'metro-line', signature: { background: 'Black', status: 'Picton Blue', time: 'Chrome Yellow', weather: 'Medium Spring Green' } },
  { value: 4, name: 'Radio Tuner', id: 'radio-tuner', signature: { background: 'Black', status: 'Rajah', time: 'Celeste', weather: 'Mint Green' } },
  { value: 5, name: 'Neon Grid', id: 'neon-grid', signature: { background: 'Black', status: 'Cyan', time: 'Shocking Pink', weather: 'Yellow' } },
  { value: 6, name: 'Arcade', id: 'arcade', signature: { background: 'Black', status: 'Screamin Green', time: 'Cyan', weather: 'Yellow' } },
  { value: 7, name: 'Blueprint', id: 'blueprint', signature: { background: 'Oxford Blue', status: 'White', time: 'Celeste', weather: 'Baby Blue Eyes' } },
  { value: 8, name: 'Pop Art', id: 'pop-art', signature: { background: 'White', status: 'Dark Candy Apple Red', time: 'Cobalt Blue', weather: 'Black' } },
  { value: 9, name: 'Sonar', id: 'sonar', signature: { background: 'Black', status: 'Screamin Green', time: 'Kelly Green', weather: 'Mint Green' } },
  { value: 10, name: 'Ticket Roll', id: 'ticket-roll', signature: { background: 'Black', status: 'Melon', time: 'Pastel Yellow', weather: 'Rajah' } },
  { value: 11, name: 'Flight Tape', id: 'flight-tape', signature: { background: 'Black', status: 'Picton Blue', time: 'Yellow', weather: 'Rajah' } },
];

/** Sidereel's styles. */
export const REEL_STYLES: FaceStyles = { title: 'Reel Style', list, keys: REEL_STYLE_KEYS };
