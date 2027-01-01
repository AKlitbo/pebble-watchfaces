/**
 * @file widgets.c
 * @brief Painted overlays drawn over the baked frame by the engine's overlays draw-slot: each
 * readout's glyph or name, the battery, and the phone link and Quiet Time status.
 *
 * @ingroup watchface-vscode
 */
#include "widgets.h"

#include "ui/fonts.h"
#include "draw/fonts.h"
#include "ui/icon_cache.h"
#include "io/stores/system_store.h"
#include "system/settings/settings.h"
#include "system/settings/setting_values.h"
#include "ui/readouts.h"
#include "readout/plugin_readout.h"
#include "readout/readout.h"
#include "settings_schema.h"
#include "widgets/pixel_art.h"

/**
 * @addtogroup watchface-vscode
 * @{
 */

// at or under this charge the battery turns red
#define BATT_LOW 20

// the battery cell's nub sticks out this far past its right edge
#define BATT_NUB_W 2

// the widest the battery percentage can be, 100% with room to spare
#define PERCENT_MAX_W 40

// the space between a tray's pictures and its battery, a pixel under STATUS_GAP so the network still
// clears the tray's left edge beside a 100% in the 2000 desktop's bold font
#define TRAY_GAP 3

// the gauge is a row of this many blocks, each a tenth of the charge
#define GAUGE_BLOCKS 10

// the VS Code status bar, whose error and warning marks are baked with a gap after each for its count
#define EDITOR_COUNT_Y 210                         // the counts' text rect, in Share Tech Mono 12
#define EDITOR_ERRORS_X 59
#define EDITOR_WARNINGS_X 82
#define EDITOR_ERROR_MARK GPoint(47, 214)          // over the baked mark
#define EDITOR_ERROR_BLOCK GRect(45, 209, 21, 19)  // 2px either side of the mark and its count
#define EDITOR_BELL GPoint(184, 214)

// the NetBeans build line under the readouts, and the bell left of the cursor position
#define BUILD_LINE GRect(17, 193, 180, 16)
#define BUILD_BELL GPoint(130, 215)

/**
 * @brief Draw a battery cell outline with a fill that tracks the charge level.
 *
 * @param ctx The graphics context.
 * @param area The battery body rect (the nub is drawn just past its right edge).
 * @param level Battery charge level percentage (0..100).
 * @param outline The outline and nub colour.
 * @param fill The fill colour.
 */
static void draw_battery_cell(GContext *ctx, GRect area, int level, GColor outline, GColor fill)
{
    graphics_context_set_stroke_color(ctx, outline);
    graphics_draw_rect(ctx, area);

    // nub on the right edge
    GRect nub = GRect(area.origin.x + area.size.w, area.origin.y + area.size.h / 4, BATT_NUB_W, area.size.h / 2);
    graphics_context_set_fill_color(ctx, outline);
    graphics_fill_rect(ctx, nub, 0, GCornerNone);

    // proportional fill inside the body (1px inset)
    int inner_w = area.size.w - 2;
    int fill_w = (level * inner_w + 50) / 100;
    if (fill_w > 0)
    {
        graphics_context_set_fill_color(ctx, fill);
        graphics_fill_rect(ctx, GRect(area.origin.x + 1, area.origin.y + 1, fill_w, area.size.h - 2), 0, GCornerNone);
    }
}

/**
 * @brief Draw a row of blocks, solid up to the charge level and shaded after it.
 *
 * @param ctx The graphics context.
 * @param area The whole row. Each block takes a tenth of it with a 1px gap after.
 * @param level Battery charge level percentage (0..100).
 * @param color The block colour.
 */
