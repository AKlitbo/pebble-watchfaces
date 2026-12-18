#pragma once
#include "mosaic/draw/common.h"

/**
 * @file composite_datetime.h
 * @brief The full-width bar showing the time, the date beside it, and a Bluetooth icon
 * in the corner.
 * @ingroup mosaic_mod_composite
 */

/** @brief The composite datetime panel hooked into the grid so the watchface can show it. */
extern const ModuleDef mod_composite_datetime_def;

#if defined(PBL_ROUND)
/**
 * @brief The stacked clock, a 2x2 with the hour over the minutes and the date beside them. It is drawn for a
 * round watch, whose panels are wide enough for both.
 */
extern const ModuleDef mod_time_stacked_def;
#endif
