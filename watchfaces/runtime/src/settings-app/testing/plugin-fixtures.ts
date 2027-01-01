/**
 * Plugin readouts for the specs: a library panel from a plugin, a phone's readings with two complications picked,
 * and a part with its slots set, so a spec builds the setups a wearer with plugin readouts would have.
 */

import type { LibraryPanel } from '../../../paf/plugins/settings/app/plugins/plugin-view';
import type { PanelCatalogue, PanelDef } from '../../../paf/ts/readings/plugin-panels';
import { THEME_COLOURS } from '../../../paf/ts/readings/plugin-panels';
import type { RuntimeFace } from '../models/doc.models';
import { pickOfNumber } from '../services/plugins';

/** The made up plugin every spec panel reads from. */
export const HOME_UUID = '11111111-2222-3333-4444-555555555555';

/**
 * A library panel reading one field of the made up plugin.
 *
 * @param id Its library id.
 * @param name Its name.
 * @param number The watch number it holds, or undefined for one placed nowhere.
 * @param extra Anything to set over it, such as a header.
 * @return The panel.
 */
export function plugin(id: string, name: string, number?: number, extra: Partial<PanelDef> = {}): LibraryPanel {
  const panel: LibraryPanel = {
    id,
    name,
    size: '1x2',
    style: 'big',
    header: 'name',
    ownText: '',
    colours: { ...THEME_COLOURS },
    border: true,
    from: { plugin: { uuid: HOME_UUID, name: 'Home Hub' }, source: 'home/sensor', instance: { id: 'garage', label: 'Garage Door' }, fields: ['value'] },
    ...extra,
  };

  if (number !== undefined) {
    panel.number = number;
  }

  return panel;
}

/** The phone's plugins and readings: the made up plugin, and complications 1 and 2 picked with a reading each. */
export const CATALOGUE: PanelCatalogue = {
  plugins: [{ uuid: HOME_UUID, name: 'Home Hub', sources: [] }],
  copy: { [HOME_UUID]: { name: 'Home Hub', sources: { 'home/sensor': [{ id: 'garage', name: 'Garage Door', values: { value: 'Open' } }] } } },
  complications: [
    { number: 1, label: 'Weather: Temperature', value: 'Weather: Temperature', pick: { category: 'weather', item: 'now', index: 0, property: 'temperature' }, reading: '21 C', name: 'Home' },
    { number: 2, label: 'Phone: Battery', value: 'Phone: Battery', pick: { category: 'phone', item: 'battery', index: 0, property: 'level' }, reading: '74%', name: 'Pixel' },
    { number: 3, label: '', value: '' },
  ],
};

/**
 * A part with its plugin readout library and one setup's slots set.
 *
 * @param face The part.
 * @param library The library.
 * @param setup The setup whose slots change.
 * @param slots Its four picks.
 * @return The part.
 */
export function withSlots(face: RuntimeFace, library: LibraryPanel[], setup: number, slots: number[]): RuntimeFace {
  const setups = face.setups.map((each, index) => (index === setup && each ? { name: each.name, look: { ...each.look, slots: slots.slice() } } : each));

  return { ...face, setups, library };
}

/** The pick for watch number 1, 2, and 3, the three numbers the specs place. */
export const PICK_1 = pickOfNumber(1);
export const PICK_2 = pickOfNumber(2);
export const PICK_3 = pickOfNumber(3);