static void draw_battery_gauge(GContext *ctx, GRect area, int level, GColor color)
{
    int pitch = area.size.w / GAUGE_BLOCKS;
    int full = (level + 5) / 10;

    graphics_context_set_fill_color(ctx, color);
    graphics_context_set_stroke_color(ctx, color);

    for (int block = 0; block < GAUGE_BLOCKS; block++)
    {
        GRect cell = GRect(area.origin.x + block * pitch, area.origin.y, pitch - 1, area.size.h);

        if (block < full)
        {
            graphics_fill_rect(ctx, cell, 0, GCornerNone);
            continue;
        }

        // a checkerboard of pixels, the shaded block a DOS screen draws past the level
        for (int y = 0; y < cell.size.h; y++)
        {
            for (int x = (y & 1); x < cell.size.w; x += 2)
            {
                graphics_draw_pixel(ctx, GPoint(cell.origin.x + x, cell.origin.y + y));
            }
        }
    }
}

/**
 * @brief Draw a status word, such as LINK or OFF, in the desktop's readout font.
 *
 * @param ctx The graphics context.
 * @param layout The active desktop layout.
 * @param rect Where the word goes.
 * @param word The word.
 * @param color Its colour.
 */
static void draw_status_word(GContext *ctx, const DesktopLayout *layout, GRect rect, const char *word,
    GColor color)
{
    graphics_context_set_text_color(ctx, color);
    graphics_draw_text(ctx, word, fonts_get(layout->batt_font), rect,
        GTextOverflowModeFill, GTextAlignmentLeft, NULL);
}

/**
 * @brief Draw a white icon from the cache in a colour.
 *
 * @param ctx The graphics context.
 * @param resource The icon's resource id.
 * @param rect Where it goes.
 * @param color Its tint.
 */
static void draw_tinted(GContext *ctx, uint32_t resource, GRect rect, GColor color)
{
    GBitmap *bmp = icon_get(resource);
    if (!bmp)
    {
        return;
    }

    // tinted on every paint, so a theme or desktop change recolours it too
    icon_tint(bmp, color);

    graphics_context_set_compositing_mode(ctx, GCompOpSet);
    graphics_draw_bitmap_in_rect(ctx, bmp, rect);
}

/**
 * @brief Draw a tray picture one gap left of the last item, and move the edge past it.
 *
 * @param ctx The graphics context.
 * @param layout The active desktop layout.
 * @param art The picture.
 * @param right The edge to pack against, moved left past the picture and a gap.
 */
static void pack_art(GContext *ctx, const DesktopLayout *layout, ArtId art, int *right)
{
    GSize size = pixel_art_size(art);
    // a pixel above the battery, which centres the taller pictures on the percentage
    GPoint origin = GPoint(*right - size.w, layout->batt_icon.origin.y - 1);

    pixel_art_draw(ctx, art, origin, layout->colors.status, layout->colors.outline_only);
    *right = origin.x - TRAY_GAP;
}

/**
 * @brief Draw the battery percentage in its fixed rect, or packed one gap left of the edge.
 *
 * @param ctx The graphics context.
 * @param layout The active desktop layout.
 * @param text The percentage.
 * @param color Its colour.
 * @param right The edge to pack against, moved left past the text and a gap, or NULL for the
 *   desktop's fixed rect.
 */
static void draw_percent(GContext *ctx, const DesktopLayout *layout, const char *text, GColor color, int *right)
{
    GFont font = fonts_get(layout->batt_font);
    graphics_context_set_text_color(ctx, color);

    if (!right)
    {
        graphics_draw_text(ctx, text, font, layout->batt_text, GTextOverflowModeFill, layout->batt_align, NULL);
        return;
    }

    // measured rather than given a fixed box, so what packs left of it sits one gap from the text
    // whatever its width
    GRect box = GRect(*right - PERCENT_MAX_W, layout->batt_text.origin.y, PERCENT_MAX_W, layout->batt_text.size.h);
    GSize size = graphics_text_layout_get_content_size(text, font, box, GTextOverflowModeFill, GTextAlignmentRight);

    graphics_draw_text(ctx, text, font, box, GTextOverflowModeFill, GTextAlignmentRight, NULL);
    *right -= size.w + STATUS_GAP;
}

