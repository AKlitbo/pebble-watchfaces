/**
 * @file custom_colors.h
 * @brief The per-panel colours and header/border flags the settings page writes, as one packed string.
 *
 * The joined string runs past the 256 bytes one persist key holds, so it is split on the way in and joined
 * again on the way out. The colour half fills key 2's blob and runs on into the overflow key, and the flag half
 * has a blob of its own. The panel engine reads what they decode to through mosaic_custom_color,
 * mosaic_headerless, and mosaic_borderless, and look_string.c does the decoding.
 *
 * The face's persist_keys.h gives the keys, their versions, and how long each piece can be.
 *
 * @ingroup family-mosaic
 */
#pragma once
#include <pebble.h>

#include "persist_keys.h"
#include "system/settings/settings.h"

/**
 * @addtogroup family-mosaic
 * @{
 */

#define MOSAIC_CUSTOM_COLORS_LEN 250 ///< how much of the colour half key 2's blob holds, with its end

/// the most the colour half takes, key 2's piece and the overflow key's back to back
#define MOSAIC_CUSTOM_COLORS_HALF (MOSAIC_CUSTOM_COLORS_LEN - 1 + MOSAIC_CUSTOM_MORE_LEN - 1)

/// the most the joined string takes on the long text channel: the colour half, the bar, the flag half, and the
/// end of the text
#define MOSAIC_CUSTOM_COLORS_CAP (MOSAIC_CUSTOM_COLORS_HALF + 1 + MOSAIC_CUSTOM_FLAGS_LEN)

/** @brief The colour blob's schema, with the flag one behind it. The night layout's schema chains on to it. */
extern const SettingsSchema mosaic_custom_theme_schema;

/**
 * @brief Takes the joined string and splits it across the two blobs and the overflow. In memory only, so the
 * caller saves. The long text receiver calls mosaic_save_custom_more and the settings save writes the blobs,
 * and the dev walks leave all of it unsaved.
 *
 * @param text An APPEARANCE_CUSTOM_COLORS wire string: "~3" to "~6", the colour records, "|", then the flag
 *             records, or "0" for none. Anything else leaves every module plain. Never NULL.
 */
void mosaic_set_custom_colors(const char *text);

/**
 * @brief Saves the colour half past what key 2 holds under the overflow key, or deletes the key when there is
 * none.
 *
 * The key sits outside the settings schema chain, so the settings save never writes it and the long text
 * receiver calls this beside it. A dev build writes nothing, the same as the settings save.
 */
void mosaic_save_custom_more(void);

/**
 * @brief Whether the Look colours show in every theme.
 *
 * Only a ~5 or ~6 string's do. A ~3 or ~4 one came from an older page, and its colours keep to the old Custom
 * theme (THEME_CUSTOM), so a watch updated before the page has been through draws the same as it did. The
 * header and border flags read in every theme either way.
 *
 * @return True when the saved string is ~5 or ~6.
 */
bool mosaic_custom_everywhere(void);

/**
 * @brief Joins the blobs and the overflow back into the string the settings page sent.
 *
 * The long text channel puts it in the settings reply, and checks a save against it, so colours that did not
 * move cost nothing.
 *
 * @param out The buffer to write into.
 * @param n Its size.
 */
void mosaic_get_custom_colors(char *out, size_t n);

/** @} */
