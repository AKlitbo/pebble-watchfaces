// @vitest-environment jsdom
/**
 * Specs for the layoutBuilder Clay component, driven end to end.
 *
 * The pieces carry their own unit specs, but the user flows only exist once
 * everything is wired together inside the assembled component: a LAYOUT wire
 * string in, the grid and palette rendered, the preset buttons,
 * import/export, and the pointer driven drag and drop. These specs mount the
 * generated layout-component.g.js the way Clay does and drive it the way a
 * user would.
 *
 * jsdom reports every element rect as zeros, so drop targets always resolve
 * to the top left cell. Placement is exercised there and the geometry rules
 * get their own unit specs.
 */

import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import component from '../layout-component.g.js';
import { mount } from '../../../../../paf/ts/clay/builder/ts/testing/harness';
import { moduleOptionsFixture } from '../../../../../core/pkjs/clay/builder/ts/testing/fixtures';

/** Mounts the layout builder with the shared module fixture and no thumbnails. */
function mountLayout() {
  const mounted = mount(component, { moduleOptions: moduleOptionsFixture, moduleThumbnails: {} });

  mounted.ctx.initialize();
  return mounted;
}

/**
 * The hidden stores the config page renders beside the builder.
 *
 * The library keeps every layout, and the night and quiet ones carry whichever is assigned to
 * them. They are separate inputs because a single .pf-hidden-store lookup would keep finding the first.
 */
function mountStores(): Record<'library' | 'night' | 'quiet' | 'theme' | 'nightTheme' | 'quietTheme', HTMLInputElement> {
  function input(extra: string): HTMLInputElement {
    const element = document.createElement('input');

    element.type = 'hidden';
    element.className = 'pf-hidden-store ' + extra;
    document.body.appendChild(element);
    return element;
  }

  return {
    library: input('gl-library'),
    night: input('gl-night'),
    quiet: input('gl-quiet'),
    theme: input('gl-theme'),
    nightTheme: input('gl-night-theme'),
    quietTheme: input('gl-quiet-theme'),
  };
}

/** A pointer style event jsdom can dispatch (MouseEvent carries the client coords). */
function pointer(type: string, clientX: number, clientY: number): MouseEvent {
  return new MouseEvent(type, { clientX: clientX, clientY: clientY, bubbles: true });
}

/** Clicks the palette's group tab with this name. */
function pickGroup(root: HTMLElement, name: string): void {
  root.querySelector<HTMLElement>('.pf-palette-group[title="' + name + '"]').click();
}

/** Clicks a saved layout's row, which opens it on the grid. */
function openRow(root: HTMLElement, row: number): void {
  root.querySelectorAll<HTMLElement>('.lb-row-main')[row].click();
}

/** Picks an option in one of the list's pickers. */
function pick(root: HTMLElement, selector: string, value: string): void {
  const select = root.querySelector<HTMLSelectElement>(selector);

  select.value = value;
  select.dispatchEvent(new Event('change'));
}

beforeEach(() => {
  document.body.innerHTML = '';
});

afterEach(() => {
  vi.useRealTimers();
});

