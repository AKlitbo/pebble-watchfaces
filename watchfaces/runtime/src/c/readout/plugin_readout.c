/**
 * @file plugin_readout.c
 * @brief A Plugin panel's first field in a slot, read through the framework and fitted with the face's fonts.
 *
 * @ingroup watchface-vscode
 */
#include "readout/plugin_readout.h"

#include "io/stores/readings_store.h"
#include "readout/plugin_text.h"
#include "text/cstring_fit.h"
#include "ui/fonts.h"
#include "ui/readings_fields.h"

/**
 * @addtogroup watchface-vscode
 * @{
 */

/** @brief A panel pick's record and its first field. */
typedef struct
{
    ReadingsPanelPlace place;
    ReadingsField field[READINGS_PANEL_FIELDS_MAX];
    int count;  ///< 1 for a placed panel, 0 for one the settings page placed nothing on
} PluginPick;

/** @brief Reads a panel pick's record and the one field a slot has room for. */
static void read_pick(uint8_t pick, PluginPick *out)
{
    out->count = readings_panel_fields(plugin_pick_number(pick), PLUGIN_PICK_ROOM, &out->place, out->field);
}

/** @brief How wide a text draws in a font on one line. */
static int text_width(const char *text, GFont font, GTextAlignment align)
{
    GSize size = graphics_text_layout_get_content_size(text, font, GRect(0, 0, 1000, 100),
        GTextOverflowModeTrailingEllipsis, align);

    return size.w;
}

/**
 * @brief Whether a text fits a slot's zone at any of its fonts, by the rule the engine picks a font with, so
 * a value that fits here is never cut short with an ellipsis.
 */
static bool zone_fits(const char *text, const void *context)
{
    const Zone *zone = context;
    const FontId fonts[] = {zone->font_id, zone->font_id_fallback, zone->font_id_fallback2, zone->font_id_fallback3};
    const GRect rects[] = {zone->rect, zone->rect_fallback, zone->rect_fallback2, zone->rect_fallback3};

    for (size_t tier = 0; tier < ARRAY_LENGTH(fonts); tier++)
    {
        // a zero-sized rect ends the tiers, and the main one always counts
        if (tier > 0 && (rects[tier].size.w == 0 || rects[tier].size.h == 0))
        {
            break;
        }

        // the engine keeps the same 2px spare against each tier's width
        if (text_width(text, fonts_get(fonts[tier]), zone->align) <= rects[tier].size.w - 2)
        {
            return true;
        }
    }

    return false;
}

void plugin_readout_write(uint8_t pick, const Zone *zone, ReadoutForm form, char *out, size_t n)
{
    PluginPick read;
    read_pick(pick, &read);

    if (read.count == 0)
    {
        snprintf(out, n, "--");
        return;
    }

    // a desktop that keeps its own values tight joins a plugin's unit straight on too
    bool tight = form == READOUT_FORM_CODE || form == READOUT_FORM_WORD || form == READOUT_FORM_VARIABLE;
    plugin_text_value(read.field[0].value, read.field[0].unit, tight, zone_fits, zone, out, n);
}

/** @brief A label's font and how wide its box is, for the fit test. */
typedef struct
{
    GFont font;
    int width;
} LabelBox;

/**
 * @brief How wide a space draws in a font, the gap a Custom label keeps before its value. The measure leaves a
 * space at either end of a text out, so it is taken between two letters.
 */
static int space_width(GFont font)
{
    return text_width("n n", font, GTextAlignmentLeft) - text_width("nn", font, GTextAlignmentLeft);
}

/** @brief Whether a label fits its box on one line. */
static bool box_fits(const char *text, const void *context)
{
    const LabelBox *box = context;

    return text_width(text, box->font, GTextAlignmentLeft) <= box->width;
}

void plugin_readout_label(uint8_t pick, ReadoutForm form, GFont font, GRect box, char *out, size_t n)
{
    PluginPick read;
    read_pick(pick, &read);

    // the store owns the words, and they hold until its next strip, which lands between paints. a panel the
    // settings page placed nothing on has no field, and takes the plain words
    bool own = read.count > 0 && plugin_text_is_own(read.place.header, read.field[0].name);
    const char *words = read.count > 0 ? plugin_text_words(read.field[0].label, read.field[0].name, own)
                                       : plugin_text_words(NULL, NULL, false);

    switch (form)
    {
        case READOUT_FORM_CODE:
            plugin_text_code(words, out, n);
            break;
        case READOUT_FORM_WORD:
            plugin_text_word(words, own, out, n);
            break;
        case READOUT_FORM_VARIABLE:
            plugin_text_variable(words, own, out, n);
            break;
        case READOUT_FORM_TITLE:
            plugin_text_title(words, own, out, n);
            break;
        case READOUT_FORM_GLYPH:
        default:
            cstring_fit_whole(out, words, n);
            break;
    }

    // a code or a variable fits as the face's own do, and a title or a long word is cut to the box
    if (!own)
    {
        LabelBox fit = {.font = font, .width = box.size.w};
        plugin_text_cut(out, box_fits, &fit);
        return;
    }

    // a Custom label beside its value keeps a space's gap before it, as the face's own labels do, and a
    // variable keeps its colon. a title sits over its value, so it takes the whole box
    bool beside = form != READOUT_FORM_TITLE;
    LabelBox fit = {.font = font, .width = box.size.w - (beside ? space_width(font) : 0)};
    plugin_text_cut_keeping(out, form == READOUT_FORM_VARIABLE ? 1 : 0, box_fits, &fit);
}

const GBitmap *plugin_readout_icon(uint8_t pick, bool *tint)
{
    PluginPick read;
    read_pick(pick, &read);

    return read.count > 0 ? readings_store_icon(read.field[0].slot, tint) : NULL;
}

/** @} */
