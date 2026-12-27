/**
 * The Look page's logic: the open layout's theme, then one list of the built-in panels, each with its five
 * colours and its header and border at each size, read off the panel as theme/model.ts gives it. A card shows one size
 * at a time under its size tabs, and opens on the size the open layout shows. The open layout's
 * panels come first, in watch order. They show on every layout, in every theme. A plugin or complication panel sets its
 * look on the Plugins page, so the page only links there. The plugin colour helpers stay here, since the placed
 * panel sheet and the plugin editor open the same picker.
 */

import { useMemo, useState } from 'preact/hooks';
import { THEMES } from '../../layout/library';
import { flagOn } from '../../theme/codec';
import { captionAt, lookPanels } from '../../theme/model';
import type { LookPanel } from '../../theme/model';
import type { ChannelKey, ColorMap, ColorRecord } from '../../types';
import type { ModuleData, SettingsData } from '../../data';
import type { PanelColours } from '../../../../paf/ts/readings/plugin-panels';
import type { SizeKey } from '../../../pkjs/types';
import { SIZE_PX, sizeLabel, sizeText } from '../../model/grid';
import { fitBox } from '../../model/shape';
import { byteCss, entryByCss, panelColours } from '../../model/colours';
import { isPluginModule, layoutName } from '../../store/doc';
import { sizeKey } from '../../layout/grid';
import { innerOf, pictureOf } from '../../model/catalogue';
import { writeLook } from '../../store/codec';
import { useStore } from '../../store/context';
import type { Doc, Placed } from '../../store/doc';
import type { FaceSetup } from '../../face';
import { UNSET } from '../colour-picker/colour-picker.ts';
import { defaultPaint, squarePicture } from '../panel-picture/panel-picture.ts';
import type { Picture } from '../panel-picture/panel-picture.ts';
import type { PanelPaint } from '../panel-picture/paint.ts';

/** The five channels, in the order the rows and the picker show them. */
export const CHANNELS: { key: ChannelKey; label: string }[] = [
  { key: 'accent', label: 'Accent' },
  { key: 'value', label: 'Value' },
  { key: 'icon', label: 'Icon' },
  { key: 'subtitle', label: 'Sub' },
  { key: 'background', label: 'Background' },
];

/**
 * A channel's colour as css.
 *
 * @param colors Every panel's colours.
 * @param module The panel's id.
 * @param channel The channel.
 * @return The css hex in capitals, or null where it stays mono.
 */
export function channelCss(colors: ColorMap, module: number, channel: ChannelKey): string | null {
  const record = colors[module];

  return byteCss(record ? record[channel] : null);
}

/**
 * A panel's colours as the colour picker takes them, with a channel left unset as UNSET.
 *
 * @param colors Every panel's colours.
 * @param module The panel's id.
 * @return Each channel's css hex, or UNSET for one left unset.
 */
export function pickerValuesOf(colors: ColorMap, module: number): Record<ChannelKey, string> {
  const at = (channel: ChannelKey) => channelCss(colors, module, channel) || UNSET;

  return { accent: at('accent'), value: at('value'), icon: at('icon'), subtitle: at('subtitle'), background: at('background') };
}

/**
 * The colour picker's values turned back into the bytes the appearance string keeps.
 *
 * @param values Each channel's css hex, or UNSET for mono.
 * @return The panel's colour record, with null for a mono channel or a colour outside the Pebble 64.
 */
export function colourRecordOf(values: Record<ChannelKey, string>): ColorRecord {
  const byte = (css: string) => {
    const entry = css === UNSET ? undefined : entryByCss(css);

    return entry ? entry.argb : null;
  };

  return { accent: byte(values.accent), value: byte(values.value), icon: byte(values.icon), subtitle: byte(values.subtitle), background: byte(values.background) };
}

/**
 * The cards in the order Look lists them: the open layout's panels in watch order, each with any part drawn
 * inside it right after it, then the rest in the face's order.
 *
 * @param face The face, for the parts drawn inside each panel.
 * @param modules The cards, in the face's order.
 * @param blocks The open layout's blocks.
 * @return The cards on the layout, and the rest.
 */
