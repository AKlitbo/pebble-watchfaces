/**
 * @file round_rows.spec.c
 * @brief Host tests for where Gridlock's rows sit on a round screen.
 *
 * Every panel takes its width from these sums, so a reach that comes out too wide draws a reading
 * over the ring and one too narrow throws room away. Worth pinning are the ring's widest and
 * narrowest lines, that the five rows fill it exactly, and which way a header faces.
 *
 * Run from the unit's folder, with the framework's Unity:
 *   cc -std=c11 -Wall -Wextra -I<framework>/tests/c/spec/unity -Igridlock/src/c \
 *      gridlock/src/c/engine/round_rows.spec.c gridlock/src/c/engine/round_rows.c \
 *      <framework>/tests/c/spec/unity/unity.c && ./a.out
 */
#include "unity.h"

#include "engine/round_rows.h"

void setUp(void) {}
void tearDown(void) {}

/** @brief The middle line reaches the whole radius, or every wide panel would stop short of the ring. */
void test_round_reach_is_the_radius_across_the_middle(void)
{
    int result = round_reach(130);

    TEST_ASSERT_EQUAL_INT(126, result);
}

/** @brief The top and bottom match, or a layout would sit off centre. */
void test_round_reach_is_the_same_above_and_below(void)
{
    int above = round_reach(40);
    int below = round_reach(219);

    TEST_ASSERT_EQUAL_INT(90, above);
    TEST_ASSERT_EQUAL_INT(90, below);
}

/** @brief A line outside the ring has no room, rather than a square root of something below zero. */
void test_round_reach_is_nothing_outside_the_ring(void)
{
    TEST_ASSERT_EQUAL_INT(0, round_reach(0));
    TEST_ASSERT_EQUAL_INT(0, round_reach(259));
}

/** @brief A panel's room is its narrowest line, so a reading never runs over the ring at one end. */
void test_round_reach_over_takes_the_narrow_end(void)
{
    int result = round_reach_over(25, 45);

    TEST_ASSERT_EQUAL_INT(round_reach(25), result);
}

/** @brief The five rows end on the ring's last line, or the bottom panel would be cut or leave a gap. */
void test_round_row_top_fills_the_ring_with_five_rows(void)
{
    int height = 0;

    int first = round_row_top(5, 0, 1, &height);
    TEST_ASSERT_EQUAL_INT(3, first);
    TEST_ASSERT_EQUAL_INT(56, height);

    int last = round_row_top(5, 4, 1, &height);
    TEST_ASSERT_EQUAL_INT(257, last + height);
}

/** @brief A tall panel takes the gap it crosses too, so it lines up with the two short ones beside it. */
void test_round_row_top_gives_a_tall_panel_the_gap_it_crosses(void)
{
    int height = 0;

    int top = round_row_top(5, 1, 2, &height);

    TEST_ASSERT_EQUAL_INT(63, top);
    TEST_ASSERT_EQUAL_INT(88, height);
}

/** @brief Three rows sit in the middle of the screen, where the ring is wide, not up against its top. */
void test_round_row_top_centres_a_short_layout(void)
{
    int height = 0;

    int top = round_row_top(3, 0, 3, &height);

    TEST_ASSERT_EQUAL_INT(54, top);
    TEST_ASSERT_EQUAL_INT(152, height);
}

/** @brief The inside of a header is a smaller circle. Measured on the ring, a reading would run under the label. */
void test_round_reach_at_is_narrower_for_a_smaller_circle(void)
{
    TEST_ASSERT_EQUAL_INT(112, round_reach_at(113, 130));
    TEST_ASSERT_EQUAL_INT(0, round_reach_at(113, 16));
    TEST_ASSERT_EQUAL_INT(round_reach(40), round_reach_at(ROUND_RING, 40));
}

/** @brief Only the top and bottom panels have the ring for a label. One in the middle would lose its name. */
void test_round_header_curves_at_the_top_and_bottom(void)
{
    TEST_ASSERT_TRUE(round_header_curves(5, 0, 1));
    TEST_ASSERT_TRUE(round_header_curves(5, 3, 2));
    TEST_ASSERT_FALSE(round_header_curves(5, 1, 2));
    TEST_ASSERT_FALSE(round_header_curves(5, 3, 1));
}

/** @brief A short layout stays clear of the ring's ends, so its headers have nothing to follow. */
void test_round_header_curves_not_in_a_short_layout(void)
{
    TEST_ASSERT_FALSE(round_header_curves(3, 0, 1));
    TEST_ASSERT_FALSE(round_header_curves(3, 2, 1));
}

/** @brief A header faces the wide clock from both sides, the way the first sketches had it. */
void test_round_header_below_faces_the_clock(void)
{
    TEST_ASSERT_TRUE(round_header_below(5, 0, 2, 3));
    TEST_ASSERT_TRUE(round_header_below(5, 2, 1, 3));
    TEST_ASSERT_FALSE(round_header_below(5, 4, 1, 3));
}

/** @brief With no wide clock the headers face the middle, so none is squeezed against the narrow end. */
void test_round_header_below_faces_the_middle_without_a_clock(void)
{
    TEST_ASSERT_TRUE(round_header_below(5, 0, 2, -1));
    TEST_ASSERT_FALSE(round_header_below(5, 2, 1, -1));
    TEST_ASSERT_FALSE(round_header_below(5, 3, 2, -1));
}

int main(void)
{
    UNITY_BEGIN();
    RUN_TEST(test_round_reach_is_the_radius_across_the_middle);
    RUN_TEST(test_round_reach_is_the_same_above_and_below);
    RUN_TEST(test_round_reach_is_nothing_outside_the_ring);
    RUN_TEST(test_round_reach_over_takes_the_narrow_end);
    RUN_TEST(test_round_row_top_fills_the_ring_with_five_rows);
    RUN_TEST(test_round_row_top_gives_a_tall_panel_the_gap_it_crosses);
    RUN_TEST(test_round_row_top_centres_a_short_layout);
    RUN_TEST(test_round_reach_at_is_narrower_for_a_smaller_circle);
    RUN_TEST(test_round_header_curves_at_the_top_and_bottom);
    RUN_TEST(test_round_header_curves_not_in_a_short_layout);
    RUN_TEST(test_round_header_below_faces_the_clock);
    RUN_TEST(test_round_header_below_faces_the_middle_without_a_clock);
    return UNITY_END();
}
