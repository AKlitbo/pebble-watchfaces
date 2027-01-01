/**
 * The Build page's pictures of the watch: a look's empty screen with its four slots set over it as text in the
 * watch's own fonts, and one slot alone as a readout tile.
 *
 * Every size is in watch pixels times `--px`, a share of the box's width, so the text grows and shrinks with the
 * picture under it. A value clips at the edge of its box, and its unit sits on the same line only while it has
 * room, since the line wraps it out of sight otherwise. Quiet Time's changes to the status bar come from the
 * settings data as the pixels that change, drawn over the empty screen.
 */

import type { ComponentChildren, JSX } from 'preact';
import { usePicture } from '../../../../paf/plugins/settings/app/pictures/source';
import { rgbFromHex } from '../../../../paf/plugins/thumbnails/masks/colours';
import { SHOT_COLOURS } from '../../../../paf/plugins/thumbnails/masks/shot-colours';
import { QUIET_GROUNDS, QUIET_MARKS, DESKTOP_COLOURS } from '../../data/desktop-colours.g';
import type { QuietMark } from '../../data/desktop-colours.g';
import { desktopSlots, lookPlace } from '../../models/look-place';
import type { Rect } from '../../data/slots.g';
import { watchPicture } from '../../models/pictures';
import type { RuntimeLook } from '../../models/runtime-look';
import type { PluginWords } from './plugin-shows';
import { READOUT_NOTHING } from '../../models/readouts';
import { SLOT_FONTS, slotDraw, slotShows, tileBox } from './screen-slots';
import type { SlotDraw, SlotShow } from './screen-slots';
import './screen.component.scss';

/** The watch's screen, in watch pixels. */
const SCREEN: Rect = { x: 0, y: 0, w: 200, h: 228 };

/** A length in watch pixels, as the box draws it. */
function px(watch: number): string {
  return `calc(${watch} * var(--px))`;
}

/**
 * A settings data colour as the empty screens show it. An emulator shot shows each watch colour a little off, as
 * SHOT_COLOURS gives, so the text takes the same colour the picture under it does.
 */
function shotColour(colour: number): string {
  return '#' + SHOT_COLOURS[rgbFromHex('#' + colour.toString(16).padStart(6, '0'))].toString(16).padStart(6, '0');
}

/** Where a rect sits in the screen, as styles. */
function placed(rect: Rect): JSX.CSSProperties {
  return { left: px(rect.x), top: px(rect.y), width: px(rect.w), height: px(rect.h) };
}

/**
 * One line of text in a slot font, clipped to its box. A label's line shrinks its words to keep its tail, where a
 * value's line wraps its unit away.
 */
function Line({ rect, font, colour, label = false, children }: { rect: Rect; font: string; colour: number; label?: boolean; children: ComponentChildren }) {
  const set = SLOT_FONTS[font];

  return (
    <span
      class={label ? 'rb-line is-label' : 'rb-line'}
      style={{
        ...placed({ ...rect, y: rect.y + set.top, h: rect.h - set.top }),
        color: shotColour(colour),
        fontFamily: set.family,
        fontSize: px(set.size),
        fontWeight: set.weight,
        lineHeight: px(set.size),
        letterSpacing: px(set.spacing),
      }}
    >
      {children}
    </span>
  );
}

/** A readout's 12 px icon, tinted to its colour as the watch tints it. */
function Glyph({ rect, colour, icon }: { rect: Rect; colour: number; icon: string }) {
  const address = usePicture(icon);

  if (!address) {
    return null;
  }

  const mask = `url("${address}")`;

  return <span class="rb-glyph" style={{ ...placed(rect), background: shotColour(colour), maskImage: mask, WebkitMaskImage: mask }} />;
}

/** One slot's label and value. */
function Slot({ draw }: { draw: SlotDraw }) {
  const { label, value } = draw;

  return (
    <>
      {label && ('icon' in label ? <Glyph rect={label.rect} colour={label.colour} icon={label.icon} /> : <Line rect={label.rect} font={label.font} colour={label.colour} label><span class="rb-words">{label.text}</span>{label.tail && <span class="rb-unit">{label.tail}</span>}</Line>)}
      {value && (
        <Line rect={value.rect} font={value.font} colour={value.colour}>
          <span class="rb-value">{value.text}</span>
          {value.unit && <span class="rb-unit">{value.unit}</span>}
        </Line>
      )}
    </>
  );
}

/** What Quiet Time changes in the status bar pictures, a pixel at a time. */
function Mark({ mark }: { mark: QuietMark }) {
  const cells = mark.on.flatMap((row, y) => [...row].map((cell, x) => ({ x, y, cell })).filter(({ cell }) => cell !== '.'));

  return (
    <svg class="rb-mark" style={placed({ x: mark.x, y: mark.y, w: mark.on[0].length, h: mark.on.length })} viewBox={`0 0 ${mark.on[0].length} ${mark.on.length}`} shape-rendering="crispEdges" aria-hidden="true">
      {cells.map(({ x, y, cell }) => {
        const colour = mark.palette[cell.charCodeAt(0) - 97];

        return colour === null ? null : <rect key={x + ',' + y} x={x} y={y} width={1} height={1} fill={shotColour(colour)} />;
      })}
    </svg>
  );
}

/**
 * The rows of its box a desktop's OFF inks, which the ON clears first. VT323 at 20 is the only font a desktop
 * writes its Quiet Time word in, and its capitals sit in these rows, clear of the line above.
 */
