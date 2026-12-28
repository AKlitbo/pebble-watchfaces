# Third-Party Notices

The watchfaces in this repository are under the AGPL-3.0-or-later, see [LICENSE](LICENSE). They bundle the third-party work below, each of which keeps its own licence. This file passes those licences on to anyone who receives a watchface or this repository.

For who made these and what they are used for, see the Credits section of each face's README, linked from the [Watchfaces](README.md#watchfaces) table.

Each face bundles only what it uses, so the notices are grouped by what ships in which `.pbw`.

## Fonts

Each face bundles its `.ttf` files under `watchfaces/<face>/resources/fonts/`, and the build converts them into the watch's own font format, so both this repository and the built watchface carry them.

All fonts below are under the SIL Open Font License 1.1, published at <https://openfontlicense.org>. Each face ships an `OFL.txt` beside its fonts carrying the full licence text and the copyright notice each font declares in its own metadata.

### Sketchbook Horizon

Sketchbook Horizon uses a single typeface and bundles its own copy.

- **[Patrick Hand](https://fonts.google.com/specimen/Patrick+Hand)**: Copyright (c) 2010-2012 Patrick Wagesreiter, with Reserved Font Name "Patrick Hand". Licence text in its [OFL.txt](watchfaces/sketchbook-horizon/resources/fonts/OFL.txt). The settings page carries a Latin subset of it, renamed Sketchbook Hand as the licence asks of a modified version under a Reserved Font Name, built by `watchfaces/sketchbook-horizon/tools/page-font.py`.

### Mosaic

Gridlock and Sidereel bundle the same set. The clock and values are set in Teko and Share Tech Mono, and the rest are the header-font options the settings page offers, so a build carries all of them whichever one is picked. Each face bundles its own copy under one `OFL.txt` ([Gridlock](watchfaces/mosaic/gridlock/resources/fonts/OFL.txt), [Sidereel](watchfaces/mosaic/sidereel/resources/fonts/OFL.txt)), which carries a copyright notice for each.

- **[Teko](https://fonts.google.com/specimen/Teko)**: Copyright 2023 The Teko Project Authors
- **[Share Tech Mono](https://fonts.google.com/specimen/Share+Tech+Mono)**: Copyright (c) 2012, Carrois Type Design, Ralph du Carrois, with Reserved Font Name 'Share'
- **[Aldrich](https://fonts.google.com/specimen/Aldrich)**: Copyright (c) Matthew Desmond, 2011
- **[Electrolize](https://fonts.google.com/specimen/Electrolize)**: Copyright (c) 2011, Cyreal, with Reserved Font Name "Electrolize"
- **[Kode Mono](https://fonts.google.com/specimen/Kode+Mono)**: Copyright 2023 The Kode Mono Project Authors
- **[Pixelify Sans](https://fonts.google.com/specimen/Pixelify+Sans)**: Copyright 2021 The Pixelify Sans Project Authors
- **[Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P)**: Copyright 2012 The Press Start 2P Project Authors, with Reserved Font Name "Press Start 2P"
- **[Quantico](https://fonts.google.com/specimen/Quantico)**: Copyright (c) 2011 Matthew Desmond, with Reserved Font Name "Quantico"

One of the header fonts is not under the OFL:

- **[LECO 2014](https://www.1001fonts.com/leco-2014-font.html)**: released into the public domain by its author. It ships as `LECO2014-Regular.ttf` beside the others, and the note at the foot of each face's `OFL.txt` says so, since the OFL text there does not cover it.

### Runtime

Its fonts share one [OFL.txt](watchfaces/runtime/resources/fonts/OFL.txt), which carries a copyright notice for each.

- **[Teko](https://fonts.google.com/specimen/Teko)**: Copyright 2023 The Teko Project Authors
- **[Share Tech Mono](https://fonts.google.com/specimen/Share+Tech+Mono)**: Copyright (c) 2012, Carrois Type Design, Ralph du Carrois, with Reserved Font Name 'Share'. The settings page carries a Latin subset of it, renamed Runtime Mono as the licence asks of a modified version under a Reserved Font Name, built by `watchfaces/runtime/tools/page-font.py` along with a subset of VT323
- **[VT323](https://fonts.google.com/specimen/VT323)**: Copyright 2011, The VT323 Project Authors
- **[Cousine](https://fonts.google.com/specimen/Cousine)**: Copyright 2026 The Cousine Project Authors

## Icons

The SVG sources for the weather, glyph, and Bluetooth icons are not in this repository. They are fetched to regenerate the icons, and only the rendered PNGs are bundled.

Which of these a face bundles depends on what it draws. See each face's `resources/icons.json`. Sketchbook Horizon draws its weather into the scene, so it bundles the Bluetooth, speaker, and health glyphs.

- **[Weather Icons by Erik Flowers](https://github.com/erikflowers/weather-icons)**: SIL Open Font License 1.1 for the font, MIT for the code. Rendered PNGs bundled by Gridlock and Sidereel
- **[UXWing](https://uxwing.com)** (the health, weather, time and system glyphs): the [UXWing licence](https://uxwing.com/license/), which allows use without attribution but does not allow redistributing the icons themselves. SVG sources fetched separately, rendered PNGs bundled by Runtime, Sketchbook Horizon, Gridlock and Sidereel
- **[SVG Repo](https://www.svgrepo.com)** (the Bluetooth glyphs): [CC Attribution](https://www.svgrepo.com/page/licensing/#CC%20Attribution). SVG sources fetched into `vendor/svgrepo/`, rendered PNGs bundled by every face but Runtime, which shows no Bluetooth glyph

## Archived Watchfaces

The retired faces in [archive/](archive/) still carry their bundled fonts and rendered icon PNGs in this repository under the same licences above:

- **Radar Array** (`archive/radar-array/`): **[Share Tech Mono](https://fonts.google.com/specimen/Share+Tech+Mono)** ([OFL.txt](archive/radar-array/resources/fonts/OFL.txt)) and Bluetooth glyphs from **[SVG Repo](https://www.svgrepo.com)**.
- **Sketchbook family (Ridgeline, Shoreline, Skyline, and Treeline)** (`archive/sketchbook/`): **[Patrick Hand](https://fonts.google.com/specimen/Patrick+Hand)** (`OFL.txt` in each face's `resources/fonts/`), health and status glyphs from **[UXWing](https://uxwing.com)**, and Bluetooth glyphs from **[SVG Repo](https://www.svgrepo.com)**.

## Trademarks

Visual Studio Code is a trademark of Microsoft. The Runtime face's VSCode IDE desktop is an unaffiliated homage and is not endorsed by or associated with Microsoft. No trademark licence is granted or implied.

Apache NetBeans and NetBeans are trademarks of The Apache Software Foundation. The face's NetBeans desktop is an unaffiliated homage and is not endorsed by or associated with The Apache Software Foundation. No trademark licence is granted or implied.

Norton Commander is a trademark of Gen Digital Inc. The face's DOS Norton Commander desktop is an unaffiliated homage and is not endorsed by or associated with Gen Digital. No trademark licence is granted or implied.

Turbo C++ is a trademark of Embarcadero Technologies. The face's DOS Turbo C++ IDE desktop is an unaffiliated homage and is not endorsed by or associated with Embarcadero. No trademark licence is granted or implied.

Refer to each source above for the full terms.
