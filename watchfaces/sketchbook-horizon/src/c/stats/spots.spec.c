/**
 * @file spots.spec.c
 * @brief Host tests for the choices the stats row makes from the picks.
 *
 * The pick a spot reads is worth pinning first, since a save from before the spots existed has to
 * draw the same row: the third spot turns Steps into the distance Tracks Readout named, and the
 * Pebble Round 2 reads Heart Rate as Temperature. Then which spots show and the mask, since a spot
 * that shows with no room or a complication the mask leaves out draws a dash for good, and one the
 * mask keeps for nothing wakes the watch and can ask the wearer for a permission. Then the mark a
 * complication draws, matched on its category before its words, and the order the value fit gives
 * things up in, since a value that lost its digits before its unit would read as another number.
 *
 * The readings from Conditions on come from the framework's readouts. The specs pin the health totals
 * a shown one has the store read, and that every form the framework writes draws in the hand fonts
 * once it is in capitals. Those fonts are cut to
 * [A-Z0-9 .:/%°'+,-], so a lowercase letter or any other character draws as a box on the watch.
 *
 * The fit test here counts every character as 6 pixels against a room it is handed, which stands in
 * for the watch's fonts.
 *
 * Run from the unit's folder with `make spec`, which passes the framework's Unity.
 */
#include "unity.h"

#include "stats/spots.h"
#include "system/settings/setting_values.h"

#include "clock/clock_format.h"
#include "clock/duration.h"
#include "text/text_case.h"
#include "units/wind.h"
#include "weather/weather_text.h"
#include "weather/wx_cond.g.h"
#include "weather/wx_label.h"

#include <string.h>

void setUp(void) {}

void tearDown(void) {}

/** @brief Every character is 6 pixels wide, and the context is the room in pixels. */
static bool fits_room(const char *text, const void *context)
{
    int room = *(const int *)context;

    return (int)strlen(text) * 6 <= room;
}

/**
 * @brief Whether every character of a text is one the hand fonts draw, the set their characterRegex
 * in pebble.appinfo.json keeps. A degree sign is two bytes in UTF-8.
 */
static bool draws_in_hand(const char *text)
{
    static const char *const kept = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 .:/%'+,-";

    for (const unsigned char *at = (const unsigned char *)text; *at; at++)
    {
        if (at[0] == 0xC2 && at[1] == 0xB0)
        {
            at++;
            continue;
        }

        if (!strchr(kept, *at))
        {
            return false;
        }
    }

    return true;
}

/** @brief A row of the picks given on a Pebble Time 2 that can read a heart rate, with the row on. */
static SpotRow row_of(SpotPick first, SpotPick second, SpotPick third)
{
    SpotPick picks[SPOT_COUNT] = {first, second, third};
    SpotRow row;
    spots_row(picks, true, false, true, &row);

    return row;
}

/** @brief A slot with the category, property, and kind given, and nothing else. */
static ReadingSlot slot_of(uint8_t kind, const char *name, const char *label)
{
    ReadingSlot slot;
    memset(&slot, 0, sizeof(slot));
    slot.kind = kind;
    strcpy(slot.name, name);
    strcpy(slot.label, label);

    return slot;
}

/** @brief A Tracks Readout on miles from before the spots shows the third spot as miles, with nothing sent from the phone. */
void test_spot_pick_read_folds_miles_into_the_third_spot(void)
{
    SpotPick result = spot_pick_read(SPOT_STEPS, 2, STEPS_MODE_MILES, false);

    TEST_ASSERT_EQUAL_INT(SPOT_DISTANCE_MILES, result);
}

/** @brief A Tracks Readout on kilometres shows the third spot as kilometres. */
void test_spot_pick_read_folds_kilometres_into_the_third_spot(void)
{
    SpotPick result = spot_pick_read(SPOT_STEPS, 2, STEPS_MODE_KM, false);

    TEST_ASSERT_EQUAL_INT(SPOT_DISTANCE_KILOMETRES, result);
}

