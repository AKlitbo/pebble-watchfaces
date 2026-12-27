/**
 * The whole app: Build underneath, with the top bar, the watch, and the palette under it, and the
 * Plugins, Look, and Settings pages that open over it from the bar along the foot. Nothing scrolls
 * sideways.
 */

import { memo } from 'preact/compat';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { complicationPanel } from '../../plugin/model';
import type { DragState } from '../../drag';
import type { Section as PageSection } from '../../model/page';
import { scaled } from '../../model/shape';
import { useStore } from '../../store/context';
import { Appearance } from '../appearance/appearance.tsx';
import { BackupCard } from '../backup-card/backup-card.tsx';
import { LayoutsSheet } from '../layouts-sheet/layouts-sheet.tsx';
import { Palette } from '../palette/palette.tsx';
import { PanelEditor } from '../panel-editor/panel-editor.tsx';
import { Page } from '../page/page.tsx';
import { PanelPicture } from '../panel-picture/panel-picture.tsx';
import { headerBar, placedPicture } from '../panel-picture/panel-picture.ts';
import type { Picture } from '../panel-picture/panel-picture.ts';
import { PickSheet } from '../pick-sheet/pick-sheet.tsx';
import { PluginArea } from '../plugin-area/plugin-area.tsx';
import { PluginEditor } from '../plugin-editor/plugin-editor.tsx';
import { editorKey, editorTitle } from '../plugin-editor/plugin-editor.ts';
import { Section } from '../section/section.tsx';
import { SettingsRows } from '../settings-rows/settings-rows.tsx';
import { rowsShown } from '../settings-rows/settings-rows.ts';
import { ShareSheet } from '../share-sheet/share-sheet.tsx';
import { StatusBar } from '../status-bar/status-bar.tsx';
import { TabBar } from '../tab-bar/tab-bar.tsx';
import { Toast } from '../toast/toast.tsx';
import { WatchPin, WatchPreview } from '../watch-preview/watch-preview.tsx';
import { useApp } from './app.ts';
import './app.scss';

/**
 * The whole app, drawn from the store.
 *
 * @return The app.
 */
export function App() {
  const app = useApp();
  const { state, face } = app.store;
  const { top, kept } = app;

  return (
    <div class={'app' + (app.drag && app.drag.moved ? ' is-dragging' : '')}>
      {/* the top bar stays over the pages too, so undo, the save state, and Retry are always in reach */}
      <div class="app-bars" ref={app.bars}>
        <AppTitle name={face.name} />
        <StatusBar />
      </div>
      {/* Build, always underneath. a page over it leaves its scroll alone, so back lands where the wearer was.
          wide, the watch stays beside every page, so each half goes inert on its own */}
      <div class="app-main" inert={!app.wide && top !== null}>

        <main class="app-build">
          {/* the watch keeps one place on the page. the pin only makes its card stay in view. wide, the watch
              is always in view, so the pin goes, and it takes taps beside every page but the plugin editor */}
          <div class={'app-watch' + (app.pinned ? ' is-pinned' : '')} ref={app.watchCard} inert={app.wide && top === 'editor'}>
            <Section id="watch" title="Watch" action={app.wide ? undefined : <WatchPin />}>
              <WatchPreview watchRef={app.watch} scale={app.watchScale} pinned={app.pinned} drag={app.drag} onPress={app.start} onActivate={app.activate} onOpenSlot={app.openSlot} landed={app.landed} />
            </Section>
          </div>
          {/* its header scrolls away under the pinned watch, so the riding watch is the only bar over the tiles */}
          <div class="app-add" inert={app.wide && top !== null}>
            <Section id="add" title="Add Panels">
              <Palette onPress={app.start} onActivate={app.activate} />
            </Section>
          </div>
        </main>
      </div>

      {kept.includes('plugins') && (
        <Page id="plugins" title="Plugins & Complications" current={top === 'plugins'}>
          {app.notes && <SettingsRows section={app.notes} />}
          <PluginArea />
        </Page>
      )}
      {kept.includes('appearance') && (
        <Page id="appearance" title="Look" current={top === 'appearance'}>
          <Appearance section={app.sections.appearance} />
        </Page>
      )}
      {kept.includes('settings') && (
        <Page id="settings" title="Settings" current={top === 'settings'}>
          <SettingsPage sections={app.sections.rest} />
        </Page>
      )}
      {/* the editor covers its page, or stands in the page's place when it opened from the builder */}
      {state.editing !== null && (
        <Page id="editor" title={editorTitle(state.editing, app.store.doc.library)} current={top === 'editor'} onBack={app.back}>
          <PluginEditor key={editorKey(state.editing, app.store.doc.library)} leave={app.leave} />
        </Page>
      )}

      {/* the editor has its own Cancel and Done in the bottom bar's place, so the bar steps aside while it is open */}
      {state.editing === null && <TabBar onGo={app.go} />}

      {state.selected && <PanelEditor />}
      {state.sheet === 'pick' && <PickSheet />}
      {state.sheet === 'layouts' && <LayoutsSheet />}
      {state.sheet && state.sheet !== 'pick' && state.sheet !== 'layouts' && <ShareSheet key={state.sheet} />}
      <Toast />
      {app.drag && app.drag.moved && <Ghost drag={app.drag} scale={app.ghostScale} />}
    </div>
  );
}

/**
 * The Settings page's cards, each of the page's remaining sections with its rows, then the Backup card. The
 * page stays mounted under Build once opened, so a drag on the builder never redraws it.
 */
