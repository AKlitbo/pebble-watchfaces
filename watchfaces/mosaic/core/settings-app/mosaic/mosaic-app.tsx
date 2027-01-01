/**
 * Mosaic's app: Build underneath, with the watch and the palette, and the Plugins, Look, and Settings pages
 * that open over it from the bar along the foot, all laid out by the shell's frame.
 */

import { memo } from 'preact/compat';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { complicationPanel } from '../../../paf/plugins/settings/app/plugins/model';
import type { DragState } from '../drag';
import type { Section as PageSection } from '../../../paf/plugins/settings/app/rows/page';
import { scaled } from '../model/shape';
import { useStore } from '../store/context';
import { canStep } from '../store/store';
import type { Action, PageName, State } from '../store/store';
import { AppFrame } from '../../../paf/plugins/settings/app/app.tsx';
import type { PageDef } from '../../../paf/plugins/settings/app/app.tsx';
import { Section } from '../../../paf/plugins/settings/app/components/section/section.tsx';
import { Appearance } from '../components/appearance/appearance.tsx';
import { BackupCard } from '../../../paf/plugins/settings/app/backup/backup-card.tsx';
import { BACKUP_BYTES_MAX } from '../../../paf/plugins/settings/app/backup/backup';
import { backupApp } from '../store/backup';
import { LayoutsSheet } from '../components/layouts-sheet/layouts-sheet.tsx';
import { Palette } from '../components/palette/palette.tsx';
import { PanelEditor } from '../components/panel-editor/panel-editor.tsx';
import { PanelPicture } from '../components/panel-picture/panel-picture.tsx';
import { headerBar, placedPicture } from '../components/panel-picture/panel-picture.ts';
import type { Picture } from '../components/panel-picture/panel-picture.ts';
import { PickSheet } from '../../../paf/plugins/settings/app/plugins/pick-sheet/pick-sheet.tsx';
import { pluginEditorCover, pluginsPage } from '../../../paf/plugins/settings/app/plugins/plugins-page.tsx';
import { SettingsRows } from '../../../paf/plugins/settings/app/rows/settings-rows/settings-rows.tsx';
import { rowsShown } from '../../../paf/plugins/settings/app/rows/settings-rows/settings-rows.ts';
import { ShareSheet } from '../components/share-sheet/share-sheet.tsx';
import { WatchPin, WatchPreview } from '../components/watch-preview/watch-preview.tsx';
import { MosaicPlugins } from './plugin-ports.tsx';
import { tabActions, tabsNow } from './frame';
import { LayoutPill } from './layout-pill.tsx';
import { useApp } from './mosaic-app.ts';
import './mosaic-app.scss';
import './skin.scss';

/** The sheets mosaic opens by name. Every one past the picker and the Layouts sheet is a share sheet. */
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

/** What a save that left the layouts out says, around its reason. */
const REFUSED = { lead: 'Layouts not saved.', tail: 'The watch keeps its last saved layouts until then.' };

/**
 * The whole app, drawn from the store.
 *
 * @return The app.
 */
export function App() {
  const app = useApp();
  const { state, face, doc } = app.store;
  const editing = state.editing !== null;
  const top = editing ? 'editor' : state.page;
  const pages: PageDef[] = [
    pluginsPage(app.notes),
    { id: 'appearance', title: 'Look', view: <Appearance section={app.sections.appearance} /> },
    { id: 'settings', title: 'Settings', view: <SettingsPage sections={app.sections.rest} /> },
  ];
  // the editor covers its page, or stands in the page's place when it opened from the builder
  const cover = pluginEditorCover(state, doc.library, app.leave);

  return (
    <MosaicPlugins>
      <AppFrame<State, Action>
        name={face.name}
        className={app.drag && app.drag.moved ? 'is-dragging' : ''}
        pill={<LayoutPill />}
        refused={REFUSED}
        resting={editing}
        undoWorks={canStep(state, 'undo')}
        watch={{
          view: (
            <Section id="watch" title="Watch" action={app.wide ? undefined : <WatchPin />}>
              <WatchPreview watchRef={app.watch} scale={app.watchScale} pinned={app.pinned} drag={app.drag} onPress={app.start} onActivate={app.activate} onOpenSlot={app.openSlot} landed={app.landed} />
            </Section>
          ),
          pinned: app.pinned,
          card: app.watchCard,
        }}
        home={
          // its header scrolls away under the pinned watch, so the riding watch is the only bar over the tiles
          <div class="app-add" inert={app.wide && top !== null}>
            <Section id="add" title="Add Panels">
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
    </MosaicPlugins>
  );
}

/**
 * The Settings page's cards, each of the page's remaining sections with its rows, then the Backup card. The
 * page stays mounted under Build once opened, so a drag on the builder never redraws it.
 */
const SettingsPage = memo(function SettingsPageView({ sections }: { sections: PageSection[] }) {
  return (
    <>
      {sections.map((section) => (
        <SettingsCard key={section.id} section={section} />
      ))}
      <MosaicBackupCard />
    </>
  );
});

/** The Backup card with mosaic's groups. */
function MosaicBackupCard() {
  const { face, backup } = useStore();

  return <BackupCard app={backupApp(face)} backup={backup} most={BACKUP_BYTES_MAX} />;
}

/** One section's card, drawn only while a row in it shows, so a card never stands with its header over nothing. */
function SettingsCard({ section }: { section: PageSection }) {
  const { written } = useStore();

  // the rows read the values the next save writes, the layouts' own keys included, as the rows inside do
  if (rowsShown(section, written.values).length === 0) {
    return null;
  }

  return (
    <Section id={section.id} title={section.title}>
      <SettingsRows section={section} />
    </Section>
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
