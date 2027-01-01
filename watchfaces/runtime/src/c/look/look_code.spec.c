/**
 * @file look_code.spec.c
 * @brief Host tests for reading a Night or Quiet Time setup code into a look.
 *
 * The phone sends the desktop, the VS Code theme, the Desktop Theme, and the four slots as seven numbers.
 * The framework's reader walks them and refuses a code of the wrong shape, so what is Runtime's own to pin is
 * the order, since a swap puts the night look on the wrong desktop, the limit on each number, since one past
 * the end would index past a table on the watch, and that a refused code leaves the look alone, since half a
 * look would draw a desktop with another one's slots.
 *
 * Run from the unit's folder with `make spec`, which passes the framework's Unity.
 */
#include "unity.h"

#include "look/look_code.h"

#include <string.h>

void setUp(void) {}

void tearDown(void) {}

/** @brief A look that no code in these tests writes, so a refusal that touched it shows. */
static RuntimeLook untouched(void)
{
    return (RuntimeLook){.desktop = 2, .theme = 2, .desktop_theme = 2, .slots = {9, 9, 9, 9}};
}

/** @brief Whether a code is refused and leaves the look as it was. */
static bool refused_whole(const char *code)
{
    RuntimeLook look = untouched();
    RuntimeLook before = untouched();

    bool read = look_code_parse(code, &look);

    return !read && memcmp(&look, &before, sizeof(look)) == 0;
}

/** @brief Each number lands in its own field, so the Night look wears the desktop and slots it was given. */
void test_look_code_parse_reads_the_numbers_in_order(void)
{
    RuntimeLook look = untouched();

    bool result = look_code_parse("5,6,3,1,22,23,0", &look);

    TEST_ASSERT_TRUE(result);
    TEST_ASSERT_EQUAL_UINT8(5, look.desktop);
    TEST_ASSERT_EQUAL_UINT8(6, look.theme);
    TEST_ASSERT_EQUAL_UINT8(3, look.desktop_theme);
    TEST_ASSERT_EQUAL_UINT8(1, look.slots[0]);
    TEST_ASSERT_EQUAL_UINT8(22, look.slots[1]);
    TEST_ASSERT_EQUAL_UINT8(23, look.slots[2]);
    TEST_ASSERT_EQUAL_UINT8(0, look.slots[3]);
}

/** @brief Nothing saved reads as no setup rather than a crash. */
void test_look_code_parse_refuses_no_code(void)
{
    RuntimeLook look = untouched();

    bool result = look_code_parse(NULL, &look);

    TEST_ASSERT_FALSE(result);
}

/**
 * @brief The page's dash and the watch's own "0" both mean no setup, so neither can read as a look and put
 * the Night or Quiet Time job on a setup the wearer emptied.
 */
void test_look_code_parse_refuses_both_markers_for_no_setup(void)
{
    bool dash = refused_whole("-");
    bool zero = refused_whole("0");

    TEST_ASSERT_TRUE(dash);
    TEST_ASSERT_TRUE(zero);
}

/** @brief The last of each kind still reads, so NetBeans, Amber, and the last Plugin panel can be a Night look. */
void test_look_code_parse_takes_the_last_value_of_each(void)
{
    RuntimeLook look = untouched();

    bool result = look_code_parse("5,6,3,39,39,39,39", &look);

    TEST_ASSERT_TRUE(result);
    TEST_ASSERT_EQUAL_UINT8(39, look.slots[3]);
}

/**
 * @brief A Plugin panel's pick reads in a Night look, the first one just past the face's own readouts, so a
 * night slot can follow a complication.
 */
void test_look_code_parse_takes_a_plugin_panel_pick(void)
{
    RuntimeLook look = untouched();

    bool result = look_code_parse("0,0,0,24,0,0,0", &look);

    TEST_ASSERT_TRUE(result);
    TEST_ASSERT_EQUAL_UINT8(24, look.slots[0]);
}

/**
 * @brief Each number is held to its own list, so a desktop, a theme, a Desktop Theme, or a slot one past the
 * end is refused rather than read past a table on the watch. Each slot is checked, not just the first.
 */
void test_look_code_parse_refuses_a_number_past_its_list(void)
{
    bool desktop = refused_whole("6,0,0,0,0,0,0");
    bool theme = refused_whole("0,7,0,0,0,0,0");
    bool desktop_theme = refused_whole("1,0,4,0,0,0,0");
    bool first_slot = refused_whole("1,0,0,40,0,0,0");
    bool last_slot = refused_whole("1,0,0,0,0,0,40");

    TEST_ASSERT_TRUE(desktop);
    TEST_ASSERT_TRUE(theme);
    TEST_ASSERT_TRUE(desktop_theme);
    TEST_ASSERT_TRUE(first_slot);
    TEST_ASSERT_TRUE(last_slot);
}

/** @brief A bad last number still leaves the look alone, though the reader got through the first six. */
void test_look_code_parse_leaves_the_look_alone_when_the_last_number_is_bad(void)
{
    bool result = refused_whole("1,0,0,1,2,3,99");

    TEST_ASSERT_TRUE(result);
}

int main(void)
{
    UNITY_BEGIN();
    RUN_TEST(test_look_code_parse_reads_the_numbers_in_order);
    RUN_TEST(test_look_code_parse_refuses_no_code);
    RUN_TEST(test_look_code_parse_refuses_both_markers_for_no_setup);
    RUN_TEST(test_look_code_parse_takes_the_last_value_of_each);
    RUN_TEST(test_look_code_parse_takes_a_plugin_panel_pick);
    RUN_TEST(test_look_code_parse_refuses_a_number_past_its_list);
    RUN_TEST(test_look_code_parse_leaves_the_look_alone_when_the_last_number_is_bad);
    return UNITY_END();
}
