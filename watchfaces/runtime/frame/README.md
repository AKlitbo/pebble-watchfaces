# Runtime Frames

HTML and CSS templates used to bake the static desktop background PNGs for Runtime.

## VS Code Themes

`vscode~emery.html` renders the VS Code desktop and bakes once per `css/theme_<name>.css` stylesheet, as configured in `frame.config.json`:

```sh
export FONTCONFIG_FILE=$PWD/frame/fonts.conf
paf gen runtime background --frame vscode --theme all
```

`fonts.conf` turns off browser font anti-aliasing so baked text matches the crisp bitmap text the watch draws beside it. Export `FONTCONFIG_FILE` before every bake command below. It works on Linux and WSL.

## DOS Wide Font

The DOS desktops draw small text in VT323 at 15px, where `M` and `W` lack enough horizontal pixels and fill in. `fonts/dos-wide.ttf` holds hand-drawn replacements for those letters. Regenerate it with:

```sh
python tools/dos-wide-font.py
```

## Other Desktops

Every other HTML file defines a standalone desktop linked to its own `css/desktop_<name>.css`. Because that filename has no `theme_` in it, theme swaps leave the base sheet intact. Each base sheet sets role-based CSS variables prefixed with the desktop name, overridden by:

- `css/desktop_<name>_dark.css` (Dark)
- `css/desktop_<name>_terminal.css` (Terminal greens)
- `css/desktop_<name>_amber.css` (Amber)

Runtime's `frame.config.json` sets no `frameThemes`, so each non-VS Code desktop is baked per theme and copied into `resources/images/` by hand. Baking with `--theme light` keeps Classic colours because `theme_light.css` sets VS Code variables only, while `theme_dark.css`, `theme_terminal.css`, and `theme_amber.css` import every desktop's matching override sheet:

```sh
paf gen runtime background --frame win95 --theme light --out targets/bake/win95.png
cp targets/bake/win95~emery.png resources/images/background-win95~emery.png
paf gen runtime background --frame win95 --theme dark --out targets/bake/win95-dark.png
cp targets/bake/win95-dark~emery.png resources/images/background-win95-dark~emery.png
paf gen runtime background --frame win95 --theme terminal --out targets/bake/win95-terminal.png
cp targets/bake/win95-terminal~emery.png resources/images/background-win95-terminal~emery.png
paf gen runtime background --frame win95 --theme amber --out targets/bake/win95-amber.png
cp targets/bake/win95-amber~emery.png resources/images/background-win95-amber~emery.png
```

> [!NOTE]
> `paf gen runtime all` refuses this face, since it has themes and more than one frame and sets no `frameThemes`. Use the per-frame commands above instead.

**TODO:** Set `frameThemes` and `bareFrameTheme` in `frame.config.json` so the frame plugin bakes every desktop under its own names, and drop the manual copy step.