describe('LAYOUT wire string round trip', () => {
  /** A drifted serializer would hand the watch a layout it cannot parse back. */
  test('set then get returns the blocks sorted by row then column', () => {
    const { ctx } = mountLayout();

    ctx.set('1,2,0,4,1;2,0,0,2,2');
    const result = ctx.get();

    expect(result).toBe('2,0,0,2,2;1,2,0,4,1');
  });

  /** Out of range rows or columns from an edited import would draw blocks off the watch screen. */
  test('clamps a block outside the grid back inside', () => {
    const { ctx } = mountLayout();

    ctx.set('2,9,3,2,1');
    const result = ctx.get();

    expect(result).toBe('2,4,2,2,1');
  });

  /** A full width block starting mid row would overlap its neighbour on the watch. */
  test('forces a 4 wide block to column 0 and clamps its row', () => {
    const { ctx } = mountLayout();

    ctx.set('49,4,2,4,2');
    const result = ctx.get();

    expect(result).toBe('49,3,0,4,2');
  });

  /** A negative row from a hand edited import would crash the render loop. */
  test('clamps a negative row to 0', () => {
    const { ctx } = mountLayout();

    ctx.set('2,-1,0,2,1');
    const result = ctx.get();

    expect(result).toBe('2,0,0,2,1');
  });

  /** Junk pasted into import must not wipe the valid blocks around it. */
  test('skips junk segments and module 0 but keeps the good blocks', () => {
    const { ctx } = mountLayout();

    ctx.set('banana;;0,0,0,2,1;2,0,0,2,1;3,1');
    const result = ctx.get();

    expect(result).toBe('2,0,0,2,1');
  });
});

describe('preset buttons', () => {
  const goldens = {
    default: '2,0,0,2,2;12,0,2,2,1;13,1,2,2,1;1,2,0,4,1;3,3,0,2,2;6,3,2,2,2',
    1: '2,0,0,2,1;18,0,2,2,1;5,1,0,2,2;6,1,2,2,2;9,3,0,2,2;7,3,2,2,2',
    2: '17,0,0,2,1;28,0,2,2,2;18,1,0,2,1;25,2,0,4,1;22,3,0,2,1;21,3,2,2,1;11,4,0,2,1;23,4,2,2,1',
    3: '3,0,0,2,2;12,0,2,2,1;10,1,2,2,1;1,2,0,4,1;6,3,0,2,1;11,3,2,2,1;5,4,0,2,1;13,4,2,2,1',
    4: '2,0,0,2,1;5,0,2,2,1;1,1,0,4,1;9,2,0,2,1;6,2,2,2,1;8,3,0,2,2;28,3,2,2,2',
    5: '52,0,0,2,1;17,0,2,2,1;18,1,0,2,1;19,1,2,2,1;3,2,0,2,2;28,2,2,2,2;6,4,0,2,1;5,4,2,2,1',
  };

  Object.keys(goldens).forEach((presetId) => {
    /** A drifted preset would hand new users a broken starter layout with one tap. */
    test(`the "${presetId}" preset serializes to its golden string`, () => {
      const { ctx, root } = mountLayout();

      root.querySelector<HTMLElement>(`.lb-preset[data-preset="${presetId}"]`).click();
      const result = ctx.get();

      expect(result).toBe(goldens[presetId]);
    });
  });
});

