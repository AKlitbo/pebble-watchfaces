/** The Settings tab: each section the Look tab does not draw, then the Backup card. */

import { useMemo } from 'preact/hooks';
import { backupApp } from '../../../../paf/plugins/settings/app/backup/backup';
import { useShell } from '../../../../paf/plugins/settings/app/context.tsx';
import { SettingsPage } from '../../../../paf/plugins/settings/app/rows/settings-page/settings.page.tsx';
import { settingsSections } from '../../app.sections';
import { MODEL, NAME, UUID } from '../../face';
import type { HorizonState } from '../../face';
import type { HorizonChange, HorizonFace } from '../../models/doc.models';

/** The face a backup belongs to, and its groups, for the Backup card. */
const BACKUP = { app: backupApp(NAME, UUID), backup: MODEL.backup };

/**
 * The Settings tab, drawn from the store.
 *
 * @return The page.
 */
export function HorizonSettings() {
  const { page } = useShell<HorizonFace, HorizonChange, HorizonState, never>();
  const sections = useMemo(() => settingsSections(page.sections), [page]);

  return <SettingsPage sections={sections} backup={BACKUP} />;
}
