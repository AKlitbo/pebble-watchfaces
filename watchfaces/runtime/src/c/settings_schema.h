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
#include "system/role/role_switch.h"
#include "readout/readout.h"
#include "look/look_code.h"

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
 * @brief The desktop of the look on show, checked against the desktops this build has. By day that is
 * the Desktop setting.
 *
 * @return A DesktopId.
 */
uint8_t vscode_desktop(void);

/**
 * @brief The VS Code theme of the look on show. By day that is the Editor Theme setting.
 *
 * @return The theme's number.
 */
uint8_t vscode_theme(void);

/**
 * @brief The Desktop Theme of the look on show, the look of every desktop but VS Code. By day that is
 * the Desktop Theme setting.
 *
 * @return A DesktopTheme.
 */
uint8_t vscode_desktop_theme(void);

/**
 * @brief What a readout slot shows in the look on show, with a pick of Default already swapped for the
 * desktop's own.
 *
 * @param slot The slot.
 * @return A ReadoutId, never READOUT_DEFAULT.
 */
uint8_t vscode_slot(SlotId slot);

/**
 * @brief When night comes, as the wearer set it.
 *
 * @return The schedule.
 */
const RoleSchedule *vscode_role_schedule(void);

/**
 * @brief The Night setup's code as the phone sent it.
 *
 * @return The code, or a marker that reads as no setup.
 */
const char *vscode_night_setup(void);

/**
 * @brief The Quiet Time setup's code as the phone sent it.
 *
 * @return The code, or a marker that reads as no setup.
 */
const char *vscode_quiet_setup(void);

/**
 * @brief Puts a Night or Quiet Time look on show, which every look accessor above then reads from.
 *
 * @param look The look, or NULL for the day look from the ordinary settings. It has to outlive its
 * time on show.
 */
void vscode_set_look(const RuntimeLook *look);

/**
 * @brief The look on show.
 *
 * @return The Night or Quiet Time look, or NULL while the day look is on show.
 */
const RuntimeLook *vscode_look(void);

/** @} */
