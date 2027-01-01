/**
 * @file wind_arrow.spec.c
 * @brief Host tests for picking the wind arrow from a compass direction.
 *
 * The phone sends the wind as one of sixteen points. A point with no arrow falls back to the plain wind
 * icon, which says nothing about where the wind is from, so worth pinning are that all sixteen get an arrow
 * of their own and that pointing the other way is exactly half a turn.
 *
 * Run from the lib's folder, with the framework's Unity:
 *   mkdir -p /tmp/inc && ln -sfn "$PWD/src/c" /tmp/inc/panel-kit
 *   cc -std=c11 -Wall -Wextra -I<framework>/tests/c/spec/unity -Ipaf/c/core -I/tmp/inc \
 *      src/c/draw/wind_arrow.spec.c src/c/draw/wind_arrow.c paf/c/core/weather/wind_dir.c \
 *      <framework>/tests/c/spec/unity/unity.c && ./a.out
 */
#include "unity.h"

#include "panel-kit/draw/wind_arrow.h"

void setUp(void) {}
void tearDown(void) {}

/** @brief Half the points once had no arrow, so a wind from the NNE showed a plain icon with no direction. */
void test_wind_arrow_point_gives_every_compass_point_its_own_arrow(void)
{
    static const char *const points[WIND_ARROW_POINTS] = {
        "N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW",
    };

    for (int i = 0; i < WIND_ARROW_POINTS; i++)
    {
        int result = wind_arrow_point(points[i], false);

        TEST_ASSERT_EQUAL_INT_MESSAGE(i, result, points[i]);
    }
}

/** @brief Pointing where the wind is going flips the arrow. A north wind blows south, so its arrow points down. */
void test_wind_arrow_point_turns_half_way_round_when_going(void)
{
    TEST_ASSERT_EQUAL_INT(8, wind_arrow_point("N", true));
    TEST_ASSERT_EQUAL_INT(3, wind_arrow_point("WSW", true));
}

/** @brief With no direction there is no arrow either way round, or an empty reading would claim a north wind. */
void test_wind_arrow_point_has_none_without_a_direction(void)
{
    TEST_ASSERT_EQUAL_INT(-1, wind_arrow_point("", false));
    TEST_ASSERT_EQUAL_INT(-1, wind_arrow_point("", true));
}

int main(void)
{
    UNITY_BEGIN();
    RUN_TEST(test_wind_arrow_point_gives_every_compass_point_its_own_arrow);
    RUN_TEST(test_wind_arrow_point_turns_half_way_round_when_going);
    RUN_TEST(test_wind_arrow_point_has_none_without_a_direction);
    return UNITY_END();
}
