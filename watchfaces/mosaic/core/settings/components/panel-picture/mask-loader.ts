/**
 * Loads a panel's mask.
 *
 * A mask comes through the same picture source as a shot, a file beside the page in Chrome or the bridge on a
 * phone. It is drawn to a canvas once and each pixel's red channel read back as its index.
 */

import { useEffect, useState } from 'preact/hooks';
import { usePicture } from '../../pictures';
import type { MaskPixels } from './paint.ts';

/** What a mask has come to: its pixels, failed when the picture would not read, or undefined while on its way. */
export type MaskState = MaskPixels | 'failed' | undefined;

// each mask's pixels by its address, read once however many pictures show it
const reading = new Map<string, Promise<MaskPixels>>();
const read = new Map<string, MaskPixels | 'failed'>();

/** Draws a mask to a canvas and reads each pixel's index back out of its red channel. */
function readPixels(address: string): Promise<MaskPixels> {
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
          reject(new Error('no canvas to read the mask on'));
          return;
        }

        context.drawImage(image, 0, 0);

        const rgba = context.getImageData(0, 0, canvas.width, canvas.height).data;
        const indices = new Uint8Array(canvas.width * canvas.height);

        for (let pixel = 0; pixel < indices.length; pixel++) {
          indices[pixel] = rgba[pixel * 4];
        }

        resolve({ width: canvas.width, height: canvas.height, indices });
      } catch (error) {
        reject(error);
      }
    };

    image.onerror = () => reject(new Error('the mask would not load'));
    image.src = address;
  });
}

/**
 * A mask's pixels, once the picture has come and been read.
 *
 * @param name The mask, such as `thumbs-mask/battery-1x2.png`.
 * @return Its pixels, failed when it would not read, or undefined while it is on its way.
 */
export function useMask(name: string): MaskState {
  const address = usePicture(name);
  const [, redraw] = useState(0);

  useEffect(() => {
    if (address === undefined || read.has(address)) {
      return undefined;
    }

    let live = true;
    let waiting = reading.get(address);

    if (!waiting) {
      waiting = readPixels(address);
      reading.set(address, waiting);
    }

    waiting.then(
      (pixels) => read.set(address, pixels),
      () => {
        console.warn('settings: the mask ' + name + ' would not read');
        read.set(address, 'failed');
      }
    ).finally(() => {
      reading.delete(address);

      if (live) {
        redraw((count) => count + 1);
      }
    });

    return () => {
      live = false;
    };
  }, [address, name]);

  return address === undefined ? undefined : read.get(address);
}
