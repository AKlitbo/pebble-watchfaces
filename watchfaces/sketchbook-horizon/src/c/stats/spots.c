/**
 * @file spots.c
 * @brief The choices the stats row makes from the picks, and the fit for a complication's value.
 *
 * @ingroup watchface-sketchbook
 */
#include "stats/spots.h"

#include "system/settings/setting_values.h"
#include "text/cstring_fit.h"
#include "wire/readings_panels.h"

#include <stdio.h>
#include <string.h>

/**
 * @addtogroup watchface-sketchbook
 * @{
 */

/// what a cut value ends in. the hand fonts hold no "…", so it is three full stops
#define SPOT_CUT "..."

SpotPick spot_pick_read(uint8_t saved, uint8_t spot, uint8_t steps_mode, bool round)
{
    if (saved >= SPOT_PICK_COUNT)
    {
        return SPOT_NOTHING;
    }

    SpotPick pick = (SpotPick)saved;

    if (round && pick == SPOT_HEART_RATE)
    {
        return SPOT_TEMPERATURE;
    }

    // the third spot is where Tracks Readout lived, so a steps mode saved before the spots existed
    // still turns its steps into that distance. the page writes the mode back to steps on its first
    // save, so after that the pick alone decides
    if (spot == SPOT_COUNT - 1 && pick == SPOT_STEPS)
    {
        if (steps_mode == STEPS_MODE_MILES)
        {
            return SPOT_DISTANCE_MILES;
        }

        if (steps_mode == STEPS_MODE_KM)
        {
            return SPOT_DISTANCE_KILOMETRES;
        }
    }

    return pick;
}

bool spot_pick_shows(SpotPick pick, bool has_hr)
{
    if (pick == SPOT_NOTHING)
    {
        return false;
    }

    return pick != SPOT_HEART_RATE || has_hr;
}

void spots_row(const SpotPick picks[SPOT_COUNT], bool row_on, bool round, bool has_hr, SpotRow *out)
{
    out->count = 0;

    // the round screen has only the one spot, on the scene, and a layout it cannot change
    int spots = round ? 1 : SPOT_COUNT;
    if (!round && !row_on)
    {
        return;
    }

    for (int spot = 0; spot < spots; spot++)
    {
        if (spot_pick_shows(picks[spot], has_hr))
        {
            out->spot[out->count] = (uint8_t)spot;
            out->pick[out->count] = picks[spot];
            out->count++;
        }
    }
}

uint16_t spots_mask(const SpotRow *row)
{
    uint16_t mask = 0;

    for (int index = 0; index < row->count; index++)
    {
        if (spot_pick_is_complication(row->pick[index]))
        {
            mask |= (uint16_t)(1u << spot_pick_slot(row->pick[index]));
        }
    }

    return mask;
}

bool spots_read_health(const SpotRow *row)
{
    for (int index = 0; index < row->count; index++)
    {
        SpotPick pick = row->pick[index];
        if (pick == SPOT_HEART_RATE || pick == SPOT_STEPS || pick == SPOT_DISTANCE_MILES ||
            pick == SPOT_DISTANCE_KILOMETRES || pick == SPOT_SLEEP || pick == SPOT_CALORIES ||
            pick == SPOT_ACTIVE_MINUTES)
        {
            return true;
        }
    }

    return false;
}

uint8_t spots_health_reads(const SpotRow *row)
{
    uint8_t reads = 0;

    for (int index = 0; index < row->count; index++)
    {
        switch (row->pick[index])
        {
            case SPOT_SLEEP:          reads |= SPOT_HEALTH_SLEEP; break;
            case SPOT_ACTIVE_MINUTES: reads |= SPOT_HEALTH_ACTIVE; break;
            case SPOT_CALORIES:       reads |= SPOT_HEALTH_CALORIES; break;
            default:                  break;
        }
    }

    return reads;
}

bool spots_show_heart_rate(const SpotRow *row)
{
    for (int index = 0; index < row->count; index++)
    {
        if (row->pick[index] == SPOT_HEART_RATE)
        {
            return true;
        }
    }

    return false;
}

