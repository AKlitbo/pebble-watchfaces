/**
 * Specs for the value font's blank edges.
 *
 * The table is written once into the core, while each face carries its own copy of the font. The stale check
 * reads every face's copy, so a font changed in one face without a rerun, or changed in only one of them,
 * fails here rather than leaving a reading a pixel off on the watch.
 */

import { describe, test, expect } from 'vitest';
import fs from 'node:fs';
import { listFaceNames } from '../../../paf/tools/shared/faces.ts';
import { OUT, buildHeader, fontPath } from './generate-value-sides';

describe('generated files are current', () => {
  /** A stale table lines each reading up by edges the font no longer has. */
  test.each(listFaceNames())("value_sides.g.h matches %s's value font", (face) => {
    const result = buildHeader(fontPath(face));

    expect(result).toBe(fs.readFileSync(OUT, 'utf8'));
  });
});
