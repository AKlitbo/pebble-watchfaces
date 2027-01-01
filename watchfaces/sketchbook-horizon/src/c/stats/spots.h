/**
 * @file spots.h
 * @brief What each stats spot can show, as the number its setting saves, and the choices the row
 * makes from the picks.
 *
 * The watch, the phone, and the settings page all read a spot's pick as one of these numbers, and
 * src/settings-app/models/spots.ts holds the same list for the phone and the page. A saved pick
 * keeps its number across updates, so the list is only ever added to, never renumbered.
 *
 * Everything here works on plain values and needs nothing from the SDK: the pick a spot reads, which
 * spots the row shows, the complications the readings store keeps and the health totals it reads, the
 * mark beside each pick, which form a reading takes, and how a value is fitted to its room.
 * spots.spec.c pins it on the computer.
 *
 * @ingroup watchface-sketchbook
 */
#pragma once
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#include "wire/readings_wire.h"

/**
 * @addtogroup watchface-sketchbook
 * @{
 */

/** @brief How many spots the stats row has. The Pebble Round 2 shows only the first. */
#define SPOT_COUNT 3

/** @brief What a stats spot shows, by the number its STATS_SPOT_ setting saves. */
typedef enum
{
    SPOT_NOTHING             = 0,  ///< the spot is left off the row
    SPOT_TEMPERATURE         = 1,
    SPOT_HEART_RATE          = 2,  ///< read as Temperature on the Pebble Round 2, which has no sensor
    SPOT_STEPS               = 3,
    SPOT_DISTANCE_MILES      = 4,
    SPOT_DISTANCE_KILOMETRES = 5,
    SPOT_COMPLICATION_1      = 6,  ///< the first of five, each the one before plus one
    SPOT_COMPLICATION_2      = 7,
    SPOT_COMPLICATION_3      = 8,
    SPOT_COMPLICATION_4      = 9,
    SPOT_COMPLICATION_5      = 10,
    SPOT_CONDITIONS          = 11,
    SPOT_HIGH_LOW            = 12,
    SPOT_FEELS_LIKE          = 13,
    SPOT_HUMIDITY            = 14,
    SPOT_WIND                = 15,
    SPOT_UV                  = 16,
    SPOT_RAIN_CHANCE         = 17,
    SPOT_PRESSURE            = 18,
    SPOT_DEW_POINT           = 19,
    SPOT_SUNRISE             = 20,
    SPOT_SUNSET              = 21,
    SPOT_SLEEP               = 22,
    SPOT_CALORIES            = 23,
    SPOT_ACTIVE_MINUTES      = 24,
    SPOT_NEXT_ALARM          = 25,
    SPOT_WEEK                = 26,
    SPOT_DAY_OF_YEAR         = 27,
    SPOT_PICK_COUNT                ///< how many picks there are, the enum_count a spot's setting takes
} SpotPick;

/** @brief Spot 1 on a fresh watch. The three defaults make a row of temperature, heart rate, and steps. */
#define SPOT_1_DEFAULT SPOT_TEMPERATURE

/** @brief Spot 2 on a fresh watch. */
#define SPOT_2_DEFAULT SPOT_HEART_RATE

/** @brief Spot 3 on a fresh watch. */
#define SPOT_3_DEFAULT SPOT_STEPS

/** @brief The mark a spot draws beside its text. */
typedef enum
{
    SPOT_ICON_THERMOMETER,
    SPOT_ICON_HEART,
    SPOT_ICON_FEET,
    SPOT_ICON_BATTERY,
    SPOT_ICON_WEATHER,
    SPOT_ICON_CALENDAR,
    SPOT_ICON_MUSIC,
    SPOT_ICON_FINANCE,
    SPOT_ICON_HUMIDITY,
    SPOT_ICON_WIND,
    SPOT_ICON_UV,
    SPOT_ICON_RAIN,
    SPOT_ICON_PRESSURE,
    SPOT_ICON_DEW,
    SPOT_ICON_SUNRISE,
    SPOT_ICON_SUNSET,
    SPOT_ICON_SLEEP,
    SPOT_ICON_CALORIES,
    SPOT_ICON_ACTIVE,
    SPOT_ICON_ALARM,
    SPOT_ICON_PLUGIN,  ///< the generic mark, for a complication no other mark fits
    SPOT_ICON_COUNT
} SpotIcon;

