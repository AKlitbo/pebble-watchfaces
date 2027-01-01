/**
 * Writes the data the settings app draws its watch, its slots, and its cards from.
 *
 *   src/settings-app/data/desktop-colours.g.ts  every look's value and label colours and each desktop's battery, built
 *                                           from the C as desktops.ts
 *                                           explains, with the desktops' and looks' names
 *   src/settings-app/data/slots.g.ts            each desktop's four slots: the value's font tiers, the label's box,
 *                                           font, and colour, the form, and the defaults, with every readout's
 *                                           kind, names, and glyph
 *   src/settings-app/data/settings-data.g.ts    each look's picture name and the folders the phone serves them from
 *   resources/settings/cards/               a card for each look, cut at full size from its preview in
 *                                           .github/images/runtime/
 *   resources/settings/watch/               the Build watch for each look, a shot with every slot empty
 *
 * The Build watch shots come from a dev walk, since only the watch draws its clock, date, and status. Copy
 * empty-slots.dev.json beside this file over the unit's paf.dev.config.json, build with paf build runtime
 * --dev, run paf tool runtime tap-walk --install, put the config back, and pass the shot folder with
 * --shots=<folder>. Each shot is matched to its look by its frame, so a walk that skips or repeats a step
 * still lands every shot in its place, and more than one folder can be passed, split by commas. A look
 * none of them shows stops the run. Without --shots the watch pictures on disk are kept as they are.
 *
 * Desktop 2000 draws its slots in the firmware's Gothic, which the face's build does not hold, so npm run
 * gen:glyphs cannot cut it. --firmware-fonts=<PebbleOS checkout> cuts each firmware font the slots use from the
 * checkout's resources into src/settings-app/data/system-glyphs.g.ts, through the glyph cut's own reader and
 * writer. The SDK's emulator carries these same fonts byte for byte. Without it that file is kept as it is.
 *
 * Run it through npm run gen:settings-data after changing the desktop C, the previews, or the shots. A spec
 * makes everything again and checks the committed files match.
 */
import fs from 'node:fs';
import path from 'node:path';
import * as prettier from 'prettier';
import sharp from 'sharp';
import { CHARACTERS, sheetsText } from '../glyphs/cut-glyphs.ts';
import { readPebbleFont } from '../glyphs/pebble-font.ts';
import type { PebbleFont } from '../glyphs/pebble-font.ts';
import { SHOT_COLOURS } from '../../paf/plugins/thumbnails/masks/shot-colours.ts';
import { packPng, rgbaOf } from '../../paf/plugins/thumbnails/pack-thumbnails.ts';
import { buildDesktopTable, enumKeys } from './desktops.ts';
import type { DesktopTable, PrintedBattery, PrintedColours, PrintedLook, PrintedPixel, PrintedRect } from './desktops.ts';

/** The face's root, two folders up from this file. */
const ROOT = path.resolve(import.meta.dirname, '../..');

/** The generated files. */
export const COLOURS_FILE = path.join(ROOT, 'src/settings-app/data/desktop-colours.g.ts');
export const SLOTS_FILE = path.join(ROOT, 'src/settings-app/data/slots.g.ts');
export const DATA_FILE = path.join(ROOT, 'src/settings-app/data/settings-data.g.ts');
export const SYSTEM_GLYPHS_FILE = path.join(ROOT, 'src/settings-app/data/system-glyphs.g.ts');

/** The card pictures and the Build watch pictures, from the face's root. */
export const CARDS_DIR = 'resources/settings/cards';
export const WATCH_DIR = 'resources/settings/watch';

/** The previews the cards are cut from, beside the ones the README shows. */
const PREVIEWS_DIR = '../../.github/images/runtime';

/** The walk the Build watch shots come from. */
export const WALK_FILE = 'tools/settings-data/empty-slots.dev.json';

/**
 * The VS Code themes' names, as the previews are filed. The C has no names for them, only the count
 * settings_schema.c gives, and the run stops when the two disagree.
 */
export const VSCODE_THEME_KEYS = ['dark', 'light', 'terminal', 'cyberpunk', 'synthwave', 'mono', 'amber'];

/** A desktop's looks in order: the VS Code themes for VS Code, the Desktop Themes for the rest. */
export interface LookRef {
  desktop: number;
  theme: number;
  desktopTheme: number;
  /** The look's name, such as `win95-dark`, its pictures' file name. */
  stem: string;
}

