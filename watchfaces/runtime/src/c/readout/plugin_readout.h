/**
 * @file plugin_readout.h
 * @brief A slot showing one of the wearer's Plugin panels: its value fitted to the slot, and the icon or the
 * name beside it in the desktop's form.
 *
 * The framework reads the panel's record and its first field out of the readings store, and this writes
 * them the way the slot writes the face's own readouts. A panel the settings page placed nothing on, and a
 * reading that cannot show, both show a dash, since a slot is one line with no room for why.
 *
 * A slot always draws in its desktop's own style. The panel's header, border, and colours belong to the faces
 * that draw whole panels, so they are not read here: a word desktop always writes the shaped label, and a
 * glyph desktop always draws the reading's icon or the plug glyph.
 *
 * @ingroup watchface-vscode
 */
#pragma once
#include <pebble.h>

#include "ui/zone.h"
#include "readout/readout.h"

/**
 * @addtogroup watchface-vscode
 * @{
 */

/// the room a slot's label takes: the longest label or name a reading can carry, and a Custom label's colon
#define PLUGIN_LABEL_LEN 18

/**
 * @brief Writes a panel pick's value with its unit, fitted to the slot's zone at any of its fonts.
 *
 * @param pick The slot's pick, which plugin_pick_is has to pass.
 * @param zone The slot's zone, whose fonts and widths the value is fitted to.
 * @param form How the desktop names its readouts, which says whether the unit joins the value tightly.
 * @param[out] out Where the value goes.
 * @param n The size of @p out.
 */
void plugin_readout_write(uint8_t pick, const Zone *zone, ReadoutForm form, char *out, size_t n);

/**
 * @brief Writes the name a word desktop puts beside a panel pick: the reading's label in the desktop's form,
 * cut to the label's box. It always writes one, whatever the panel's header is set to.
 *
 * @param pick The slot's pick, which plugin_pick_is has to pass.
 * @param form How the desktop names its readouts.
 * @param font The font the label is drawn in.
 * @param box The label's box.
 * @param[out] out Where the name goes.
 * @param n The size of @p out.
 */
void plugin_readout_label(uint8_t pick, ReadoutForm form, GFont font, GRect box, char *out, size_t n);

/**
 * @brief The icon a glyph desktop puts beside a panel pick: the reading's own, which the readings store owns
 * and hands back again on every paint.
 *
 * @param pick The slot's pick, which plugin_pick_is has to pass.
 * @param[out] tint Set true for an icon to tint, false for a colour image to draw as it is.
 * @return The icon, or NULL for none, where the desktop draws its plug glyph.
 */
const GBitmap *plugin_readout_icon(uint8_t pick, bool *tint);

/** @} */
