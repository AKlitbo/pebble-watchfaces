/**
 * @file round_rows.spec.c
 * @brief Host tests for where a face's rows sit on a round screen.
 *
 * Every panel takes its width from these sums, so a reach that comes out too wide draws a reading
 * over the ring and one too narrow throws room away. Worth pinning are the ring's widest and
 * narrowest lines, that the five rows fill it exactly, which way a header faces, and that a panel's
 * own background stays inside the ring and its cell. The numbers are for
 * Gridlock's ring. Built against Sidereel's ring.h, only the smaller ring's rows are checked.
 *
 * Run from the lib's folder, with the framework's Unity, once with each face's src/c:
 *   cc -std=c11 -Wall -Wextra -I<framework>/tests/c/spec/unity -I../../watchfaces/gridlock/src/c -I<folder holding panel-kit, a link to src/c> \
 *      src/c/engine/round_rows.spec.c src/c/engine/round_rows.c \
 *      <framework>/tests/c/spec/unity/unity.c && ./a.out
 */
#include "unity.h"

#include "panel-kit/engine/round_rows.h"

void setUp(void) {}
void tearDown(void) {}

#if ROUND_RING == 127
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

/** @brief The five rows end on the ring's last line, or the bottom panel would be cut or leave a gap. */
void test_round_row_top_fills_the_ring_with_five_rows(void)
{
    int height = 0;

    int first = round_row_top(0, 1, &height);
    TEST_ASSERT_EQUAL_INT(3, first);
    TEST_ASSERT_EQUAL_INT(56, height);

    int last = round_row_top(4, 1, &height);
    TEST_ASSERT_EQUAL_INT(257, last + height);
}

/** @brief A tall panel takes the gap it crosses too, so it lines up with the two short ones beside it. */
void test_round_row_top_gives_a_tall_panel_the_gap_it_crosses(void)
{
    int height = 0;

    int top = round_row_top(1, 2, &height);

    TEST_ASSERT_EQUAL_INT(63, top);
    TEST_ASSERT_EQUAL_INT(88, height);
}

/** @brief The inside of a header is a smaller circle. Measured on the ring, a reading would run under the label. */
void test_round_reach_at_is_narrower_for_a_smaller_circle(void)
{
    TEST_ASSERT_EQUAL_INT(112, round_reach_at(113, 130));
    TEST_ASSERT_EQUAL_INT(0, round_reach_at(113, 16));
    TEST_ASSERT_EQUAL_INT(round_reach(40), round_reach_at(ROUND_RING, 40));
}

/** @brief A full width panel's fill stops at the ring, or its background would paint the black outside it. */
void test_round_cell_span_stops_at_the_ring(void)
{
    int from = 0;

    int result = round_cell_span(0, 260, 130, &from);

    TEST_ASSERT_EQUAL_INT(4, from);
    TEST_ASSERT_EQUAL_INT(252, result);
}

/** @brief A half width panel's fill stops at its own cell, or it would spill over the spine into its neighbour. */
void test_round_cell_span_is_cut_to_the_cell(void)
{
    int from = 0;

    int result = round_cell_span(132, 125, 40, &from);

    TEST_ASSERT_EQUAL_INT(0, from);
    TEST_ASSERT_EQUAL_INT(88, result);
}

/** @brief A line past the ring fills nothing, rather than a span of a size below zero. */
void test_round_cell_span_is_nothing_outside_the_ring(void)
{
    int from = 0;

    int result = round_cell_span(0, 260, 0, &from);

    TEST_ASSERT_EQUAL_INT(0, result);
}

/** @brief Only the top and bottom panels have the ring for a label. One in the middle would lose its name. */
void test_round_header_curves_at_the_top_and_bottom(void)
{
    TEST_ASSERT_TRUE(round_header_curves(0, 1));
    TEST_ASSERT_TRUE(round_header_curves(3, 2));
    TEST_ASSERT_FALSE(round_header_curves(1, 2));
    TEST_ASSERT_FALSE(round_header_curves(3, 1));
}

/** @brief A header faces the wide clock from both sides, so a panel above it wears its strip underneath. */
void test_round_header_below_faces_the_clock(void)
{
    TEST_ASSERT_TRUE(round_header_below(0, 2, 3));
    TEST_ASSERT_TRUE(round_header_below(2, 1, 3));
    TEST_ASSERT_FALSE(round_header_below(4, 1, 3));
}

/** @brief With no wide clock the headers face the middle, so none is squeezed against the narrow end. */
void test_round_header_below_faces_the_middle_without_a_clock(void)
{
    TEST_ASSERT_TRUE(round_header_below(0, 2, -1));
    TEST_ASSERT_FALSE(round_header_below(2, 1, -1));
    TEST_ASSERT_FALSE(round_header_below(3, 2, -1));
}
#else
/** @brief A smaller ring's lost height comes off the middle row. Off the others, its panels would be cut short. */
void test_round_row_top_shortens_the_middle_row_on_a_smaller_ring(void)
{
    int height = 0;

    int top = round_row_top(2, 1, &height);
    TEST_ASSERT_EQUAL_INT(113, top);
    TEST_ASSERT_EQUAL_INT(34, height);

    int last = round_row_top(4, 1, &height);
    TEST_ASSERT_EQUAL_INT(197, last);
    TEST_ASSERT_EQUAL_INT(56, height);
}
#endif

int main(void)
{
    UNITY_BEGIN();
#if ROUND_RING == 127
    RUN_TEST(test_round_reach_is_the_radius_across_the_middle);
    RUN_TEST(test_round_reach_is_the_same_above_and_below);
    RUN_TEST(test_round_reach_is_nothing_outside_the_ring);
    RUN_TEST(test_round_row_top_fills_the_ring_with_five_rows);
    RUN_TEST(test_round_row_top_gives_a_tall_panel_the_gap_it_crosses);
    RUN_TEST(test_round_reach_at_is_narrower_for_a_smaller_circle);
    RUN_TEST(test_round_cell_span_stops_at_the_ring);
    RUN_TEST(test_round_cell_span_is_cut_to_the_cell);
    RUN_TEST(test_round_cell_span_is_nothing_outside_the_ring);
    RUN_TEST(test_round_header_curves_at_the_top_and_bottom);
    RUN_TEST(test_round_header_below_faces_the_clock);
    RUN_TEST(test_round_header_below_faces_the_middle_without_a_clock);
#else
    RUN_TEST(test_round_row_top_shortens_the_middle_row_on_a_smaller_ring);
#endif
    return UNITY_END();
}
