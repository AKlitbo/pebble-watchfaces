/**
 * @file catalog.h
 * @brief The module catalogue. Each module is just data: a label, the sizes it comes in,
 * and a function that paints its body. The engine frames them. Modules never talk to
 * services on their own.
 *
 * @ingroup panel_kit_engine
 */
#pragma once
#include <pebble.h>

/**
 * @addtogroup panel_kit_engine
 * @{
 */

/**
 * @brief Every module type. The order gets saved to storage, so only ever add to the end.
 */
typedef enum
{
    MOD_EMPTY,
    MOD_COMPOSITE_DATETIME,
    MOD_SYSTEM_BATTERY,
    MOD_WEATHER_CURRENT,
    MOD_WEATHER_TEMPERATURE,
    MOD_HEALTH_HEARTRATE,
    MOD_HEALTH_STEPS,
    MOD_HEALTH_CALORIES,
    MOD_HEALTH_SLEEP,
    MOD_HEALTH_ACTIVITY,
    MOD_WEATHER_HUMIDITY,
    MOD_WEATHER_WIND,
    MOD_WEATHER_SUNRISE,
    MOD_WEATHER_SUNSET,
    MOD_WEATHER_DAYLIGHT,
    MOD_WEATHER_CONDITIONS,
    MOD_TIME_BEATS,
    MOD_TIME_DATE,
    MOD_TIME_CLOCK,
    MOD_TIME_ZONE_1,
    MOD_TIME_ANALOG,
    MOD_WEATHER_UV,
    MOD_WEATHER_HILO,
    MOD_WEATHER_PRECIP,
    MOD_HEALTH_DISTANCE,
    MOD_WEATHER_FORECAST_HOURLY,
    MOD_WEATHER_FORECAST_DAILY,
    MOD_WEATHER_NOW,
    MOD_WEATHER_SOLAR,
    MOD_STOCK_QUOTE,
    MOD_STOCK_WATCHLIST,
    MOD_SYSTEM_CONNECTION,
    MOD_HEALTH_HR_GRAPH,
    MOD_TIME_MOON,
    MOD_SYSTEM_QUIET,
    MOD_WEATHER_FEELS_LIKE,
    MOD_WEATHER_PRESSURE,
    MOD_WEATHER_DEW_POINT,
    MOD_TIME_DATETIME,  ///< retired slot, kept so the ids after it never shift
    MOD_HEALTH_STEPS_GRAPH,
    MOD_CALENDAR_COUNTDOWN,
    MOD_CALENDAR_AGENDA,
    MOD_CALENDAR_FREEBUSY,
    MOD_TIME_WEEKNUM,
    MOD_TIME_DAYOFYEAR,
    MOD_TIME_EPOCH,
    MOD_TIME_YEAREND,
    MOD_TIME_WEEKDAY_DOTS,
    MOD_TIME_MOON_COUNTDOWN,
    MOD_TIME_MONTH,
    MOD_TIME_JULIAN,
    MOD_TIME_WEEKSLEFT,
    MOD_SYSTEM_STATUS,
    MOD_TIME_HOUR_BIG,
    MOD_TIME_MIN_BIG,
    MOD_TIME_BIGCLOCK,
    MOD_SYSTEM_ALARM,
    MOD_TIME_YEAR_PROGRESS,
    MOD_TIME_DAY_PROGRESS,
    MOD_TIME_HOUR_PROGRESS,
    MOD_TIME_WEEK_PROGRESS,
    MOD_HEALTH_STEPS_GOAL,
    MOD_HEALTH_DISTANCE_GOAL,
    MOD_HEALTH_CALORIES_GOAL,
    MOD_HEALTH_SLEEP_GOAL,
    MOD_HEALTH_ACTIVITY_GOAL,
    MOD_HEALTH_HRV,
    MOD_HEALTH_HRV_TREND,
    MOD_HEALTH_HEART,
    MOD_HEALTH_HRV_NIGHT,
    MOD_HEALTH_HRV_HISTORY,
    MOD_HEALTH_HRV_STATES,
    MOD_HEALTH_HRV_DAY,
    MOD_HEALTH_HRV_TUNING,
    MOD_HEALTH_HR_DAY,
    MOD_SYSTEM_PHONE_BATTERY,
    MOD_SYSTEM_BATTERY_PAIR,
    MOD_MUSIC_NOW_PLAYING,
    MOD_TIME_STACKED,
    MOD_HEALTH_GOALS,
    MOD_PLUGIN_1,  ///< the Plugin panels, one for each watch number READINGS_PANELS holds, in order
    MOD_PLUGIN_2,
    MOD_PLUGIN_3,
    MOD_PLUGIN_4,
    MOD_PLUGIN_5,
    MOD_PLUGIN_6,
    MOD_PLUGIN_7,
    MOD_PLUGIN_8,
    MOD_PLUGIN_9,
    MOD_PLUGIN_10,
    MOD_PLUGIN_11,
    MOD_PLUGIN_12,
    MOD_PLUGIN_13,
    MOD_PLUGIN_14,
    MOD_PLUGIN_15,
    MOD_PLUGIN_16,
    MOD_TYPE_COUNT
} ModuleType;

