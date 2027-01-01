/**
 * Specs for the shot walk's file server, which hands the built dev pages to Chromium.
 *
 * It listens on this machine only, but a path that climbs out of the served folder would still read any file the
 * user can, so the guard that turns one away is worth pinning.
 */

import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { servedFile } from './shots.ts';

const ROOT = path.resolve('/served/pages');

describe('servedFile', () => {
  /** The ordinary case: a page under the folder is handed over from inside it. */
  test('finds a page under the folder', () => {
    const result = servedFile(ROOT, '/gridlock/index.html?platform=gabbro');

    expect(result).toBe(path.join(ROOT, 'gridlock', 'index.html'));
  });

  /** A climb out of the folder would hand over any file on the machine. */
  test.each(['/../secret.txt', '/gridlock/../../secret.txt', '/%2e%2e/secret.txt', '/..%2fsecret.txt'])('turns away %s', (url) => {
    const result = servedFile(ROOT, url);

    expect(result).toBe(403);
  });

  /** A broken escape would throw inside the server and take the walk down with it. */
  test('answers 400 for a bad escape', () => {
    const result = servedFile(ROOT, '/%E0%A4%A');

    expect(result).toBe(400);
  });
});