/** One picture to write. */
export interface Picture {
  /** Where it goes, from the face's root. */
  file: string;
  png: Buffer;
}

/** Everything one run makes. */
export interface Generated {
  colours: string;
  slots: string;
  data: string;
  cards: Picture[];
  /** The Build watch pictures, only when shots were passed. */
  watch: Picture[] | null;
  /** The firmware fonts' sheets, only when a PebbleOS checkout was passed. */
  systemGlyphs: string | null;
  /** The looks in order, which the walk and the pictures follow. */
  looks: LookRef[][];
  /** Every font a slot's value or label is set in, the face's own and the firmware's apart. */
  fonts: { face: string[]; firmware: string[] };
}

/** The banner at the head of each generated file. */
const BANNER = [
  '// generated by tools/settings-data/generate-settings-data.ts',
  '// do not edit by hand: run `npm run gen:settings-data` after changing the desktop C, the previews, or the shots',
];

/** A GColor8 byte as 0xRRGGBB, or null for a see-through one. Each two bit channel stands for 0x00, 0x55, 0xAA, or 0xFF. */
export function rgbOf(argb: number): number | null {
  if (argb >> 6 === 0) {
    return null;
  }

  const level = (shift: number) => ((argb >> shift) & 3) * 0x55;

  return (level(4) << 16) | (level(2) << 8) | level(0);
}

/** A rect as the page takes it. */
function rectOf([x, y, w, h]: PrintedRect): { x: number; y: number; w: number; h: number } {
  return { x, y, w, h };
}

/** A value as TypeScript, with every number written as a 0xRRGGBB colour. */
function colourLiteral(value: unknown): string {
  if (value === null || typeof value === 'boolean') {
    return String(value);
  }

  if (typeof value === 'number') {
    return '0x' + value.toString(16).padStart(6, '0');
  }

  if (Array.isArray(value)) {
    return `[${value.map(colourLiteral).join(', ')}]`;
  }

  return `{ ${Object.entries(value as Record<string, unknown>)
    .map(([key, inner]) => `${key}: ${colourLiteral(inner)}`)
    .join(', ')} }`;
}

/** A list as a const TypeScript array. */
function constList(values: (string | number)[]): string {
  return `[${values.map((value) => JSON.stringify(value)).join(', ')}] as const`;
}

/** Formats generated TypeScript in the house style, so the lint passes it as it does code written by hand. */
async function format(text: string): Promise<string> {
  const options = JSON.parse(fs.readFileSync(path.join(ROOT, 'paf/plugins/code-style/prettier.config.json'), 'utf8'));

  return prettier.format(text, { ...options, parser: 'typescript' });
}

/** Whether two printed values hold the same thing. */
function same(one: unknown, other: unknown): boolean {
  return JSON.stringify(one) === JSON.stringify(other);
}

/**
 * Each desktop's looks, checking that the watch picks a VS Code look by its theme alone and every other
 * desktop's by its Desktop Theme alone, since the page and a setup code name a look that way.
 *
 * @param table What the printer read back.
 * @return Each look, by desktop then look.
 */
export function looksOf(table: DesktopTable): LookRef[][] {
  if (table.counts.themes !== VSCODE_THEME_KEYS.length) {
    throw new Error(`settings_schema.c gives ${table.counts.themes} VS Code themes and the settings data names ${VSCODE_THEME_KEYS.length}. Name the new one in VSCODE_THEME_KEYS`);
  }

  return table.looks.map((byTheme, desktop) => {
    const byVscodeTheme = desktop === 0;
    const count = byVscodeTheme ? table.counts.themes : table.counts.desktopThemes;

    for (let theme = 0; theme < table.counts.themes; theme++) {
      for (let desktopTheme = 0; desktopTheme < table.counts.desktopThemes; desktopTheme++) {
        const look = byTheme[theme][desktopTheme];
        const picked = byVscodeTheme ? byTheme[theme][0] : byTheme[0][desktopTheme];

        if (!same(look, picked)) {
          throw new Error(`layout.c draws desktop ${table.desktopKeys[desktop]} differently at theme ${theme} and Desktop Theme ${desktopTheme} than the page expects, which picks its look by ${byVscodeTheme ? 'the theme' : 'the Desktop Theme'} alone`);
        }
      }
    }

    return Array.from({ length: count }, (_, index) => ({
      desktop,
      theme: byVscodeTheme ? index : 0,
      desktopTheme: byVscodeTheme ? 0 : index,
      stem: `${table.desktopKeys[desktop]}-${byVscodeTheme ? VSCODE_THEME_KEYS[index] : table.desktopThemeKeys[index]}`,
    }));
  });
}

