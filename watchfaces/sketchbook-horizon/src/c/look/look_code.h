/**
 * @file look_code.h
 * @brief A whole look as the phone sends it for the Night or Quiet Time setup, a setup code such as
 * "0,0,0,0,1,2,3,0".
 *
 * A look is the scene, the palette, whether it shuffles, the layout, the three stats spot picks, and the
 * Quick View choice, in that order. The settings page sends "-" for a role with no setup, and the watch
 * starts on "0", which reads the same. This header needs nothing from the SDK, so the reader has a host
 * spec beside it.
 *
 * @ingroup watchface-sketchbook
 */
#pragma once
#include <stdbool.h>
#include <stdint.h>

/**
 * @addtogroup watchface-sketchbook
 * @{
 */

// the first value too big for each number in a code. settings_schema.c checks each one against the
// enum it stands for, so a new scene, palette, or pick cannot leave these behind
#define LOOK_CODE_SCENES      11  ///< SCENE_COUNT
#define LOOK_CODE_PALETTES    8   ///< THEME_COUNT
#define LOOK_CODE_SHUFFLE     2   ///< off or on
#define LOOK_CODE_LAYOUTS     3   ///< LAYOUT_COUNT
#define LOOK_CODE_PICKS       28  ///< SPOT_PICK_COUNT
#define LOOK_CODE_SPOTS       3   ///< SPOT_COUNT
#define LOOK_CODE_QUICK_VIEWS 2   ///< Keep Readouts or Hide Readouts

/// how many numbers a code holds: the scene, the palette, Shuffle, the layout, the spots, and Quick View
#define LOOK_CODE_NUMBERS (5 + LOOK_CODE_SPOTS)

/// room for a code with the scene at two digits and every spot at three, plus its end
#define SKETCHBOOK_SETUP_LEN 24

// the scene takes two digits, the palette, Shuffle, the layout, and Quick View one each, each spot three,
// then the commas and the end
_Static_assert(SKETCHBOOK_SETUP_LEN >= 2 + 4 * 1 + LOOK_CODE_SPOTS * 3 + (LOOK_CODE_NUMBERS - 1) + 1,
               "a setup code has to hold every spot at three digits");

/** @brief One whole look, as a setup code holds it. Eight bytes. */
typedef struct
{
    uint8_t scene;                   ///< a SceneId
    uint8_t palette;                 ///< a SketchbookTheme, kept while the look shuffles
    uint8_t shuffle;                 ///< 1 to rotate through every palette, 0 to keep the one above
    uint8_t layout;                  ///< a SketchbookLayout
    uint8_t spots[LOOK_CODE_SPOTS];  ///< a SpotPick for each stats spot, spot 1 first
    uint8_t quick_view;              ///< what a Quick View card does to the face
} HorizonLook;

_Static_assert(sizeof(HorizonLook) == LOOK_CODE_NUMBERS, "a look is one byte for each number in its code");

/**
 * @brief A palette the Clay page swapped to at night or in Quiet Time, as the watch still holds it.
 *
 * The Clay page's Day and Night palette mode kept one look and swapped only its palette. The watch holds
 * those rows until the settings page saves setups in their place.
 */
typedef struct
{
    bool on;          ///< True while the palette mode is Day and Night and the role's Use row is on
    uint8_t palette;  ///< The palette the role swaps to
} LookOverride;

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
bool look_code_parse(const char *code, HorizonLook *out);

/**
 * @brief The look a role wears: its setup code when that reads, and otherwise the Clay page's palette swap.
 *
 * A watch updated from a Clay page keeps its palette rows and has no code yet, so the role wears the day
 * look in the role's palette, not shuffling. It is made whenever the swap is on, even in the day palette,
 * since the role still has to win over the other one as it did. A Quiet Time swap to the day palette at
 * night shows the day palette, not the night one.
 *
 * @param code The role's setup code.
 * @param day The day look.
 * @param override The role's palette swap.
 * @param out Receives the look. Left as it was when the role has none.
 * @return True when the role has a look to wear.
 */
bool look_code_role(const char *code, const HorizonLook *day, LookOverride override, HorizonLook *out);

/** @} */
