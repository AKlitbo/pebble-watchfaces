/**
 * @file plugin_panel.c
 * @brief The Plugin panel. It reads its record in READINGS_PANELS by its watch number, and draws its fields
 * through the same helpers the family's own panels use, so it lands where they would on either watch.
 * @ingroup mosaic_mod_plugin
 */
#include "plugin_panel.h"
#include "draw/fonts.h"
#include "mosaic/draw/ink_text.h"
#include "engine/grid_engine.h"
#include "io/stores/readings_store.h"
#include "mosaic/draw/grid_helpers.h"
#include "mosaic/draw/icons.h"
#include "mosaic/layout_switch.h"
#include "system/settings/settings.h"
#include "ui/readouts.h"
#include "wire/readings_panels.h"
#include <stdio.h>
#include <string.h>

#define LINE_LEN 32  ///< a caption line, which holds a field with its unit
#define ROW_BAR_H 6  ///< how thick a row's bar is
#define ROW_GAP 5    ///< between a row's label, its bar, and its value
#define CAP_OUT 3    ///< a cap's reading from the panel's wide edge

// the icon size the panels draw at, which the watch sends in its ask so the phone sends icons that fit
#define ICON_SIDE PBL_IF_ROUND_ELSE(19, 14)

// READINGS_PANELS holds one record for each watch number, MOD_PLUGIN_1 first, so the ids and the records
// have to line up one for one
_Static_assert(MOD_PLUGIN_16 - MOD_PLUGIN_1 + 1 == READINGS_PANELS_MAX, "one MOD_PLUGIN id for each READINGS_PANELS record");

/** @brief One field of a panel, read from its slot and ready to draw. */
typedef struct
{
    uint8_t slot;                          ///< the reading slot it reads
    uint8_t kind;                          ///< one of the READINGS_KIND_ values
    char value[24];                        ///< the reading as text, a moment already written out
    const char *unit;                      ///< the small unit beside it, AM or PM beside a time, or NULL
    int gauge;                             ///< how far along its range or goal, 0 to 100, or -1 for no bar
    char of_line[READINGS_NOTE_LEN];       ///< a goal's OF line, or empty
    char word[READINGS_NOTE_LEN];          ///< the word after the goal, such as GOAL, or empty
    const char *label;                     ///< the field's name, such as BATTERY LEVEL
    const char *name;                      ///< the instance's name, or the wearer's own header text
} Field;

static void read_place(ModuleType module, ReadingsPanelPlace *place)
{
    ReadingsPanels panels;
    readings_panels_read(settings_plugin_panels(), &panels);
    *place = panels.panel[module - MOD_PLUGIN_1];
}

// a 1x2 holds one field, a 1x4 two, and the big sizes three, so a panel shows as many of its own as fit
static int fields_shown(const ReadingsPanelPlace *place, ModuleSize size)
{
    static const uint8_t room[MSIZE_COUNT] = {[MSIZE_1x2] = 1, [MSIZE_1x4] = 2, [MSIZE_2x2] = 3, [MSIZE_2x4] = 3};
    int fields = place->complication ? 1 : place->fields;
    return fields < room[size] ? fields : room[size];
}

static void read_field(uint8_t slot, Field *field)
{
    const ReadingSlot *reading = readings_store_slot(slot);
    *field = (Field){
        .slot = slot,
        .kind = reading ? reading->kind : READINGS_KIND_EMPTY,
        .gauge = -1,
        .label = reading ? reading->label : "",
        .name = reading ? reading->name : "",
    };
    field->unit = readout_reading(field->value, sizeof(field->value), slot);

    bool with_unit = false;
    if (reading && readings_slot_shows(reading, &with_unit) != READING_SHOWS_DASH && reading->gauge != READINGS_NO_GAUGE)
    {
        field->gauge = reading->gauge;
    }

    // the note is the OF line and its word either side of a break, which the panel draws apart or together
    const char *note = readings_slot_note(slot);
    const char *split = strchr(note, READINGS_NOTE_BREAK);
    size_t of_len = split ? (size_t)(split - note) : strlen(note);
    of_len = of_len < sizeof(field->of_line) - 1 ? of_len : sizeof(field->of_line) - 1;
    memcpy(field->of_line, note, of_len);
    field->of_line[of_len] = '\0';
    if (split)
    {
        strncpy(field->word, split + 1, sizeof(field->word) - 1);
    }
}

