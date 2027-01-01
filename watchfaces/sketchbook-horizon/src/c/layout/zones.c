/**
 * @file zones.c
 * @brief The slots every scene shares: the clock, the date, and the stats row, and where the clock
 * and date move for each layout mode.
 *
 * @ingroup watchface-sketchbook
 */
#include "layout/zones.h"

#include "draw/fonts.h"
#include "layout/chrome.h"
#include "layout/engine.h"
#include "settings_schema.h"
#include "stats/spot_readout.h"
#include "ui/readouts.h"
#include "widgets/widgets.h"

/**
 * @addtogroup watchface-sketchbook
 * @{
 */

// --- Text Slots ---
// the clock sits on the scene's ground or water under the horizon, with the date beneath it
//
// a round screen narrows fastest at the bottom, so the clock is centred in the band between the
// scene and the date rather than sat on either. the temperature comes off this stack entirely and
// onto the scene
#if defined(PBL_ROUND)
#define SLOT_TIME GRect(20, 143, 220, 100)    // clock under the scene (Hand 82)
#define SLOT_TIME_SM GRect(20, 159, 220, 100) // nudged down so the smaller tier keeps the baseline
#define SLOT_DATE GRect(20, 225, 220, 28)     // date under the clock (Hand 22)
#else
#define SLOT_TIME GRect(4, 108, 192, 86)      // clock under the scene (Hand 72)
#define SLOT_TIME_SM GRect(4, 112, 192, 86)   // nudged down so the smaller tier keeps the baseline
#define SLOT_DATE GRect(4, 179, 192, 28)      // date under the clock (Hand 22)
#endif
// the bigger layouts have no room beside the digits and put AM/PM above the colon instead
// the round clock is Hand 82, and at the widest time a marker beside it lands hard against the
// bezel, so there it takes the colon channel like the bigger layouts do
#define MERIDIEM_TOP_ROUND 169  ///< The colon channel, on the round clock's digits

// --- Date Top ---
// the date moves onto the strip but the readouts stay, so the clock only grows into the band the
// date left. same Hand 92 as the big clock, just lower and with less room under it
//
// this and the big clock are the rectangle's alone, since a round screen only ships the standard
// layout
#if !defined(PBL_ROUND)
#define SLOT_TIME_DATETOP GRect(0, 109, 200, 100)     // digits land at y 140..200, 4px clear of the readouts
#define SLOT_TIME_DATETOP_SM GRect(0, 125, 200, 100)
#define MERIDIEM_TOP_DATETOP 140  ///< The colon channel, on this layout's digits

// --- Big Clock ---
// the readouts go entirely and the clock takes everything they leave. same scene underneath
//
// each scene picks the row its clock sits on, since how far down the ground starts is the scene's
// own. the smaller tier sits 16 lower to keep the baseline, and the colon channel is 32 down
//
// full-screen width is the fit budget, not the position: the text centres either way, so the
// extra room only buys headroom against the tier dropping. the widest clock any format makes is
// 190px against 198, so the fallback never fires and the size never changes
#define SLOT_TIME_BIG(y) GRect(0, (y), 200, 100)       // the clock, filling the ground (Hand 92)
#define SLOT_TIME_BIG_SM(y) GRect(0, (y) + 16, 200, 100) // the tier this size never reaches
#define MERIDIEM_TOP_BIG(y) ((y) + 32)  ///< The colon channel, on the big clock's digits

// centred on the screen rather than on what is left of the strip, so it lines up with the clock.
// Hand 18 hangs 5px below its box and the strip is 20 tall, so the box starts above the screen to
// land the lettering on the strip's middle. it spans the clear run between the battery and the
// status glyphs, which is room enough for a long format
#define SLOT_DATE_TOP GRect(34, -2, 132, 20)
#endif

// --- Stats Row, Three Across ---
// the left spot's text starts right of its mark, which is pinned to the bezel. the thermometer is
// the narrowest mark, so its text starts here and a wider mark pushes the text right
#define SLOT_TEMP GRect(19, 204, 47, 26)      // the left spot, right of its mark (Hand 18)
#define SLOT_TEMP_SM GRect(21, 206, 47, 26)

// --- Stats Row, Two or One ---
// fewer spots share the row out evenly: two take a half each either side of x 99.5, and one takes
// the lot. the mark and its text are centred together in their share, so the text's box is the
// share less the mark and its gap on the left
#if !defined(PBL_ROUND)
#define ROW_LEFT 4          ///< The row's left edge, where the thermometer has always sat
#define ROW_RIGHT 195       ///< One past its right edge, 5px in from the bezel
#define ROW_TOP 204         ///< Where a spot's box starts, for the Hand 18 text to sit on STAT_BASELINE
#define ROW_H 26            ///< How tall a spot's box is
#define ROW_FALLBACK_NUDGE 2 ///< How far down and across the Hand 16 box sits, to keep the baseline

