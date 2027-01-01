/**
 * @file health_steps.h
 * @brief The steps panel and its goal bar.
 * @ingroup panel_kit_mod_health
 */
#pragma once
#include "panel-kit/draw/stat_panel.h"
#include "panel-kit/engine/catalog.h"

/**
 * @brief The steps panel. Shows your step count and how close you are to the goal.
 * @ingroup panel_kit_mod_health
 */
extern const ModuleDef mod_health_steps_def;

/**
 * @brief The steps goal panel. Your step count with a bar filling toward the goal.
 * @ingroup panel_kit_mod_health
 */
extern const ModuleDef mod_health_steps_goal_def;

/**
 * @brief The step count and its goal, for a panel that shows more than one goal.
 * @ingroup panel_kit_mod_health
 */
extern const StatPanelDesc health_steps_goal_desc;
