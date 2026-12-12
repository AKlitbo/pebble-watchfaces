/**
 * @file settings_schema.h
 * @brief runtime-emery settings schema.
 *
 * A brand-new face that ships its fields from day one, so it starts clean at
 * version 1 with no migration history.
 *
 * @ingroup watchface-vscode
 */
#pragma once
#include "system/settings/settings.h"
#include "readout/readout.h"

/**
 * @addtogroup watchface-vscode
 * @{
 */

/**
 * @brief Gets the settings schema for this face.
 *
 * @return A pointer to the schema.
 */
const SettingsSchema *vscode_settings_schema(void);

/**
 * @brief The Desktop setting, checked against the desktops this build has.
 *
 * @return A DesktopId.
 */
uint8_t vscode_desktop(void);

/**
 * @brief The Desktop Theme setting, the look of every desktop but VS Code.
 *
 * @return A DesktopTheme.
 */
uint8_t vscode_desktop_theme(void);

/**
 * @brief What a readout slot shows, with a pick of Default already swapped for the desktop's own.
 *
 * @param slot The slot.
 * @return A ReadoutId, never READOUT_DEFAULT.
 */
uint8_t vscode_slot(SlotId slot);

/** @} */
