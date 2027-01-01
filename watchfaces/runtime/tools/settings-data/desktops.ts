/**
 * Builds the watch's own desktop code on the computer and reads back what it sets up for every look, so the
 * settings page draws from exactly what the watch draws, with nothing copied out of the C by hand.
 *
 * host/print-desktops.c runs vscode_apply_theme for every desktop, VS Code theme, and Desktop Theme, the call
 * the watch makes on a settings change, then runs widgets_draw_labels over the layout it leaves, and prints
 * what each one was handed. It builds against the real layout.c, desktop.c, theme.c, readout.c, widgets.c,
 * and pixel_art.c, the framework's real headers from paf/, and host/pebble.h in place of the SDK's. Two headers
 * host/pebble.h includes are written here into a folder of their own: the 64 colours from the frame plugin's
 * pebble-colors.css, which follows the SDK's gcolor_definitions.h, and a number for each resource in the
 * appinfo, which the printer hands back so each font and frame is read back by its name.
 *
 * The link leaves every call the printer does not define unresolved, since these paths make only a handful
 * and the rest of the drawing code is never run. A path that grows a call the printer lacks crashes the
 * printer, and the build stops on it rather than printing a guess.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/** The face's root, two folders up from this file. */
const ROOT = path.resolve(import.meta.dirname, '../..');

/** The printer and the SDK stand-in, from the face's root. */
const HOST = 'tools/settings-data/host';

/** The face's C the printer runs, from the face's root. */
const SOURCES = ['src/c/layout.c', 'src/c/desktop/desktop.c', 'src/c/theme/theme.c', 'src/c/readout/readout.c', 'src/c/widgets/widgets.c', 'src/c/widgets/pixel_art.c'];

/** Where the desktops' and looks' names are declared, and where the VS Code theme count is kept. */
const DESKTOP_H = 'src/c/desktop/desktop.h';
const SCHEMA_C = 'src/c/settings_schema.c';
const LOOK_CODE_H = 'src/c/look/look_code.h';

/** The frame plugin's palette, the SDK's 64 colours by their GColor names. */
const PEBBLE_COLOURS = 'paf/plugins/frame/css/pebble-colors.css';

/** A rect as the printer prints it: x, y, w, and h. */
export type PrintedRect = [number, number, number, number];

/** One pixel as the printer prints it: x, y, and its colour as a GColor8 byte. */
export type PrintedPixel = [number, number, number];

/** One look's live colours as GColor8 bytes, two bits each of alpha, red, green, and blue. */
export interface PrintedColours {
  time: number;
  date: number;
  values: number[];
  label: number;
  batt: number;
  battFill: number;
  status: number;
  statusOff: number;
  quiet: number;
  built: number;
  outlineOnly: boolean;
}

/** One readout slot as the layout table and the labels left it. */
export interface PrintedSlot {
  /** The zone's four font and rect tiers, each font by name, or null for a font slot the desktop leaves empty. */
  tiers: { font: string | null; rect: PrintedRect }[];
  align: PrintedAlign;
  /** The label as widgets_draw_labels drew it, or null when it drew nothing there. */
  label: PrintedLabel | null;
}

/** A text alignment as the printer names it. */
export type PrintedAlign = 'left' | 'center' | 'right';

/** One label as widgets_draw_labels drew it. */
export interface PrintedLabel {
  /** The font its name was set in, or null for a desktop that draws an icon there. */
  font: string | null;
  rect: PrintedRect;
  overflow: 'wrap' | 'ellipsis' | 'fill';
  align: PrintedAlign;
  /** The colour it was drawn or tinted in, as a GColor8 byte. */
  ink: number;
}

/** The battery's three fields from DesktopLayout, which decide what the Battery setting changes. */
export interface PrintedBattery {
  icon: boolean;
  gauge: boolean;
  textAlways: boolean;
}

