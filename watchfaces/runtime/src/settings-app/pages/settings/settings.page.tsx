/**
 * The Settings page: each section the Build and Look pages and the Setups sheet do not draw, then the Backup
 * card.
 */

import { useMemo } from 'preact/hooks';
import { backupApp } from '../../../../paf/plugins/settings/app/backup/backup';
import { useShell } from '../../../../paf/plugins/settings/app/context.tsx';
import { SettingsPage } from '../../../../paf/plugins/settings/app/rows/settings-page/settings.page.tsx';
import { settingsSections } from '../../app.sections';
import { MODEL, NAME, UUID } from '../../face';
import type { RuntimeAction, RuntimeState } from '../../face';
import type { RuntimeChange, RuntimeFace } from '../../models/doc.models';

/** The face a backup belongs to, and its groups, for the Backup card. */
const BACKUP = { app: backupApp(NAME, UUID), backup: MODEL.backup };

/**
 * The Settings page, drawn from the store.
 *
 * @return The page.
 */
export function RuntimeSettings() {
  const { page } = useShell<RuntimeFace, RuntimeChange, RuntimeState, RuntimeAction>();
  const sections = useMemo(() => settingsSections(page.sections), [page]);

  return <SettingsPage sections={sections} backup={BACKUP} />;
}
