"""
Cuts Latin subsets of VT323 and Share Tech Mono, and ASCII subsets of News Cycle, as WOFF2 files for the
settings app.

The skin sets its window titles in VT323 and everything else in Share Tech Mono, the two faces the
desktops draw with. The Build watch sets its slots in the same two, and Desktop 2000's in News Cycle,
which stands in for the firmware's Gothic. A slot only ever shows printable ASCII, so News Cycle keeps
just that. The app loads each file through the host, so a phone hands it over the settings page bridge
and the page never asks the wearer to allow fonts.googleapis.com.

Each keeps only the Latin letters, punctuation, and symbols a settings page shows, so a saved place
such as Lodz or Da Nang with its accents still draws in the font. The OFL reserves the name Share for
Share Tech Mono as published, and News Cycle's own name for it, and a subset counts as a modified
version, so those are renamed Runtime Mono and Runtime Gothic inside the file and on the page. VT323
reserves no name and keeps its own. Every file keeps its copyright and licence records, and OFL.txt
beside them carries the licence.

The fonts keep their own timestamps, so a run with nothing changed writes the same bytes.

Run it with `npm run gen:settings-fonts` after changing a font or the characters it keeps. It needs
Python with fontTools and brotli, and News Cycle in the repo's vendor/fonts/news-cycle.

Input:  resources/fonts/VT323-Regular.ttf, resources/fonts/ShareTechMono-Regular.ttf, and
        vendor/fonts/news-cycle/NewsCycle-Regular.ttf and NewsCycle-Bold.ttf
Output: resources/settings/vt323.woff2, runtime-mono.woff2, runtime-gothic.woff2, and
        runtime-gothic-bold.woff2
"""
import os

from fontTools import subset
from fontTools.ttLib import TTFont

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, '..', 'resources', 'fonts')
NEWS_CYCLE = os.path.join(HERE, '..', '..', '..', 'vendor', 'fonts', 'news-cycle')
OUTPUT = os.path.join(HERE, '..', 'resources', 'settings')

# printable ASCII, Latin-1, Latin Extended A and B, the Vietnamese letters, the dashes, quotes,
# bullet, and ellipsis, the per mille and angle quotes, the euro and trademark signs, the arrows
# Undo and Redo draw, and the triangles, multiplication sign, and check mark the shell's buttons draw
KEPT = (list(range(0x20, 0x7F)) + list(range(0xA0, 0x250)) + list(range(0x1EA0, 0x1F00))
        + list(range(0x2010, 0x2028)) + list(range(0x2030, 0x203B)) + [0x20AC, 0x2122]
        + list(range(0x2190, 0x21C0)) + [0x25B2, 0x25B4, 0x25B6, 0x25BC, 0x25BE, 0x25C0, 0x2713, 0x2715])

# printable ASCII, all a slot shows
ASCII = list(range(0x20, 0x7F))

# the file each font is cut from, the file it lands in, its new family, style, and PostScript names, and the
# characters it keeps. a name of None keeps the font's own
SOURCES = [
    (os.path.join(FONTS, 'VT323-Regular.ttf'), 'vt323.woff2', None, None, None, KEPT),
    (os.path.join(FONTS, 'ShareTechMono-Regular.ttf'), 'runtime-mono.woff2', 'Runtime Mono', 'Regular', 'RuntimeMono-Regular', KEPT),
    (os.path.join(NEWS_CYCLE, 'NewsCycle-Regular.ttf'), 'runtime-gothic.woff2', 'Runtime Gothic', 'Regular', 'RuntimeGothic-Regular', ASCII),
    (os.path.join(NEWS_CYCLE, 'NewsCycle-Bold.ttf'), 'runtime-gothic-bold.woff2', 'Runtime Gothic', 'Bold', 'RuntimeGothic-Bold', ASCII),
]


def cut(file, family, style, postscript, kept):
    """One font's subset as a WOFF2, renamed in every record that says which font it is."""
    options = subset.Options()
    options.flavor = 'woff2'
    options.layout_features = ['*']
    options.name_IDs = ['*']
    options.name_languages = ['*']
    options.notdef_outline = True

    font = TTFont(file, recalcTimestamp=False)
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(unicodes=kept)
    subsetter.subset(font)

    # the copyright and licence records stay as they are
    if postscript:
        names = {1: family, 2: style, 3: postscript, 4: family + ' ' + style, 6: postscript, 16: family, 17: style, 18: family + ' ' + style}
        for record in font['name'].names:
            if record.nameID in names:
                record.string = names[record.nameID]

    font.flavor = 'woff2'
    return font


def build():
    os.makedirs(OUTPUT, exist_ok=True)
    sizes = []

    for file, out, family, style, postscript, kept in SOURCES:
        font = cut(file, family, style, postscript, kept)
        path = os.path.join(OUTPUT, out)
        font.save(path)
        sizes.append('%s %d KB' % (out, os.path.getsize(path) // 1024))

    print('wrote resources/settings/, ' + ', '.join(sizes))


if __name__ == '__main__':
    build()
