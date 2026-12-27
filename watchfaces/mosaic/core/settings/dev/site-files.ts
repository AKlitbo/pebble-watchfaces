/**
 * The names of the files the settings site keeps beside each face's app, shared by the site build, which
 * writes them, and the page, which reads them. It imports nothing, so both node and the browser can load
 * it. The site's home page in pebble-watchface-configuration reads site.json and the banner by these names
 * too, so a change here has to land there as well.
 */

/** What the site's home page shows for one face, as its site.json holds it. */
export interface SiteFace {
  /** The face's name as a wearer knows it, such as Gridlock. */
  name: string;
  /** The release the page was built from. */
  version: string;
  /** Each watch the face runs on, such as emery and gabbro. */
  platforms: string[];
}

/** The file each face's folder carries for the site's home page. */
export const SITE_FILE = 'site.json';

/**
 * The Pebble app store's plugin list, at the site's root, which each face's page reads from one folder up.
 * The pebble-watchface-configuration repo takes it from the store on every site build.
 */
export const CATALOGUE_FILE = 'plugins.json';

/** The face's README banner, copied beside its app for the site's home page. */
export const BANNER_FILE = 'banner.png';

/**
 * The folded settings page for one watch, as the site writes it beside the app.
 *
 * @param platform The watch, such as emery or gabbro.
 * @return The file's name, relative to the page.
 */
export function sitePageFile(platform: string): string {
  return 'page-' + platform + '.json';
}
