/**
 * @file custom_colors.h
 * @brief The per-panel colours and header/border flags the settings page writes, as one packed string.
 *
 * The joined string runs past the 256 bytes one persist key holds, so it is split on the way in and joined
 * again on the way out. The colour half fills key 2's blob and runs on into the overflow key, and the flag half
 * has a blob of its own. The panel engine reads what they decode to through panel_kit_custom_color,
 * panel_kit_custom_background, panel_kit_headerless, and panel_kit_borderless, and look_string.c does the decoding.
 *
 * The face's persist_keys.h gives the keys, their versions, and how long each piece can be.
 *
 * @ingroup lib-panel-kit
 */
#pragma once
#include <pebble.h>

#include "persist_keys.h"
#include "system/settings/settings.h"

/**
 * @addtogroup lib-panel-kit
 * @{
 */

#define PANEL_KIT_CUSTOM_COLORS_LEN 250 ///< how much of the colour half key 2's blob holds, with its end

/// the most the colour half takes, key 2's piece and the overflow key's back to back
#define PANEL_KIT_CUSTOM_COLORS_HALF (PANEL_KIT_CUSTOM_COLORS_LEN - 1 + PANEL_KIT_CUSTOM_MORE_LEN - 1)

/// the most the joined string takes on the long text channel: the colour half, the bar, the flag half, and the
/// end of the text
#define PANEL_KIT_CUSTOM_COLORS_CAP (PANEL_KIT_CUSTOM_COLORS_HALF + 1 + PANEL_KIT_CUSTOM_FLAGS_LEN)

/** @brief The colour blob's schema, with the flag one behind it. The night layout's schema chains on to it. */
extern const SettingsSchema panel_kit_custom_theme_schema;

/**
 * @brief Takes the joined string and splits it across the two blobs and the overflow key. The overflow is saved
 * at once, outside a dev build, and the settings save writes the blobs. The dev walks leave all of it unsaved.
 *
 * @param text An APPEARANCE_CUSTOM_COLORS wire string: "~3" to "~7", the colour records, "|", then the flag
 *             records, or "0" for none. Anything else leaves every module plain. Never NULL.
 */
void panel_kit_set_custom_colors(const char *text);

/**
 * @brief Whether the Look colours show in every theme.
 *
 * Only a ~6 or ~7 string's do. A ~3 or ~4 one came from an older page, and its colours keep to the old Custom
 * theme (THEME_CUSTOM), so a watch updated before the page has been through draws the same as it did. The
 * header and border flags read in every theme either way.
 *
 * @return True when the saved string is ~6 or ~7.
 */
bool panel_kit_custom_everywhere(void);

/**
 * @brief Joins the blobs and the overflow back into the string the settings page sent.
 *
 * The long text channel puts it in the settings reply, and checks a save against it, so colours that did not
 * move cost nothing.
 *
 * @param out The buffer to write into.
 * @param n Its size.
 */
void panel_kit_get_custom_colors(char *out, size_t n);

/** @} */
