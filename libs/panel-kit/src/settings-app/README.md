# panel-kit Settings App

A Preact settings app shared by the panel-kit watchfaces (Gridlock and Sidereel). It renders the layout builder, Plugins & Complications, Look, and Settings pages, saving each change directly to the watch as a live preview.

It is built on the framework's `settings` plugin, which the lib lists in `paf.lib.json` and which holds the part of the app no face owns: the store, undo, the live save, the hosts, the settings rows, the frame, sheets, colour picker, backup, and the named library. Its README, at `paf/plugins/settings/README.md`, covers that part. Each face registers the app as `settingsPage` in `pebble.appinfo.json`, with the plugin's `page-plugins.ts` and `tsconfig.settings.json`, so the framework bundles it into the phone-side JS. The same app also runs in a browser on the plugin's browser host, for local development and the web settings site.

## Running Locally

From WSL, in `libs/panel-kit`:

```sh
npm run settings:dev -- gridlock [--out <folder>] [--watch]
```

The script runs the settings plugin's `settings-dev` tool, which `paf tool gridlock settings-dev` runs too. Serve the output folder (`targets/settings-dev/<face>/` by default) with any static server and open `index.html`. The dev build runs on the plugin's browser host with fixture plugins from its `dev/fixture.ts`, stores state in its own `localStorage` namespace (`localStorage.clear()` resets it), and adds a **Watch Log** button showing each saved payload.

Useful query parameters:

- `?platform=gabbro` opens the page as the Pebble Round 2.
- `?fail=1` makes every save fail.
- `?site` opens the page as the settings site does, with no phone and the sample store plugin catalogue.

To preview the production settings-site build locally:

```sh
npm run settings:site -- --serve
```

This runs the plugin's `settings-site` tool, which builds each face into `targets/settings-site/<face>/` and serves it at `http://localhost:8080/<face>/`. Add `--base pebble-watchface-configuration` to serve it at the path GitHub Pages uses. Each output includes the browser-hosted app, assets, `site.json`, the README banner, and build-time folded pages (`page-<platform>.json`). The full site and home page live in [`pebble-watchface-configuration`](https://github.com/AKlitbo/pebble-watchface-configuration), which fetches the live store catalogue to `plugins.json` at the site root (the plugin's `dev/plugin-catalogue.sample.json` stands in locally).

## Checking against the Baseline

`paf test` runs the recorded saves with every other spec. To check the pages too, run this with Node on the machine that has Chromium, from `libs/panel-kit`, with a folder of shots taken on main:

```sh
node src/settings-app/testing/baseline/compare.ts --playwright <node_modules holding playwright> --against <baseline shots> --out <new shots> [--chromium <exe>]
```

It reruns the recorded saves, builds both faces' dev pages into `targets/settings-compare/`, shoots them, and lists every shot that differs, with a picture of where under `<new shots>/diff/`. On Windows the saves and the builds go through WSL. `shots.ts --playwright <node_modules> --out <folder>` takes a fresh set of shots on its own, and refuses a folder that already holds some. `RECORD_BASELINE=1` makes the saves spec write `saves/` afresh, which is only ever done on main.

## Project Layout

The app is laid out by page, with the shell at the root. A component has its own folder, beside the one page that uses it or in the root `components/` when more than one does.

- **`app.*`:** The shell. `app.component.tsx` hands the frame Build, the Plugins, Look, and Settings pages, the plugin editor, and the sheets, with `app.state.ts` for its logic. `app.tabs.ts` holds its tabs and what a tap on one does, and `app.sections.ts` its own sections of the folded page. `app.start.tsx` and `app.on-phone.ts` start a panel-kit face through the settings plugin, in a browser or inside the phone's loader page.
- **`pages/`:** One folder a page. `build/` holds the page's two cards in `build.page.tsx`, the watch preview, the palette, the panel editor, the ghost a drag carries, and `drag.ts`, which works out where a drag lands on the grid and what a drop does, on the settings plugin's pointer machine in `app/drag/pointer.ts` (with touch hold-to-drag). `look/` is the Look page, with its cards built by `look-cards.ts`. `plugins/` is panel-kit's side of the plugin pages the framework owns: `plugin-ports.tsx` answers them from the grid, `pick-list.ts` lists what fits in a spot for the picker, and `plugin-budget.ts` gives the palette and the tab bar the readings budget and the complications a layout lacks. `settings/` is the Settings page, the sections no other page draws and then the Backup card.
- **`components/`:** The components more than one page uses, one kebab-case folder each (`name.ts` logic and hooks, `name.component.tsx` view, `name.component.scss` styles, `name.spec.ts` tests). A page's own view is `<page>.page.tsx`, and a file of types only ends in `.models.ts`.
- **`models/`:** Types, and the sums about the grid that hold no state. `face.models.ts` is the per-face contract, `panel.models.ts` the panel shapes, and `settings-data.models.ts` the generated data's shape. The rest cover the grid, the round grid, the watch's shape, the panels a watch leaves out, the palette catalogue and its groups, and the Pebble 64 colours.
- **`services/`:** State, and everything that reads or writes a saved value. `store/` holds panel-kit's part of the Doc and its changes (`doc.ts`), the page state beside the shell's (`store.ts`), the store on the page (`store.context.tsx`), and its `FaceModel` (`panel-kit-model.ts`), which says how a grid face reads, writes, and changes its layouts, panels, and colours. `codec/` holds every saved format: the settings, the Look string and its migration, and the layout wire string. `library/` holds the layout library, and `backup.ts` the backup groups.
- **`skin/`:** The settings plugin's styles read `--sa-*` custom properties and mark their parts with `data-part`, as its README covers. `skin.scss` is panel-kit's skin: the orange, the grid behind the cards, and the checker header. A face can lay its own `src/settings-app/skin/skin.scss` over it, imported from its `face.ts`.
- **`testing/`:** What the specs share: `fixtures.ts`, and the preset and catalogue checks each face's specs run (`preset-checks.ts`, `watch-catalogue.ts`). `baseline/` is the app as main left it, for checking that a refactor changes nothing a wearer sees. `recorded-saves.spec.ts` runs a fixed script of edits on both faces and both watches and checks every save against `saves/`. `shots.ts` shoots every page, sheet, and editor of the built dev pages, and `compare.ts` reruns both against a folder of baseline shots and says what differs.

