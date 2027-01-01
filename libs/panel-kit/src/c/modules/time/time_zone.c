/**
 * @file time_zone.c
 * @brief The clock for the wearer's second time zone, with the place's name as its header.
 * @ingroup panel_kit_mod_time
 */
#include "contract/contract.h"
#include "time_zone.h"
#include "panel-kit/draw/panel_body.h"
#include "panel-kit/readings/units.h"
#include "clock/zone_setting.h"
#include "dev/dev.h"
#include <pebble.h>

static void time_zone_1_body(GridCtx *gctx)
{
    // no zone picked yet, or the picker was cleared, so there is no clock to show
    if (!zone_setting_is_set(panel_kit_time_zone()))
    {
        gh_stat_1x2(gctx, "--:--", NULL, &ICON_GLOBE);
        return;
    }

    char val[16] = "--:--";
    const char *ampm = NULL;

    // get the current UTC time
    time_t now = time(NULL);

    // add the configured offset in minutes
    now += zone_setting_offset(panel_kit_time_zone()) * 60;

    // turn it back into tm with gmtime so it holds the other zone's time
    struct tm *t = gmtime(&now);

    if (t)
    {
        dev_force_time(t);
        ampm = panel_kit_format_clock(val, sizeof(val), t->tm_hour, t->tm_min);
    }

    gh_stat_1x2(gctx, val, ampm, &ICON_GLOBE);
}

static char s_tz_label[13];

static const char *time_zone_1_get_label(ModuleSize size)
{
    (void)size;
    const char *name = zone_setting_label(panel_kit_time_zone());
    // copy up to 12 chars (stopping at comma) and convert to upper case
    int i = 0;
    while (i < 12 && name[i] != '\0' && name[i] != ',')
    {
        char c = name[i];
        if (c >= 'a' && c <= 'z')
        {
            c -= 32;
        }
        s_tz_label[i] = c;
        i++;
    }
    s_tz_label[i] = '\0';
    return s_tz_label[0] ? s_tz_label : "ZONE 1";
}

const ModuleDef mod_time_zone_1_def = {
    .label = "ZONE 1",
    .get_label = time_zone_1_get_label,
    .sizes = SZ_1x2,
    .features = FEATURE_TIME,
    .body = time_zone_1_body
};
