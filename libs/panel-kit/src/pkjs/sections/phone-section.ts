/**
 * The Phone section of the settings page, a card that only shows when the phone panels have a note.
 *
 * The phone battery and the track come from plugins built into the Pebble app, so with those on there
 * is nothing to say. Each row here is an empty mark for its plugin kind. The notes the phone adds when
 * that plugin is missing or off land under it, and the providers' last pass takes the empty marks off.
 * A card left with only its heading goes with them.
 */

import type { ClayConfigItem } from '../../../paf/ts/clay/types';
import { heading } from '../../../paf/ts/pkjs/config-rows';

/** What the section takes notes for besides the phone battery. */
export interface PhoneSectionOptions {
  /** Whether the face has the Now Playing panel, which reads the music plugin. */
  music?: boolean;
}

/**
 * The whole section, ready to drop into the page.
 *
 * @param options Whether the face has Now Playing.
 * @return The Phone section.
 */
export function phoneSection(options: PhoneSectionOptions = {}): ClayConfigItem {
  const music: ClayConfigItem[] = options.music ? [{ type: 'text', pluginSourceRows: 'music' }] : [];

  return {
    type: 'section',
    items: [heading('Phone'), { type: 'text', pluginSourceRows: 'phone' }, ...music],
  };
}
