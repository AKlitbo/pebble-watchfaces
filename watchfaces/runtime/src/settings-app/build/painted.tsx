/**
 * The Build page's painted pictures: the watch in a look with its four slots set, and one slot alone as a
 * readout tile.
 *
 * Each look's empty screen and each glyph icon comes through the shell's picture source once, is read back off
 * a canvas, and is kept for every picture that needs it. The painting itself is paint.ts, which the specs run
 * with no page. A browser that adds noise to what a canvas reads back, as Brave and Firefox's fingerprinting
 * guard do, leaves nothing to paint over, so the watch then shows its empty screen as a plain picture and each
 * tile its readout's name.
 */

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { pictureAddress, usePicture } from '../../../paf/plugins/settings/app/pictures/source';
import type { Picture } from '../../../paf/plugins/thumbnails/masks/scheme';
import { desktopSlots, lookPlace } from '../data/looks';
import { watchPicture } from '../data/pictures';
import type { RuntimeLook } from '../model/look';
import type { PluginWords } from '../plugins/plugin-shows';
import { GLYPH_ICONS, cropPicture, paintLook, rgbaOf, screenOf, slotShows, stencilOf, tileBox } from './paint';
import type { SlotShow, Stencil } from './paint-slots';
import { READOUT_NOTHING } from './readouts';

/** A picture's pixels straight off a canvas. */
interface Pixels {
  width: number;
  height: number;
  rgba: Uint8ClampedArray;
}

/** Draws a picture to a canvas and reads every pixel back. */
function readPixels(address: string): Promise<Pixels> {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => {
      // a canvas that throws would otherwise leave the read waiting for good
      try {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');

        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;

        if (!context || canvas.width === 0) {
          reject(new Error('no canvas to read the picture on'));
          return;
        }

        context.drawImage(image, 0, 0);
        resolve({ width: canvas.width, height: canvas.height, rgba: context.getImageData(0, 0, canvas.width, canvas.height).data });
      } catch (error) {
        reject(error);
      }
    };

    image.onerror = () => reject(new Error('the picture would not load'));
    image.src = address;
  });
}

// each look's empty screen by its picture's name, read once however many pictures paint over it
const screens = new Map<string, Promise<Picture>>();

/** A look's empty screen in the watch's colours. */
function readScreen(name: string): Promise<Picture> {
  let screen = screens.get(name);

  if (!screen) {
    screen = pictureAddress(name)
      .then(readPixels)
      .then((pixels) => {
        const picture = screenOf(pixels.rgba, pixels.width, pixels.height);

        if (!picture) {
          throw new Error(name + ' holds a colour no watch screenshot shows');
        }

        return picture;
      });
    // a screen that would not come is asked for again next time rather than kept as failed
    screen.catch(() => screens.delete(name));
    screens.set(name, screen);
  }

  return screen;
}

// every glyph icon's stencil, read once the first glyph desktop draws
let stencils: Promise<Map<string, Stencil>> | null = null;

/** Every glyph icon's stencil by its served name. An icon that would not come is left out, and its slot draws no glyph. */
function readStencils(): Promise<Map<string, Stencil>> {
  if (!stencils) {
    stencils = Promise.all(
      GLYPH_ICONS.map((name) =>
        pictureAddress(name)
          .then(readPixels)
          .then((pixels) => [name, stencilOf(pixels.rgba, pixels.width, pixels.height)] as const)
          .catch(() => {
            console.warn('settings: the icon ' + name + ' would not read');
            return [name, null] as const;
          })
      )
    ).then((read) => new Map(read.filter((entry): entry is readonly [string, Stencil] => entry[1] !== null)));
  }

  return stencils;
}

/** What a look's painting has to wait for: its screen, and the glyph icons on a desktop that draws glyphs. */
interface Ground {
  screen: Picture;
  stencils: Map<string, Stencil>;
}

/**
 * A look's screen and the icons it needs, once both have come.
 *
 * @param look The look.
 * @return Both, or undefined while either is on its way, or failed when the screen would not come.
 */