describe('actions bar', () => {
  /**
   * A broken Clear would leave stale blocks the user cannot get rid of.
   *
   * It has to come out as the marker rather than an empty string: the watch discards an empty
   * cstring instead of storing it, so '' would leave the old layout in place forever.
   */
  test('Clear empties the layout to the sentinel', () => {
    const { ctx, root } = mountLayout();

    ctx.set('2,0,0,2,1;3,0,2,2,1');

    root.querySelector<HTMLElement>('.lb-btn-clear').click();
    const result = ctx.get();

    expect(result).toBe('0');
  });

  /** A dead import path would strand users who share layouts as text. */
  test('Import/Export applies a pasted layout string and closes the panel', () => {
    const { ctx, root } = mountLayout();

    ctx.set('2,0,0,2,1');

    root.querySelector<HTMLElement>('.lb-btn-io').click();
    const textarea = document.querySelector<HTMLTextAreaElement>('.lb-io-textarea');

    expect(textarea.value).toBe('2,0,0,2,1');
    textarea.value = '3,1,2,2,1';
    document.querySelector<HTMLElement>('.lb-io-btn.primary').click();
    const result = ctx.get();

    expect(result).toBe('3,1,2,2,1');
    expect(document.querySelector<HTMLElement>('.lb-panel')).toBeNull();
  });

  /**
   * Text with no panels in it, such as a colours string pasted into the wrong box, reads as an empty
   * layout. Applying it would wipe the grid, so the popup stays open and says why.
   */
  test('Import/Export refuses text with no panels in it and leaves the layout alone', () => {
    const { ctx, root } = mountLayout();

    ctx.set('2,0,0,2,1');

    root.querySelector<HTMLElement>('.lb-btn-io').click();
    document.querySelector<HTMLTextAreaElement>('.lb-io-textarea').value = '~3Cw...|CB.';
    document.querySelector<HTMLElement>('.lb-io-btn.primary').click();
    const result = ctx.get();

    expect(result).toBe('2,0,0,2,1');
    expect(document.querySelector<HTMLElement>('.lb-panel')).not.toBeNull();
    expect(document.querySelector<HTMLElement>('.lb-io-note')).not.toBeNull();
  });

  /** One tap on Clear or a preset replaces the whole grid, so Undo is the way back from a mis-tap. */
  test('Undo puts back the layout from before Clear', () => {
    const { ctx, root } = mountLayout();

    ctx.set('2,0,0,2,1;3,0,2,2,1');
    root.querySelector<HTMLElement>('.lb-btn-clear').click();

    root.querySelector<HTMLElement>('.lb-btn-undo').click();
    const result = ctx.get();

    expect(result).toBe('2,0,0,2,1;3,0,2,2,1');
  });

  /** A drag that puts the panel back changed nothing, so Undo has to stay on through it. */
  test('Undo stays on through a drag that changes nothing', () => {
    const { root } = mountLayout();
    const undo = root.querySelector<HTMLButtonElement>('.lb-btn-undo');

    root.querySelector<HTMLElement>('.lb-preset[data-preset="1"]').click();

    // lift a block, carry it off and back over the panel beside it, and let go where it does not fit
    root.querySelectorAll<HTMLElement>('.lb-block')[1].dispatchEvent(pointer('pointerdown', 5, 5));
    document.dispatchEvent(pointer('pointermove', 100, 100));
    document.dispatchEvent(pointer('pointermove', 6, 6));
    document.dispatchEvent(pointer('pointerup', 5, 5));

    expect(undo.disabled).toBe(false);
  });

  /** Undo steps back over the replace just made, so an edit after it has to turn it off. */
  test('Undo turns off again after the next edit', () => {
    const { ctx, root } = mountLayout();
    const undo = root.querySelector<HTMLButtonElement>('.lb-btn-undo');

    root.querySelector<HTMLElement>('.lb-preset[data-preset="1"]').click();
    const afterPreset = undo.disabled;

    ctx.set('2,0,0,2,1');

    expect(afterPreset).toBe(false);
    expect(undo.disabled).toBe(true);
  });
});

