/**
 * The Build page's Watch section: the watch in the open setup's look, and a button for each of its four
 * slots under it, two across. A slot is only 21 pixels tall on a phone, so the buttons carry the taps rather
 * than the picture, and each names what its slot shows.
 */

import { useShell } from '../../../../paf/plugins/settings/app/context.tsx';
import type { OpenAction, OpenState } from '../../../../paf/plugins/settings/app/library/open-setup';
import { Section } from '../../../../paf/plugins/settings/app/components/section/section.component.tsx';
import { SETUPS_SHEET } from '../../../../paf/plugins/settings/app/library/setups';
import type { RuntimeChange, RuntimeFace } from '../../models/doc.models';
import { slotTitle } from '../../models/runtime-look';
import type { RuntimeLook } from '../../models/runtime-look';
import type { PluginWords } from '../../components/screen/plugin-shows';
import { useBuild } from './build.page.tsx';
import { slotCard, slotViews } from './slots';
import { WatchScreen } from '../../components/screen/screen.component.tsx';
import './build.page.scss';

/** What the Watch section says over the watch. */
export const WATCH_HINT = 'Tap a slot under Add Readouts to pick what it shows.';

/**
 * What the Watch section says under the watch, which shows made up readings for Runtime's own readouts. A plugin
 * readout shows the phone's last copy of its reading.
 */
export const WATCH_SAMPLE = "Your readings show on your watch. The picture keeps a standard sample of Runtime's own readouts.";

/** What the Watch section says for an empty setup. */
export const EMPTY_SETUP = 'This setup is empty. Pick what it starts from in Setups.';

/**
 * The watch in a look, at the screen's own shape, with the readout each slot shows set in.
 *
 * @param props The look, the library and the phone's readings for a slot holding a plugin readout, and whether
 *   the look is the one the watch wears in Quiet Time.
 * @return The picture.
 */
export function WatchPicture({ look, words, quiet = false }: { look: RuntimeLook; words: PluginWords; quiet?: boolean }) {
  const shown = slotViews(look, words.library).map((view) => view.shown);

  return <WatchScreen class="rb-watch-shot" look={look} shown={shown} words={words} quiet={quiet} />;
}

/**
 * The Watch section, with the open setup's watch and its slots, or a way to start an empty setup.
 *
 * @return The section.
 */
export function WatchSection() {
  const build = useBuild();
  const { dispatch, doc } = useShell<RuntimeFace, RuntimeChange, OpenState, OpenAction>();
  const { look } = build;
  // the Quiet Time setup shows as the watch wears it then, unless it is the Day setup too, which it wears more
  const quiet = doc.face.quiet === build.open && doc.face.day !== build.open;

  if (!look) {
    return (
      <Section id="watch" title="Watch">
        <p class="rb-hint">{EMPTY_SETUP}</p>
        <button type="button" class="rb-start" data-part="button" onClick={() => dispatch({ type: 'sheet', sheet: SETUPS_SHEET })}>
          Open Setups
        </button>
      </Section>
    );
  }

  return (
    <Section id="watch" title="Watch">
      <p class="rb-hint">{WATCH_HINT}</p>
      <div class="rb-watch">
        <WatchPicture look={look} words={build.words} quiet={quiet} />
      </div>
    </Section>
  );
}

/**
 * The Add Readouts section under the watch, with a tile per slot that opens its sheet. It sits where
 * the other faces keep Add Panels, so every face's Build page reads the same way down.
 *
 * @return The section, or nothing for an empty setup.
 */
export function SlotsSection() {
  const build = useBuild();
  const { look } = build;

  if (!look) {
    return null;
  }

  return (
    <Section id="add" title="Add Readouts">
      <p class="rb-hint">{WATCH_SAMPLE}</p>
      <div class="rb-slots" role="group" aria-label="Slots">
        {slotViews(look, build.words.library).map((view) => {
          const card = slotCard(view, build.words.catalogue);

          return (
            <button
              key={view.slot}
              type="button"
              class="rb-slot"
              data-part="button"
              aria-label={slotTitle(view.slot) + ': ' + view.name + (card.line ? ', ' + card.line : '')}
              aria-haspopup="dialog"
              aria-expanded={build.slot === view.slot}
              onClick={() => build.openSlot(view.slot)}
            >
              <span class="rb-slot-number" aria-hidden="true">
                {view.slot + 1}
              </span>
              <span class="rb-slot-text" aria-hidden="true">
                <span class="rb-slot-name">{card.name}</span>
                {card.line && <span class="rb-slot-tag">{card.line}</span>}
              </span>
            </button>
          );
        })}
      </div>
    </Section>
  );
}
