/**
 * The settings site's page: the face's settings app on the browser host, with the settings kept in this
 * browser and no made up plugins or picks. build-site.ts points `face:setup` at the face it builds and
 * writes the face's folded page for each watch beside the app. The store's plugin list sits at the site's
 * root, one folder up.
 */

import { face } from 'face:setup';
import type { ClayConfigItem } from '../../../paf/ts/clay/types';
import { browserHost, platformFrom } from '../browser-host';
import { startSettings } from '../main';
import { CATALOGUE_FILE, sitePageFile } from './site-files';
import { pageStorage } from './page-storage';

const root = document.getElementById('app') as HTMLElement;
const platform = platformFrom(location.search);

/** The folded page for the watch, which the site build wrote beside the app. */
async function readPage(): Promise<ClayConfigItem[]> {
  const answer = await fetch(sitePageFile(platform));

  if (!answer.ok) {
    throw new Error(face.name + ' has no settings page here for this watch');
  }

  return (await answer.json()) as ClayConfigItem[];
}

const host = browserHost({ uuid: face.uuid, platform, page: readPage, storage: pageStorage(window), catalogue: '../' + CATALOGUE_FILE });

startSettings(face, host, root).catch((error: unknown) => {
  root.textContent = 'Settings could not open: ' + (error instanceof Error ? error.message : String(error));
});
