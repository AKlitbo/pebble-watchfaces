/**
 * The Look tab for the setup open in the pill: its scene as a grid of pictures in its palette, the palettes by day
 * and by night on its scene with Shuffle after them, its layout and Quick View, and its stats spots with a preview of
 * the row. Style follows, the rows the watch keeps once for every setup.
 */

import { memo } from 'preact/compat';
import { useMemo } from 'preact/hooks';
import { PictureCard } from '../../../../paf/plugins/settings/app/components/picture-card/picture-card.component.tsx';
import { Section } from '../../../../paf/plugins/settings/app/components/section/section.component.tsx';
import { useFace, useShell } from '../../../../paf/plugins/settings/app/context.tsx';
import { SelectRow } from '../../../../paf/plugins/settings/app/rows/settings-rows/settings-rows.component.tsx';
import { SettingsRows } from '../../../../paf/plugins/settings/app/rows/settings-rows/settings-rows.component.tsx';
import { layoutRows, spotNotes, styleRows } from '../../app.sections';
import { PaletteCard } from '../../components/palette-card/palette-card.component.tsx';
import { ShuffleCard } from '../../components/shuffle-card/shuffle-card.component.tsx';
import { SpotPick } from '../../components/spot-pick/spot-pick.component.tsx';
import { rowCaption, shownSpots, spotMark, spotOptions, spotViews } from '../../components/spot-row/spot-row';
import { SpotRow } from '../../components/spot-row/spot-row.component.tsx';
import type { HorizonChange, HorizonFace } from '../../models/doc.models';
import { SPOT_KEYS } from '../../models/spots';
import { LOOK_KEYS } from '../../services/read';
import { badgeOf, paletteCards, sceneCards, shuffleCard, watchSpots } from './look';
import './look.page.scss';

/** The watch's screen, 200 by 228, which every Pebble Time 2 shot is. */
const ASPECT = '200 / 228';

/** The Clock Only layout, which leaves the stats row off. */
const CLOCK_ONLY = 2;

interface Props {
  /** The setup open in the pill, which every pick here lands in. */
  open: number;
  /** Opens the Setups sheet, offered when the open setup is empty. */
  openSetups?: () => void;
}

/**
 * The Look tab for the open setup.
 *
 * @param props The open setup, and what opens the Setups sheet.
 * @return The page.
 */
export const LookPage = memo(function Look({ open, openSetups }: Props) {
  const { page, platform, doc, catalogue } = useShell<HorizonFace, HorizonChange, unknown, never>();
  const { face, change } = useFace<HorizonFace, HorizonChange>();
  const setup = face.setups[open];
  const look = setup ? setup.look : null;
  const badge = badgeOf(face, open);
  const round = platform === 'gabbro';
  const style = useMemo(() => styleRows(page.sections), [page]);
  const layouts = useMemo(() => layoutRows(page.sections), [page]);
  const notes = useMemo(() => spotNotes(page.sections), [page]);
  const styleSection = style && (
    <Section id="look-style" title="Style" status="Every Setup">
      <p class="look-help">These stay the same whichever setup is on the watch.</p>
      <SettingsRows section={style} />
    </Section>
  );

  if (!look) {
    return (
      <div class="look">
        <Section id="look-scene" title="Scene" status={badge}>
          <p class="look-help">Setup {open + 1} is empty. Pick what it starts from in Setups, then choose its look here.</p>
          {openSetups && (
            <button type="button" class="look-button" data-part="button" onClick={openSetups}>
              Open Setups
            </button>
          )}
        </Section>
        {styleSection}
      </div>
    );
  }

  const complications = catalogue.complications || [];
  const spots = watchSpots(look.spots, platform);
  const options = spotOptions(platform, complications);
  const views = spotViews(spots, platform, doc.settings, complications);
  const clockOnly = !round && look.layout === CLOCK_ONLY;
  const shuffle = shuffleCard(look, platform);
  // the round watch shows one spot, so only its pick is offered
  const picks = round ? [0] : SPOT_KEYS.map((_key, spot) => spot);
  const labelOf = (spot: number) => page.sections.flatMap((section) => section.rows).find((row) => row.key === SPOT_KEYS[spot])?.label || 'Spot ' + (spot + 1);
  const choose = (key: string, value: string) => {
    const number = parseInt(value, 10);

    change(key === LOOK_KEYS.layout ? { type: 'layout', setup: open, layout: number } : { type: 'quickView', setup: open, quickView: number });
  };

  return (
    <div class="look">
      <Section id="look-scene" title="Scene" status={badge}>
        <p class="look-help">Each scene in this setup's palette, by day.</p>
        <div class="look-cards is-scenes">
          {sceneCards(page.sections, look, platform).map((card) => (
            <PictureCard key={card.value} name={card.name} picture={card.picture} aspect={ASPECT} round={round} picked={card.picked} onPick={() => change({ type: 'scene', setup: open, scene: card.value })} />
          ))}
        </div>
      </Section>

      <Section id="look-palette" title="Palette" status={badge}>
        <p class="look-help">Day and night, on this setup's scene. The watch swaps between them at sunrise and sunset. Shuffle moves through them all.</p>
        <div class="look-cards is-palettes">
          {paletteCards(page.sections, look, platform).map((card) => (
            <PaletteCard key={card.value} name={card.name} day={card.picture} night={card.night} round={round} picked={card.picked} onPick={() => change({ type: 'palette', setup: open, palette: card.value })} />
          ))}
          <ShuffleCard pictures={shuffle.pictures} round={round} picked={shuffle.picked} onPick={() => change({ type: 'shuffle', setup: open })} />
        </div>
      </Section>

      {layouts.length > 0 && (
        <Section id="look-layout" title="Layout" status={badge}>
          {layouts.map((row) => (
            <SelectRow
              key={row.key}
              label={row.label || ''}
              help={row.help}
              value={String(row.key === LOOK_KEYS.layout ? look.layout : look.quickView)}
              options={row.options || []}
              onChange={(value) => choose(row.key as string, value)}
            />
          ))}
        </Section>
      )}

      <Section id="look-spots" title="Stats Spots" status={badge}>
        <p class="look-help">{round ? 'The reading your scene carries, on its sign, sail, or buoy.' : 'The row under your clock. A spot set to Nothing leaves its room to the others.'}</p>
        <SpotRow views={views} round={round} caption={rowCaption(shownSpots(spots, platform, complications).length, platform, clockOnly)} off={clockOnly} />
        {picks.map((spot) => (
          <SpotPick key={spot} label={labelOf(spot)} value={spots[spot]} options={options} mark={spotMark(spots[spot], complications)} onPick={(pick) => change({ type: 'spot', setup: open, spot, pick })} />
        ))}
        {notes && <SettingsRows section={notes} />}
        {round && <p class="look-help">Pebble Round 2 has no heart rate sensor, so Heart Rate is not offered here.</p>}
      </Section>

      {styleSection}
    </div>
  );
});