/** One look as vscode_apply_theme left it. */
export interface PrintedLook {
  colours: PrintedColours;
  /** The frame bitmap it loaded, by resource name. */
  frame: string;
  /** The desktop's ReadoutForm. */
  form: number;
  /** Whether it draws a battery icon, whether that icon is the gauge, and whether its percentage always shows. */
  battery: PrintedBattery;
  /** Where a desktop that names its status in words writes ON or OFF for Quiet Time, or null for one that does not. */
  quietWord: { font: string | null; rect: PrintedRect } | null;
  /**
   * What Quiet Time changes in the status bar's pictures, each pixel as x, y, and a GColor8 byte: the pixels it
   * sets, those it clears, and every pixel outside Quiet Time around them. Null for a look whose pictures do not change.
   */
  quietMark: { set: PrintedPixel[]; clear: PrintedPixel[]; off: PrintedPixel[] } | null;
  /** The ReadoutId each slot shows while its pick is Default. */
  defaults: number[];
  slots: PrintedSlot[];
}

/** One readout's kind, names in each form, and glyph by resource name, or null for none of its own. */
export interface PrintedReadout {
  kind: number;
  code: string;
  title: string;
  word: string;
  variable: string;
  glyph: string | null;
}

/** Everything the printer reads back, with the names the C declares. */
export interface DesktopTable {
  /** The enums' counts, and the readout every slot showed while the labels were drawn. */
  counts: { desktops: number; themes: number; desktopThemes: number; readouts: number; slots: number; kinds: number; labelReadout: number };
  /** Every look, by desktop, then VS Code theme, then Desktop Theme. */
  looks: PrintedLook[][][];
  readouts: PrintedReadout[];
  /** Each desktop's name from the DesktopId enum, lower case with dashes, such as `dos-ide`. */
  desktopKeys: string[];
  /** Each look of the DesktopTheme enum, lower case, such as `classic`. */
  desktopThemeKeys: string[];
}

/**
 * The colours header: each GColor name as the byte the SDK keeps it in, read from pebble-colors.css.
 *
 * @param css The palette's text.
 * @return The header's text.
 */
