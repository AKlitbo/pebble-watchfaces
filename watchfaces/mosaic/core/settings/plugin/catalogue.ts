/**
 * The Pebble app store's plugin list as the settings site publishes it, cut down to what the plugin editor
 * reads, and the cut itself.
 *
 * The pebble-watchface-configuration repo takes the list from the store on every site build and writes it as
 * `plugins.json` at the site's root, with each plugin's store id, uuid, name, author, and the sources it
 * declares, with only the properties a panel can show. Its `site/plugin-catalogue.ts` keeps a copy of
 * `cataloguePlugin`, `SHOWN_SHAPES`, and `LIMITS`, since it cannot import from this repo, and Paste a Store Link
 * cuts one listing with the copy here. Both repos check their cut against the same fixture,
 * `plugin/catalogue.fixture.json` here and `site/plugin-catalogue.fixture.json` there, so a change to one cut
 * goes into the other and into both fixtures.
 *
 * Every field comes from the plugin's own `plugin` block, which the store serves as the author wrote it. The
 * store's JSON is not a published API, so everything is read as possibly missing and an app that does not
 * read is passed over.
 */

/** The format's name, which the editor checks before it reads a file. */
export const CATALOGUE_FORMAT = 'pebble-plugin-catalogue';

/** The format's version. A reader turns away any other. */
export const CATALOGUE_VERSION = 1;

/** Where the store's JSON comes from. */
export const STORE_API = 'https://appstore-api.repebble.com/api/v1/';

/** The start of every store listing's address. */
export const STORE_PAGE = 'https://apps.repebble.com/';

/**
 * The shapes a slot can show as one value. It matches the list the framework's pick list keeps, which the
 * framework does not export.
 */
const SHOWN_SHAPES = ['shortText', 'longText', 'numericValue', 'timestamp', 'boolean'];

/** Caps on what one app can bring, so a listing with a runaway manifest cannot swell the file. */
const LIMITS = { name: 64, author: 64, sources: 32, items: 16, properties: 48, key: 32, permissions: 8 };

/** One source as the catalogue keeps it, in the shape the editor's pick list reads a plugin's declarations in. */
export interface CatalogueSource {
  category: string;
  items: string[];
  /** Each property a panel can show, with only its shapes a slot can show. */
  properties: Record<string, string[]>;
  /** Set when the source can answer with more than one instance. */
  supportsMultiple?: true;
  /** The names of the permissions a caller needs to read it, left out for none. */
  callerPermissions?: string[];
}

/** One plugin as the catalogue keeps it. */
export interface CataloguePlugin {
  /** Its store id, the 24 characters at the end of its listing's address. */
  id: string;
  /** The uuid the Pebble app lists it under, which a panel saves. */
  uuid: string;
  name: string;
  author: string;
  sources: CatalogueSource[];
}

/** The whole file. */
export interface PluginCatalogueFile {
  format: typeof CATALOGUE_FORMAT;
  version: typeof CATALOGUE_VERSION;
  /** When the list was taken, as YYYY-MM-DD. */
  taken: string;
  /** Every plugin serving something a panel can show, by name. */
  plugins: CataloguePlugin[];
}

/** Whether a value is a plain object, rather than a list, a null, or anything else. */
function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/** A piece of text cut to a number of characters, or empty for anything that is not text. */
function textOf(value: unknown, limit: number): string {
  return typeof value === 'string' ? value.trim().slice(0, limit) : '';
}

/** Whether a name can stand in a `category/item` source and a saved field: short, and with no slash. */
function isKey(value: unknown): value is string {
  return typeof value === 'string' && value !== '' && value.length <= LIMITS.key && !value.includes('/');
}

/** The names of the permissions a source asks for. The store lists each as a plain name, and a manifest can write one as an object with a name. */
function permissionsOf(value: unknown): string[] {
  const names: string[] = [];

  for (const entry of Array.isArray(value) ? value : []) {
    const name = typeof entry === 'string' ? entry : isObject(entry) ? entry.name : undefined;

    if (isKey(name) && !names.includes(name) && names.length < LIMITS.permissions) {
      names.push(name);
    }
  }

  return names;
}

