/**
 * What a slot holding a plugin readout or a complication shows on the page's watch: the panel's header as its
 * label, and its first reading as its value, set from the glyph sheets the same way Runtime's own readouts are.
 *
 * The page has the phone's last copy of each reading, so a slot shows that, or a dash with no reading yet.
 */

import { panelView } from '../../../paf/plugins/settings/app/plugins/plugin-view';
import type { LibraryPanel, ReadingChars } from '../../../paf/plugins/settings/app/plugins/plugin-view';
import type { PanelCatalogue, PanelDef } from '../../../paf/ts/readings/plugin-panels';
import type { SlotShow } from '../build/paint-slots';
import type { Form } from '../data/slots.g';
import { panelOfPick } from '../model/plugins';

/**
 * The characters every slot font holds, which the phone fits a plugin readout's words to. The slot fonts are
 * Share Tech Mono, VT323, Cousine, and the firmware's Gothic, and printable ASCII is what all of them draw.
 */
export const RUNTIME_CHARS: ReadingChars = { label: '[ -~]', digitGroup: '' };

/** How many letters a tight form's value keeps, as Runtime's own readouts do. */
const TIGHT_LETTERS = 7;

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
 * A plugin readout's value as a desktop writes it. A code, a word, or a variable sits in a tight column, so the
 * spaces come out and it keeps seven letters, as Runtime's own readouts do there.
 *
 * @param value The reading with its unit, as the phone sends it.
 * @param form The desktop's form.
 * @return The value.
 */
export function pluginValue(value: string, form: Form): string {
  const tight = form === 'code' || form === 'word' || form === 'variable';

  return tight ? value.replace(/ /g, '').slice(0, TIGHT_LETTERS) : value;
}

/**
 * What a slot shows for a panel: its header and its first reading.
 *
 * @param panel The panel, saved or the editor's draft.
 * @param pick The slot's pick, which the painter only needs to tell the slot holds a plugin readout.
 * @param form The desktop's form.
 * @param catalogue The phone's readings.
 * @return The slot as the painter takes it.
 */
export function panelShow(panel: PanelDef, pick: number, form: Form, catalogue: PanelCatalogue): SlotShow {
  const view = panelView(panel, catalogue, RUNTIME_CHARS);
  const field = view.fields[0];

  return { readout: pick, text: pluginValue(field ? field.value : NO_READING, form), plugin: { label: view.header } };
}

/**
 * What a slot holding a plugin readout shows: its panel's header and its first reading. A pick whose number no
 * library panel holds shows a dash with no label, as the watch does with no record for it.
 *
 * @param pick The slot's pick, one of the plugin picks.
 * @param form The desktop's form.
 * @param words The library and the phone's readings.
 * @return The slot as the painter takes it.
 */
export function pluginShow(pick: number, form: Form, words: PluginWords): SlotShow {
  const panel = panelOfPick(words.library, pick);

  return panel ? panelShow(panel, pick, form, words.catalogue) : { readout: pick, text: NO_READING, plugin: { label: null } };
}
