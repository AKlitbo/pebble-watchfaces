/**
 * @file look_string.c
 * @brief Reads the Look string into each panel's colours and flags. See look_string.h.
 *
 * @ingroup family-mosaic
 */
#include "look_string.h"

#include <string.h>

/**
 * @addtogroup family-mosaic
 * @{
 */

/// what follows a colour record's id token: accent, value, icon, and sub
#define LOOK_COLOUR_BODY 4

/// what follows a flag record's id token: the two chars holding its flag byte
#define LOOK_FLAG_BODY 2

/// the most one record takes, which is an escaped id and a colour body
#define LOOK_WINDOW 6

// the url-safe base64 alphabet, one symbol per 64-colour palette index. keep in step with the page's
// codec, since both map index 0 to 63 onto the same char
static const char s_alphabet[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

/** @brief Two buffers read as one text, the second straight after the first. */
typedef struct
{
    const char *first;
    size_t first_len;
    const char *second;
    size_t len; ///< both together
} LookText;

/**
 * @brief Turns one char of the Look string into the 0 to 63 it stands for.
 *
 * @param ch The character.
 * @return 0 to 63, or -1 for the '.' marker, the end of the text, or any char outside the alphabet.
 */
static int look_char_index(char ch)
{
    if (ch == '\0')
    {
        return -1;
    }

    const char *at = strchr(s_alphabet, ch);
    return at ? (int)(at - s_alphabet) : -1;
}

char look_symbol(uint8_t index)
{
    return s_alphabet[index & 63];
}

/**
 * @brief The offset of the first ch within cap bytes, or cap when there is none.
 *
 * The Look string sits in blobs that nothing checks for an end on load. A damaged one can arrive with no
 * terminator at all, and a plain strlen or strchr would run off the end into whatever follows. Scanning by
 * hand rather than through memchr also keeps that function out of the binary.
 *
 * @param blob The buffer.
 * @param cap Its size.
 * @param ch The byte to find. NUL gives the readable length.
 * @return The offset of the first ch, or cap when it holds none.
 */
static size_t look_find_char(const char *blob, size_t cap, char ch)
{
    size_t off = 0;
    while (off < cap && blob[off] != ch)
    {
        off++;
    }

    return off;
}

size_t look_string_more_len(const char *colours, size_t colours_cap, const char *more, size_t more_cap)
{
    if (!colours || !more || colours_cap == 0 || look_find_char(colours, colours_cap, '\0') < colours_cap - 1)
    {
        return 0;
    }

    return look_find_char(more, more_cap, '\0');
}

bool look_string_everywhere(const char *colours, size_t cap)
{
    if (!colours)
    {
        return false;
    }

    // only the two tag chars are read. the second is read only once the first is the marker, so it is never
    // past the end of a shorter string
    // TODO: drop the ~5 tag here, in look_string_read, and in look_string.spec.c before the release. only dev
    // builds of the page wrote it
    return cap >= 2 && colours[0] == LOOK_FORMAT_MARKER && (colours[1] == '5' || colours[1] == '6');
}

/**
 * @brief Reads one char of a text split across two buffers.
 *
 * @param text The text.
 * @param at Where to read, which the caller keeps below the text's length.
 * @return The char.
 */
static char text_at(const LookText *text, size_t at)
{
    return at < text->first_len ? text->first[at] : text->second[at - text->first_len];
}

/**
 * @brief Reads one colour char as an opaque colour.
 *
 * The alpha bits are forced on, so a bad byte can never paint a panel see-through.
 *
 * @param ch The colour character.
 * @return The colour's GColor8 argb byte, or 0 when the char names no colour.
 */
static uint8_t read_channel(char ch)
{
    int index = look_char_index(ch);
    return index < 0 ? 0 : (uint8_t)(index | 0xC0);
}

/**
 * @brief Walks the records between start and end, handing each whole one to its entry.
 *
 * A record that runs past end stops the walk, so a cut string never reads a half record. Each record is copied
 * into a small window first, which reads one lying across the two buffers the same as one inside either.
 *
 * @param text The text holding the records.
 * @param start Where the first record starts.
 * @param end Where the section ends.
 * @param escapes Whether an id may be the escape and one more char, which a ~3 string never holds.
 * @param colours True for colour records, false for flag records.
 * @param out The table to fill.
 * @param count How many entries it holds.
 */
static void walk_records(const LookText *text, size_t start, size_t end, bool escapes, bool colours, LookEntry *out,
                         size_t count)
{
    size_t body = colours ? LOOK_COLOUR_BODY : LOOK_FLAG_BODY;
    size_t off = start;
    while (off < end)
    {
        char window[LOOK_WINDOW];
        size_t filled = 0;
        while (filled < LOOK_WINDOW && off + filled < end)
        {
            window[filled] = text_at(text, off + filled);
            filled++;
        }

        // an escape at the very end of the window has no second char, which reads as no id
        size_t token = 1;
        int id = look_char_index(window[0]);
        if (escapes && window[0] == LOOK_ID_ESCAPE)
        {
            token = 2;
            int low = filled > 1 ? look_char_index(window[1]) : -1;
            id = low < 0 ? -1 : 64 + low;
        }

        if (token + body > filled)
        {
            return;
        }

        off += token + body;
        if (id <= 0 || (size_t)id >= count)
        {
            continue;
        }

        const char *record = window + token;
        if (colours)
        {
            // the caption follows the accent unless it has a colour of its own
            size_t caption = look_char_index(record[3]) < 0 ? 0 : 3;
            out[id].accent = read_channel(record[0]);
            out[id].value = read_channel(record[1]);
            out[id].icon = read_channel(record[2]);
            out[id].subtitle = read_channel(record[caption]);
        }
        else
        {
            // two base64 chars carry the eight bits, the low six in the first
            int low = look_char_index(record[0]);
            int high = look_char_index(record[1]);
            out[id].flags = (uint8_t)((low < 0 ? 0 : low) | ((high < 0 ? 0 : high) << 6));
        }
    }
}

void look_string_read(const char *colours, size_t colours_cap, const char *more, size_t more_cap, const char *flags,
                      size_t flags_cap, const uint8_t *alias, LookEntry *out, size_t count)
{
    memset(out, 0, count * sizeof(LookEntry));
    if (!colours)
    {
        return;
    }

    size_t colours_len = look_find_char(colours, colours_cap, '\0');
    if (colours_len < 2 || colours[0] != LOOK_FORMAT_MARKER)
    {
        return;
    }

    char tag = colours[1];
    if (tag != '3' && tag != '4' && tag != '5' && tag != '6')
    {
        return;
    }

    LookText colour_text = {
        .first = colours,
        .first_len = colours_len,
        .second = more,
        .len = colours_len + look_string_more_len(colours, colours_cap, more, more_cap),
    };

    // the flag records normally ride their own buffer. a bar in the colour text ends the colours there and
    // carries the flags after it instead
    size_t bar = 2;
    while (bar < colour_text.len && text_at(&colour_text, bar) != '|')
    {
        bar++;
    }

    bool escapes = tag != '3';
    walk_records(&colour_text, 2, bar, escapes, true, out, count);
    if (bar < colour_text.len)
    {
        walk_records(&colour_text, bar + 1, colour_text.len, escapes, false, out, count);
    }
    else if (flags)
    {
        LookText flag_text = { .first = flags, .first_len = look_find_char(flags, flags_cap, '\0') };
        flag_text.len = flag_text.first_len;
        walk_records(&flag_text, 0, flag_text.len, escapes, false, out, count);
    }

    if (tag == '6' || !alias)
    {
        return;
    }

    // in an older string a member always reads its head's colours, so a record of its own never showed and
    // the head's goes over it. no head leads a group from inside another, so one pass is one hop
    for (size_t id = 1; id < count; id++)
    {
        uint8_t head = alias[id];
        if (head == 0 || head == id || head >= count)
        {
            continue;
        }

        out[id].accent = out[head].accent;
        out[id].value = out[head].value;
        out[id].icon = out[head].icon;
        out[id].subtitle = out[head].subtitle;
    }
}

/** @} */