describe('drag and drop', () => {
  /** If a palette drop stops landing, no module can ever be placed. */
  test('dragging a palette module onto the grid places it', () => {
    const { ctx, root } = mountLayout();

    const batteryItem = root.querySelector<HTMLElement>('.pf-palette-tile[data-value="2"]');

    batteryItem.dispatchEvent(pointer('pointerdown', 5, 5));
    document.dispatchEvent(pointer('pointermove', 6, 6));
    document.dispatchEvent(pointer('pointerup', 5, 5));
    const result = ctx.get();

    expect(result).toBe('2,0,0,2,1');
    expect(batteryItem.classList.contains('placed')).toBe(true);
    expect(document.querySelector<HTMLElement>('.lb-ghost')).toBeNull();
  });

  /**
   * The real page opens each size on one group, so a drop has to work from a filtered list. The
   * dimming has to come back after a group switch too, or the same panel could be placed twice.
   */
  test('a panel dragged from a picked group places it and stays dimmed after switching back', () => {
    const groups: Record<string, string> = { Battery: 'Status', Weather: 'Weather', Steps: 'Health' };
    const grouped = moduleOptionsFixture.map((option) => ({ ...option, group: groups[option.label] }));
    const mounted = mount(component, { moduleOptions: grouped, moduleThumbnails: {} });

    mounted.ctx.initialize();
    pickGroup(mounted.root, 'Status');

    mounted.root.querySelector<HTMLElement>('.pf-palette-tile[data-value="2"]').dispatchEvent(pointer('pointerdown', 5, 5));
    document.dispatchEvent(pointer('pointermove', 6, 6));
    document.dispatchEvent(pointer('pointerup', 5, 5));
    pickGroup(mounted.root, 'Weather');
    pickGroup(mounted.root, 'Status');
    const result = mounted.ctx.get();

    expect(result).toBe('2,0,0,2,1');
    expect(mounted.root.querySelector<HTMLElement>('.pf-palette-tile[data-value="2"]').classList.contains('placed')).toBe(true);
  });

  /** If dragging off grid stops removing, the only way to clear one block is Clear all. */
  test('dragging a placed block off the grid removes it', () => {
    const { ctx, root } = mountLayout();

    ctx.set('2,0,0,2,1');

    const block = root.querySelector<HTMLElement>('.lb-block');

    block.dispatchEvent(pointer('pointerdown', 5, 5));
    document.dispatchEvent(pointer('pointermove', 100, 100));
    document.dispatchEvent(pointer('pointerup', 500, 500));
    const result = ctx.get();

    expect(result).toBe('0');
    expect(document.querySelector<HTMLElement>('.lb-ghost')).toBeNull();
  });

  /** A tap that never moved must not turn a later pointer move into a phantom drag. */
  test('a tap on a block without dragging leaves the layout alone', () => {
    const { ctx, root } = mountLayout();

    ctx.set('2,0,0,2,1');

    const block = root.querySelector<HTMLElement>('.lb-block');

    block.dispatchEvent(pointer('pointerdown', 5, 5));
    document.dispatchEvent(pointer('pointerup', 5, 5));
    document.dispatchEvent(pointer('pointermove', 100, 100));
    const result = ctx.get();

    expect(result).toBe('2,0,0,2,1');
    expect(document.querySelector<HTMLElement>('.lb-ghost')).toBeNull();
  });

  /**
   * A move that lands on another panel missed. Removing the panel there would lose it to a slightly
   * wrong drop on a phone, so only a drop off the grid deletes.
   */
  test('a placed block let go where it does not fit goes back where it was', () => {
    const { ctx, root } = mountLayout();

    ctx.set('2,0,0,2,1;3,0,2,2,1');

    // lift the second block, carry it off the grid and back onto the first one, then let go
    root.querySelectorAll<HTMLElement>('.lb-block')[1].dispatchEvent(pointer('pointerdown', 5, 5));
    document.dispatchEvent(pointer('pointermove', 100, 100));
    document.dispatchEvent(pointer('pointermove', 6, 6));
    document.dispatchEvent(pointer('pointerup', 5, 5));
    const result = ctx.get();

    expect(result).toBe('2,0,0,2,1;3,0,2,2,1');
  });

  /** The webview taking the touch to scroll mid move never let the block go, so it has to come back. */
  test('a placed block whose drag is cancelled goes back where it was', () => {
    const { ctx, root } = mountLayout();

    ctx.set('2,0,0,2,1');

    root.querySelector<HTMLElement>('.lb-block').dispatchEvent(pointer('pointerdown', 5, 5));
    document.dispatchEvent(pointer('pointermove', 100, 100));
    document.dispatchEvent(pointer('pointercancel', 100, 100));
    const result = ctx.get();

    expect(result).toBe('2,0,0,2,1');
    expect(document.querySelector<HTMLElement>('.lb-ghost')).toBeNull();
  });

  /** A cancelled drag that leaks its ghost leaves a block floating over the page forever. */
  test('pointercancel cleans up the ghost and places nothing', () => {
    const { ctx, root } = mountLayout();

    root.querySelector<HTMLElement>('.pf-palette-tile[data-value="2"]').dispatchEvent(pointer('pointerdown', 5, 5));
    document.dispatchEvent(pointer('pointercancel', 5, 5));
    document.dispatchEvent(pointer('pointerup', 5, 5));
    const result = ctx.get();

    expect(result).toBe('0');
    expect(document.querySelector<HTMLElement>('.lb-ghost')).toBeNull();
  });
});

