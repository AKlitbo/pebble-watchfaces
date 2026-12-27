# Pebble Watchfaces

These are my Pebble watchfaces, all built on my shared [framework](https://github.com/AKlitbo/pebble-app-framework). Open any watchface below for previews, settings, and data source details.

## Watchfaces

| Preview | Watchface | What It Shows | Supported Watches |
| :--: | :-- | :-- | :-- |
| <img src=".github/images/radar-array/theme_default.png" width="75" alt="Radar Array" title="Radar Array"> | [Radar Array](watchfaces/radar-array/) | A radar scope displaying time, date, GPS coordinates, temperature, heart rate, and steps. | Pebble Time 2 |
| <img src=".github/images/runtime/desktops-classic.gif" width="75" alt="Runtime" title="Runtime"> | [Runtime](watchfaces/runtime/) | Six classic and modern desktops, from VS Code to DOS, with weather, heart rate, steps, and battery. | Pebble Time 2 |
| <img src=".github/images/gridlock/layout_everyday.png" width="75" alt="Gridlock" title="Gridlock"> | [Gridlock](watchfaces/mosaic/gridlock/) | A customizable panel grid for time, weather, forecasts, health, calendar, stocks, and Now Playing. | Pebble Time 2, Pebble Round 2 |
| <img src=".github/images/sidereel/layout_everyday.png" width="75" alt="Sidereel" title="Sidereel"> | [Sidereel](watchfaces/mosaic/sidereel/) | A scrolling minute reel paired with an hour pointer, plus customizable date, weather, and health panels. | Pebble Time 2, Pebble Round 2 |
| <img src=".github/images/sketchbook-horizon/sketchbook-emery.gif" width="75" alt="Sketchbook Horizon" title="Sketchbook Horizon"> | [Sketchbook Horizon](watchfaces/sketchbook-horizon/) | A hand-drawn landscape whose sky responds to sunrise, sunset, and live weather, with time, date, and health stats. | Pebble Time 2, Pebble Round 2 |

Gridlock and Sidereel make up the **Mosaic** family, sharing their panel library and most of their settings page.

### Separate Repository

LCARS Stardate lives in [its own repository](https://github.com/AKlitbo/pebble-watchface-lcars) because its artwork follows *Star Trek* fan project guidelines under a noncommercial licence. Download its `.pbw` from that repository's releases page.

| Preview | Watchface | What It Shows | Supported Watches |
| :--: | :-- | :-- | :-- |
| <img src="https://raw.githubusercontent.com/AKlitbo/pebble-watchface-lcars/main/.github/images/lcars-stardate/theme_classic.png" width="75" alt="LCARS Stardate" title="LCARS Stardate"> | [LCARS Stardate](https://github.com/AKlitbo/pebble-watchface-lcars) | An LCARS interface with time, date, and customizable readout panels. | Pebble Time 2, Pebble Round 2 |

## Install

Grab a watchface's `.pbw` from [Releases](https://github.com/AKlitbo/pebble-watchfaces/releases) and open it with the Pebble app on your phone.

- Each watchface has its own version, and each release's notes come from its `CHANGELOG.md`.
- Filenames that include a platform, such as `radar-array-emery-1.6.3.pbw`, target that watch only (Emery is the Pebble Time 2).
- Filenames with only a version, such as `sketchbook-horizon-1.1.0.pbw`, include builds for every watch that face supports.
- Gridlock comes as both a watchface and a watchapp. See [Gridlock's installation notes](watchfaces/mosaic/gridlock/#installation) for details.

## Bugs and Requests

Please open bugs and requests for any of my watchfaces, including LCARS Stardate, in [Issues](https://github.com/AKlitbo/pebble-watchfaces/issues).

## Building Them Yourself

You need [`paf`](https://github.com/AKlitbo/pebble-app-framework-cli#install) and the Pebble SDK. I run everything from WSL since the build needs the SDK and `paf sync` installs platform-specific `node_modules`. Run `paf doctor` to check for anything missing.

```sh
paf sync                      # populate each unit's paf/ from its paf.config.json tag and install node_modules
paf build <face> [--clean]    # build the .pbw into targets/<target>/build/ (run in WSL with Pebble SDK)
paf build all                 # build every watchface
```

Generators and developer tools take a face name and run inside its unit:

```sh
paf gen <face> all             # run all generators configured for the face
paf gen <face> <kind>          # run one generator: clay, icons, thumbnails, background, settings-data, or Mosaic's vibrant
paf tool <face> clay-preview   # open the Clay settings page in a browser (dev plugin)
paf tool <face> tap-walk       # capture screenshots for every state of the dev walk (WSL)
paf tool <face> thumbnails     # recapture layout builder panel thumbnails on the emulator (WSL)
```

CI runs these checks in every unit against its pinned framework version:

```sh
paf test
paf lint [--fix]       # code style checks (code-style plugin)
paf format --check     # CSS, JSON, and YAML formatting
paf typecheck
paf check              # verify generated Clay components, icons, thumbnails, and theme previews are current
```

CI also runs Mosaic's C specs. Run them with `make spec` in `watchfaces/mosaic` from WSL. Unity is picked up from a framework checkout beside this repo, or set `UNITY=<framework>/tests/c/spec/unity`.

Use `paf pin <unit> <tag>` to move a unit to another framework release. It prints breaking changes between the two tags first.

> [!NOTE]
> Never edit `*.g.*` files by hand. Re-run the matching `paf gen <face> <kind>` command; `paf check` reports any that are out of date. A few generated files follow separate paths:
> - Mosaic's vibrant tables are verified by a test in `paf test`.
> - `mosaic/core/c/draw/value_bearing.g.h` is generated by Gridlock's `src/tools/fonts/generate-bearing.py`.
> - Sketchbook Horizon's page font is generated by `paf run sketchbook-horizon gen:page-font` (not covered by `paf check`).

### Project Structure

Each standalone watchface and each family under `watchfaces/` is a [paf](https://github.com/AKlitbo/pebble-app-framework-cli) unit with its own gitignored copy of the [framework](https://github.com/AKlitbo/pebble-app-framework) in `paf/`, pinned in `paf.config.json`. Standalone faces move to new framework releases one at a time, while faces in a family move together.

A watchface is any folder holding a `pebble.appinfo.json`, either at `watchfaces/<face>/` or inside a family at `watchfaces/<family>/<face>/`.

* **`watchfaces/<face>/`:** One watchface, containing `pebble.appinfo.json` (UUID, version, message keys, resources), `src/c/` (watch firmware), `src/pkjs/` (phone-side JS and Clay config), `resources/` (fonts and PNGs), `README.md` (user docs), and `CHANGELOG.md` (release history). Some faces also include `src/settings/` (entry point for the [Mosaic settings app](watchfaces/mosaic/core/settings/)), `frame/` (HTML templates used to bake backgrounds), or `tools/` and `src/tools/` (face-specific generators).
* **`watchfaces/<family>/core/`:** Shared code for a watchface family, staged into each member's build and imported as `<family>/...`.
* **`paf.config.json` and `package.json`:** Per-unit framework tag, enabled plugins, and npm scripts.
* **`config/`:** Per-unit test and TypeScript configs (`vitest.config.ts` and `tsconfig*.json`). Linting comes from the framework's `code-style` plugin.
* **`paf/`:** Populated by `paf sync` and gitignored. Holds shared device code (`c/`), PebbleKit JS (`ts/`), waf build helpers (`waf/`), generators (`tools/`), and enabled plugins (`plugins/`).
* **`targets/<target>/`:** Generated waf build sandbox, gitignored. Defaults to `targets/<face>/`, or one folder per entry when `pebble.appinfo.json` defines a `targets` map.
* **`vendor/`:** Third-party source SVGs read by the icons generator (gitignored, see [Third-Party Assets](#third-party-assets)).

### Adding a Face

1. Create `watchfaces/<name>/` following the layout above.
2. Copy `paf.config.json`, `package.json`, `config/`, `tsconfig.json`, and `.gitignore` from another standalone face.
3. Run `paf pin <name> <tag>`, which also writes the `package-lock.json` to commit.
4. Add the face and its unit to the matrix in [.github/workflows/ci.yml](.github/workflows/ci.yml), add a `README.md`, and add a row to the [Watchfaces](#watchfaces) table above.

To join a family instead, create it at `watchfaces/<family>/<name>/`. It builds on the family's framework and compiles in `core/` automatically.

## How I Release Them

I push a `<face>-v<version>` tag, and [release.yml](.github/workflows/release.yml) builds that face, pulls the notes from the matching `CHANGELOG.md` section, and publishes the `.pbw`.

```sh
# date the [1.7.0] heading in watchfaces/radar-array/CHANGELOG.md first, then:
git tag radar-array-v1.7.0
git push origin radar-array-v1.7.0
```

Before building, the workflow checks that the tag matches `version` in `pebble.appinfo.json`, the changelog entry is dated, the tag has not already been released, and `paf/` uses a released framework tag.

## The Settings Site

A copy of each supported watchface's settings page runs at [aklitbo.github.io/pebble-watchface-configuration](https://aklitbo.github.io/pebble-watchface-configuration/), with each face at its own path (such as `/pebble-watchface-configuration/gridlock/`). Faces appear on the site once they move from Clay to the [Mosaic settings app](watchfaces/mosaic/core/settings/).

The site lives in [pebble-watchface-configuration](https://github.com/AKlitbo/pebble-watchface-configuration), which builds each face from its latest published release using the unit's `settings:site` script, then writes the home page and publishes it. The release workflow here dispatches a rebuild whenever a release is published, and the site also rebuilds weekly. That dispatch requires a `CONFIGURATION_DISPATCH_TOKEN` secret in this repo (a fine-grained token with Contents read/write on `pebble-watchface-configuration` only). Without it, releases skip the dispatch and the site picks up new versions on its weekly run.

- **Local Storage and Privacy:** Each page keeps its settings in the visitor's browser (per face and watch) with no uploads and no analytics. Place searches send typed text to Open-Meteo (and coordinates for time zone lookups), and looking up a pasted store link queries the Pebble app store for that single listing. Nothing else leaves the browser.
- **Plugins and Complications:** Without a phone attached, complications appear as numbered stand-ins. **New Plugin Panel** lists Pebble app store plugins from `plugins.json` at the site's root (maintained by `pebble-watchface-configuration`), and pasting a store link adds plugins newer than the list. Panels built on the site bind to their plugins once imported onto a phone that has them installed.
- **Moving Settings to Your Phone:** Export from the **Backup** card and import inside the face's settings in the Pebble app. **Settings** starts unticked on browser-created backups so site designs do not overwrite your phone's locations, units, or sources.

To preview a face's page locally, run this from WSL in `watchfaces/mosaic`:

```sh
npm run settings:site -- gridlock --serve     # build Gridlock's page into targets/settings-site/ and serve it
```

Then open `http://localhost:8080/pebble-watchface-configuration/gridlock/`. Omit the face name to build every Mosaic face, or pass `--out <folder>` or `--port <port>` to override the defaults. The script also writes a sample `plugins.json` to the output root. The full site and home page build in `pebble-watchface-configuration`.

---

## Third-Party Assets

The repo holds each face's fonts, icon PNGs, and baked backgrounds under their own licences, listed per face in [NOTICES](NOTICES.md). The source SVGs behind the icons are not mine to share, so they are not in the repo. To regenerate icons, download them into `vendor/weather-icons/`, `vendor/uxwing/`, and `vendor/svgrepo/`.

## Licence

**Source Code:** © 2026 Andrew Klitbo (Null Syntax). I release it under the [GNU Affero General Public License v3.0 or later](LICENSE). The shared framework in each unit's `paf/` is dual-licensed under the AGPL or the PolyForm Noncommercial License. See its repository's `LICENSE` for details.

You can use, modify, fork, and share these faces under the AGPL. If you share a modified face, you must share its source code under the same licence. See [LICENSE](LICENSE) for the full terms.

Earlier history and releases of this repository were published under the PolyForm Noncommercial License 1.0.0. Copies taken from those releases keep those terms.

## AI Training Notice

Please do not use this repository or its contents for training, fine-tuning, or evaluating artificial intelligence or machine learning models, including large language models. That includes scraping, dataset construction, and inclusion in training corpora.

This is a request and not a term of the licence. The AGPL does not allow further restrictions to be added to it.
