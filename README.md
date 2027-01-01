# Pebble Watchfaces

These are my Pebble watchfaces, all built on my shared [framework](https://github.com/AKlitbo/pebble-app-framework). Open any watchface below for previews, settings, and data source details.

## Watchfaces

| Preview | Watchface | What It Shows | Supported Watches |
| :--: | :-- | :-- | :-- |
| <img src=".github/images/gridlock/layout_everyday.png" width="75" alt="Gridlock" title="Gridlock"> | [Gridlock](watchfaces/gridlock/) | A customizable panel grid for time, weather, forecasts, health, calendar, stocks, and Now Playing. | Pebble Time 2, Pebble Round 2 |
| <img src=".github/images/sidereel/layout_everyday.png" width="75" alt="Sidereel" title="Sidereel"> | [Sidereel](watchfaces/sidereel/) | A scrolling minute reel paired with an hour pointer, plus customizable date, weather, and health panels. | Pebble Time 2, Pebble Round 2 |
| <img src=".github/images/sketchbook-horizon/sketchbook-emery.gif" width="75" alt="Sketchbook Horizon" title="Sketchbook Horizon"> | [Sketchbook Horizon](watchfaces/sketchbook-horizon/) | A hand-drawn landscape whose sky responds to sunrise, sunset, and live weather, with time, date, and health stats. | Pebble Time 2, Pebble Round 2 |
| <img src=".github/images/runtime/desktops-classic.gif" width="75" alt="Runtime" title="Runtime"> | [Runtime](watchfaces/runtime/) | Six classic and modern desktops, from VS Code to DOS, with weather, heart rate, steps, and battery. | Pebble Time 2 |

### Separate Repository

LCARS Stardate lives in [its own repository](https://github.com/AKlitbo/pebble-watchface-lcars) because its artwork follows *Star Trek* fan project guidelines under a noncommercial licence. Download its `.pbw` from that repository's releases page.

| Preview | Watchface | What It Shows | Supported Watches |
| :--: | :-- | :-- | :-- |
| <img src="https://raw.githubusercontent.com/AKlitbo/pebble-watchface-lcars/main/.github/images/lcars-stardate/theme_classic.png" width="75" alt="LCARS Stardate" title="LCARS Stardate"> | [LCARS Stardate](https://github.com/AKlitbo/pebble-watchface-lcars) | An LCARS interface with time, date, and customizable readout panels. | Pebble Time 2, Pebble Round 2 |

## Install

Grab a watchface's `.pbw` from [Releases](https://github.com/AKlitbo/pebble-watchfaces/releases) and open it with the Pebble app on your phone.

- Each watchface has its own version, and each release's notes come from its `CHANGELOG.md`.
- Filenames that include a platform, such as `runtime-emery-3.0.0.pbw`, target that watch only (Emery is the Pebble Time 2).
- Filenames with only a version, such as `sketchbook-horizon-1.1.0.pbw`, include builds for every watch that face supports.
- Gridlock comes as both a watchface and a watchapp. See [Gridlock's installation notes](watchfaces/gridlock/#installation) for details.

## Bugs and Requests

Please open bugs and requests for any of my watchfaces, including LCARS Stardate, in [Issues](https://github.com/AKlitbo/pebble-watchfaces/issues).

## Building Them Yourself

You need [`paf`](https://github.com/AKlitbo/pebble-app-framework-cli#install) and the Pebble SDK. I run everything from WSL since the build needs the SDK and `paf sync` installs platform-specific `node_modules`. Run `paf doctor` to check for anything missing.

```sh
paf sync                      # populate each unit's paf/ from its paf.config.json or paf.lib.json tag and install node_modules
paf build <face> [--clean]    # build the .pbw into targets/<target>/build/ (run in WSL with Pebble SDK)
paf build all                 # build every watchface
```

Generators and developer tools take a face name and run inside its unit:

```sh
paf gen <face> all             # run all generators configured for the face
paf gen <face> <kind>          # run one generator: icons, theme-previews, background, ring-letters, or a unit's own, such as panel-kit's settings-data
paf tool <face> settings-dev   # build the face's settings app as a page to open in a browser (settings plugin)
paf tool <face> clay-preview   # open a Clay face's settings page in a browser (dev plugin)
paf tool <face> tap-walk       # capture screenshots for every state of the dev walk (WSL)
paf tool <face> thumbnails     # recapture the settings app's panel pictures on the emulator (WSL)
```

CI runs these checks in every unit against its pinned framework version:

```sh
paf test
paf lint [--fix]       # code style checks (code-style plugin)
paf format --check     # CSS, JSON, and YAML formatting
paf typecheck
paf check              # verify generated icons, theme previews, and ring letters are current
```

CI also runs the C specs for panel-kit and Runtime. Run them with `make spec` in `libs/panel-kit` or `watchfaces/runtime` from WSL. They build against the copy of Unity in the unit's `paf/`.

Use `paf pin <unit> <tag>` to move a unit to another framework release. It prints breaking changes between the two tags first.

> [!NOTE]
> Never edit `*.g.*` files by hand. Rerun the matching `paf gen <face> <kind>` command. `paf check` reports stale icons, theme previews, and ring letters. A few generated files follow separate paths:
> - `paf test` checks panel-kit's own generators (vibrant tables, settings data, dials, mask probes, and `value_sides.g.h`).
> - `paf test` also checks Runtime's settings data, slot table, and desktop colours, which come from `paf run runtime gen:settings-data`.
> - Sketchbook Horizon's page font comes from `paf run sketchbook-horizon gen:page-font`. `paf check` does not cover it.

### Project Structure

Each standalone watchface under `watchfaces/` and each lib under `libs/` is a [paf](https://github.com/AKlitbo/pebble-app-framework-cli) unit with its own gitignored copy of the [framework](https://github.com/AKlitbo/pebble-app-framework) in `paf/`. A standalone face is pinned in its `paf.config.json` and moves to new framework releases on its own. A lib is pinned in its `paf.lib.json`, which lists its faces, and those faces move together.

Every watchface sits at `watchfaces/<face>/` in a folder holding its `pebble.appinfo.json`. A face in a lib has no `paf.config.json` of its own.

* **`watchfaces/<face>/`:** One watchface, containing `pebble.appinfo.json` (UUID, version, message keys, resources), `src/c/` (watch firmware), `src/pkjs/` (phone-side JS and Clay config), `resources/` (fonts and PNGs), `README.md` (user docs), and `CHANGELOG.md` (release history). Some faces also include `src/settings-app/` (the face's settings app, either its entry point for the [panel-kit settings app](libs/panel-kit/src/settings-app/) or, in Runtime, an app of its own on the framework's settings plugin), `frame/` (HTML templates used to bake backgrounds), or `tools/` and `src/tools/` (face-specific generators).
* **`libs/<lib>/`:** Code shared by the faces listed in its `paf.lib.json`. `paf` stages its `src/c/` into each face's build, where faces include it as `<lib>/...`. Gridlock and Sidereel share their panel library and most of their settings page through `libs/panel-kit/`.
* **`paf.config.json` or `paf.lib.json`, and `package.json`:** Per-unit framework tag, enabled plugins, and npm scripts.
* **`paf.dev.config.json`:** Each face's own settings for the dev plugin's walks and panel pictures.
* **`config/`:** Per-unit test and TypeScript configs (`vitest.config.ts` and `tsconfig*.json`). Linting comes from the framework's `code-style` plugin.
* **`paf/`:** Filled by `paf sync` and gitignored. Holds shared device code (`c/`), PebbleKit JS (`ts/`), waf build helpers (`waf/`), generators (`tools/`), and enabled plugins (`plugins/`).
* **`targets/<target>/`:** Generated waf build sandbox, gitignored. Defaults to `targets/<face>/`, or one folder per entry when `pebble.appinfo.json` defines a `targets` map.
* **`vendor/`:** Third-party source SVGs read by the icons generator (gitignored, see [Third-Party Assets](#third-party-assets)).

### Adding a Face

1. Create `watchfaces/<name>/` following the layout above.
2. Copy `paf.config.json`, `package.json`, `config/`, `tsconfig.json`, and `.gitignore` from another standalone face.
3. Run `paf pin <name> <tag>`, which also writes the `package-lock.json` to commit.
4. Add the face and its unit to the matrix in [.github/workflows/ci.yml](.github/workflows/ci.yml), the face to the dropdowns in [.github/ISSUE_TEMPLATE/](.github/ISSUE_TEMPLATE/) and [.github/workflows/label-issues.yml](.github/workflows/label-issues.yml), and a row to the [Watchfaces](#watchfaces) table above, then write its `README.md`.

To join a lib instead, create the face at `watchfaces/<name>/` with no `paf.config.json` and add it to the lib's `faces` list in `paf.lib.json`, its `config/` projects, and its `vitest.config.ts`. Give the face its own `paf.dev.config.json` and a `tsconfig.json` that points an editor at the lib's projects. It builds on the lib's framework and compiles in the lib's `src/c/` automatically.

## How I Release Them

I push a `<face>-v<version>` tag, and [release.yml](.github/workflows/release.yml) builds that face, pulls the notes from the matching `CHANGELOG.md` section, and publishes the `.pbw`.

```sh
# date the [3.1.0] heading in watchfaces/runtime/CHANGELOG.md first, then:
git tag runtime-v3.1.0
git push origin runtime-v3.1.0
```

Before building, the workflow checks that the tag matches `version` in `pebble.appinfo.json`, the changelog entry is dated, the tag has not already been released, and `paf/` uses a released framework tag.

## The Settings Site

A copy of each supported watchface's settings page runs at [aklitbo.github.io/pebble-watchface-configuration](https://aklitbo.github.io/pebble-watchface-configuration/), with each face at its own path (such as `/pebble-watchface-configuration/gridlock/`). Faces appear on the site once they move from Clay to the framework's settings plugin, as Gridlock and Sidereel have through the [panel-kit settings app](libs/panel-kit/src/settings-app/) and Runtime has with its own.

The site lives in [pebble-watchface-configuration](https://github.com/AKlitbo/pebble-watchface-configuration), which builds each face from its latest release with the unit's `settings:site` script, writes the home page, and rebuilds weekly. When I publish a release here, [release.yml](.github/workflows/release.yml) asks for an immediate rebuild if this repo has a `CONFIGURATION_DISPATCH_TOKEN` secret, a fine-grained token with Contents read and write on `pebble-watchface-configuration` only. Without it, the site picks up the release on its weekly run.

- **Local Storage and Privacy:** Each page keeps its settings in the visitor's browser (per face and watch) with no uploads and no analytics. Place searches send typed text to Open-Meteo (and coordinates for time zone lookups), and looking up a pasted store link queries the Pebble app store for that single listing. Nothing else leaves the browser.
- **Plugins and Complications:** Without a phone attached, complications appear as numbered stand-ins. **New Plugin Panel** lists Pebble app store plugins from `plugins.json` at the site's root, and pasting a store link adds newer ones. Panels built on the site connect to their plugins once you import the backup onto a phone that has them installed.
- **Moving Settings to Your Phone:** Export from the **Backup** card and import inside the face's settings in the Pebble app. **Settings** starts unticked on browser-created backups so site designs do not overwrite your phone's locations, units, or sources.

To preview a face's page locally, run this from WSL in `libs/panel-kit`:

```sh
npm run settings:site -- gridlock --serve     # build Gridlock's page into targets/settings-site/ and serve it
```

Then open `http://localhost:8080/gridlock/`. Omit the face name to build every panel-kit face, or pass `--out <folder>`, `--port <port>`, or `--base <path>` to override the defaults. The script also writes a sample `plugins.json` to the output root. For Runtime, run `npm run settings:site -- --serve` in `watchfaces/runtime` and open `http://localhost:8080/runtime/`. The full site and home page build in `pebble-watchface-configuration`.

---

## Third-Party Assets

The repo holds each face's fonts, icon PNGs, and baked backgrounds under their own licences, listed per face in [NOTICES](NOTICES.md). The source SVGs behind the icons are not mine to share, so they are not in the repo. To regenerate icons, download them into `vendor/weather-icons/`, `vendor/uxwing/`, `vendor/svgrepo/`, `vendor/arrows/`, and `vendor/pixel/`.

## Licence

**Source Code:** © 2026 Andrew Klitbo (Null Syntax). I release it under the [GNU Affero General Public License v3.0 or later](LICENSE). The shared framework in each unit's `paf/` is dual-licensed under the AGPL or the PolyForm Noncommercial License. See its repository's `LICENSE` for details.

You can use, modify, fork, and share these faces under the AGPL. If you share a modified face, you must share its source code under the same licence. See [LICENSE](LICENSE) for the full terms.

Earlier history and releases of this repository were published under the PolyForm Noncommercial License 1.0.0. Copies taken from those releases keep those terms.