/** Three saved layouts, the first by day, with nothing on the night and Quiet Time jobs. */
const SAVED = { layouts: ['2,0,0,2,1', '3,0,0,2,1', '6,0,0,2,1'], names: ['', 'Evening'], themes: [1, 0, 3], day: 0, night: -1, quiet: -1 };

describe('the layout library', () => {
  /** Mounts the stores holding a library, then the builder, the way a returning wearer's page opens. */
  function mountSaved(saved: object = SAVED) {
    const stores = mountStores();

    stores.library.value = JSON.stringify(saved);
    const mounted = mountLayout();

    mounted.ctx.set('2,0,0,2,1');
    return { ...mounted, stores };
  }

  /** The library as the page would save it. */
  function kept(stores: { library: HTMLInputElement }) {
    return JSON.parse(stores.library.value);
  }

  /**
   * The rule the whole feature rests on.
   *
   * The grid shows whichever layout is being edited, but LAYOUT must always carry the one assigned to day.
   * Publishing whatever happens to be on screen would ship the wrong layout to the watch the
   * moment somebody opened their night one to edit it.
   */
  test('LAYOUT stays the day layout while another one is being edited', () => {
    const { ctx, root, stores } = mountSaved();

    openRow(root, 1);
    root.querySelector<HTMLElement>('.lb-btn-clear').click();

    expect(ctx.get()).toBe('2,0,0,2,1');
    expect(kept(stores).layouts[1]).toBe('0');
  });

  /** Opening another layout has to bank the grid first, or every edit is lost the moment you look at another. */
  test('keeps an edit when another layout is opened', () => {
    const { root, stores } = mountSaved();

    openRow(root, 1);
    root.querySelector<HTMLElement>('.lb-preset[data-preset="1"]').click();
    const edited = kept(stores).layouts[1];

    openRow(root, 2);
    openRow(root, 1);
    const result = kept(stores).layouts;

    expect(edited).not.toBe('3,0,0,2,1');
    expect(result.slice(0, 3)).toEqual(['2,0,0,2,1', edited, '6,0,0,2,1']);
  });

  /** The two alternate jobs must not share a store, or the watch would show one layout for both. */
  test('night and Quiet Time publish their own layout and theme', () => {
    const { root, stores } = mountSaved();

    pick(root, '.lb-role-night', '1');
    pick(root, '.lb-role-quiet', '2');

    expect([stores.night.value, stores.nightTheme.value]).toEqual(['3,0,0,2,1', '0']);
    expect([stores.quiet.value, stores.quietTheme.value]).toEqual(['6,0,0,2,1', '3']);
  });

  /** Clearing the job has to turn it off on the watch rather than leave a stale layout behind. */
  test('setting night back to None empties its store and drops its theme', () => {
    const { root, stores } = mountSaved({ ...SAVED, night: 1 });

    pick(root, '.lb-role-night', '-1');

    expect([stores.night.value, stores.nightTheme.value]).toEqual(['0', '31']);
    expect(kept(stores).night).toBe(-1);
  });

  /** The theme belongs to the layout being edited, so picking one for the night must not repaint the day. */
  test('a theme goes to the layout that is open', () => {
    const { root, stores } = mountSaved({ ...SAVED, night: 1 });

    openRow(root, 1);
    pick(root, '.lb-theme-pick', '2');

    expect([stores.theme.value, stores.nightTheme.value]).toEqual(['1', '2']);
  });

  /** The day layout's theme is the one the whole face wears by day, so moving the job has to move it. */
  test('giving the day job to another layout sends its theme', () => {
    const { ctx, root, stores } = mountSaved();

    pick(root, '.lb-role-day', '2');

    expect(ctx.get()).toBe('6,0,0,2,1');
    expect(stores.theme.value).toBe('3');
  });

  /** A phone that lost its settings holds only what the watch wears, and publishing over it would clear the night. */
  test('an empty library takes on what the watch wears', () => {
    const stores = mountStores();

    stores.night.value = '8,0,0,2,2';
    stores.nightTheme.value = '0';
    stores.theme.value = '1';
    const { ctx } = mountLayout();

    ctx.set('2,0,0,2,1');

    expect(stores.night.value).toBe('8,0,0,2,2');
    expect(kept(stores)).toMatchObject({ day: 0, night: 1 });
  });

  /** Removing takes two taps, since there is no way back from a mis-tap. */
  test('Remove empties the layout on the second tap and opens the day one', () => {
    const { root, stores } = mountSaved({ ...SAVED, night: 1 });

    openRow(root, 1);
    root.querySelectorAll<HTMLElement>('.lb-row-more')[1].click();
    root.querySelector<HTMLElement>('.lb-btn-remove').click();
    const afterOne = kept(stores).layouts[1];

    root.querySelector<HTMLElement>('.lb-btn-remove').click();

    expect(afterOne).toBe('3,0,0,2,1');
    expect(kept(stores).layouts.slice(0, 3)).toEqual(['2,0,0,2,1', '0', '6,0,0,2,1']);
    expect(stores.night.value).toBe('0');
  });

  /** A copy that shared the old place would edit both layouts at once. */
  test('Copy puts the layout and its theme in a free place and opens it', () => {
    const { root, stores } = mountSaved();

    root.querySelectorAll<HTMLElement>('.lb-row-more')[1].click();
    root.querySelector<HTMLElement>('.lb-row-tools .lb-btn').click();
    root.querySelector<HTMLElement>('.lb-btn-clear').click();

    expect(kept(stores).layouts).toEqual(['2,0,0,2,1', '3,0,0,2,1', '6,0,0,2,1', '0', '0']);
    expect(kept(stores).names[3]).toBe('Evening Copy');
    expect(kept(stores).themes[3]).toBe(0);
  });

  /** A name only drawn on its row would leave the job pickers offering a layout by its old one. */
  test('a new name is saved and reaches the pickers', () => {
    const { root, stores } = mountSaved();

    root.querySelectorAll<HTMLElement>('.lb-row-more')[0].click();
    const name = root.querySelector<HTMLInputElement>('.lb-row-rename');

    name.value = 'Everyday';
    name.dispatchEvent(new Event('change'));

    expect(kept(stores).names[0]).toBe('Everyday');
    expect(root.querySelector('.lb-role-night option[value="0"]').textContent).toBe('Everyday');
  });

  /** Clay's form saves the page and closes it on Enter, which a phone keyboard sends for Done. */
  test('Enter in the name box does not submit the page', () => {
    const { root } = mountSaved();

    root.querySelectorAll<HTMLElement>('.lb-row-more')[0].click();
    const press = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });

    root.querySelector<HTMLInputElement>('.lb-row-rename').dispatchEvent(press);

    expect(press.defaultPrevented).toBe(true);
  });

  /**
   * A Night layout does nothing while Swap Day & Night Layouts is Never. That select sits below the
   * grid, so without the note a wearer picks a Night layout, saves, and never sees it.
   */
  test('warns about the Night layout while the swap is off', () => {
    vi.useFakeTimers();
    const swap = document.createElement('select');

    swap.setAttribute('data-night-mode', '');
    swap.innerHTML = '<option value="0">Never</option><option value="1">At Sunset &amp; Sunrise</option>';
    const { root } = mountSaved();

    document.body.appendChild(swap); // Clay builds the swap after the builder
    vi.runAllTimers(); // the deferred lookup that finds it
    const note = root.querySelector<HTMLElement>('.lb-night-note');

    pick(root, '.lb-role-night', '1');
    const shownWhileNever = !note.hidden;

    swap.value = '1';
    swap.dispatchEvent(new Event('change'));

    expect(shownWhileNever).toBe(true);
    expect(note.hidden).toBe(true);
  });

  /** Without a store the page must still work, since Clay may render it after the builder. */
  test('builds with no stores on the page at all', () => {
    const { ctx } = mountLayout();

    ctx.set('2,0,0,2,1');

    expect(ctx.get()).toBe('2,0,0,2,1');
  });

  /**
   * The ordering trap, and the most expensive bug the feature can have.
   *
   * Clay builds page items one at a time and only attaches each after setting it, so the builder
   * can run before the stores beside it exist. Reading nothing is survivable. Writing that nothing
   * back is not: it replaces every saved layout with a blank, silently, on the first edit.
   */
  test('does not blank a saved library it was built too early to read', () => {
    const { root } = mountLayout(); // no stores yet, exactly as Clay would have it
    const stores = mountStores();

    stores.library.value = JSON.stringify(SAVED);
    root.querySelector<HTMLElement>('.lb-row-add').click();

    expect(kept(stores)).toEqual(SAVED);
  });

  /**
   * And once the store does turn up, its layouts are the ones being edited, with every job. The day layout is
   * the third one here, and opening it in the first one's place would save it over that one.
   */
  test('picks up a library that arrives after it was built', () => {
    vi.useFakeTimers();
    mountLayout();
    const stores = mountStores();

    stores.library.value = JSON.stringify({ ...SAVED, day: 2, night: 1, quiet: 0 });
    vi.runAllTimers(); // the deferred re-read

    expect(kept(stores).layouts.slice(0, 3)).toEqual(SAVED.layouts);
    expect(kept(stores)).toMatchObject({ day: 2, night: 1, quiet: 0 });
  });
});

