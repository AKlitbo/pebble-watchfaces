/**
 * @file plugin_text.spec.c
 * @brief Host tests for writing a Plugin panel's reading into a slot.
 *
 * A slot is one line, 50 to 78 pixels wide, and a plugin's value can be far longer than any of Runtime's own.
 * What is worth pinning is the order the fit gives things up in, since a value that lost its digits before its
 * unit would read as another number, and that a cut never splits a character, since half of one draws as a
 * box. The labels are pinned for each desktop's form, since a code or a variable that took the wrong letters
 * names a reading the wearer never picked.
 *
 * The fit test here counts every character as 6 pixels against a room it is handed, which stands in for the
 * watch's fonts.
 *
 * Run from the unit's folder with `make spec`, which passes the framework's Unity.
 */
#include "unity.h"

#include "readout/plugin_text.h"

#include <string.h>

void setUp(void) {}

void tearDown(void) {}

/** @brief Every character is 6 pixels wide, and the context is the room in pixels. */
static bool fits_room(const char *text, const void *context)
{
    int room = *(const int *)context;

    return (int)strlen(text) * 6 <= room;
}

/** @brief A value and its unit that fit together keep both, with a space between, so 21.2 mi reads as written. */
void test_plugin_text_value_keeps_the_unit_while_both_fit(void)
{
    int room = 60;
    char out[24];

    plugin_text_value("21.2", "mi", false, fits_room, &room, out, sizeof(out));

    TEST_ASSERT_EQUAL_STRING("21.2 mi", out);
}

/** @brief A one character unit joins straight on, so 74% and 21.5C read the way the face writes its own. */
void test_plugin_text_value_joins_a_one_character_unit(void)
{
    int room = 60;
    char out[24];

    plugin_text_value("74", "%", false, fits_room, &room, out, sizeof(out));

    TEST_ASSERT_EQUAL_STRING("74%", out);
}

/** @brief A tight desktop joins the unit straight on, the way it writes its own 108kmh. */
void test_plugin_text_value_joins_the_unit_on_a_tight_desktop(void)
{
    int room = 60;
    char out[24];

    plugin_text_value("21.2", "mi", true, fits_room, &room, out, sizeof(out));

    TEST_ASSERT_EQUAL_STRING("21.2mi", out);
}

/** @brief The unit goes before any digit does, so a long number keeps every digit it can. */
void test_plugin_text_value_drops_the_unit_before_the_value(void)
{
    int room = 36;
    char out[24];

    plugin_text_value("1008.4", "hPa", false, fits_room, &room, out, sizeof(out));

    TEST_ASSERT_EQUAL_STRING("1008.4", out);
}

/** @brief A text too long on its own keeps its start, so Charging reads as Charg rather than running off the slot. */
void test_plugin_text_value_cuts_a_long_value_from_its_end(void)
{
    int room = 30;
    char out[24];

    plugin_text_value("Charging 80%", NULL, false, fits_room, &room, out, sizeof(out));

    TEST_ASSERT_EQUAL_STRING("Charg", out);
}

/**
 * @brief A value and unit too long for the buffer go as the value alone, rather than a unit cut in half that
 * would read as another unit.
 */
void test_plugin_text_value_drops_a_unit_the_buffer_cannot_hold(void)
{
    int room = 600;
    char out[8];

    plugin_text_value("12345", "units", false, fits_room, &room, out, sizeof(out));

    TEST_ASSERT_EQUAL_STRING("12345", out);
}

/** @brief The cut backs past a two byte character whole, so the degree sign never leaves half of itself as a box. */
void test_plugin_text_cut_never_splits_a_character(void)
{
    int room = 12;
    char text[] = "ab\xC2\xB0";

    plugin_text_cut(text, fits_room, &room);

    TEST_ASSERT_EQUAL_STRING("ab", text);
}

/** @brief A text that fits nowhere keeps its first character whole, so the slot still shows something. */
void test_plugin_text_cut_keeps_one_whole_character(void)
{
    int room = 0;
    char text[] = "\xC2\xB0" "C";

    plugin_text_cut(text, fits_room, &room);

    TEST_ASSERT_EQUAL_STRING("\xC2\xB0", text);
}

/**
 * @brief The field's label names the reading, ahead of the instance's name or the wearer's own header text, so
 * a slot reads TMP for a temperature whatever the panel's header was set to in a face that draws headers.
 */
