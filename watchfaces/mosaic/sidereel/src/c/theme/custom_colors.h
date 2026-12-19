/**
 * @file custom_colors.h
 * @brief The per-panel colours and header/border flags the appearance page writes.
 *
 * Both travel in one packed string on the APPEARANCE_CUSTOM_COLORS key, which can outgrow a
 * single 256 byte persist slot, so it is split into two blobs on the way in and rejoined on the
 * way out. That split is why this owns its own schema links rather than living in the main
 * settings struct.
 *
 * The colours only apply under THEME_CUSTOM. The header and border flags apply under every theme.
 *
 * @ingroup watchface-sidereel
 */
#pragma once
#include <pebble.h>

#include "mosaic/engine/catalog.h"
#include "system/settings/settings.h"

/**
 * @addtogroup watchface-sidereel
 * @{
 */

/**
 * @brief Store a freshly arrived combined string, splitting it across the two blobs.
 *
 * Wired to appmessage_set_long_text as its receiver.
 *
 * @param combined The "~3 colours | flags" string.
 */
void sidereel_set_custom_colors(const char *combined);

/**
 * @brief Rebuild the combined string from the two blobs.
 *
 * Wired to appmessage_set_long_text as its provider, so the config page reopens on what the watch
 * actually holds.
 *
 * @param out The buffer to write into.
 * @param n Its size.
 */
void sidereel_get_custom_colors(char *out, size_t n);

/** @brief The head of this unit's schema links, for the main schema to chain onto. */
extern const SettingsSchema sidereel_custom_theme_schema;

/** @} */
