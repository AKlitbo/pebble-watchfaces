/**
 * @file custom_colors.c
 * @brief Keeps the packed appearance string and decodes it into per-panel colours and flags. See custom_colors.h.
 *
 * @ingroup family-mosaic
 */
#include "mosaic/custom_colors.h"

#include "mosaic/engine/panel_engine.h"

#include <stdio.h>
#include <string.h>

/**
 * @addtogroup family-mosaic
 * @{
 */

/** @brief The colour half of the packed string, under its own key. */
typedef struct
{
    uint8_t version;
    char    colors[MOSAIC_CUSTOM_COLORS_LEN];
} MosaicCustomTheme;
_Static_assert(sizeof(MosaicCustomTheme) == 251, "custom theme blob size is frozen; fields append only");

/** @brief The flag half, under its own key so neither can crowd the other past the 256 bytes one holds. */
typedef struct
{
    uint8_t version;
    char    flags[MOSAIC_CUSTOM_FLAGS_LEN];
} MosaicCustomFlags;
_Static_assert(sizeof(MosaicCustomFlags) == MOSAIC_CUSTOM_FLAGS_FIRST_SIZE, "custom flags blob size is frozen; fields append only");

static MosaicCustomTheme s_custom_theme;
static MosaicCustomFlags s_custom_flags;

// storage only. neither schema lists a field, since the joined string arrives on its own key and
// mosaic_set_custom_colors splits it, so the framework's sanitize pass never looks at the two and
// every read of them has to stop at the end of the buffer by itself
static const SettingsSchema s_custom_flags_schema = {
    .key = MOSAIC_CUSTOM_FLAGS_KEY,
    .version = MOSAIC_CUSTOM_FLAGS_VERSION,
    SETTINGS_BLOB(s_custom_flags, MOSAIC_CUSTOM_FLAGS_FIRST_SIZE),
};

const SettingsSchema mosaic_custom_theme_schema = {
    .key = MOSAIC_CUSTOM_THEME_KEY,
    .version = MOSAIC_CUSTOM_THEME_VERSION,
    SETTINGS_BLOB(s_custom_theme, 251),
    .companion = &s_custom_flags_schema,
};

// the wire string is "~3" then a colour section then a flag section, sparse: only a customized
// module gets a record, so the string stays small. a colour record is the module id then
// [accent][value][icon][subtitle]. a flag record is the module id then two packed flag chars.
// every id and colour char is one base64 symbol holding 0..63, and '.' (or any non-base64 char)
// leaves that channel mono. a "~4" string is the same, except an id from 64 up is written as
// '!' and one more char
//
// the two flag chars carry an 8-bit value split across two base64 symbols (6 bits each, 8
// used) so the header/border toggles can be kept PER SIZE rather than per module. the byte is
// Σ (headerless[s] ? 1<<s : 0) | (borderless[s] ? 1<<(4+s) : 0) for size index s (matches
// ModuleSize: 1x2=0, 2x2=1, 1x4=2, 2x4=3). flagsLo = alphabet[byte & 63], flagsHi =
// alphabet[(byte >> 6) & 63]. that makes the flag section opaque codes rather than readable
// letters, but keeps the packed table well under the persist ceiling
//
// only the "~3" and "~4" shapes carry records here. the phone decodes the older layouts and re-sends
// them as "~3" (see parseAppearance in core/pkjs/clay/builder/ts/theme/codec.ts), so anything
// else reaching the watch reads as plain, as do the "0" default and the empty string. a record
// that runs past the end of its section is unset. the colours only apply under THEME_CUSTOM but
// the header and border flags read in every theme

/// leads the string so we can tell it from an empty or unrecognized one. keep in step with
/// core/pkjs/clay/builder/ts/theme/codec.ts
#define CUSTOM_FORMAT_MARKER '~'

/// a ~4 string writes a module id from 64 up as this and one more char, for ids 64 to 127. a ~3
/// string never holds it, so there it stays a junk id. keep in step with ID_ESCAPE in the JS encoder
#define CUSTOM_ID_ESCAPE '!'

// the url-safe base64 alphabet, one symbol per 64-colour palette index. keep in step with
// the JS encoder in core/pkjs/clay/builder/ts/theme/codec.ts: both map index 0..63 onto the same char
static const char s_color_alphabet[] =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

