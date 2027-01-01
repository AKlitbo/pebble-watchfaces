/**
 * @file plugin_picks.c
 * @brief The reading slots a look's panel picks keep.
 *
 * @ingroup watchface-vscode
 */
#include "readout/plugin_picks.h"

void plugin_picks_add(ReadingsPanelSlots *slots, const ReadingsPanels *panels, const uint8_t *picks, int count,
                      bool icons)
{
    for (int slot = 0; slot < count; slot++)
    {
        if (plugin_pick_is(picks[slot]))
        {
            readings_panel_slots_add(slots, &panels->panel[plugin_pick_number(picks[slot])], PLUGIN_PICK_ROOM, icons);
        }
    }
}
