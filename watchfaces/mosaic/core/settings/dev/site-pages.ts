/**
 * The folded settings page the site serves for each watch, the page a phone would open on a fresh install
 * with the Pebble app's weather plugin on it.
 *
 * It compiles the face's phone code the way paf build does, then loads the page with the framework's own
 * loader once for each watch, on a stand in phone with nothing saved and one weather plugin. A page with a
 * single weather source drops its Data Source, and a backup only carries the rows the page draws, so
 * without that plugin a wearer could not pick the source on the site or bring the pick over from their
 * phone. The notes telling the wearer to fix the Pebble app's plugins are taken off, since a browser has
 * none to fix. It runs under node, in WSL with the rest of the unit's tools.
 */
import { conditionsOf, dropRows } from '../../../paf/ts/clay/rows.ts';
import { buildFace, facePaths } from '../../../paf/tools/pkjs/build-pkjs.ts';
import { forgetCompiled, installHost, loadSettingsPage, messageKeysFrom } from '../../../paf/tools/pkjs/settings-page.ts';
import { appinfoPath } from '../../../paf/tools/shared/faces.ts';
import { stubModuleLoad } from '../../../paf/ts/testing/module-load.ts';
import type { ClayConfigItem } from '../../../paf/ts/clay/types.ts';

/** The stand in phone's one plugin, which serves the weather the way the Pebble app's own does. */
const WEATHER_PLUGIN = {
  uuid: '00000000-0000-4000-8000-000000000001',
  name: 'Weather',
  sources: [{ category: 'weather', items: ['location'], properties: { temperature: ['numericValue'], condition_code: ['longText'] } }],
};

/**
 * A folded page as the site serves it: the same page with every plugin note that always shows taken off,
 * and a card left with nothing but its heading taken off with them. A note that shows for one choice of a
 * select stays, since it says what that choice does.
 *
 * @param page The page as the stand in phone folds it.
 * @return A copy without the notes about the phone's plugins.
 */
export function sitePage(page: ClayConfigItem[]): ClayConfigItem[] {
  const copy = JSON.parse(JSON.stringify(page)) as ClayConfigItem[];

  dropRows(copy, (item) => item.type === 'pluginNote' && conditionsOf(item).length === 0);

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
      const restoreHost = installHost({ platform, settings: null }, { plugins: [WEATHER_PLUGIN], unreadable: false, storage: {} });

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
