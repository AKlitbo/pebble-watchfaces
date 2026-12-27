/**
 * The Plugins & Complications page: the readings bar, then two tabs so the page stays short. The
 * Complications tab has a row for each complication, saying what it shows, and its Edit opens its edit view.
 * The Plugin Panels tab holds the panels the wearer has made. Placing one never leaves the page, and the
 * card's line turns to say where it went.
 */

import { memo } from 'preact/compat';
import type { PanelDef } from '../../../../paf/ts/readings/plugin-panels';
import { SIZE_PX, sizeText } from '../../model/grid';
import { fitBox } from '../../model/shape';
import { READINGS_MAX } from '../../plugin/model';
import { useStore } from '../../store/context';
import { layoutName } from '../../store/doc';
import type { Tile } from '../../store/doc';
import { MoreMenu } from '../more-menu/more-menu.tsx';
import { PanelPicture } from '../panel-picture/panel-picture.tsx';
import { pluginPicture } from '../panel-picture/panel-picture.ts';
import { Section } from '../section/section.tsx';
import { rowLine, rowSize, usePluginArea } from './plugin-area.ts';
import type { ComplicationRow, Meter, Placing, Variation } from './plugin-area.ts';
import './plugin-area.scss';

type Area = ReturnType<typeof usePluginArea>;

// the widest a card's picture draws, so a wide panel leaves its card room for its words
const CARD_PICTURE = { width: 140 };

/**
 * The Plugins & Complications page for the open layout. It stays mounted under Build once opened, so a
 * drag on the builder never redraws it.
 *
 * @return The page.
 */
export const PluginArea = memo(function PluginArea() {
  const area = usePluginArea();
  const { meter } = area;

  return (
    <div class="plugin-area">
      <Section
        id="panels"
        title="Panels"
        foot={
          area.tab === 'plugins' && (
            <div class="plugin-area-share">
              <button type="button" class="plugin-area-button" onClick={area.importPanels}>
                Import Panels
              </button>
              <button type="button" class="plugin-area-button" disabled={area.panels.length === 0} onClick={area.exportAll}>
                Export All
              </button>
            </div>
          )
        }
      >
        <ReadingsBar meter={meter} />

        <div class="plugin-area-tabs" role="group" aria-label="Show">
          <button type="button" class="plugin-area-tab" aria-pressed={area.tab === 'complications'} onClick={() => area.setTab('complications')}>
            Complications · {area.picked}
          </button>
          <button type="button" class="plugin-area-tab" aria-pressed={area.tab === 'plugins'} onClick={() => area.setTab('plugins')}>
            Plugin Panels · {area.panels.length}
          </button>
        </div>

        {area.tab === 'complications' && (
          <div class="plugin-area-pane">
            <p class="plugin-area-help">
              Pick what each one shows in the Pebble app, under Watch Settings, Complications.{area.away && ' Here each one is a numbered stand in, and the watch shows its pick.'}
            </p>
            <ul class="plugin-area-slots">
              {area.complications.map((row) => (
                <ComplicationItem key={row.number} area={area} row={row} />
              ))}
            </ul>
          </div>
        )}

        {area.tab === 'plugins' && (
          <div class="plugin-area-pane">
            {/* with no phone there is no plugin to read, so a new panel could never pick a reading */}
            {area.away ? (
              <p class="plugin-area-help">Plugin panels are made on your phone, where your plugins are. Import a backup from your phone to place and style the ones you made there.</p>
            ) : (
              <button type="button" class="plugin-area-new" onClick={area.create}>
                + New Plugin Panel
              </button>
            )}
            {area.panels.length === 0 && !area.away && <p class="plugin-area-empty">A plugin panel shows readings from a plugin on your phone. None made yet.</p>}
            <ul class="plugin-area-cards">
              {area.panels.map(({ panel, summary, onLayout, place }) => (
                <PanelCard key={panel.id} area={area} panel={panel} summary={summary} placing={{ onLayout, place }} />
              ))}
            </ul>
          </div>
        )}
      </Section>
    </div>
  );
});

/**
 * How many of the watch's plugin readings the placed panels take, as a pip for each reading the watch has
 * with a short line under it. It goes amber as it nears the limit and red once full with the reason. The
 * plugin editor shows the same bar.
 *
 * @param props The readings bar.
 * @return The bar.
 */
export function ReadingsBar({ meter }: { meter: Meter }) {
  const pips = [];

  for (let index = 0; index < READINGS_MAX; index++) {
    pips.push(<span key={index} class={'plugin-area-pip' + (index < meter.lit ? ' is-lit' : '')} />);
  }

  return (
    <div class={'plugin-area-readings is-' + meter.level}>
      {/* the line already says the count, so the pips are only for the eye */}
      <span class="plugin-area-pips" aria-hidden="true">
        {pips}
      </span>
      <p class="plugin-area-readings-line">{meter.line}</p>
    </div>
  );
}

