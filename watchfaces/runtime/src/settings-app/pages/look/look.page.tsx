/**
 * The Look page: the open setup's Desktop as a grid of pictures, the looks of that desktop, then Style, the
 * settings the watch keeps once for every setup. The desktop comes first, since it decides which looks show.
 */

import { memo } from 'preact/compat';
import { useMemo } from 'preact/hooks';
import { useFace, useShell } from '../../../../paf/plugins/settings/app/context';
import { PictureCard } from '../../../../paf/plugins/settings/app/components/picture-card/picture-card.component.tsx';
import { Section } from '../../../../paf/plugins/settings/app/components/section/section.component.tsx';
import { SettingsRows } from '../../../../paf/plugins/settings/app/rows/settings-rows/settings-rows.component.tsx';
import type { RuntimeChange, RuntimeFace } from '../../models/doc.models';
import { badgeOf, desktopCards, desktopChange, styleRows, themeCards, themeChange } from './look.ts';
import type { LookPictures } from './look-pictures';
import './look.page.scss';

/** The watch's screen, 200 by 228, which every picture is. */
const ASPECT = '200 / 228';

interface Props {
  /** The setup open on the Build page, which every pick here lands in. */
  open: number;
  /** Where the pictures come from. */
  pictures: LookPictures;
  /** Opens the Setups sheet, offered when the open setup is empty. */
  openSetups?: () => void;
}

/**
 * The Look page for the open setup.
 *
 * @param props The open setup, where the pictures come from, and what opens the Setups sheet.
 * @return The page.
 */
export const LookPage = memo(function Look({ open, pictures, openSetups }: Props) {
  const { face, change } = useFace<RuntimeFace, RuntimeChange>();
  const { page } = useShell<RuntimeFace, RuntimeChange, unknown, never>();
  const setup = face.setups[open];
  const look = setup ? setup.look : null;
  const badge = badgeOf(face, open);
  const desktop = look ? look.desktop : null;
  const style = useMemo(() => ({ id: 'look-style-rows', title: 'Style', rows: styleRows(page, desktop) }), [page, desktop]);
  const styleSection = style.rows.length > 0 && (
    <Section id="look-style" title="Style" status="Every Setup">
      {/* the pictures are painted with the standard battery and connection icon, so the line says only the watch shows the picks */}
      <p class="look-help">Your watch shows what you pick here. The pictures keep the standard battery and connection icon.</p>
      <SettingsRows section={style} />
    </Section>
  );

  if (!look) {
    return (
      <div class="look">
        <Section id="look-desktop" title="Environment" status={badge}>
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

  const themes = themeCards(look, pictures);

  return (
    <div class="look">
      <Section id="look-desktop" title="Environment" status={badge}>
        <div class="look-cards is-desktops">
          {desktopCards(look, pictures).map((card) => (
            <PictureCard key={card.value} name={card.name} picture={card.picture} aspect={ASPECT} picked={card.picked} onPick={() => change(desktopChange(open, card.value))} />
          ))}
        </div>
        <p class="look-help">The four slots keep their readouts in every environment.</p>
      </Section>

      <Section id="look-theme" title={themes.title} status={badge}>
        <div class="look-cards is-themes">
          {themes.cards.map((card) => (
            <PictureCard key={themes.kind + card.value} name={card.name} picture={card.picture} aspect={ASPECT} picked={card.picked} onPick={() => change(themeChange(open, themes.kind, card.value))} />
          ))}
        </div>
        <p class="look-help">{themes.help}</p>
      </Section>

      {styleSection}
    </div>
  );
});
