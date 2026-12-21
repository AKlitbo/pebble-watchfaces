/**
 * @file health_steps.h
 * @brief The steps panel and its goal bar.
 * @ingroup mosaic_mod_health
 */
#pragma once
#include "mosaic/draw/stat_panel.h"
#include "mosaic/engine/catalog.h"

/**
 * @brief The steps panel. Shows your step count and how close you are to the goal.
 * @ingroup mosaic_mod_health
 */
extern const ModuleDef mod_health_steps_def;

/**
 * @brief The steps goal panel. Your step count with a bar filling toward the goal.
 * @ingroup mosaic_mod_health
 */
extern const ModuleDef mod_health_steps_goal_def;

/**
 * @brief The step count and its goal, for a panel that shows more than one goal.
 * @ingroup mosaic_mod_health
 */
extern const StatPanelDesc health_steps_goal_desc;