/** @brief What the status drawing needs to know, read once a paint. */
typedef struct
{
    int  level;       ///< the battery charge, 0 to 100
    bool low;         ///< the charge is at or under BATT_LOW
    bool show_icon;   ///< the battery icon or gauge shows
    bool show_text;   ///< the percentage shows
    bool show_link;   ///< Show Connection Icon is on
    bool connected;   ///< the phone link is up
    bool quiet;       ///< Quiet Time is on
    bool plugged;     ///< the watch is on its charger
} Status;

/** @brief Read the battery, the phone link, Quiet Time, and the settings that hide any of them. */
static Status read_status(const DesktopLayout *layout)
{
    int level = system_store_battery();
    level = level < 0 ? 0 : level > 100 ? 100 : level;
    uint8_t display = settings_u8(SETTING_BATTERY_DISPLAY);

    return (Status){
        .level = level,
        .low = level <= BATT_LOW,
        .show_icon = display != BATTERY_DISPLAY_PERCENT && layout->batt_icon.size.w,
        .show_text = layout->batt_text_always || display != BATTERY_DISPLAY_ICON,
        .show_link = settings_u8(SETTING_BLUETOOTH_ICON),
        .connected = system_store_bluetooth(),
        .quiet = quiet_time_is_active(),
        // charging ends at a full battery, so the charger itself is asked too. it stays AC until the
        // watch comes off
        .plugged = system_store_charging() || battery_state_service_peek().is_plugged,
    };
}

/** @brief Draw the battery's cell at an x, or its gauge where the desktop keeps it. */
static void draw_battery_icon(GContext *ctx, const DesktopLayout *layout, const Status *status, int x)
{
    const DesktopColors *colors = &layout->colors;

    if (layout->batt_style == BATT_STYLE_GAUGE)
    {
        draw_battery_gauge(ctx, layout->batt_icon, status->level, status->low ? GColorRed : colors->batt);
        return;
    }

    GRect cell = layout->batt_icon;
    cell.origin.x = x;
    draw_battery_cell(ctx, cell, status->level, colors->batt, status->low ? GColorRed : colors->batt_fill);
}

/**
 * @brief Draw a taskbar tray: the percentage at its right end, then the battery, the speaker, and
 * the network leftwards from it, with anything hidden closing up.
 *
 * The two pictures always show, since the tray of a real desktop kept them there, and a red cross on
 * one says the phone has dropped or Quiet Time is on.
 */
static void draw_tray(GContext *ctx, const DesktopLayout *layout, const Status *status, const char *percent,
    GColor text_color)
{
    int right = layout->batt_icon.origin.x + layout->batt_icon.size.w + BATT_NUB_W;

    if (status->show_text)
    {
        draw_percent(ctx, layout, percent, text_color, &right);
    }

    if (status->show_icon)
    {
        int x = right - BATT_NUB_W - layout->batt_icon.size.w;
        draw_battery_icon(ctx, layout, status, x);
        right = x - TRAY_GAP;
    }

    pack_art(ctx, layout, status->quiet ? ART_SPEAKER_MUTED : ART_SPEAKER, &right);

    if (status->show_link)
    {
        pack_art(ctx, layout, status->connected ? ART_NETWORK : ART_NETWORK_DOWN, &right);
    }
}

/** @brief Draw bluetooth, Quiet Time, and the power as words, each in its own fixed spot. */
static void draw_words(GContext *ctx, const DesktopLayout *layout, const Status *status)
{
    const DesktopColors *colors = &layout->colors;

    if (status->show_link)
    {
        draw_status_word(ctx, layout, layout->bt, status->connected ? "LINK" : "DOWN",
            status->connected ? colors->status : colors->status_off);
    }

    draw_status_word(ctx, layout, layout->quiet, status->quiet ? "ON" : "OFF",
        status->quiet ? colors->quiet : colors->status_off);

    if (layout->power.size.w)
    {
        draw_status_word(ctx, layout, layout->power, status->plugged ? "AC" : "BAT",
            status->plugged ? colors->quiet : colors->status);
    }
}

