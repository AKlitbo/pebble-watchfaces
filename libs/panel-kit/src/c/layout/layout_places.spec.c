/**
 * @file layout_places.spec.c
 * @brief Host tests for reading a layout string's records, and which panels it places.
 *
 * The faces start the phone's battery readings for a panel placed on any layout, so a record read
 * wrong either leaves a placed panel empty or keeps the watch waking for a panel nobody placed. Worth
 * pinning are that every record counts, not only the first, and that only a record's first field is
 * its panel. Both faces place their panels from the same records, so a field read out of order would
 * move or resize every panel on the watch, and a broken record must not take the ones after it along.
 *
 * Run from the lib's folder, with the framework's Unity:
 *   cc -std=c11 -Wall -Wextra -I<framework>/tests/c/spec/unity -Ipaf/c/core -Isrc/c \
 *      src/c/layout/layout_places.spec.c src/c/layout/layout_places.c paf/c/core/layout/layout_string.c \
 *      <framework>/tests/c/spec/unity/unity.c && ./a.out
 */
#include "unity.h"

#include "layout_places.h"

void setUp(void) {}
void tearDown(void) {}

/** @brief A panel placed after the first record still counts, or a second panel would never start its readings. */
void test_layout_places_module_finds_a_later_record(void)
{
    bool result = layout_places_module("2,0,0,2,2;76,3,0,2,1", 76);

    TEST_ASSERT_TRUE(result);
}

/** @brief A row, column, or size that matches the panel's number is not the panel. */
void test_layout_places_module_ignores_the_place_fields(void)
{
    bool result = layout_places_module("3,1,2,2,1;5,2,0,4,1", 2);

    TEST_ASSERT_FALSE(result);
}

/** @brief Each field lands under its own name, or a panel would draw at another one's place or size. */
void test_layout_next_record_reads_the_fields_in_order(void)
{
    const char *cursor = "76,3,2,4,1;2,0,0,2,2";
    LayoutRecord record;

    bool result = layout_next_record(&cursor, &record);

    TEST_ASSERT_TRUE(result);
    TEST_ASSERT_EQUAL_INT(76, record.module);
    TEST_ASSERT_EQUAL_INT(3, record.row);
    TEST_ASSERT_EQUAL_INT(2, record.col);
    TEST_ASSERT_EQUAL_INT(4, record.w);
    TEST_ASSERT_EQUAL_INT(1, record.h);
    TEST_ASSERT_EQUAL_STRING("2,0,0,2,2", cursor);
}

/** @brief A record cut short reads 0 for what is missing rather than taking numbers from the next one. */
void test_layout_next_record_keeps_a_short_record_to_itself(void)
{
    const char *cursor = "5,1;6,3,0,2,2";
    LayoutRecord record;

    bool result = layout_next_record(&cursor, &record);

    TEST_ASSERT_TRUE(result);
    TEST_ASSERT_EQUAL_INT(1, record.row);
    TEST_ASSERT_EQUAL_INT(0, record.h);
    TEST_ASSERT_EQUAL_STRING("6,3,0,2,2", cursor);
}

/** @brief Extra fields and junk are skipped, so the panel after them still shows. */
void test_layout_next_record_skips_what_trails_a_record(void)
{
    const char *cursor = "5,1,0,2,1,9,x;6,3,0,2,2";
    LayoutRecord record;

    bool result = layout_next_record(&cursor, &record);

    TEST_ASSERT_TRUE(result);
    TEST_ASSERT_EQUAL_STRING("6,3,0,2,2", cursor);
}

/** @brief The end of the string stops the walk, or the watch would hang parsing a layout. */
void test_layout_next_record_stops_at_the_end(void)
{
    const char *cursor = "5,1,0,2,1";
    LayoutRecord record;
    layout_next_record(&cursor, &record);

    bool result = layout_next_record(&cursor, &record);

    TEST_ASSERT_FALSE(result);
}

int main(void)
{
    UNITY_BEGIN();
    RUN_TEST(test_layout_places_module_finds_a_later_record);
    RUN_TEST(test_layout_places_module_ignores_the_place_fields);
    RUN_TEST(test_layout_next_record_reads_the_fields_in_order);
    RUN_TEST(test_layout_next_record_keeps_a_short_record_to_itself);
    RUN_TEST(test_layout_next_record_skips_what_trails_a_record);
    RUN_TEST(test_layout_next_record_stops_at_the_end);
    return UNITY_END();
}
