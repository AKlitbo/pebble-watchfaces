/**
 * One plugin panel, or one complication. A live preview of it at twice its watch size rides under the page's
 * header while the rest scrolls, shrinking to the watch's own size once it sticks. Under it one page runs
 * through a plugin panel's name, its size, what it reads, its gauges, its style, its header and border, and
 * its colours. A new plugin panel asks what it reads before its name and size. A complication has no name or
 * style, and its size tabs sit over a box holding what each size keeps: Place, or where it sits with Remove,
 * then its header and border and its colours. The gauge every size shares comes after the box. It opens as a
 * page of its own with its ⋯ in the header bar and the bottom bar put away, whose back arrow keeps the edits
 * as Done does, and Cancel drops them. A complication's Cancel reads Discard Changes, since its tabs and Place
 * keep each size as they go.
 */

import type { ComponentChildren, RefObject } from 'preact';
import { createPortal } from 'preact/compat';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { FieldGauge, GaugeWord, PanelColours, PanelDef, PickInstance, PickPlugin, PickSource } from '../../../../paf/ts/readings/plugin-panels';
import { POSITIONS } from '../../plugin/store-names';
import { SIZE_PX, sizeLabel, sizeText } from '../../model/grid';
import { panelView } from '../../model/plugin-view';
import { useStore } from '../../store/context';
import { sizeNote } from '../../store/doc';
import { headerBack } from '../../store/store';
import { PANEL_CHANNELS } from '../appearance/appearance.ts';
import { Flag, PluginColourPicker } from '../appearance/appearance.tsx';
import { SizeTabs, sizeTab } from '../look-card/look-card.tsx';
import { MoreMenu } from '../more-menu/more-menu.tsx';
import { ComplicationPlacing, ReadingsBar } from '../plugin-area/plugin-area.tsx';
import { complicationRow, meterOf, sizeMark } from '../plugin-area/plugin-area.ts';
import { PanelPicture } from '../panel-picture/panel-picture.tsx';
import { boxCaption, boxColours, pluginPicture } from '../panel-picture/panel-picture.ts';
import type { BoxColours } from '../panel-picture/panel-picture.ts';
import { SwatchStrip } from '../swatch-strip/swatch-strip.tsx';
import { openSheets } from '../sheet/sheet-stack';
import { GOAL_MAX, GOAL_MIN, STUCK_SCALE, fieldRole, fieldToFront, goalOf, needsLine, orderHint, previewSize, rowsHelp, settledGoal, showsInOrder, usePluginEditor, useStickyFit, useStuck, whichOneHelp } from './plugin-editor.ts';
import type { LeaveCheck } from '../page/page.ts';
import './plugin-editor.scss';

// the saved values stay name, field, and own, and the chips say what each puts in the header. off is the
// Header switch, so it has no chip
const HEADERS: { key: 'name' | 'field' | 'own'; label: string }[] = [
  { key: 'name', label: 'Source Name' },
  { key: 'field', label: 'Reading' },
  { key: 'own', label: 'Custom' },
];

const WORDS: { key: GaugeWord | ''; label: string }[] = [
  { key: '', label: 'No Word' },
  { key: 'goal', label: 'GOAL' },
  { key: 'limit', label: 'LIMIT' },
  { key: 'left', label: 'LEFT' },
];

// set when a Place or a Delete took away the control in focus, so the next draw puts the focus on the picked size tab
let tabFocus = false;

interface Props {
  /** Where the editor puts its check for its page closing, so the page's back keeps the draft as Done does. */
  leave: RefObject<LeaveCheck | null>;
}

/**
 * The plugin panel editor for the panel the store is editing.
 *
 * @param props The leave check the page's back and the phone's back ask.
 * @return The editor.
 */