/** A look as the printer left it. */
function printed(table: DesktopTable, ref: LookRef): PrintedLook {
  return table.looks[ref.desktop][ref.theme][ref.desktopTheme];
}

/** One look's colours with each byte as 0xRRGGBB, or null for see-through. */
function coloursOf(colours: PrintedColours): Record<string, unknown> {
  return { values: colours.values.map(rgbOf), label: rgbOf(colours.label), statusOff: rgbOf(colours.statusOff), quiet: rgbOf(colours.quiet) };
}

/**
 * Each desktop's battery fields, which every look of the desktop has to share, since the Look page decides
 * what the Battery setting does by the desktop alone. A desktop whose looks disagree stops the run.
 */
function batteriesOf(table: DesktopTable, looks: LookRef[][]): PrintedBattery[] {
  return looks.map((refs, desktop) => {
    const [first, ...rest] = refs.map((ref) => printed(table, ref).battery);

    if (rest.some((battery) => JSON.stringify(battery) !== JSON.stringify(first))) {
      throw new Error(`desktop.c gives desktop ${table.desktopKeys[desktop]} a different battery in some looks, and the Look page reads it by the desktop alone`);
    }

    return first;
  });
}

/** What Quiet Time changes in a look's status bar pictures, as the page paints it. */
interface QuietMarkText {
  x: number;
  y: number;
  palette: (number | null)[];
  off: string[];
  on: string[];
}

/**
 * A look's Quiet Time mark as two grids over the box the change takes, one row a string: the pictures outside Quiet
 * Time and in it, each pixel a letter for its colour in the palette, or a full stop for one the pictures leave alone.
 */
function quietMarkOf(mark: PrintedLook['quietMark']): QuietMarkText | null {
  if (!mark) {
    return null;
  }

  const changed = [...mark.set, ...mark.clear];
  const x = Math.min(...changed.map((pixel) => pixel[0]));
  const y = Math.min(...changed.map((pixel) => pixel[1]));
  const w = Math.max(...changed.map((pixel) => pixel[0])) - x + 1;
  const h = Math.max(...changed.map((pixel) => pixel[1])) - y + 1;
  const palette: number[] = [];
  const letter = (argb: number) => {
    if (!palette.includes(argb)) {
      palette.push(argb);
    }

    return String.fromCharCode(97 + palette.indexOf(argb));
  };
  const grid = (pixels: PrintedPixel[]) => {
    const rows = Array.from({ length: h }, () => Array.from({ length: w }, () => '.'));

    pixels.forEach(([px, py, argb]) => {
      rows[py - y][px - x] = letter(argb);
    });

    return rows;
  };
  const off = grid(mark.off);
  const on = off.map((row) => [...row]);

  mark.clear.forEach(([px, py]) => {
    on[py - y][px - x] = '.';
  });
  mark.set.forEach(([px, py, argb]) => {
    on[py - y][px - x] = letter(argb);
  });

  return { x, y, palette: palette.map(rgbOf), off: off.map((row) => row.join('')), on: on.map((row) => row.join('')) };
}

/** A Quiet Time mark as TypeScript, its palette written as 0xRRGGBB colours. */
function markLiteral(mark: QuietMarkText | null): string {
  return mark ? `{ x: ${mark.x}, y: ${mark.y}, palette: ${colourLiteral(mark.palette)}, off: ${JSON.stringify(mark.off)}, on: ${JSON.stringify(mark.on)} }` : 'null';
}

/**
 * The colour table's text.
 *
 * @param table What the printer read back.
 * @param looks Each desktop's looks.
 * @return The TypeScript to write.
 */