/**
 * @brief Whether a module is one of the Plugin panels, which set their own header, border, and colour.
 *
 * @param type The module type.
 * @return True for MOD_PLUGIN_1 to MOD_PLUGIN_16.
 */
static inline bool module_is_plugin(ModuleType type)
{
    return type >= MOD_PLUGIN_1 && type <= MOD_PLUGIN_16;
}

/**
 * @brief How many rows a table kept by module id holds.
 *
 * The sixteen Plugin panels draw through one def with one Vibrant colour, and the Look string never carries
 * a record for them, so they share MOD_PLUGIN_1's row and a table stops there. module_row gives the row.
 */
#define MOD_ROW_COUNT (MOD_PLUGIN_1 + 1)

// ids are saved in layouts, so a new module goes on the end. one after the Plugin panels would sit past every
// table's last row, so the Plugin panels have to stay the end of the list
_Static_assert(MOD_PLUGIN_16 + 1 == MOD_TYPE_COUNT, "the Plugin panels must stay the last ids, since tables stop at MOD_ROW_COUNT");

/**
 * @brief The row a module's entry sits on in a table of MOD_ROW_COUNT rows.
 *
 * @param type The module type, below MOD_TYPE_COUNT.
 * @return MOD_PLUGIN_1 for any Plugin panel, and the type itself for every other module.
 */
static inline uint8_t module_row(ModuleType type)
{
    return (uint8_t)(module_is_plugin(type) ? MOD_PLUGIN_1 : type);
}

/**
 * @brief A cell's exact footprint: height (rows) by width (columns), to match the HxW
 * naming people see. A module says which of these it is allowed to use, and each one
 * gets its own pixel tweaks.
 *
 * The order is the bit position the SZ_* flags use, so only ever add to the end.
 */
typedef enum
{
    MSIZE_1x2,  ///< small and half width
    MSIZE_2x2,  ///< big and half width
    MSIZE_1x4,  ///< small and full width (the full width row's footprint)
    MSIZE_2x4,  ///< big and full width
    MSIZE_COUNT
} ModuleSize;

// allowed-size bits for ModuleDef.sizes
#define SZ_1x2 (1 << MSIZE_1x2)
#define SZ_2x2 (1 << MSIZE_2x2)
#define SZ_1x4 (1 << MSIZE_1x4)
#define SZ_2x4 (1 << MSIZE_2x4)

typedef struct GridCtx GridCtx;

/**
 * @brief Which feature hub or hubs a module reads from, kept as a bitmask. A module
 * can read several (e.g. the composite datetime panel reads time and bluetooth). Each face turns them into
 * its cell's repaint tags, so a change in one hub only repaints the panels that read it.
 */
typedef enum
{
    FEATURE_NONE    = 0,
    FEATURE_TIME    = 1 << 0,
    FEATURE_WEATHER = 1 << 1,
    FEATURE_HEALTH  = 1 << 2,
    FEATURE_SYSTEM  = 1 << 3,
    FEATURE_STOCK   = 1 << 4,
    FEATURE_CALENDAR = 1 << 5,
    FEATURE_PHONE   = 1 << 6,
    FEATURE_MUSIC   = 1 << 7,
    FEATURE_READINGS = 1 << 8,
} ModuleFeature;

