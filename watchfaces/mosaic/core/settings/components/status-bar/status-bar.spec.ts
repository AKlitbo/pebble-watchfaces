/**
 * Specs for the top bar's words.
 *
 * The layout pill is the only place on Build that says which layout is open and what it does on the
 * watch, so a wrong job there sends the wearer to edit the night layout thinking it is the day one. The
 * save words have one rule worth pinning, that a refused save outranks the saver's own state. Undo and Redo
 * have to rest while the plugin editor is open, since its draft is not in the history.
 */

import { describe, expect, test } from 'vitest';
import { ROLE_NONE } from '../../layout/library';
import { makeReducer, startState } from '../../store/store';
import { face } from '../../../../gridlock/src/settings/main';
import { newEditId } from '../plugin-editor/plugin-editor.ts';
import { historyButtons, pillLabel, saveWords } from './status-bar.ts';
import { emptyDoc } from '../../testing/fixtures';

describe('pillLabel', () => {
  /** A layout the wearer never named reads by its number, as the Clay page names it. */
  test('names an unnamed spare layout by its number with no jobs', () => {
    const doc = emptyDoc();

    const result = pillLabel(doc, 1);

    expect(result).toEqual({ name: 'Layout 2', roles: '' });
  });

  /** One layout can be day and night at once, and the pill has to say both. */
  test('lists every job the layout does', () => {
    const doc = { ...emptyDoc(), night: 0 };

    doc.layouts[0] = { ...doc.layouts[0], name: 'Workday' };

    const result = pillLabel(doc, 0);

    expect(result).toEqual({ name: 'Workday', roles: 'Day, Night' });
  });

  /** Night switched off is ROLE_NONE, which must not read as a job on any layout. */
  test('gives no job for a role that is switched off', () => {
    const doc = { ...emptyDoc(), day: 3, night: ROLE_NONE, quiet: 3 };

    const result = pillLabel(doc, 3);

    expect(result.roles).toBe('Day, Quiet');
  });
});

describe('saveWords', () => {
  /** The saver goes on saving the rest, so a refused save that read Synced would hide that the layouts never reached the watch. */
  test('shows Not Saved over a save that went through', () => {
    const result = saveWords('saved', 'Too many readings to save.');

    expect([result.text, result.tone]).toEqual(['Not Saved', 'danger']);
  });

  /** A failed save waits to try again, and the wearer should see that rather than Synced. */
  test('shows Offline while a save waits to go again', () => {
    const result = saveWords('offline', null);

    expect([result.text, result.tone]).toEqual(['Offline', 'warning']);
  });
});

describe('historyButtons', () => {
  const reduce = makeReducer(face);

  /** An undo under an open editor changed the Doc behind the draft, which Done then saved over without a word. */
  test('rests Undo and Redo while the plugin editor is open', () => {
    const changed = reduce(startState(emptyDoc()), { type: 'change', change: { type: 'rename', layout: 0, name: 'Work' } });
    const undone = reduce(reduce(changed, { type: 'change', change: { type: 'rename', layout: 0, name: 'Home' } }), { type: 'undo' });
    const editing = reduce(undone, { type: 'edit', id: newEditId('1x2') });

    const result = [historyButtons(undone), historyButtons(editing)];

    expect(result).toEqual([
      { canUndo: true, canRedo: true },
      { canUndo: false, canRedo: false },
    ]);
  });
});
