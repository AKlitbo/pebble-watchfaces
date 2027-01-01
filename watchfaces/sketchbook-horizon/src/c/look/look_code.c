/**
 * @file look_code.c
 * @brief Reading a setup code into a look, with the framework's reader doing the walk, and the Clay page's
 * palette swap made into a look while the watch has no code.
 *
 * @ingroup watchface-sketchbook
 */
#include "look_code.h"

#include "role/setup_code.h"

bool look_code_parse(const char *code, HorizonLook *out)
{
    static const int limits[LOOK_CODE_NUMBERS] = {
        LOOK_CODE_SCENES, LOOK_CODE_PALETTES, LOOK_CODE_SHUFFLE, LOOK_CODE_LAYOUTS,
        LOOK_CODE_PICKS, LOOK_CODE_PICKS, LOOK_CODE_PICKS, LOOK_CODE_QUICK_VIEWS,
    };
    uint8_t numbers[LOOK_CODE_NUMBERS];
    const char *cursor = code;

    // the reader can leave part of a refused run in numbers, so the look is only filled on a whole one
    if (!code || !setup_code_numbers(&cursor, limits, LOOK_CODE_NUMBERS, '\0', numbers))
    {
        return false;
    }

    out->scene = numbers[0];
    out->palette = numbers[1];
    out->shuffle = numbers[2];
    out->layout = numbers[3];

    for (int spot = 0; spot < LOOK_CODE_SPOTS; spot++)
    {
        out->spots[spot] = numbers[4 + spot];
    }

    out->quick_view = numbers[4 + LOOK_CODE_SPOTS];
    return true;
}

bool look_code_role(const char *code, const HorizonLook *day, LookOverride override, HorizonLook *out)
{
    if (look_code_parse(code, out))
    {
        return true;
    }

    // the override's palette comes from the settings loader, which holds it to THEME_COUNT
    if (!override.on)
    {
        return false;
    }

    *out = *day;
    out->palette = override.palette;
    out->shuffle = 0;
    return true;
}