// the word a panel shows for a reading it cannot show, on a caption line where it has one
static const char *reason_of(const Field *field)
{
    switch (field->kind)
    {
    case READINGS_KIND_WAITING:
        return "WAITING";
    case READINGS_KIND_NO_PLUGIN:
    case READINGS_KIND_UNAVAILABLE:
        return "NOT AVAILABLE";
    default:
        return NULL;
    }
}

// the header's words for a panel's first field: the instance's name or the wearer's own text, which the phone
// writes into its name, or the field's own name for a Field header or a reading with no name
static const char *header_words(const ReadingsPanelPlace *place, const char *label, const char *name)
{
    return (place->header == READINGS_HEADER_FIELD || !name[0]) ? label : name;
}

void plugin_panel_look(ModuleType module, PanelLook *look)
{
    ReadingsPanelPlace place;
    read_place(module, &place);
    if (!place.fields)
    {
        // a free number draws as an empty panel under the def's own label, in the theme's colours
        return;
    }

    look->borderless = !place.bordered;

    // a colour of 0 is GColorClear, which keeps the theme's colour for that part
    look->colors.accent = (GColor8){.argb = place.colours[READINGS_COLOUR_ACCENT]};
    look->colors.value = (GColor8){.argb = place.colours[READINGS_COLOUR_VALUE]};
    look->colors.icon = (GColor8){.argb = place.colours[READINGS_COLOUR_ICON]};
    look->colors.subtitle = (GColor8){.argb = place.colours[READINGS_COLOUR_SUBTITLE]};
    look->background = (GColor8){.argb = place.colours[READINGS_COLOUR_BACKGROUND]};
    if (place.header == READINGS_HEADER_OFF)
    {
        look->headerless = true;
        return;
    }

    // the store owns these words, and they hold until its next strip, which comes after this draw
    const ReadingSlot *first = readings_store_slot(place.first_slot);
    if (first)
    {
        const char *words = header_words(&place, first->label, first->name);
        look->label = words[0] ? words : NULL;
    }
}

// the Teko sizes a value in a line or a row steps down through, biggest first
static const FontId s_line_fonts[] = { FONT_TEKO_26, FONT_TEKO_22, FONT_TEKO_18 };

// fits a value and its unit into a width: the biggest of the sizes from start that fits, then the smallest without
// its unit, since a value drops to a smaller size before its unit goes
static FontId fit_number(const char *value, const char **unit, int room, size_t start)
{
    for (size_t index = start; index < ARRAY_LENGTH(s_line_fonts); index++)
    {
        if (ink_number_width(value, s_line_fonts[index], *unit) <= room)
        {
            return s_line_fonts[index];
        }
    }
    *unit = NULL;
    return s_line_fonts[ARRAY_LENGTH(s_line_fonts) - 1];
}

// a field as one caption line, its value and its unit
static void field_line(const Field *field, char *out, size_t n)
{
    snprintf(out, n, field->unit ? "%s %s" : "%s", field->value, field->unit ? field->unit : "");
}

