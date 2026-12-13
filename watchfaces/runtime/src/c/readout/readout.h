/**
 * @file readout.h
 * @brief The readouts the wearer can put in a desktop's four slots, with each one's name, glyph, and
 * text.
 *
 * @ingroup watchface-vscode
 */
#pragma once
#include <pebble.h>

/**
 * @addtogroup watchface-vscode
 * @{
 */

/** @brief The four readout slots every desktop has, numbered left to right and then down. */
typedef enum
{
    SLOT_1,
    SLOT_2,
    SLOT_3,
    SLOT_4,
    SLOT_COUNT
} SlotId;

/** @brief What a slot can show. A saved pick is its number, so a new one goes on the end. */
typedef enum
{
    READOUT_DEFAULT,  ///< whatever the desktop starts the slot with
    READOUT_CONDITIONS,
    READOUT_TEMPERATURE,
    READOUT_HEART,
    READOUT_STEPS,
    READOUT_HIGH_LOW,
    READOUT_FEELS_LIKE,
    READOUT_HUMIDITY,
    READOUT_WIND,
    READOUT_UV,
    READOUT_RAIN_CHANCE,
    READOUT_PRESSURE,
    READOUT_DEW_POINT,
    READOUT_SUNRISE,
    READOUT_SUNSET,
    READOUT_SLEEP,
    READOUT_CALORIES,
    READOUT_ACTIVE,
    READOUT_ALARM,
    READOUT_WEEK,
    READOUT_DAY_OF_YEAR,
    READOUT_EMPTY,
    READOUT_DISTANCE_KM,
    READOUT_DISTANCE_MI,
    READOUT_COUNT
} ReadoutId;

/** @brief What a readout reads, which picks its colour. */
typedef enum
{
    READOUT_KIND_WEATHER,
    READOUT_KIND_HEART,
    READOUT_KIND_OTHER,
    READOUT_KIND_COUNT
} ReadoutKind;

/** @brief How a desktop names a readout, which also says how much room its value has. */
typedef enum
{
    READOUT_FORM_GLYPH,     ///< a 12px glyph, with the value written out in full
    READOUT_FORM_CODE,      ///< up to three capitals, such as WND, with the value kept to seven letters
    READOUT_FORM_TITLE,     ///< its full name, such as Heart Rate, with the value written out in full
    READOUT_FORM_WORD,      ///< a lowercase word, such as sunrise, with the value kept to seven letters
    READOUT_FORM_VARIABLE,  ///< up to four letters and a colon, such as wind:, with the value kept to seven letters
} ReadoutForm;

/**
 * @brief What a readout reads.
 *
 * @param readout The ReadoutId.
 * @return The kind, which picks the readout's colour.
 */
ReadoutKind readout_kind(uint8_t readout);

/**
 * @brief The name a desktop writes beside a readout.
 *
 * @param readout The ReadoutId.
 * @param form How the desktop names its readouts.
 * @return The name, or an empty string for a form with glyphs or for an empty slot.
 */
const char *readout_name(uint8_t readout, ReadoutForm form);

/**
 * @brief The glyph for a readout, which for the conditions follows the weather.
 *
 * @param readout The ReadoutId.
 * @return The icon's resource id, or 0 for an empty slot.
 */
uint32_t readout_glyph(uint8_t readout);

/**
 * @brief Write a readout's value, or "--" when there is no reading. An empty slot writes nothing.
 *
 * @param readout The ReadoutId.
 * @param form How the desktop names its readouts, which says whether the value is written tightly.
 * @param[out] out Where the value goes.
 * @param n The size of `out`.
 */
void readout_write(uint8_t readout, ReadoutForm form, char *out, size_t n);

/** @} */