void test_plugin_text_words_names_the_reading_by_its_label(void)
{
    const char *result = plugin_text_words("Temperature", "Garage");

    TEST_ASSERT_EQUAL_STRING("Temperature", result);
}

/** @brief A label still to come gives way to the name, so the slot is never left without a label. */
void test_plugin_text_words_takes_the_name_until_a_label_comes(void)
{
    const char *result = plugin_text_words("", "Garage");

    TEST_ASSERT_EQUAL_STRING("Garage", result);
}

/** @brief A panel with neither still gets words, so a word desktop always writes a label beside its value. */
void test_plugin_text_words_never_leaves_the_label_empty(void)
{
    const char *empty = plugin_text_words("", "");
    const char *missing = plugin_text_words(NULL, NULL);

    TEST_ASSERT_EQUAL_STRING(PLUGIN_TEXT_WORDS, empty);
    TEST_ASSERT_EQUAL_STRING(PLUGIN_TEXT_WORDS, missing);
}

/** @brief A code is the first word's first three letters in capitals, and a short word stays short as UV does. */
void test_plugin_text_code_takes_three_capitals_from_the_first_word(void)
{
    char pressure[8];
    char uv[8];
    char co2[8];

    plugin_text_code("Pressure", pressure, sizeof(pressure));
    plugin_text_code("UV Index", uv, sizeof(uv));
    plugin_text_code("  co2 level", co2, sizeof(co2));

    TEST_ASSERT_EQUAL_STRING("PRE", pressure);
    TEST_ASSERT_EQUAL_STRING("UV", uv);
    TEST_ASSERT_EQUAL_STRING("CO2", co2);
}

/** @brief A word is the first word in lowercase, held to the seven letters the word desktops have room for. */
void test_plugin_text_word_takes_the_first_word_in_lowercase(void)
{
    char garage[16];
    char long_word[16];

    plugin_text_word("Garage Door", garage, sizeof(garage));
    plugin_text_word("Temperature", long_word, sizeof(long_word));

    TEST_ASSERT_EQUAL_STRING("garage", garage);
    TEST_ASSERT_EQUAL_STRING("tempera", long_word);
}

/** @brief A variable is four lowercase letters and a colon, the way the Turbo C++ watch window names its own. */
void test_plugin_text_variable_takes_four_letters_and_a_colon(void)
{
    char garage[8];
    char uv[8];

    plugin_text_variable("Garage Door", garage, sizeof(garage));
    plugin_text_variable("UV", uv, sizeof(uv));

    TEST_ASSERT_EQUAL_STRING("gara:", garage);
    TEST_ASSERT_EQUAL_STRING("uv:", uv);
}

/** @brief A label with no letters writes nothing, so a slot never shows a colon on its own. */
void test_plugin_text_variable_writes_nothing_for_no_letters(void)
{
    char out[8];

    plugin_text_variable("--", out, sizeof(out));

    TEST_ASSERT_EQUAL_STRING("", out);
}

int main(void)
{
    UNITY_BEGIN();
    RUN_TEST(test_plugin_text_value_keeps_the_unit_while_both_fit);
    RUN_TEST(test_plugin_text_value_joins_a_one_character_unit);
    RUN_TEST(test_plugin_text_value_joins_the_unit_on_a_tight_desktop);
    RUN_TEST(test_plugin_text_value_drops_the_unit_before_the_value);
    RUN_TEST(test_plugin_text_value_cuts_a_long_value_from_its_end);
    RUN_TEST(test_plugin_text_value_drops_a_unit_the_buffer_cannot_hold);
    RUN_TEST(test_plugin_text_cut_never_splits_a_character);
    RUN_TEST(test_plugin_text_cut_keeps_one_whole_character);
    RUN_TEST(test_plugin_text_words_names_the_reading_by_its_label);
    RUN_TEST(test_plugin_text_words_takes_the_name_until_a_label_comes);
    RUN_TEST(test_plugin_text_words_never_leaves_the_label_empty);
    RUN_TEST(test_plugin_text_code_takes_three_capitals_from_the_first_word);
    RUN_TEST(test_plugin_text_word_takes_the_first_word_in_lowercase);
    RUN_TEST(test_plugin_text_variable_takes_four_letters_and_a_colon);
    RUN_TEST(test_plugin_text_variable_writes_nothing_for_no_letters);
    return UNITY_END();
}
