/**
 * The palette's groups and tiles: which panels a size and a group offer, and the picture each one
 * shows, from the face's generated data.
 */

import type { SizeKey } from '../../pkjs/types';
import { ALL_ICON } from './palette-groups';
import type { PaletteGroup } from '../../../paf/plugins/settings/app/components/tile-palette/group-icons';
import type { ModuleData, SettingsData } from './settings-data.models';

/** The group the Plugin panels and complications sit under. */
export const PLUGIN_GROUP = 'Plugins & Complications';

/** The chip and the picker group holding the five complications. */
export const COMPLICATIONS_CHIP = 'Complications';

/** The All chip, which shows every panel at the size. */
export const ALL_GROUP: PaletteGroup = { name: 'All', ...ALL_ICON };

/**
 * The panels a chip offers at a size. All offers every one, and Plugins & Complications none, since its
 * tiles are the complications and the library's panels.
 *
 * @param modules The panels the watch can show.
 * @param size The size tab.
 * @param group The chip's name.
 * @return The panels, in the face's order.
 */
export function modulesFor(modules: ModuleData[], size: SizeKey, group: string): ModuleData[] {
  if (group === PLUGIN_GROUP) {
    return [];
  }

  return modules.filter((module) => (module.sizes || []).includes(size) && (group === ALL_GROUP.name || module.group === group));
}

/**
 * The picture file for a panel at a size, or null for none. A size whose look comes from another panel's
 * shot, as a theme row names it, shows that shot.
 *
 * @param data The face's data.
 * @param module The panel.
 * @param size The size.
 * @param pictures Which pictures to look in, the square watch's thumbnails unless the round strips are asked for.
 * @return The file name.
 */
export function pictureOf(data: SettingsData, module: ModuleData | undefined, size: string, pictures = data.pictures): string | null {
  if (!module) {
    return null;
  }

  const row = (module.themeRows || []).find((each) => each.size === size && each.thumb);
  const own = pictures[module.label];
  const borrowed = row && row.thumb ? pictures[row.thumb] : undefined;

  return (borrowed && borrowed[size]) || (own && own[size]) || null;
}

/**
 * A panel by its id, the number a layout names it by.
 *
 * @param data The face's data.
 * @param value The panel's id.
 * @return The panel, or undefined for an id the face does not have.
 */
export function moduleOf(data: SettingsData, value: number): ModuleData | undefined {
  return data.modules.find((module) => module.value === value);
}

/**
 * The panel whose Look colours a panel wears, its own id unless it borrows another's.
 *
 * @param data The face's data.
 * @param value The panel's id.
 * @return The id its colours are kept under on Look.
 */
export function colourGroupOf(data: SettingsData, value: number): number {
  const module = moduleOf(data, value);

  return module && module.colourOf !== undefined ? module.colourOf : value;
}

/**
 * The parts a panel draws inside it in their own colours, such as Battery Pair's phone battery.
 *
 * @param data The face's data.
 * @param value The panel's id.
 * @return The parts' ids, empty for a panel with none.
 */
export function innerOf(data: SettingsData, value: number): number[] {
  const module = moduleOf(data, value);

  return (module && module.inner) || [];
}