export async function coloursText(table: DesktopTable, looks: LookRef[][]): Promise<string> {
  const colours = looks.map((refs) => refs.map((ref) => coloursOf(printed(table, ref).colours)));
  const batteries = batteriesOf(table, looks);
  const marks = looks.map((refs) => refs.map((ref) => quietMarkOf(printed(table, ref).quietMark)));

  return format(
    [
      ...BANNER,
      '',
      '/** The desktops, by DesktopId, which is the APPEARANCE_DESKTOP value. */',
      `export const DESKTOPS = ${constList(table.desktopKeys)};`,
      '',
      "/** VS Code's looks, by its theme, the APPEARANCE_THEME value. */",
      `export const VSCODE_THEMES = ${constList(VSCODE_THEME_KEYS)};`,
      '',
      "/** Every other desktop's looks, by DesktopTheme, the APPEARANCE_DESKTOP_THEME value. */",
      `export const DESKTOP_THEMES = ${constList(table.desktopThemeKeys)};`,
      '',
      '/** A colour as 0xRRGGBB in the watch\'s own 64, or null for GColorClear, a role the look leaves unset. */',
      'export type Colour = number | null;',
      '',
      '/** The colours a look draws its readouts in, from DesktopColors in desktop.h. */',
      'export interface DesktopColours {',
      '  /** A readout\'s value and glyph, by ReadoutKind in readout.h. */',
      '  values: Colour[];',
      '  /** The name beside a readout, on a desktop that writes one. */',
      '  label: Colour;',
      '  /** A status word for something that is off, such as OFF while Quiet Time is not on. */',
      '  statusOff: Colour;',
      '  /** The ON a desktop that names its status in words writes while Quiet Time is on. */',
      '  quiet: Colour;',
      '}',
      '',
      '/**',
      ' * Every look\'s colours, by desktop and then look: the VS Code theme for VS Code, the Desktop Theme for the',
      ' * rest. These are the watch\'s colours. An emulator shot shows each one a little off, as SHOT_COLOURS in the',
      ' * thumbnails plugin gives, so a picture painted over a shot goes through that table.',
      ' */',
      `export const DESKTOP_COLOURS: DesktopColours[][] = ${colourLiteral(colours)};`,
      '',
      '/**',
      ' * Each desktop\'s battery, from DesktopLayout in desktop.h: whether it draws an icon, whether that icon is',
      ' * the gauge, and whether its percentage shows whatever the Battery setting says.',
      ' */',
      `export const DESKTOP_BATTERY: { icon: boolean; gauge: boolean; textAlways: boolean }[] = ${JSON.stringify(batteries)};`,
      '',
      '/**',
      ' * What Quiet Time changes in the status bar pictures each look draws, by desktop and then look, for the page to',
      ' * paint over its empty screens, which are shot outside Quiet Time. `off` and `on` are the pictures outside Quiet',
      ' * Time and in it over a box from x and y, one row a string, each pixel a letter for its colour in the palette or a',
      ' * full stop for one they leave alone. The box sits where the watch puts it on a desktop with fixed pictures. A',
      ' * taskbar tray packs its pictures beside the percentage, so the page finds `off` along its row. Null for a look',
      ' * whose pictures do not change, such as one that names its status in words.',
      ' */',
      'export interface QuietMark {',
      '  x: number;',
      '  y: number;',
      '  palette: Colour[];',
      '  off: string[];',
      '  on: string[];',
      '}',
      '',
      `export const QUIET_MARKS: (QuietMark | null)[][] = [${marks.map((byLook) => '[' + byLook.map(markLiteral).join(', ') + ']').join(', ')}];`,
      '',
    ].join('\n')
  );
}

/**
 * Which colour each desktop draws its labels in, checked over every look: `label` for the look's label
 * colour, `value` for the colour of the readout's kind. A desktop where the two never differ reads as
 * `label`, and one whose labels match neither stops the run.
 */
function inksOf(table: DesktopTable, looks: LookRef[][]): ('label' | 'value')[] {
  const kind = table.readouts[table.counts.labelReadout].kind;

  return looks.map((refs, desktop) => {
    let label = true;
    let value = true;

    for (const ref of refs) {
      const look = printed(table, ref);

      for (const slot of look.slots) {
        label &&= slot.label !== null && slot.label.ink === look.colours.label;
        value &&= slot.label !== null && slot.label.ink === look.colours.values[kind];
      }
    }

    if (!label && !value) {
      throw new Error(`widgets.c draws desktop ${table.desktopKeys[desktop]}'s labels in a colour that is neither the label colour nor the value colour`);
    }

    return label ? 'label' : 'value';
  });
}

