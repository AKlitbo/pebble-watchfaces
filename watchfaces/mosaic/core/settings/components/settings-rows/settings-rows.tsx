/**
 * A section's rows, drawn from the page the phone folded, so a row a face or a plugin feature adds needs
 * no app code. A row hidden by visibleWhen, or by a plugin choice, does not apply and is left out.
 */

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Row, Section } from '../../model/page';
import { cssOfInt, entryByCss, intOfCss } from '../../model/colours';
import { ColourPicker } from '../colour-picker/colour-picker.tsx';
import { CommitField } from '../commit-field/commit-field.tsx';
import { followLink, inputWarning, isOn, linkName, placeLabel, placeSearch, useSettingsRows } from './settings-rows.ts';
import type { Place, SearchState } from './settings-rows.ts';
import type { SettingValue } from '../../data';
import './settings-rows.scss';

interface RowProps {
  row: Row;
  value: SettingValue | undefined;
  set: (value: SettingValue) => void;
  open: (url: string) => void;
}

// every row but a group heading wears this, so the rule between rows lands only between rows on the page
const ITEM = 'settings-rows-item ';

/**
 * One section's rows, each drawn as its Clay type.
 *
 * @param props The section.
 * @return The rows.
 */
export function SettingsRows({ section }: { section: Section }) {
  const rows = useSettingsRows(section);

  return (
    <div class="settings-rows">
      {rows.rows.map((row, index) => {
        const props = { row, value: rows.value(row), set: (value: SettingValue) => row.key && rows.set(row.key, value), open: rows.openLink };
        const key = row.key || row.type + index;

        switch (row.type) {
          case 'heading':
            return (
              <h3 key={key} class="settings-rows-heading">
                {String(row.value || row.label || '')}
              </h3>
            );
          case 'text':
            return (
              <div key={key} class={ITEM + 'settings-rows-text'}>
                <p dangerouslySetInnerHTML={{ __html: String(row.value || '') }} />
                <StoreLink row={row} open={rows.openLink} />
              </div>
            );
          case 'pluginNote':
            // a plain note is help rather than a warning, so it reads as help, unboxed
            if (row.tone === 'plain') {
              return (
                <div key={key} class={ITEM + 'settings-rows-row'}>
                  <span class="settings-rows-help" dangerouslySetInnerHTML={{ __html: String(row.value || '') }} />
                </div>
              );
            }

            return (
              <div key={key} class={ITEM + 'settings-rows-boxed'}>
                <p class={'settings-rows-note is-' + (row.tone || 'warning')} dangerouslySetInnerHTML={{ __html: String(row.value || '') }} />
              </div>
            );
          case 'pluginPanel':
            return (
              <div key={key} class={ITEM + 'settings-rows-boxed'}>
                <PluginsPanel row={row} />
              </div>
            );
          case 'select':
            return <SelectRow key={key} {...props} />;
          case 'toggle':
            return <ToggleRow key={key} {...props} />;
          case 'input':
            return <InputRow key={key} {...props} />;
          case 'color':
            return <ColourRow key={key} {...props} />;
          case 'locationsearch':
            return <LocationRow key={key} {...props} search={rows.search} />;
          case 'resetButton':
            return (
              <div key={key} class={ITEM + 'settings-rows-row'}>
                <span class="settings-rows-line">
                  <button type="button" class="settings-rows-button" onClick={() => rows.reset(row.resetKeys || [], String(row.value || 'Reset'))}>
                    {String(row.value || 'Reset')}
                  </button>
                </span>
                <Help {...props} />
              </div>
            );
          default:
            return (
              <div key={key} class={ITEM + 'settings-rows-boxed'}>
                <p class="settings-rows-note is-warning">This page has a {row.type} row the settings app cannot draw yet.</p>
              </div>
            );
        }
      })}
    </div>
  );
}

/** The help under a row's first line, spanning the row, and its store link when it has one. */
function Help({ row, open }: { row: Row; open: (url: string) => void }) {
  return (
    <>
      {row.help && <span class="settings-rows-help" id={helpId(row)} dangerouslySetInnerHTML={{ __html: row.help }} />}
      <StoreLink row={row} open={open} />
    </>
  );
}