/** @brief Only the third spot carries Tracks Readout, so Steps picked in the first spot stays steps beside it. */
void test_spot_pick_read_keeps_steps_in_another_spot(void)
{
    SpotPick result = spot_pick_read(SPOT_STEPS, 0, STEPS_MODE_MILES, false);

    TEST_ASSERT_EQUAL_INT(SPOT_STEPS, result);
}

/** @brief The fold only turns Steps, so a complication picked in the third spot stays one. */
void test_spot_pick_read_leaves_another_pick_in_the_third_spot(void)
{
    SpotPick result = spot_pick_read(SPOT_COMPLICATION_2, 2, STEPS_MODE_KM, false);

    TEST_ASSERT_EQUAL_INT(SPOT_COMPLICATION_2, result);
}

/** @brief The Pebble Round 2 has no sensor, so a Heart Rate picked on another watch reads as Temperature there. */
void test_spot_pick_read_reads_heart_rate_as_temperature_on_round(void)
{
    SpotPick result = spot_pick_read(SPOT_HEART_RATE, 0, STEPS_MODE_STEPS, true);

    TEST_ASSERT_EQUAL_INT(SPOT_TEMPERATURE, result);
}

/** @brief A number past the list reads as Nothing rather than an index off the end of it. */
void test_spot_pick_read_reads_a_number_past_the_list_as_nothing(void)
{
    SpotPick result = spot_pick_read(SPOT_PICK_COUNT, 1, STEPS_MODE_STEPS, false);

    TEST_ASSERT_EQUAL_INT(SPOT_NOTHING, result);
}

/** @brief The default row keeps all three spots in order, which the pre-rendered pictures show. */
void test_spots_row_keeps_the_default_three(void)
{
    SpotPick picks[SPOT_COUNT] = {SPOT_TEMPERATURE, SPOT_HEART_RATE, SPOT_STEPS};
    SpotRow row;

    spots_row(picks, true, false, true, &row);

    TEST_ASSERT_EQUAL_INT(3, row.count);
    TEST_ASSERT_EQUAL_INT(SPOT_HEART_RATE, row.pick[1]);
}

/** @brief A watch that cannot read a heart rate drops that spot and keeps the other two in order, as the row did before the picks. */
void test_spots_row_drops_heart_rate_without_a_sensor(void)
{
    SpotPick picks[SPOT_COUNT] = {SPOT_TEMPERATURE, SPOT_HEART_RATE, SPOT_STEPS};
    SpotRow row;

    spots_row(picks, true, false, false, &row);

    TEST_ASSERT_EQUAL_INT(2, row.count);
    TEST_ASSERT_EQUAL_INT(0, row.spot[0]);
    TEST_ASSERT_EQUAL_INT(2, row.spot[1]);
}

/** @brief A lone spot left after two Nothings is the whole row, and knows which spot it is. */
void test_spots_row_keeps_one_spot_among_nothings(void)
{
    SpotPick picks[SPOT_COUNT] = {SPOT_NOTHING, SPOT_COMPLICATION_3, SPOT_NOTHING};
    SpotRow row;

    spots_row(picks, true, false, true, &row);

    TEST_ASSERT_EQUAL_INT(1, row.count);
    TEST_ASSERT_EQUAL_INT(1, row.spot[0]);
}

/** @brief Clock Only drops the row, so no spot shows and no complication is kept for it. */
void test_spots_row_is_empty_for_clock_only(void)
{
    SpotPick picks[SPOT_COUNT] = {SPOT_COMPLICATION_1, SPOT_HEART_RATE, SPOT_STEPS};
    SpotRow row;

    spots_row(picks, false, false, true, &row);

    TEST_ASSERT_EQUAL_INT(0, row.count);
}

/** @brief The round screen shows only the first spot, so the others' complications never wake the watch. */
void test_spots_row_shows_only_the_first_spot_on_round(void)
{
    SpotPick picks[SPOT_COUNT] = {SPOT_COMPLICATION_1, SPOT_COMPLICATION_2, SPOT_COMPLICATION_3};
    SpotRow row;

    spots_row(picks, true, true, false, &row);
    uint16_t result = spots_mask(&row);

    TEST_ASSERT_EQUAL_HEX16(0x0001, result);
}

