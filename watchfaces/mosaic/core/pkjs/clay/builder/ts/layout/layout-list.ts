/**
 * The list of saved layouts over the grid: a row each with its picture, name, theme, and jobs, then which one
 * the watch shows by day, at night, and during Quiet Time, then the theme of the one open for editing.
 *
 * Tapping a row opens that layout on the grid, and every edit is kept as it is made, so there is nothing to
 * save. The dots on a row open its name, Copy, and Remove under it.
 *
 * This is a Clay builder piece. esbuild bundles it into the component's initialize, which runs in the config
 * webview, so it sticks to browser APIs.
 */

import { cleanName, freePlace, inUse, LAYOUT_COUNT, nameOf, NAME_MAX, removeLayout, ROLE_NONE, THEMES } from './library';
import type { LayoutLibrary, LayoutRole } from './library';
import { CALLOUT_BADGE, CALLOUT_BOX } from '../../../../../../paf/ts/clay/callout-style';

/** How the list reaches the builder around it. */
export interface ListOpts {
  /** The wire string for whatever is on the grid right now. */
  getCurrent: () => string;
  /** Draws a layout's picture into an element. */
  drawPicture: (host: HTMLElement, layout: string) => void;
  /** Puts the open layout on the grid, after the list has moved to another one. */
  onOpen: () => void;
  /** Called after a job or a theme changes, so the builder can publish every layout the watch shows. */
  onChange: () => void;
}

/** What the builder gets back: the one place that knows which layout is being edited. */
export interface LayoutList {
  /** Which layout the grid is editing. */
  selected: () => number;
  /** Opens the day layout and draws the whole list, at the start and after the library changed underneath. */
  openDay: () => void;
  /** Draws the open layout's picture again, after an edit on the grid. */
  redrawOpen: () => void;
}

/** A row like Clay's own selects, its name on the left and the pick on the right with the arrow. */
interface PickRow {
  row: HTMLElement;
  fill: (options: Array<{ value: number; name: string }>, chosen: number) => void;
}

function button(className: string, text: string, onClick: () => void): HTMLButtonElement {
  const el = document.createElement('button');

  el.type = 'button';
  el.className = className;
  el.textContent = text;
  el.addEventListener('click', onClick);
  return el;
}

function pickRow(name: string, className: string, onPick: (value: number) => void): PickRow {
  const row = document.createElement('div');
  const label = document.createElement('label');
  const caption = document.createElement('span');
  const value = document.createElement('span');
  const select = document.createElement('select');

  row.className = 'component component-select lb-pick';
  label.className = 'tap-highlight';
  caption.className = 'label';
  caption.textContent = name;
  value.className = 'value';
  select.className = className;

  label.appendChild(caption);
  label.appendChild(value);
  label.appendChild(select);
  row.appendChild(label);

  select.addEventListener('change', function () {
    onPick(parseInt(select.value, 10));
  });

  return {
    row: row,
    fill: function (options, chosen) {
      select.innerHTML = '';

      options.forEach(function (entry) {
        const option = document.createElement('option');

        option.value = String(entry.value);
        option.textContent = entry.name;
        select.appendChild(option);

        if (entry.value === chosen) {
          value.textContent = entry.name;
        }
      });

      select.value = String(chosen);
    },
  };
}

/**
 * Builds the list, the job pickers, and the open layout's theme picker. The rows show once openDay draws them.
 *
 * The Quiet Time row only appears on a page that has somewhere to put the answer.
 *
 * @param root The builder's element, holding the places the parts go.
 * @param library The library to drive, changed in place as the wearer edits.
 * @param opts How to reach the builder.
 * @return A handle onto the selection, so the builder never keeps its own copy of it.
 */