const SettingsPage = memo(function SettingsPage({ sections }: { sections: PageSection[] }) {
  return (
    <>
      {sections.map((section) => (
        <SettingsCard key={section.id} section={section} />
      ))}
      <BackupCard />
    </>
  );
});

/** One section's card, drawn only while a row in it shows, so a card never stands with its header over nothing. */
function SettingsCard({ section }: { section: PageSection }) {
  const { doc } = useStore();

  if (rowsShown(section, doc.settings).length === 0) {
    return null;
  }

  return (
    <Section id={section.id} title={section.title}>
      <SettingsRows section={section} />
    </Section>
  );
}

/**
 * The slim orange bar at the very top with the face's name, the page's one h1. The opening draws it too, so
 * it stays put when the app takes over, and there it stays out of what a screen reader reads.
 */
function AppTitle({ name, opening = false }: { name: string; opening?: boolean }) {
  return (
    <div class="app-title" aria-hidden={opening ? 'true' : undefined}>
      <h1 class="app-title-bar">
        <span class="app-title-label">{name} Settings</span>
      </h1>
    </div>
  );
}

/** What the opening shows while the phone answers. */
interface OpeningProps {
  name: string;
  /** Set when the watch has not sent its settings, and called when the wearer asks to try again. */
  onRetry?: () => void;
}

/**
 * What shows while the phone answers: the title bar the app draws too, and one calm line under it. While
 * the watch has not sent its settings, a card in the line's place says so and asks again. The watch only
 * answers while it shows the face, so the card asks for that too.
 *
 * @param props The face's name for the title bar, and the retry when the watch has not answered.
 * @return The opening.
 */
export function AppOpening({ name, onRetry }: OpeningProps) {
  return (
    <div class="app-opening" role={onRetry ? undefined : 'status'}>
      <AppTitle name={name} opening />
      {onRetry ? (
        <div class="app-opening-cards">
          <Section id="waiting" title="Waiting for Your Watch">
            <p class="app-waiting-words" role="alert">
              Your watch hasn't sent its settings yet. Make sure it's connected to your phone and showing {name}, then try again.
            </p>
            <button type="button" class="app-waiting-retry" onClick={onRetry}>
              Try Again
            </button>
          </Section>
        </div>
      ) : (
        <p class="app-opening-line">Opening your settings...</p>
      )}
    </div>
  );
}

/** How far the ghost's hint keeps from the edge of the screen, in px. */
const HINT_EDGE = 8;

/**
 * The panel following the pointer at the watch's size, with a word on what letting go does. On the round
 * watch it shows the panel as it looks where it would land, since a panel looks different in every spot,
 * and in the second row before it is over the watch, where the ring leaves it nearly whole.
 */
function Ghost({ drag, scale }: { drag: DragState; scale: number }) {
  const store = useStore();
  const { face, doc, state, shape } = store;
  const bar = headerBar(face, doc.layouts[state.open].blocks);
  const source = drag.source;
  const span = source.type === 'move' ? { w: source.block.w, h: source.block.h } : { w: source.w, h: source.h };
  const spot = drag.target || face.snapDrop({ r: 1, c: 2 }, span.w, span.h);
  const box = scaled(shape.rect(spot.row, spot.col, span.w, span.h), scale);
  let picture: Picture;

  if (source.type === 'move') {
    picture = placedPicture(store, { ...source.block, row: spot.row, col: spot.col }, state.open, bar);
  } else {
    const tile = source.tile;
    const plugin = tile.kind === 'plugin' ? tile.panel : tile.kind === 'complication' ? complicationPanel(doc.library, tile.complication, tile.size)?.id : undefined;
    const module = tile.kind === 'module' ? tile.module : 0;

    picture =
      tile.kind !== 'module' && !plugin
        ? { kind: 'blank', label: 'Complication ' + (tile.kind === 'complication' ? tile.complication : '') }
        : placedPicture(store, { id: 'ghost', module, plugin, row: spot.row, col: spot.col, ...span }, state.open, bar);
  }

  const hint = !drag.inside && source.type === 'move' ? 'Let go to remove' : drag.target && !drag.target.ok ? 'No room here' : '';
  const hintRef = useRef<HTMLSpanElement>(null);

  // the hint sits centred under the ghost, but a ghost dragged off the watch near the edge of the screen would
  // take half of it past the edge, so it slides back in to keep 8px clear. the ghost is drawn a little larger
  // than its box, so the move is worked out on screen and scaled back into the ghost
  useLayoutEffect(() => {
    const span = hintRef.current;
    const ghost = span ? span.parentElement : null;

    if (!span || !ghost) {
      return;
    }

    const drawn = ghost.getBoundingClientRect();
    const grow = ghost.offsetWidth > 0 ? drawn.width / ghost.offsetWidth : 1;
    const width = span.offsetWidth * grow;
    const left = Math.min(Math.max(drawn.left + drawn.width / 2 - width / 2, HINT_EDGE), window.innerWidth - width - HINT_EDGE);

    span.style.left = (left - drawn.left) / grow + 'px';
  });

  return (
    <div class="app-ghost" style={{ left: drag.x - box.width / 2, top: drag.y - box.height / 2, width: box.width, height: box.height }} aria-hidden="true">
      <PanelPicture picture={picture} width={box.width} height={box.height} />
      {hint && (
        <span class="app-ghost-hint" ref={hintRef}>
          {hint}
        </span>
      )}
    </div>
  );
}