export function orderedModules<Card extends ModuleData>(face: FaceSetup, modules: Card[], blocks: Placed[]): { onLayout: Card[]; rest: Card[] } {
  const inOrder = blocks
    .filter((block) => !block.plugin && !isPluginModule(face, block.module))
    .slice()
    .sort((one, two) => one.row - two.row || one.col - two.col)
    .flatMap((block) => [block.module, ...innerOf(face.data, block.module)]);
  const onLayout = [...new Set(inOrder)].flatMap((value) => modules.filter((module) => module.value === value));

  return { onLayout, rest: modules.filter((module) => !onLayout.includes(module)) };
}

/**
 * The line on a card whose panel draws others inside it, naming the panels whose colours those parts take.
 *
 * @param modules The panels the watch offers, for the parts' names.
 * @param module The card's panel.
 * @return The line, or null for a panel that draws nothing inside it.
 */
export function insideLine(modules: ModuleData[], module: ModuleData): string | null {
  const names = (module.inner || []).flatMap((value) => modules.filter((each) => each.value === value).map((each) => each.label));

  if (names.length === 0) {
    return null;
  }

  if (names.length === 1) {
    return 'The part inside takes ' + names[0] + '’s colours.';
  }

  const listed = names.length === 2 ? names.join(' and ') : names.slice(0, -1).join(', ') + ', and ' + names[names.length - 1];

  return 'The parts inside take the colours of ' + listed + '.';
}

/**
 * What a size is called on a card: the size, after the picture's own name when that is not the panel's, such
 * as the Digital Clock's Time + Date.
 *
 * @param module The panel.
 * @param size The size key.
 * @return The label.
 */
export function sizeRowLabel(module: ModuleData, size: string): string {
  const caption = captionAt(module, size);

  return caption ? caption + ' · ' + sizeText(size) : sizeText(size);
}

/**
 * The one scale every panel picture on the Look page draws at, so a 1x2 stays half as wide as a 1x4 and
 * no picture is squeezed into another size's box. A 2x4 at this scale still fits a card on a 360 px phone.
 */
export const LOOK_SCALE = 1.25;

// a size's thumbnail always draws at the page's one scale, whatever room it has
const ANY_ROOM = { width: Infinity };

// the room a panel's picture takes in a colour picker sheet, and the most it is scaled up
const SHEET_PICTURE = { room: { width: 280 }, most: 2 };

/**
 * A size's thumbnail box at the Look page's scale. The thumbnails are cut at the watch's own size for
 * each, so a size the grid has no entry for falls back to the smallest rather than drawing nothing.
 *
 * @param size The size key, such as 2x4.
 * @return The width and height in px.
 */
export function sizeBox(size: string): { width: number; height: number } {
  return fitBox(SIZE_PX[size as SizeKey] || SIZE_PX['1x2'], ANY_ROOM, LOOK_SCALE, Math.round);
}

/**
 * A size's picture box in a colour picker sheet, the same for a built-in panel and a plugin panel.
 *
 * @param size The size key, such as 2x4.
 * @return The width and height in px.
 */
export function sheetBox(size: string): { width: number; height: number } {
  return fitBox(SIZE_PX[size as SizeKey] || SIZE_PX['1x2'], SHEET_PICTURE.room, SHEET_PICTURE.most, Math.floor);
}

/**
 * A built-in panel's square picture at a size, named for the size's own picture where that is not the panel's.
 * The Look card and the colour picker both draw through it, so the two always show the same file.
 *
 * @param data The face's data.
 * @param module The panel.
 * @param size The size key.
 * @param paint The theme, the colours, the border, and the header.
 * @return The picture, or null for a size with no picture.
 */
export function lookPicture(data: SettingsData, module: ModuleData, size: string, paint: PanelPaint): Picture | null {
  const file = pictureOf(data, module, size);

  return file ? squarePicture(data, file, captionAt(module, size) || module.label, paint) : null;
}

