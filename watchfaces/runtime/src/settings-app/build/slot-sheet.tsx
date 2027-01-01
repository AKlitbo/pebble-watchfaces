/**
 * The readout sheet a slot's button opens: what the slot shows now, Swap With for the other three slots three
 * across, Put Back for Default and Nothing, then the readouts to pick from with their chips. Swap With and Put
 * Back sit over the palette, so they are never buried under its tiles, and they stay compact, so the first
 * tiles still show on a phone without scrolling. A tap on a swap, a Put Back, or a readout makes
 * one change on the open setup and closes the sheet.
 */

import { Sheet } from '../../../paf/plugins/settings/app/components/sheet/sheet.tsx';
import { TilePalette } from '../../../paf/plugins/settings/app/components/tile-palette/tile-palette.tsx';
import type { PaletteTileView } from '../../../paf/plugins/settings/app/components/tile-palette/tile-palette.tsx';
import type { RuntimeLook } from '../model/look';
import { useBuild } from './build.tsx';
import { ALL, PALETTE_CHIPS, countText, emptyText, showAllText, tilesFor } from './palette';
import type { Readout } from './readouts';
import { PUT_BACK, defaultLine, readoutName, slotTitle, slotViews } from './slots';
import { PaintedTile, tileAspect, tileScale } from './painted.tsx';

/**
 * A readout as the slot draws it in the look.
 *
 * @param props The readout, the look and slot it is drawn in, and its scale, as PaintedTile takes it.
 * @return The picture.
 */
function TilePicture({ id, look, slot, scale }: { id: number; look: RuntimeLook; slot: number; scale?: number }) {
  return <PaintedTile class="rb-tile-shot" readout={id} name={readoutName(id)} look={look} slot={slot} scale={scale} />;
}

/** The widest the Now tile draws beside its name on a 360 px phone. */
const NOW_MOST = 180;

/**
 * The readout sheet, or nothing while no slot's sheet is open.
 *
 * @return The sheet.
 */
export function SlotSheet() {
  const build = useBuild();
  const { look, slot, chip } = build;

  if (!look || slot < 0) {
    return null;
  }

  const views = slotViews(look);
  const here = views[slot];
  const tiles = tilesFor(chip);
  const showAll = showAllText(chip);
  const view = (readout: Readout): PaletteTileView => {
    const picked = !here.isDefault && readout.id === here.pick;

    return {
      key: 'readout-' + readout.id,
      title: readout.name,
      spoken: readout.name + (picked ? ', in this slot' : ''),
      picture: <TilePicture id={readout.id} look={look} slot={slot} />,
      placed: false,
      noRoom: false,
      picked,
    };
  };

  return (
    <Sheet title={slotTitle(slot)} onClose={build.closeSlot}>
      <div class="rb-sheet">
        <div class="rb-now">
          <TilePicture id={here.shown} look={look} slot={slot} scale={tileScale(look.desktop, slot, NOW_MOST)} />
          <span class="rb-now-text">
            <span class="rb-now-name">{here.name}</span>
            {here.isDefault && <span class="rb-now-tag">Default</span>}
          </span>
        </div>

        <div class="rb-group" role="group" aria-label="Swap with">
          <span class="rb-group-title">Swap With</span>
          <div class="rb-swaps">
            {views
              .filter((other) => other.slot !== slot)
              .map((other) => (
                <button key={other.slot} type="button" class="rb-swap" data-part="button" aria-label={slotTitle(other.slot) + ': ' + other.name} onClick={() => build.swap(other.slot)}>
                  <TilePicture id={other.shown} look={look} slot={other.slot} scale={1} />
                  <span class="rb-swap-name" aria-hidden="true">
                    {other.slot + 1 + ': ' + other.short}
                  </span>
                </button>
              ))}
          </div>
        </div>

        <div class="rb-group" role="group" aria-label="Put back">
          <span class="rb-group-title">Put Back</span>
          <div class="rb-put-back">
            {PUT_BACK.map((each) => (
              <button key={each.pick} type="button" class="rb-put" data-part="chip" aria-pressed={here.pick === each.pick} onClick={() => build.pick(each.pick)}>
                {each.name}
              </button>
            ))}
          </div>
          <p class="rb-help">{defaultLine(look, slot)}</p>
        </div>

        <TilePalette<Readout>
          sizes={[]}
          size=""
          pickSize={() => undefined}
          chips={PALETTE_CHIPS}
          chip={chip}
          pickChip={build.pickChip}
          noRoom={null}
          wide={false}
          aspect={tileAspect(look.desktop, slot)}
          tiles={tiles}
          empty={emptyText(chip)}
          view={view}
          onPress={() => undefined}
          onActivate={(readout) => build.pick(readout.id)}
          status={{ text: countText(chip, tiles.length), all: showAll ? { label: showAll, onClick: () => build.pickChip(ALL) } : undefined }}
        />
      </div>
    </Sheet>
  );
}
