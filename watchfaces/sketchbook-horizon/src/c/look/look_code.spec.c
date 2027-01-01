/**
 * @file look_code.spec.c
 * @brief Host tests for reading a Night or Quiet Time setup code into a look, and for the Clay page's palette
 * swap a watch keeps until its first save from the settings page.
 *
 * The phone sends the scene, the palette, Shuffle, the layout, the three spots, and Quick View as eight numbers.
 * The framework's reader walks them and refuses a code of the wrong shape, so what is Sketchbook Horizon's own to
 * pin is the order, since a swap puts the night look on the wrong scene, the limit on each number, since one past
 * the end would index past a table on the watch, and that a refused code leaves the look alone, since half a look
 * would draw one scene with another setup's row.
 *
 * The swap is what carries a 1.2.1 wearer's Night and Quiet Time palettes over with nothing sent from the phone, so
 * a role has to wear it exactly while its Use row is on and the mode is Day and Night, and a code has to win.
 *
 * Run from the unit's folder with `make spec`, which passes the framework's Unity.
 */
#include "unity.h"

#include "look/look_code.h"

#include <string.h>

void setUp(void) {}

void tearDown(void) {}

/** @brief A look that no code in these tests writes, so a refusal that touched it shows. */
static HorizonLook untouched(void)
{
    return (HorizonLook){.scene = 9, .palette = 6, .shuffle = 1, .layout = 2, .spots = {9, 9, 9}, .quick_view = 1};
}

/** @brief The day look a 1.2.1 save on Day and Night wears: Mount Fuji in Blueprint, Time Focused, the default row. */
static HorizonLook clay_day(void)
{
    return (HorizonLook){.scene = 4, .palette = 3, .shuffle = 0, .layout = 1, .spots = {1, 2, 3}, .quick_view = 0};
}

/** @brief Whether a code is refused and leaves the look as it was. */
static bool refused_whole(const char *code)
{
    HorizonLook look = untouched();
    HorizonLook before = untouched();

    bool read = look_code_parse(code, &look);

    return !read && memcmp(&look, &before, sizeof(look)) == 0;
}

/** @brief Each number lands in its own field, so the Night look wears the scene and the row it was given. */
void test_look_code_parse_reads_the_numbers_in_order(void)
{
    HorizonLook look = untouched();

    bool result = look_code_parse("10,7,1,2,27,6,0,1", &look);

    TEST_ASSERT_TRUE(result);
    TEST_ASSERT_EQUAL_UINT8(10, look.scene);
    TEST_ASSERT_EQUAL_UINT8(7, look.palette);
    TEST_ASSERT_EQUAL_UINT8(1, look.shuffle);
    TEST_ASSERT_EQUAL_UINT8(2, look.layout);
    TEST_ASSERT_EQUAL_UINT8(27, look.spots[0]);
    TEST_ASSERT_EQUAL_UINT8(6, look.spots[1]);
    TEST_ASSERT_EQUAL_UINT8(0, look.spots[2]);
    TEST_ASSERT_EQUAL_UINT8(1, look.quick_view);
}

/** @brief Nothing saved reads as no setup rather than a crash. */
void test_look_code_parse_refuses_no_code(void)
{
    HorizonLook look = untouched();

    bool result = look_code_parse(NULL, &look);

    TEST_ASSERT_FALSE(result);
}

/**
 * @brief The page's dash and the watch's own "0" both mean no setup, so neither can read as a look and put the
 * Night or Quiet Time job on a setup the wearer emptied.
 */
void test_look_code_parse_refuses_both_markers_for_no_setup(void)
{
    bool dash = refused_whole("-");
    bool zero = refused_whole("0");

    TEST_ASSERT_TRUE(dash);
    TEST_ASSERT_TRUE(zero);
}

/**
 * @brief Each number is held to its own list, so a scene, a palette, a layout, a spot, or a Quick View one past the
 * end is refused rather than read past a table on the watch. Each spot is checked, not just the first.
 */
void test_look_code_parse_refuses_a_number_past_its_list(void)
{
    bool scene = refused_whole("11,0,0,0,1,2,3,0");
    bool palette = refused_whole("0,8,0,0,1,2,3,0");
    bool shuffle = refused_whole("0,0,2,0,1,2,3,0");
    bool layout = refused_whole("0,0,0,3,1,2,3,0");
    bool first_spot = refused_whole("0,0,0,0,28,2,3,0");
    bool last_spot = refused_whole("0,0,0,0,1,2,28,0");
    bool quick_view = refused_whole("0,0,0,0,1,2,3,2");

    TEST_ASSERT_TRUE(scene);
    TEST_ASSERT_TRUE(palette);
    TEST_ASSERT_TRUE(shuffle);
    TEST_ASSERT_TRUE(layout);
    TEST_ASSERT_TRUE(first_spot);
    TEST_ASSERT_TRUE(last_spot);
    TEST_ASSERT_TRUE(quick_view);
}

