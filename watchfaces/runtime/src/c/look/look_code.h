/**
 * @file look_code.h
 * @brief A whole look as the phone sends it for the Night or Quiet Time setup, a setup code such as
 * "1,0,3,0,5,23,0".
 *
 * A look is the desktop, the VS Code theme, the Desktop Theme, and the four slot picks, in that order.
 * The settings page sends "-" for a role with no setup, and the watch starts on "0", which reads the
 * same. This header needs nothing from the SDK, so the reader has a host spec beside it.
 *
 * @ingroup watchface-vscode
 */
#pragma once
#include <stdbool.h>
#include <stdint.h>

/**
 * @addtogroup watchface-vscode
 * @{
 */

// the first value too big for each number in a code. settings_schema.c checks each one against the
// enum it stands for, so a new desktop, look, or readout cannot leave these behind
#define LOOK_CODE_DESKTOPS       6   ///< DESKTOP_COUNT
#define LOOK_CODE_THEMES         7   ///< the VS Code themes
#define LOOK_CODE_DESKTOP_THEMES 4   ///< DESKTOP_THEME_COUNT
#define LOOK_CODE_READOUTS       40  ///< READOUT_PICKS, the face's own readouts and a pick for each Plugin panel
#define LOOK_CODE_SLOTS          4   ///< SLOT_COUNT

/// how many numbers a code holds: the desktop, both themes, and the four slots
#define LOOK_CODE_NUMBERS (3 + LOOK_CODE_SLOTS)

/// room for a code with every slot at three digits, plus its end
#define RUNTIME_SETUP_LEN 24

// the desktop and both themes take one digit, each slot three, then the commas and the end
_Static_assert(RUNTIME_SETUP_LEN >= 3 * 1 + LOOK_CODE_SLOTS * 3 + (LOOK_CODE_NUMBERS - 1) + 1,
               "a setup code has to hold every slot at three digits");

/** @brief One whole look, as a setup code holds it. Seven bytes. */
typedef struct
{
    uint8_t desktop;                 ///< a DesktopId
    uint8_t theme;                   ///< the VS Code theme, kept while another desktop is on
    uint8_t desktop_theme;           ///< a DesktopTheme, the look of every desktop but VS Code
    uint8_t slots[LOOK_CODE_SLOTS];  ///< a ReadoutId or a panel pick for each slot, where 0 is the desktop's own
} RuntimeLook;

_Static_assert(sizeof(RuntimeLook) == LOOK_CODE_NUMBERS, "a look is one byte for each number in its code");

/**
 * @brief Reads a setup code into a look.
 *
 * The whole code is refused when any number in it is missing, extra, or past its limit, so a damaged
 * one means no setup and the watch keeps the day look.
 *
 * @param code The code, or "-" or "0" for no setup. NULL reads as no setup.
 * @param out Receives the look. Left as it was when the code is refused.
 * @return True when the code held a whole look.
 */
bool look_code_parse(const char *code, RuntimeLook *out);

/** @} */