/** @brief Each shown complication sets its own bit, so the phone subscribes to those and no others. */
void test_spots_mask_sets_a_bit_for_each_shown_complication(void)
{
    SpotPick picks[SPOT_COUNT] = {SPOT_COMPLICATION_1, SPOT_TEMPERATURE, SPOT_COMPLICATION_5};
    SpotRow row;
    spots_row(picks, true, false, true, &row);

    uint16_t result = spots_mask(&row);

    TEST_ASSERT_EQUAL_HEX16(0x0011, result);
}

/** @brief The default picks read no complication, so a fresh watch asks the phone for nothing. */
void test_spots_mask_is_empty_for_the_default_row(void)
{
    SpotPick picks[SPOT_COUNT] = {SPOT_TEMPERATURE, SPOT_HEART_RATE, SPOT_STEPS};
    SpotRow row;
    spots_row(picks, true, false, true, &row);

    uint16_t result = spots_mask(&row);

    TEST_ASSERT_EQUAL_HEX16(0x0000, result);
}

/** @brief A round scene carrying the temperature reads nothing from the health store, so steps landing never repaint it. */
void test_spots_read_health_is_false_for_a_temperature(void)
{
    SpotPick picks[SPOT_COUNT] = {SPOT_TEMPERATURE, SPOT_STEPS, SPOT_STEPS};
    SpotRow row;
    spots_row(picks, true, true, false, &row);

    bool result = spots_read_health(&row);

    TEST_ASSERT_FALSE(result);
}

/** @brief A distance reads the health store, so a walk moves the spot along. */
void test_spots_read_health_is_true_for_a_distance(void)
{
    SpotPick picks[SPOT_COUNT] = {SPOT_DISTANCE_KILOMETRES, SPOT_NOTHING, SPOT_NOTHING};
    SpotRow row;
    spots_row(picks, true, true, false, &row);

    bool result = spots_read_health(&row);

    TEST_ASSERT_TRUE(result);
}

/** @brief A row without Heart Rate says so, so a workout's stream of readings never repaints the scene for nothing. */
void test_spots_show_heart_rate_is_false_without_the_pick(void)
{
    SpotPick picks[SPOT_COUNT] = {SPOT_TEMPERATURE, SPOT_COMPLICATION_1, SPOT_STEPS};
    SpotRow row;
    spots_row(picks, true, false, true, &row);

    bool result = spots_show_heart_rate(&row);

    TEST_ASSERT_FALSE(result);
}

/** @brief The phone's category wins over its property, so the Phone plugin's battery gets the battery. */
void test_spot_icon_reads_phone_as_the_battery(void)
{
    SpotIcon result = spot_icon("PHONE", "BATTERY LEVEL", READINGS_KIND_NUMBER);

    TEST_ASSERT_EQUAL_INT(SPOT_ICON_BATTERY, result);
}

/** @brief A weather temperature takes the thermometer the row already has, rather than the cloud. */
void test_spot_icon_reads_a_weather_temperature_as_the_thermometer(void)
{
    SpotIcon result = spot_icon("WEATHER", "TEMPERATURE", READINGS_KIND_NUMBER);

    TEST_ASSERT_EQUAL_INT(SPOT_ICON_THERMOMETER, result);
}

/** @brief Any other weather property takes the weather mark. */
void test_spot_icon_reads_other_weather_as_the_weather_mark(void)
{
    SpotIcon result = spot_icon("WEATHER", "PRESSURE", READINGS_KIND_NUMBER);

    TEST_ASSERT_EQUAL_INT(SPOT_ICON_WEATHER, result);
}

/** @brief A song's TITLE says nothing on its own, so the music category is what gives it the note. */
void test_spot_icon_reads_music_by_its_category(void)
{
    SpotIcon result = spot_icon("MUSIC", "TITLE", READINGS_KIND_TEXT);

    TEST_ASSERT_EQUAL_INT(SPOT_ICON_MUSIC, result);
}