/** @brief The health totals a shown spot needs the store to read, each a flash read a minute. */
typedef enum
{
    SPOT_HEALTH_SLEEP    = 1 << 0,  ///< last night's sleep, for a Sleep spot
    SPOT_HEALTH_ACTIVE   = 1 << 1,  ///< the active minutes, for an Active Minutes spot
    SPOT_HEALTH_CALORIES = 1 << 2,  ///< the active calories, for a Calories spot
} SpotHealthRead;

/** @brief The spots a row shows, in order from the left. */
typedef struct
{
    uint8_t count;               ///< how many show, 0 to SPOT_COUNT
    uint8_t spot[SPOT_COUNT];    ///< which spot each one is, 0 for the first
    SpotPick pick[SPOT_COUNT];   ///< what each one reads
} SpotRow;

/**
 * @brief Whether a text fits where it goes, as the face measures it.
 *
 * @param text The text.
 * @param context What the face handed over with the test.
 * @return True when it fits.
 */
typedef bool (*SpotFits)(const char *text, const void *context);

/**
 * @brief Whether a pick reads one of the Pebble app's complications.
 *
 * @param pick The pick.
 * @return True for Complication 1 to 5.
 */
static inline bool spot_pick_is_complication(SpotPick pick)
{
    return pick >= SPOT_COMPLICATION_1 && pick <= SPOT_COMPLICATION_5;
}

/**
 * @brief Whether a pick reads into the box the three-across row has always kept for it.
 *
 * Temperature, Heart Rate, Steps, and the two distances are the readings the row's boxes were sized
 * for. A complication or any other reading can run longer or take a wider mark, so it keeps to a share
 * of the row with its mark inside it.
 *
 * @param pick The pick.
 * @return True for the row's own readings.
 */
static inline bool spot_pick_keeps_box(SpotPick pick)
{
    return pick >= SPOT_TEMPERATURE && pick <= SPOT_DISTANCE_KILOMETRES;
}

/**
 * @brief The readings store's slot a complication pick reads.
 *
 * @param pick The pick, which spot_pick_is_complication has to pass.
 * @return The slot, 0 for Complication 1.
 */
static inline uint8_t spot_pick_slot(SpotPick pick)
{
    return (uint8_t)(pick - SPOT_COMPLICATION_1);
}

/**
 * @brief The pick a spot reads, from the number its setting saved.
 *
 * Heart Rate reads as Temperature on the Pebble Round 2, which has no sensor. The third spot also
 * carries the Tracks Readout setting from before the spots existed: Steps with the steps mode on
 * miles or kilometres reads as that distance, so a save from then shows the same row. A number past
 * the list reads as Nothing.
 *
 * @param saved The number the spot's setting holds.
 * @param spot Which spot, 0 for the first.
 * @param steps_mode The Tracks Readout setting, a STEPS_MODE_ value.
 * @param round True on the Pebble Round 2.
 * @return What the spot reads.
 */
SpotPick spot_pick_read(uint8_t saved, uint8_t spot, uint8_t steps_mode, bool round);

/**
 * @brief Whether a spot with this pick takes a place on the row.
 *
 * Nothing never does, and Heart Rate does only on a watch that can read one, so a watch without a
 * sensor drops the row to the spots left rather than keeping a spot that only says "--".
 *
 * @param pick What the spot reads.
 * @param has_hr Whether the watch can read a heart rate.
 * @return True when the spot shows.
 */
bool spot_pick_shows(SpotPick pick, bool has_hr);

/**
 * @brief The spots a row shows and what each reads.
 *
 * The Pebble Round 2 shows only the first spot, on its scene, and keeps it whatever the layout says,
 * since the layout is fixed there. The Pebble Time 2 shows every spot spot_pick_shows passes while
 * the layout keeps the row.
 *
 * @param picks What each spot reads, from spot_pick_read.
 * @param row_on Whether the layout keeps the row, false for Clock Only.
 * @param round True on the Pebble Round 2.
 * @param has_hr Whether the watch can read a heart rate.
 * @param[out] out The row.
 */