describe('on a round watch', () => {
  const roundPanels = { image: 'data:image/webp;base64,AA', width: 520, height: 400, at: { 'Battery': { '2x2': '260,20' } } };

  /** Mounts the builder with round pictures for one panel. */
  function mountRound() {
    const mounted = mount(component, { moduleOptions: moduleOptionsFixture, moduleThumbnails: {}, roundPanels: roundPanels });

    mounted.ctx.initialize();
    return mounted;
  }

  /** A wrong offset shows the panel as it looks in another spot, with the ring on the wrong side. */
  test('draws a placed panel from its own spot in the pictures', () => {
    const { ctx, root } = mountRound();

    ctx.set('2,3,2,2,2');
    const result = root.querySelector<HTMLElement>('.lb-block').style.backgroundPosition;

    expect(root.classList.contains('lb-round')).toBe(true);
    expect(result).toBe('-392px -298px');
  });

  /** The square watch's starters place the heart rate, which would leave a hole on a watch with no sensor. */
  test('the preset buttons load the round layouts', () => {
    const { ctx, root } = mountRound();

    root.querySelector<HTMLElement>('.lb-preset[data-preset="1"]').click();
    const result = ctx.get();

    expect(result).toBe('6,0,0,2,2;7,0,2,2,2;1,2,0,4,1;9,3,0,2,2;8,3,2,2,2');
  });

  /** A heart panel saved from a Pebble Time 2 has no round picture, and must still show so it can be dragged off. */
  test('names a panel it has no picture of', () => {
    const { ctx, root } = mountRound();

    ctx.set('3,0,0,2,2');
    const result = root.querySelector('.lb-block .lb-name');

    expect(result).not.toBeNull();
  });
});