/**
 * What a built-in panel's colour picker draws: the panel at a size, painted with the staged colours in place
 * of its saved ones, with its header and border at that size. The staged record replaces the saved one whole,
 * so a channel reset to Theme shows the theme's colour rather than the one saved before.
 *
 * @param data The face's data.
 * @param doc The Doc, for the other panels' colours and the header and border flags.
 * @param theme The open layout's theme.
 * @param module The panel.
 * @param size The size key.
 * @param staged The picker's staged values, each a css hex or UNSET.
 * @return The mask picture, or null for a size with no mask, and the paint the stand-in takes its colours from.
 */
export function pickerExample(data: SettingsData, doc: Pick<Doc, 'colors' | 'headerless' | 'borderless'>, theme: number, module: ModuleData, size: string, staged: Record<ChannelKey, string>): { picture: Picture | null; paint: PanelPaint } {
  const colors = { ...doc.colors, [module.value]: colourRecordOf(staged) };
  const paint = defaultPaint(data, { ...doc, colors }, theme, module.value, size);
  const picture = lookPicture(data, module, size, paint);

  // a shot never repaints, so it would ignore every pick
  return { picture: picture && picture.kind === 'mask' ? picture : null, paint };
}

/**
 * Where a panel sits on the open layout, so its card can say which size it has there.
 *
 * @param module The panel.
 * @param blocks The open layout's blocks.
 * @return The built-in blocks showing the panel, in the layout's order.
 */
export function cardBlocks(module: ModuleData, blocks: Placed[]): Placed[] {
  return blocks.filter((block) => !block.plugin && block.module === module.value);
}

/**
 * Which of a card's sizes the open layout shows.
 *
 * @param module The panel.
 * @param blocks The open layout's blocks.
 * @return The sizes' places in the panel's list, in the layout's order, each once.
 */
export function placedRows(module: LookPanel, blocks: Placed[]): number[] {
  const found = cardBlocks(module, blocks).map((block) => module.sizes.indexOf(sizeKey(block.w, block.h)));

  return [...new Set(found.filter((index) => index >= 0))];
}

/** One of a card's size tabs. */
export interface SizeTab {
  /** The size it shows, by its place in the panel's list. */
  row: number;
  /** The face's name for the size, such as Small, as the palette's size tabs say it. */
  label: string;
  /** The size as the grid it takes, such as 1×2. */
  grid: string;
  /** Whether the open layout shows the panel at this size. */
  onWatch: boolean;
}

/**
 * A card's size tabs, one per size in the panel's order, each saying its size the way the palette does.
 *
 * @param face The face, for its size names.
 * @param module The panel.
 * @param placed The sizes the open layout shows, from placedRows.
 * @return The tabs.
 */
export function sizeTabs(face: Pick<FaceSetup, 'sizes'>, module: LookPanel, placed: number[]): SizeTab[] {
  return module.sizes.map((size, index) => ({ row: index, label: sizeLabel(face, size), grid: sizeText(size), onWatch: placed.includes(index) }));
}

/**
 * Whether a panel has any Look colour of its own, which is when its card offers Reset Colours.
 *
 * @param colors Every panel's colours.
 * @param module The panel's id.
 * @return True when a channel is set.
 */
export function hasColours(colors: ColorMap, module: number): boolean {
  return CHANNELS.some((channel) => channelCss(colors, module, channel.key) !== null);
}

/** A colour record with every channel back on the theme, which Reset Colours saves. */
export const NO_COLOURS: ColorRecord = { accent: null, value: null, icon: null, subtitle: null, background: null };

/** A plugin panel's five channels, named as the plugin editor names them. */
export const PANEL_CHANNELS: { key: keyof PanelColours; label: string }[] = [
  { key: 'accent', label: 'Accent' },
  { key: 'value', label: 'Value' },
  { key: 'icon', label: 'Icon' },
  { key: 'sub', label: 'Sub' },
  { key: 'background', label: 'Background' },
];

/**
 * A plugin panel's colours as the colour picker takes them, with a channel on the theme as UNSET.
 *
 * @param colours The library panel's colours.
 * @return Each channel's css hex in capitals, or UNSET for one that follows the theme.
 */
export function panelPickerValues(colours: PanelColours): Record<keyof PanelColours, string> {
  const css = (colour: string) => (colour === 'theme' ? UNSET : colour.toUpperCase());

  return { accent: css(colours.accent), value: css(colours.value), icon: css(colours.icon), sub: css(colours.sub), background: css(colours.background) };
}

