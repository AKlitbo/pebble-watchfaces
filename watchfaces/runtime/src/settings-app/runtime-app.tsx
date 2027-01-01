/**
 * Runtime's app: Build underneath, with the watch in the open setup's look and its four slots, and the Look
 * and Settings pages that open over it from the taskbar along the foot, all laid out by the shell's frame in
 * the Desktop 95 skin. The app opens on Look. The Setups pill in the top bar opens the Setups sheet, and every edit on Build and Look
 * lands in the setup it has open.
 */

import { useMemo, useRef } from 'preact/hooks';
import { AppFrame } from '../../paf/plugins/settings/app/app.tsx';
import type { PageDef } from '../../paf/plugins/settings/app/app.tsx';
import { BackupCard } from '../../paf/plugins/settings/app/backup/backup-card.tsx';
import { BACKUP_EXPORT_SHEET, BackupShareSheet } from '../../paf/plugins/settings/app/backup/backup-share.tsx';
import { Section } from '../../paf/plugins/settings/app/components/section/section.tsx';
import type { Tab } from '../../paf/plugins/settings/app/components/tab-bar/tab-bar.ts';
import { useShell } from '../../paf/plugins/settings/app/context.tsx';
import type { Section as PageSection } from '../../paf/plugins/settings/app/rows/page';
import { SettingsRows } from '../../paf/plugins/settings/app/rows/settings-rows/settings-rows.tsx';
import { rowsShown } from '../../paf/plugins/settings/app/rows/settings-rows/settings-rows.ts';
import { BACKUP_BYTES_MAX, backupApp } from './backup';
import { BuildProvider } from './build/build.tsx';
import { SETUP_SHEETS } from './build/sheets.tsx';
import { SetupsPill } from './build/setups-pill.tsx';
import { SETUPS_SHEET } from './build/setups';
import { SlotSheet } from './build/slot-sheet.tsx';
import { WatchSection } from './build/watch.tsx';
import { FIRST_PAGE, MODEL, NAME, UUID } from './face';
import type { RuntimeAction, RuntimeState } from './face';
import { LookPage } from './look/look.tsx';
import { DATA_PICTURES } from './look/pictures';
import type { RuntimeChange, RuntimeFace } from './model/doc';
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
const SHEETS = { ...SETUP_SHEETS, [BACKUP_EXPORT_SHEET]: BackupShareSheet };

/** What a save that left the setups out says, around its reason. */
const REFUSED = { lead: 'Setups not saved.', tail: 'The watch keeps its last saved setups until then.' };

/** The app a backup belongs to. */
const BACKUP_APP = backupApp(NAME, UUID);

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
    { id: 'settings', title: 'Settings', view: <SettingsPage /> },
  ];

  return (
    <BuildProvider>
      <AppFrame<RuntimeState, RuntimeAction>
        name={NAME}
        pill={<SetupsPill />}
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
 * The Settings page: each section the Build and Look pages do not draw, then the Backup card.
 *
 * @return The page.
 */
function SettingsPage() {
  const { page } = useShell<RuntimeFace, RuntimeChange, RuntimeState, RuntimeAction>();
  const sections = useMemo(() => settingsSections(page.sections), [page]);

  return (
    <>
      {sections.map((section) => (
        <SettingsCard key={section.id} section={section} />
      ))}
      <BackupCard app={BACKUP_APP} backup={MODEL.backup} most={BACKUP_BYTES_MAX} />
    </>
  );
}

/** One section's card, drawn only while a row in it shows, so a card never stands with its header over nothing. */
function SettingsCard({ section }: { section: PageSection }) {
  const { written } = useShell<RuntimeFace, RuntimeChange, RuntimeState, RuntimeAction>();

  // the rows read the values the next save writes, the model's own keys included, as the rows inside do
  if (rowsShown(section, written.values).length === 0) {
    return null;
  }

  return (
    <Section id={section.id} title={section.title}>
      <SettingsRows section={section} />
    </Section>
  );
}