Each face wires into this app through `src/settings-app/page.ts` (phone entry), `src/settings-app/face.ts` (grid rules, starters, and round ring from `src/settings-app/models/`), `src/settings-app/app.ts` (the app as the plugin's dev page and site build start it), and generated `src/settings-app/data/settings-data.g.ts`. Re-run `paf gen <face> settings-data` after changing panels or pictures.

## Key Contracts and Invariants

- **Settings Rows Come from the Phone at Runtime:** The app does not bake settings rows at build time. It renders the folded page sent by the phone on open (or `page-<platform>.json` on the site, and `dev/fixture.ts` in dev).
- **Store Plugin Catalogue (Site Mode):** The settings plugin's `app/plugins/catalogue.ts` defines the `plugins.json` format and filtering rules. `pebble-watchface-configuration` keeps a copy in `site/plugin-catalogue.ts`, and both repos test against the plugin's `app/plugins/catalogue.fixture.json`. Multi-instance sources selected on the site save positional indices (`#0` to `#4`), which the phone binds in the same order as the watch.
- **Wide Layout (the plugin's `app/wide.ts`):** At `900×600` or larger, `is-desk` is added to `<html>` so the watch stays docked beside every tab. Keep all desktop styles inside `_tokens.scss`'s `wide` mixin so phones (including landscape phones under 600 px tall) are unaffected.
- **Look String Versions (`APPEARANCE_CUSTOM_COLORS`):** Built-in panel colours paint in three layers: the theme base, then the Vibrant table, then panel overrides. The codec stays on `~6` (4 channels: accent, value, icon, sub) until any panel sets a Background, when it writes `~7` (5 channels), so a watch still on an older Gridlock or Sidereel build keeps reading its colours. `services/codec/look-migrate.ts` migrates legacy `~3` to `~5` and Custom theme strings on first open.
- **Inner Panels and Shared Vibrant Colours:** Panels sharing another panel's Vibrant colour declare `colourOf`, and composite panels (such as Watch & Phone Battery) declare `inner` in `src/pkjs/panels/module-panels.ts`. The config specs check both against the C.
- **Backups (the plugin's `app/backup/backup.ts`, groups in `services/backup.ts`):** JSON tagged `pebble-settings-backup` split into the face's groups and `Settings`, for panel-kit three (`Layouts`, `Look`, `Settings`), omitting the watch pin, reading handouts, and complication picks. Browser-created backups default `Settings` to unticked on import so site designs do not overwrite phone locations, units, or sources. The plugin's `app/plugins/handouts.ts` re-issues reading handouts across imports and undo.
- **Panel Pictures and Masks (the plugin's `app/pictures/source.ts`):** Pictures are not bundled into JS. They load from files beside the page in a browser or over the bridge via `settingsPage.assets` on a phone.
  - **Square (`emery`):** Painted dynamically from `resources/emery/mask` (`emery-mask`) and header-off `mask-bare` (`emery-mask-bare`) via `components/panel-picture/paint.ts` (on the plugin's `app/pictures/indexed.ts`) and `src/tools/masks/roles.ts`.
  - **Round (`gabbro`):** Position strips painted from `resources/gabbro/mask` (`gabbro-mask`, header-on only, while borders still follow the Border switch).
  - **Fallbacks:** Panels marked plain in `masks.json` (or `resources/gabbro/masks.json`) serve pre-rendered PNGs instead, using `mono-white/` and `mono-black/` shots when present or greyscaled Vibrant otherwise. Per-watch panel exclusions live in `models/watch-panels.ts`.