function useGround(look: Pick<RuntimeLook, 'desktop' | 'theme' | 'desktopTheme'>): Ground | 'failed' | undefined {
  const name = watchPicture(look);
  const glyphs = desktopSlots(lookPlace(look).desktop).form === 'glyph';
  const [ground, setGround] = useState<{ name: string; ground: Ground | 'failed' } | null>(null);

  useEffect(() => {
    let live = true;

    Promise.all([readScreen(name), glyphs ? readStencils() : Promise.resolve(new Map<string, Stencil>())]).then(
      ([screen, read]) => live && setGround({ name, ground: { screen, stencils: read } }),
      () => live && setGround({ name, ground: 'failed' })
    );

    return () => {
      live = false;
    };
  }, [name, glyphs]);

  return ground && ground.name === name ? ground.ground : undefined;
}

/**
 * A picture on a canvas at its own pixels, which the box's CSS scales up without smoothing.
 *
 * @param props The picture.
 * @return The canvas.
 */
function PictureCanvas({ picture }: { picture: Picture }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const node = canvas.current;
    const context = node ? node.getContext('2d') : null;

    if (!node || !context) {
      return;
    }

    node.width = picture.width;
    node.height = picture.height;
    context.putImageData(new ImageData(rgbaOf(picture), picture.width, picture.height), 0, 0);
  }, [picture]);

  return <canvas ref={canvas} aria-hidden="true" />;
}

/**
 * A picture by name as a plain image, for a screen that could not be read back to paint over.
 *
 * @param props The picture.
 * @return The image, once it has come.
 */
function PlainPicture({ name }: { name: string }) {
  const address = usePicture(name);

  return address ? <img src={address} alt="" /> : null;
}

/**
 * The watch in a look with the four readouts it shows painted in. The box keeps its shape while the screen is
 * on its way, so nothing jumps as it lands.
 *
 * @param props The look, the readout each slot shows with Default worked out, the library and the phone's
 *   readings for a slot holding a plugin readout, whether it is shown in Quiet Time, and the class of its box.
 * @return The picture.
 */
export function PaintedWatch({ look, shown, words, quiet = false, class: className }: { look: RuntimeLook; shown: readonly number[]; words: PluginWords; quiet?: boolean; class: string }) {
  const ground = useGround(look);
  const key = shown.join(',');
  const painted = useMemo(() => (ground && ground !== 'failed' ? paintLook(ground.screen, look, slotShows(lookPlace(look).desktop, shown, words), ground.stencils, quiet) : null), [ground, key, words.library, words.catalogue, quiet]);

  return (
    <span class={className} style={{ aspectRatio: '200 / 228' }}>
      {ground === 'failed' ? <PlainPicture name={watchPicture(look)} /> : painted && <PictureCanvas picture={painted} />}
    </span>
  );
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
 * One readout as a slot draws it in a look, cut out of the watch with the other slots left empty, or its name
 * when the screen could not be read back to paint over. Given a scale, the tile draws at that many phone
 * pixels a watch pixel, no wider than its box. Left out, it fills its box.
 *
 * @param props The readout and its name, the look and slot it is drawn in, the library and the phone's readings
 *   for a plugin readout, the class of its box, and its scale. A show, such as a plugin readout the editor has
 *   not saved yet, is drawn in the readout's place.
 * @return The picture.
 */
export function PaintedTile({ readout, name, look, slot, words, show, class: className, scale }: { readout: number; name: string; look: RuntimeLook; slot: number; words: PluginWords; show?: SlotShow; class: string; scale?: number }) {
  const ground = useGround(look);
  const desktop = lookPlace(look).desktop;
  const painted = useMemo(() => {
    if (!ground || ground === 'failed') {
      return null;
    }

    const shown = [0, 1, 2, 3].map((each) => (each === slot ? readout : READOUT_NOTHING));
    const shows = slotShows(desktop, shown, words);

    if (show) {
      shows[slot] = show;
    }

    return cropPicture(paintLook(ground.screen, look, shows, ground.stencils), tileBox(desktop, slot));
  }, [ground, readout, slot, desktop, words.library, words.catalogue, show]);

  if (ground === 'failed') {
    return <span class="rb-tile-stand-in">{name}</span>;
  }

  return (
    <span class={className} style={{ aspectRatio: tileAspect(desktop, slot), ...(scale ? { width: tileBox(desktop, slot).w * scale + 'px', maxWidth: '100%' } : {}) }}>
      {painted && <PictureCanvas picture={painted} />}
    </span>
  );
}