export function buildLayoutList(root: HTMLElement, library: LayoutLibrary, opts: ListOpts): LayoutList {
  const rowsEl = root.querySelector('.lb-list') as HTMLElement;
  const rolesEl = root.querySelector('.lb-roles') as HTMLElement;
  const editingEl = root.querySelector('.lb-editing') as HTMLElement;
  const themeEl = root.querySelector('.lb-theme') as HTMLElement;

  let selected = library.day;
  let openTools = ROLE_NONE; // the row showing its name box, Copy, and Remove
  let removing = false; // whether Remove has been tapped once
  let pictures: HTMLElement[] = [];

  /** Keeps whatever is on the grid in the layout it belongs to. */
  function keep(): void {
    library.layouts[selected] = opts.getCurrent();
  }

  function open(index: number): void {
    if (index !== selected) {
      keep(); // the grid is about to be replaced, so bank it first
      selected = index;
      opts.onOpen();
    }
  }

  function toggleTools(index: number): void {
    openTools = openTools === index ? ROLE_NONE : index;
    removing = false;
    redraw();
  }

  /** Opens a blank layout in a free place, in the theme of the one being left. */
  function add(): void {
    const place = freePlace(library, selected);

    if (place !== ROLE_NONE) {
      library.themes[place] = library.themes[selected];
      openTools = ROLE_NONE;
      open(place);
      redraw();
    }
  }

  function copy(index: number): void {
    keep();

    const place = freePlace(library, selected);

    if (place !== ROLE_NONE) {
      library.layouts[place] = library.layouts[index];
      library.themes[place] = library.themes[index];
      library.names[place] = cleanName(nameOf(library, index).slice(0, NAME_MAX - 5) + ' Copy');
      openTools = ROLE_NONE;
      open(place);
      redraw();
    }
  }

  /** Takes two taps, since a layout removed by a mis-tap has no way back. */
  function remove(index: number): void {
    if (!removing) {
      removing = true;
      redraw();
      return;
    }

    removeLayout(library, index);
    openTools = ROLE_NONE;
    removing = false;

    if (selected === index) {
      selected = library.day; // not through open, which would bank the removed layout's grid again
      opts.onOpen();
    }

    redraw();
    opts.onChange();
  }

  /** The jobs a layout has, such as "Day" or "Night and Quiet Time". */
  function jobsOf(index: number): string {
    const jobs: string[] = [];

    if (library.day === index) {
      jobs.push('Day');
    }

    if (library.night === index) {
      jobs.push('Night');
    }

    if (library.quiet === index) {
      jobs.push('Quiet Time');
    }

    return jobs.join(', ');
  }

  function themeName(theme: number): string {
    const match = THEMES.filter(function (entry) { return entry.value === theme; })[0];

    return match ? match.name : '';
  }

  function drawPicture(index: number): void {
    const pic = pictures[index];

    if (pic) {
      pic.innerHTML = '';
      pic.className = 'lb-row-pic lb-theme-' + library.themes[index];
      opts.drawPicture(pic, index === selected ? opts.getCurrent() : library.layouts[index]);
    }
  }

  function buildRow(index: number): HTMLElement {
    const row = document.createElement('div');
    const name = nameOf(library, index);
    const main = button('lb-row-main', '', function () {
      open(index);
      redraw();
    });
    const pic = document.createElement('div');
    const words = document.createElement('div');
    const title = document.createElement('div');
    const about = document.createElement('div');
    const jobs = jobsOf(index);

    row.className = 'lb-row' + (index === selected ? ' open' : '');
    main.setAttribute('aria-pressed', String(index === selected));
    pictures[index] = pic;
    words.className = 'lb-row-words';
    title.className = 'lb-row-name';
    title.textContent = name;
    about.className = 'lb-row-about';
    about.textContent = themeName(library.themes[index]);

    if (jobs) {
      const tag = document.createElement('span');

      tag.className = 'lb-row-jobs';
      tag.textContent = jobs;
      about.appendChild(document.createTextNode(' · '));
      about.appendChild(tag);
    }

    words.appendChild(title);
    words.appendChild(about);
    main.appendChild(pic);
    main.appendChild(words);
    row.appendChild(main);

    const more = button('lb-row-more', '⋮', function () {
      toggleTools(index);
    });

    more.setAttribute('aria-label', 'Rename, copy, or remove ' + name);
    more.setAttribute('aria-expanded', String(openTools === index));
    row.appendChild(more);

    if (openTools === index) {
      row.appendChild(buildTools(index));
    }

    return row;
  }

  function buildTools(index: number): HTMLElement {
    const tools = document.createElement('div');
    const name = document.createElement('input');

    tools.className = 'lb-row-tools';
    name.type = 'text';
    name.className = 'lb-row-rename';
    name.maxLength = NAME_MAX;
    name.value = library.names[index];
    name.placeholder = 'Layout ' + (index + 1);
    name.setAttribute('aria-label', 'Name');
    // the box sits in Clay's form, where Enter or Done on the keyboard would save the page and close it
    name.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        event.preventDefault();
        name.blur();
      }
    });
    name.addEventListener('change', function () {
      library.names[index] = cleanName(name.value);

      // the name's own row is put right by hand. drawing the rows again here would swap out a button the
      // wearer is tapping as the box loses focus
      const title = rowsEl.querySelector('.lb-row-name[data-index="' + index + '"]');

      if (title) {
        title.textContent = nameOf(library, index);
      }

      fillPickers();
      opts.onChange();
    });

    const copyButton = button('lb-btn', 'Copy', function () {
      copy(index);
    });
    const removeButton = button('lb-btn lb-btn-remove', removing ? 'Confirm Remove' : 'Remove', function () {
      remove(index);
    });

    copyButton.disabled = freePlace(library, selected) === ROLE_NONE;
    removeButton.disabled = library.day === index; // the watch always has a day layout
    tools.appendChild(name);
    tools.appendChild(copyButton);
    tools.appendChild(removeButton);
    return tools;
  }

  // --- the pickers under the rows ---

  function assign(role: LayoutRole): (value: number) => void {
    return function (value) {
      library[role] = value;
      redraw();
      opts.onChange();
    };
  }

  // only offered where the page has a store to keep the answer in
  const quietWanted = document.querySelector('.gl-quiet') !== null;

  const dayPick = pickRow('Day Layout', 'lb-role-day', assign('day'));
  const nightPick = pickRow('Night Layout', 'lb-role-night', assign('night'));
  const quietPick = pickRow('Quiet Time Layout', 'lb-role-quiet', assign('quiet'));
  const themePick = pickRow('Theme', 'lb-theme-pick', function (value) {
    library.themes[selected] = value;
    redraw();
    opts.onChange();
  });

  // a Night layout does nothing while Swap Day & Night Layouts is Never, and that select sits below
  // the grid where it is easy to miss. this callout says so, in the look of the plugin notes
  const nightNote = document.createElement('div');
  const nightBadge = document.createElement('span');
  const nightWords = document.createElement('span');

  nightNote.className = 'lb-night-note';
  nightNote.setAttribute('style', CALLOUT_BOX + ' margin: 10px 0 12px;');
  nightBadge.setAttribute('style', CALLOUT_BADGE);
  nightBadge.textContent = '!';
  nightWords.textContent = 'To use your Night layout, change Swap Day & Night Layouts from Never. It is below the grid.';
  nightNote.appendChild(nightBadge);
  nightNote.appendChild(nightWords);
  nightNote.hidden = true;

  /** The swap select, which Clay builds after this list, so it is looked up each time. */
  function nightModeSelect(): HTMLSelectElement | null {
    return document.querySelector('select[data-night-mode]');
  }

  function updateNightNote(): void {
    const mode = nightModeSelect();

    nightNote.hidden = !mode || mode.value !== '0' || library.night === ROLE_NONE;
  }

  rolesEl.appendChild(dayPick.row);
  rolesEl.appendChild(nightPick.row);
  rolesEl.appendChild(nightNote);

  if (quietWanted) {
    rolesEl.appendChild(quietPick.row);
  }

  themeEl.appendChild(themePick.row);

  function fillPickers(): void {
    const layouts: Array<{ value: number; name: string }> = [];

    for (let index = 0; index < LAYOUT_COUNT; index++) {
      if (index === selected || inUse(library, index)) {
        layouts.push({ value: index, name: nameOf(library, index) });
      }
    }

    const orNone = [{ value: ROLE_NONE, name: 'None' }].concat(layouts);

    dayPick.fill(layouts, library.day);
    nightPick.fill(orNone, library.night);
    quietPick.fill(orNone, library.quiet);
    themePick.fill(THEMES, library.themes[selected]);
    editingEl.textContent = 'Editing ' + nameOf(library, selected);
    updateNightNote();
  }

  function redraw(): void {
    rowsEl.innerHTML = '';
    pictures = [];

    for (let index = 0; index < LAYOUT_COUNT; index++) {
      if (index === selected || inUse(library, index)) {
        const row = buildRow(index);

        (row.querySelector('.lb-row-name') as HTMLElement).dataset.index = String(index);
        rowsEl.appendChild(row);
        drawPicture(index);
      }
    }

    if (freePlace(library, selected) !== ROLE_NONE) {
      rowsEl.appendChild(button('lb-row-add', '+ Add a Layout', add));
    }

    fillPickers();
  }

  // the swap select only exists once Clay has built the rest of the page, and its value is set then
  setTimeout(function () {
    const mode = nightModeSelect();

    if (mode) {
      mode.addEventListener('change', updateNightNote);
    }

    updateNightNote();
  }, 0);

  return {
    selected: function () {
      return selected;
    },
    openDay: function () {
      selected = library.day;
      redraw();
    },
    redrawOpen: function () {
      drawPicture(selected);
    },
  };
}
