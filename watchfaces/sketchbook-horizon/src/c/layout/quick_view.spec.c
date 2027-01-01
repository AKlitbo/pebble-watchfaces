/**
 * @file quick_view.spec.c
 * @brief Host tests for how far the face moves up under a Quick View card.
 *
 * The lift is worth pinning first, since a lift too small leaves the clock under the card and one
 * too big throws away sky for nothing. The numbers are the emulator's: Pebble Time 2 is 228 tall
 * and its card leaves rows above 169 open, and Pebble Round 2 is 260 tall and its card leaves rows
 * above 161 open. Then the colour of the strip the lift opens, since the wrong pick paints a
 * ripple's colour across the bottom of the water.
 *
 * Run from the unit's folder with `make spec`, which passes the framework's Unity.
 */
#include "unity.h"

#include "layout/quick_view.h"

void setUp(void) {}

void tearDown(void) {}

/** @brief With no card up the face stays exactly where it is, so the default look draws as before. */
void test_quick_view_plan_does_not_move_without_a_card(void)
{
    QuickViewPlan result = quick_view_plan(228, 228, true, QUICK_VIEW_HIDE_READOUTS, 201);

    TEST_ASSERT_EQUAL_INT(0, result.lift);
    TEST_ASSERT_FALSE(result.hide_row);
}

/** @brief Keep Readouts moves up by the card's whole height, so the stats row sits above it too. */
void test_quick_view_plan_keeps_the_row_above_the_card(void)
{
    QuickViewPlan result = quick_view_plan(228, 169, true, QUICK_VIEW_KEEP_READOUTS, 201);

    TEST_ASSERT_EQUAL_INT(59, result.lift);
    TEST_ASSERT_FALSE(result.hide_row);
}

/** @brief Hide Readouts drops the row and moves up only until the date under the clock clears the card. */
void test_quick_view_plan_hides_the_row_and_clears_what_is_left(void)
{
    QuickViewPlan result = quick_view_plan(228, 169, true, QUICK_VIEW_HIDE_READOUTS, 201);

    TEST_ASSERT_EQUAL_INT(34, result.lift);
    TEST_ASSERT_TRUE(result.hide_row);
}

/** @brief Clock Only has no row, so Keep Readouts still only moves up until the clock clears. */
void test_quick_view_plan_clears_the_clock_with_no_row_to_keep(void)
{
    QuickViewPlan result = quick_view_plan(228, 169, false, QUICK_VIEW_KEEP_READOUTS, 215);

    TEST_ASSERT_EQUAL_INT(48, result.lift);
    TEST_ASSERT_FALSE(result.hide_row);
}

/** @brief The round card sits mid screen, so the face moves up until the clock clears it and no further. */
void test_quick_view_plan_clears_the_round_clock(void)
{
    QuickViewPlan result = quick_view_plan(260, 161, false, QUICK_VIEW_KEEP_READOUTS, 225);

    TEST_ASSERT_EQUAL_INT(66, result.lift);
}

/** @brief A face already clear of the card stays put rather than moving down. */
void test_quick_view_plan_never_moves_down(void)
{
    QuickViewPlan result = quick_view_plan(228, 169, true, QUICK_VIEW_HIDE_READOUTS, 150);

    TEST_ASSERT_EQUAL_INT(0, result.lift);
    TEST_ASSERT_TRUE(result.hide_row);
}

/** @brief The lift stops at the card's height, since nothing below the card's top edge is covered. */
void test_quick_view_plan_never_moves_past_the_card(void)
{
    QuickViewPlan result = quick_view_plan(228, 208, false, QUICK_VIEW_HIDE_READOUTS, 240);

    TEST_ASSERT_EQUAL_INT(20, result.lift);
}

/** @brief The ground around a few ripple dashes is the colour carried down, wherever the dashes fall. */
void test_quick_view_fill_picks_the_ground_over_its_marks(void)
{
    const uint8_t row[] = {0xC3, 0xFF, 0xFF, 0xC3, 0xFF, 0xFF, 0xC3, 0xFF, 0xFF, 0xFF};

    uint8_t result = quick_view_fill(row, sizeof(row));

    TEST_ASSERT_EQUAL_HEX8(0xFF, result);
}

/** @brief A row that opens on a run of another colour still gives the colour covering most of it. */
void test_quick_view_fill_picks_the_most_after_a_different_start(void)
{
    const uint8_t row[] = {0xC0, 0xC0, 0xC0, 0xEA, 0xEA, 0xEA, 0xEA, 0xEA};

    uint8_t result = quick_view_fill(row, sizeof(row));

    TEST_ASSERT_EQUAL_HEX8(0xEA, result);
}

int main(void)
{
    UNITY_BEGIN();
    RUN_TEST(test_quick_view_plan_does_not_move_without_a_card);
    RUN_TEST(test_quick_view_plan_keeps_the_row_above_the_card);
    RUN_TEST(test_quick_view_plan_hides_the_row_and_clears_what_is_left);
    RUN_TEST(test_quick_view_plan_clears_the_clock_with_no_row_to_keep);
    RUN_TEST(test_quick_view_plan_clears_the_round_clock);
    RUN_TEST(test_quick_view_plan_never_moves_down);
    RUN_TEST(test_quick_view_plan_never_moves_past_the_card);
    RUN_TEST(test_quick_view_fill_picks_the_ground_over_its_marks);
    RUN_TEST(test_quick_view_fill_picks_the_most_after_a_different_start);
    return UNITY_END();
}