/** @brief Draw one of the VS Code status bar's counts, which are only ever 0 or 1. */
static void draw_problem_count(GContext *ctx, int x, bool problem, GColor color)
{
    graphics_context_set_text_color(ctx, color);
    graphics_draw_text(ctx, problem ? "1" : "0", fonts_get(FONT_SMALL), GRect(x, EDITOR_COUNT_Y, 10, 16),
        GTextOverflowModeFill, GTextAlignmentLeft, NULL);
}

/**
 * @brief Draw the live part of the VS Code status bar: a dropped phone counts as an error, on a red
 * block, a low battery as a warning, and the bell takes a line through it during Quiet Time.
 */
static void draw_editor_status(GContext *ctx, const DesktopLayout *layout, const Status *status)
{
    GColor ink = layout->colors.label;
    bool dropped = status->show_link && !status->connected;

    if (dropped)
    {
        // the block covers the baked mark, so the mark is drawn again on top of it
        graphics_context_set_fill_color(ctx, GColorDarkCandyAppleRed);
        graphics_fill_rect(ctx, EDITOR_ERROR_BLOCK, 0, GCornerNone);
        pixel_art_draw(ctx, ART_ERROR, EDITOR_ERROR_MARK, GColorWhite, false);
    }

    draw_problem_count(ctx, EDITOR_ERRORS_X, dropped, dropped ? GColorWhite : ink);
    draw_problem_count(ctx, EDITOR_WARNINGS_X, status->low, ink);
    pixel_art_draw(ctx, status->quiet ? ART_BELL_MUTED : ART_BELL, EDITOR_BELL, ink, false);
}

/** @brief Draw the NetBeans build line, which fails while the phone is away, and a bell during Quiet Time. */
static void draw_build_status(GContext *ctx, const DesktopLayout *layout, const Status *status)
{
    bool dropped = status->show_link && !status->connected;

    graphics_context_set_text_color(ctx, dropped ? GColorRed : layout->colors.built);
    graphics_draw_text(ctx, dropped ? "BUILD FAILED: NO PHONE" : "BUILD SUCCESSFUL", fonts_get(FONT_SMALL),
        BUILD_LINE, GTextOverflowModeFill, GTextAlignmentLeft, NULL);

    if (status->quiet)
    {
        pixel_art_draw(ctx, ART_BELL_MUTED, BUILD_BELL, layout->colors.status, false);
    }
}

void widgets_draw_status(GContext *ctx, const DesktopLayout *layout)
{
    Status status = read_status(layout);

    char percent[8];
    snprintf(percent, sizeof(percent), "%d%%", status.level);
    GColor text_color = status.low ? GColorRed : layout->colors.batt;

    // the store owns the connect and disconnect vibe, so hiding the link only hides how it looks
    switch (layout->status)
    {
        case STATUS_TRAY:
            draw_tray(ctx, layout, &status, percent, text_color);
            return;
        case STATUS_WORDS:
            draw_words(ctx, layout, &status);
            break;
        case STATUS_BUILD:
            draw_build_status(ctx, layout, &status);
            break;
        case STATUS_EDITOR:
        default:
            draw_editor_status(ctx, layout, &status);
            break;
    }

    if (status.show_icon)
    {
        draw_battery_icon(ctx, layout, &status, layout->batt_icon.origin.x);
    }

    if (status.show_text)
    {
        // packed left of the icon, or from where its nub ends when it is hidden
        int right = status.show_icon ? layout->batt_icon.origin.x - STATUS_GAP
                                     : layout->batt_icon.origin.x + layout->batt_icon.size.w + BATT_NUB_W;
        draw_percent(ctx, layout, percent, text_color, layout->batt_text_always ? NULL : &right);
    }
}

