# Mosaic Settings App

A Preact settings app shared by the Mosaic watchfaces (Gridlock and Sidereel). It renders the layout builder, Plugins & Complications, Look, and Settings pages, saving each change directly to the watch as a live preview.

Each face registers it as `settingsPage` in `pebble.appinfo.json` so the framework bundles it into the phone-side JS. The same app also runs standalone in a browser via `browser-host.ts` for local development and the web settings site.

## Running Locally

From WSL, in `watchfaces/mosaic`:

```sh
npm run settings:dev -- gridlock [--out <folder>] [--watch]
```

Serve the output folder (`targets/settings-dev/<face>/` by default) with any static server and open `index.html`. The dev build runs on `browser-host.ts` with fixture plugins from `dev/fixture.ts`, stores state in its own `localStorage` namespace (`localStorage.clear()` resets it), and adds a **Watch Log** button showing each saved payload.

Useful query parameters:

- `?platform=gabbro` opens the page as the Pebble Round 2.
- `?fail=1` makes every save fail.
- `?site` opens the page as the settings site does, with no phone and the sample store plugin catalogue.

To preview the production settings-site build locally:

```sh
npm run settings:site -- --serve
```

This builds each face into `targets/settings-site/<face>/` and serves it at `http://localhost:8080/pebble-watchface-configuration/<face>/`. Each output includes the browser-hosted app, assets, `site.json`, and build-time folded pages (`page-<platform>.json` via `dev/site-pages.ts`). The full site and home page live in [`pebble-watchface-configuration`](https://github.com/AKlitbo/pebble-watchface-configuration), which fetches the live store catalogue to `plugins.json` at the site root (`dev/plugin-catalogue.sample.json` stands in locally).

## Project Layout

- **`main.tsx`:** Fetches the folded page and saved settings from the host and mounts the app.
- **`face.ts`, `host.ts`, `data.ts`:** Per-face contract, host interface, and generated data shapes.
- **`phone-host.ts`, `on-phone.ts`:** Live Pebble bridge host (pings the phone every 5 s while open).
- **`browser-host.ts`:** Standalone browser host (`localStorage` per face UUID and platform, direct Open-Meteo place search, `plugins.json` store catalogue, and single-listing `apps.repebble.com` lookup).
- **`store/`:** Document state, mutations, undo/redo, live save (flushing on page hide and Enter in text fields), codec, Look-string migration (`migrate.ts`), backup serialization (`backup.ts`), and reading handouts (`handouts.ts`).
- **`layout/`, `theme/`, `plugin/`, `types.ts`:** Saved formats and rules shared with phone JS and Mosaic tools, with co-located specs.
- **`model/`:** Grid geometry, watch shape, palette catalogue, folded-page visibility rules, complication/plugin views, and Pebble 64 colour helpers.
- **`components/`:** One kebab-case folder per component (`name.ts` logic/hooks, `name.tsx` view, `name.scss` styles, `name.spec.ts` tests).
- **`styles/`:** Shared tokens (`_tokens.scss`), page column/insets (`_page.scss`), cards (`_card.scss`), and controls (`_controls.scss`).
- **`drag.ts`, `wide.ts`, `pictures.ts`:** Pointer drag-and-drop (with touch hold-to-drag), wide-screen breakpoint, and asset loading.
- **`dev/`:** Dev and site build scripts, fixtures, and sample plugin catalogue.
- **`core/tools/settings-page/page-plugins.ts`:** Shared esbuild plugins (including SCSS compilation).

Each face wires into this app through `src/settings/page.ts` (phone entry), `src/settings/main.ts` (grid rules, starters, and round ring from `src/settings/layout/`), and generated `src/settings/settings-data.g.ts`. Re-run `paf gen <face> settings-data` after changing panels or pictures.

## Key Contracts and Invariants

- **Settings Rows Come from the Phone at Runtime:** The app does not bake settings rows at build time. It renders the folded page sent by the phone on open (or `page-<platform>.json` on the site, and `dev/fixture.ts` in dev).
- **Store Plugin Catalogue (Site Mode):** `plugin/catalogue.ts` defines the `plugins.json` format and filtering rules. `pebble-watchface-configuration` keeps a copy in `site/plugin-catalogue.ts`, and both repos test against `plugin/catalogue.fixture.json`. Multi-instance sources selected on the site save positional indices (`#0` to `#4`), which the phone binds in the same order as the watch.
- **Wide Layout (`wide.ts`):** At `900×600` or larger, `is-desk` is added to `<html>` so the watch stays docked beside every tab. Keep all desktop styles inside `_tokens.scss`'s `wide` mixin so phones (including landscape phones under 600 px tall) are unaffected.
- **Look String Versions (`APPEARANCE_CUSTOM_COLORS`):** Built-in panel colours paint in three layers: the theme base, then the Vibrant table, then panel overrides. The codec stays on `~6` (4 channels: accent, value, icon, sub) until any panel sets a Background, when it writes `~7` (5 channels), so a watch still on an older Gridlock or Sidereel build keeps reading its colours. `store/migrate.ts` migrates legacy `~3` to `~5` and Custom theme strings on first open.
- **Inner Panels and Shared Vibrant Colours:** Panels sharing another panel's Vibrant colour declare `colourOf`, and composite panels (such as Watch & Phone Battery) declare `inner` in `core/pkjs/module-panels.ts`. C specs verify both.
- **Backups (`store/backup.ts`):** JSON tagged `pebble-settings-backup` split into three groups (`Layouts`, `Look`, `Settings`), omitting the watch pin, reading handouts, and complication picks. Browser-created backups default `Settings` to unticked on import so site designs do not overwrite phone locations, units, or sources. `store/handouts.ts` re-issues reading handouts across imports and undo. Neither Mosaic face currently has `KEYED_SELECTS` API-key rows. Any future face that adds them must exclude keys by default and handle provider switches on import.
- **Panel Pictures and Masks (`pictures.ts`):** Pictures are not bundled into JS. They load from files beside the page in a browser or over the bridge via `settingsPage.assets` on a phone.
  - **Square (`emery`):** Painted dynamically from `resources/thumbnails/mask` (`thumbs-mask`) and header-off `mask-bare` (`thumbs-mask-bare`) via `components/panel-picture/paint.ts` and `core/tools/masks/roles.ts`.
  - **Round (`gabbro`):** Position strips painted from `resources/round/mask` (`round-mask`, header-on only, while borders still follow the Border switch).
  - **Fallbacks:** Panels marked plain in `masks.json` (or `resources/round/masks.json`) serve pre-rendered PNGs instead, using `mono-white/` and `mono-black/` shots when present or greyscaled Vibrant otherwise. Per-watch panel exclusions live in `layout/watch.ts`.