/**
 * One declared source cut to what a panel can use, or null for one that serves nothing a panel can show. A
 * manifest spells the multiple flag `supportsMultiple` and the store's own copy `supports_multiple`, so both
 * are read.
 */
function sourceOf(value: unknown): CatalogueSource | null {
  if (!isObject(value) || !isKey(value.category) || !Array.isArray(value.items) || !isObject(value.properties)) {
    return null;
  }

  const items = value.items.filter(isKey).slice(0, LIMITS.items);
  const properties: Record<string, string[]> = {};

  for (const [key, shapes] of Object.entries(value.properties)) {
    const shown = Array.isArray(shapes) ? SHOWN_SHAPES.filter((shape) => shapes.includes(shape)) : [];

    if (isKey(key) && shown.length > 0 && Object.keys(properties).length < LIMITS.properties) {
      properties[key] = shown;
    }
  }

  if (items.length === 0 || Object.keys(properties).length === 0) {
    return null;
  }

  const source: CatalogueSource = { category: value.category, items, properties };
  const permissions = permissionsOf(value.callerPermissions ?? value.caller_permissions);

  if (value.supportsMultiple === true || value.supports_multiple === true) {
    source.supportsMultiple = true;
  }

  if (permissions.length > 0) {
    source.callerPermissions = permissions;
  }

  return source;
}

/**
 * Whether text is a store id, 24 hex characters.
 *
 * @param value The text.
 * @return True for a store id.
 */
export function isStoreId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{24}$/.test(value);
}

/** Whether text is a uuid. */
function isUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

/**
 * Cuts one plugin down to what the catalogue keeps: a store app as the store's API serves it, or an entry of a
 * catalogue file read back in. Either way each part is checked, since both come from outside the page.
 *
 * @param value The store app, or a catalogue entry.
 * @return The plugin, or null for one with no good id or uuid, or nothing a panel can show.
 */
export function cataloguePlugin(value: unknown): CataloguePlugin | null {
  if (!isObject(value) || !isStoreId(value.id) || !isUuid(value.uuid)) {
    return null;
  }

  // a store app keeps its sources in its plugin block, as the author wrote them under manifest, and a
  // catalogue entry keeps them at its top
  const block = isObject(value.plugin) ? value.plugin : null;
  const declared = block ? (isObject(block.manifest) && Array.isArray(block.manifest.sources) ? block.manifest.sources : block.sources) : value.sources;
  const sources = (Array.isArray(declared) ? declared : [])
    .map(sourceOf)
    .filter((source): source is CatalogueSource => source !== null)
    .slice(0, LIMITS.sources);
  const name = textOf(value.title ?? value.name, LIMITS.name);

  if (sources.length === 0 || name === '') {
    return null;
  }

  return { id: value.id, uuid: value.uuid.toLowerCase(), name, author: textOf(value.author, LIMITS.author), sources };
}

/**
 * Reads a catalogue file back, passing over any entry that does not read.
 *
 * @param value The file's JSON.
 * @return The catalogue, or null for anything that is not one of this version.
 */
export function readCatalogue(value: unknown): PluginCatalogueFile | null {
  if (!isObject(value) || value.format !== CATALOGUE_FORMAT || value.version !== CATALOGUE_VERSION || !Array.isArray(value.plugins)) {
    return null;
  }

  const plugins = value.plugins.map(cataloguePlugin).filter((plugin): plugin is CataloguePlugin => plugin !== null);

  return { format: CATALOGUE_FORMAT, version: CATALOGUE_VERSION, taken: /^\d{4}-\d{2}-\d{2}$/.test(String(value.taken)) ? String(value.taken) : '', plugins };
}

/**
 * A plugin's store listing. The words before the id are only for people, since the store opens a listing from
 * its id alone, so they come from the name.
 *
 * @param plugin The plugin.
 * @return The listing's address.
 */
export function storePage(plugin: Pick<CataloguePlugin, 'id' | 'name'>): string {
  const words = plugin.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return STORE_PAGE + (words ? words + '_' : '') + plugin.id;
}
