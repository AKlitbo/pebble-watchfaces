/**
 * @file settings_schema.h
 * @brief Sketchbook settings schema, shared by every scene.
 *
 * @ingroup watchface-sketchbook
 */
#pragma once
#include "anim/anim.h"
#include "system/settings/settings.h"
#include "theme/palette_active.h"
#include "stats/spots.h"
#include "layout/quick_view.h"
#include "look/look_code.h"
#include "role/role.h"
#include "system/role/role_switch.h"

/**
 * @addtogroup watchface-sketchbook
 * @{
 */

/**
 * @brief How the face arranges the clock, the date, and the readouts.
 *
 * Three steps along one line, each giving the clock more room by taking something else away.
 */
typedef enum
{
    LAYOUT_STANDARD  = 0, ///< Date under the clock, readouts along the bottom
    LAYOUT_DATE_TOP  = 1, ///< Date up on the strip, readouts kept, clock grows into the gap
    LAYOUT_BIG_CLOCK = 2, ///< Date up on the strip, readouts dropped, clock takes the lot
    LAYOUT_COUNT
} SketchbookLayout;

/**
 * @brief Gets the settings schema for the face.
 *
 * @return A pointer to the schema.
 */
const SettingsSchema *sketchbook_settings_schema(void);

/**
 * @brief Which scene is drawn.
 *
 * The face's own setting rather than the library's, so it carries an id past SETTING_COUNT and is
 * read back here instead of through settings_u8. Like every look accessor here, it reads the Night or
 * Quiet Time look while one is on show, and the saved settings otherwise.
 *
 * @return A SceneId value.
 */
uint8_t sketchbook_scene(void);

/**
 * @brief Which of the three arrangements is in force.
 *
 * A round screen ships one layout. The settings store lives on the phone per app, so a value set on
 * emery follows the wearer across to a gabbro, and the other two layouts exist in the code without
 * ever having been laid out for a circle. Hiding the picker in the config page is cosmetic, and this
 * is the part that holds. On a round screen it is inline, so the compiler drops every branch the
 * other two layouts take.
 *
 * @return A LAYOUT_* value.
 */
#if defined(PBL_ROUND)
static inline uint8_t sketchbook_layout(void)
{
    return LAYOUT_STANDARD;
}
#else
uint8_t sketchbook_layout(void);
#endif

/**
 * @brief Whether the AM/PM marker is drawn at all.
 *
 * Only says anything on a 12-hour clock, since the other formats have no marker.
 *
 * @return True to draw it.
 */
bool sketchbook_show_meridiem(void);

/**
 * @brief What plays a short burst of the scene, besides the face opening.
 *
 * @return ANIM_OFF, ANIM_ON_FLICK, or ANIM_ON_RAISE.
 */
AnimTrigger sketchbook_animation(void);

/**
 * @brief How long a raise has to settle before the burst starts.
 *
 * @return 0 for short, 1 for medium, 2 for long.
 */
uint8_t sketchbook_raise_delay(void);

/**
 * @brief Whether the animation rests at low battery while the watch is off the charger.
 *
 * @return True to rest, the default, or false to keep animating.
 */
bool sketchbook_low_battery_rest(void);

/**
 * @brief What a Quick View card does to the face.
 *
 * The Pebble Round 2 has no choice, so it is inline there and always keeps the readouts.
 *
 * @return Keep Readouts to move the whole face up, Hide Readouts to hide the stats row while the card shows.
 */
#if defined(PBL_ROUND)
static inline QuickViewChoice sketchbook_quick_view(void)
{
    return QUICK_VIEW_KEEP_READOUTS;
}
#else
QuickViewChoice sketchbook_quick_view(void);
#endif

/**
 * @brief What a stats spot reads.
 *
 * The one place a spot's saved pick is read, so the Pebble Round 2's Heart Rate reads as Temperature
 * and the third spot takes Tracks Readout's distance everywhere alike. spot_pick_read has the rules.
 *
 * @param spot Which spot, 0 for the first.
 * @return What it reads, or SPOT_NOTHING for a spot past the row.
 */
SpotPick sketchbook_spot_pick(uint8_t spot);

/**
 * @brief Fills a pick from the look on show, ready for sketchbook_active_theme: its palette, whether it
 * shuffles, and the Shuffle Every row, which every look shares.
 *
 * @param out The pick to fill.
 */
void sketchbook_palette_pick(PalettePick *out);

/**
 * @brief The day look, from the saved settings whatever look is on show. It shuffles while the palette
 * mode is Shuffle.
 *
 * @param out The look.
 */
void sketchbook_day_look(HorizonLook *out);

/**
 * @brief The Clay page's palette swap for a role, as the saved palette rows still hold it.
 *
 * It is on only while the palette mode is Day and Night and the role's Use row is on. The settings page
 * turns both rows off on its first save.
 *
 * @param role ROLE_NIGHT or ROLE_QUIET. Any other role has no swap.
 * @return The swap.
 */
LookOverride sketchbook_clay_swap(Role role);

/**
 * @brief When night comes, as the roles blob holds it.
 *
 * @return The schedule.
 */
const RoleSchedule *sketchbook_role_schedule(void);

/**
 * @brief The Night setup's code as the phone sent it, or "0" or "-" for none.
 *
 * @return The code.
 */
const char *sketchbook_night_setup(void);

/**
 * @brief The Quiet Time setup's code, the same way.
 *
 * @return The code.
 */
const char *sketchbook_quiet_setup(void);

/**
 * @brief Puts a Night or Quiet Time look on show for the look accessors, or the day look back.
 *
 * look.c owns the looks. This only points the accessors at one.
 *
 * @param look The look, held by the caller for as long as it is on show, or NULL for the day look.
 */
void sketchbook_set_look(const HorizonLook *look);

/**
 * @brief The look on show.
 *
 * @return The Night or Quiet Time look, or NULL while the day look is on show.
 */
const HorizonLook *sketchbook_look(void);

/** @} */
