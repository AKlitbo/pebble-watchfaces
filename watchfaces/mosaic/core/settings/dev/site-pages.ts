/**
 * The folded settings page the site serves for each watch, the page a phone would open on a fresh install
 * with no plugins.
 *
 * It compiles the face's phone code the way paf build does, then loads the page with the framework's own
 * loader once for each watch, on a stand in phone with nothing saved and no plugin calls, so the page
 * carries no plugin source choices. The plugin notes that phone gets are taken off, since each tells the
 * wearer to fix the Pebble app's plugins and a browser has none to fix. It runs under node, in WSL with
 * the rest of the unit's tools.
 */
import { dropRows } from '../../../paf/ts/clay/rows.ts';
import { buildFace, facePaths } from '../../../paf/tools/pkjs/build-pkjs.ts';
import { forgetCompiled, installHost, loadSettingsPage, messageKeysFrom } from '../../../paf/tools/pkjs/settings-page.ts';
import { appinfoPath } from '../../../paf/tools/shared/faces.ts';
import { stubModuleLoad } from '../../../paf/ts/testing/module-load.ts';
import type { ClayConfigItem } from '../../../paf/ts/clay/types.ts';

/**
 * A folded page as the site serves it: the same page with every plugin note taken off, and a card left
 * with nothing but its heading taken off with them.
 *
 * @param page The page as the phone would fold it with no plugins.
 * @return A copy without its plugin notes.
 */
export function sitePage(page: ClayConfigItem[]): ClayConfigItem[] {
  const copy = JSON.parse(JSON.stringify(page)) as ClayConfigItem[];

  dropRows(copy, (item) => item.type === 'pluginNote');

  return copy;
}

/**
 * Builds a face's phone code and loads its folded page on each watch.
 *
 * @param face The face.
 * @param platforms The watches to load the page on.
 * @return The page on each watch, by platform.
 */
export async function foldedPages(face: string, platforms: string[]): Promise<Record<string, ClayConfigItem[]>> {
  const built = await buildFace(face);
  const paths = facePaths(built.targets[0], face);
  const keys = messageKeysFrom(appinfoPath(face));
  const pages: Record<string, ClayConfigItem[]> = {};
  const restoreLoad = stubModuleLoad((id) => (id === 'message_keys' ? keys : undefined));

  try {
    for (const platform of platforms) {
      const restoreHost = installHost({ platform, settings: null }, null);

      try {
        // the compiled code keeps state of its own, such as the features' subscriptions, so each watch reads it afresh
        forgetCompiled(paths);

        const loaded = loadSettingsPage(paths, { ...keys }, true, { face });

        if (loaded === null) {
          throw new Error(`${face}'s phone code never calls startPebbleApp, so it has no settings page to serve`);
        }

        pages[platform] = sitePage(loaded.clay.config as ClayConfigItem[]);
      } finally {
        restoreHost();
      }
    }
  } finally {
    restoreLoad();
  }

  return pages;
}
