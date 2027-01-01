# Mosaic Settings App

A Preact settings app shared by the Mosaic watchfaces (Gridlock and Sidereel). It renders the layout builder, Plugins & Complications, Look, and Settings pages, saving each change directly to the watch as a live preview.

It is built on the framework's `settings` plugin, which the unit lists in `paf.config.json` and which holds the part of the app no face owns: the store, undo, the live save, the hosts, the settings rows, the frame, sheets, colour picker, backup, and the named library. Its README, at `paf/plugins/settings/README.md`, covers that part. Each face registers the app as `settingsPage` in `pebble.appinfo.json`, with the plugin's `page-plugins.ts` and `tsconfig.settings.json`, so the framework bundles it into the phone-side JS. The same app also runs in a browser on the plugin's browser host, for local development and the web settings site.

## Running Locally

From WSL, in `watchfaces/mosaic`:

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

`paf test` runs the recorded saves with every other spec. To check the pages too, run this with Node on the machine that has Chromium, from `watchfaces/mosaic`, with a folder of shots taken on main:

```sh
node core/settings-app/baseline/compare.ts --playwright <node_modules holding playwright> --against <baseline shots> --out <new shots> [--chromium <exe>]
```

It reruns the recorded saves, builds both faces' dev pages into `targets/settings-compare/`, shoots them, and lists every shot that differs, with a picture of where under `<new shots>/diff/`. On Windows the saves and the builds go through WSL. `shots.ts --out <folder>` takes a fresh set of shots on its own, and refuses a folder that already holds some. `RECORD_BASELINE=1` makes the saves spec write `saves/` afresh, which is only ever done on main.

## Project Layout

- **`main.tsx`, `on-phone.ts`:** Start a mosaic face through the settings plugin, in a browser or inside the phone's loader page.
- **`face.ts`, `data.ts`:** Per-face contract and generated data shapes.
- **Skinning:** The settings plugin's styles read `--sa-*` custom properties and mark their parts with `data-part`, as its README covers. `mosaic/skin.scss` is mosaic's skin: the orange, the grid behind the cards, and the checker header.
- **`mosaic/`:** Mosaic's side of the settings plugin. `model.ts` is its `FaceModel`: how a grid face reads, writes, and changes its layouts, panels, and colours. `mosaic-app.tsx` hands the frame Build, the Plugins, Look, and Settings pages, the plugin editor, and the sheets, `frame.ts` its tabs and what a tap on one does, `layout-pill.tsx` the layout pill, and `sections.ts` its own sections of the folded page. `plugin-ports.tsx` answers the plugin pages from the grid, `pick-list.ts` lists what fits in a spot for the picker, and `plugin-budget.ts` gives the palette and the tab bar the readings budget and the complications a layout lacks.
- **`store/`:** Mosaic's part of the Doc and its changes (`doc.ts`), the page state beside the shell's (`store.ts`), the store on the page (`context.tsx`), codec, Look-string migration (`migrate.ts`), and backup serialization (`backup.ts`).
- **`layout/`, `theme/`, `types.ts`:** Saved formats and rules shared with phone JS and Mosaic tools, with co-located specs.
- **`plugins/`:** The plugin editor, the Plugins & Complications page, the picker, and the example panel, with the Plugin panel logic, the readings budget, and what a panel shows. They ask the face through `plugins/ports.ts` rather than reading its Doc, grid, or pictures, and `plugins/imports.spec.ts` pins that their source imports only itself and the framework.
- **`model/`:** Grid geometry, watch shape, palette catalogue, and Pebble 64 colour helpers.
- **`components/`:** One kebab-case folder per component (`name.ts` logic/hooks, `name.tsx` view, `name.scss` styles, `name.spec.ts` tests).
- **`drag.ts`:** Where a drag lands on the grid and what a drop does, on the settings plugin's pointer machine in `app/drag/pointer.ts` (with touch hold-to-drag).
- **`baseline/`:** The app as main left it, for checking that a refactor changes nothing a wearer sees. `recorded-saves.spec.ts` runs a fixed script of edits on both faces and both watches and checks every save against `saves/`. `shots.ts` shoots every page, sheet, and editor of the built dev pages, and `compare.ts` reruns both against a folder of baseline shots and says what differs.

