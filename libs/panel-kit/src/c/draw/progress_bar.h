/**
 * @file progress_bar.h
 * @brief The thin progress bar a panel draws along the bottom of its body.
 * @ingroup panel_kit_draw
 */
#pragma once
#include <pebble.h>
#include "contract/contract.h"
#include "panel-kit/engine/catalog.h"

/**
 * @brief Draws a thin progress bar along the bottom of a body box. It outlines the
 * bar and fills it up to the given level.
 *
 * @param gctx The grid context.
 * @param level How full the bar should be from 0 to 100.
 * @param icon_w The width of the icon sharing the row so the bar leaves room for it.
 */
void gh_body_progress_bar(GridCtx *gctx, int level, int icon_w);
