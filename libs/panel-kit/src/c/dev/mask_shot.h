/**
 * @file mask_shot.h
 * @brief The shots a dev build takes of one panel to work out its colour mask, by the id a mask variant of
 * the dev config's panel walk hands dev_show_variant. The low bits pick the probe colours, 0 for the
 * panel's own, and two more bits turn the header and the border off.
 *
 * mask_shot.c defines the dev plugin's dev_show_variant for every panel-kit face, which builds the shot's Look
 * string, and the layout step helper both faces' dev_show_layout calls. The dev config's panels block
 * includes this header, so its names reach the walk's table. It holds names and prototypes only, since the
 * dev plugin's own C includes it too.
 *
 * @ingroup lib-panel-kit
 */
#pragma once
#include <pebble.h>

#define MASK_SHOT_PROBE_BITS 0x03 ///< the probe, 1 for A to 3 for C, or 0 for the panel's own colours
#define MASK_SHOT_HEADER_OFF 0x10 ///< the panel drawn with no header
#define MASK_SHOT_BORDER_OFF 0x20 ///< the panel drawn with no border

#define MASK_SHOT_PROBE_A 1
#define MASK_SHOT_PROBE_B 2
#define MASK_SHOT_PROBE_C 3
#define MASK_SHOT_PROBE_A_NO_BORDER (MASK_SHOT_PROBE_A | MASK_SHOT_BORDER_OFF)
#define MASK_SHOT_BARE MASK_SHOT_HEADER_OFF
#define MASK_SHOT_BARE_PROBE_A (MASK_SHOT_PROBE_A | MASK_SHOT_HEADER_OFF)
#define MASK_SHOT_BARE_PROBE_B (MASK_SHOT_PROBE_B | MASK_SHOT_HEADER_OFF)
#define MASK_SHOT_BARE_PROBE_C (MASK_SHOT_PROBE_C | MASK_SHOT_HEADER_OFF)
#define MASK_SHOT_BARE_PROBE_A_NO_BORDER (MASK_SHOT_PROBE_A | MASK_SHOT_HEADER_OFF | MASK_SHOT_BORDER_OFF)

#if DEV_MODE
/**
 * @brief Shows a layout a dev walk's step lists, for a face's dev_show_layout. A layout can carry a Look
 * string after a ~, in the same "~6" form the settings page sends, and one without shows plain. The
 * layout itself never holds a ~.
 *
 * @param layout The step's layout, as the config writes it.
 * @param set_layout The face's own call that puts a layout on screen.
 */
void panel_kit_dev_show_layout(const char *layout, void (*set_layout)(const char *layout));
#endif
