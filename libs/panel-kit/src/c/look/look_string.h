/**
 * @file look_string.h
 * @brief Reads the Look string the settings page writes (APPEARANCE_CUSTOM_COLORS) into each panel's colours
 * and header and border flags.
 *
 * The string is a tag, the colour records, a '|', then the flag records. A colour record is a panel's id token
 * and four chars (accent, value, icon, and sub), or five in a ~7 string, whose fifth is the panel's background.
 * A flag record is the id token and two chars that hold the header and border bits for each size. The id is one
 * base64 char for 1 to 63, or '!' and one more for 64 to 127, which a ~3 string never holds. A colour char is a base64 palette index, and '.' keeps what the theme
 * gives that part.
 *
 * The tag says what a colour record's id means. In a ~3 or ~4 string it is a group's head, and every panel
 * in the group reads the head's colours. In a ~6 or ~7 string it is the panel itself. The colours of a ~6 or ~7
 * string show in every theme, and those of a ~3 or ~4 string only under the old Custom theme. The page writes ~7
 * only when some panel has a background, so a watch that knows no ~7 still reads every other string.
 *
 * The colour half can run past what one persist key holds, so it arrives as two buffers, read here as one
 * text. Nothing in this file needs the SDK, so a host spec covers it.
 *
 * @ingroup lib-panel-kit
 */
#pragma once
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

/**
 * @addtogroup lib-panel-kit
 * @{
 */

/// leads a tagged Look string, so it can be told from an empty or unknown one. keep in step with the page's codec
#define LOOK_FORMAT_MARKER '~'

/// an id from 64 up is written as this and one more char, for ids 64 to 127. keep in step with the page's codec
#define LOOK_ID_ESCAPE '!'

/**
 * @brief One panel's colours and flags, as the Look string sets them.
 *
 * The colours are GColor8 argb bytes so this file stays clear of the SDK. A 0 keeps what the theme gives that
 * part, which is GColorClear's byte.
 */
typedef struct
{
    uint8_t accent;     ///< the header block, border, and hatch, or 0 to keep it
    uint8_t value;      ///< the big readout, or 0 to keep it
    uint8_t icon;       ///< the icon, or 0 to keep it
    uint8_t subtitle;   ///< the caption line. a record that leaves it unset gives it the accent
    uint8_t background; ///< what the panel's box is filled with, or 0 to keep the theme's. only a ~7 record sets it
    uint8_t flags;      ///< bit s hides the header at size s, and bit 4 + s hides the border
} LookEntry;

/**
 * @brief Turns 0 to 63 into the char the Look string writes it as.
 *
 * @param index The value. Only its low six bits are used.
 * @return Its char.
 */
char look_symbol(uint8_t index);

/**
 * @brief How much of the second colour buffer carries on from the first.
 *
 * The colour half fills the first buffer to one char short of its size before any goes in the second. So the
 * second only counts when the first is full, and a second buffer left over beside a shorter first never joins
 * onto it.
 *
 * @param colours The first colour buffer, which starts with the tag.
 * @param colours_cap Its size.
 * @param more The second colour buffer. May be NULL.
 * @param more_cap Its size.
 * @return How many chars of the second buffer to read after the first, or 0 for none.
 */
size_t look_string_more_len(const char *colours, size_t colours_cap, const char *more, size_t more_cap);

/**
 * @brief Whether a Look string's colours show in every theme, which only a ~6 or ~7 string's do.
 *
 * A ~3 or ~4 string came from an older page, and its colours stay under the old Custom theme only, so a watch
 * updated before the page has been through draws the same as it did.
 *
 * @param colours The Look string, or its colour half. May be NULL.
 * @param cap How many bytes of it can be read.
 * @return True for a ~6 or ~7 string.
 */
bool look_string_everywhere(const char *colours, size_t cap);

/**
 * @brief Reads a Look string into one entry a panel.
 *
 * Every entry starts at zero, which keeps every part as the theme gives it. Only a ~3, ~4, ~6, or ~7 string
 * carries records, so anything else leaves them all there. A record that runs past the end of its section, or
 * whose id is 0 or past the table, is left out. A later record for an id goes over an earlier one.
 *
 * For a ~3 or ~4 string each panel with a group then takes its head's colours, over any record of its own,
 * which is how the released watch read them. Its flags stay its own.
 *
 * @param colours The first colour buffer, which starts with the tag. May be NULL.
 * @param colours_cap Its size.
 * @param more The second colour buffer, read straight after the first when look_string_more_len says so. May be
 *             NULL.
 * @param more_cap Its size.
 * @param flags The flag records. May be NULL.
 * @param flags_cap Its size.
 * @param alias Each panel's group head by id, 0 for a panel that leads its own. NULL for no groups.
 * @param out The table to fill, one entry an id.
 * @param count How many entries out and alias hold.
 */
void look_string_read(const char *colours, size_t colours_cap, const char *more, size_t more_cap, const char *flags,
                      size_t flags_cap, const uint8_t *alias, LookEntry *out, size_t count);

/** @} */