/**
 * @brief A module's own colours, from the VIBRANT table or the wearer's picks for CUSTOM. Any field
 * left as GColorClear just uses the mono base, so a module only needs to set the bits it wants coloured.
 */
typedef struct
{
    GColor accent;   ///< the header block, border, hatch, and progress colour
    GColor value;    ///< the big readout
    GColor icon;     ///< the recoloured icon
    GColor subtitle; ///< the caption line
} ModuleColors;

/**
 * @brief How one placed panel asks to look, for a panel whose header, border, and colour are its own
 * settings rather than the face's.
 *
 * Only the Plugin panels have one. The engine starts it zeroed and has plugin_panel_look fill it in before it
 * draws the frame. A field left zeroed keeps what the engine does for any other panel.
 */
typedef struct
{
    const char *label; ///< the header's words, or NULL for the def's own. They have to last until the panel has drawn
    bool headerless;   ///< true to draw it with no header
    bool borderless;   ///< true to draw it with no border
    ModuleColors colors; ///< the panel's own colours, each GColorClear to keep the theme's for that part
    GColor background;   ///< what the panel's box is filled with, or GColorClear to keep the theme's
} PanelLook;

/**
 * @brief How the engine draws one module.
 *
 * A module gives a label for the header and a body that paints the area under it (e.g. the
 * battery gauge draws its own gauge). The engine wraps it in the shared frame.
 *
 * sizes is the bitmask of ModuleSize values the module is allowed to take. The layout
 * engine drops any cell whose module is not allowed at its size, so a broken LAYOUT
 * string can never leave a module stuck in a size it was not built for.
 *
 * A module can also be drawn with no header strip: the engine keeps the border, skips the
 * header and hands body the whole tile, so gctx->body is 14px taller and gctx->headerless is
 * set. A module only cares if its layout shifts (e.g. the analog clock swaps to its tall
 * plate). Most just get the roomier body. headerless_sizes forces that for the sizes in the
 * mask (e.g. the clock bar's 1x4), and the per-module header toggle turns it on for any size.
 * Either way the engine still paints the frame, so every module goes through one drawing path.
 *
 * theme_alias lets a grouped panel take another module's Vibrant colours: the daily forecast reads
 * as the hourly panel, the watchlist as the stock panel. Its Look colours stay its own. 0
 * (MOD_EMPTY) means use its own.
 */
typedef struct
{
    const char *label;                    ///< the header label
    const char *(*get_label)(ModuleSize size); ///< header label worked out by size, or NULL to use label
    uint8_t     sizes;                    ///< bitmask of ModuleSize values this module allows
    ModuleFeature features;               ///< which hubs this module reads from, as a bitmask
    void (*body)(GridCtx *gctx);          ///< paints the area under the header, or the whole tile when headerless
    uint8_t headerless_sizes;             ///< bitmask of sizes always drawn with no header (0 means none)
    /// those of them that keep it at the top or bottom of a round watch, where it follows the ring
    uint8_t curved_sizes;
    uint8_t theme_alias;                  ///< take this module's Vibrant colours (0 means use its own)
    /// keeps its usual 2x2 layout in the middle of a round watch rather than hugging the middle line.
    /// a panel without it only builds that layout for a square watch
    bool        own_quarter;
} ModuleDef;

/**
 * @brief Whether a module is allowed to take a given size.
 *
 * @param type The module type.
 * @param size The cell size.
 * @return True when the module says it allows that size.
 */
bool module_allows_size(ModuleType type, ModuleSize size);

/** @brief The panels a face carries, by module_row. Each face has its own, in its contract/catalog.c, and a panel it
 * leaves out is NULL. */
extern const ModuleDef *const panel_kit_module_defs[MOD_ROW_COUNT];

/**
 * @brief Looks up the description for a module type.
 *
 * @param type The module type.
 * @return The description, or an empty one that comes in no size for a panel the face leaves out.
 */
const ModuleDef *module_def(ModuleType type);

/**
 * @brief Frees every picture the panels were holding onto, the current weather's and the shared icons.
 */
void modules_cleanup(void);

/** @} */
