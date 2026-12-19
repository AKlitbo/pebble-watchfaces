/**
 * @file header_fonts.c
 * @brief The header font table. The order matches the Header Font select in
 * core/pkjs/appearance-rows.ts, and the dx/dy were tuned on-device so each font sits cleanly in the
 * strip.
 * @ingroup mosaic_draw
 */
#include "mosaic/draw/header_fonts.h"

#include "draw/fonts.h"
#include "mosaic/engine/panel_engine.h"

// a round watch also needs each font's packed letters, and the size they bend around the ring at
#if defined(PBL_ROUND)
#define CURVED(letters, size) , RESOURCE_ID_##letters, size
#else
#define CURVED(letters, size)
#endif

// index 0 is the default Share Tech Mono, which sits in the strip with no nudge. the order is the
// Clay select's
static const HeaderFontSpec s_header_fonts[HEADER_FONT_COUNT] = {
    { RESOURCE_ID_FONT_STM_12, 0, 0, 0 CURVED(RING_STM, 13) }, // Share Tech Mono (default)
    { RESOURCE_ID_FONT_LECO_12, 0, 1, -1 CURVED(RING_LECO, 12) }, // LECO
    { RESOURCE_ID_FONT_PRESS_8, 1, 5, -1 CURVED(RING_PRESS, 8) }, // Press Start 2P
    { RESOURCE_ID_FONT_PIXELIFY_12, 0, 0, 0 CURVED(RING_PIXELIFY, 13) }, // Pixelify Sans
    { RESOURCE_ID_FONT_ALDRICH_11, 0, 1, 0 CURVED(RING_ALDRICH, 11) }, // Aldrich
    { RESOURCE_ID_FONT_KODEMONO_12, 0, 0, 0 CURVED(RING_KODEMONO, 12) }, // Kode Mono
    { RESOURCE_ID_FONT_ELECTRO_12, 0, 1, 0 CURVED(RING_ELECTRO, 12) }, // Electrolize
    { RESOURCE_ID_FONT_QUANTICO_11, 0, 1, 0 CURVED(RING_QUANTICO, 11) }, // Quantico
};

const HeaderFontSpec *header_font_spec(uint8_t choice)
{
    if (choice >= HEADER_FONT_COUNT)
    {
        choice = 0;
    }

    return &s_header_fonts[choice];
}

int header_label_dx(const HeaderFontSpec *spec, const char *label)
{
    if (!spec)
    {
        return 0;
    }

    return spec->dx + (label && label[0] == 'T' ? spec->t_dx : 0);
}

void mosaic_apply_header_font(void)
{
    // 0xFF matches no choice, so the first call always loads one
    static GFont s_font;
    static uint8_t s_choice = 0xFF;

    uint8_t choice = mosaic_header_font();
    if (choice == s_choice)
    {
        return;
    }

    // the new font loads before the old one is freed. the firmware keeps the last font it drew with
    // by address and only drops what it cached for it when that address changes, so a new font loaded
    // into the old one's freed memory draws with the old font's glyph offsets, and comes out with
    // letters missing and noise in their place
    GFont old = s_font;
    s_font = fonts_load_custom_font(resource_get_handle(header_font_spec(choice)->resource));
    if (old)
    {
        fonts_unload_custom_font(old);
    }

    fonts_register(FONT_HEADER, s_font);
    s_choice = choice;
}