// three across, a complication or another reading can run far longer than the readings the boxes
// were sized for, and its mark can be wider, so it keeps to a share of the row with its mark inside
// it. the left share ends where the left box does. the right share runs 2px narrower to the bezel,
// so it starts 2px past the middle one's end, which leaves it room for five characters in Hand 16
// beside a 16px mark, such as 12KMH or PCLDY
#define ROW_MIDDLE_LEFT 70   ///< Where the middle spot's share starts
#define ROW_MIDDLE_RIGHT 132 ///< One past where it ends
#define ROW_RIGHT_LEFT 134   ///< Where the right spot's share starts
#endif

// --- Zone Table ---
// the clock under the scene with the date beneath it and the stats row along the bottom. the
// colours here are placeholders: the layout engine re-sets every one from the live palette before
// the first paint
//
// 82 on the circle rather than 92: at 92 the widest time runs 197px and the glass down there is
// only 172 wide, so the outer digits ran into the bezel
static Zone s_zones[ZONE_COUNT] = {
    [ZONE_TIME]     = {.rect = SLOT_TIME, .font_id = PBL_IF_ROUND_ELSE(FONT_HAND_82, FONT_HAND_72),
                       .align = GTextAlignmentCenter, .color = GColorBlack,
                       // the @beats token is wider than HH:MM and overflows the first tier
                       .font_id_fallback = PBL_IF_ROUND_ELSE(FONT_HAND_72, FONT_HAND_64),
                       .rect_fallback = SLOT_TIME_SM},
    [ZONE_DATE]     = {.rect = SLOT_DATE,  .font_id = FONT_HAND_22, .align = GTextAlignmentCenter, .color = GColorBlack,
                       .font_id_fallback = FONT_HAND_18, .rect_fallback = SLOT_DATE},
    [ZONE_SPOT_1]   = {.rect = SLOT_TEMP,  .font_id = FONT_HAND_18, .align = GTextAlignmentLeft, .color = GColorBlack,
                       .font_id_fallback = FONT_HAND_16, .rect_fallback = SLOT_TEMP_SM},
    [ZONE_SPOT_2]   = {.rect = SLOT_HR,    .font_id = FONT_HAND_18, .align = GTextAlignmentCenter, .color = GColorBlack,
                       .font_id_fallback = FONT_HAND_16, .rect_fallback = SLOT_HR_SM},
    [ZONE_SPOT_3]   = {.rect = SLOT_STEPS, .font_id = FONT_HAND_18, .align = GTextAlignmentRight, .color = GColorBlack,
                       .font_id_fallback = FONT_HAND_16, .rect_fallback = SLOT_STEPS_SM},
};

// where the last layout_zones_apply put the colon channel, and the stats row it laid out with each
// spot's mark. the slots, the readouts, and the marks all read these, so they never disagree
static int16_t s_meridiem_above_top;
static int16_t s_lift;
static SpotRow s_row;
#if !defined(PBL_ROUND)
static SpotIcon s_marks[SPOT_COUNT];
#endif

Zone *layout_zones(void)
{
    return s_zones;
}

#if !defined(PBL_ROUND)
/**
 * @brief Point a spot's slot at a box with its mark on the left, the text aligned in the rest.
 *
 * @param zone The spot's slot.
 * @param left Where the box starts.
 * @param right One past where it ends.
 * @param mark How wide the spot's mark draws.
 * @param align How the text sits in its box.
 */
static void place_after_mark(Zone *zone, int left, int right, int mark, GTextAlignment align)
{
    int x = left + mark + STAT_GLYPH_GAP;
    zone->rect = GRect(x, ROW_TOP, right - x, ROW_H);
    zone->rect_fallback = GRect(x + ROW_FALLBACK_NUDGE, ROW_TOP + ROW_FALLBACK_NUDGE, right - x, ROW_H);
    zone->align = align;
}

/**
 * @brief Lay the stats row out for the spots it shows.
 *
 * Three across keep the boxes the row has always had for the face's own readings, so the default
 * row draws exactly as before. The left spot's text moves right only for a mark wider than the
 * thermometer, and any other pick in the middle or on the right keeps to its share. Two and one
 * share the row out evenly, and none leaves the clock and date where they are.
 */