// a 1x4 with no bar: the value at the left, a caption after it, and the icon at the right. at the top or bottom of
// a round watch the value goes alone along the wide edge, the way the cap's bar panel puts it
static void draw_line_1x4(GridCtx *gctx, const Field *field, const char *caption, const IconSpec *icon)
{
#if defined(PBL_ROUND)
    if (gctx->narrow)
    {
        int height = ink_height(FONT_TEKO_26);
        int top = gh_out(gctx, CAP_OUT, height);
        int width = ink_number_width(field->value, FONT_TEKO_26, field->unit);
        ink_number(gctx, field->value, FONT_TEKO_26, field->unit, (gctx->bounds.size.w - width) / 2, top);
        return;
    }
#endif
    int from = 0;
    int to = 0;
    int left = 0;
    int right = 0;
    ink_lines(gctx, &from, &to);
    int height = ink_height(FONT_TEKO_26);
    int middle = (from + to) / 2;
    ink_span(gctx, middle - height / 2, middle + height / 2, &left, &right);

    if (icon)
    {
        GSize art = icon_art(icon->res);
        right -= art.w;
        icon_draw_art(gctx, icon->res, right, middle - art.h / 2);
        right -= ROW_GAP;
    }
    const char *unit = field->unit;
    FontId font = fit_number(field->value, &unit, right - left, 0);
    int past = ink_number(gctx, field->value, font, unit, left, (from + to - ink_height(font)) / 2);
    if (caption && right - past > ROW_GAP * 2)
    {
        gh_text_dots(gctx, caption, FONT_GOTHIC_14, gctx->color_subtitle,
                     GRect(past + ROW_GAP * 2, middle - 10, right - past - ROW_GAP * 2, 16), GTextAlignmentLeft);
    }
}

// Big: the first field large with its unit, and the caption lines under it where the size has them
static void draw_big(GridCtx *gctx, const Field *fields, int count, const ReadingsPanelPlace *place,
                     const IconSpec *icon)
{
    const Field *first = &fields[0];
    const char *reason = reason_of(first);

    // the caption lines in the order they give way: the reason a reading is missing, a goal's two parts, the
    // name a header would carry, and the second field
    char rest[2][LINE_LEN] = {"", ""};
    for (int index = 1; index < count; index++)
    {
        field_line(&fields[index], rest[index - 1], sizeof(rest[0]));
    }

    // a 1x4 has room for one caption line, so a goal's two parts go on it together
    char joined[READINGS_NOTE_LEN * 2];
    snprintf(joined, sizeof(joined), first->word[0] ? "%s %s" : "%s", first->of_line, first->word);

    const char *lines[5] = {NULL};
    int line_count = 0;
    if (reason)
    {
        lines[line_count++] = reason;
    }
    else if (first->of_line[0] && gctx->size == MSIZE_1x4)
    {
        lines[line_count++] = joined;
    }
    else if (first->of_line[0])
    {
        lines[line_count++] = first->of_line;
#if !defined(PBL_ROUND)
        // the bar and the goal's number already say it is one, so a round watch leaves the word out, as its own
        // goal panels do
        if (first->word[0])
        {
            lines[line_count++] = first->word;
        }
#endif
    }
    if (gctx->headerless && place->fields)
    {
        lines[line_count++] = header_words(place, first->label, first->name);
    }
    for (int index = 0; index < 2; index++)
    {
        if (rest[index][0])
        {
            lines[line_count++] = rest[index];
        }
    }

    switch (gctx->size)
    {
    case MSIZE_1x2:
        if (first->gauge >= 0)
        {
            gh_bar_1x2(gctx, first->value, first->unit, icon, first->gauge);
        }
        else
        {
            gh_stat_1x2(gctx, first->value, first->unit, icon);
        }
        break;
    case MSIZE_1x4:
        if (first->gauge >= 0)
        {
            gh_bar_1x4(gctx, first->value, first->unit, icon, first->gauge);
        }
        else
        {
            draw_line_1x4(gctx, first, lines[0], icon);
        }
        break;
    default:
        gh_stat_time_2x2(gctx, first->value, first->unit, lines[0], lines[1], icon, first->gauge);
        break;
    }
}