/**
 * The slot table's text, and every font it names.
 *
 * @param table What the printer read back.
 * @param looks Each desktop's looks.
 * @param forms The ReadoutForm enum's names.
 * @return The TypeScript to write, and the fonts.
 */
export async function slotsText(table: DesktopTable, looks: LookRef[][], forms: string[]): Promise<{ text: string; fonts: string[] }> {
  const inks = inksOf(table, looks);
  const fonts = new Set<string>();

  const desktops = looks.map((refs, desktop) => {
    const first = printed(table, refs[0]);

    for (const ref of refs) {
      const look = printed(table, ref);

      if (look.form !== first.form || !same(look.defaults, first.defaults) || !same(look.slots.map((slot) => ({ ...slot, label: { ...slot.label, ink: 0 } })), first.slots.map((slot) => ({ ...slot, label: { ...slot.label, ink: 0 } })))) {
        throw new Error(`desktop ${table.desktopKeys[desktop]} lays its slots out differently in look ${ref.stem}, and the page has one layout for each desktop`);
      }
    }

    if (refs.some((ref) => JSON.stringify(printed(table, ref).quietWord) !== JSON.stringify(first.quietWord))) {
      throw new Error(`desktop ${table.desktopKeys[desktop]} writes its Quiet Time word somewhere else in some looks, and the page has one layout for each desktop`);
    }

    const word = first.quietWord;

    if (word && word.font === null) {
      throw new Error(`desktop ${table.desktopKeys[desktop]} writes its Quiet Time word in a font slot the desktop leaves empty`);
    }

    if (word && word.font) {
      fonts.add(word.font);
    }

    return {
      form: forms[first.form],
      defaults: first.defaults,
      quiet: word && word.font ? { rect: rectOf(word.rect), font: word.font } : null,
      slots: first.slots.map((slot, index) => {
        if (!slot.label) {
          throw new Error(`widgets.c drew no label for desktop ${table.desktopKeys[desktop]}'s slot ${index + 1}`);
        }

        // zone.c steps through the tiers in order and stops at the first with no size, so a tier after it never shows
        const end = slot.tiers.findIndex((tier, tierIndex) => tierIndex > 0 && (tier.rect[2] === 0 || tier.rect[3] === 0));
        const tiers = slot.tiers.slice(0, end < 0 ? slot.tiers.length : end).map((tier) => {
          if (tier.font === null) {
            throw new Error(`desktop ${table.desktopKeys[desktop]}'s slot ${index + 1} has a tier in a font slot the desktop leaves empty`);
          }

          fonts.add(tier.font);

          return { rect: rectOf(tier.rect), font: tier.font };
        });

        if (slot.label.font) {
          fonts.add(slot.label.font);
        }

        // the page sets one left aligned line cut with the trailing ellipsis. a value always is, since zone.c
        // never sets its TextLayer's overflow and PebbleOS starts every one on the ellipsis. fill only differs
        // from it at a newline, which no name holds
        if (slot.align !== 'left' || slot.label.align !== 'left' || slot.label.overflow === 'wrap') {
          throw new Error(`desktop ${table.desktopKeys[desktop]}'s slot ${index + 1} is not one left aligned line, which is all the page's text layout sets`);
        }

        return { tiers, label: { rect: rectOf(slot.label.rect), font: slot.label.font, ink: inks[desktop] } };
      }),
    };
  });

  const text = await format(
    [
      ...BANNER,
      '',
      '/** How a desktop names its readouts, ReadoutForm in readout.h. */',
      `export const FORMS = ${constList(forms)};`,
      '',
      'export type Form = (typeof FORMS)[number];',
      '',
      '/** A box in watch pixels. */',
      'export interface Rect {',
      '  x: number;',
      '  y: number;',
      '  w: number;',
      '  h: number;',
      '}',
      '',
      '/** One size a value can be set in: its box and font. A font is a glyph sheet\'s name, which sheetFor takes. */',
      'export interface Tier {',
      '  rect: Rect;',
      '  font: string;',
      '}',
      '',
      '/** The name or icon beside a slot\'s value, as widgets_draw_labels draws it. */',
      'export interface SlotLabel {',
      '  rect: Rect;',
      '  /** The font a name is set in, or null on a desktop that draws the readout\'s 12 pixel icon in the box. */',
      '  font: string | null;',
      '  /** `label` for the look\'s label colour, `value` for the colour of the readout\'s kind. */',
      "  ink: 'label' | 'value';",
      '}',
      '',
      '/**',
      ' * One readout slot. The value takes the first tier whose text is no wider than the box less 2 pixels, or the',
      ' * last tier when none is, where it is cut with the trailing ellipsis. That is zone_set_text_fit in the',
      ' * framework\'s zone.c. It is drawn in the look\'s value colour for the readout\'s kind, clipped to its tier\'s',
      ' * box, since the watch draws it in a TextLayer of that size. A label is drawn on the whole screen, so it is',
      ' * not clipped.',
      ' */',
      'export interface SlotZone {',
      '  tiers: Tier[];',
      '  label: SlotLabel;',
      '}',
      '',
      '/** One desktop\'s slots. */',
      'export interface DesktopSlots {',
      '  form: Form;',
      '  /** The readout each slot shows while its pick is Default, by ReadoutId. */',
      '  defaults: number[];',
      '  /**',
      '   * Where the desktop writes ON or OFF for Quiet Time, left aligned on one line, or null for a desktop that',
      '   * names its status some other way.',
      '   */',
      '  quiet: Tier | null;',
      '  slots: SlotZone[];',
      '}',
      '',
      '/** Each desktop\'s four slots, by DesktopId, from desktop.c, layout.c, and widgets.c. */',
      `export const SLOT_ZONES: DesktopSlots[] = ${JSON.stringify(desktops)};`,
      '',
      '/** One readout\'s kind, its name in each form that writes one, and its icon. */',
      'export interface ReadoutInfo {',
      '  /** What it reads, by ReadoutKind in readout.h, which picks its value colour. */',
      '  kind: number;',
      '  code: string;',
      '  title: string;',
      '  word: string;',
      '  variable: string;',
      '  /** Its icon\'s resource name, or null for Default, Empty, and the conditions, whose icon follows the weather. */',
      '  glyph: string | null;',
      '}',
      '',
      '/** Every readout a slot can pick, by ReadoutId, from readout.c. */',
      `export const READOUTS: ReadoutInfo[] = ${JSON.stringify(table.readouts)};`,
      '',
    ].join('\n')
  );

  return { text, fonts: [...fonts].sort() };
}

