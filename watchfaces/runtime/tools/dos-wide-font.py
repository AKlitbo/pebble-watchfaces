"""Builds the four wide letters the DOS frames draw by hand.

At 15px VT323 has four pixels for a letter, which is too few for an M or a W, so they fill in. This
draws those four letters five pixels wide and leaves every other letter to VT323. The DOS pages put
this font ahead of VT323 for their 15px text.

    python tools/dos-wide-font.py

Needs fontTools. Output: frame/fonts/dos-wide.ttf
"""
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

PIXEL = 100  # units to a pixel, so 15 pixels make the em
EM = 15 * PIXEL
ADVANCE = 6 * PIXEL  # the same as VT323 at 15px

# each grid sits on the baseline
LETTERS = {
    "M": ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#", "#...#"],
    "W": ["#...#", "#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
    "m": ["##.#.", "#.#.#", "#.#.#", "#.#.#", "#.#.#", "#.#.#"],
    "w": ["#...#", "#...#", "#.#.#", "#.#.#", "#.#.#", ".#.#."],
}


def draw(rows):
    """One square for every filled pixel."""
    pen = TTGlyphPen(None)
    for down, row in enumerate(rows):
        bottom = (len(rows) - 1 - down) * PIXEL
        for across, pixel in enumerate(row):
            if pixel != "#":
                continue
            left = across * PIXEL
            pen.moveTo((left, bottom))
            pen.lineTo((left, bottom + PIXEL))
            pen.lineTo((left + PIXEL, bottom + PIXEL))
            pen.lineTo((left + PIXEL, bottom))
            pen.closePath()
    return pen.glyph()


def main():
    out = Path(__file__).resolve().parent.parent / "frame" / "fonts" / "dos-wide.ttf"
    out.parent.mkdir(exist_ok=True)

    names = [".notdef", *LETTERS]
    font = FontBuilder(EM, isTTF=True)
    font.setupGlyphOrder(names)
    font.setupCharacterMap({ord(letter): letter for letter in LETTERS})
    font.setupGlyf({".notdef": TTGlyphPen(None).glyph(), **{letter: draw(rows) for letter, rows in LETTERS.items()}})
    font.setupHorizontalMetrics({name: (ADVANCE, 0) for name in names})
    font.setupHorizontalHeader(ascent=12 * PIXEL, descent=-3 * PIXEL)
    font.setupNameTable({"familyName": "DOS Wide", "styleName": "Regular"})
    font.setupOS2(sTypoAscender=12 * PIXEL, sTypoDescender=-3 * PIXEL, usWinAscent=12 * PIXEL, usWinDescent=3 * PIXEL)
    font.setupPost()
    font.font["head"].created = font.font["head"].modified = 0  # so a rebuild writes the same file
    font.font.recalcTimestamp = False
    font.save(out)
    print(f"wrote {out}")


if __name__ == "__main__":
    main()
