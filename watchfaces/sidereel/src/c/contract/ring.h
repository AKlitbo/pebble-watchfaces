/**
 * @file ring.h
 * @brief The ring Sidereel's panels follow on a round watch. panel-kit/engine/round_rows.h works the rest out.
 *
 * The day track takes the rim, so the ring is 4px in from Gridlock's. The reel needs less room than a column of
 * panels, so the panels run a little past the middle of the watch to meet it.
 *
 * @ingroup watchface-sidereel
 */
#pragma once

#define ROUND_RING 123   ///< the ring's radius, 2px in from the day track
#define ROUND_INNER (-2) ///< from the middle of the watch to a panel's inner edge, below zero for past the middle
