/**
 * @file icons.h
 * @brief The family's icon draw helpers. The low-level cache (load-once by resource id, the
 * palette tint, and the auto-trim margins) lives in the shared framework (ui/icon_cache.h). This
 * header adds the GridCtx-aware draw helpers and the named specs on top.
 *
 * An icon's drawing does not always sit dead-centre in its picture. The auto-trim takes the
 * see-through margins off, so a caller only says where it wants the icon and does not worry
 * about how the art is padded.
 *
 * @ingroup mosaic_draw
 */
#pragma once
#include <pebble.h>
#include "engine/grid_engine.h"
#include "ui/icon_cache.h"   // shared low-level cache: icon_get/size/margins/tint/cleanup

/**
 * @addtogroup mosaic_draw
 * @{
 */

/**
 * @brief An icon resource, and the letters that can stand in its place.
 */
typedef struct
{
    uint32_t res;
    /// a few letters to draw in the icon's place, or NULL for the icon. icon_draw does not read them and draws
    /// the icon either way
    const char *letters;
} IconSpec;

/** @brief An icon and the cut of it that takes its place somewhere, as resource ids. */
typedef struct
{
    uint16_t from;
    uint16_t to;
} IconSwap;

/**
 * @brief The resource id that stands for the picture lent by icon_lend, rather than one in the face's resources.
 *
 * A picture that arrives at run time, such as a plugin's icon, has no resource id. Lending it under this one
 * lets it go through the same panel helpers a resource icon does, so it lands where they put every other icon.
 */
#define ICON_LENT 0xFFFFFF00u

/**
 * @brief Lends a picture to draw wherever ICON_LENT is asked for, until the next call.
 *
 * A panel lends its picture just before it calls the helpers and lends NULL once they return, since the
 * picture belongs to whoever made it and can change between repaints.
 *
 * @param bmp The picture, or NULL for none.
 * @param tint True to paint it the panel's icon colour, false to draw it as it is.
 */
void icon_lend(const GBitmap *bmp, bool tint);

/**
 * @brief The picture for a resource id, or the lent one for ICON_LENT.
 * @param res The resource id.
 * @return The picture, or NULL for none.
 */
GBitmap *icon_get_any(uint32_t res);

/**
 * @brief The size of a resource id's picture, or of the lent one for ICON_LENT.
 * @param res The resource id.
 * @return The size, or 0 by 0 for none.
 */
GSize icon_size_any(uint32_t res);

/**
 * @brief The see-through margins of a resource id's picture, or of the lent one for ICON_LENT.
 * @param res The resource id.
 * @return The margins, all 0 for none.
 */
IconMargins icon_margins_any(uint32_t res);

/**
 * @brief Looks an icon up in a table of swaps.
 *
 * @param swaps The table.
 * @param count How many swaps it has.
 * @param res The icon's resource id.
 * @return The cut that takes its place, or the same id for an icon the table leaves out.
 */
uint32_t icon_swap(const IconSwap *swaps, size_t count, uint32_t res);

// fixed icons with one resource each
extern const IconSpec ICON_HEART;
extern const IconSpec ICON_UV;
extern const IconSpec ICON_RAIN;
extern const IconSpec ICON_FEET;
extern const IconSpec ICON_DISTANCE;
extern const IconSpec ICON_FIRE;
extern const IconSpec ICON_SNOOZE;
extern const IconSpec ICON_ALARM;
extern const IconSpec ICON_TIME_LATE;
extern const IconSpec ICON_THERMOMETER;
extern const IconSpec ICON_CLOCK;
extern const IconSpec ICON_DATE_TIME;
extern const IconSpec ICON_GLOBE;
extern const IconSpec ICON_HUMIDITY;
extern const IconSpec ICON_SUNRISE;
extern const IconSpec ICON_SUNSET;
extern const IconSpec ICON_WIND;
extern const IconSpec ICON_BLUETOOTH;
extern const IconSpec ICON_BLUETOOTH_SLASH;

/**
 * @brief Draws a named icon, pinned in the body with an extra placement offset.
 *
 * The icon's own see-through margins are trimmed for you.
 *
 * @param gctx The grid context.
 * @param spec The icon spec.
 * @param align Where to pin it in the body.
 * @param dx Extra sideways offset.
 * @param dy Extra up and down offset.
 */
void icon_draw(GridCtx *gctx, const IconSpec *spec, GAlign align, int dx, int dy);

/**
 * @brief Draws a plain icon resource for the wind-direction and weather-condition
 * icons that do not have a fixed spec, pinned in the body with a placement offset.
 *
 * @param gctx The grid context.
 * @param res The resource id.
 * @param align Where to pin it in the body.
 * @param dx Sideways offset.
 * @param dy Up and down offset.
 */
void icon_draw_res(GridCtx *gctx, uint32_t res, GAlign align, int dx, int dy);

/**
 * @brief Draws an icon at an exact spot you give it, for callers that work out the
 * position themselves. For example lining an icon's bottom up with some text.
 *
 * @param gctx The grid context.
 * @param res The resource id.
 * @param dst The box to draw it in.
 */
void icon_draw_rect(GridCtx *gctx, uint32_t res, GRect dst);

/**
 * @brief The size of an icon's own pixels, without the see-through margin around them.
 *
 * @param res The resource id.
 * @return The size, or 0 by 0 for an icon that could not load.
 */
GSize icon_art(uint32_t res);

/**
 * @brief Visible width of an icon: its art minus the transparent margins on each side.
 *
 * @param res The resource id.
 * @return The opaque width in pixels.
 */
int icon_visible_width(uint32_t res);

/**
 * @brief What shows a wind's direction in an icon's place: an arrow, or its compass letters. With no
 * direction, or one it does not know, it is the plain wind icon.
 *
 * @param dir The compass direction the wind comes from, such as "N" or "WSW". The letters are read from it
 * when they draw, so it has to last that long.
 * @param show A WindShow.
 * @return The spec to draw.
 */
IconSpec icon_wind_spec(const char *dir, uint8_t show);

/**
 * @brief Draws an icon with its own pixels starting at a point, whatever margin it has.
 *
 * @param gctx The grid context.
 * @param res The resource id.
 * @param x The first column its pixels touch.
 * @param y The first line they touch.
 */
void icon_draw_art(GridCtx *gctx, uint32_t res, int x, int y);

#if defined(PBL_ROUND)
/**
 * @brief The cut of an icon that suits a round watch's corner, where about 14px is left for one.
 *
 * @param res The icon's usual resource id.
 * @return The smaller cut's id, or the same one for an icon that is already short enough.
 */
uint32_t icon_corner_res(uint32_t res);

/**
 * @brief The cut of an icon that suits a big panel in a round watch's corner, where about 19px is left for one.
 *
 * @param res The icon's usual resource id.
 * @return The larger cut's id, or the same one for an icon that has none.
 */
uint32_t icon_quarter_res(uint32_t res);
#endif

/**
 * @brief Tints a bitmap with the context's icon colour and draws it into @p dst
 * with the standard see-through compositing. The one place the tint + GCompOpSet
 * + draw sequence lives.
 *
 * @param gctx The grid context (supplies the draw context and icon colour).
 * @param bmp The picture to draw (nothing happens if it is NULL).
 * @param dst The box to draw it in.
 */
void blit_tinted(GridCtx *gctx, GBitmap *bmp, GRect dst);

/** @} */