export function PluginEditor({ leave }: Props) {
  const editor = usePluginEditor();
  const store = useStore();
  const { face, doc, state, catalogue, written, shape } = store;
  const [picking, setPicking] = useState<keyof PanelColours | null>(null);
  const stick = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLDivElement>(null);
  const fit = useStickyFit(stick, room);
  const stuck = useStuck(marker, fit.top);
  const latest = useRef(editor);
  // the page's header bar slot the ⋯ goes into, found once the editor is on the page
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  // the header text the draft had as Header went off, by the editing id, so on again gives back a pick not saved yet
  const [headerWas, setHeaderWas] = useState<{ id: string; header: PanelDef['header'] } | null>(null);

  latest.current = editor;

  useLayoutEffect(() => {
    setSlot(stick.current?.closest('.page')?.querySelector<HTMLElement>('.page-action') || null);
  }, []);

  // the check handed out never changes and reads the editor as it stands when called, so whoever keeps a
  // copy of it still checks the latest draft rather than the one the editor opened on
  useEffect(() => {
    leave.current = () => (latest.current ? latest.current.leave() : true);

    return () => {
      leave.current = null;
    };
  }, []);

  // Escape leaves the editor the way the browser's back does, which keeps the draft or says why it cannot. it
  // listens on the window, so a sheet or the ⋯ menu over the editor hears the key first and closes alone. a
  // text box keeps the key, since Escape in a search box clears it
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement;

      if (event.key === 'Escape' && !event.defaultPrevented && !typing && openSheets() === 0) {
        history.back();
      }
    };

    window.addEventListener('keydown', onKey);

    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // a Place or a Delete takes away the control the focus was on, so the focus goes onto the size tab picked once
  // the view has drawn
  useLayoutEffect(() => {
    if (tabFocus) {
      tabFocus = false;
      stick.current?.closest('.page')?.querySelector<HTMLElement>('.plugin-editor [role="tab"][aria-selected="true"]')?.focus({ preventScroll: true });
    }
  });

  if (!editor) {
    return null;
  }

  const { draft, site } = editor;
  const theme = doc.layouts[state.open].theme;
  const full = previewSize(SIZE_PX[draft.size], fit.room);
  const shown = stuck ? previewSize(SIZE_PX[draft.size], fit.room, STUCK_SCALE) : full;
  const meter = meterOf(written.readings, written.refused !== null);
  const colours = boxColours(draft.colours, theme);
  const fields = draft.from ? draft.from.fields : [];
  const round = shape.round !== null;
  const picture = pluginPicture(draft, catalogue, theme, round);
  // the fields after the first that get a caption line, the same lines the preview draws
  // a goal counts its caption here before the first reading, since that is what the watch draws once it lands
  const captionRoom = boxCaption(panelView(draft, catalogue, true), draft.size, round).room;
  const complication = editor.complication;
  // a complication's sizes as its row on the Plugins page reads them, with the one in view
  // an unassigned complication has no sizes, and a variation at a size the face lacks has no tab, so both show
  // their size without tabs
  const row = complication ? complicationRow(store, state.open, complication.number) : null;
  const sizeAt = row ? row.sizes.findIndex((each) => each.size === draft.size) : -1;
  const name = complication ? 'Complication ' + complication.number : draft.name;
  // what a screen reader calls the switches and the colours, the size too for a complication
  const owner = complication ? name + ' at ' + sizeText(draft.size) : draft.name;

  const namePart = (
    <Part key="name" id="editor-name" title="Name">
      <div class="plugin-editor-part">
        <input type="text" aria-labelledby="section-title-editor-name" maxLength={editor.nameMax} value={draft.name} onInput={(event) => editor.rename((event.target as HTMLInputElement).value)} />
      </div>
    </Part>
  );

  // a plugin panel's chips change its own size, and the count sits beside them, since the size is what sets it.
  // a complication's size is its tab, so only one left unassigned, which has no tabs, says its size here
  const sizePart = complication ? (
    <Part key="size" id="editor-size" title="Size">
      <p class="plugin-editor-line">{sizeLabel(face, draft.size) + ' ' + sizeText(draft.size)}</p>
    </Part>
  ) : (
    <Part key="size" id="editor-size" title="Size" status={fields.length + ' of ' + editor.fieldLimit + (editor.fieldLimit === 1 ? ' field' : ' fields')}>
      <div class="plugin-editor-part">
        <div class="plugin-editor-chips">
          {face.sizes.map((size) => (
            <button key={size.key} type="button" class="plugin-editor-chip is-size" data-size={size.key} aria-pressed={draft.size === size.key} disabled={draft.size !== size.key && (editor.placed || !editor.sizes.includes(size.key))} onClick={() => editor.setSize(size.key)}>
              {size.label}
              <span class="plugin-editor-chip-key">{sizeText(size.key)}</span>
            </button>
          ))}
        </div>
        {/* a smaller size that let fields go names them under the chips, with the way back. Undo takes the
            button away, so the focus goes to the size it puts back */}
        {editor.shrank && (
          <div class="plugin-editor-grew is-shrank">
            <span aria-hidden="true">{editor.shrank.text}</span>
            <button
              type="button"
              class="plugin-editor-front"
              aria-label={'Undo. ' + editor.shrank.text}
              onClick={(event) => {
                const shrank = editor.shrank;
                const chip = shrank ? event.currentTarget.closest('.plugin-editor-part')?.querySelector<HTMLElement>('[data-size="' + shrank.size + '"]') : null;

                shrank?.undo();
                chip?.focus();
              }}
            >
              Undo
            </button>
          </div>
        )}
        {editor.placed && <p class="plugin-editor-help">{sizeNote(face, doc, draft)}</p>}
        {!editor.placed && editor.sizes.length < face.sizes.length && <p class="plugin-editor-help">Only the sizes that fit the slot you picked are offered.</p>}
      </div>
    </Part>
  );

  // one instance's fields, each a tap to pick or let go, with the grow's Undo under them
  const fieldsOf = (plugin: PickPlugin, source: PickSource, instance: PickInstance | null) => {
    const listed = instance || source.instances[0];

    if (!listed) {
      return null;
    }

    const here = Boolean(instance && draft.from && draft.from.plugin.uuid === plugin.uuid && draft.from.source === source.source && draft.from.instance.id === instance.id);
    const rows = draft.style === 'rows';

    return (
      <>
        {listed.fields.map((field) => {
          const at = here && draft.from ? draft.from.fields.indexOf(field.property) : -1;
          const role = fieldRole(draft, at, captionRoom);

          return (
            <div key={field.property} class="plugin-editor-field-row">
              <button
                type="button"
                class="plugin-editor-field"
                data-field={field.property}
                aria-pressed={at >= 0}
                aria-label={role ? field.label + ', ' + role.says + ', ' + (field.value || 'no reading yet') : undefined}
                onClick={() => (instance ? editor.toggle(plugin, source, instance, field) : editor.needsId())}
              >
                <span class="plugin-editor-field-name">
                  <span class="plugin-editor-field-label">{field.label}</span>
                  {role && <span class="plugin-editor-field-role">{role.tag}</span>}
                </span>
                <span class="plugin-editor-field-value">{field.value || '--'}</span>
              </button>
              {/* the first field is already the big one or the first line, so only the others offer the move. the
                  button goes once its field is first, so the focus moves onto the field rather than dropping to the page */}
              {role && at > 0 && (
                <button
                  type="button"
                  class="plugin-editor-front"
                  aria-label={'Make ' + field.label + (rows ? ' line 1' : ' big')}
                  onClick={(event) => {
                    (event.currentTarget.previousElementSibling as HTMLElement | null)?.focus();
                    editor.set(fieldToFront(draft, field.property));
                  }}
                >
                  {rows ? 'Make Line 1' : 'Make Big'}
                </button>
              )}
            </div>
          );
        })}
        {/* a pick that grew the panel says so right under the tap, with the way back. Undo takes the
            button away, so the focus goes back to the field it let go */}
        {editor.grew && here && (
          <div class="plugin-editor-grew">
            <span aria-hidden="true">{editor.grew.text}</span>
            <button
              type="button"
              class="plugin-editor-front"
              aria-label={'Undo. ' + editor.grew.text}
              onClick={(event) => {
                const grew = editor.grew;
                const field = grew ? event.currentTarget.closest('.plugin-editor-instance')?.querySelector<HTMLElement>('[data-field="' + CSS.escape(grew.property) + '"]') : null;

                grew?.undo();
                field?.focus();
              }}
            >
              Undo
            </button>
          </div>
        )}
      </>
    );
  };

  // a source on the site that answers with several instances picks one by Which One, a position or a typed id,
  // since the site has no read to list them from
  const whichOne = (plugin: PickPlugin, source: PickSource) => {
    const which = editor.which(plugin, source);
    const instance = editor.whichInstance(plugin, source);
    const label = source.label + (instance ? ' · ' + instance.label : '');
    const group = 'plugin-editor-which-' + plugin.uuid + '-' + source.source.replace('/', '-');

    return (
      <div key={source.source} class="plugin-editor-instance">
        <span class="plugin-editor-instance-name">{label}</span>
        {source.needs.length > 0 && <p class="plugin-editor-help">{needsLine(source.needs)}</p>}
        <div class="plugin-editor-which" role="group" aria-labelledby={group}>
          <span class="plugin-editor-which-title" id={group}>
            Which One
          </span>
          <div class="plugin-editor-chips">
            {POSITIONS.map((word, at) => (
              <button key={word} type="button" class="plugin-editor-chip is-small" aria-pressed={'at' in which && which.at === at} onClick={() => editor.setWhich(plugin, source, { at })}>
                {word}
              </button>
            ))}
            <button type="button" class="plugin-editor-chip is-small" aria-pressed={'id' in which} onClick={() => {
                if (!('id' in which)) {
                  editor.setWhich(plugin, source, { id: '' });
                }
              }}>
              By Id
            </button>
          </div>
          {'id' in which && (
            <input
              type="text"
              class="plugin-editor-own"
              aria-label={'Id of the ' + source.label}
              placeholder="The id the plugin gives it"
              maxLength={64}
              value={which.id}
              onInput={(event) => editor.setWhich(plugin, source, { id: (event.target as HTMLInputElement).value })}
            />
          )}
        </div>
        {fieldsOf(plugin, source, instance)}
      </div>
    );
  };

  const readingPart = (
    <Part key="reading" id="editor-reading" title="Reading">
      <div class="plugin-editor-part">
        {site ? (
          <p class="plugin-editor-help plugin-editor-lead">The panel reads from the plugin on your phone, so install it there from the Pebble app store. Its values show once the panel is on your phone.</p>
        ) : (
          <p class="plugin-editor-help plugin-editor-lead">Pick fields from one place. The value beside each is what the phone read last.</p>
        )}
        {site && (
          <div class="plugin-editor-search">
            <input type="search" class="plugin-editor-own" aria-label="Search Plugins" placeholder="Search by name or what it serves" value={editor.query} onInput={(event) => editor.search((event.target as HTMLInputElement).value)} />
            <p class="plugin-editor-help">{site.taken ? "The Pebble app store's plugin list from " + site.taken + '.' : "The store's plugin list did not load. Paste a store link below, or reload the page later."}</p>
          </div>
        )}
        {showsInOrder(draft.size) && editor.plugins.length > 0 && <p class="plugin-editor-help plugin-editor-order">{orderHint(draft, round)}</p>}
        {editor.plugins.length === 0 && !site && <p class="plugin-editor-help">No plugins on your phone serve readings yet. Install one from the Pebble app's store.</p>}
        {editor.plugins.length === 0 && site && editor.query.trim() !== '' && <p class="plugin-editor-help">No plugin in the list matches that. Paste its store link below.</p>}
        {editor.plugins.map((plugin) => {
          const link = editor.link(plugin.uuid);
          const missing = editor.missing(plugin.uuid);

          return (
            <div key={plugin.uuid} class="plugin-editor-plugin">
              <div class="plugin-editor-plugin-head">
                <button type="button" class="plugin-editor-plugin-name" aria-expanded={editor.open === plugin.uuid} onClick={() => editor.openPlugin(plugin.uuid)}>
                  <span>{plugin.name}</span>
                  <span aria-hidden="true">{editor.open === plugin.uuid ? '▴' : '▾'}</span>
                </button>
                {/* the site links every plugin to its listing, and the phone only one it does not have */}
                {link && (site || missing) && (
                  <a
                    class="plugin-editor-get"
                    href={link}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={'Get It, ' + plugin.name + ', on the Pebble app store'}
                    onClick={(event) => {
                      event.preventDefault();
                      editor.openLink(link);
                    }}
                  >
                    Get It
                  </a>
                )}
              </div>
              {missing && <p class="plugin-editor-help">{site ? "This plugin is not in the store's list, so only the fields the panel saved are offered." : 'This plugin is not on your phone, so the watch shows NOT AVAILABLE until you install it.'}</p>}
              {editor.open === plugin.uuid && (
                <div class="plugin-editor-sources">
                  {/* the line keeps its room while empty, so the fields under it never jump under a finger */}
                  {!site && (
                    <p class="plugin-editor-help plugin-editor-reading" aria-live="polite">
                      {editor.reading === plugin.uuid ? 'Reading ' + plugin.name + '...' : ''}
                    </p>
                  )}
                  {/* one hint for every Which One the plugin offers, above the first of them */}
                  {plugin.sources.some((source) => editor.multiple(plugin, source)) && (
                    <p class="plugin-editor-help plugin-editor-order">{whichOneHelp(plugin.uuid)}</p>
                  )}
                  {plugin.sources.map((source) =>
                    editor.multiple(plugin, source)
                      ? whichOne(plugin, source)
                      : source.instances.map((instance) => (
                          <div key={source.source + instance.id} class="plugin-editor-instance">
                            <span class="plugin-editor-instance-name">
                              {source.label}
                              {instance.label ? ' · ' + instance.label : ''}
                            </span>
                            {site && source.needs.length > 0 && <p class="plugin-editor-help">{needsLine(source.needs)}</p>}
                            {fieldsOf(plugin, source, instance)}
                          </div>
                        ))
                  )}
                </div>
              )}
            </div>
          );
        })}
        {editor.more > 0 && (
          <button type="button" class="plugin-editor-more" onClick={editor.showAll}>
            Show All {editor.plugins.length + editor.more}
          </button>
        )}
        {site && <StoreLinkBox looking={editor.looking} onLookUp={editor.lookUp} />}
      </div>
    </Part>
  );

  const gaugesPart = editor.gauges.some((each) => each.modes.length > 0) && (
    <Part key="gauges" id="editor-gauges" title="Gauges">
      {editor.gauges.map((each, index) =>
        each.modes.length === 0 ? null : <GaugeRow key={each.property} label={each.label} modes={each.modes} gauge={each.gauge} onChange={(gauge) => editor.setGauge(index, gauge)} />
      )}
      {editor.goalHides && <p class="plugin-editor-help">A goal on the first field shows only that field at this size.</p>}
      {/* every size of a complication draws from its one slot, so they share the gauge */}
      {complication && <p class="plugin-editor-help">Every size of {name} shares this gauge.</p>}
    </Part>
  );

  const stylePart = (
    <Part key="style" id="editor-style" title="Style">
      <div class="plugin-editor-part">
        <div class="plugin-editor-chips">
          {/* named Big Value so it never reads as the Big size. the saved value stays big */}
          <button type="button" class="plugin-editor-chip is-style" aria-pressed={draft.style === 'big'} onClick={() => editor.set({ style: 'big' })}>
            <StyleDiagram style="big" colours={colours} />
            Big Value
          </button>
          <button type="button" class="plugin-editor-chip is-style" aria-pressed={draft.style === 'rows'} disabled={fields.length < 2 || (draft.size !== '2x2' && draft.size !== '2x4')} onClick={() => editor.set({ style: 'rows' })}>
            <StyleDiagram style="rows" colours={colours} />
            Rows
          </button>
        </div>
        <p class="plugin-editor-help">{rowsHelp(face.sizes)}</p>
      </div>
    </Part>
  );

  const headerOn = draft.header !== 'off';
  // on gives back the header the draft had as it went off, or else the one this size has saved, so off and on
  // again in one visit changes nothing. a size with neither takes the one Header On gives on the placed panel sheet
  const toggleHeader = () => {
    const saved = doc.library.find((panel) => panel.id === draft.id);
    const editing = state.editing as string;

    if (headerOn) {
      setHeaderWas({ id: editing, header: draft.header });
      editor.set({ header: 'off' });
      return;
    }

    const was = headerWas && headerWas.id === editing ? headerWas.header : saved && saved.header !== 'off' ? saved.header : headerBack(state, draft);

    editor.set({ header: was });
  };

  const headerPart = (
    <Part key="header" id="editor-header" title="Header and Border">
      <div class="plugin-editor-part">
        <div class="plugin-editor-flags">
          <Flag name="Header" owner={owner} on={headerOn} onToggle={toggleHeader} />
          <Flag name="Border" owner={owner} on={draft.border !== false} onToggle={() => editor.set({ border: draft.border === false })} />
        </div>
        {headerOn && (
          <div class="plugin-editor-chips" role="group" aria-label="Header text">
            {/* a complication has no name of its own, so Name would only print Complication and its number. one saved
                with it still shows it picked, until the wearer picks another */}
            {HEADERS.filter((header) => !complication || header.key !== 'name' || draft.header === 'name').map((header) => (
              <button key={header.key} type="button" class="plugin-editor-chip" aria-pressed={draft.header === header.key} onClick={() => editor.set({ header: header.key })}>
                {header.label}
              </button>
            ))}
          </div>
        )}
        {draft.header === 'own' && <input type="text" class="plugin-editor-own" aria-label="Header text" maxLength={editor.ownMax} placeholder="Header text" value={draft.ownText} onInput={(event) => editor.set({ ownText: (event.target as HTMLInputElement).value })} />}
      </div>
    </Part>
  );

  const coloursPart = (
    <Part key="colours" id="editor-colours" title="Colours">
      <div class="plugin-editor-part">
        <SwatchStrip
          owner={owner}
          label={owner + ' colours'}
          swatches={PANEL_CHANNELS.map((channel) => ({ key: channel.key, label: channel.label, css: draft.colours[channel.key] === 'theme' ? null : colours[channel.key], shown: colours[channel.key] }))}
          unset="Theme"
          onPick={setPicking}
        />
      </div>
    </Part>
  );

  // a new plugin panel picks what it reads first, since that fills the preview and names it. one already made
  // keeps its name and size up top, where a tweak to its look is a short scroll away
  const parts = draft.id ? [namePart, sizePart, readingPart, gaugesPart, stylePart, headerPart, coloursPart] : [readingPart, namePart, sizePart, gaugesPart, stylePart, headerPart, coloursPart];

  // once stuck the preview shrinks, and the foot takes back the height it gave up, so the page stays as long
  // and a page scrolled to its end never jumps back up and unsticks it
  return (
    <div class="plugin-editor" role="region" aria-label={complication ? name : 'Plugin panel ' + draft.name} style={{ paddingBottom: full.height - shown.height }}>
      {/* the ⋯ sits in the page's header bar. a panel not saved yet has nothing to copy or delete, and Cancel
          drops it. a variation is never copied, since its complication has one at each size, and its Delete
          takes only the size in view */}
      {slot &&
        createPortal(
          <MoreMenu
            label={'More for ' + owner}
            items={[
              ...(complication ? [] : [{ label: 'Duplicate', onPick: editor.duplicate, disabled: !editor.known }]),
              { label: 'Export', onPick: editor.exportIt },
              {
                label: complication ? 'Delete ' + sizeText(draft.size) : 'Delete',
                onPick: () => {
                  tabFocus = editor.remove();
                },
                disabled: !editor.known,
                danger: true,
              },
            ]}
          />,
          slot
        )}

      {/* the readings bar scrolls away with the page, so the block that stays in view holds only the preview */}
      <ReadingsBar meter={meter} />

      <div class="plugin-editor-marker" ref={marker} aria-hidden="true" />
      <div class={'plugin-editor-stick' + (stuck ? ' is-stuck' : '')} ref={stick} style={{ top: fit.top }}>
        <div class="plugin-editor-example">
          <div class="plugin-editor-room" ref={room}>
            <span class="plugin-editor-picture" style={{ width: shown.width, height: shown.height }}>
              <PanelPicture picture={picture} width={shown.width} height={shown.height} />
            </span>
          </div>
          <p class="plugin-editor-shows">{editor.showsAs}</p>
        </div>
      </div>

      {!complication && <div class="plugin-editor-pane">{parts}</div>}

      {/* a complication draws its one reading, so Rows never applies and it has no Style. its tabs sit over the box of
          what each size keeps, and the gauge they share comes after it */}
      {complication && (
        <div class="plugin-editor-sizes">
          <p class="plugin-editor-help plugin-editor-lead">Change what it shows in the Pebble app under Watch Settings, Complications.</p>
          {row && sizeAt >= 0 ? (
            <>
              <SizeTabs
                id="editor"
                name={name}
                tabs={row.sizes.map((each) => sizeTab(sizeLabel(face, each.size), sizeText(each.size), sizeMark(each), !each.onWatch))}
                at={sizeAt}
                onPick={(index) => editor.switchSize(row.sizes[index].size)}
                controls="editor-size-pane"
              />
              <div class="plugin-editor-pane is-tabbed" id="editor-size-pane" role="tabpanel" aria-labelledby={'editor-size-' + sizeAt}>
                <div class="plugin-editor-section">
                  <ComplicationPlacing
                    row={row}
                    at={sizeAt}
                    onPlace={() => {
                      tabFocus = editor.place();
                    }}
                    // a second variation at the size, as an import can bring in, is not the one on the layout
                    onRemove={
                      editor.onLayout
                        ? () => {
                            tabFocus = editor.takeOff();
                          }
                        : undefined
                    }
                  />
                </div>
                {headerPart}
                {coloursPart}
              </div>
            </>
          ) : (
            <div class="plugin-editor-pane">
              {sizePart}
              {headerPart}
              {coloursPart}
            </div>
          )}
        </div>
      )}
      {complication && gaugesPart && <div class="plugin-editor-pane">{gaugesPart}</div>}

      {/* always on the page, so a screen reader hears a grow or a shrink the moment its words land */}
      <p class="plugin-editor-said" aria-live="polite">
        {editor.grew ? editor.grew.text : editor.shrank ? editor.shrank.text : ''}
      </p>

      {editor.reasons.length > 0 && (
        <ul class="plugin-editor-reasons" aria-live="polite">
          {editor.reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      )}

      <div class="plugin-editor-foot">
        {/* a complication's tabs and Place keep each size as they go, so its Cancel only ever drops the size in view.
            it says so, and greys out while that size has nothing to drop */}
        <button type="button" class="plugin-editor-button" disabled={complication !== null && !editor.dirty} onClick={editor.cancel}>
          {complication ? 'Discard Changes' : 'Cancel'}
        </button>
        {/* a held back Done stays tappable, and a tap puts the first reason on the toast, since the list sits at
            the end of a long page, out of view */}
        <button type="button" class="plugin-editor-button is-primary" aria-disabled={editor.reasons.length > 0 ? 'true' : undefined} onClick={editor.done}>
          {editor.placesNew ? 'Save & Place' : 'Done'}
        </button>
      </div>

      {picking && <PluginColourPicker title={complication ? name + ' · ' + sizeText(draft.size) : draft.name} panel={draft} first={picking} shown={full} onApply={(next) => editor.set({ colours: next })} onClose={() => setPicking(null)} />}
    </div>
  );
}

interface StoreLinkProps {
  looking: { busy: boolean; words: string; failed: boolean };
  onLookUp: (text: string) => void;
}

/**
 * Paste a Store Link, for a plugin the store's list does not hold yet: a box for the address of its store
 * page, and Look Up, which asks the store for that one plugin and adds it to the top of the list.
 */
function StoreLinkBox({ looking, onLookUp }: StoreLinkProps) {
  const [text, setText] = useState('');

  return (
    <form
      class="plugin-editor-link"
      onSubmit={(event) => {
        event.preventDefault();
        onLookUp(text);
      }}
    >
      <label class="plugin-editor-which-title" for="plugin-editor-link">
        Paste a Store Link
      </label>
      <div class="plugin-editor-link-row">
        <input id="plugin-editor-link" type="text" inputMode="url" autoComplete="off" spellcheck={false} class="plugin-editor-own" placeholder="apps.repebble.com/..." value={text} onInput={(event) => setText((event.target as HTMLInputElement).value)} />
        <button type="submit" class="plugin-editor-front" disabled={looking.busy || text.trim() === ''}>
          Look Up
        </button>
      </div>
      <p class="plugin-editor-help">Look Up asks the Pebble app store for that one plugin. Nothing else on this page talks to the store.</p>
      <p class={'plugin-editor-help' + (looking.failed ? ' is-failed' : '')} role="status">
        {looking.words}
      </p>
    </form>
  );
}

interface PartProps {
  id: string;
  title: string;
  /** A short count at the right of the title, such as how many fields are picked. */
  status?: string;
  children: ComponentChildren;
}

/**
 * One part of the editor, under a plain bold title as the placed panel sheet titles its own. The orange
 * header bars stay with the cards and sheets, so the page never stacks a column of them.
 */
function Part({ id, title, status, children }: PartProps) {
  return (
    <section class="plugin-editor-section" aria-labelledby={'section-title-' + id}>
      <h3 class="plugin-editor-section-title" id={'section-title-' + id}>
        <span>{title}</span>
        {status && <span class="plugin-editor-section-status">{status}</span>}
      </h3>
      {children}
    </section>
  );
}

/**
 * A tiny drawing of a panel in one style, in the panel's own colours, so the Style choices show the
 * difference rather than leave it to the help. Big Value draws one big number with a caption under it, and
 * Rows draws three lines of a name and a value. It is drawn on a grid of whole pixels, so it reads like the
 * watch.
 */
function StyleDiagram({ style, colours }: { style: 'big' | 'rows'; colours: BoxColours }) {
  return (
    <svg class="plugin-editor-diagram" viewBox="0 0 32 16" aria-hidden="true" shape-rendering="crispEdges">
      <rect width="32" height="16" fill={colours.background} />
      <rect x="2" y="1" width="10" height="3" fill={colours.accent} />
      {style === 'big' ? (
        <>
          <rect x="7" y="6" width="18" height="5" fill={colours.value} />
          <rect x="10" y="12" width="12" height="2" fill={colours.sub} />
        </>
      ) : (
        [6, 9, 12].map((y) => (
          <g key={y}>
            <rect x="2" y={y} width="11" height="2" fill={colours.sub} />
            <rect x="21" y={y} width="9" height="2" fill={colours.value} />
          </g>
        ))
      )}
    </svg>
  );
}

interface GaugeProps {
  label: string;
  modes: FieldGauge['mode'][];
  gauge: FieldGauge;
  onChange: (gauge: FieldGauge) => void;
}

const MODE_NAMES: Record<FieldGauge['mode'], string> = { off: 'Off', plugin: 'From the Plugin', goal: 'My Goal' };

/** One number field's gauge: off, the plugin's own bar with an optional word, or the wearer's goal. */
function GaugeRow({ label, modes, gauge, onChange }: GaugeProps) {
  return (
    <div class="plugin-editor-gauge">
      <span class="plugin-editor-gauge-name">{label}</span>
      <div class="plugin-editor-chips">
        {modes.map((mode) => (
          <button key={mode} type="button" class="plugin-editor-chip" aria-pressed={gauge.mode === mode} onClick={() => onChange(mode === 'goal' ? { mode, goal: gauge.goal || 10, word: gauge.word || 'goal' } : { mode })}>
            {MODE_NAMES[mode]}
          </button>
        ))}
      </div>
      {gauge.mode === 'goal' && <GoalBox goal={gauge.goal || 10} onGoal={(goal) => onChange({ ...gauge, goal })} />}
      {gauge.mode !== 'off' && (
        <div class="plugin-editor-chips is-words">
          {WORDS.filter((word) => gauge.mode === 'plugin' || word.key !== '').map((word) => (
            <button key={word.key} type="button" class="plugin-editor-chip is-small" aria-pressed={(gauge.word || '') === word.key} onClick={() => onChange(word.key ? { ...gauge, word: word.key } : { mode: gauge.mode })}>
              {word.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Which end a typed goal falls past, or null for one the box keeps as it is. */
function goalOutside(goal: number): 'low' | 'high' | null {
  return goal < GOAL_MIN ? 'low' : goal > GOAL_MAX ? 'high' : null;
}

interface GoalBoxProps {
  goal: number;
  onGoal: (goal: number) => void;
}

/**
 * The goal box. It keeps the wearer's own text while they type and hands a goal up only once the text makes
 * one, so a cleared box stays empty and `2.` stays as typed. Leaving the box tidies the text to the goal kept.
 *
 * A goal of zero or less is lifted to 0.1 as the box lets go, since the panel's saved record holds no minus sign
 * and the phone draws no bar for a goal under 0.1. One past 999999999 is brought down to it, the most a save takes.
 * A line says so from the moment such a number is typed, so the goal never changes without a word.
 */
function GoalBox({ goal, onGoal }: GoalBoxProps) {
  const [text, setText] = useState(String(goal));
  const typed = goalOf(text);
  const outside = typed === null ? null : goalOutside(typed);
  // the line stays after the box tidies a goal, until the next number typed is one it keeps
  const [tidied, setTidied] = useState<'low' | 'high' | null>(null);
  const said = outside || tidied;
  // backspacing hands up each shorter number, so a box left empty goes back to the goal it had on focus
  const before = useRef(goal);

  // a goal set some other way, such as the My Goal chip, rewrites the box. one the box handed up leaves it be
  useEffect(() => {
    setText((last) => (goalOf(last) === goal ? last : String(goal)));
  }, [goal]);

  return (
    <>
      <label class="plugin-editor-goal">
        <span>Goal</span>
        <input
          type="number"
          min={GOAL_MIN}
          max={GOAL_MAX}
          step="0.1"
          inputMode="decimal"
          value={text}
          onFocus={() => {
            before.current = goal;
          }}
          onInput={(event) => {
            const next = (event.target as HTMLInputElement).value;
            const number = goalOf(next);

            setText(next);

            if (number !== null && goalOutside(number) === null) {
              setTidied(null);

              if (number !== goal) {
                onGoal(number);
              }
            }
          }}
          onBlur={() => {
            const settled = settledGoal(text, before.current);

            setTidied(outside);
            setText(String(settled));

            if (settled !== goal) {
              onGoal(settled);
            }
          }}
        />
      </label>
      {said && (
        <p class="plugin-editor-help" role="status">
          {said === 'low' ? 'A goal has to be above zero. The lowest is ' + GOAL_MIN + '.' : 'The highest goal is ' + GOAL_MAX + '.'}
        </p>
      )}
    </>
  );
}
