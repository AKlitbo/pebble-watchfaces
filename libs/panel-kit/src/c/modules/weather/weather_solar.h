/**
 * @file weather_solar.h
 * @brief The "Sun" module. One module, two looks depending on the slot it lands in: a 1x2
 * countdown to the next sun event, and a 2x2 sun-on-an-arc visual with the rise and set times.
 * @ingroup panel_kit_mod_weather
 */
#pragma once
#include <pebble.h>
#include "panel-kit/engine/catalog.h"

/** @brief The sun panel the grid can drop in at 1x2 or 2x2. */
extern const ModuleDef mod_weather_solar_def;