/** A card picture cut from its preview at full size, packed as a palette PNG when that keeps every pixel. */
async function cutCard(file: string): Promise<Buffer> {
  const pixels = await rgbaOf(fs.readFileSync(file));
  const png = await sharp(pixels.data, { raw: { width: pixels.width, height: pixels.height, channels: 4 } }).png({ compressionLevel: 9 }).toBuffer();

  return packPng(png);
}

/** A look's preview, as the README files it: the first look of a desktop bare, the rest by their name. */
export function previewFile(ref: LookRef, desktopKey: string): string {
  const index = ref.desktop === 0 ? ref.theme : ref.desktopTheme;
  const look = ref.stem.slice(desktopKey.length + 1);

  return path.join(ROOT, PREVIEWS_DIR, index === 0 ? `desktop_${desktopKey}.png` : `desktop_${desktopKey}_${look}.png`);
}

/** A frame bitmap's pixels as an emulator shot shows them, from its PNG in the face's resources. */
async function frameAsShot(resource: string, media: { name: string; file: string }[]): Promise<Buffer> {
  const entry = media.find((item) => item.name === resource);

  if (!entry) {
    throw new Error(`the appinfo has no ${resource}`);
  }

  const parsed = path.parse(entry.file);
  const emery = path.join(ROOT, 'resources', parsed.dir, `${parsed.name}~emery${parsed.ext}`);
  const file = fs.existsSync(emery) ? emery : path.join(ROOT, 'resources', entry.file);
  const pixels = await rgbaOf(fs.readFileSync(file));
  const out = Buffer.alloc((pixels.data.length / 4) * 3);

  for (let pixel = 0; pixel < out.length / 3; pixel++) {
    const [red, green, blue] = [0, 1, 2].map((channel) => Math.round(pixels.data[pixel * 4 + channel] / 0x55));
    const shot = SHOT_COLOURS[(red << 4) | (green << 2) | blue];

    out[pixel * 3] = shot >> 16;
    out[pixel * 3 + 1] = (shot >> 8) & 0xff;
    out[pixel * 3 + 2] = shot & 0xff;
  }

  return out;
}

