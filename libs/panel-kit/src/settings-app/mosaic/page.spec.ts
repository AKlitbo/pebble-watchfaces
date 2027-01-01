/**
 * Specs for reading panel-kit's folded pages.
 *
 * Every row type both faces' pages use has to be one the app draws, or the row vanishes from the page.
 */

import { describe, expect, test } from 'vitest';
import gridlock from '../../../../../watchfaces/gridlock/src/pkjs/config';
import sidereel from '../../../../../watchfaces/sidereel/src/pkjs/config';
import type { ClayConfigItem } from '../../../paf/ts/clay/types';
import { readPage } from '../../../paf/plugins/settings/app/rows/page';
import { KEPT_TYPES } from './sections';

describe('readPage', () => {
  /** A row type the app cannot draw would vanish from the page, so both faces' pages must use only types it draws. */
  test.each([
    ['gridlock', gridlock],
    ['sidereel', sidereel],
  ])('%s uses only rows the app draws', (_, config) => {
    const result = readPage(config as ClayConfigItem[], 'emery', KEPT_TYPES).unknown;

    expect(result).toEqual([]);
  });
});
