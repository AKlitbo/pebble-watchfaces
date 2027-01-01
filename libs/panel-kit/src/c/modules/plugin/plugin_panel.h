/**
 * @file plugin_panel.h
 * @brief The Plugin panel: one to three fields of a plugin the wearer picked on the settings page, or one of the
 * Pebble app's complications, in the size, style, header, border, and colour they set for it.
 *
 * Every MOD_PLUGIN id draws through this one def. The id is the panel's watch number, which picks its record in
 * READINGS_PANELS, and the record says which reading slots it shows and how it looks. A face lists the ids its
 * cells can hold in its own catalogue, and starts the readings store with plugin_panels_readings().
 *
 * @ingroup panel_kit_mod_plugin
 */
#pragma once
#include "io/stores/readings_store.h"
#include "panel-kit/engine/catalog.h"

/**
 * @addtogroup panel_kit_mod_plugin
 * @{
 */

/**
 * @brief Draws a Plugin panel, for every MOD_PLUGIN id.
 */
extern const ModuleDef mod_plugin_def;

/**
 * @brief Fills in how one placed Plugin panel looks: its border, its colours, and its header's words, or
 * no header. The engine calls it for every MOD_PLUGIN id before it draws the frame.
 *
 * @param module The panel's MOD_PLUGIN id.
 * @param[out] look Starts zeroed. A free number leaves it that way, so it draws in the theme's colours.
 */
void plugin_panel_look(ModuleType module, PanelLook *look);

/**
 * @brief What the readings store starts or reconfigures with for the placed Plugin panels.
 *
 * The store is always live, even with no panel placed. Its mask then says it shows nothing, so the phone
 * ends a subscription an earlier layout asked for and asks for no permission. The mask holds the slots of
 * every panel on the day, night, and Quiet Time layouts, since those are the only ones that reach the
 * watch, so a panel the settings page keeps on a spare layout asks for nothing until that layout is given
 * a job.
 *
 * @return The store's config: live, the placed panels' slots, the size the panels draw icons at, and the slots
 *   past each panel's first field, which draw no icon.
 */
ReadingsConfig plugin_panels_readings(void);

/**
 * @brief Whether any reading the face shows is a moment the watch writes as a time.
 *
 * A panel's repaint tags come from its def when the grid is built, so a reading cannot add the time tag
 * on its own. A moment reads as a clock time under a day away and a weekday past it, so a face adds
 * FEATURE_READINGS to its minute tick while this holds.
 *
 * @return True when a shown slot holds a moment.
 */
bool plugin_panels_show_a_moment(void);

/** @} */
