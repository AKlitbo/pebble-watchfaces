/**
 * @file print-desktops.c
 * @brief Runs the face's own desktop code on the computer and prints what it sets up, as JSON, for the
 * settings data generator.
 *
 * For every desktop, VS Code theme, and Desktop Theme it runs vscode_apply_theme, the call the watch makes on
 * a settings change, and prints the layout it leaves on show: the live colours, the frame it loaded, the
 * fonts it put in each slot, and each readout slot's zone, label box, and default. Then it runs
 * widgets_draw_labels over that layout and prints the font and colour each label was drawn in, and draws
 * the status bar outside Quiet Time and in it to print what its pictures change. Last come the readouts' kinds, names, and glyphs from readout.c.
 *
 * Only the calls that code makes on these paths are defined here. Each one records what it was handed,
 * and the link leaves every other call undefined, so a path that grows a new call stops the run.
 */
#include <stdio.h>
#include <stdlib.h>

#include "desktop/desktop.h"
#include "layout.h"
#include "readout/readout.h"
#include "settings_schema.h"
#include "ui/fonts.h"
#include "ui/icon_cache.h"
#include "widgets/widgets.h"

// the readout every slot shows while the labels are drawn, which has a glyph and a name in every form
#define LABEL_READOUT READOUT_TEMPERATURE

// what the settings accessors hand back, set before each run
static uint8_t s_desktop;
static uint8_t s_theme;
static uint8_t s_desktop_theme;
static uint8_t s_readout;

uint8_t vscode_desktop(void)
{
    return s_desktop;
}

uint8_t vscode_desktop_theme(void)
{
    return s_desktop_theme;
}

uint8_t vscode_slot(SlotId slot)
{
    (void)slot;
    return s_readout;
}

// vscode_theme and settings_u8 both answer with the theme, so layout.c reads it whichever one it calls
uint8_t vscode_theme(void);

uint8_t vscode_theme(void)
{
    return s_theme;
}

uint8_t settings_u8(SettingId id)
{
    return id == SETTING_THEME ? s_theme : 0;
}

// each font slot holds a name rather than a font: "#<resource id>" for one of the face's, or the SDK's key
// for a firmware font
static char s_loaded[FONT_SLOTS_MAX][16];
static GFont s_fonts[FONT_SLOTS_MAX];

void fonts_unload_all(void)
{
    memset(s_fonts, 0, sizeof(s_fonts));
}

bool fonts_load(FontId id, uint32_t resource_id)
{
    snprintf(s_loaded[id], sizeof(s_loaded[id]), "#%u", (unsigned)resource_id);
    s_fonts[id] = (GFont)(void *)s_loaded[id];
    return true;
}

void fonts_register(FontId id, GFont handle)
{
    s_fonts[id] = handle;
}

void fonts_register_system(FontId id, GFont handle)
{
    s_fonts[id] = handle;
}

GFont fonts_get(FontId id)
{
    return s_fonts[id];
}

GFont fonts_get_system_font(const char *font_key)
{
    return (GFont)(void *)font_key;
}

// the frame vscode_apply_theme loaded, as its resource id. it hands back no bitmap, so the next look loads
// its frame again even when that is the same frame
static uint32_t s_frame;

GBitmap *gbitmap_create_with_resource(uint32_t resource_id)
{
    s_frame = resource_id;
    return NULL;
}

// an icon the labels ask for. it is never drawn, so any pointer will do
static int s_bitmap;

/** @brief One label as widgets_draw_labels drew it. */
typedef struct
{
    const char *font;          ///< the font a name was set in, or NULL for an icon
    GRect box;                 ///< where it went
    GTextOverflowMode overflow; ///< how a name too long for its box was cut
    GTextAlignment align;      ///< how a name sat in its box
    uint8_t ink;               ///< the colour it was drawn or tinted in
} DrawnLabel;

// what widgets_draw_labels drew, slot by slot
static DrawnLabel s_labels[SLOT_COUNT];
static int s_label_count;
static GColor s_text_colour;
static GColor s_tint;