void spots_row(const SpotPick picks[SPOT_COUNT], bool row_on, bool round, bool has_hr, SpotRow *out);

/**
 * @brief The readings store's mask for a row: one bit for each complication a shown spot reads.
 *
 * @param row The row.
 * @return The mask, bit 0 for Complication 1. 0 when no shown spot reads one.
 */
uint16_t spots_mask(const SpotRow *row);

/**
 * @brief Whether a shown spot reads the health store: the heart rate, the steps, or a distance.
 *
 * @param row The row.
 * @return True when a health change has something on screen to repaint.
 */
bool spots_read_health(const SpotRow *row);

/**
 * @brief The health totals the shown spots need the store to read, past the heart rate and steps it
 * always reads.
 *
 * Each total costs the watch a flash read a minute, so one no shown spot reads is left off.
 *
 * @param row The row.
 * @return The SPOT_HEALTH_ flags, 0 when no shown spot reads a total.
 */
uint8_t spots_health_reads(const SpotRow *row);

/**
 * @brief Whether a shown spot reads the heart rate.
 *
 * @param row The row.
 * @return True when a heart rate change has something on screen to repaint.
 */
bool spots_show_heart_rate(const SpotRow *row);

/**
 * @brief The mark for a complication, from its category first and its property after that.
 *
 * The category is the whole of the slot's name: PHONE is the battery, CALENDAR the calendar, MUSIC
 * and FINANCE their own marks, and WEATHER the weather mark unless the property names a temperature.
 * Another category, such as a home plugin's, goes by words in the property, and then by a timestamp
 * reading as a calendar. Anything else takes the generic mark. The match takes a word that starts
 * with the key, so STARTS AT is a start and TREND is not an end. The phone sends both in capitals.
 *
 * @param name The slot's name, which carries its category, or NULL.
 * @param label The slot's label, which carries its property, or NULL.
 * @param kind The slot's kind, one of the READINGS_KIND_ values.
 * @return The mark.
 */
SpotIcon spot_icon(const char *name, const char *label, uint8_t kind);

/**
 * @brief The mark a spot draws for what it reads.
 *
 * @param pick What the spot reads.
 * @param slot The complication's slot for a complication pick, or NULL when the store holds none.
 * @return The mark. A complication with no slot takes the generic mark.
 */
SpotIcon spot_pick_icon(SpotPick pick, const ReadingSlot *slot);

/**
 * @brief Whether a spot writes its reading in the short form, as 12KMH rather than 12 KM/H.
 *
 * A row of three gives each spot about five characters, and the Pebble Round 2's holder sits in a
 * scene with little room, so both take the short form. A row of two or one has room for the long one.
 *
 * @param shown How many spots the row shows.
 * @param round True on the Pebble Round 2.
 * @return True for the short form.
 */
bool spot_tight(uint8_t shown, bool round);

/**
 * @brief The words a complication that cannot show writes in place of its value, when they fit.
 *
 * WAITING for one waiting on a permission, NOT AVAILABLE for one nothing can read, and UNASSIGNED
 * for a complication with nothing picked in the Pebble app. One whose source has not answered yet
 * has a name and a label and no words, so it shows a dash until the reading comes.
 *
 * @param slot The slot, or NULL for one the store does not hold.
 * @return The words, or NULL for a dash.
 */
const char *spot_reason(const ReadingSlot *slot);

/**
 * @brief Writes a reading's value with its unit, fitted to the room it has.
 *
 * The value keeps its unit while the two fit together, joined straight on for a unit that starts
 * with % or a degree sign and with a space before any other. One that does not fit with it drops the
 * unit, and one that still does not fit loses characters from its end and ends in "...", keeping at
 * least one character. A cut never splits a character that takes more than one byte.
 *
 * @param value The value.
 * @param unit Its unit, or NULL or "" for none.
 * @param fits Whether a text fits.
 * @param context What to hand @p fits.
 * @param[out] out Where the text goes, ended.
 * @param n The size of @p out.
 */
void spot_fit_value(const char *value, const char *unit, SpotFits fits, const void *context, char *out, size_t n);

/** @} */
