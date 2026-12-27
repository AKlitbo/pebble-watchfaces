/**
 * Where the app's panel pictures come from.
 *
 * In Chrome the dev page serves each picture as a file beside the page, so a picture's name is its
 * address. On a phone the page holds no files, so the phone hands each picture over the settings page
 * bridge when the page first draws it, and every later draw reuses it.
 */

import { useEffect, useState } from 'preact/hooks';

/** Fetches one picture by name, as an address an img can show. */
export type PictureSource = (name: string) => Promise<string>;

/** How long a picture that failed waits before a draw that still shows it asks again. */
export const PICTURE_RETRY_MS = 3000;

/** How many times a picture that failed is asked for again while it stays on the page. */
export const PICTURE_RETRIES = 3;

let source: PictureSource | null = null;
const loaded = new Map<string, string>();
const loading = new Map<string, Promise<string>>();

/**
 * Sets where pictures come from. Left unset, a picture's name is its address, as on the dev page.
 *
 * @param from Fetches a picture by name, or null to use the names as they are.
 */
export function setPictureSource(from: PictureSource | null): void {
  source = from;
  loaded.clear();
  loading.clear();
}

/** Fetches a picture once, however many draws ask for it while it is on its way. */
function load(name: string, from: PictureSource): Promise<string> {
  const waiting = loading.get(name);

  if (waiting) {
    return waiting;
  }

  const next = from(name).then(
    (address) => {
      loaded.set(name, address);
      loading.delete(name);

      return address;
    },
    (error: unknown) => {
      // a picture that failed is forgotten, so the next ask fetches it again rather than reuse the failure
      loading.delete(name);
      throw error;
    }
  );

  loading.set(name, next);

  return next;
}

/**
 * A picture's address for an img or a background, once it is there.
 *
 * @param name The picture, such as `thumbs/clock.png`, or undefined for none.
 * @return Its address, or undefined while the phone is still handing it over.
 */
export function usePicture(name: string | undefined): string | undefined {
  const [, redraw] = useState(0);
  const [tries, setTries] = useState<{ name: string | undefined; count: number }>({ name, count: 0 });
  const from = source;
  const address = name === undefined || from === null ? name : loaded.get(name);
  // the count belongs to one picture, so a tile that switches picture starts its retries over
  const attempt = tries.name === name ? tries.count : 0;

  // a picture that loads first time never touches the count, so a switch has to clear it too, or a tile
  // going back to a picture it gave up on would start with no retries
  useEffect(() => {
    setTries((now) => (now.name === name ? now : { name, count: 0 }));
  }, [name]);

  useEffect(() => {
    if (name === undefined || from === null || loaded.has(name)) {
      return undefined;
    }

    let live = true;
    let retry: ReturnType<typeof setTimeout> | null = null;

    load(name, from).then(
      () => {
        if (live) {
          redraw((count) => count + 1);
        }
      },
      () => {
        console.warn('settings: the phone did not hand over ' + name);

        // a tile that stays on the page asks again a little later, a few times, so a busy phone costs
        // the picture a moment rather than the whole visit
        if (live && attempt < PICTURE_RETRIES) {
          retry = setTimeout(() => setTries({ name, count: attempt + 1 }), PICTURE_RETRY_MS);
        }
      }
    );

    return () => {
      live = false;

      if (retry) {
        clearTimeout(retry);
      }
    };
  }, [name, from, attempt]);

  return address;
}