void widgets_draw_spaced_clock(GContext *ctx, const DesktopLayout *layout)
{
    if (!layout->clock_pitch)
    {
        return;
    }

    char text[12];
    readout_time(text, sizeof(text));

    const Zone *zone = &layout->zones[ZONE_TIME];
    GFont font = fonts_get(zone->font_id);

    int width = 0;
    for (const char *at = text; *at; at++)
    {
        width += (*at == ':') ? layout->clock_colon_pitch : layout->clock_pitch;
    }

    int x = zone->rect.origin.x + (zone->rect.size.w - width) / 2;
    graphics_context_set_text_color(ctx, zone->color);

    // a monospace font centres each glyph's ink in its advance, so centring the advance on the
    // glyph's own share centres the ink there too
    for (const char *at = text; *at; at++)
    {
        char glyph[2] = {*at, '\0'};
        int pitch = (*at == ':') ? layout->clock_colon_pitch : layout->clock_pitch;
        GSize size = graphics_text_layout_get_content_size(glyph, font, zone->rect, GTextOverflowModeFill,
            GTextAlignmentLeft);

        // 2px spare, since the layout wants the text inside the box rather than touching its edge
        GRect cell = GRect(x + (pitch - size.w) / 2 - 1, zone->rect.origin.y, size.w + 2, zone->rect.size.h);
        graphics_draw_text(ctx, glyph, font, cell, GTextOverflowModeFill, GTextAlignmentLeft, NULL);
        x += pitch;
    }
}

/**
 * @brief Draw the icon or the name beside a slot showing a Plugin panel.
 *
 * A glyph desktop draws the reading's own icon, tinted to the panel's colour unless it is a colour image, and
 * its plug glyph for a reading with no icon. A word desktop writes the reading's label in its own form.
 */
static void draw_plugin_label(GContext *ctx, const DesktopLayout *layout, SlotId slot, uint8_t pick, GFont font)
{
    GRect box = layout->labels[slot];
    GColor colour = layout->colors.values[READOUT_KIND_PLUGIN];

    if (layout->form != READOUT_FORM_GLYPH)
    {
        char label[PLUGIN_LABEL_LEN];
        plugin_readout_label(pick, layout->form, font, box, label, sizeof(label));

        graphics_context_set_text_color(ctx, layout->colors.label);
        graphics_draw_text(ctx, label, font, box, GTextOverflowModeFill, GTextAlignmentLeft, NULL);
        return;
    }

    bool tint = false;
    const GBitmap *icon = plugin_readout_icon(pick, &tint);
    if (!icon)
    {
        draw_tinted(ctx, RESOURCE_ID_ICON_READOUT_PLUG, box, colour);
        return;
    }

    // the store owns the bitmap and lets the face tint it, since it hands it back again on every paint
    if (tint)
    {
        icon_tint((GBitmap *)icon, colour);
    }

    // drawn at its own size in the middle of the box, since a bitmap drawn in a bigger box repeats to fill it
    GSize size = gbitmap_get_bounds(icon).size;
    GRect at = GRect(box.origin.x + (box.size.w - size.w) / 2, box.origin.y + (box.size.h - size.h) / 2, size.w, size.h);

    graphics_context_set_compositing_mode(ctx, GCompOpSet);
    graphics_draw_bitmap_in_rect(ctx, icon, at);
}

void widgets_draw_labels(GContext *ctx, const DesktopLayout *layout)
{
    // a full name sits over its value in the firmware's small font, and the rest share the value's own
    GFont font = layout->form == READOUT_FORM_TITLE ? fonts_get_system_font(FONT_KEY_GOTHIC_14) : fonts_get(FONT_TEXT);

    for (uint8_t slot = 0; slot < SLOT_COUNT; slot++)
    {
        uint8_t readout = vscode_slot(slot);

        if (plugin_pick_is(readout))
        {
            draw_plugin_label(ctx, layout, slot, readout, font);
            continue;
        }

        if (layout->form == READOUT_FORM_GLYPH)
        {
            uint32_t glyph = readout_glyph(readout);
            if (glyph)
            {
                // the cache loads a glyph once and hands it back on later paints
                draw_tinted(ctx, glyph, layout->labels[slot], layout->colors.values[readout_kind(readout)]);
            }

            continue;
        }

        graphics_context_set_text_color(ctx, layout->colors.label);
        graphics_draw_text(ctx, readout_name(readout, layout->form), font, layout->labels[slot],
            GTextOverflowModeFill, GTextAlignmentLeft, NULL);
    }
}

/** @} */
