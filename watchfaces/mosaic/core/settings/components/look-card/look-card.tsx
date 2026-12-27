/**
 * The body of a built-in panel's card on the Look page: its size tabs, the picked size's picture with its
 * Header and Border switches, and the Colours row. The card around it keeps its own name line and its own
 * buttons. A complication's edit view takes the same size tabs.
 */

import type { Picture } from '../panel-picture/panel-picture.ts';
import { PanelPicture } from '../panel-picture/panel-picture.tsx';
import { ColoursRow } from '../colours-row/colours-row.tsx';
import type { StripSwatch } from '../swatch-strip/swatch-strip.tsx';
import './look-card.scss';

interface FlagProps {
  /** What the control turns on, Header or Border. */
  name: string;
  /** The size or panel it belongs to, read out but not shown. */
  owner: string;
  on: boolean;
  onToggle: () => void;
}

/**
 * A header or border switch with its name beside it, the same switch as every settings row's. Every one is
 * the same width and at least a finger tall, so a column of them lines up. Look, the placed panel sheet, and
 * the plugin editor all draw this one, edge and all.
 *
 * @param props What it turns on, whose it is, whether it is on, and what a tap does.
 * @return The switch.
 */
export function Flag({ name, owner, on, onToggle }: FlagProps) {
  return (
    <button type="button" class="look-card-flag" aria-pressed={on} onClick={onToggle}>
      <span class="look-card-hidden">{owner} </span>
      <span class="look-card-flag-switch" aria-hidden="true" />
      <span class="look-card-flag-name">{name}</span>
    </button>
  );
}

/**
 * A size the watch never heads, said quietly in the Header switch's place and at its width.
 *
 * @return The note.
 */
export function FlagNote() {
  return <span class="look-card-flag-note">No header at this size</span>;
}

/** One size tab. */
export interface CardTab {
  label: string;
  /** A short line under the size, such as its grid and On Watch, or none. */
  mark?: string;
  /** Whether the mark is said quietly, as for a size the watch is not showing. */
  quiet?: boolean;
}

/**
 * A size tab named the way the palette names a size: the face's name for it, with its grid under it and a
 * note such as On Watch beside the grid. Look and the complication editor both build their tabs with it, so
 * the two never name one size two ways.
 *
 * @param name The face's name for the size, such as Small.
 * @param grid The size as the grid it takes, such as 1×2.
 * @param note A short note beside the grid, such as On Watch, or none.
 * @param quiet Whether the line under the name is said quietly.
 * @return The tab.
 */
export function sizeTab(name: string, grid: string, note: string | undefined, quiet: boolean): CardTab {
  // the dot and the note's own words never part, so a strip of four tabs breaks the line before the dot,
  // leaving neither the dot at a line's end nor On Watch split
  return { label: name, mark: note ? grid + ' ·\u00a0' + note.replace(/ /g, '\u00a0') : grid, quiet };
}

/** A switch on the card, or null for a size the watch never heads. */
interface Switch {
  on: boolean;
  onToggle: () => void;
}

interface Props {
  /** The card's page id, which the tabs and the box hang their own ids off. */
  id: string;
  /** The panel's name, read out with the tabs, the switches, and the Colours row. */
  name: string;
  tabs: CardTab[];
  /** The tab picked, by its place in the list. */
  at: number;
  onPick: (index: number) => void;
  /** The picked size's picture and its box, the picture null for a size with nothing to draw. */
  shown: { picture: Picture | null; width: number; height: number };
  /** A name under the picture, for a picture that belongs to another panel. */
  caption?: string;
  /** Whose the switches are, such as the panel and its size, read out but not shown. */
  owner: string;
  header: Switch | null;
  border: Switch;
  swatches: StripSwatch<string>[];
  onColours: () => void;
}

interface TabsProps {
  /** The page id the tabs hang their own ids off. */
  id: string;
  /** The panel's name, read out with the tabs. */
  name: string;
  tabs: CardTab[];
  /** The tab picked, by its place in the list. */
  at: number;
  /** Picks a tab, and hands back false for a pick that was turned away, which leaves the focus where it is. */
  onPick: (index: number) => boolean | void;
  /** The id of what the tabs show, or none for tabs that change the whole view. */
  controls?: string;
}

/**
 * A strip of size tabs. The arrow keys move along them, as a screen reader expects of a tab strip.
 *
 * @param props The tabs, the one picked, and what a tap does.
 * @return The strip.
 */
export function SizeTabs({ id, name, tabs, at, onPick, controls }: TabsProps) {
  const tabId = (index: number) => id + '-size-' + index;

  const onTabKey = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;

    if (step === 0) {
      return;
    }

    event.preventDefault();

    const next = (at + step + tabs.length) % tabs.length;

    if (onPick(next) !== false) {
      document.getElementById(tabId(next))?.focus({ preventScroll: true });
    }
  };

  return (
    <div class="look-card-tabs" role="tablist" aria-label={name + ' sizes'}>
      {tabs.map((tab, index) => (
        <button key={index} type="button" role="tab" class="look-card-tab" id={tabId(index)} aria-selected={index === at} aria-controls={controls} tabIndex={index === at ? 0 : -1} onClick={() => onPick(index)} onKeyDown={onTabKey}>
          <span>{tab.label}</span>
          {tab.mark && <span class={'look-card-tab-mark' + (tab.quiet ? ' is-quiet' : '')}>{tab.mark}</span>}
        </button>
      ))}
    </div>
  );
}

/**
 * The card's body. A card with one size has no tabs and its box stands alone.
 *
 * @param props The tabs, the picture, the switches, and the colours.
 * @return The body.
 */
export function LookCard({ id, name, tabs, at, onPick, shown, caption, owner, header, border, swatches, onColours }: Props) {
  const many = tabs.length > 1;

  return (
    <>
      {many && <SizeTabs id={id} name={name} tabs={tabs} at={at} onPick={onPick} controls={id + '-pane'} />}
      <div class={'look-card-pane' + (many ? '' : ' is-alone')} id={id + '-pane'} role={many ? 'tabpanel' : undefined} aria-labelledby={many ? id + '-size-' + at : undefined}>
        <span class="look-card-shot" style={{ width: shown.width, height: shown.height }}>
          {shown.picture && <PanelPicture picture={shown.picture} width={shown.width} height={shown.height} />}
        </span>
        {caption && <span class="look-card-caption">{caption}</span>}
        <div class="look-card-flags">
          {header ? <Flag name="Header" owner={owner} on={header.on} onToggle={header.onToggle} /> : <FlagNote />}
          <Flag name="Border" owner={owner} on={border.on} onToggle={border.onToggle} />
        </div>
      </div>
      <div class="look-card-colours">
        <ColoursRow owner={name} swatches={swatches} unset="Theme" onOpen={onColours} />
      </div>
    </>
  );
}
