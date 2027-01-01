/**
 * @file plugin_picks.h
 * @brief The slot picks that show a Plugin panel, and the reading slots they keep.
 *
 * A slot can show one of the wearer's Plugin panels, a complication or one field of any plugin, as well as
 * the face's own readouts. Each panel has a watch number, and a pick past the face's own readouts names
 * one, the first number first, so a pick and a `READINGS_PANELS` record line up one for one. This needs
 * nothing from the SDK, so plugin_picks.spec.c pins it on the computer.
 *
 * @ingroup watchface-vscode
 */
#pragma once
#include <stdbool.h>
#include <stdint.h>

#include "wire/readings_panels.h"

/**
 * @addtogroup watchface-vscode
 * @{
 */

/// the first pick that shows a Plugin panel, one past the face's own readouts. readout.h checks it against READOUT_COUNT
#define PLUGIN_PICK_FIRST 24

/// one past the last pick, so every watch number has a pick
#define PLUGIN_PICK_END (PLUGIN_PICK_FIRST + READINGS_PANELS_MAX)

/// a slot holds one line, so a panel shows its first field there and no more
#define PLUGIN_PICK_ROOM 1

/**
 * @brief Whether a pick shows a Plugin panel.
 *
 * @param pick The slot's pick.
 * @return True for one of the panel picks.
 */
static inline bool plugin_pick_is(uint8_t pick)
{
    return pick >= PLUGIN_PICK_FIRST && pick < PLUGIN_PICK_END;
}

/**
 * @brief The watch number a panel pick shows.
 *
 * @param pick The slot's pick, which plugin_pick_is has to pass.
 * @return The watch number, 0 for the first.
 */
static inline uint8_t plugin_pick_number(uint8_t pick)
{
    return (uint8_t)(pick - PLUGIN_PICK_FIRST);
}

/**
 * @brief Adds the reading slots one look's panel picks show to the slots the readings store keeps.
 *
 * Call it for every look the watch can wear. A pick of one of the face's own readouts adds nothing, and so
 * does a panel the settings page placed nothing on.
 *
 * @param[in,out] slots The slots so far, starting from all zero.
 * @param panels The READINGS_PANELS records, unpacked.
 * @param picks What each slot of the look shows.
 * @param count How many slots there are.
 * @param icons Whether the look's desktop draws a reading's icon beside its value.
 */
void plugin_picks_add(ReadingsPanelSlots *slots, const ReadingsPanels *panels, const uint8_t *picks, int count,
                      bool icons);

/** @} */