/** @brief A stock's price takes the finance mark from its category. */
void test_spot_icon_reads_finance_by_its_category(void)
{
    SpotIcon result = spot_icon("FINANCE", "PRICE", READINGS_KIND_TEXT);

    TEST_ASSERT_EQUAL_INT(SPOT_ICON_FINANCE, result);
}

/** @brief An event's name is still a calendar reading, since its category says so. */
void test_spot_icon_reads_calendar_by_its_category(void)
{
    SpotIcon result = spot_icon("CALENDAR", "NAME", READINGS_KIND_TEXT);

    TEST_ASSERT_EQUAL_INT(SPOT_ICON_CALENDAR, result);
}

/** @brief Another plugin's category falls back to the property's words, so a home plugin's humidity gets the weather mark. */
void test_spot_icon_falls_back_to_the_label_words(void)
{
    SpotIcon result = spot_icon("HOME", "HUMIDITY", READINGS_KIND_NUMBER);

    TEST_ASSERT_EQUAL_INT(SPOT_ICON_WEATHER, result);
}

/** @brief A key matches the start of a word only, so a TREND is not read as an event's end. */
void test_spot_icon_matches_a_word_start_only(void)
{
    SpotIcon result = spot_icon("HOME", "TREND", READINGS_KIND_TEXT);

    TEST_ASSERT_EQUAL_INT(SPOT_ICON_PLUGIN, result);
}

/** @brief A timestamp from a plugin the face does not know reads as a calendar mark. */
void test_spot_icon_reads_an_unknown_timestamp_as_the_calendar(void)
{
    SpotIcon result = spot_icon("MOON", "NEXT FULL", READINGS_KIND_TIMESTAMP);

    TEST_ASSERT_EQUAL_INT(SPOT_ICON_CALENDAR, result);
}

/** @brief A category that only starts with a known one is another plugin's, so it does not take that mark. */
void test_spot_icon_matches_a_category_whole(void)
{
    SpotIcon result = spot_icon("PHONES", "NAME", READINGS_KIND_TEXT);

    TEST_ASSERT_EQUAL_INT(SPOT_ICON_PLUGIN, result);
}

/** @brief A complication with no slot yet takes the generic mark rather than a blank space. */
void test_spot_pick_icon_gives_the_generic_mark_with_no_slot(void)
{
    SpotIcon result = spot_pick_icon(SPOT_COMPLICATION_1, NULL);

    TEST_ASSERT_EQUAL_INT(SPOT_ICON_PLUGIN, result);
}

/** @brief A distance spot keeps the tracks the steps have, as Tracks Readout did. */
void test_spot_pick_icon_gives_a_distance_the_tracks(void)
{
    SpotIcon result = spot_pick_icon(SPOT_DISTANCE_MILES, NULL);

    TEST_ASSERT_EQUAL_INT(SPOT_ICON_FEET, result);
}

/** @brief A complication with nothing picked in the Pebble app says so, since only the Pebble app can fill it. */
void test_spot_reason_says_unassigned_for_nothing_picked(void)
{
    ReadingSlot slot = slot_of(READINGS_KIND_EMPTY, "", "");

    const char *result = spot_reason(&slot);

    TEST_ASSERT_EQUAL_STRING("UNASSIGNED", result);
}

/** @brief A pick whose source has not answered yet keeps its names and shows a dash, not UNASSIGNED, for the few seconds until it does. */
void test_spot_reason_gives_a_dash_while_a_pick_waits_on_its_source(void)
{
    ReadingSlot slot = slot_of(READINGS_KIND_EMPTY, "WEATHER", "TEMPERATURE");

    const char *result = spot_reason(&slot);

    TEST_ASSERT_NULL(result);
}

/** @brief A pick waiting on a permission says WAITING, so the wearer knows to look in the Pebble app. */
void test_spot_reason_says_waiting_for_a_permission(void)
{
    ReadingSlot slot = slot_of(READINGS_KIND_WAITING, "CALENDAR", "STARTS AT");

    const char *result = spot_reason(&slot);

    TEST_ASSERT_EQUAL_STRING("WAITING", result);
}