/**
 * @brief Whether two texts are the same.
 *
 * The phone sends a slot's words in capitals, and the characters it keeps have no lowercase, so the
 * bytes compare as they are.
 */
static bool same_word(const char *text, const char *word)
{
    if (!text)
    {
        return false;
    }

    while (*text && *word && *text == *word)
    {
        text++;
        word++;
    }

    return *text == '\0' && *word == '\0';
}

/**
 * @brief Whether a word in the text starts with the key.
 *
 * A word starts the text or follows a character that is not a letter, so TEMP finds FEELS TEMP and
 * TEMPERATURE but END does not find TREND.
 */
static bool has_word(const char *text, const char *key)
{
    if (!text)
    {
        return false;
    }

    bool word_start = true;
    for (const char *at = text; *at; at++)
    {
        bool is_letter = *at >= 'A' && *at <= 'Z';

        if (word_start && is_letter)
        {
            size_t length = 0;
            while (key[length] && at[length] == key[length])
            {
                length++;
            }

            if (key[length] == '\0')
            {
                return true;
            }
        }

        word_start = !is_letter;
    }

    return false;
}

/** @brief Whether a word in the text starts with any of the keys. */
static bool has_any(const char *text, const char *const *keys, size_t count)
{
    for (size_t index = 0; index < count; index++)
    {
        if (has_word(text, keys[index]))
        {
            return true;
        }
    }

    return false;
}

SpotIcon spot_icon(const char *name, const char *label, uint8_t kind)
{
    // the Pebble app's own categories, whole, as the phone names them
    if (same_word(name, "WEATHER"))
    {
        return has_word(label, "TEMP") ? SPOT_ICON_THERMOMETER : SPOT_ICON_WEATHER;
    }

    if (same_word(name, "PHONE"))
    {
        return SPOT_ICON_BATTERY;
    }

    if (same_word(name, "CALENDAR"))
    {
        return SPOT_ICON_CALENDAR;
    }

    if (same_word(name, "MUSIC"))
    {
        return SPOT_ICON_MUSIC;
    }

    if (same_word(name, "FINANCE"))
    {
        return SPOT_ICON_FINANCE;
    }

    // any other plugin's category says nothing the face knows, so the property's words decide
    static const char *const weather_words[] = {"CONDITION", "HUMIDITY", "WIND", "RAIN", "UV", "PRESSURE"};
    static const char *const calendar_words[] = {"START", "END", "EVENT"};

    if (has_word(label, "BATTERY"))
    {
        return SPOT_ICON_BATTERY;
    }

    if (has_word(label, "TEMP"))
    {
        return SPOT_ICON_THERMOMETER;
    }

    if (has_word(label, "STEP"))
    {
        return SPOT_ICON_FEET;
    }

    if (has_word(label, "HEART"))
    {
        return SPOT_ICON_HEART;
    }

    if (has_any(label, weather_words, sizeof(weather_words) / sizeof(weather_words[0])))
    {
        return SPOT_ICON_WEATHER;
    }

    if (kind == READINGS_KIND_TIMESTAMP || has_any(label, calendar_words, sizeof(calendar_words) / sizeof(calendar_words[0])))
    {
        return SPOT_ICON_CALENDAR;
    }

    return SPOT_ICON_PLUGIN;
}

