# Frames

`vscode~emery.html` is the VS Code desktop, baked once per `css/theme_<name>.css` sheet, as `frame.config.json` sets up:

```sh
export FONTCONFIG_FILE=$PWD/frame/fonts.conf
paf gen runtime background --frame vscode --theme all
```

`fonts.conf` turns off the browser's text smoothing, so the baked text matches the text the watch draws beside it. Set it before every bake on this page. It works on Linux, which includes WSL.

The DOS pages draw their small text in VT323 at 15px, where an M or a W has too few pixels and fills in. `fonts/dos-wide.ttf` holds those letters drawn by hand. `python tools/dos-wide-font.py` writes it.

Every other page here is a desktop of its own, and links its own `css/desktop_<name>.css`. That name has no `theme_` in it, so the theme swap leaves the sheet alone. The sheet sets its colours by job in variables named with the desktop's prefix. `css/desktop_<name>_dark.css` sets them again for the Dark look, `css/desktop_<name>_terminal.css` in greens for the Terminal look, and `css/desktop_<name>_amber.css` in ambers for the Amber look.

The frame plugin bakes a face with themes one theme at a time, so each desktop is baked under a theme and the PNG copied into place by hand. Under `light` the page keeps its Classic colours, since that sheet sets only VS Code's variables. `theme_dark.css` imports every desktop's Dark sheet, `theme_terminal.css` every Terminal sheet, and `theme_amber.css` every Amber sheet, so under `dark`, `terminal`, and `amber` the page takes those looks.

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

`paf gen runtime all` refuses this face, since it has themes and more than one frame. Bake the VS Code themes and each desktop with the commands above instead.

TODO: bake the desktops through the frame plugin once it bakes themes per frame, and drop the hand copy.
