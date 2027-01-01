/**
 * Panel-kit's app: Build underneath, with the watch and the palette, and the Plugins, Look, and Settings pages
 * that open over it from the bar along the foot, all laid out by the shell's frame.
 */

import { canStep } from './services/store/store';
import type { Action, PageName, State } from './services/store/store';
import { AppFrame } from '../../paf/plugins/settings/app/app.component.tsx';
import type { PageDef } from '../../paf/plugins/settings/app/app.component.tsx';
import { Appearance } from './pages/look/look.page.tsx';
import { LayoutsSheet } from './components/layouts-sheet/layouts-sheet.component.tsx';
import { LAYOUT_NOUN } from './services/library/layout-library';
import { PanelEditor } from './pages/build/components/panel-editor/panel-editor.component.tsx';
import { PickSheet } from '../../paf/plugins/settings/app/plugins/pick-sheet/pick-sheet.component.tsx';
import { pluginEditorCover, pluginsPage } from '../../paf/plugins/settings/app/plugins/plugins.page.tsx';
import { PanelKitSettings } from './pages/settings/settings.page.tsx';
import { ShareSheet } from './components/share-sheet/share-sheet.component.tsx';
import { BuildHome, WatchSection } from './pages/build/build.page.tsx';
import { PanelKitPlugins } from './pages/plugins/plugin-ports.tsx';
import { tabActions, tabsNow } from './app.tabs';
import { LayoutPill } from './components/layout-pill/layout-pill.component.tsx';
import { useApp } from './app.state.ts';
import { DragGhost } from './pages/build/components/drag-ghost/drag-ghost.component.tsx';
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
  const { state, face, doc } = app.store;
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
        watch={{ view: <WatchSection app={app} />, pinned: app.pinned, card: app.watchCard }}
        home={<BuildHome app={app} />}
        tabs={tabsNow(app.store)}
        pages={pages}
        cover={cover}
        leave={app.leave}
        tabActions={(now, to) => tabActions(now, to as PageName)}
        sheets={SHEETS}
        layer={state.selected && <PanelEditor />}
        overlay={app.drag && app.drag.moved && <DragGhost drag={app.drag} scale={app.ghostScale} />}
      />
    </PanelKitPlugins>
  );
}
