/**
 * Panel-kit's app: Build underneath, with the watch and the palette, and the Plugins, Look, and Settings pages
 * that open over it from the bar along the foot, all laid out by the shell's frame.
 */

import { memo } from 'preact/compat';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { complicationPanel } from '../../paf/plugins/settings/app/plugins/model';
import type { DragState } from './pages/build/drag';
import type { Section as PageSection } from '../../paf/plugins/settings/app/rows/page';
import { scaled } from './models/watch-shape';
import { useStore } from './services/store/store.context';
import { canStep } from './services/store/store';
import type { Action, PageName, State } from './services/store/store';
import { AppFrame } from '../../paf/plugins/settings/app/app.component.tsx';
import type { PageDef } from '../../paf/plugins/settings/app/app.component.tsx';
import { Section } from '../../paf/plugins/settings/app/components/section/section.component.tsx';
import { ClearAll } from '../../paf/plugins/settings/app/components/section/clear-all.component.tsx';
import { Appearance } from './pages/look/look.page.tsx';
import { backupApp } from '../../paf/plugins/settings/app/backup/backup';
import { LayoutsSheet } from './components/layouts-sheet/layouts-sheet.component.tsx';
import { LAYOUT_NOUN } from './services/library/layout-library';
import { Palette } from './pages/build/components/palette/palette.component.tsx';
import { PanelEditor } from './pages/build/components/panel-editor/panel-editor.component.tsx';
import { PanelPicture } from './components/panel-picture/panel-picture.component.tsx';
import { headerBar, placedPicture } from './components/panel-picture/panel-picture.ts';
import type { Picture } from './components/panel-picture/panel-picture.ts';
import { PickSheet } from '../../paf/plugins/settings/app/plugins/pick-sheet/pick-sheet.component.tsx';
import { pluginEditorCover, pluginsPage } from '../../paf/plugins/settings/app/plugins/plugins.page.tsx';
import { SettingsPage } from '../../paf/plugins/settings/app/rows/settings-page/settings.page.tsx';
import { ShareSheet } from './components/share-sheet/share-sheet.component.tsx';
import { WatchPin, WatchPreview } from './pages/build/components/watch-preview/watch-preview.component.tsx';
import { PanelKitPlugins } from './pages/plugins/plugin-ports.tsx';
import { tabActions, tabsNow } from './app.tabs';
import { LayoutPill } from './components/layout-pill/layout-pill.component.tsx';
import { useApp } from './app.state.ts';
import './app.component.scss';
import './skin/skin.scss';

/** The sheets panel-kit opens by name. Every one past the picker and the Layouts sheet is a share sheet. */
const SHEETS = {
  pick: PickSheet,
  layouts: LayoutsSheet,
  import: ShareSheet,
  export: ShareSheet,
  'layout-import': ShareSheet,
  'layout-export': ShareSheet,
  'colours-import': ShareSheet,
  'colours-export': ShareSheet,
  'backup-export': ShareSheet,
};

/**
 * The whole app, drawn from the store.
 *
 * @return The app.
 */
export function App() {
  const app = useApp();
  const { state, face, doc, change } = app.store;
  const editing = state.editing !== null;
  const top = editing ? 'editor' : state.page;
  const pages: PageDef[] = [
    pluginsPage(app.notes),
    { id: 'appearance', title: 'Look', view: <Appearance section={app.sections.appearance} /> },
    { id: 'settings', title: 'Settings', view: <PanelKitSettings sections={app.sections.rest} /> },
  ];
  // the editor covers its page, or stands in the page's place when it opened from the builder
  const cover = pluginEditorCover(state, doc.library, app.leave);

  return (
    <PanelKitPlugins>
      <AppFrame<State, Action>
        name={face.name}
        className={app.drag && app.drag.moved ? 'is-dragging' : ''}
        pill={<LayoutPill />}
        noun={LAYOUT_NOUN}
        canStep={canStep}
        watch={{
          view: (
            <Section id="watch" title="Watch" action={app.pinnable ? <WatchPin /> : undefined}>
              <WatchPreview watchRef={app.watch} scale={app.watchScale} pinned={app.pinned} drag={app.drag} onPress={app.start} onActivate={app.activate} onOpenSlot={app.openSlot} landed={app.landed} />
            </Section>
          ),
          pinned: app.pinned,
          card: app.watchCard,
        }}
        home={
          // its header scrolls away under the pinned watch, so the riding watch is the only bar over the tiles
          <div class="app-add" inert={app.wide && top !== null}>
            <Section id="add" title="Add Panels" action={<ClearAll disabled={doc.layouts[state.open].blocks.length === 0} onClear={() => change({ type: 'clearAll', layout: state.open })} />}>
              <Palette onPress={app.start} onActivate={app.activate} />
            </Section>
          </div>
        }
        tabs={tabsNow(app.store)}
        pages={pages}
        cover={cover}
        leave={app.leave}
        tabActions={(now, to) => tabActions(now, to as PageName)}
        sheets={SHEETS}
        layer={state.selected && <PanelEditor />}
        overlay={app.drag && app.drag.moved && <Ghost drag={app.drag} scale={app.ghostScale} />}
      />
    </PanelKitPlugins>
  );
}

/**
 * The Settings page, the page's remaining sections in the shell's Settings order and then the Backup card with
 * panel-kit's groups. The page stays mounted under Build once opened, so a drag on the builder never redraws it.
 */
const PanelKitSettings = memo(function PanelKitSettingsView({ sections }: { sections: PageSection[] }) {
  const { face, backup } = useStore();

  return <SettingsPage sections={sections} backup={{ app: backupApp(face.name, face.uuid), backup }} />;
});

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
    const label = hintRef.current;
    const ghost = label ? label.parentElement : null;

    if (!label || !ghost) {
      return;
    }

    const drawn = ghost.getBoundingClientRect();
    const grow = ghost.offsetWidth > 0 ? drawn.width / ghost.offsetWidth : 1;
    const width = label.offsetWidth * grow;
    const left = Math.min(Math.max(drawn.left + drawn.width / 2 - width / 2, HINT_EDGE), window.innerWidth - width - HINT_EDGE);

    label.style.left = (left - drawn.left) / grow + 'px';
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