static MosaicCustomColor s_custom[MOD_TYPE_COUNT];
// one packed byte of per-size flags per module: bit s is "hide header" for size s, and bit 4+s
// is "hide border". kept packed (rather than a bool per size) to stay small in RAM
static uint8_t s_flags[MOD_TYPE_COUNT];
// false until the saved blobs have been parsed into s_custom/s_flags. mosaic_set_custom_colors
// clears it so the next read parses again. cheaper than holding a copy of the string to compare
static bool s_custom_parsed;

/**
 * @brief Turns one colour char into its palette index.
 *
 * @param ch The character.
 * @return 0 to 63, or -1 when it names no colour (the '.' marker or any junk stays mono).
 */
static int color_index(char ch)
{
    if (ch == '\0')
    {
        return -1;
    }
    const char *at = strchr(s_color_alphabet, ch);
    return at ? (int)(at - s_color_alphabet) : -1;
}

/**
 * @brief Reads the module id token at off, escaped or not.
 *
 * @param text The section being walked.
 * @param len How many chars of it are readable.
 * @param off Where the token starts.
 * @param escapes Whether the string is ~4, the only shape that may hold an escaped id.
 * @param token Filled in with how many chars the token took.
 * @return The id, or -1 for a token that names none.
 */
static int read_id(const char *text, size_t len, size_t off, bool escapes, size_t *token)
{
    if (escapes && text[off] == CUSTOM_ID_ESCAPE)
    {
        *token = 2;
        int low = off + 1 < len ? color_index(text[off + 1]) : -1;
        return low < 0 ? -1 : 64 + low;
    }

    *token = 1;
    return color_index(text[off]);
}

/**
 * @brief Reads one colour channel char into col.
 *
 * The alpha bits are forced opaque so a bad byte can never paint a panel invisible.
 *
 * @param ch The channel character.
 * @param col Filled in with the colour when the char names one.
 * @return True when a real colour was read.
 */
static bool read_channel(char ch, GColor *col)
{
    int idx = color_index(ch);
    if (idx < 0)
    {
        return false;
    }

    col->argb = (uint8_t)(idx | 0xC0);
    return true;
}

/**
 * @brief Unpacks the two flag chars (already color_index'd to lo/hi) into a module's per-size flags.
 *
 * The two chars pack into one byte: bit s is headerless[s], and bit 4+s is borderless[s].
 *
 * @param id The module id.
 * @param lo The low flag nibble (or negative for an unreadable char, treated as 0).
 * @param hi The high flag nibble (or negative, treated as 0).
 */
static void unpack_flags(uint8_t id, int lo, int hi)
{
    s_flags[id] = (uint8_t)((lo < 0 ? 0 : lo) | ((hi < 0 ? 0 : hi) << 6));
}

/**
 * @brief The offset of the first ch within cap bytes, or cap when there is none.
 *
 * Both custom blobs sit outside the settings table, so nothing NUL-checks them on load. A
 * damaged one can arrive with no terminator at all, and a plain strlen or strchr would run off
 * the end into whatever bss follows. Scanning by hand rather than through memchr also keeps
 * that function out of the binary, which is worth more than it costs at this size.
 *
 * @param blob The buffer.
 * @param cap Its size.
 * @param ch The byte to find. NUL gives the readable length.
 * @return The offset of the first ch, or cap when it holds none.
 */
static size_t bounded_find(const char *blob, size_t cap, char ch)
{
    size_t off = 0;
    while (off < cap && blob[off] != ch)
    {
        off++;
    }

    return off;
}

/**
 * @brief Parses the custom colour blobs into the per-module cache, unless it is already up to date.
 */