static void place_row(void)
{
    int marks[SPOT_COUNT];
    for (int index = 0; index < s_row.count; index++)
    {
        s_marks[index] = spot_mark(s_row.pick[index]);
        marks[index] = widgets_mark_width(spot_mark_resource(s_marks[index]));
    }

    if (s_row.count == SPOT_COUNT)
    {
        // the left spot's box keeps its right edge and starts a gap past its mark
        GRect temp = SLOT_TEMP;
        int right = temp.origin.x + temp.size.w;
        int x = STAT_TEMP_GLYPH_X + marks[0] + STAT_GLYPH_GAP;
        x = x > temp.origin.x ? x : temp.origin.x;

        s_zones[ZONE_SPOT_1].rect = GRect(x, temp.origin.y, right - x, temp.size.h);
        s_zones[ZONE_SPOT_1].rect_fallback = GRect(x + ROW_FALLBACK_NUDGE, temp.origin.y + ROW_FALLBACK_NUDGE,
            right - x, temp.size.h);
        s_zones[ZONE_SPOT_1].align = GTextAlignmentLeft;

        // the row's own readings keep the boxes they always had, and any other pick keeps to its share
        if (!spot_pick_keeps_box(s_row.pick[1]))
        {
            place_after_mark(&s_zones[ZONE_SPOT_2], ROW_MIDDLE_LEFT, ROW_MIDDLE_RIGHT, marks[1], GTextAlignmentCenter);
        }
        else
        {
            s_zones[ZONE_SPOT_2].rect = SLOT_HR;
            s_zones[ZONE_SPOT_2].rect_fallback = SLOT_HR_SM;
            s_zones[ZONE_SPOT_2].align = GTextAlignmentCenter;
        }

        if (!spot_pick_keeps_box(s_row.pick[2]))
        {
            place_after_mark(&s_zones[ZONE_SPOT_3], ROW_RIGHT_LEFT, ROW_RIGHT, marks[2], GTextAlignmentRight);
        }
        else
        {
            s_zones[ZONE_SPOT_3].rect = SLOT_STEPS;
            s_zones[ZONE_SPOT_3].rect_fallback = SLOT_STEPS_SM;
            s_zones[ZONE_SPOT_3].align = GTextAlignmentRight;
        }
    }
    else if (s_row.count == 2)
    {
        // the two halves meet at x 99.5, the row's own middle
        int middle = (ROW_LEFT + ROW_RIGHT) / 2;
        place_after_mark(&s_zones[ZONE_SPOT_1], ROW_LEFT, middle, marks[0], GTextAlignmentCenter);
        place_after_mark(&s_zones[ZONE_SPOT_2], middle + 1, ROW_RIGHT, marks[1], GTextAlignmentCenter);
    }
    else if (s_row.count == 1)
    {
        place_after_mark(&s_zones[ZONE_SPOT_1], ROW_LEFT, ROW_RIGHT, marks[0], GTextAlignmentCenter);
    }
}
#endif

void layout_zones_apply(int16_t clock_only_y)
{
    spots_row_now(&s_row);

#if defined(PBL_ROUND)
    (void)clock_only_y;
    s_meridiem_above_top = MERIDIEM_TOP_ROUND;

    // the clock is the one slot a Quick View card moves, so it goes back to where it sits first
    s_zones[ZONE_TIME].rect = SLOT_TIME;
    s_zones[ZONE_TIME].rect_fallback = SLOT_TIME_SM;
#else
    uint8_t layout = sketchbook_layout();

    // both date-up layouts share a date: on the strip, small, centred
    if (layout != LAYOUT_STANDARD)
    {
        s_zones[ZONE_DATE].rect = SLOT_DATE_TOP;
        s_zones[ZONE_DATE].font_id = FONT_HAND_18;
        s_zones[ZONE_DATE].rect_fallback = SLOT_DATE_TOP;
        s_zones[ZONE_DATE].font_id_fallback = FONT_HAND_16;
    }
    else
    {
        s_zones[ZONE_DATE].rect = SLOT_DATE;
        s_zones[ZONE_DATE].font_id = FONT_HAND_22;
        s_zones[ZONE_DATE].rect_fallback = SLOT_DATE;
        s_zones[ZONE_DATE].font_id_fallback = FONT_HAND_18;
    }

    place_row();

    // the clock is what actually differs: same Hand 92 for both roomier layouts, sitting higher
    // when the readouts are still under it
    s_meridiem_above_top = MERIDIEM_TOP_DATETOP;
    if (layout == LAYOUT_BIG_CLOCK)
    {
        s_meridiem_above_top = MERIDIEM_TOP_BIG(clock_only_y);
        s_zones[ZONE_TIME].rect = SLOT_TIME_BIG(clock_only_y);
        s_zones[ZONE_TIME].rect_fallback = SLOT_TIME_BIG_SM(clock_only_y);
        s_zones[ZONE_TIME].font_id = FONT_HAND_92;
        s_zones[ZONE_TIME].font_id_fallback = FONT_HAND_72;
    }
    else if (layout == LAYOUT_DATE_TOP)
    {
        s_zones[ZONE_TIME].rect = SLOT_TIME_DATETOP;
        s_zones[ZONE_TIME].rect_fallback = SLOT_TIME_DATETOP_SM;
        s_zones[ZONE_TIME].font_id = FONT_HAND_92;
        s_zones[ZONE_TIME].font_id_fallback = FONT_HAND_72;
    }
    else
    {
        s_zones[ZONE_TIME].rect = SLOT_TIME;
        s_zones[ZONE_TIME].rect_fallback = SLOT_TIME_SM;
        s_zones[ZONE_TIME].font_id = FONT_HAND_72;
        s_zones[ZONE_TIME].font_id_fallback = FONT_HAND_64;
    }
#endif
}

