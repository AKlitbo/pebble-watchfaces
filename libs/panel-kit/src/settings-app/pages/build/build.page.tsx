/**
 * The Build page: the watch with the open layout on it, and Add Panels under it, where a tile is dragged or
 * tapped onto the watch. The shell's frame places the watch's card and keeps it pinned on an upright phone.
 */

import { Section } from '../../../../paf/plugins/settings/app/components/section/section.component.tsx';
import { ClearAll } from '../../../../paf/plugins/settings/app/components/section/clear-all.component.tsx';
import type { AppState } from '../../app.state.ts';
import { Palette } from './components/palette/palette.component.tsx';
import { WatchPin, WatchPreview } from './components/watch-preview/watch-preview.component.tsx';

/** What both of the Build page's cards draw from. */
interface Props {
  app: AppState;
}

/**
 * The watch's card, with the pin where the phone can pin the watch.
 *
 * @param props The shell's state and actions.
 * @return The card.
 */
export function WatchSection({ app }: Props) {
  return (
    <Section id="watch" title="Watch" action={app.pinnable ? <WatchPin /> : undefined}>
      <WatchPreview watchRef={app.watch} scale={app.watchScale} pinned={app.pinned} drag={app.drag} onPress={app.start} onActivate={app.activate} onOpenSlot={app.openSlot} landed={app.landed} />
    </Section>
  );
}

/**
 * The Add Panels card, with Clear All for the open layout.
 *
 * @param props The shell's state and actions.
 * @return The card.
 */
export function BuildHome({ app }: Props) {
  const { state, doc, change } = app.store;
  const covered = state.editing !== null || state.page !== null;

  return (
    // its header scrolls away under the pinned watch, so the riding watch is the only bar over the tiles
    <div class="build-home" inert={app.wide && covered}>
      <Section id="add" title="Add Panels" action={<ClearAll disabled={doc.layouts[state.open].blocks.length === 0} onClear={() => change({ type: 'clearAll', layout: state.open })} />}>
        <Palette onPress={app.start} onActivate={app.activate} />
      </Section>
    </div>
  );
}
