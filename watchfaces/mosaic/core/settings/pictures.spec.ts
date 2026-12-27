// @vitest-environment jsdom
/**
 * Specs for where the panel pictures come from.
 *
 * On a phone each picture comes over the settings page bridge, a few chunks at a time, and the palette
 * draws dozens of tiles at once. What is worth pinning is that the page asks for each picture once
 * however many tiles show it, and that one which failed is asked for again rather than left blank.
 */

import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { PICTURE_RETRIES, PICTURE_RETRY_MS, setPictureSource, usePicture } from './pictures';

/** Draws one img per name, each through usePicture. */
function Tiles({ names }: { names: string[] }) {
  return h(
    'div',
    null,
    names.map((name, index) => h(Tile, { key: index, name }))
  );
}

function Tile({ name }: { name: string }) {
  return h('img', { src: usePicture(name) });
}

afterEach(() => {
  setPictureSource(null);
});

describe('usePicture', () => {
  /** Every tile asking the phone for its own copy would send the same picture over the bridge once per tile. */
  test('asks the phone once for a picture many tiles show', async () => {
    const asked: string[] = [];

    setPictureSource((name) => {
      asked.push(name);
      return Promise.resolve('data:image/png;base64,AA');
    });
    const root = document.createElement('div');

    await act(async () => {
      render(h(Tiles, { names: ['thumbs/clock.png', 'thumbs/clock.png', 'thumbs/clock.png'] }), root);
    });

    const result = asked;

    expect(result).toEqual(['thumbs/clock.png']);
  });

  /** A picture that failed once, such as while the phone code was busy, would otherwise stay blank while its tile shows. */
  test('asks again for a picture that failed while its tile stays on the page', async () => {
    vi.useFakeTimers();
    let tries = 0;

    setPictureSource(() => {
      tries++;
      return tries === 1 ? Promise.reject(new Error('busy')) : Promise.resolve('data:image/png;base64,AA');
    });
    const root = document.createElement('div');

    await act(async () => {
      render(h(Tiles, { names: ['thumbs/clock.png'] }), root);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(PICTURE_RETRY_MS);
    });
    // the second ask runs from the effect the retry draws, and its answer lands a few turns later
    await act(async () => {
      for (let turn = 0; turn < 5; turn++) {
        await Promise.resolve();
      }
    });

    const result = root.querySelector('img')?.getAttribute('src');

    vi.useRealTimers();
    expect(result).toBe('data:image/png;base64,AA');
  });

  /** A tile that spent its retries on one picture and then switched, as on a theme change, would leave the new one blank after a single miss. */
  test('starts the retries over when a tile switches picture', async () => {
    vi.useFakeTimers();
    let monoTries = 0;

    setPictureSource((name) => {
      if (name === 'thumbs/mono.png') {
        monoTries++;
        return monoTries === 1 ? Promise.reject(new Error('busy')) : Promise.resolve('data:image/png;base64,BB');
      }

      return Promise.reject(new Error('busy'));
    });
    const root = document.createElement('div');

    await act(async () => {
      render(h(Tile, { name: 'thumbs/clock.png' }), root);
    });

    for (let retry = 0; retry < PICTURE_RETRIES; retry++) {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(PICTURE_RETRY_MS);
      });
    }

    await act(async () => {
      render(h(Tile, { name: 'thumbs/mono.png' }), root);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(PICTURE_RETRY_MS);
    });
    await act(async () => {
      for (let turn = 0; turn < 5; turn++) {
        await Promise.resolve();
      }
    });

    const result = root.querySelector('img')?.getAttribute('src');

    vi.useRealTimers();
    expect(result).toBe('data:image/png;base64,BB');
  });

  /** A tile that spent its retries on a picture, showed another that loaded, then went back would leave the first blank after a single miss. */
  test('starts the retries over when a tile goes back to a picture it gave up on', async () => {
    vi.useFakeTimers();
    let clockTries = 0;

    setPictureSource((name) => {
      if (name === 'thumbs/mono.png') {
        return Promise.resolve('data:image/png;base64,BB');
      }

      clockTries++;
      return clockTries === PICTURE_RETRIES + 2 ? Promise.resolve('data:image/png;base64,AA') : Promise.reject(new Error('busy'));
    });
    const root = document.createElement('div');

    await act(async () => {
      render(h(Tile, { name: 'thumbs/clock.png' }), root);
    });

    for (let retry = 0; retry < PICTURE_RETRIES; retry++) {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(PICTURE_RETRY_MS);
      });
    }

    await act(async () => {
      render(h(Tile, { name: 'thumbs/mono.png' }), root);
    });
    await act(async () => {
      render(h(Tile, { name: 'thumbs/clock.png' }), root);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(PICTURE_RETRY_MS);
    });
    await act(async () => {
      for (let turn = 0; turn < 5; turn++) {
        await Promise.resolve();
      }
    });

    const result = root.querySelector('img')?.getAttribute('src');

    vi.useRealTimers();
    expect(result).toBe('data:image/png;base64,AA');
  });
});
