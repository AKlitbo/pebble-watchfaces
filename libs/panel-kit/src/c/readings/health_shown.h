/**
 * @file health_shown.h
 * @brief Tells the health store which readings the placed panels show.
 *
 * The store keeps the heart rate, its graph, and its day up to date whatever is placed, so a panel
 * that comes up later has its data. Without this, each new heart rate would redraw the watch even
 * with nothing on any layout showing it.
 *
 * Which panels are placed comes from panel_kit_places_module, in panel-kit/layout/layout_switch.h.
 *
 * @ingroup panel_kit_engine
 */
#pragma once

/**
 * @brief Tells the store again which readings are shown.
 *
 * Call at launch once the settings are loaded, and from the face's settings handler.
 */
void panel_kit_apply_health_shown(void);
