/**
 * @file look_code.c
 * @brief Reading a setup code into a look, with the framework's reader doing the walk.
 *
 * @ingroup watchface-vscode
 */
#include "look_code.h"

#include "role/setup_code.h"

bool look_code_parse(const char *code, RuntimeLook *out)
{
    static const int limits[LOOK_CODE_NUMBERS] = {
        LOOK_CODE_DESKTOPS, LOOK_CODE_THEMES, LOOK_CODE_DESKTOP_THEMES,
        LOOK_CODE_READOUTS, LOOK_CODE_READOUTS, LOOK_CODE_READOUTS, LOOK_CODE_READOUTS,
    };
    uint8_t numbers[LOOK_CODE_NUMBERS];
    const char *cursor = code;

    // the reader can leave part of a refused run in numbers, so the look is only filled on a whole one
    if (!code || !setup_code_numbers(&cursor, limits, LOOK_CODE_NUMBERS, '\0', numbers))
    {
        return false;
    }

    out->desktop = numbers[0];
    out->theme = numbers[1];
    out->desktop_theme = numbers[2];

    for (int slot = 0; slot < LOOK_CODE_SLOTS; slot++)
    {
        out->slots[slot] = numbers[3 + slot];
    }

    return true;
}
