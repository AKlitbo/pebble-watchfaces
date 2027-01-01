/**
 * @file layout.c
 * @brief runtime-emery face: the chosen desktop's layout table bound to shared readouts, its
 * baked frame, and the overlays draw-slot (the readouts' names, battery, phone link, and Quiet Time).
 * No shell. The face drives the engine directly from main.
 */
#include "layout.h"

#include "ui/fonts.h"
#include "ui/zone.h"
#include "draw/fonts.h"
#include "ui/readouts.h"
#include "ui/icon_cache.h"
#include "theme/theme.h"
#include "widgets/widgets.h"
#include "readout/plugin_readout.h"
#include "settings_schema.h"
#include "system/settings/settings.h"
#include "system/settings/setting_values.h"

// the table the screen draws from. a copy, so the VS Code theme can paint its colours over it and
// the engine's zones point somewhere that outlives the rebuild
static DesktopLayout s_layout;

// 0xFF = nothing loaded yet, which forces the first load
static uint8_t s_loaded_desktop = 0xFF;

// the Terminal look's greens. every desktop's Terminal frame is green on black, so one set serves
// them all: the brightest for the clock and the values, a softer one for the date, and darker ones
// for the labels and a status that is off
static const DesktopColors s_terminal = {
    .time = GColorGreen,
    .date = GColorScreaminGreen,
    .values = {GColorGreen, GColorGreen, GColorGreen},
    .label = GColorIslamicGreen,
    .batt = GColorGreen,
    .batt_fill = GColorGreen,
    .status = GColorGreen,
    .status_off = GColorIslamicGreen,
    .quiet = GColorMintGreen,
    .built = GColorGreen,
    .outline_only = true,
};

// the Amber look's ambers, laid out the way the greens above are
static const DesktopColors s_amber = {
    .time = GColorChromeYellow,
    .date = GColorYellow,
    .values = {GColorChromeYellow, GColorChromeYellow, GColorChromeYellow},
    .label = GColorWindsorTan,
    .batt = GColorChromeYellow,
    .batt_fill = GColorChromeYellow,
    .status = GColorChromeYellow,
    .status_off = GColorWindsorTan,
    .quiet = GColorYellow,
    .built = GColorChromeYellow,
    .outline_only = true,
};

/**
 * @brief The live colours for a VS Code theme.
 *
 * @param theme The Editor Theme setting's value.
 * @return The colours. The label colour is the status bar's, since nothing else there needs one.
 */
static DesktopColors theme_colors(uint8_t theme)
{
    GColor stats = stats_color_for_theme(theme);

    return (DesktopColors){
        .time = time_color_for_theme(theme),
        .date = date_color_for_theme(theme),
        .values = {
            [READOUT_KIND_WEATHER] = stats,
            [READOUT_KIND_HEART] = hr_color_for_theme(theme),
            [READOUT_KIND_OTHER] = steps_color_for_theme(theme),
        },
        .label = status_color_for_theme(theme),
        .batt = stats,
        .batt_fill = stats,
        .status = stats,
    };
}

/** @brief Give every zone its colour from the active look, each readout slot by what its readout reads. */
static void apply_zone_colors(void)
{
    s_layout.zones[ZONE_TIME].color = s_layout.colors.time;
    s_layout.zones[ZONE_DATE].color = s_layout.colors.date;

    for (uint8_t slot = 0; slot < SLOT_COUNT; slot++)
    {
        s_layout.zones[ZONE_SLOTS + slot].color = s_layout.colors.values[readout_kind(vscode_slot(slot))];
    }
}

/**
 * @brief Load a desktop's fonts into their slots, freeing whatever the last desktop loaded.
 *
 * A desktop that sets two jobs in the same resource gets one loaded font in both slots, which the
 * registry frees once.
 *
 * @param layout The desktop's layout table.
 */
static void load_fonts(const DesktopLayout *layout)
{
    fonts_unload_all();

    bool loaded[FONT_COUNT] = {false};

    for (uint8_t slot = 0; slot < FONT_COUNT; slot++)
    {
        // a built-in font belongs to the firmware, so it is parked rather than loaded and freed
        if (layout->system_fonts[slot])
        {
            fonts_register_system(slot, fonts_get_system_font(layout->system_fonts[slot]));
            loaded[slot] = true;
            continue;
        }

        uint32_t resource = layout->fonts[slot];
        if (!resource)
        {
            continue;
        }

        // a slot sharing a font that failed to load stays empty too. fonts_get hands back the
        // system font for a failed slot, and registering that as the face's own would free a
        // firmware font on the way out
        bool shared = false;
        for (uint8_t earlier = 0; earlier < slot; earlier++)
        {
            if (layout->fonts[earlier] == resource)
            {
                if (loaded[earlier])
                {
                    fonts_register(slot, fonts_get(earlier));
                    loaded[slot] = true;
                }

                shared = true;
                break;
            }
        }

        if (!shared)
        {
            loaded[slot] = fonts_load(slot, resource);
        }
    }
}

// --- Baked frame ---
static BitmapLayer *s_frame_layer;
static GBitmap *s_frame_bitmap;
static uint32_t s_loaded_frame;

/**
 * @brief (Re)load the baked frame, freeing the old one first so only one is ever held.
 *
 * @param resource The frame's resource id.
 */
static void load_frame(uint32_t resource)
{
    if (resource == s_loaded_frame && s_frame_bitmap)
    {
        return;
    }

    s_loaded_frame = resource;

    if (s_frame_bitmap)
    {
        gbitmap_destroy(s_frame_bitmap);
        s_frame_bitmap = NULL;
    }

    s_frame_bitmap = gbitmap_create_with_resource(resource);

    if (s_frame_layer)
    {
        bitmap_layer_set_bitmap(s_frame_layer, s_frame_bitmap);
    }
}