/**
 * The colour picker's values turned back into a plugin panel's colours, the way the plugin editor keeps them.
 *
 * @param values Each channel's css hex, or UNSET for one on the theme.
 * @return The colours, each `theme` or a Pebble colour's hex.
 */
export function panelColoursOf(values: Record<keyof PanelColours, string>): PanelColours {
  const colour = (css: string) => (css === UNSET ? 'theme' : css);

  return { accent: colour(values.accent), value: colour(values.value), icon: colour(values.icon), sub: colour(values.sub), background: colour(values.background) };
}

/**
 * The page id of a panel's card.
 *
 * @param module The card's panel.
 * @return The id.
 */
export function cardId(module: ModuleData): string {
  return 'look-panel-' + module.value;
}

/**
 * The Look page for the open layout: its theme, the panels in the order the page lists them, and the actions
 * its view calls.
 *
 * @return The page's state and actions.
 */
export function useAppearance() {
  const { face, offered, doc, state, change, dispatch } = useStore();
  const modules = useMemo(() => lookPanels(offered), [offered]);
  const [all, setAll] = useState(false);
  // the panel whose colour picker is open, and the size its card showed
  const [picking, setPicking] = useState<{ module: ModuleData; size: string } | null>(null);
  const layout = state.open;
  const blocks = doc.layouts[layout].blocks;
  const theme = doc.layouts[layout].theme;
  const ordered = orderedModules(face, modules, blocks);
  const header = (module: number, size: string) => !flagOn(doc.headerless, module, size);
  const border = (module: number, size: string) => !flagOn(doc.borderless, module, size);
  const name = layoutName(doc, layout);
  // the line under a card's name: the size the open layout shows the panel at, or null when it is not there
  const cardLine = (module: ModuleData): string | null => {
    const shown = cardBlocks(module, blocks);

    return shown.length > 0 ? 'As on ' + name + ' · ' + sizeLabel(face, sizeKey(shown[0].w, shown[0].h)) : null;
  };

  return {
    defaultsShown: (module: number) => panelColours(face.data, doc, theme, module),

    hasPanels: modules.length > 0,
    // a face with plugin panels has a Plugins page, where they and the complication panels set their look
    hasPlugins: face.data.pluginFirstId !== null,
    openPlugins: () => dispatch({ type: 'page', page: 'plugins' }),
    layout: name,
    theme,
    themes: THEMES,
    // the panels on the open layout, then the rest when every panel shows
    shown: ordered.onLayout,
    rest: all ? ordered.rest : [],
    hidden: ordered.rest.length,
    all,
    picking,
    setAll,
    setPicking,
    pickTheme: (value: number) => change({ type: 'theme', layout, theme: value }),
    colour: (module: number, channel: ChannelKey) => channelCss(doc.colors, module, channel),
    cardLine,
    insideLine: (module: ModuleData) => insideLine(offered, module),
    // a card's size tabs, named the way the palette names them
    tabsOf: (module: LookPanel, placed: number[]) => sizeTabs(face, module, placed),
    // a size's picture at the page's one scale, in the panel's Look colours, border, and header in the theme.
    // a size with no picture keeps its box with nothing in it
    sizePicture: (module: ModuleData, size: string) => ({ picture: lookPicture(face.data, module, size, defaultPaint(face.data, doc, theme, module.value, size)), ...sizeBox(size) }),
    header,
    border,
    setFlag: (module: number, size: string, flag: 'header' | 'border', on: boolean) => change({ type: 'flag', module, size, flag, on }),
    placed: (module: LookPanel) => placedRows(module, blocks),
    coloured: (module: number) => hasColours(doc.colors, module),
    // one colours change puts every channel back on the theme, so it is one undo step and its toast offers Undo
    resetColours: (module: number) => change({ type: 'colours', module, record: NO_COLOURS }),
    exportColours: () => dispatch({ type: 'sheet', sheet: 'colours-export', exportText: writeLook(face, doc) }),
    importColours: () => dispatch({ type: 'sheet', sheet: 'colours-import' }),
  };
}
