/**
 * What a slot holding a plugin readout or a complication shows on the page's watch: the panel's header as its
 * label, and its first reading as its value, set from the glyph sheets the same way Runtime's own readouts are.
 *
 * The page has the phone's last copy of each reading, so a slot shows that, or a dash with no reading yet.
 */

import { panelView } from '../../../paf/plugins/settings/app/plugins/plugin-view';
import type { LibraryPanel, ReadingChars } from '../../../paf/plugins/settings/app/plugins/plugin-view';
import type { PanelCatalogue, PanelDef } from '../../../paf/ts/readings/plugin-panels';
import { PLUGIN_WORDS } from '../build/paint-slots';
import type { SlotShow } from '../build/paint-slots';
import { PANELS } from '../model/plugins';

/**
 * The characters every slot font holds, which the phone fits a plugin readout's words to. The slot fonts are
 * Share Tech Mono, VT323, Cousine, and the firmware's Gothic, and printable ASCII is what all of them draw. The
 * words keep their own case, since each desktop shapes a label its own way and the watch writes a value as it came.
 */
export const RUNTIME_CHARS: ReadingChars = { label: '[ -~]', digitGroup: '', uppercase: false };

/** What a slot shows with no reading. */
export const NO_READING = '--';

/** What the slot reads its plugin readouts from: the library and the phone's last copy of each reading. */
export interface PluginWords {
  library: readonly LibraryPanel[];
  catalogue: PanelCatalogue;
}

/** No library and no readings, for a picture of Runtime's own readouts alone. */
export const NO_PLUGINS: PluginWords = { library: [], catalogue: { plugins: [], copy: {}, complications: [] } };

/**
 * What a slot shows for a panel: the words its label is made from, and its first reading with the unit apart,
 * which the painter fits to the slot.
 *
 * @param panel The panel, saved or the editor's draft.
 * @param pick The slot's pick, which the painter only needs to tell the slot holds a plugin readout.
 * @param catalogue The phone's readings.
 * @return The slot as the painter takes it.
 */
export function panelShow(panel: PanelDef, pick: number, catalogue: PanelCatalogue): SlotShow {
  const view = panelView(panel, catalogue, RUNTIME_CHARS);
  const field = view.fields[0];
  const unit = field && field.unit ? field.unit : '';
  // the view writes the unit after the reading, and the slot decides for itself whether it has room for it
  const value = field ? (unit ? field.value.slice(0, field.value.length - unit.length).trimEnd() : field.value) : NO_READING;

  // the label is the field's own name whatever header the panel saves, then the instance's name before the field
  // has one, as plugin_text_words picks them, and the painter shapes it the desktop's way
  return { readout: pick, text: '', plugin: { label: (field && field.label) || view.named, value, unit } };
}

/**
 * What a slot holding a plugin readout shows: its first field's name and its first reading. A pick whose number no
 * library panel holds shows a dash under the word Plugin, as the watch does with no record for it.
 *
 * @param pick The slot's pick, one of the plugin picks.
 * @param words The library and the phone's readings.
 * @return The slot as the painter takes it.
 */
export function pluginShow(pick: number, words: PluginWords): SlotShow {
  const panel = PANELS.panelOf(words.library, pick);

  return panel ? panelShow(panel, pick, words.catalogue) : { readout: pick, text: '', plugin: { label: PLUGIN_WORDS, value: NO_READING, unit: '' } };
}
