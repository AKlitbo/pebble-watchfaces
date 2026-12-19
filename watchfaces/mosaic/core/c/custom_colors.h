/**
 * @file custom_colors.h
 * @brief The per-panel colours and header/border flags the settings page writes, as one packed string.
 *
 * The joined string can run past the 256 bytes one persist key holds, so it is split into two blobs on the way
 * in and joined again on the way out. The panel engine reads what they decode to through mosaic_custom_color,
 * mosaic_headerless, and mosaic_borderless.
 *
 * The face's persist_keys.h gives the two keys, their versions, and how long the flags can be.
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

#define MOSAIC_CUSTOM_COLORS_LEN 250 ///< how long the colour half can be, with its end

/// the most the joined string takes on the long text channel. mosaic_get_custom_colors writes each half up to
/// its whole buffer with a bar between them, and the end of the text after
#define MOSAIC_CUSTOM_COLORS_CAP (MOSAIC_CUSTOM_COLORS_LEN + 1 + MOSAIC_CUSTOM_FLAGS_LEN + 1)

/** @brief The colour blob's schema, with the flag one behind it. The night layout's schema chains on to it. */
extern const SettingsSchema mosaic_custom_theme_schema;

/**
 * @brief Takes the joined string and splits it across the two blobs. In memory only, so the caller saves. The
 * long text channel does after any change, and the dev walks leave it unsaved.
 *
 * @param text An APPEARANCE_CUSTOM_COLORS wire string: "~3", the 5-char colour records, "|", then the 3-char
 *             flag records, or "0" for none. Anything else leaves every module plain. Never NULL.
 */
void mosaic_set_custom_colors(const char *text);

/**
 * @brief Joins the two blobs back into the string the settings page sent.
 *
 * The long text channel puts it in the settings reply, and checks a save against it, so colours that did not
 * move cost nothing.
 *
 * @param out The buffer to write into.
 * @param n Its size.
 */
void mosaic_get_custom_colors(char *out, size_t n);

/** @} */