SpotIcon spot_pick_icon(SpotPick pick, const ReadingSlot *slot)
{
    switch (pick)
    {
        case SPOT_TEMPERATURE:
            return SPOT_ICON_THERMOMETER;
        case SPOT_HEART_RATE:
            return SPOT_ICON_HEART;
        case SPOT_STEPS:
        case SPOT_DISTANCE_MILES:
        case SPOT_DISTANCE_KILOMETRES:
            return SPOT_ICON_FEET;
        // the readings with no mark of their own share the nearest one, as Runtime's readouts do
        case SPOT_CONDITIONS:     return SPOT_ICON_WEATHER;
        case SPOT_HIGH_LOW:       return SPOT_ICON_THERMOMETER;
        case SPOT_FEELS_LIKE:     return SPOT_ICON_THERMOMETER;
        case SPOT_HUMIDITY:       return SPOT_ICON_HUMIDITY;
        case SPOT_WIND:           return SPOT_ICON_WIND;
        case SPOT_UV:             return SPOT_ICON_UV;
        case SPOT_RAIN_CHANCE:    return SPOT_ICON_RAIN;
        case SPOT_PRESSURE:       return SPOT_ICON_PRESSURE;
        case SPOT_DEW_POINT:      return SPOT_ICON_DEW;
        case SPOT_SUNRISE:        return SPOT_ICON_SUNRISE;
        case SPOT_SUNSET:         return SPOT_ICON_SUNSET;
        case SPOT_SLEEP:          return SPOT_ICON_SLEEP;
        case SPOT_CALORIES:       return SPOT_ICON_CALORIES;
        case SPOT_ACTIVE_MINUTES: return SPOT_ICON_ACTIVE;
        case SPOT_NEXT_ALARM:     return SPOT_ICON_ALARM;
        case SPOT_WEEK:           return SPOT_ICON_CALENDAR;
        case SPOT_DAY_OF_YEAR:    return SPOT_ICON_CALENDAR;
        default:
            return slot ? spot_icon(slot->name, slot->label, slot->kind) : SPOT_ICON_PLUGIN;
    }
}

bool spot_tight(uint8_t shown, bool round)
{
    return round || shown >= SPOT_COUNT;
}

const char *spot_reason(const ReadingSlot *slot)
{
    if (!slot)
    {
        return NULL;
    }

    // an empty slot with a pick keeps its category and property while its source has not answered,
    // so only one with neither has nothing picked in the Pebble app
    if (slot->kind == READINGS_KIND_EMPTY && (slot->name[0] || slot->label[0]))
    {
        return NULL;
    }

    return readings_reason(slot->kind, true);
}

/** @brief Whether a unit joins its number with no space, as 74% and 21°C do. */
static bool unit_joins(const char *unit)
{
    // a degree sign is two bytes in UTF-8
    return unit[0] == '%' || ((unsigned char)unit[0] == 0xC2 && (unsigned char)unit[1] == 0xB0);
}

/** @brief Where the last character of a text starts, backing up over the bytes that carry on a longer one. */
static size_t last_character(const char *text, size_t length)
{
    size_t at = length - 1;
    while (at > 0 && ((unsigned char)text[at] & 0xC0) == 0x80)
    {
        at--;
    }

    return at;
}

void spot_fit_value(const char *value, const char *unit, SpotFits fits, const void *context, char *out, size_t n)
{
    if (n == 0)
    {
        return;
    }

    if (unit && unit[0])
    {
        // a value and unit too long for the buffer would come out cut short, so they only go together when whole
        int written = snprintf(out, n, unit_joins(unit) ? "%s%s" : "%s %s", value, unit);
        if (written >= 0 && (size_t)written < n && fits(out, context))
        {
            return;
        }
    }

    cstring_fit_whole(out, value, n);
    if (fits(out, context))
    {
        return;
    }

    // each round leaves out the last character and tries the rest with the dots after it
    size_t length = strlen(out);
    while (length > 0)
    {
        size_t cut = last_character(out, length);

        // the value is down to one character, which stays with its dots whether they fit or not
        bool last = cut == 0;
        if (last)
        {
            cut = length;
        }

        // a space left before the dots would let the text wrap there and hide them on the next line,
        // and a full stop would run into them, so 254.10 cuts to 254... rather than 254....
        size_t end = cut;
        while (!last && end > 1 && (out[end - 1] == ' ' || out[end - 1] == '.'))
        {
            end--;
        }

        if (end + sizeof(SPOT_CUT) <= n)
        {
            memcpy(out + end, SPOT_CUT, sizeof(SPOT_CUT));
            if (last || fits(out, context))
            {
                return;
            }
        }

        // a buffer with no room for the dots keeps the one character alone
        if (last)
        {
            return;
        }

        // the spaces and stops the dots would have covered go with the character, so the next round ends on
        // a letter or a digit
        length = end;
        out[length] = '\0';
    }
}

/** @} */
