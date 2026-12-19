/**
 * The Bluetooth section of the settings page, whose two buzzes every face in the family has.
 */

import type { ClayConfigItem } from '../../paf/ts/clay/types';
import { heading, select, VIBE_OPTIONS } from '../../paf/ts/pkjs/config-rows';

/**
 * The whole section, ready to drop into the page.
 *
 * @param rows Rows of the face's own, shown over the buzzes.
 * @return The Bluetooth section.
 */
export function bluetoothSection(...rows: ClayConfigItem[]): ClayConfigItem {
  return {
    type: 'section',
    items: [
      heading('Bluetooth'),
      ...rows,
      select('CONNECTION_VIBE_CONNECT', 'Vibrate on Connect', VIBE_OPTIONS, 0),
      select('CONNECTION_VIBE_DISCONNECT', 'Vibrate on Disconnect', VIBE_OPTIONS, 0),
    ],
  };
}
