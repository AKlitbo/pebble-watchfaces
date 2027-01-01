/**
 * @file health_shown.c
 * @brief Which health readings the placed panels show. See health_shown.h.
 *
 * @ingroup panel_kit_engine
 */
#include "health_shown.h"

#include <pebble.h>

#include "io/stores/health_store.h"
#include "panel-kit/engine/catalog.h"
#include "settings_schema.h"

/// a panel, and what it reads from the store besides the day's totals
typedef struct
{
    uint8_t module;
    uint8_t shown;
} PanelReads;

// listed by name, so a panel added later that shows a heart rate or the hourly steps has to be put here,
// or it only redraws along with something else
static const PanelReads s_panels[] = {
    {MOD_HEALTH_HEARTRATE, HEALTH_SHOWS_HEART_RATE},
    {MOD_HEALTH_HR_GRAPH, HEALTH_SHOWS_HEART_RATE | HEALTH_SHOWS_HR_HISTORY},
    {MOD_HEALTH_HEART, HEALTH_SHOWS_HEART_RATE | HEALTH_SHOWS_HR_HISTORY},
    {MOD_HEALTH_HR_DAY, HEALTH_SHOWS_HEART_RATE | HEALTH_SHOWS_HR_DAY},
    {MOD_HEALTH_STEPS_GRAPH, HEALTH_SHOWS_STEP_HISTORY},
};

void panel_kit_apply_health_shown(void)
{
    uint8_t shown = 0;
    for (size_t panel = 0; panel < ARRAY_LENGTH(s_panels); panel++)
    {
        if (panel_kit_places_module(s_panels[panel].module))
        {
            shown |= s_panels[panel].shown;
        }
    }
    health_store_set_shown(shown);
}
