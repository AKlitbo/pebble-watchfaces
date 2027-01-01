/**
 * @file ink_text.c
 * @brief Text placed by its own pixels.
 * @ingroup panel_kit_draw
 */
#include "panel-kit/draw/ink_text.h"

#include "contract/fonts.h"

#include <string.h>

/** @brief Where a font's capitals sit in its text box. */
typedef struct
{
    uint8_t font;   ///< its FontId
    uint8_t top;    ///< the empty lines over them
    uint8_t height; ///< how tall they are
} InkFace;

static const InkFace s_faces[] = {
    { FONT_TEKO_54, 20, 34 }, { FONT_TEKO_46, 17, 29 }, { FONT_TEKO_34, 12, 22 }, { FONT_TEKO_26, 9, 17 },
    { FONT_TEKO_24, 9, 15 },  { FONT_TEKO_22, 8, 14 },  { FONT_TEKO_18, 7, 11 },  { FONT_STM_12, 4, 8 },
#if defined(PBL_ROUND)
    { FONT_TEKO_42, 16, 27 },
#endif
};

static const InkFace *face_of(FontId font)
{
    size_t index = 0;
    while (index < ARRAY_LENGTH(s_faces) - 1 && s_faces[index].font != font)
    {
        index++;
    }
    return &s_faces[index];
}

// the gap between a number and its unit. a degree sign has a wider blank edge of its own
static int unit_gap(const char *unit)
{
    return strncmp(unit, "°", 2) == 0 ? -1 : 1;
}

int ink_height(FontId font)
{
    return face_of(font)->height;
}

int ink_text(GridCtx *gctx, const char *text, FontId font, GColor color, int x, int top)
{
    int width = gh_text_w(text, font);
    gh_text(gctx, text, font, color, GRect(x, top - face_of(font)->top, width + 2, 64), GTextAlignmentLeft);
    return x + width;
}

int ink_number_width(const char *text, FontId font, const char *unit)
{
    return gh_text_w(text, font) + (unit && unit[0] ? unit_gap(unit) + gh_text_w(unit, FONT_STM_12) : 0);
}

int ink_number(GridCtx *gctx, const char *text, FontId font, const char *unit, int x, int top)
{
    int end = ink_text(gctx, text, font, gctx->color_value, x, top);
    if (!unit || !unit[0])
    {
        return end;
    }
    return ink_text(gctx, unit, FONT_STM_12, gctx->color_subtitle, end + unit_gap(unit),
                    top + ink_height(font) - ink_height(FONT_STM_12));
}

void ink_lines(const GridCtx *gctx, int *from, int *to)
{
    *from = gctx->body.origin.y;
    *to = gctx->body.origin.y + gctx->body.size.h;
#if defined(PBL_ROUND)
    // a round panel's body leaves out what the ring takes, and these lines are cut by ink_span instead
    *from = gctx->headerless || gctx->flat_below ? 1 : *from;
    // a header below starts with the line its body ends on
    *to = !gctx->headerless && gctx->flat_below ? *to - 1 : gctx->bounds.size.h - 1;
#endif
}

void ink_span(const GridCtx *gctx, int from, int to, int *left, int *right)
{
#if defined(PBL_ROUND)
    grid_span(gctx, from, to, left, right);
#else
    *left = gctx->body.origin.x;
    *right = gctx->body.origin.x + gctx->body.size.w;
#endif
    *left += PANEL_PAD;
    *right -= PANEL_PAD;
}

void ink_dotted(GridCtx *gctx, GPoint from, GPoint to)
{
    if (gctx->borderless)
    {
        return;
    }

    graphics_context_set_stroke_color(gctx->ctx, gctx->color_accent);
    GPoint step = from.y == to.y ? GPoint(2, 0) : GPoint(0, 2);
    for (GPoint at = from; at.x <= to.x && at.y <= to.y; at.x += step.x, at.y += step.y)
    {
        graphics_draw_pixel(gctx->ctx, at);
    }
}