/** @brief A code one number short or one too long is refused, so a code from another face never half reads. */
void test_look_code_parse_refuses_the_wrong_count(void)
{
    bool short_code = refused_whole("0,0,0,0,1,2,3");
    bool long_code = refused_whole("0,0,0,0,1,2,3,0,0");

    TEST_ASSERT_TRUE(short_code);
    TEST_ASSERT_TRUE(long_code);
}

/** @brief A bad last number still leaves the look alone, though the reader got through the first seven. */
void test_look_code_parse_leaves_the_look_alone_when_the_last_number_is_bad(void)
{
    bool result = refused_whole("1,0,0,1,2,3,4,99");

    TEST_ASSERT_TRUE(result);
}

/**
 * @brief A 1.2.1 save on Day and Night with its Night Palette on wears the day look in that palette, so the night
 * looks as it did before the update with nothing sent from the phone.
 */
void test_look_code_role_wears_the_clay_night_palette(void)
{
    HorizonLook day = clay_day();
    HorizonLook look = untouched();

    bool result = look_code_role("0", &day, (LookOverride){.on = true, .palette = 7}, &look);

    TEST_ASSERT_TRUE(result);
    TEST_ASSERT_EQUAL_UINT8(4, look.scene);
    TEST_ASSERT_EQUAL_UINT8(7, look.palette);
    TEST_ASSERT_EQUAL_UINT8(0, look.shuffle);
    TEST_ASSERT_EQUAL_UINT8(1, look.layout);
    TEST_ASSERT_EQUAL_UINT8(3, look.spots[2]);
}

/**
 * @brief A swap to the day palette still makes a look, so a Quiet Time swap to the day palette wins at night over
 * the Night Palette, as it did before the update.
 */
void test_look_code_role_keeps_a_swap_to_the_day_palette(void)
{
    HorizonLook day = clay_day();
    HorizonLook look = untouched();

    bool result = look_code_role("0", &day, (LookOverride){.on = true, .palette = 3}, &look);

    TEST_ASSERT_TRUE(result);
    TEST_ASSERT_EQUAL_UINT8(3, look.palette);
}

/**
 * @brief A Use row that is off, or a mode other than Day and Night, which the caller hands in as off, makes no look,
 * so the role keeps the day look as it did.
 */
void test_look_code_role_makes_nothing_while_the_swap_is_off(void)
{
    HorizonLook day = clay_day();
    HorizonLook look = untouched();
    HorizonLook before = untouched();

    bool result = look_code_role("0", &day, (LookOverride){.on = false, .palette = 7}, &look);

    TEST_ASSERT_FALSE(result);
    TEST_ASSERT_EQUAL_MEMORY(&before, &look, sizeof(look));
}

/** @brief Once the settings page saves a Night setup, its code decides, whatever the old palette rows still say. */
void test_look_code_role_takes_a_code_over_the_swap(void)
{
    HorizonLook day = clay_day();
    HorizonLook look = untouched();

    bool result = look_code_role("2,5,0,0,0,0,3,0", &day, (LookOverride){.on = true, .palette = 7}, &look);

    TEST_ASSERT_TRUE(result);
    TEST_ASSERT_EQUAL_UINT8(2, look.scene);
    TEST_ASSERT_EQUAL_UINT8(5, look.palette);
    TEST_ASSERT_EQUAL_UINT8(0, look.spots[0]);
}

int main(void)
{
    UNITY_BEGIN();
    RUN_TEST(test_look_code_parse_reads_the_numbers_in_order);
    RUN_TEST(test_look_code_parse_refuses_no_code);
    RUN_TEST(test_look_code_parse_refuses_both_markers_for_no_setup);
    RUN_TEST(test_look_code_parse_refuses_a_number_past_its_list);
    RUN_TEST(test_look_code_parse_refuses_the_wrong_count);
    RUN_TEST(test_look_code_parse_leaves_the_look_alone_when_the_last_number_is_bad);
    RUN_TEST(test_look_code_role_wears_the_clay_night_palette);
    RUN_TEST(test_look_code_role_keeps_a_swap_to_the_day_palette);
    RUN_TEST(test_look_code_role_makes_nothing_while_the_swap_is_off);
    RUN_TEST(test_look_code_role_takes_a_code_over_the_swap);
    return UNITY_END();
}
