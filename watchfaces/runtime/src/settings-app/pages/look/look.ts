/**
 * The Look page's logic: the open setup's badge, the Desktop cards, the cards for the open desktop's looks,
 * and the Style rows the watch keeps once for every setup. The view in look.page.tsx draws them.
 *
 * Every pick lands in the open setup, which need not be the Day setup the watch wears now.
 */

import { setupName } from '../../../../paf/plugins/settings/app/library/setups';
import type { Page, Row, Section } from '../../../../paf/plugins/settings/app/rows/page';
import type { RuntimeChange, RuntimeFace } from '../../models/doc.models';
import { DESKTOP_BATTERY } from '../../data/desktop-colours.g';
import { DESKTOP_NAMES, DESKTOP_THEME_NAMES, DESKTOP_THEME_ORDER, THEME_NAMES } from '../../../pkjs/look-names';
import { DESKTOP_VSCODE } from '../../models/runtime-look';
import type { RuntimeLook } from '../../models/runtime-look';
import { SETUP_RULES } from '../../services/setups';
import type { LookPictures } from './look-pictures';

/** One card on the Look page. */
export interface LookCard {
  /** The number the watch keeps for the pick. */
  value: number;
  name: string;
  /** The picture's name, or null for none. */
  picture: string | null;
  /** Whether the open setup holds this pick now. */
  picked: boolean;
}

/** The look cards for the open desktop, under the heading of the setting they pick. */
export interface ThemeCards {
  /** Which of the setup's two themes the cards pick. */
  kind: 'theme' | 'desktopTheme';
  title: string;
  help: string;
  cards: LookCard[];
}

/** The Style rows the page draws from the folded page, in the order they show: Battery, then Show Connection Icon. */
export const STYLE_KEYS = ['BATTERY_DISPLAY', 'CONNECTION_BLUETOOTH_ICON'];

/** The Battery row's key. */
const BATTERY_KEY = 'BATTERY_DISPLAY';

/**
 * The badge on the Desktop and theme sections, which says which setup the page is editing by the name the Setups pill
 * shows for it.
 *
 * @param face Runtime's part.
 * @param open The open setup, 0 to 4.
 * @return The badge, such as On Bedside, or On Setup 3 for an empty one.
 */
export function badgeOf(face: RuntimeFace, open: number): string {
  return 'On ' + setupName(SETUP_RULES, face, open);
}

/**
 * The Desktop cards, each desktop in the look it would wear if picked: VS Code in the setup's VS Code theme
 * and every other desktop in its Desktop Theme.
 *
 * @param look The open setup's look.
 * @param pictures Where the pictures come from.
 * @return The six cards, with the setup's own desktop picked.
 */
export function desktopCards(look: RuntimeLook, pictures: LookPictures): LookCard[] {
  return DESKTOP_NAMES.map((name, desktop) => ({
    value: desktop,
    name,
    picture: pictures.look(desktop, desktop === DESKTOP_VSCODE ? look.theme : look.desktopTheme),
    picked: desktop === look.desktop,
  }));
}

/**
 * The cards for the open desktop's looks: the seven VS Code themes on VS Code, and the four Environment Themes on
 * every other desktop, which share them.
 *
 * @param look The open setup's look.
 * @param pictures Where the pictures come from.
 * @return The heading, its help line, and the cards, with the setup's own pick lit.
 */
export function themeCards(look: RuntimeLook, pictures: LookPictures): ThemeCards {
  if (look.desktop === DESKTOP_VSCODE) {
    return {
      kind: 'theme',
      title: 'Editor Theme',
      help: 'The colours of VSCode IDE.',
      cards: THEME_NAMES.map((name, theme) => ({ value: theme, name, picture: pictures.look(look.desktop, theme), picked: theme === look.theme })),
    };
  }

  return {
    kind: 'desktopTheme',
    title: 'Environment Theme',
    help: 'Every environment but VSCode IDE wears this theme. Classic keeps the environment’s own colours, Dark darkens its chrome, Terminal draws it in green on black, and Amber in orange on black.',
    cards: DESKTOP_THEME_ORDER.map((theme) => ({ value: theme, name: DESKTOP_THEME_NAMES[theme], picture: pictures.look(look.desktop, theme), picked: theme === look.desktopTheme })),
  };
}

/**
 * The change a Desktop card makes, landing in the open setup.
 *
 * @param open The open setup.
 * @param desktop The desktop picked.
 * @return The change.
 */
export function desktopChange(open: number, desktop: number): RuntimeChange {
  return { type: 'desktop', setup: open, desktop };
}

/**
 * The change a look card makes, landing in the open setup.
 *
 * @param open The open setup.
 * @param kind Which of the setup's two themes the card picks.
 * @param value The theme picked.
 * @return The change.
 */
export function themeChange(open: number, kind: ThemeCards['kind'], value: number): RuntimeChange {
  return kind === 'theme' ? { type: 'theme', setup: open, theme: value } : { type: 'desktopTheme', setup: open, desktopTheme: value };
}

/**
 * What the Battery row says on a desktop, read from the watch's own battery fields, or null where all three
 * choices draw the same. The line opens on every setup, since one setting covers them all, and then says what
 * it changes on the open desktop. A desktop whose percentage always shows only has its icon to show or hide,
 * and one with no icon as well has nothing the setting changes.
 *
 * @param desktop The open setup's desktop, or null for an empty setup.
 * @return The row's help line, or null to leave the row out.
 */
export function batteryHelp(desktop: number | null): string | null {
  if (desktop === null) {
    return 'How the battery shows on every setup: its icon, its percentage, or both.';
  }

  const battery = DESKTOP_BATTERY[desktop] || DESKTOP_BATTERY[DESKTOP_VSCODE];
  const name = DESKTOP_NAMES[desktop] || DESKTOP_NAMES[DESKTOP_VSCODE];
  const icon = battery.gauge ? 'gauge' : 'icon';
  const opener = 'How the battery shows on every setup. On ' + name;

  if (battery.textAlways) {
    return battery.icon ? opener + ' it shows or hides the ' + icon + ', since the percentage has a line of its own and always shows.' : null;
  }

  return battery.icon ? opener + ' that is its ' + icon + ', its percentage, or both.' : opener + ' it shows or hides the percentage.';
}

/**
 * The Style rows out of the folded page, whichever section they sit in, as they read on the open desktop. The
 * watch keeps each once for every setup, so they stay the page's own rows, drawn by the settings plugin. A row
 * left out on one desktop keeps its saved value and comes back on any other.
 *
 * @param page The page as the phone folded it.
 * @param desktop The open setup's desktop, or null for an empty setup.
 * @return The rows in STYLE_KEYS order, leaving out any the page does not have or the desktop does not use.
 */
export function styleRows(page: Page, desktop: number | null): Row[] {
  const rows = page.sections.flatMap((section) => section.rows);

  return STYLE_KEYS.flatMap((key) => rows.filter((row) => row.key === key)).flatMap((row) => {
    if (row.key !== BATTERY_KEY) {
      return [row];
    }

    const help = batteryHelp(desktop);

    return help === null ? [] : [{ ...row, help }];
  });
}

/**
 * The page's sections without the Style rows, for the Settings page, so none is drawn on both pages.
 *
 * @param sections The folded page's sections.
 * @return The sections with the Style rows taken out, and any section left with no rows dropped.
 */
export function withoutStyleRows(sections: Section[]): Section[] {
  return sections
    .map((section) => ({ ...section, rows: section.rows.filter((row) => !(row.key && STYLE_KEYS.includes(row.key))) }))
    .filter((section) => section.rows.length > 0);
}
