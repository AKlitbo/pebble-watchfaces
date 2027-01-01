/**
 * @file wind_arrow.c
 * @brief The code behind wind_arrow.h.
 * @ingroup panel_kit_draw
 */
#include "panel-kit/draw/wind_arrow.h"
#include "weather/wind_dir.h"

int wind_arrow_point(const char *dir, bool going)
{
    int bearing = wind_bearing(dir);
    if (bearing < 0)
    {
        return -1;
    }

    // the sixteen points are 22.5 degrees apart and the bearing is whole degrees, so round to the nearest
    int point = (bearing * 2 + 22) / 45;
    return (going ? point + WIND_ARROW_POINTS / 2 : point) % WIND_ARROW_POINTS;
}
