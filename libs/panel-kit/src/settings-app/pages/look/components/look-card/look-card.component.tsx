/**
 * The body of a built-in panel's card on the Look page: its size tabs, the picked size's picture with its
 * Header and Border switches, and the Colours row. The card around it keeps its own name line and its own
 * buttons. A complication's edit view takes the same size tabs.
 */

import type { Picture } from '../../../../components/panel-picture/panel-picture.ts';
import { PanelPicture } from '../../../../components/panel-picture/panel-picture.component.tsx';
import { ColoursRow } from '../colours-row/colours-row.component.tsx';
import type { StripSwatch } from '../../../../../../paf/plugins/settings/app/colour/swatch-strip/swatch-strip.component.tsx';
import { Flag } from '../../../../../../paf/plugins/settings/app/components/flag/flag.component.tsx';
import { FlagNote } from '../../../../components/flag-note/flag-note.component.tsx';
import { SizeTabs } from '../../../../../../paf/plugins/settings/app/components/size-tabs/size-tabs.component.tsx';
import type { SizeTab } from '../../../../../../paf/plugins/settings/app/components/size-tabs/size-tabs.component.tsx';
import './look-card.component.scss';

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
  tabs: SizeTab[];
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