/** @brief A value and its unit that fit together keep both, with a space between, so 1008 hPa reads as written. */
void test_spot_fit_value_keeps_the_unit_while_both_fit(void)
{
    int room = 60;
    char out[24];

    spot_fit_value("1008", "hPa", fits_room, &room, out, sizeof(out));

    TEST_ASSERT_EQUAL_STRING("1008 hPa", out);
}

/** @brief A percent joins straight on, so a battery reads 74% the way the face writes its own. */
void test_spot_fit_value_joins_a_percent(void)
{
    int room = 60;
    char out[24];

    spot_fit_value("74", "%", fits_room, &room, out, sizeof(out));

    TEST_ASSERT_EQUAL_STRING("74%", out);
}

/** @brief A degree sign joins straight on too, so a temperature reads 21°C. */
void test_spot_fit_value_joins_a_degree_sign(void)
{
    int room = 60;
    char out[24];

    spot_fit_value("21", "\xC2\xB0" "C", fits_room, &room, out, sizeof(out));

    TEST_ASSERT_EQUAL_STRING("21\xC2\xB0" "C", out);
}

/** @brief Any other one letter unit takes a space, so 12 h does not read as a word. */
void test_spot_fit_value_spaces_a_letter_unit(void)
{
    int room = 60;
    char out[24];

    spot_fit_value("12", "h", fits_room, &room, out, sizeof(out));

    TEST_ASSERT_EQUAL_STRING("12 h", out);
}

/** @brief The unit goes before any digit does, so a long number keeps every digit it can. */
void test_spot_fit_value_drops_the_unit_before_the_value(void)
{
    int room = 36;
    char out[24];

    spot_fit_value("1008.4", "hPa", fits_room, &room, out, sizeof(out));

    TEST_ASSERT_EQUAL_STRING("1008.4", out);
}

/** @brief A value too long on its own keeps its start and ends in three full stops, since the fonts hold no ellipsis. */
void test_spot_fit_value_cuts_a_long_value_with_dots(void)
{
    int room = 48;
    char out[24];

    spot_fit_value("BOHEMIAN RHAPSODY", NULL, fits_room, &room, out, sizeof(out));

    TEST_ASSERT_EQUAL_STRING("BOHEM...", out);
}

/** @brief A cut never leaves a space before its dots, where the text would wrap and hide them on a second line. */
void test_spot_fit_value_drops_a_space_before_the_dots(void)
{
    int room = 54;
    char out[24];

    spot_fit_value("UNDER PRESSURE", NULL, fits_room, &room, out, sizeof(out));

    TEST_ASSERT_EQUAL_STRING("UNDER...", out);
}

/** @brief A cut that lands after a decimal point leaves the point out, so a price reads 254... rather than four dots. */
void test_spot_fit_value_drops_a_point_before_the_dots(void)
{
    int room = 36;
    char out[24];

    spot_fit_value("254.105", "USD", fits_room, &room, out, sizeof(out));

    TEST_ASSERT_EQUAL_STRING("254...", out);
}

/** @brief A cut never splits a character that takes two bytes, since half of one draws as a box. */
void test_spot_fit_value_never_splits_a_character(void)
{
    int room = 42;
    char out[24];

    // é is two bytes, so the byte count runs one ahead of the characters
    spot_fit_value("CAF\xC3\xA9 NOIR", NULL, fits_room, &room, out, sizeof(out));

    TEST_ASSERT_EQUAL_STRING("CAF...", out);
}

/** @brief A room too small for anything still shows the first character with its dots, rather than nothing at all. */
void test_spot_fit_value_keeps_one_character(void)
{
    int room = 6;
    char out[24];

    spot_fit_value("PLAYING", NULL, fits_room, &room, out, sizeof(out));

    TEST_ASSERT_EQUAL_STRING("P...", out);
}

/** @brief A Sleep spot counts as a health reading, so a new night's total repaints it and the round screen starts the store for it. */
void test_spots_read_health_is_true_for_sleep(void)
{
    SpotRow row = row_of(SPOT_SLEEP, SPOT_NOTHING, SPOT_NOTHING);

    bool result = spots_read_health(&row);

    TEST_ASSERT_TRUE(result);
}

