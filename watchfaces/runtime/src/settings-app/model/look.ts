/**
 * What one Runtime look is: a desktop, the VS Code theme, the Desktop Theme, and a readout pick for each of the
 * four slots. A setup holds one look, and the watch wears the Day setup's look through its ordinary keys.
 *
 * Every number here is the watch's own, so a look reads and writes the values `settings_schema.c` stores. The
 * counts are the first value too big for each, as the watch's setup code reader takes them.
 */

import type { Starter } from '../../../paf/plugins/settings/app/library/types';
import { WIRE_CAPS } from '../../../paf/ts/pkjs/wire';

/** How many desktops the watch draws, so the highest is 5. */
export const DESKTOP_COUNT = 6;

/** How many VS Code themes there are. */
export const THEME_COUNT = 7;

/** How many looks every other desktop has. */
export const DESKTOP_THEME_COUNT = 4;

/** How many of Runtime's own readouts a slot takes, Default included. */
export const READOUT_COUNT = 24;

/**
 * How many picks a slot takes: Runtime's own readouts, then one for each of the framework's watch numbers, which
 * show a plugin readout. readout.h's READOUT_PICKS.
 */
export const PICK_COUNT = READOUT_COUNT + WIRE_CAPS.READINGS_PANELS_MAX;

/** How many slots a look has. */
export const SLOT_COUNT = 4;

/** The VS Code desktop, the only one the VS Code theme draws on. */
export const DESKTOP_VSCODE = 0;

/** The slot pick that shows the desktop's own readout there. */
export const READOUT_DEFAULT = 0;

/** One whole look, the seven numbers a setup code holds. */
export interface RuntimeLook {
  /** 0 to 5, VSCode IDE to NetBeans IDE. */
  desktop: number;
  /** The VS Code theme, 0 to 6. A setup keeps it while another desktop is on. */
  theme: number;
  /** The look of every desktop but VS Code, 0 to 3. A setup keeps it while VS Code is on. */
  desktopTheme: number;
  /** A readout pick for each slot, left to right and then down, where 0 is Default. */
  slots: number[];
}

/** Each desktop's name, by its number. */
export const DESKTOP_NAMES: readonly string[] = [
  'VSCode IDE',
  'Desktop 95',
  'Desktop 2000',
  'DOS Norton Commander',
  'DOS Turbo C++ IDE',
  'NetBeans IDE',
];

/**
 * Each desktop's short name, by its number, which a setup with no name of its own goes by and the starters
 * lead with. The full names stay on the Look page's cards, where there is room for them.
 */
export const DESKTOP_SHORT_NAMES: readonly string[] = ['VSCode', 'Desktop 95', 'Desktop 2000', 'DOS', 'Turbo C++', 'NetBeans'];

/** Each VS Code theme's name, by its number. */
export const THEME_NAMES: readonly string[] = ['Dark', 'Light', 'Terminal', 'Cyberpunk', "Synthwave '84", 'Mono', 'Amber'];

/** Each Desktop Theme's name, by its number. The pickers list Dark before Terminal, but the numbers stay as the watch keeps them. */
export const DESKTOP_THEME_NAMES: readonly string[] = ['Classic', 'Terminal', 'Dark', 'Amber'];

/** The look the watch wears with nothing saved: VS Code in Dark, every other desktop Classic, and every slot on Default. */
export const DEFAULT_LOOK: RuntimeLook = { desktop: 0, theme: 0, desktopTheme: 0, slots: [0, 0, 0, 0] };

/**
 * A fresh copy of a look, so an edit to one setup never reaches another through a shared list.
 *
 * @param look The look.
 * @return The copy.
 */
export function copyLook(look: RuntimeLook): RuntimeLook {
  return { desktop: look.desktop, theme: look.theme, desktopTheme: look.desktopTheme, slots: look.slots.slice() };
}

/**
 * Whether two looks are the same seven numbers.
 *
 * @param one A look.
 * @param other Another.
 * @return True when they match.
 */
export function sameLook(one: RuntimeLook, other: RuntimeLook): boolean {
  return (
    one.desktop === other.desktop &&
    one.theme === other.theme &&
    one.desktopTheme === other.desktopTheme &&
    one.slots.length === other.slots.length &&
    one.slots.every((pick, slot) => pick === other.slots[slot])
  );
}

/**
 * The look a setup wears on its desktop, the VS Code theme on VS Code and the Desktop Theme on the rest, such
 * as Dark or Classic.
 *
 * @param look The look.
 * @return The look's name.
 */
export function themeName(look: RuntimeLook): string {
  return look.desktop === DESKTOP_VSCODE ? THEME_NAMES[look.theme] : DESKTOP_THEME_NAMES[look.desktopTheme];
}

/**
 * The desktop and the look it wears, by the desktop's short name, such as Desktop 95 Classic or VS Code Dark.
 *
 * @param look The look.
 * @return The name.
 */
export function lookName(look: RuntimeLook): string {
  return DESKTOP_SHORT_NAMES[look.desktop] + ' ' + themeName(look);
}

/** Each starter's id, by the desktop it starts on. */
const STARTER_IDS: readonly string[] = ['vscode', 'desktop-95', 'desktop-2000', 'norton', 'turbo', 'netbeans'];

/**
 * The look a starter puts in a setup: its desktop in the Classic look, Dark for VS Code, with every slot on
 * Default. Both themes start on their first, so nothing in a fresh setup is set until the wearer sets it.
 *
 * @param id The starter's id.
 * @return The look, or null for an id that is not a starter.
 */
export function starterLook(id: string): RuntimeLook | null {
  const desktop = STARTER_IDS.indexOf(id);

  return desktop < 0 ? null : { ...copyLook(DEFAULT_LOOK), desktop };
}

/** What Start Fresh offers, one starter for each desktop, named by the look it starts on. */
export const STARTERS: readonly Starter[] = STARTER_IDS.map((id) => ({ id, name: lookName(starterLook(id) as RuntimeLook) }));
