/**
 * Sketchbook Horizon's app: the Look and Settings tabs along the foot, laid out by the shell's frame in the
 * sketchbook skin. The app opens on Look. The Setups pill in the top bar opens the Setups sheet, and every edit on
 * Look lands in the setup it has open. On a wide screen the open setup's scene stays in the column beside both tabs.
 */

import { useMemo, useRef } from 'preact/hooks';
import { AppFrame } from '../../paf/plugins/settings/app/app.component.tsx';
import type { PageDef } from '../../paf/plugins/settings/app/app.component.tsx';
import { BACKUP_EXPORT_SHEET, BackupShareSheet } from '../../paf/plugins/settings/app/backup/backup-share.component.tsx';
import type { Tab } from '../../paf/plugins/settings/app/components/tab-bar/tab-bar.models.ts';
import { useShell } from '../../paf/plugins/settings/app/context.tsx';
import { SetupsPill, setupSheets } from '../../paf/plugins/settings/app/library/setup-sheets.component.tsx';
import { SETUPS_SHEET, SETUP_NOUN } from '../../paf/plugins/settings/app/library/setups';
import { WatchCard } from './components/watch-card/watch-card.component.tsx';
import { FIRST_PAGE, NAME } from './face';
import type { HorizonAction, HorizonState } from './face';
import type { HorizonChange, HorizonFace } from './models/doc.models';
import { LookPage } from './pages/look/look.page.tsx';
import { HorizonSettings } from './pages/settings/settings.page.tsx';
import { SETUP_RULES } from './services/setups';
import './skin/skin.scss';

/** The bottom bar's tabs, Look first, since a wearer picks the scene before anything else. */
const TABS: Tab[] = [
  { page: FIRST_PAGE, label: 'Look', icon: 'look' },
  { page: 'settings', label: 'Settings', icon: 'settings' },
];

/** The sheets the app opens by id: the Setups sheet with its sharing, and the backup's export. */
const SHEETS = { ...setupSheets(SETUP_RULES), [BACKUP_EXPORT_SHEET]: BackupShareSheet };

/** A tap on a tab opens its page, and a tap on the open one does nothing. */
function tabActions(state: HorizonState, to: string | null) {
  return state.page === to ? [] : [{ type: 'page' as const, page: to }];
}

/**
 * The whole app, drawn from the store.
 *
 * @return The app.
 */
export function HorizonApp() {
  const store = useShell<HorizonFace, HorizonChange, HorizonState, HorizonAction>();
  const card = useRef<HTMLDivElement>(null);
  const dispatch = useRef(store.dispatch);

  dispatch.current = store.dispatch;

  // the Look tab is kept from drawing again on every change elsewhere, so what opens the sheet stays the same
  const openSetups = useMemo(() => () => dispatch.current({ type: 'sheet', sheet: SETUPS_SHEET }), []);
  const pages: PageDef[] = [
    { id: FIRST_PAGE, title: 'Look', view: <LookPage open={store.state.open} openSetups={openSetups} /> },
    { id: 'settings', title: 'Settings', view: <HorizonSettings /> },
  ];

  // both tabs cover home, which holds nothing of its own, so only the wide layout ever shows the watch beside them
  return (
    <AppFrame<HorizonState, HorizonAction>
      name={NAME}
      pill={<SetupsPill rules={SETUP_RULES} />}
      noun={SETUP_NOUN}
      canStep={() => true}
      watch={{ view: <WatchCard />, pinned: false, card }}
      home={null}
      tabs={TABS}
      opensOn={FIRST_PAGE}
      pages={pages}
      tabActions={tabActions}
      sheets={SHEETS}
    />
  );
}
