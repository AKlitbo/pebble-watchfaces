/**
 * @file plugin_text.c
 * @brief A Plugin panel's label in each desktop's form, and its value fitted to the slot.
 *
 * @ingroup watchface-vscode
 */
#include "readout/plugin_text.h"

#include "text/cstring_fit.h"

#include <stdio.h>
#include <string.h>

/** @brief Whether a byte is an ASCII letter or digit, the only characters a code, a word, or a variable keeps. */
static bool is_letter(char byte)
{
    return (byte >= 'a' && byte <= 'z') || (byte >= 'A' && byte <= 'Z') || (byte >= '0' && byte <= '9');
}

/** @brief A letter in the case asked for. Digits come back as they are. */
static char in_case(char byte, bool upper)
{
    if (upper && byte >= 'a' && byte <= 'z')
    {
        return (char)(byte - 'a' + 'A');
    }

    if (!upper && byte >= 'A' && byte <= 'Z')
    {
        return (char)(byte - 'A' + 'a');
    }

    return byte;
}

/**
 * @brief Writes the start of the first word, up to a count of letters, in one case.
 *
 * Anything before the first letter is skipped, and the word ends at the first character that is not a
 * letter or a digit, so Heart Rate gives heart and CO2 Level gives co2.
 *
 * @return How many bytes it wrote, the end left out.
 */
static size_t first_word(const char *words, size_t letters, bool upper, char *out, size_t n)
{
    size_t length = 0;
    const char *at = words ? words : "";

    while (*at && !is_letter(*at))
    {
        at++;
    }

    while (*at && is_letter(*at) && length < letters && length + 1 < n)
    {
        out[length++] = in_case(*at++, upper);
    }

    if (n > 0)
    {
        out[length] = '\0';
    }

    return length;
}

bool plugin_text_is_own(uint8_t header, const char *name)
{
    if (header != READINGS_HEADER_OWN || !name)
    {
        return false;
    }

    // a code, a word, or a variable keeps only letters and digits, so text with none would draw no label at all
    for (const char *at = name; *at; at++)
    {
        if (is_letter(*at))
        {
            return true;
        }
    }

    return false;
}

const char *plugin_text_words(const char *label, const char *name, bool own)
{
    if (own)
    {
        return name;
    }

    if (label && label[0])
    {
        return label;
    }

    return (name && name[0]) ? name : PLUGIN_TEXT_WORDS;
}

void plugin_text_code(const char *words, char *out, size_t n)
{
    first_word(words, PLUGIN_CODE_LETTERS, true, out, n);
}

/** @brief Writes words whole with every ASCII letter in lowercase, and gives back how many bytes it wrote. */
static size_t lower_whole(const char *words, char *out, size_t n)
{
    if (n == 0)
    {
        return 0;
    }

    cstring_fit_whole(out, words, n);

    size_t length = 0;
    for (; out[length]; length++)
    {
        out[length] = in_case(out[length], false);
    }

    return length;
}

void plugin_text_title(const char *words, bool own, char *out, size_t n)
{
    cstring_fit_whole(out, words, n);

    // only an ASCII letter is raised, so a label that opens on a character past ASCII stays as it came. a
    // Custom label keeps the wearer's own case
    if (n > 0 && !own)
    {
        out[0] = in_case(out[0], true);
    }
}

void plugin_text_word(const char *words, bool own, char *out, size_t n)
{
    if (own)
    {
        lower_whole(words, out, n);
        return;
    }

    first_word(words, PLUGIN_WORD_LETTERS, false, out, n);
}

void plugin_text_variable(const char *words, bool own, char *out, size_t n)
{
    // a Custom label leaves a byte free for its colon
    size_t length = own ? lower_whole(words, out, n > 0 ? n - 1 : 0) : first_word(words, PLUGIN_VARIABLE_LETTERS, false, out, n);

    // a label with no letters in it gets no colon, so a slot never shows a colon on its own
    if (length > 0 && length + 1 < n)
    {
        out[length] = ':';
        out[length + 1] = '\0';
    }
}

void plugin_text_cut(char *text, PluginTextFits fits, const void *context)
{
    size_t length = strlen(text);

    while (length > 0 && !fits(text, context))
    {
        // a byte of the form 10xxxxxx carries on the character before it, so the cut backs up to the byte
        // that starts the last character and leaves that out
        size_t cut = length - 1;
        while (cut > 0 && ((unsigned char)text[cut] & 0xC0) == 0x80)
        {
            cut--;
        }

        // the text is down to one character, which stays
        if (cut == 0)
        {
            return;
        }

        length = cut;
        text[length] = '\0';
    }
}

void plugin_text_cut_keeping(char *text, size_t keep, PluginTextFits fits, const void *context)
{
    size_t length = strlen(text);

    if (keep > 3 || keep >= length)
    {
        return;
    }

    char tail[4];
    memcpy(tail, text + length - keep, keep + 1);

    size_t body = length - keep;
    while (!fits(text, context))
    {
        size_t cut = body - 1;
        while (cut > 0 && ((unsigned char)text[cut] & 0xC0) == 0x80)
        {
            cut--;
        }

        // the words are down to one character, which stays
        if (cut == 0)
        {
            return;
        }

        body = cut;
        while (body > 1 && text[body - 1] == ' ')
        {
            body--;
        }

        memcpy(text + body, tail, keep + 1);
    }
}

void plugin_text_value(const char *value, const char *unit, bool tight, PluginTextFits fits, const void *context,
                       char *out, size_t n)
{
    if (n == 0)
    {
        return;
    }

    if (unit && unit[0])
    {
        // a one character unit joins straight on, the way the face writes its own 21C and 72%
        bool joined = tight || !unit[1];

        // a value and unit too long for the buffer would come out cut short, so they only go together when whole
        int written = snprintf(out, n, joined ? "%s%s" : "%s %s", value, unit);
        if (written >= 0 && (size_t)written < n && fits(out, context))
        {
            return;
        }
    }

    cstring_fit_whole(out, value, n);
    plugin_text_cut(out, fits, context);
}