int16_t layout_meridiem_above_top(void)
{
    return s_meridiem_above_top;
}

int16_t layout_meridiem_beside_top(void)
{
    return LAYOUT_MERIDIEM_BESIDE_TOP - s_lift;
}

// each font's size, which is also how far below the top of its box Patrick Hand sets its digits
// and capitals down on their line
static const uint8_t s_hand_size[FONT_COUNT] = {
    [FONT_HAND_92] = 92, [FONT_HAND_82] = 82, [FONT_HAND_72] = 72, [FONT_HAND_64] = 64,
    [FONT_HAND_22] = 22, [FONT_HAND_18] = 18, [FONT_HAND_16] = 16,
};

/**
 * @brief One past the lowest row a slot's text inks, in the box the engine's fit picks for it.
 *
 * The fit takes the first box the text clears by 2 pixels and the fallback otherwise, the same test
 * the engine runs, and these slots have no third box.
 *
 * @param zone The slot.
 * @param text What it shows now.
 * @return The row.
 */
static int16_t ink_bottom(const Zone *zone, const char *text)
{
    GSize size = graphics_text_layout_get_content_size(text, fonts_get(zone->font_id), GRect(0, 0, 1000, 100),
        GTextOverflowModeTrailingEllipsis, zone->align);
    bool fits = size.w <= zone->rect.size.w - 2 || zone->rect_fallback.size.w == 0;

    GRect rect = fits ? zone->rect : zone->rect_fallback;
    FontId font = fits ? zone->font_id : zone->font_id_fallback;
    return rect.origin.y + s_hand_size[font];
}

/** @brief Whether the date sits under the clock and moves with it, which is the rectangle's Balanced layout. */
static bool date_moves(void)
{
    return PBL_IF_ROUND_ELSE(false, sketchbook_layout() == LAYOUT_STANDARD);
}

int16_t layout_quick_view_lowest(void)
{
    char text[24];
    readout_time(text, sizeof(text));
    int16_t lowest = ink_bottom(&s_zones[ZONE_TIME], text);

    if (date_moves())
    {
        readout_date(text, sizeof(text));
        int16_t date = ink_bottom(&s_zones[ZONE_DATE], text);
        lowest = date > lowest ? date : lowest;
    }

    return lowest;
}

/** @brief Move a slot's boxes up. */
static void lift_zone(Zone *zone, int16_t lift)
{
    zone->rect.origin.y -= lift;
    zone->rect_fallback.origin.y -= lift;
}

void layout_zones_lift(int16_t lift)
{
    s_lift = lift;
    if (lift == 0)
    {
        return;
    }

    lift_zone(&s_zones[ZONE_TIME], lift);
    s_meridiem_above_top -= lift;

    if (date_moves())
    {
        lift_zone(&s_zones[ZONE_DATE], lift);
    }

    // a round screen has no row down here. its one spot is written into the scene, which moves whole
#if !defined(PBL_ROUND)
    for (int index = 0; index < s_row.count; index++)
    {
        lift_zone(&s_zones[ZONE_SPOT_1 + index], lift);
    }
#endif
}

int16_t layout_lift(void)
{
    return s_lift;
}

const SpotRow *layout_spot_row(void)
{
    return &s_row;
}

bool layout_row_stale(void)
{
#if defined(PBL_ROUND)
    // the round spot sits in the scene, which sizes its holder on every paint
    return false;
#else
    SpotRow now;
    spots_row_now(&now);
    if (now.count != s_row.count)
    {
        return true;
    }

    for (int index = 0; index < now.count; index++)
    {
        if (now.spot[index] != s_row.spot[index] || now.pick[index] != s_row.pick[index] ||
            spot_mark(now.pick[index]) != s_marks[index])
        {
            return true;
        }
    }

    return false;
#endif
}

#if !defined(PBL_ROUND)
SpotIcon layout_spot_mark(uint8_t index)
{
    return index < s_row.count ? s_marks[index] : SPOT_ICON_PLUGIN;
}

void layout_spot_text(uint8_t index, char *out, size_t n)
{
    if (index >= s_row.count)
    {
        snprintf(out, n, "--");
        return;
    }

    spot_write(s_row.pick[index], spot_tight(s_row.count, false), &s_zones[ZONE_SPOT_1 + index], out, n);
}
#endif

/** @} */
