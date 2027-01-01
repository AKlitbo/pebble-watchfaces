"""
Cuts Latin subsets of VT323 and Share Tech Mono as WOFF2 files for the settings app's skin.

The skin sets its window titles in VT323 and everything else in Share Tech Mono, the two faces the
desktops draw with. The app loads each file through the host, so a phone hands it over the settings
page bridge and the page never asks the wearer to allow fonts.googleapis.com.

Each keeps only the Latin letters, punctuation, and symbols a settings page shows, so a saved place
such as Lodz or Da Nang with its accents still draws in the font. The OFL reserves the name Share for
Share Tech Mono as published, and a subset counts as a modified version, so that one is renamed
Runtime Mono inside the file and on the page. VT323 reserves no name and keeps its own. Both files keep
their copyright and licence records, and OFL.txt beside them carries the licence.

The fonts keep their own timestamps, so a run with nothing changed writes the same bytes.

Run it with `npm run gen:settings-fonts` after changing a font or the characters it keeps. It needs
Python with fontTools and brotli.

Input:  resources/fonts/VT323-Regular.ttf and resources/fonts/ShareTechMono-Regular.ttf
Output: resources/settings/vt323.woff2 and resources/settings/runtime-mono.woff2
"""
import os

from fontTools import subset
from fontTools.ttLib import TTFont

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, '..', 'resources', 'fonts')
OUTPUT = os.path.join(HERE, '..', 'resources', 'settings')

# printable ASCII, Latin-1, Latin Extended A and B, the Vietnamese letters, the dashes, quotes,
# bullet, and ellipsis, the per mille and angle quotes, the euro and trademark signs, the arrows
# Undo and Redo draw, and the triangles, multiplication sign, and check mark the shell's buttons draw
KEPT = (list(range(0x20, 0x7F)) + list(range(0xA0, 0x250)) + list(range(0x1EA0, 0x1F00))
        + list(range(0x2010, 0x2028)) + list(range(0x2030, 0x203B)) + [0x20AC, 0x2122]
        + list(range(0x2190, 0x21C0)) + [0x25B2, 0x25B4, 0x25B6, 0x25BC, 0x25BE, 0x25C0, 0x2713, 0x2715])

# the file each font is cut from, the file it lands in, and its new family and PostScript names. a name of
# None keeps the font's own
SOURCES = [
    ('VT323-Regular.ttf', 'vt323.woff2', None, None),
    ('ShareTechMono-Regular.ttf', 'runtime-mono.woff2', 'Runtime Mono', 'RuntimeMono-Regular'),
]


def cut(file, family, postscript):
    """One font's subset as a WOFF2, renamed in every record that says which font it is."""
    options = subset.Options()
    options.flavor = 'woff2'
    options.layout_features = ['*']
    options.name_IDs = ['*']
    options.name_languages = ['*']
    options.notdef_outline = True

    font = TTFont(os.path.join(FONTS, file), recalcTimestamp=False)
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(unicodes=KEPT)
    subsetter.subset(font)

    # the copyright and licence records stay as they are
    if postscript:
        names = {1: family, 3: postscript, 4: family + ' Regular', 6: postscript, 16: family, 18: family + ' Regular'}
        for record in font['name'].names:
            if record.nameID in names:
                record.string = names[record.nameID]

    font.flavor = 'woff2'
    return font


def build():
    os.makedirs(OUTPUT, exist_ok=True)
    sizes = []

    for file, out, family, postscript in SOURCES:
        font = cut(file, family, postscript)
        path = os.path.join(OUTPUT, out)
        font.save(path)
        sizes.append('%s %d KB' % (out, os.path.getsize(path) // 1024))

    print('wrote resources/settings/, ' + ', '.join(sizes))


if __name__ == '__main__':
    build()