#if defined(PBL_ROUND)
// a corner of the watch stacks two fields as a name over its value, the way its own corners stack two readings
static void draw_corner_rows(GridCtx *gctx, const Field *fields)
{
    const GhBlock blocks[2] = {
        {.label = fields[0].label, .value = fields[0].value, .unit = fields[0].unit},
        {.label = fields[1].label, .value = fields[1].value, .unit = fields[1].unit},
    };
    gh_corner_blocks(gctx, blocks);
}
#endif

// a 1x4 puts its two fields side by side with a dotted line between them, and leaves their names out
static void draw_pair(GridCtx *gctx, const Field *fields)
{
    int from = 0;
    int to = 0;
    int left = 0;
    int right = 0;
    ink_lines(gctx, &from, &to);
    ink_span(gctx, from, to, &left, &right);
    int split = (left + right) / 2;

    for (int index = 0; index < 2; index++)
    {
        FontId font = FONT_TEKO_26;
        int half = split - left - ROW_GAP * 2;
        if (ink_number_width(fields[index].value, font, fields[index].unit) > half)
        {
            font = FONT_TEKO_22;
        }
        int height = ink_height(font);
        int width = ink_number_width(fields[index].value, font, fields[index].unit);
        int start = index == 0 ? left : split + ROW_GAP * 2;
        int end = index == 0 ? split - ROW_GAP * 2 : right;
        ink_number(gctx, fields[index].value, font, fields[index].unit, start + (end - start - width) / 2,
                   (from + to - height) / 2);
    }
    ink_dotted(gctx, GPoint(split, from + 2), GPoint(split, to - 3));
}

// Rows: one line for each field, its name at the left and its value at the right, with a bar between them on a
// 2x4 when the field has a range
static void draw_rows(GridCtx *gctx, const Field *fields, int count)
{
#if defined(PBL_ROUND)
    if (gctx->size == MSIZE_2x2 && !gctx->level)
    {
        draw_corner_rows(gctx, fields);
        return;
    }
#endif
    if (gctx->size == MSIZE_1x4)
    {
        draw_pair(gctx, fields);
        return;
    }

    int from = 0;
    int to = 0;
    ink_lines(gctx, &from, &to);
    FontId font = gctx->size == MSIZE_2x4 ? FONT_TEKO_26 : FONT_TEKO_22;
    int number_h = ink_height(font);
    int label_h = ink_height(FONT_STM_12);
    bool bars = gctx->size == MSIZE_2x4;
#if defined(PBL_ROUND)
    // a cap at the top or bottom of the watch is too short in the middle of each row for a bar to read
    bars = bars && !gctx->narrow;
#endif

    for (int index = 0; index < count; index++)
    {
        const Field *field = &fields[index];
        int row = from + (to - from) * index / count;
        int next = from + (to - from) * (index + 1) / count;
        int middle = (row + next) / 2;
        int left = 0;
        int right = 0;
        ink_span(gctx, middle - number_h / 2, middle + number_h / 2, &left, &right);

        // the value keeps the whole row before its label does, stepping down a size and then losing its unit
        const char *unit = field->unit;
        FontId fit = fit_number(field->value, &unit, right - left, font == FONT_TEKO_26 ? 0 : 1);
        int value_w = ink_number_width(field->value, fit, unit);
        int value_x = right - value_w;
        ink_number(gctx, field->value, fit, unit, value_x, middle - ink_height(fit) / 2);

        int label_w = gh_text_w(field->label, FONT_STM_12);
        int label_room = value_x - ROW_GAP - left;
        if (label_room > 0)
        {
            // the label's box starts the four empty lines its capitals sit under
            gh_text_dots(gctx, field->label, FONT_STM_12, gctx->color_subtitle,
                         GRect(left, middle - label_h / 2 - 4, label_room, 16), GTextAlignmentLeft);
        }

        int bar_x = left + label_w + ROW_GAP;
        int bar_w = value_x - ROW_GAP - bar_x;
        if (bars && field->gauge >= 0 && bar_w >= ROW_GAP * 2)
        {
            gh_progress_bar(gctx, GRect(bar_x, middle - ROW_BAR_H / 2, bar_w, ROW_BAR_H), field->gauge);
        }

        if (index > 0)
        {
            int start = 0;
            int end = 0;
            ink_span(gctx, row, row + 1, &start, &end);
            ink_dotted(gctx, GPoint(start - PANEL_PAD, row), GPoint(end + PANEL_PAD - 1, row));
        }
    }
}

