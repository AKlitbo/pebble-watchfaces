/**
 * @file plugin_panel.h
 * @brief The Plugin panel: one to three fields of a plugin the wearer picked on the settings page, or one of the
 * Pebble app's complications, in the size, style, header, border, and colour they set for it.
 *
 * Every MOD_PLUGIN id draws through this one def. The id is the panel's watch number, which picks its record in
 * READINGS_PANELS, and the record says which reading slots it shows and how it looks.
 *
 * @ingroup gridlock_mod_plugin
 */
#pragma once
#include "mosaic/engine/catalog.h"

/**
 * @brief Draws a Plugin panel, for every MOD_PLUGIN id.
 */
extern const ModuleDef mod_plugin_def;
