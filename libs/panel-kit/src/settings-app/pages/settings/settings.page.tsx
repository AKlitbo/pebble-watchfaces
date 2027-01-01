/** Panel-kit's Settings page: each section the face's own pages do not draw, then the Backup card. */

import { memo } from 'preact/compat';
import type { Section as PageSection } from '../../../../paf/plugins/settings/app/rows/page';
import { backupApp } from '../../../../paf/plugins/settings/app/backup/backup';
import { SettingsPage } from '../../../../paf/plugins/settings/app/rows/settings-page/settings.page.tsx';
import { useStore } from '../../services/store/store.context';

interface Props {
  /** The page's remaining sections, in the shell's Settings order. */
  sections: PageSection[];
}

/**
 * The Settings page, the page's remaining sections in the shell's Settings order and then the Backup card with
 * panel-kit's groups. The page stays mounted under Build once opened, so a drag on the builder never redraws it.
 *
 * @param props The sections the page draws.
 * @return The page.
 */
export const PanelKitSettings = memo(function PanelKitSettingsView({ sections }: Props) {
  const { face, backup } = useStore();

  return <SettingsPage sections={sections} backup={{ app: backupApp(face.name, face.uuid), backup }} />;
});