/** A row's link to a plugin's store page, as a secondary button under the row. */
function StoreLink({ row, open }: { row: Row; open: (url: string) => void }) {
  const link = row.link;

  if (!link) {
    return null;
  }

  return (
    <a class="settings-rows-link" href={link.url} target="_blank" rel="noopener" aria-label={linkName(link)} onClick={followLink(open, link)}>
      {link.label}
    </a>
  );
}

/** The id of a row's help line, which its control names as its description, or none for a row without help. */
function helpId(row: Row): string | undefined {
  return row.help && row.key ? 'row-help-' + row.key : undefined;
}

function SelectRow({ row, value, set, open }: RowProps) {
  return (
    <div class={ITEM + 'settings-rows-row'}>
      <label class="settings-rows-line is-select">
        <span class="settings-rows-label">{row.label}</span>
        <select
          value={value === undefined ? '' : String(value)}
          aria-describedby={helpId(row)}
          // the value stays text, even for a number, since that is what Clay saves for a select
          onChange={(event) => set((event.target as HTMLSelectElement).value)}
        >
          {(row.options || []).map((option) => (
            <option key={String(option.value)} value={String(option.value)}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <Help row={row} open={open} />
    </div>
  );
}

function ToggleRow({ row, value, set, open }: RowProps) {
  const on = isOn(value);

  return (
    <div class={ITEM + 'settings-rows-row'}>
      <span class="settings-rows-line">
        <span class="settings-rows-label">{row.label}</span>
        <button type="button" class="settings-rows-switch" role="switch" aria-checked={on} aria-label={row.label} aria-describedby={helpId(row)} onClick={() => set(!on)}>
          <span class="settings-rows-track" />
        </button>
      </span>
      <Help row={row} open={open} />
    </div>
  );
}

function InputRow({ row, value, set, open }: RowProps) {
  const attributes = row.attributes || {};
  // the warning reads the box as it is typed, since the box saves only once the wearer is done
  const [typing, setTyping] = useState<string | null>(null);
  const warning = inputWarning(row, typing === null ? value : typing);

  return (
    <div class={ITEM + 'settings-rows-row'}>
      <label class="settings-rows-field">
        <span class="settings-rows-line">
          <span class="settings-rows-label">{row.label}</span>
        </span>
        <CommitField
          type={typeof attributes.type === 'string' ? attributes.type : 'text'}
          placeholder={typeof attributes.placeholder === 'string' ? attributes.placeholder : undefined}
          maxLength={typeof attributes.maxlength === 'number' ? attributes.maxlength : undefined}
          value={value === undefined ? '' : String(value)}
          aria-describedby={helpId(row)}
          onCommit={set}
          onDraft={setTyping}
        />
      </label>
      <Help row={row} open={open} />
      {warning && (
        <span class="settings-rows-help is-warning" role="status">
          {warning}
        </span>
      )}
    </div>
  );
}

function ColourRow({ row, value, set, open }: RowProps) {
  const [picking, setPicking] = useState(false);
  const css = cssOfInt(value);

  return (
    <div class={ITEM + 'settings-rows-row'}>
      <span class="settings-rows-line">
        <span class="settings-rows-label">{row.label}</span>
        <button type="button" class="settings-rows-colour" style={{ background: css }} aria-label={row.label + ', ' + (entryByCss(css)?.name || css)} aria-describedby={helpId(row)} onClick={() => setPicking(true)} />
      </span>
      <Help row={row} open={open} />
      {picking && (
        <ColourPicker
          title={row.label || 'Colour'}
          channels={[{ key: 'colour', label: row.label || 'Colour' }]}
          values={{ colour: css.toUpperCase() }}
          first="colour"
          example={(staged) => <span class="settings-rows-colour-example" style={{ background: staged.colour }} />}
          onApply={(values) => set(intOfCss(values.colour))}
          onClose={() => setPicking(false)}
          applyOnTap
        />
      )}
    </div>
  );
}

interface LocationProps extends RowProps {
  search: (text: string, timeZone: boolean) => Promise<Place[]>;
}

function LocationRow({ row, value, set, open, search }: LocationProps) {
  const [text, setText] = useState('');
  const [state, setState] = useState<SearchState>({ kind: 'idle' });
  const field = useRef<HTMLInputElement>(null);
  // the search comes new with every draw, so the searcher reads the latest through a ref and lives as long
  // as the row, which keeps its count of asks
  const latestSearch = useRef(search);
  latestSearch.current = search;
  const searcher = useMemo(() => placeSearch((asked) => latestSearch.current(asked, row.timeZone === true), setState), []);
  const picked = placeLabel(value);
  const labelId = 'row-label-' + row.key;

  // a pick, a Clear, or an undo moves the place on, so a search line about the last search goes with it
  useEffect(() => searcher.clear(), [value]);

  const find = () => {
    if (text.trim() !== '') {
      searcher.find(text);
    }
  };

  return (
    <div class={ITEM + 'settings-rows-row is-location'} role="group" aria-labelledby={labelId} aria-describedby={helpId(row)}>
      <span class="settings-rows-line">
        <span class="settings-rows-label" id={labelId}>
          {row.label}
        </span>
        <span class={'settings-rows-picked' + (picked ? '' : ' is-none')}>{picked || 'None Picked'}</span>
        {picked && (
          <button
            type="button"
            class="settings-rows-clear"
            aria-label={'Clear ' + row.label}
            onClick={() => {
              // empty is what the page saves for no place, the same as typing over a pick
              set('');
              // the button goes once nothing is picked, so the focus moves to the field rather than being lost
              field.current?.focus({ preventScroll: true });
            }}
          >
            Clear
          </button>
        )}
      </span>
      <span class="settings-rows-search">
        <input
          ref={field}
          type="search"
          enterKeyHint="search"
          aria-label={row.label + ', search'}
          placeholder={row.timeZone ? 'City or time zone' : 'City'}
          value={text}
          onInput={(event) => {
            const typed = (event.target as HTMLInputElement).value;

            setText(typed);

            // an emptied box, such as the search box's own clear, takes the last search's line with it
            if (typed === '') {
              searcher.clear();
            }
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              find();
            }
          }}
        />
        <button type="button" class="settings-rows-find" disabled={text.trim() === ''} onClick={find}>
          Search
        </button>
      </span>
      <div class="settings-rows-results" aria-live="polite">
        {state.kind === 'searching' && <p class="settings-rows-help">Searching...</p>}
        {state.kind === 'failed' && <p class="settings-rows-help">The search did not go through. Try again.</p>}
        {state.kind === 'found' && state.places.length === 0 && <p class="settings-rows-help">No places found.</p>}
        {state.kind === 'found' && state.places.length > 0 && (
          <ul class="settings-rows-places">
            {state.places.map((place) => (
              <li key={place.value}>
                <button
                  type="button"
                  class="settings-rows-place"
                  onClick={() => {
                    set(place.value);
                    searcher.clear();
                    setText('');
                    // the button goes with the list, so the focus moves to the field rather than being lost
                    field.current?.focus({ preventScroll: true });
                  }}
                >
                  <span class="settings-rows-place-name">{place.label}</span>
                  <span class="settings-rows-place-pick" aria-hidden="true">
                    Pick
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Help row={row} open={open} />
    </div>
  );
}

function PluginsPanel({ row }: { row: Row }) {
  const panel = row.panel;

  if (!panel) {
    return null;
  }

  return (
    <details class="settings-rows-plugins">
      <summary dangerouslySetInnerHTML={{ __html: panel.title }} />
      <p class="settings-rows-help" dangerouslySetInnerHTML={{ __html: panel.intro }} />
      {panel.kinds.map((kind) => (
        <div key={kind.category + kind.item}>
          <h4 class="settings-rows-heading" dangerouslySetInnerHTML={{ __html: kind.label }} />
          {kind.none && <p class="settings-rows-help" dangerouslySetInnerHTML={{ __html: kind.none }} />}
        </div>
      ))}
    </details>
  );
}
