/**
 * @file health_calories.h
 * @brief The calories panel and its goal bar.
 * @ingroup mosaic_mod_health
 */
#pragma once
#include "mosaic/draw/stat_panel.h"
#include "mosaic/engine/catalog.h"

/**
 * @brief The calories panel. Shows calories burned and how close you are to the goal.
 * @ingroup mosaic_mod_health
 */
extern const ModuleDef mod_health_calories_def;

/**
 * @brief The calorie goal panel. Your calories with a bar filling toward the goal.
 * @ingroup mosaic_mod_health
 */
extern const ModuleDef mod_health_calories_goal_def;

/**
 * @brief The calories and its goal, for a panel that shows more than one goal.
 * @ingroup mosaic_mod_health
 */
extern const StatPanelDesc health_calories_desc;
