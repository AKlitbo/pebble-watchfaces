/**
 * Runtime's app: Build underneath, with the watch in the open setup's look and its four slots, and the Look
 * and Settings pages that open over it from the taskbar along the foot, all laid out by the shell's frame in
 * the Desktop 95 skin. The app opens on Look. The Setups pill in the top bar opens the Setups sheet, and every edit on Build and Look
 * lands in the setup it has open.
 */

import { useMemo, useRef } from 'preact/hooks';
import { AppFrame } from '../../paf/plugins/settings/app/app.tsx';
import type { PageDef } from '../../paf/plugins/settings/app/app.tsx';
import { backupApp } from '../../paf/plugins/settings/app/backup/backup';
import { BACKUP_EXPORT_SHEET, BackupShareSheet } from '../../paf/plugins/settings/app/backup/backup-share.tsx';
import type { Tab } from '../../paf/plugins/settings/app/components/tab-bar/tab-bar.ts';
import { useShell } from '../../paf/plugins/settings/app/context.tsx';
import { SetupsPill, setupSheets } from '../../paf/plugins/settings/app/library/setup-sheets.tsx';
import { SETUPS_SHEET } from '../../paf/plugins/settings/app/library/setups';
import { SettingsPage } from '../../paf/plugins/settings/app/rows/settings-page/settings-page.tsx';
import { BuildProvider } from './build/build.tsx';
import { SlotSheet } from './build/slot-sheet.tsx';
import { WatchSection } from './build/watch.tsx';
import { FIRST_PAGE, MODEL, NAME, UUID } from './face';
import type { RuntimeAction, RuntimeState } from './face';
import { LookPage } from './look/look.tsx';
import { DATA_PICTURES } from './look/pictures';
import type { RuntimeChange, RuntimeFace } from './model/doc';
import { SETUP_RULES } from './model/setups';
import { settingsSections } from './sections';
import './skin/skin.scss';

/**
 * The taskbar's tabs, Look first, since a wearer picks the desktop and its look before filling the slots. The
 * app opens on Look, so back from Build or Settings lands there. Plugins joins between Build and Settings once
 * plugin readouts reach the slots.
 */
const TABS: Tab[] = [
  { page: FIRST_PAGE, label: 'Look', icon: 'look' },
  { page: null, label: 'Build', icon: 'build' },
  { page: 'settings', label: 'Settings', icon: 'settings' },
];

/** The sheets the app opens by id: the Setups sheet with its sharing, and the backup's export. */
const SHEETS = { ...setupSheets(SETUP_RULES), [BACKUP_EXPORT_SHEET]: BackupShareSheet };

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
  const dispatch = useRef(store.dispatch);

  dispatch.current = store.dispatch;

  // the Look page is kept from drawing again on every change elsewhere, so what opens the sheet stays the same
  const openSetups = useMemo(() => () => dispatch.current({ type: 'sheet', sheet: SETUPS_SHEET }), []);
  const pages: PageDef[] = [
    { id: 'look', title: 'Look', view: <LookPage open={state.open} pictures={DATA_PICTURES} openSetups={openSetups} /> },
    { id: 'settings', title: 'Settings', view: <RuntimeSettings /> },
  ];

  return (
    <BuildProvider>
      <AppFrame<RuntimeState, RuntimeAction>
        name={NAME}
        pill={<SetupsPill rules={SETUP_RULES} />}
        refused={REFUSED}
        resting={false}
        undoWorks={state.history.past.length > 0}
        watch={{ view: <WatchSection />, pinned: false, card }}
        home={null}
        tabs={TABS}
        opensOn={FIRST_PAGE}
        pages={pages}
        sheets={SHEETS}
        layer={<SlotSheet />}
      />
    </BuildProvider>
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
