/**
 * @file health_activity.h
 * @brief The activity panel and its goal bar.
 * @ingroup mosaic_mod_health
 */
#pragma once
#include "mosaic/draw/stat_panel.h"
#include "mosaic/engine/catalog.h"

/**
 * @brief The activity panel. Shows your active minutes and how close you are to the goal.
 * @ingroup mosaic_mod_health
 */
extern const ModuleDef mod_health_activity_def;

/**
 * @brief The activity goal panel. Your active minutes with a bar filling toward the goal.
 * @ingroup mosaic_mod_health
 */
extern const ModuleDef mod_health_activity_goal_def;

/**
 * @brief The active minutes and its goal, for a panel that shows more than one goal.
 * @ingroup mosaic_mod_health
 */
extern const StatPanelDesc health_activity_desc;