/**
 * The Build watch pictures, each shot matched to the look whose frame it shows the most of.
 *
 * @param folders The tap walk folders.
 * @param table What the printer read back.
 * @param looks Each desktop's looks.
 * @return A picture for every look.
 */
export async function watchPictures(folders: string[], table: DesktopTable, looks: LookRef[][]): Promise<Picture[]> {
  const media = JSON.parse(fs.readFileSync(path.join(ROOT, 'pebble.appinfo.json'), 'utf8')).resources.media;
  const refs = looks.flat();
  const frames = await Promise.all(refs.map((ref) => frameAsShot(printed(table, ref).frame, media)));
  const found = new Map<string, Buffer>();

  for (const folder of folders) {
    for (const name of fs.readdirSync(folder).filter((file) => file.endsWith('.png')).sort()) {
      const bytes = fs.readFileSync(path.join(folder, name));
      const { data } = await sharp(bytes).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      const scores = frames.map((frame) => {
        let matching = 0;

        for (let pixel = 0; pixel < frame.length; pixel += 3) {
          matching += frame[pixel] === data[pixel] && frame[pixel + 1] === data[pixel + 1] && frame[pixel + 2] === data[pixel + 2] ? 1 : 0;
        }

        return matching;
      });
      const best = scores.indexOf(Math.max(...scores));

      // a shot shows its frame everywhere but the clock, the date, and the status, so less than most of it is no look at all
      if (scores[best] < (frames[best].length / 3) * 0.6) {
        throw new Error(`${path.join(folder, name)} shows no look's frame`);
      }

      const stem = refs[best].stem;
      const earlier = found.get(stem);

      if (earlier && !(await rgbaOf(earlier)).data.equals((await rgbaOf(bytes)).data)) {
        throw new Error(`two shots of ${stem} differ, so one of them caught the watch partway through a redraw`);
      }

      found.set(stem, bytes);
    }
  }

  const missing = refs.filter((ref) => !found.has(ref.stem)).map((ref) => ref.stem);

  if (missing.length > 0) {
    throw new Error(`no shot shows ${missing.join(', ')}. Walk again and pass both folders`);
  }

  return Promise.all(refs.map(async (ref) => ({ file: `${WATCH_DIR}/${ref.stem}.png`, png: await packPng(found.get(ref.stem) as Buffer) })));
}

/**
 * The firmware fonts' sheets, cut from a PebbleOS checkout's resources by the glyph cut's reader and written
 * by its writer, with the characters it keeps.
 *
 * @param checkout The PebbleOS checkout.
 * @param fonts The firmware fonts, such as `GOTHIC_14`.
 * @return The text of system-glyphs.g.ts.
 */
export function systemGlyphsText(checkout: string, fonts: string[]): string {
  const read = new Map<string, PebbleFont>();

  for (const font of fonts) {
    const file = ['common', 'normal'].map((set) => path.join(checkout, 'resources', set, 'base', 'pbf', `${font}.pbf`)).find((candidate) => fs.existsSync(candidate));

    if (!file) {
      throw new Error(`${checkout} holds no ${font}.pbf under resources/common or resources/normal`);
    }

    read.set(font, readPebbleFont(new Uint8Array(fs.readFileSync(file))));
  }

  return sheetsText("// generated by tools/settings-data/generate-settings-data.ts --firmware-fonts from PebbleOS's own fonts, which the emulator carries byte for byte", read, CHARACTERS);
}

/** The value of a --name=value argument, or undefined. */
function argument(args: string[], name: string): string | undefined {
  const found = args.find((arg) => arg.startsWith(`--${name}=`));

  return found === undefined ? undefined : found.slice(name.length + 3);
}

/**
 * Makes every generated file and picture, writing nothing.
 *
 * @param options Shot folders for the Build watch pictures, and a PebbleOS checkout for the firmware fonts.
 * @return What to write.
 */