void graphics_context_set_text_color(GContext *ctx, GColor color)
{
    (void)ctx;
    s_text_colour = color;
}

void graphics_draw_text(GContext *ctx, const char *text, GFont const font, const GRect box,
    const GTextOverflowMode overflow_mode, const GTextAlignment alignment, GTextAttributes *text_attributes)
{
    (void)ctx;
    (void)text;
    (void)text_attributes;

    if (s_label_count < SLOT_COUNT)
    {
        s_labels[s_label_count++] = (DrawnLabel){(const char *)(void *)font, box, overflow_mode, alignment, s_text_colour.argb};
    }
}

GBitmap *icon_get(uint32_t res)
{
    (void)res;
    return (GBitmap *)(void *)&s_bitmap;
}

void icon_tint(GBitmap *bmp, GColor color)
{
    (void)bmp;
    s_tint = color;
}

void graphics_context_set_compositing_mode(GContext *ctx, GCompOp mode)
{
    (void)ctx;
    (void)mode;
}

void graphics_draw_bitmap_in_rect(GContext *ctx, const GBitmap *bitmap, GRect rect)
{
    (void)ctx;
    (void)bitmap;

    if (s_label_count < SLOT_COUNT)
    {
        s_labels[s_label_count++] = (DrawnLabel){NULL, rect, GTextOverflowModeFill, GTextAlignmentLeft, s_tint.argb};
    }
}

static void print_rect(GRect rect)
{
    printf("[%d,%d,%d,%d]", rect.origin.x, rect.origin.y, rect.size.w, rect.size.h);
}

static void print_font(FontId id)
{
    const char *name = (const char *)(void *)s_fonts[id];
    printf(name ? "\"%s\"" : "null", name);
}

static const char *align_name(GTextAlignment align)
{
    switch (align)
    {
        case GTextAlignmentCenter:
            return "center";
        case GTextAlignmentRight:
            return "right";
        case GTextAlignmentLeft:
        default:
            return "left";
    }
}

static const char *overflow_name(GTextOverflowMode overflow)
{
    switch (overflow)
    {
        case GTextOverflowModeWordWrap:
            return "wrap";
        case GTextOverflowModeTrailingEllipsis:
            return "ellipsis";
        case GTextOverflowModeFill:
        default:
            return "fill";
    }
}

static void print_colours(const DesktopColors *colours)
{
    printf("{\"time\":%d,\"date\":%d,\"values\":[", colours->time.argb, colours->date.argb);

    for (int kind = 0; kind < READOUT_KIND_COUNT; kind++)
    {
        printf(kind ? ",%d" : "%d", colours->values[kind].argb);
    }

    printf("],\"label\":%d,\"batt\":%d,\"battFill\":%d,\"status\":%d,\"statusOff\":%d,\"quiet\":%d,\"built\":%d,\"outlineOnly\":%s}",
        colours->label.argb, colours->batt.argb, colours->batt_fill.argb, colours->status.argb,
        colours->status_off.argb, colours->quiet.argb, colours->built.argb, colours->outline_only ? "true" : "false");
}

// the status bar is drawn twice, outside Quiet Time and in it, with every pixel the pictures set kept on a
// screen of its own. the rest of the status is text and boxes, which the empty screens already show
#define SCREEN_W 200
#define SCREEN_H 228

// each pixel's colour plus one, so 0 is a pixel nothing set
static uint16_t s_screen[SCREEN_H][SCREEN_W];
static uint16_t s_off[SCREEN_H][SCREEN_W];
static GColor s_stroke;
static bool s_quiet;

void graphics_context_set_stroke_color(GContext *ctx, GColor color)
{
    (void)ctx;
    s_stroke = color;
}

void graphics_draw_pixel(GContext *ctx, GPoint point)
{
    (void)ctx;

    if (point.x >= 0 && point.x < SCREEN_W && point.y >= 0 && point.y < SCREEN_H)
    {
        s_screen[point.y][point.x] = (uint16_t)(s_stroke.argb + 1);
    }
}

void graphics_context_set_fill_color(GContext *ctx, GColor color)
{
    (void)ctx;
    (void)color;
}

