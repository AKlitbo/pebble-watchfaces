/**
 * @file composite_datetime.h
 * @brief The digital clock: a full width bar or a 2x2, each with the time, the date, and a Bluetooth
 * icon. A round watch also has the stacked clock.
 * @ingroup panel_kit_mod_composite
 */
#pragma once
#include "panel-kit/draw/progress_bar.h"

/** @brief The composite datetime panel hooked into the grid so the watchface can show it. */
extern const ModuleDef mod_composite_datetime_def;

#if defined(PBL_ROUND)
/**
 * @brief The stacked clock, a 2x2 with the hour over the minutes and the date beside them. It is drawn for a
 * round watch, whose panels are wide enough for both.
 */
extern const ModuleDef mod_time_stacked_def;
#endif