export function coloursHeader(css: string): string {
  const level = (hex: string) => parseInt(hex, 16) / 0x55;
  const lines = ['#pragma once'];

  for (const match of css.matchAll(/--(GColor\w+):\s*#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2});/gi)) {
    const [, name, red, green, blue] = match;
    const argb = 0xc0 | (level(red) << 4) | (level(green) << 2) | level(blue);

    lines.push(`#define ${name} ((GColor8){.argb = 0x${argb.toString(16)}})`);
  }

  if (lines.length !== 65) {
    throw new Error(`${PEBBLE_COLOURS} names ${lines.length - 1} colours, where the watch has 64`);
  }

  lines.push('#define GColorClear ((GColor8){.argb = 0x00})', '');

  return lines.join('\n');
}

/**
 * The resource ids header, numbering the appinfo's media from 1 in the order it lists them.
 *
 * @param media The appinfo's resources.media.
 * @return The header's text.
 */
export function resourcesHeader(media: { name: string }[]): string {
  return ['#pragma once', ...media.map((entry, index) => `#define RESOURCE_ID_${entry.name} ${index + 1}`), ''].join('\n');
}

/**
 * The names an enum in desktop.h gives its values, without the prefix and the count, lower case with dashes.
 *
 * @param text desktop.h's text.
 * @param type The enum's typedef name, such as `DesktopId`.
 * @param prefix What each value starts with, such as `DESKTOP_`.
 * @return The names in order.
 */
export function enumKeys(text: string, type: string, prefix: string): string[] {
  const body = new RegExp(`typedef enum\\s*\\{([^}]*)\\}\\s*${type};`).exec(text);

  if (!body) {
    throw new Error(`${DESKTOP_H} has no ${type} enum for the settings data to read`);
  }

  return [...body[1].matchAll(new RegExp(`^\\s*${prefix}(\\w+)`, 'gm'))]
    .map((match) => match[1])
    .filter((name) => name !== 'COUNT')
    .map((name) => name.toLowerCase().replace(/_/g, '-'));
}

/**
 * How many VS Code themes the watch takes, the count settings_schema.c gives KNOWN_THEME. The count is a number,
 * or the name of a #define in one of the headers, such as the setup code's theme limit.
 *
 * @param text settings_schema.c's text.
 * @param headers The text of each header the count's name can be defined in.
 * @return The count.
 */
export function themeCount(text: string, headers: string[] = []): number {
  const match = /KNOWN_THEME\(.*,\s*(\w+)\)/.exec(text);
  const given = match ? match[1] : '';
  const defined = headers.map((header) => new RegExp(`#define\\s+${given}\\s+(\\d+)`).exec(header)).find((found) => found !== null);
  const count = /^\d+$/.test(given) ? given : defined ? defined[1] : '';

  if (!count) {
    throw new Error(`${SCHEMA_C} has no KNOWN_THEME count for the settings data to read`);
  }

  return Number(count);
}

/** The printer's font name as the settings data names it: a resource by its appinfo name, or a firmware font by its key. */
function fontName(printed: string | null, resources: string[]): string | null {
  if (printed === null) {
    return null;
  }

  if (printed.startsWith('#')) {
    return resources[Number(printed.slice(1)) - 1];
  }

  return printed.replace(/^RESOURCE_ID_/, '');
}

/**
 * Builds the printer with the computer's C compiler and reads back every look.
 *
 * @return What the watch sets up for every look, with each font, frame, and glyph by name.
 */
export function buildDesktopTable(): DesktopTable {
  const read = (file: string) => fs.readFileSync(path.join(ROOT, file), 'utf8');
  const media: { name: string }[] = JSON.parse(read('pebble.appinfo.json')).resources.media;
  const resources = media.map((entry) => entry.name);
  const themes = themeCount(read(SCHEMA_C), [read(LOOK_CODE_H)]);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'runtime-desktops-'));

  try {
    const printer = path.join(dir, 'print-desktops');

    fs.writeFileSync(path.join(dir, 'colours.g.h'), coloursHeader(read(PEBBLE_COLOURS)));
    fs.writeFileSync(path.join(dir, 'resource_ids.g.h'), resourcesHeader(media));

    // the pebble build passes the unused parameters an SDK callback has to take, so this does too
    // the framework's host folder comes after this tool's own, so only its settings_page.h stand-in is taken
    execFileSync(
      'cc',
      [
        '-std=c11', '-Wall', '-Wextra', '-Wno-unused-parameter', '-Werror', '-O1', '-no-pie',
        `-I${dir}`, `-I${HOST}`, '-Isrc/c', '-Ipaf/c/core', '-Ipaf/c/pebble', '-Ipaf/tools/c-spec/host',
        `${HOST}/print-desktops.c`, ...SOURCES,
        '-Wl,--unresolved-symbols=ignore-all', '-o', printer,
      ],
      { cwd: ROOT, stdio: ['ignore', 'inherit', 'inherit'] }
    );

    const printed = JSON.parse(execFileSync(printer, [String(themes)], { encoding: 'utf8', maxBuffer: 1 << 24 }));
    const desktopH = read(DESKTOP_H);

    const looks: PrintedLook[][][] = printed.looks.map((byTheme: unknown[][]) =>
      byTheme.map((byLook) =>
        byLook.map((raw) => {
          const look = raw as Omit<PrintedLook, 'frame'> & { frame: number; slots: PrintedSlot[] };

          return {
            ...look,
            frame: resources[look.frame - 1],
            quietWord: look.quietWord && { ...look.quietWord, font: fontName(look.quietWord.font, resources) },
            slots: look.slots.map((slot) => ({
              ...slot,
              tiers: slot.tiers.map((tier) => ({ ...tier, font: fontName(tier.font, resources) })),
              label: slot.label && { ...slot.label, font: fontName(slot.label.font, resources) },
            })),
          };
        })
      )
    );

    const readouts: PrintedReadout[] = printed.readouts.map((readout: Omit<PrintedReadout, 'glyph'> & { glyph: number }) => ({
      ...readout,
      glyph: readout.glyph ? resources[readout.glyph - 1] : null,
    }));

    return {
      counts: printed.counts,
      looks,
      readouts,
      desktopKeys: enumKeys(desktopH, 'DesktopId', 'DESKTOP_'),
      desktopThemeKeys: enumKeys(desktopH, 'DesktopTheme', 'DESKTOP_THEME_'),
    };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