void graphics_fill_rect(GContext *ctx, GRect rect, uint16_t corner_radius, GCornerMask corner_mask)
{
    (void)ctx;
    (void)rect;
    (void)corner_radius;
    (void)corner_mask;
}

void graphics_draw_rect(GContext *ctx, GRect rect)
{
    (void)ctx;
    (void)rect;
}

// no font is loaded here, so a packed tray lands left or right of where the watch puts it. the page finds the
// pictures on its empty screen by their pixels, so only their shapes and colours matter
GSize graphics_text_layout_get_content_size(const char *text, GFont const font, const GRect box,
    const GTextOverflowMode overflow_mode, const GTextAlignment alignment)
{
    (void)text;
    (void)font;
    (void)box;
    (void)overflow_mode;
    (void)alignment;
    return GSize(0, 0);
}

bool quiet_time_is_active(void)
{
    return s_quiet;
}

BatteryChargeState battery_state_service_peek(void)
{
    return (BatteryChargeState){0};
}

int system_store_battery(void)
{
    return 64;
}

bool system_store_bluetooth(void)
{
    return true;
}

bool system_store_charging(void)
{
    return false;
}

/** @brief Draws the status bar on a clean screen, in Quiet Time or out of it. */
static void draw_status(const DesktopLayout *layout, bool quiet)
{
    memset(s_screen, 0, sizeof(s_screen));
    s_quiet = quiet;
    widgets_draw_status(NULL, layout);
}

/**
 * @brief Prints what Quiet Time changes in the status bar's pictures: the pixels it sets, those it clears, and
 * the pixels outside Quiet Time around them for the page to find the picture by, each colour as a GColor8 byte.
 * A look whose pictures do not change prints null.
 */
static void print_quiet_mark(const DesktopLayout *layout)
{
    draw_status(layout, false);
    memcpy(s_off, s_screen, sizeof(s_screen));
    draw_status(layout, true);

    int left = SCREEN_W, top = SCREEN_H, right = -1, bottom = -1;

    for (int y = 0; y < SCREEN_H; y++)
    {
        for (int x = 0; x < SCREEN_W; x++)
        {
            if (s_screen[y][x] != s_off[y][x])
            {
                left = x < left ? x : left;
                right = x > right ? x : right;
                top = y < top ? y : top;
                bottom = y > bottom ? y : bottom;
            }
        }
    }

    if (right < 0)
    {
        printf("null");
        return;
    }

    const char *lists[] = {"set", "clear", "off"};

    printf("{");

    for (int list = 0; list < 3; list++)
    {
        printf(list ? "],\"%s\":[" : "\"%s\":[", lists[list]);
        bool first = true;

        for (int y = top; y <= bottom; y++)
        {
            for (int x = left; x <= right; x++)
            {
                uint16_t on = s_screen[y][x];
                uint16_t off = s_off[y][x];
                bool take = list == 0 ? on && on != off : list == 1 ? off && !on : off != 0;

                if (take)
                {
                    printf(first ? "[%d,%d,%d]" : ",[%d,%d,%d]", x, y, (list == 0 ? on : off) - 1);
                    first = false;
                }
            }
        }
    }

    printf("]}");
}

