/**
 * @file pebble.h
 * @brief The part of the SDK the face's drawing code needs to build on the computer, for the settings data
 * printer.
 *
 * The types are laid out as the SDK lays them out, the functions are only declared, and nothing here draws.
 * The printer defines the few calls the code it runs makes, and records what they were handed. The 64
 * colours come from the frame plugin's pebble-colors.css and the resource ids from the face's appinfo, both
 * written beside this file into the build folder as colours.g.h and resource_ids.g.h.
 */
#pragma once
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include <time.h>

#include "colours.g.h"
#include "resource_ids.g.h"

typedef union
{
    uint8_t argb;
} GColor8;
typedef GColor8 GColor;

typedef struct
{
    int16_t x;
    int16_t y;
} GPoint;

typedef struct
{
    int16_t w;
    int16_t h;
} GSize;

typedef struct
{
    GPoint origin;
    GSize size;
} GRect;

#define GPoint(x, y) ((GPoint){(x), (y)})
#define GSize(w, h) ((GSize){(w), (h)})
#define GRect(x, y, w, h) ((GRect){{(x), (y)}, {(w), (h)}})

typedef enum
{
    GTextAlignmentLeft,
    GTextAlignmentCenter,
    GTextAlignmentRight,
} GTextAlignment;

typedef enum
{
    GTextOverflowModeWordWrap,
    GTextOverflowModeTrailingEllipsis,
    GTextOverflowModeFill,
} GTextOverflowMode;

typedef enum
{
    GAlignCenter,
    GAlignTopLeft,
    GAlignTopRight,
    GAlignTop,
    GAlignLeft,
    GAlignBottom,
    GAlignRight,
    GAlignBottomRight,
    GAlignBottomLeft,
} GAlign;

typedef enum
{
    GCornerNone = 0,
} GCornerMask;

typedef enum
{
    GCompOpAssign,
    GCompOpAssignInverted,
    GCompOpOr,
    GCompOpAnd,
    GCompOpClear,
    GCompOpSet,
} GCompOp;

typedef struct
{
    uint8_t charge_percent;
    bool is_charging;
    bool is_plugged;
} BatteryChargeState;

typedef struct FontInfo *GFont;
typedef struct GBitmap GBitmap;
typedef struct Layer Layer;
typedef struct TextLayer TextLayer;
typedef struct BitmapLayer BitmapLayer;
typedef struct Window Window;
typedef struct GContext GContext;
typedef struct GTextAttributes GTextAttributes;
typedef struct DictionaryIterator DictionaryIterator;

/** The firmware's fonts, by the keys the SDK gives them. */
#define FONT_KEY_GOTHIC_09 "RESOURCE_ID_GOTHIC_09"
#define FONT_KEY_GOTHIC_14 "RESOURCE_ID_GOTHIC_14"
#define FONT_KEY_GOTHIC_14_BOLD "RESOURCE_ID_GOTHIC_14_BOLD"
#define FONT_KEY_GOTHIC_18 "RESOURCE_ID_GOTHIC_18"
#define FONT_KEY_GOTHIC_18_BOLD "RESOURCE_ID_GOTHIC_18_BOLD"
#define FONT_KEY_GOTHIC_24 "RESOURCE_ID_GOTHIC_24"
#define FONT_KEY_GOTHIC_24_BOLD "RESOURCE_ID_GOTHIC_24_BOLD"
#define FONT_KEY_GOTHIC_28 "RESOURCE_ID_GOTHIC_28"
#define FONT_KEY_GOTHIC_28_BOLD "RESOURCE_ID_GOTHIC_28_BOLD"

static inline bool gcolor_equal(GColor8 one, GColor8 other)
{
    return one.argb == other.argb;
}

GFont fonts_get_system_font(const char *font_key);
GBitmap *gbitmap_create_with_resource(uint32_t resource_id);
void gbitmap_destroy(GBitmap *bitmap);
GRect gbitmap_get_bounds(const GBitmap *bitmap);
BitmapLayer *bitmap_layer_create(GRect frame);
void bitmap_layer_destroy(BitmapLayer *bitmap_layer);
Layer *bitmap_layer_get_layer(const BitmapLayer *bitmap_layer);
void bitmap_layer_set_bitmap(BitmapLayer *bitmap_layer, const GBitmap *bitmap);
Layer *window_get_root_layer(const Window *window);
void window_set_background_color(Window *window, GColor background_color);
void layer_add_child(Layer *parent, Layer *child);
GRect layer_get_bounds(const Layer *layer);
void graphics_context_set_stroke_color(GContext *ctx, GColor color);
void graphics_context_set_fill_color(GContext *ctx, GColor color);
void graphics_context_set_text_color(GContext *ctx, GColor color);
void graphics_context_set_compositing_mode(GContext *ctx, GCompOp mode);
void graphics_draw_rect(GContext *ctx, GRect rect);
void graphics_fill_rect(GContext *ctx, GRect rect, uint16_t corner_radius, GCornerMask corner_mask);
void graphics_draw_pixel(GContext *ctx, GPoint point);
void graphics_draw_bitmap_in_rect(GContext *ctx, const GBitmap *bitmap, GRect rect);
void graphics_draw_text(GContext *ctx, const char *text, GFont const font, const GRect box,
    const GTextOverflowMode overflow_mode, const GTextAlignment alignment, GTextAttributes *text_attributes);
GSize graphics_text_layout_get_content_size(const char *text, GFont const font, const GRect box,
    const GTextOverflowMode overflow_mode, const GTextAlignment alignment);
bool quiet_time_is_active(void);
BatteryChargeState battery_state_service_peek(void);