/** @brief The store reads the totals the shown spots need, each its own flash read a minute. */
void test_spots_health_reads_names_each_total_shown(void)
{
    SpotRow row = row_of(SPOT_CALORIES, SPOT_TEMPERATURE, SPOT_ACTIVE_MINUTES);

    uint8_t result = spots_health_reads(&row);

    TEST_ASSERT_EQUAL_UINT8(SPOT_HEALTH_CALORIES | SPOT_HEALTH_ACTIVE, result);
}

/** @brief A Sleep pick under Clock Only shows nowhere, so the watch never spends a flash read a minute on it. */
void test_spots_health_reads_leaves_out_a_spot_not_shown(void)
{
    SpotPick picks[SPOT_COUNT] = {SPOT_SLEEP, SPOT_CALORIES, SPOT_ACTIVE_MINUTES};
    SpotRow row;
    spots_row(picks, false, false, true, &row);

    uint8_t result = spots_health_reads(&row);

    TEST_ASSERT_EQUAL_UINT8(0, result);
}

/** @brief Every wind unit in both forms draws in the hand fonts once in capitals. */
void test_every_wind_form_draws_in_hand(void)
{
    char out[16];
    bool result = true;

    for (int unit = 0; unit < WIND_UNIT_COUNT; unit++)
    {
        for (int tight = 0; tight < 2; tight++)
        {
            wind_format(out, sizeof(out), 108, (WindUnit)unit, tight);
            text_to_upper(out);
            result = result && draws_in_hand(out);
        }
    }

    TEST_ASSERT_TRUE(result);
}

/** @brief A sleep or active time of ten hours draws in both forms, the longest either writes. */
void test_every_duration_form_draws_in_hand(void)
{
    char tight[16];
    char full[16];
    duration_reading(tight, sizeof(tight), 10 * 60 + 45, true);
    duration_reading(full, sizeof(full), 10 * 60 + 45, false);

    text_to_upper(tight);
    text_to_upper(full);

    TEST_ASSERT_TRUE(draws_in_hand(tight) && draws_in_hand(full));
}

/** @brief A high and low both below zero draws, minus signs and slash and all. */
void test_a_high_and_low_below_zero_draws_in_hand(void)
{
    char out[16];
    weather_high_low_text(out, sizeof(out), -3, -11);

    text_to_upper(out);

    TEST_ASSERT_TRUE(draws_in_hand(out));
}

/** @brief A feels like or dew point below zero in Fahrenheit draws, letter and all. */
void test_a_temperature_with_its_letter_draws_in_hand(void)
{
    char out[16];
    weather_temp_text(out, sizeof(out), -12, 'F');

    text_to_upper(out);

    TEST_ASSERT_TRUE(draws_in_hand(out));
}

/** @brief A sunrise, a sunset, or an alarm draws with its colon, which the fonts gained for the clock times. */
void test_a_time_of_day_draws_in_hand(void)
{
    char out[16];
    clock_format_minutes(out, sizeof(out), 23 * 60 + 59);

    text_to_upper(out);

    TEST_ASSERT_TRUE(draws_in_hand(out));
}

/** @brief Every condition the phone can send draws as its word, by day and by night. */
void test_every_condition_word_draws_in_hand(void)
{
#define COND_TOKEN(name) #name, #name "_NIGHT",
    static const char *const tokens[] = {WX_COND_EACH(COND_TOKEN)};
#undef COND_TOKEN
    char out[16];
    bool result = true;

    for (size_t index = 0; index < sizeof(tokens) / sizeof(tokens[0]); index++)
    {
        wx_label_short(out, sizeof(out), tokens[index]);
        text_to_upper(out);
        result = result && draws_in_hand(out);
    }

    TEST_ASSERT_TRUE(result);
}