const QUIET_CAPS = { top: 8, height: 13 };

/**
 * What Quiet Time changes on a look: ON over the OFF on a desktop that names its status in words, and the muted
 * bell or speaker on the rest. The ON clears the OFF's three letters to the colour behind them first.
 */
function Quiet({ look }: { look: Pick<RuntimeLook, 'desktop' | 'theme' | 'desktopTheme'> }) {
  const place = lookPlace(look);
  const word = desktopSlots(place.desktop).quiet;
  const ground = QUIET_GROUNDS[place.desktop][place.look];
  const quiet = DESKTOP_COLOURS[place.desktop][place.look].quiet;
  const mark = QUIET_MARKS[place.desktop][place.look];
  const set = word ? SLOT_FONTS[word.font] : null;

  return (
    <>
      {word && set && set.advance && ground !== null && quiet !== null && (
        <>
          <span class="rb-ground" style={{ ...placed({ x: word.rect.x, y: word.rect.y + QUIET_CAPS.top, w: 3 * set.advance, h: QUIET_CAPS.height }), background: shotColour(ground) }} />
          <Line rect={word.rect} font={word.font} colour={quiet}>
            ON
          </Line>
        </>
      )}
      {mark && <Mark mark={mark} />}
    </>
  );
}

/**
 * A look's screen with its slots set over it, cropped to a box.
 *
 * @param props The look, what each slot shows, whether it is shown in Quiet Time, the box in watch pixels, the
 *   class of the picture, and any styles of its own.
 * @return The picture.
 */
function Screen({ look, shows, quiet = false, box, class: className, style }: { look: RuntimeLook; shows: SlotShow[]; quiet?: boolean; box: Rect; class: string; style?: JSX.CSSProperties }) {
  const screen = usePicture(watchPicture(look));

  return (
    <span class={'rb-screen ' + className} style={{ aspectRatio: box.w + ' / ' + box.h, '--px': `calc(100cqw / ${box.w})`, ...style }} aria-hidden="true">
      <span class="rb-crop" style={placed({ x: -box.x, y: -box.y, w: SCREEN.w, h: SCREEN.h })}>
        {screen && <img class="rb-empty" src={screen} alt="" />}
        {quiet && <Quiet look={look} />}
        {shows.map((show, slot) => (
          <Slot key={slot} draw={slotDraw(look, slot, show)} />
        ))}
      </span>
    </span>
  );
}

/**
 * The watch in a look with the four readouts it shows. The box keeps its shape while the screen is on its way,
 * so nothing jumps as it lands.
 *
 * @param props The look, the readout each slot shows with Default worked out, the library and the phone's
 *   readings for a slot holding a plugin readout, whether it is shown in Quiet Time, and the class of its box.
 * @return The picture.
 */
export function WatchScreen({ look, shown, words, quiet = false, class: className }: { look: RuntimeLook; shown: readonly number[]; words: PluginWords; quiet?: boolean; class: string }) {
  return <Screen look={look} shows={slotShows(lookPlace(look).desktop, shown, words)} quiet={quiet} box={SCREEN} class={className} />;
}

/**
 * The width over the height of a slot's tile on a desktop, which every tile for that slot keeps.
 *
 * @param desktop The desktop.
 * @param slot The slot.
 * @return The aspect, such as `84 / 18`.
 */
export function tileAspect(desktop: number, slot: number): string {
  const box = tileBox(lookPlace({ desktop, theme: 0, desktopTheme: 0 }).desktop, slot);

  return box.w + ' / ' + box.h;
}

/**
 * How many phone pixels a watch pixel of a tile takes at a size that keeps every one the same width: twice
 * where the tile is no wider than the most it may take, and one and a half times where twice would be too
 * wide. A tile drawn at any other scale shows some watch pixels a phone pixel wider than the rest.
 *
 * @param desktop The desktop.
 * @param slot The slot.
 * @param most The widest the tile may draw, in phone pixels.
 * @return The scale.
 */
export function tileScale(desktop: number, slot: number, most: number): number {
  return tileBox(lookPlace({ desktop, theme: 0, desktopTheme: 0 }).desktop, slot).w * 2 <= most ? 2 : 1.5;
}

/**
 * One readout as a slot draws it in a look, cut out of the watch with the other slots left empty. Given a
 * scale, the tile draws at that many phone pixels a watch pixel, no wider than its box. Left out, it fills its
 * box.
 *
 * @param props The readout, the look and slot it is drawn in, the library and the phone's readings for a plugin
 *   readout, the class of its box, and its scale. A show, such as a plugin readout the editor has not saved yet,
 *   is drawn in the readout's place.
 * @return The picture.
 */
export function SlotTile({ readout, look, slot, words, show, class: className, scale }: { readout: number; look: RuntimeLook; slot: number; words: PluginWords; show?: SlotShow; class: string; scale?: number }) {
  const desktop = lookPlace(look).desktop;
  const box = tileBox(desktop, slot);
  const shows = slotShows(
    desktop,
    [0, 1, 2, 3].map((each) => (each === slot ? readout : READOUT_NOTHING)),
    words
  );

  if (show) {
    shows[slot] = show;
  }

  return <Screen look={look} shows={shows} box={box} class={className} style={scale ? { width: box.w * scale + 'px', maxWidth: '100%' } : undefined} />;
}
