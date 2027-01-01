/**
 * @file mask_shot.c
 * @brief Builds the Look string for a mask shot, and shows a dev walk's layouts. See mask_shot.h.
 *
 * @ingroup lib-panel-kit
 */
#include "panel-kit/dev/mask_shot.h"

#if DEV_MODE

#include <string.h>

#include "dev/dev_config.h"
#include "panel-kit/look/custom_colors.h"
#include "panel-kit/dev/mask_probes.g.h"
#include "panel-kit/engine/catalog.h"
#include "panel-kit/look/look_string.h"

/** @brief Writes one id token, escaped from 64 up the way a ~6 string takes it. */
static size_t put_id(char *out, size_t at, int id)
{
    if (id >= 64)
    {
        out[at++] = LOOK_ID_ESCAPE;
    }
    out[at++] = look_symbol((uint8_t)id);
    return at;
}

/**
 * @brief Writes the Look string a mask shot of one panel draws with: the probe's colours on the panel and on
 * each part it draws inside it, and its header and border flags.
 *
 * @param out Where the string goes.
 * @param size How much room out has.
 * @param shot The shot, as MASK_SHOT_ names it.
 * @param panel The panel shown.
 * @param msize Its size.
 */
static void mask_shot_look(char *out, size_t size, int shot, int panel, int msize)
{
    // the longest string is four colour records and one flag record, each id escaped, which is 2 + 4 * 6 + 1 + 4
    char text[32];
    size_t at = 0;
    int probe = shot & MASK_SHOT_PROBE_BITS;

    text[at++] = LOOK_FORMAT_MARKER;
    text[at++] = '6';

    if (probe)
    {
        int modules[MASK_SLOT_COUNT] = { panel };
        for (size_t row = 0; row < ARRAY_LENGTH(MASK_PANEL_PARTS); row++)
        {
            if (MASK_PANEL_PARTS[row].panel == panel)
            {
                for (int part = 1; part < MASK_SLOT_COUNT; part++)
                {
                    modules[part] = MASK_PANEL_PARTS[row].inner[part - 1];
                }
            }
        }

        for (int slot = 0; slot < MASK_SLOT_COUNT; slot++)
        {
            if (modules[slot] == MOD_EMPTY)
            {
                continue;
            }

            // a ~6 record is the panel's own, so each slot takes its probe colours under its own id
            at = put_id(text, at, modules[slot]);
            for (int pick = 0; pick < 4; pick++)
            {
                text[at++] = look_symbol(MASK_PROBES[probe - 1][slot][pick]);
            }
        }
    }

    text[at++] = '|';

    // the flag byte holds bit s for no header at size s and bit 4 + s for no border
    int flags = ((shot & MASK_SHOT_HEADER_OFF) ? 1 << msize : 0) | ((shot & MASK_SHOT_BORDER_OFF) ? 1 << (4 + msize) : 0);
    if (flags)
    {
        at = put_id(text, at, panel);
        text[at++] = look_symbol((uint8_t)(flags & 63));
        text[at++] = look_symbol((uint8_t)(flags >> 6));
    }

    snprintf(out, size, "%.*s", (int)at, text);
}

void dev_show_variant(int variant, int panel, int size)
{
    // dev_show_panel has just put the colours back to plain. a shot with no probe, such as the Vibrant one
    // with the header off, keeps the panel's own colours and only sets the flags
    char look[32];

    mask_shot_look(look, sizeof(look), variant, panel, size);
    panel_kit_set_custom_colors(look);
}

void panel_kit_dev_show_layout(const char *layout, void (*set_layout)(const char *layout))
{
    static char s_layout[192];
    const char *colours = strchr(layout, '~');
    size_t length = colours ? (size_t)(colours - layout) : strlen(layout);

    if (length >= sizeof(s_layout))
    {
        length = sizeof(s_layout) - 1;
    }

    memcpy(s_layout, layout, length);
    s_layout[length] = '\0';

    set_layout(s_layout);
    panel_kit_set_custom_colors(colours ? colours : "0");
}

#endif