/** A Place button, greyed with its reason read out when the panel cannot go on. */
function PlaceButton({ id, placing, label = '+ Place', onPlace }: { id: string; placing: Placing; label?: string; onPlace: (tile: Tile) => void }) {
  const tile = placing.tile;

  return (
    <button type="button" class="plugin-area-place" disabled={!tile} aria-describedby={placing.reason ? id + '-reason' : undefined} onClick={() => tile && onPlace(tile)}>
      {label}
    </button>
  );
}

/**
 * A card's main button: the panel's picture and its lines of words, with the badge saying it is on the open
 * layout under them when given. A tap opens its editor.
 */
function CardMain({ panel, title, line, on, spoken, onOpen }: { panel: PanelDef; title: string; line: string; on?: string; spoken?: string; onOpen: () => void }) {
  const { doc, state, catalogue, shape } = useStore();
  const theme = doc.layouts[state.open].theme;
  const shown = fitBox(SIZE_PX[panel.size], CARD_PICTURE, 1);

  return (
    <button type="button" class="plugin-area-card-main" aria-label={spoken ? spoken + ', ' + line : undefined} onClick={onOpen}>
      <span class="plugin-area-card-picture" style={shown}>
        <PanelPicture picture={pluginPicture(panel, catalogue, theme, shape.round !== null)} width={shown.width} height={shown.height} />
      </span>
      <span class="plugin-area-card-text">
        <span class="plugin-area-card-title">{title}</span>
        <span class="plugin-area-card-line">{line}</span>
        {on && <span class="plugin-area-card-on">{on}</span>}
      </span>
    </button>
  );
}

interface CardProps {
  area: Area;
  panel: PanelDef;
  /** The card's first line, the panel's name unless given. */
  title?: string;
  /** What a screen reader calls the panel, its title unless given. */
  spoken?: string;
  summary: string;
  /** Whether it is on the open layout and whether it can go on, for a card that offers Place. */
  placing?: { onLayout: boolean; place: Placing };
  /** Whether a variation's complication has something assigned, which decides what its menu offers. */
  assigned?: boolean;
}

/**
 * One panel's card: its picture, name, and where it sits, then a row of Place, Edit, and the rest under a
 * menu. Every card's row runs its full width with the ⋯ at the right end, so the buttons line up card to card.
 * A panel already on the open layout says so where Place would be, so its line leaves that layout out.
 */
function PanelCard({ area, panel, title, spoken, summary, placing, assigned = true }: CardProps) {
  const id = 'plugin-area-p' + panel.id;
  const name = spoken || title || panel.name;
  const edit = () => area.edit(panel);

  return (
    <li class={'plugin-area-card' + (area.focused === panel.id ? ' is-focused' : '')}>
      <CardMain panel={panel} title={title || panel.name} line={summary} spoken={spoken} onOpen={edit} />
      <span class="plugin-area-card-tools">
        {placing && placing.onLayout && <span class="plugin-area-on">✓ On {area.layoutName}</span>}
        {placing && !placing.onLayout && <PlaceButton id={id} placing={placing.place} onPlace={(tile) => area.place(tile, panel.name)} />}
        <button type="button" class="plugin-area-edit" aria-label={'Edit ' + name} onClick={edit}>
          Edit
        </button>
        <MoreMenu label={'More for ' + name} items={menuOf(area, panel, assigned)} />
      </span>
      {placing && !placing.onLayout && placing.place.reason && (
        <p class="plugin-area-reason" id={id + '-reason'}>
          {placing.place.reason}
        </p>
      )}
    </li>
  );
}

/**
 * One complication's row. A picked one has the picture of the size the open layout shows, or else its first
 * styled size, its words, and an Edit at the right end, and a tap on either opens its edit view at that size. One
 * unassigned in the Pebble app offers nothing new, since nothing places it, and still lists the variations it
 * has, so the wearer can delete them.
 */