static void ensure_custom_parsed(void)
{
    if (s_custom_parsed)
    {
        return;
    }
    s_custom_parsed = true;

    memset(s_custom, 0, sizeof(s_custom));
    memset(s_flags, 0, sizeof(s_flags));

    // the two blobs are the colour section and the flag section of one "~3 colours | flags"
    // string, each under its own persist key. the parser reads a section at a time, so they are
    // read where they sit
    const char *colors = s_custom_theme.colors;
    size_t colors_len = bounded_find(colors, sizeof(s_custom_theme.colors), '\0');

    // only a tagged "~3" or "~4" string carries records. the "0" default, the empty string and any
    // blob the phone has not re-sent in that shape leave every module plain
    if (colors_len < 2 || colors[0] != CUSTOM_FORMAT_MARKER || (colors[1] != '3' && colors[1] != '4'))
    {
        return;
    }

    const char *body = colors + 2;
    size_t body_len = colors_len - 2;

    // the flag section normally rides its own key. a bar inside the colour blob ends the colour
    // section early and carries the flags after it instead, so a blob written as one joined
    // string still reads
    const char *flags = s_custom_flags.flags;
    size_t flag_len = bounded_find(flags, sizeof(s_custom_flags.flags), '\0');

    size_t bar = bounded_find(body, body_len, '|');
    if (bar < body_len)
    {
        flags = body + bar + 1;
        flag_len = body_len - bar - 1;
        body_len = bar;
    }

    // colours are keyed by the group's primary id, so a grouped member inherits through
    // its theme_alias. flags are keyed by each module's own id
    // a ~3 record's id is always one char. a ~4 one may be the escape and one more, so each walk
    // steps by the token's own length
    bool escapes = colors[1] == '4';
    size_t off = 0;
    while (off < body_len)
    {
        size_t token;
        int id = read_id(body, body_len, off, escapes, &token);
        if (off + token + 4 > body_len)
        {
            break;
        }

        const char *rec = body + off + token;
        off += token + 4;
        if (id <= 0 || id >= MOD_TYPE_COUNT)
        {
            continue;
        }

        MosaicCustomColor color = {0};
        color.accent_set   = read_channel(rec[0], &color.accent);
        color.value_set    = read_channel(rec[1], &color.value);
        color.icon_set     = read_channel(rec[2], &color.icon);
        color.subtitle_set = read_channel(rec[3], &color.subtitle);
        s_custom[id] = color;
    }

    off = 0;
    while (off < flag_len)
    {
        size_t token;
        int id = read_id(flags, flag_len, off, escapes, &token);
        if (off + token + 2 > flag_len)
        {
            break;
        }

        const char *rec = flags + off + token;
        off += token + 2;
        if (id <= 0 || id >= MOD_TYPE_COUNT)
        {
            continue;
        }

        unpack_flags((uint8_t)id, color_index(rec[0]), color_index(rec[1]));
    }
}

MosaicCustomColor mosaic_custom_color(uint8_t module)
{
    ensure_custom_parsed();
    if (module < MOD_TYPE_COUNT)
    {
        return s_custom[module];
    }
    return (MosaicCustomColor){0};
}

bool mosaic_headerless(uint8_t module, ModuleSize size)
{
    ensure_custom_parsed();
    if (module < MOD_TYPE_COUNT && size < MSIZE_COUNT)
    {
        return (s_flags[module] & (1 << size)) != 0;
    }
    return false;
}

bool mosaic_borderless(uint8_t module, ModuleSize size)
{
    ensure_custom_parsed();
    if (module < MOD_TYPE_COUNT && size < MSIZE_COUNT)
    {
        return (s_flags[module] & (1 << (4 + size))) != 0;
    }
    return false;
}

void mosaic_set_custom_colors(const char *text)
{
    // split at the bar. a string without one is all colours, and the flags go empty
    size_t bar = strcspn(text, "|");
    snprintf(s_custom_theme.colors, sizeof(s_custom_theme.colors), "%.*s", (int)bar, text);
    snprintf(s_custom_flags.flags, sizeof(s_custom_flags.flags), "%s", text[bar] ? text + bar + 1 : "");

    s_custom_parsed = false;
}

void mosaic_get_custom_colors(char *out, size_t n)
{
    // this has to match what the page sends letter for letter, or a save that changed no colour counts as a
    // change. the page sends "0" for no colours at all, and every "~" string has the bar even with no flags
    // after it. an older string with no "~" goes back as it was saved, since the page can still read it
    const char *colors = s_custom_theme.colors[0] ? s_custom_theme.colors : "0";
    bool bar = colors[0] == CUSTOM_FORMAT_MARKER || s_custom_flags.flags[0];

    // neither blob is checked for an end on load, so each read stops at its buffer's
    snprintf(out, n, "%.*s%s%.*s", (int)sizeof(s_custom_theme.colors), colors, bar ? "|" : "",
             (int)sizeof(s_custom_flags.flags), s_custom_flags.flags);
}

/** @} */