/**
 * @brief Overlays draw-slot: a clock drawn a glyph at a time, each readout's glyph or name, the battery,
 * and the phone link and Quiet Time status.
 *
 * @param ctx The graphics context.
 * @param bounds The slot bounds (the full window).
 * @param data Unused.
 */
static void draw_overlays(GContext *ctx, GRect bounds, const void *data)
{
    widgets_draw_spaced_clock(ctx, &s_layout);
    widgets_draw_labels(ctx, &s_layout);
    widgets_draw_status(ctx, &s_layout);
}

void vscode_apply_theme(void)
{
    uint8_t desktop = vscode_desktop();
    uint8_t theme = vscode_theme();
    const DesktopLayout *table = desktop_layout(desktop);

    s_layout = *table;

    uint32_t frame = table->background;
    if (desktop == DESKTOP_VSCODE)
    {
        s_layout.colors = theme_colors(theme);
        frame = bg_resource_for_theme(theme);
    }
    else if (vscode_desktop_theme() == DESKTOP_THEME_TERMINAL)
    {
        s_layout.colors = s_terminal;
        frame = table->background_terminal;
    }
    else if (vscode_desktop_theme() == DESKTOP_THEME_AMBER)
    {
        s_layout.colors = s_amber;
        frame = table->background_amber;
    }
    else if (vscode_desktop_theme() == DESKTOP_THEME_DARK)
    {
        // a desktop whose Dark look only darkens the chrome keeps its Classic live colours
        if (table->dark)
        {
            s_layout.colors = *table->dark;
        }

        frame = table->background_dark;
    }

    // a look that gives Plugin panels no colour of their own shows them in the colour of the other readouts
    if (gcolor_equal(s_layout.colors.values[READOUT_KIND_PLUGIN], GColorClear))
    {
        s_layout.colors.values[READOUT_KIND_PLUGIN] = s_layout.colors.values[READOUT_KIND_OTHER];
    }

    apply_zone_colors();

    // the fonts only change with the desktop, and the engine rebuild that follows makes the
    // text layers again, so none of them is left holding a freed font
    if (desktop != s_loaded_desktop)
    {
        load_fonts(table);
        s_loaded_desktop = desktop;
    }

    load_frame(frame);
}

const DesktopLayout *vscode_layout(void)
{
    return &s_layout;
}

void vscode_setup(Window *window)
{
    Layer *root = window_get_root_layer(window);
    window_set_background_color(window, GColorBlack);

    // the frame bitmap sits at the bottom under the engine's slot layers
    s_frame_layer = bitmap_layer_create(layer_get_bounds(root));
    layer_add_child(root, bitmap_layer_get_layer(s_frame_layer));

    vscode_apply_theme();
}

// the build below writes all seven slots without reading max, so the engine's cap has to hold them
// a slot added below raises this count too
_Static_assert(ENGINE_SLOTS_MAX >= 7, "vscode_build writes seven slots");

/** @brief Write what a readout slot shows, in the form the desktop uses. */
static void write_slot(SlotId slot, char *out, size_t n)
{
    uint8_t readout = vscode_slot(slot);

    // a Plugin panel's value can run far longer than the face's own, so it is fitted to the slot's fonts
    if (plugin_pick_is(readout))
    {
        plugin_readout_write(readout, &s_layout.zones[ZONE_SLOTS + slot], s_layout.form, out, n);
        return;
    }

    readout_write(readout, s_layout.form, out, n);
}

// the engine hands a text slot nothing but its buffer, so each readout slot has a function of its own
static void write_slot_1(char *out, size_t n) { write_slot(SLOT_1, out, n); }
static void write_slot_2(char *out, size_t n) { write_slot(SLOT_2, out, n); }
static void write_slot_3(char *out, size_t n) { write_slot(SLOT_3, out, n); }
static void write_slot_4(char *out, size_t n) { write_slot(SLOT_4, out, n); }

static const ReadoutText s_slot_text[SLOT_COUNT] = {write_slot_1, write_slot_2, write_slot_3, write_slot_4};

uint8_t vscode_build(EngineSlot *out, uint8_t max, GRect bounds)
{
    uint8_t i = 0;

    // overlays first so they sit under the text readouts
    out[i++] = (EngineSlot){.frame = bounds, .draw = draw_overlays};

    // a clock drawn a glyph at a time is painted by the overlays slot, so its text slot stays empty
    out[i++] = (EngineSlot){.zone = &s_layout.zones[ZONE_TIME], .text = s_layout.clock_pitch ? NULL : readout_time};
    out[i++] = (EngineSlot){.zone = &s_layout.zones[ZONE_DATE], .text = s_layout.date_text ? s_layout.date_text : readout_date};

    for (uint8_t slot = 0; slot < SLOT_COUNT; slot++)
    {
        out[i++] = (EngineSlot){.zone = &s_layout.zones[ZONE_SLOTS + slot], .text = s_slot_text[slot]};
    }

    return i;
}

void vscode_teardown(void)
{
    icons_cleanup();
    bitmap_layer_destroy(s_frame_layer);
    s_frame_layer = NULL;

    if (s_frame_bitmap)
    {
        gbitmap_destroy(s_frame_bitmap);
        s_frame_bitmap = NULL;
    }

    fonts_unload_all();

    // force a reload if the window is recreated
    s_loaded_desktop = 0xFF;
    s_loaded_frame = 0;
}