function ComplicationItem({ area, row }: { area: Area; row: ComplicationRow }) {
  const id = 'plugin-area-c' + row.number;
  const title = 'Complication ' + row.number;

  if (row.picked) {
    const focused = row.variations.some((variation) => variation.panel.id === area.focused);

    return (
      <li class={'plugin-area-card is-row' + (focused ? ' is-focused' : '')}>
        <span class="plugin-area-card-row">
          <CardMain panel={rowSize(row).panel} title={title} line={rowLine(row)} on={row.onLayout ? '✓ On ' + area.layoutName : undefined} onOpen={() => area.open(row)} />
          <button type="button" class="plugin-area-edit is-end" aria-label={'Edit ' + title} onClick={() => area.open(row)}>
            Edit
          </button>
        </span>
        {row.extra.length > 0 && <Leftovers area={area} title={title} variations={row.extra} help="No size shows these. Delete the ones you do not need." assigned />}
      </li>
    );
  }

  return (
    <li class="plugin-area-slot" aria-labelledby={id + '-title'}>
      <p class="plugin-area-slot-head">
        <span class="plugin-area-row-title" id={id + '-title'}>
          {title}
        </span>
        <span class="plugin-area-row-line">{row.is}</span>
      </p>
      {row.variations.length > 0 && <Leftovers area={area} title={title} variations={row.variations} help="These show nothing on the watch until it is assigned again." assigned={false} />}
    </li>
  );
}

/** Variations a complication's row lists under it, each with its own card, so the wearer can still delete them. */
function Leftovers({ area, title, variations, help, assigned }: { area: Area; title: string; variations: Variation[]; help: string; assigned: boolean }) {
  return (
    <>
      <p class="plugin-area-help">{help}</p>
      <ul class="plugin-area-cards is-nested">
        {variations.map((variation) => {
          const size = area.sizeName(variation.panel.size) + ' ' + variation.size;

          return <PanelCard key={variation.panel.id} area={area} panel={variation.panel} title={size} spoken={title + ' at ' + size} summary={variation.where} assigned={assigned} />;
        })}
      </ul>
    </>
  );
}

/**
 * A card's ⋯ menu, with what each item does to the panel. A variation is never duplicated, since its
 * complication has one at each size and a copy would sit at the same size. A variation of an unassigned
 * complication shows nothing, so its menu only offers to delete it.
 */
function menuOf(area: Area, panel: PanelDef, assigned: boolean) {
  const duplicate = { label: 'Duplicate', onPick: () => area.duplicate(panel) };
  const exportOne = { label: 'Export', onPick: () => area.exportOne(panel) };
  const remove = { label: 'Delete', onPick: () => area.remove(panel), danger: true };

  if (panel.complication === undefined) {
    return [duplicate, exportOne, remove];
  }

  return assigned ? [exportOne, remove] : [remove];
}

interface PlacingProps {
  row: ComplicationRow;
  /** The size in view, by its place in the row's sizes. */
  at: number;
  onPlace: () => void;
  /** Takes the size in view off the open layout, or none while the panel in view is not the one it shows. */
  onRemove?: () => void;
}

/**
 * Where a complication sits at the size in view, for its edit view: Place at that size, or the badge saying
 * the open layout shows it with Remove beside it, then where else the size sits, why it cannot go on, and the
 * warning on a variation whose pick changed in the Pebble app under its own header text or a goal. A save stamps
 * the variation with the pick it shows now, so the warning stays until the wearer keeps a change at that size.
 *
 * @param props The complication, the size in view, and what Place and Remove do.
 * @return The lines.
 */
export function ComplicationPlacing({ row, at, onPlace, onRemove }: PlacingProps) {
  const { doc, state } = useStore();
  const tab = row.sizes[at];
  const id = 'plugin-area-c' + row.number;
  const layout = layoutName(doc, state.open);
  const shownAt = row.sizes.find((each) => each.onWatch);

  return (
    <>
      <span class="plugin-area-card-tools">
        {tab.onWatch && <span class="plugin-area-on">✓ On {layout}</span>}
        {/* the foot's Delete takes the size off every layout, so Remove is the way off this one alone */}
        {tab.onWatch && onRemove && (
          <button type="button" class="plugin-area-remove" aria-label={'Remove ' + sizeText(tab.size) + ' from ' + layout} onClick={onRemove}>
            Remove
          </button>
        )}
        {/* the open layout shows it at another size, which a swap on the watch changes */}
        {!tab.onWatch && row.onLayout && (
          <span class="plugin-area-on">
            ✓ On {layout}
            {shownAt ? ' at ' + sizeText(shownAt.size) : ''}
          </span>
        )}
        {!row.onLayout && <PlaceButton id={id} placing={tab.place} label={'+ Place ' + sizeText(tab.size)} onPlace={onPlace} />}
      </span>
      {/* a variation can sit on other layouts too, and Delete takes it off every one of them */}
      {tab.where && <p class="plugin-area-where">{tab.onWatch ? 'Also ' + tab.where : sizeText(tab.size) + ' is ' + tab.where}</p>}
      {!row.onLayout && tab.place.reason && (
        <p class="plugin-area-reason" id={id + '-reason'}>
          {tab.place.reason}
        </p>
      )}
      {tab.warning && (
        <p class="plugin-area-warning">
          <span aria-hidden="true">⚠</span> {tab.warning}
        </p>
      )}
    </>
  );
}