/** @brief Prints one look: its colours, its frame, its fonts and zones, and how its labels were drawn. */
static void print_look(void)
{
    s_frame = 0;
    vscode_apply_theme();

    const DesktopLayout *layout = vscode_layout();

    s_readout = LABEL_READOUT;
    s_label_count = 0;
    widgets_draw_labels(NULL, layout);

    printf("{\"colours\":");
    print_colours(&layout->colors);
    printf(",\"frame\":%u,\"form\":%d,\"battery\":{\"icon\":%s,\"gauge\":%s,\"textAlways\":%s},\"quietWord\":",
        (unsigned)s_frame, layout->form, layout->batt_icon.size.w ? "true" : "false",
        layout->batt_style == BATT_STYLE_GAUGE ? "true" : "false", layout->batt_text_always ? "true" : "false");

    // where a desktop that names its status in words writes ON or OFF for Quiet Time, in the font it uses
    if (layout->status == STATUS_WORDS)
    {
        printf("{\"font\":");
        print_font(layout->batt_font);
        printf(",\"rect\":");
        print_rect(layout->quiet);
        printf("}");
    }
    else
    {
        printf("null");
    }

    printf(",\"quietMark\":");
    print_quiet_mark(layout);
    printf(",\"defaults\":[");

    for (int slot = 0; slot < SLOT_COUNT; slot++)
    {
        printf(slot ? ",%d" : "%d", layout->defaults[slot]);
    }

    printf("],\"fonts\":[");

    for (int id = 0; id < FONT_COUNT; id++)
    {
        printf(id ? "," : "");
        print_font(id);
    }

    printf("],\"slots\":[");

    for (int slot = 0; slot < SLOT_COUNT; slot++)
    {
        const Zone *zone = &layout->zones[ZONE_SLOTS + slot];
        const FontId fonts[] = {zone->font_id, zone->font_id_fallback, zone->font_id_fallback2, zone->font_id_fallback3};
        const GRect rects[] = {zone->rect, zone->rect_fallback, zone->rect_fallback2, zone->rect_fallback3};

        printf(slot ? ",{\"tiers\":[" : "{\"tiers\":[");

        for (int tier = 0; tier < 4; tier++)
        {
            printf(tier ? ",{\"font\":" : "{\"font\":");
            print_font(fonts[tier]);
            printf(",\"rect\":");
            print_rect(rects[tier]);
            printf("}");
        }

        printf("],\"align\":\"%s\",\"label\":", align_name(zone->align));

        // a slot the labels drew nothing for prints no label, which the generator refuses
        if (slot < s_label_count)
        {
            const DrawnLabel *label = &s_labels[slot];
            printf(label->font ? "{\"font\":\"%s\"" : "{\"font\":null", label->font);
            printf(",\"rect\":");
            print_rect(label->box);
            printf(",\"overflow\":\"%s\",\"align\":\"%s\",\"ink\":%d}}", overflow_name(label->overflow),
                align_name(label->align), label->ink);
        }
        else
        {
            printf("null}");
        }
    }

    printf("]}");
}

int main(int argc, char **argv)
{
    int themes = argc > 1 ? atoi(argv[1]) : 0;

    printf("{\"counts\":{\"desktops\":%d,\"themes\":%d,\"desktopThemes\":%d,\"readouts\":%d,\"slots\":%d,\"kinds\":%d,\"labelReadout\":%d},",
        DESKTOP_COUNT, themes, DESKTOP_THEME_COUNT, READOUT_COUNT, SLOT_COUNT, READOUT_KIND_COUNT, LABEL_READOUT);
    printf("\"looks\":[");

    for (int desktop = 0; desktop < DESKTOP_COUNT; desktop++)
    {
        printf(desktop ? ",[" : "[");

        for (int theme = 0; theme < themes; theme++)
        {
            printf(theme ? ",[" : "[");

            for (int desktop_theme = 0; desktop_theme < DESKTOP_THEME_COUNT; desktop_theme++)
            {
                s_desktop = desktop;
                s_theme = theme;
                s_desktop_theme = desktop_theme;
                printf(desktop_theme ? "," : "");
                print_look();
            }

            printf("]");
        }

        printf("]");
    }

    printf("],\"readouts\":[");

    // the conditions' glyph follows the weather, so it prints as none of its own rather than asking the weather store
    for (int readout = 0; readout < READOUT_COUNT; readout++)
    {
        printf(readout ? "," : "");
        printf("{\"kind\":%d,\"code\":\"%s\",\"title\":\"%s\",\"word\":\"%s\",\"variable\":\"%s\",\"glyph\":%u}",
            readout_kind(readout), readout_name(readout, READOUT_FORM_CODE), readout_name(readout, READOUT_FORM_TITLE),
            readout_name(readout, READOUT_FORM_WORD), readout_name(readout, READOUT_FORM_VARIABLE),
            readout == READOUT_CONDITIONS ? 0u : (unsigned)readout_glyph(readout));
    }

    printf("]}\n");
    return 0;
}