static void plugin_body(GridCtx *gctx)
{
    ReadingsPanelPlace place;
    read_place(gctx->module, &place);

    Field fields[READINGS_PANEL_FIELDS_MAX];
    int count = fields_shown(&place, gctx->size);
    for (int index = 0; index < count; index++)
    {
        read_field(place.first_slot + index, &fields[index]);
    }
    if (place.complication && fields[0].kind == READINGS_KIND_EMPTY)
    {
        // nothing picked in the Pebble app for its complication, which the wearer can only fix there
        fields[0].kind = READINGS_KIND_UNAVAILABLE;
    }
    bool free_number = count == 0;
    if (free_number)
    {
        // a free number shows a dash, the way an empty reading does
        fields[0] = (Field){.kind = READINGS_KIND_EMPTY, .gauge = -1, .label = "", .name = "", .value = "--"};
        count = 1;
    }

    // a reading the panel cannot show draws its dash dimmed and leaves its picture out, and a free number reads
    // no slot, so it has no picture either
    const GBitmap *picture = NULL;
    bool tint = false;
    if (reason_of(&fields[0]))
    {
        gctx->color_value = gctx->color_subtitle;
    }
    else if (!free_number)
    {
        picture = readings_store_icon(fields[0].slot, &tint);
    }

    // the plugin's picture has no resource id, so it is lent under ICON_LENT for the helpers to place
    icon_lend(picture, tint);
    IconSpec lent = {.res = ICON_LENT};
    const IconSpec *icon = picture ? &lent : NULL;

    if (place.style == READINGS_STYLE_ROWS && count > 1)
    {
        draw_rows(gctx, fields, count);
    }
    else
    {
        draw_big(gctx, fields, count, &place, icon);
    }
    icon_lend(NULL, false);
}

const ModuleDef mod_plugin_def = {
    .label = "PLUGIN",
    .sizes = SZ_1x2 | SZ_2x2 | SZ_1x4 | SZ_2x4,
    .features = FEATURE_READINGS,
    .body = plugin_body,
    .theme_alias = MOD_PLUGIN_1,
};

ReadingsConfig plugin_panels_readings(void)
{
    ReadingsPanels panels;
    readings_panels_read(settings_plugin_panels(), &panels);

    // a panel draws only its first field's icon, so the store keeps none for the slots of the fields after it
    uint16_t mask = 0;
    uint16_t icons = 0;
    for (uint8_t number = 0; number < READINGS_PANELS_MAX; number++)
    {
        const ReadingsPanelPlace *panel = &panels.panel[number];
        if (mosaic_places_module(MOD_PLUGIN_1 + number) && panel->fields)
        {
            mask |= readings_panel_mask(panel);
            icons |= (uint16_t)(1u << panel->first_slot);
        }
    }
    return (ReadingsConfig){.live = true, .mask = mask, .icon_size = GSize(ICON_SIDE, ICON_SIDE),
                            .iconless = (uint16_t)(mask & ~icons)};
}

bool plugin_panels_show_a_moment(void)
{
    for (uint8_t slot = 0; slot < READINGS_FACE_SLOTS; slot++)
    {
        bool with_unit;
        const ReadingSlot *reading = readings_store_slot(slot);
        if (reading && readings_slot_shows(reading, &with_unit) == READING_SHOWS_MOMENT)
        {
            return true;
        }
    }
    return false;
}