export async function generate(options: { shots?: string[]; firmwareFonts?: string } = {}): Promise<Generated> {
  const table = buildDesktopTable();
  const looks = looksOf(table);
  const readoutH = fs.readFileSync(path.join(ROOT, 'src/c/readout/readout.h'), 'utf8');
  const forms = enumKeys(readoutH, 'ReadoutForm', 'READOUT_FORM_');
  const slots = await slotsText(table, looks, forms);
  const faceFonts = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'pebble.appinfo.json'), 'utf8')).resources.media.map((entry: { name: string }) => entry.name));
  const fonts = { face: slots.fonts.filter((font) => faceFonts.has(font)), firmware: slots.fonts.filter((font) => !faceFonts.has(font)) };
  const refs = looks.flat();
  const cards = await Promise.all(refs.map(async (ref) => ({ file: `${CARDS_DIR}/${ref.stem}.png`, png: await cutCard(previewFile(ref, table.desktopKeys[ref.desktop])) })));
  const assets = { cards: CARDS_DIR, watch: WATCH_DIR };
  const data = await format(
    [
      ...BANNER,
      "import type { SettingsData } from './types';",
      '',
      `const data: SettingsData = ${JSON.stringify({ looks: looks.map((desktop) => desktop.map((ref) => ref.stem)), assets })};`,
      '',
      'export default data;',
      '',
    ].join('\n')
  );

  return {
    colours: await coloursText(table, looks),
    slots: slots.text,
    data,
    cards,
    watch: options.shots ? await watchPictures(options.shots, table, looks) : null,
    systemGlyphs: options.firmwareFonts ? systemGlyphsText(options.firmwareFonts, fonts.firmware) : null,
    looks,
    fonts,
  };
}

/**
 * Whether a picture on disk already holds the same pixels, so a run on another machine, whose encoder can
 * write the same picture in different bytes, leaves the committed file alone.
 *
 * @param picture The picture.
 * @return Whether its file already shows it.
 */
export async function samePicture(picture: Picture): Promise<boolean> {
  const file = path.join(ROOT, picture.file);

  if (!fs.existsSync(file)) {
    return false;
  }

  const [now, next] = await Promise.all([rgbaOf(fs.readFileSync(file)), rgbaOf(picture.png)]);

  return now.width === next.width && now.height === next.height && now.data.equals(next.data);
}

/** Writes a folder of pictures, dropping any file in it that is not one of them. */
async function writePictures(dir: string, pictures: Picture[]): Promise<void> {
  const kept = new Set(pictures.map((picture) => picture.file));

  fs.mkdirSync(path.join(ROOT, dir), { recursive: true });

  for (const name of fs.readdirSync(path.join(ROOT, dir))) {
    if (!kept.has(`${dir}/${name}`)) {
      fs.rmSync(path.join(ROOT, dir, name));
    }
  }

  for (const picture of pictures) {
    if (!(await samePicture(picture))) {
      fs.writeFileSync(path.join(ROOT, picture.file), picture.png);
    }
  }
}

/** Writes everything a run makes. */
async function write(args: string[]): Promise<void> {
  const shots = argument(args, 'shots');
  const generated = await generate({ shots: shots ? shots.split(',').map((folder) => path.resolve(folder)) : undefined, firmwareFonts: argument(args, 'firmware-fonts') });

  fs.mkdirSync(path.dirname(COLOURS_FILE), { recursive: true });
  fs.writeFileSync(COLOURS_FILE, generated.colours);
  fs.writeFileSync(SLOTS_FILE, generated.slots);
  fs.writeFileSync(DATA_FILE, generated.data);
  await writePictures(CARDS_DIR, generated.cards);

  if (generated.watch) {
    await writePictures(WATCH_DIR, generated.watch);
  }

  if (generated.systemGlyphs) {
    fs.writeFileSync(SYSTEM_GLYPHS_FILE, generated.systemGlyphs);
  }

  console.log(`Wrote the desktop colours, the slots, the settings data, and ${generated.cards.length} cards${generated.watch ? `, ${generated.watch.length} watch pictures` : ''}${generated.systemGlyphs ? ', and the firmware glyphs' : ''}`);
}

// every Node the face's engines allow has import.meta.main
if (import.meta.main) {
  write(process.argv.slice(2)).catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
}
