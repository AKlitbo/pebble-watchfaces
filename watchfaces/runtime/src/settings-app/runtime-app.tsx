/**
 * Runtime's app: Build underneath, with the watch in the open setup's look and its four slots, and the Look,
 * Plugins, and Settings pages that open over it from the taskbar along the foot, all laid out by the shell's
 * frame in the Desktop 95 skin. The app opens on Look. The Setups pill in the top bar opens the Setups sheet, and
 * every edit on Build and Look lands in the setup it has open. The plugin editor covers the Plugins page, or
 * stands in its place when it opens from a slot's readout sheet.
 */

import { useMemo, useRef } from 'preact/hooks';
import { AppFrame } from '../../paf/plugins/settings/app/app.tsx';
import type { PageDef } from '../../paf/plugins/settings/app/app.tsx';
import { backupApp } from '../../paf/plugins/settings/app/backup/backup';
import { BACKUP_EXPORT_SHEET, BackupShareSheet } from '../../paf/plugins/settings/app/backup/backup-share.tsx';
import type { Tab } from '../../paf/plugins/settings/app/components/tab-bar/tab-bar.ts';
import { useShell } from '../../paf/plugins/settings/app/context.tsx';
import type { LeaveCheck } from '../../paf/plugins/settings/app/components/page/page.ts';
import { SetupsPill, setupSheets } from '../../paf/plugins/settings/app/library/setup-sheets.tsx';
import { SETUPS_SHEET } from '../../paf/plugins/settings/app/library/setups';
import { pluginCanStep } from '../../paf/plugins/settings/app/plugins/page-state';
import { panelShare } from '../../paf/plugins/settings/app/plugins/panel-share.tsx';
import { pluginEditorCover, pluginsPage } from '../../paf/plugins/settings/app/plugins/plugins-page.tsx';
import { PLUGINS_PAGE } from '../../paf/plugins/settings/app/plugins/ports';
import { pluginTabActions, waitingPicks, withPluginsBadge } from '../../paf/plugins/settings/app/plugins/tabs';
import { SettingsPage } from '../../paf/plugins/settings/app/rows/settings-page/settings-page.tsx';
import { BuildProvider } from './build/build.tsx';
import { SlotSheet } from './build/slot-sheet.tsx';
import { SlotsSection, WatchSection } from './build/watch.tsx';
import { FIRST_PAGE, MODEL, NAME, UUID } from './face';
import type { RuntimeAction, RuntimeState } from './face';
import { LookPage } from './look/look.tsx';
import { DATA_PICTURES } from './look/pictures';
import type { RuntimeChange, RuntimeFace } from './model/doc';
import { SETUP_RULES } from './model/setups';
import { readImport } from './plugins/panel-import';
import { PAGE_PORTS, RuntimePlugins } from './plugins/plugin-ports.tsx';
import { pluginNotes, settingsSections } from './sections';
import './plugins/plugins.scss';
import './skin/skin.scss';

/**
 * The taskbar's tabs, Look first, since a wearer picks the desktop and its look before filling the slots. The
 * app opens on Look, so back from every other tab lands there.
 */
const TABS: Tab[] = [
  { page: FIRST_PAGE, label: 'Look', icon: 'look' },
  { page: null, label: 'Build', icon: 'build' },
  { page: PLUGINS_PAGE, label: 'Plugins', icon: 'plugins' },
  { page: 'settings', label: 'Settings', icon: 'settings' },
];

/**
 * The plugin readouts' import or export sheet. A panel comes in unplaced, as a Slot, at the look controls Runtime
 * leaves out.
 */
const PanelShare = panelShare<RuntimeChange>({
  name: NAME,
  words: {
    name: 'Plugin Readouts',
    out: 'Copy this to keep these readouts or share them. Import Panels on the Plugins tab brings them in, here or on another phone.',
    in: 'Paste plugin panels someone exported. They join your readouts unplaced, and Undo takes them back out.',
  },
  libraryChange: (library, note) => ({ type: 'library', library, note }),
  read: (ports, library, text) => readImport(ports, library, text),
});

/** The sheets the app opens by id: the Setups sheet with its sharing, the backup's export, and the plugin readouts' import and export. */
const SHEETS = { ...setupSheets(SETUP_RULES), [BACKUP_EXPORT_SHEET]: BackupShareSheet, import: PanelShare, export: PanelShare };

/** What a save that left the setups out says, around its reason. */
const REFUSED = { lead: 'Setups not saved.', tail: 'The watch keeps its last saved setups until then.' };

/** The face a backup belongs to, and its groups, for the Backup card. */
const BACKUP = { app: backupApp(NAME, UUID), backup: MODEL.backup };

/**
 * The whole app, drawn from the store.
 *
 * @return The app.
 */
export function RuntimeApp() {
  const store = useShell<RuntimeFace, RuntimeChange, RuntimeState, RuntimeAction>();
  const { state } = store;
  const card = useRef<HTMLDivElement>(null);
  // the open plugin editor's check before its page closes, so a draft that cannot be kept yet holds the page open
  const leave = useRef<LeaveCheck | null>(null);
  const dispatch = useRef(store.dispatch);
  const notes = useMemo(() => pluginNotes(store.page.sections), [store.page]);

  dispatch.current = store.dispatch;

  // the Look page is kept from drawing again on every change elsewhere, so what opens the sheet stays the same
  const openSetups = useMemo(() => () => dispatch.current({ type: 'sheet', sheet: SETUPS_SHEET }), []);
  const pages: PageDef[] = [
    pluginsPage(notes),
    { id: 'look', title: 'Look', view: <LookPage open={state.open} pictures={DATA_PICTURES} openSetups={openSetups} /> },
    { id: 'settings', title: 'Settings', view: <RuntimeSettings /> },
  ];

  return (
    <RuntimePlugins>
      <BuildProvider>
        <AppFrame<RuntimeState, RuntimeAction>
          name={NAME}
          pill={<SetupsPill rules={SETUP_RULES} />}
          refused={REFUSED}
          resting={state.editing !== null}
          undoWorks={state.history.past.length > 0 && pluginCanStep(state, 'undo')}
          watch={{ view: <WatchSection />, pinned: false, card }}
          home={<SlotsSection />}
          tabs={withPluginsBadge(TABS, waitingPicks(PAGE_PORTS, store.doc.face, state.open, store.catalogue).length)}
          opensOn={FIRST_PAGE}
          pages={pages}
          cover={pluginEditorCover(state, store.doc.face.library, leave)}
          leave={leave}
          tabActions={pluginTabActions}
          sheets={SHEETS}
          layer={<SlotSheet />}
        />
      </BuildProvider>
    </RuntimePlugins>
  );
}

/**
 * The Settings page: each section the Build and Look pages and the Setups sheet do not draw, then the Backup
 * card.
 *
 * @return The page.
 */
function RuntimeSettings() {
  const { page } = useShell<RuntimeFace, RuntimeChange, RuntimeState, RuntimeAction>();
  const sections = useMemo(() => settingsSections(page.sections), [page]);

  return <SettingsPage sections={sections} backup={BACKUP} />;
}