Each face wires into this app through `src/settings-app/page.ts` (phone entry), `src/settings-app/main.ts` (grid rules, starters, and round ring from `src/settings-app/layout/`), `src/settings-app/app.ts` (the app as the plugin's dev page and site build start it), and generated `src/settings-app/settings-data.g.ts`. Re-run `paf gen <face> settings-data` after changing panels or pictures.

## Key Contracts and Invariants

- **Settings Rows Come from the Phone at Runtime:** The app does not bake settings rows at build time. It renders the folded page sent by the phone on open (or `page-<platform>.json` on the site, and `dev/fixture.ts` in dev).
- **Store Plugin Catalogue (Site Mode):** The settings plugin's `app/plugins/catalogue.ts` defines the `plugins.json` format and filtering rules. `pebble-watchface-configuration` keeps a copy in `site/plugin-catalogue.ts`, and both repos test against the plugin's `app/plugins/catalogue.fixture.json`. Multi-instance sources selected on the site save positional indices (`#0` to `#4`), which the phone binds in the same order as the watch.
- **Wide Layout (the plugin's `app/wide.ts`):** At `900×600` or larger, `is-desk` is added to `<html>` so the watch stays docked beside every tab. Keep all desktop styles inside `_tokens.scss`'s `wide` mixin so phones (including landscape phones under 600 px tall) are unaffected.
- **Look String Versions (`APPEARANCE_CUSTOM_COLORS`):** Built-in panel colours paint in three layers: the theme base, then the Vibrant table, then panel overrides. The codec stays on `~6` (4 channels: accent, value, icon, sub) until any panel sets a Background, when it writes `~7` (5 channels), so a watch still on an older Gridlock or Sidereel build keeps reading its colours. `store/migrate.ts` migrates legacy `~3` to `~5` and Custom theme strings on first open.
- **Inner Panels and Shared Vibrant Colours:** Panels sharing another panel's Vibrant colour declare `colourOf`, and composite panels (such as Watch & Phone Battery) declare `inner` in `core/pkjs/module-panels.ts`. C specs verify both.
- **Backups (the plugin's `app/backup/backup.ts`, groups in `store/backup.ts`):** JSON tagged `pebble-settings-backup` split into the face's groups and `Settings`, for mosaic three (`Layouts`, `Look`, `Settings`), omitting the watch pin, reading handouts, and complication picks. Browser-created backups default `Settings` to unticked on import so site designs do not overwrite phone locations, units, or sources. The plugin's `app/plugins/handouts.ts` re-issues reading handouts across imports and undo. Neither Mosaic face currently has `KEYED_SELECTS` API-key rows. Any future face that adds them must exclude keys by default and handle provider switches on import.
- **Panel Pictures and Masks (the plugin's `app/pictures/source.ts`):** Pictures are not bundled into JS. They load from files beside the page in a browser or over the bridge via `settingsPage.assets` on a phone.
  - **Square (`emery`):** Painted dynamically from `resources/thumbnails/mask` (`thumbs-mask`) and header-off `mask-bare` (`thumbs-mask-bare`) via `components/panel-picture/paint.ts` (on the plugin's `app/pictures/indexed.ts`) and `core/tools/masks/roles.ts`.
  - **Round (`gabbro`):** Position strips painted from `resources/round/mask` (`round-mask`, header-on only, while borders still follow the Border switch).
  - **Fallbacks:** Panels marked plain in `masks.json` (or `resources/round/masks.json`) serve pre-rendered PNGs instead, using `mono-white/` and `mono-black/` shots when present or greyscaled Vibrant otherwise. Per-watch panel exclusions live in `layout/watch.ts`.
