/**
 * @file wx_icon.h
 * @brief The current-condition weather picture, shared by the weather modules that draw it. It
 * changes with the weather, so unlike the fixed-id icon cache this keeps its own bitmap and reloads
 * when weather_store_cond() changes.
 * @ingroup panel_kit_draw
 */
#pragma once
#include <pebble.h>
#include "ui/icon_cache.h"

// reloads the picture when the condition changed, then returns it (NULL when there is no
// real condition or the load failed). fills *margin with the art's transparent margins
GBitmap *wx_icon_get(IconMargins *margin);

// the same glyph at 40px, for a panel with room for a bigger picture. it keeps its own bitmap, so
// a 1x2 and a 2x2 showing the weather at once each hold the size they draw
GBitmap *wx_icon_get_big(IconMargins *margin);

// the 40px glyph's resource for the current condition, for a caller that places it through the shared
// icon cache, or 0 when there is no real condition
uint32_t wx_icon_big_res(void);

// frees both cached pictures. safe to call from any weather module's cleanup and safe to call twice
void wx_icon_cleanup(void);