int main(void)
{
    UNITY_BEGIN();
    RUN_TEST(test_spot_pick_read_folds_miles_into_the_third_spot);
    RUN_TEST(test_spot_pick_read_folds_kilometres_into_the_third_spot);
    RUN_TEST(test_spot_pick_read_keeps_steps_in_another_spot);
    RUN_TEST(test_spot_pick_read_leaves_another_pick_in_the_third_spot);
    RUN_TEST(test_spot_pick_read_reads_heart_rate_as_temperature_on_round);
    RUN_TEST(test_spot_pick_read_reads_a_number_past_the_list_as_nothing);
    RUN_TEST(test_spots_row_keeps_the_default_three);
    RUN_TEST(test_spots_row_drops_heart_rate_without_a_sensor);
    RUN_TEST(test_spots_row_keeps_one_spot_among_nothings);
    RUN_TEST(test_spots_row_is_empty_for_clock_only);
    RUN_TEST(test_spots_row_shows_only_the_first_spot_on_round);
    RUN_TEST(test_spots_mask_sets_a_bit_for_each_shown_complication);
    RUN_TEST(test_spots_mask_is_empty_for_the_default_row);
    RUN_TEST(test_spots_read_health_is_false_for_a_temperature);
    RUN_TEST(test_spots_read_health_is_true_for_a_distance);
    RUN_TEST(test_spots_show_heart_rate_is_false_without_the_pick);
    RUN_TEST(test_spot_icon_reads_phone_as_the_battery);
    RUN_TEST(test_spot_icon_reads_a_weather_temperature_as_the_thermometer);
    RUN_TEST(test_spot_icon_reads_other_weather_as_the_weather_mark);
    RUN_TEST(test_spot_icon_reads_music_by_its_category);
    RUN_TEST(test_spot_icon_reads_finance_by_its_category);
    RUN_TEST(test_spot_icon_reads_calendar_by_its_category);
    RUN_TEST(test_spot_icon_falls_back_to_the_label_words);
    RUN_TEST(test_spot_icon_matches_a_word_start_only);
    RUN_TEST(test_spot_icon_reads_an_unknown_timestamp_as_the_calendar);
    RUN_TEST(test_spot_icon_matches_a_category_whole);
    RUN_TEST(test_spot_pick_icon_gives_the_generic_mark_with_no_slot);
    RUN_TEST(test_spot_pick_icon_gives_a_distance_the_tracks);
    RUN_TEST(test_spot_reason_says_unassigned_for_nothing_picked);
    RUN_TEST(test_spot_reason_gives_a_dash_while_a_pick_waits_on_its_source);
    RUN_TEST(test_spot_reason_says_waiting_for_a_permission);
    RUN_TEST(test_spot_fit_value_keeps_the_unit_while_both_fit);
    RUN_TEST(test_spot_fit_value_joins_a_percent);
    RUN_TEST(test_spot_fit_value_joins_a_degree_sign);
    RUN_TEST(test_spot_fit_value_spaces_a_letter_unit);
    RUN_TEST(test_spot_fit_value_drops_the_unit_before_the_value);
    RUN_TEST(test_spot_fit_value_cuts_a_long_value_with_dots);
    RUN_TEST(test_spot_fit_value_drops_a_space_before_the_dots);
    RUN_TEST(test_spot_fit_value_drops_a_point_before_the_dots);
    RUN_TEST(test_spot_fit_value_never_splits_a_character);
    RUN_TEST(test_spot_fit_value_keeps_one_character);
    RUN_TEST(test_spots_read_health_is_true_for_sleep);
    RUN_TEST(test_spots_health_reads_names_each_total_shown);
    RUN_TEST(test_spots_health_reads_leaves_out_a_spot_not_shown);
    RUN_TEST(test_every_wind_form_draws_in_hand);
    RUN_TEST(test_every_duration_form_draws_in_hand);
    RUN_TEST(test_a_high_and_low_below_zero_draws_in_hand);
    RUN_TEST(test_a_temperature_with_its_letter_draws_in_hand);
    RUN_TEST(test_a_time_of_day_draws_in_hand);
    RUN_TEST(test_every_condition_word_draws_in_hand);
    return UNITY_END();
}
