/**
 * @file panel_engine.c
 * @brief Paints one panel: its background, its border, its header label, the checker past it, and the module's
 * body inside them.
 *
 * On a round screen each cell is the box around its slice of the ring. The slice's border and header are drawn
 * here and the module gets a body that fits inside the curve. A panel at the top or bottom wears its header along
 * the ring, and the rest wear it straight across. rim.c draws what rides the ring inside a header.
 *
 * @ingroup lib-panel-kit
 */
#include "contract/contract.h"

#if defined(PBL_ROUND)
#include "panel-kit/engine/engine_private.h"
#endif
#include "panel-kit/draw/header_fonts.h"
#include "panel-kit/draw/panel_styles.h"
#include "panel-kit/engine/vibrant_table.g.h"
#include "panel-kit/modules/plugin/plugin_panel.h"
#include "settings_schema.h"
#include "panel-kit/look/custom_colors.h"
#include "panel-kit/look/theme.h"
#include "ui/fonts.h"
#include "ui/icon_cache.h"

/// the header label sits 2px nearer the block's left edge than the body's PANEL_PAD, since the
/// header fonts carry their own left-bearing and a full PANEL_PAD read as a gap. the block keeps
/// PANEL_PAD after the text, so it shrinks by the same 2px
#define HEADER_TEXT_PAD (PANEL_PAD - 2)

GRect grid_anchor(GridCtx *gctx, GSize size, GAlign anchor, int dx, int dy)
{
    GRect r = { .size = size };
    grect_align(&r, &gctx->body, anchor, false);
    r.origin.x += dx;
    r.origin.y += dy;
    return r;
}

// the layout's panels, which the face holds. a panel looks here for the ones beside it
static const PanelSlot *s_slots;

// the theme and its base palette, worked out once per build. every cell shares the same
// base, so this stays out of the per-cell path. a theme change goes through engine_rebuild, whose build
// runs panel_engine_begin and reads these again
static uint8_t s_theme;
static Palette s_base_pal;

// the user's chosen Header Font, whose nudges seat its labels in the strip, picked once per build
// alongside the theme. 0/0 for the default Share Tech Mono
static const HeaderFontSpec *s_header;

// the corner radius from the user's Panel Style pick, resolved once per build like the theme
// above so the per-cell path reads a number instead of the setting. 0 is the square Classic look
static uint8_t s_radius;

// what the panel being drawn sits on, worked out at the start of panel_draw so its body can read it
static GColor s_panel_background;

GColor panel_background(void)
{
    return s_panel_background;
}

// the header dither is a fixed 50% checker. plotting it pixel by pixel every repaint is slow,
// so it is baked once into a 1-bit palette bitmap and blitted, with the accent swapped in via
// the palette (the pattern data never changes). the cell's top-left parity decides which of the
// two phase variants lands the checker on the right pixels. wide enough for a full-width panel
#if defined(PBL_ROUND)
#define CHECKER_W 256
#else
#define CHECKER_W 208
#endif
#define CHECKER_H 14

static GBitmap *s_checker[2];       // [0] paints where (x+y) is even, [1] where it is odd
static GColor   s_checker_pal[2][2]; // each bitmap's [transparent, accent] palette

// builds the two phase bitmaps. the "on" pixels carry palette index 1 (the accent, set per
// draw), the rest index 0 (GColorClear, left see-through under GCompOpSet). a phase that is
// already built is left alone so a call with one phase missing just fills the gap
static void build_checker(void)
{
    for (int phase = 0; phase < 2; phase++)
    {
        if (s_checker[phase])
        {
            continue;
        }

        s_checker_pal[phase][0] = GColorClear;
        s_checker_pal[phase][1] = GColorWhite; // recoloured to the accent on each draw

        GBitmap *bmp = gbitmap_create_blank_with_palette(GSize(CHECKER_W, CHECKER_H),
                           GBitmapFormat1BitPalette, s_checker_pal[phase], false);
        if (!bmp)
        {
            continue; // out of heap so the next draw has another go
        }

        uint8_t *data = gbitmap_get_data(bmp);
        uint16_t stride = gbitmap_get_bytes_per_row(bmp);
        for (int y = 0; y < CHECKER_H; y++)
        {
            for (int x = 0; x < CHECKER_W; x++)
            {
                if (((x + y) & 1) == phase)
                {
                    data[y * stride + (x >> 3)] |= (uint8_t)(0x80 >> (x & 7));
                }
            }
        }
        s_checker[phase] = bmp;
    }
}

#if defined(PBL_ROUND)
#define CURVED_HEADERS 4 ///< two panels at the top of the watch and two at the bottom

// the labels that follow the ring, kept so a repaint only copies them
static RingWord s_labels[CURVED_HEADERS];

RingWord *panel_ring_label(int index)
{
    return &s_labels[index];
}

const HeaderFontSpec *panel_header_font(void)
{
    return s_header;
}

static void free_labels(void)
{
    for (int label = 0; label < CURVED_HEADERS; label++)
    {
        ring_word_free(&s_labels[label]);
    }
}
#endif

void panel_engine_cleanup(void)
{
#if defined(PBL_ROUND)
    free_labels();
#endif

    // free the two cached checker bitmaps. built lazily on first header draw, so this is the
    // symmetric teardown (NULLing lets build_checker rebuild them if the face ever draws again)
    for (int phase = 0; phase < 2; phase++)
    {
        if (s_checker[phase])
        {
            gbitmap_destroy(s_checker[phase]);
            s_checker[phase] = NULL;
        }
    }
}

void panel_checker(GContext *ctx, GRect area, GColor color)
{
    // either phase can be missing on its own if the heap was tight so check both
    if (!s_checker[0] || !s_checker[1])
    {
        build_checker();
    }

    int phase = (area.origin.x + area.origin.y) & 1;
    GBitmap *bmp = s_checker[phase];
    if (!bmp)
    {
        return;
    }

    gbitmap_get_palette(bmp)[1] = color; // one write instead of repainting the pattern
    graphics_context_set_compositing_mode(ctx, GCompOpSet);
    graphics_draw_bitmap_in_rect(ctx, bmp, area);
}

// the rendered width of a one-line header label in a given font
static int header_text_w(const char *text, GFont font)
{
    return graphics_text_layout_get_content_size(text, font, GRect(0, 0, 1000, HEADER_H),
                                                 GTextOverflowModeWordWrap, GTextAlignmentLeft).w;
}

/**
 * @brief Fits a header label to the block, truncating with a plain "..." when it is too long.
 *
 * GTextOverflowModeFill would append a native ellipsis glyph on overflow, but that glyph is missing
 * from most of the header fonts (Electrolize has no U+2026 at all), so it showed on some fonts and
 * not others. Truncating here and appending three periods (every font has ".") gives a consistent
 * "..." on every font, and because the result fits, Fill never adds its own ellipsis on top.
 *
 * @param label The full label.
 * @param font The header font.
 * @param avail The block's content width in pixels.
 * @param buf A scratch buffer for the truncated string.
 * @param n The size of buf.
 * @return label when it fits, otherwise the longest prefix of it that fits with a trailing "...".
 */
static const char *fit_header_label(const char *label, GFont font, int avail, char *buf, size_t n)
{
    if (header_text_w(label, font) <= avail)
    {
        return label;
    }

    int len = strlen(label);
    if (len > (int)n - 4)
    {
        len = (int)n - 4; // leave room for "..." and the NUL
    }

    for (; len > 0; len--)
    {
        memcpy(buf, label, len);
        strcpy(buf + len, "...");
        if (header_text_w(buf, font) <= avail)
        {
            return buf;
        }
    }

    strcpy(buf, "...");
    return buf;
}

/** @brief Where a panel's header strip goes, and which side of it the solid label block takes. */
typedef struct
{
    int  top;         ///< the strip's first line
    int  from;        ///< where a label on the left starts. past the edge on a round screen
    int  to;          ///< where a label on the right ends
    bool below;       ///< the strip is along the panel's bottom edge
    bool label_right; ///< the label block takes the right end and the checker the left
} HeaderStrip;

#if defined(PBL_ROUND)
#define CURVED_PAD 5         ///< kept either side of a label on the ring
#define CURVED_LEAD (ROUND_INNER + 3) ///< from the middle of the watch to a half width panel's label, 3 clear of its inner edge
#define CURVED_SMALLEST 6    ///< a label too long for its piece of the ring stops shrinking here
#define CURVED_HATCH_LEAST 8 ///< a header with less checker than this after its label goes solid
#define WIDE_BODY_W 228  ///< a full width panel stops here, since its layout is made for 192
#define WIDE_LEAST_W 200 ///< one with less than this takes the narrow layout
#define HALF_BODY_W 90   ///< a half width panel with less than this takes the narrow layout
#define NARROW_BODY_H 22 ///< a narrow small panel's body, close enough to its wide edge to leave room for an icon
#define QUARTER_BODY_H 66 ///< a big panel's body in a quarter, close to the height a square watch gives it
#define CAP_ROW_H 28      ///< a wide short panel's body at the top or bottom of the watch
#define CAP_ROW_TALL_H 38 ///< the same with no header
#define CORNER_IN 3      ///< how far a small panel's body sits in from its wide edge when its header is out on the ring
#define NARROW_INK_IN 2  ///< how far a reading's own pixels sit in from that body's edge

void grid_span(const GridCtx *gctx, int y0, int y1, int *left, int *right)
{
    int mid = ROUND_MID - gctx->screen.x;
    int first = round_reach_at(ROUND_RING - gctx->rim, gctx->screen.y + y0);
    int last = round_reach_at(ROUND_RING - gctx->rim, gctx->screen.y + y1 - 1);
    int reach = (first < last ? first : last) - RING_CLEAR;
    int end = gctx->bounds.origin.x + gctx->bounds.size.w;

    *left = mid - reach > gctx->bounds.origin.x ? mid - reach : gctx->bounds.origin.x;
    *right = mid + reach < end ? mid + reach : end;
}

static HeaderStrip header_strip(const GridCtx *gctx)
{
    bool below = gctx->flat_below;
    int top = gctx->bounds.origin.y + (below ? gctx->bounds.size.h - HEADER_H : 0);
    HeaderStrip strip = {.top = top, .below = below, .label_right = gctx->bounds.size.w < FULL_CELL_W && !gctx->spine_right};

    grid_span(gctx, top, top + HEADER_H, &strip.from, &strip.to);
    return strip;
}

/**
 * @brief Picks the part of a cell its module draws in, so everything in it clears the ring.
 *
 * A wide cell with room for the panel's usual layout hands over all of it that fits. A small panel in a
 * corner has not, so it gets a strip along its wide edge, where the ring leaves the most room. A big half
 * width panel always takes the arrangement that hugs the middle of the watch, so it fills its cell the
 * same way wherever it is, apart from the ones whose own layout already does.
 *
 * @param gctx The grid context. This sets its narrow flag.
 * @param area The cell less its header.
 * @param own_layout The module's own_quarter flag, which keeps its usual 2x2 layout wherever that
 * fits.
 * @return The body's rect.
 */
static GRect round_body(GridCtx *gctx, GRect area, bool own_layout)
{
    int top = area.origin.y;
    int bottom = top + area.size.h;
    int left = 0;
    int right = 0;
    bool half = gctx->bounds.size.w < FULL_CELL_W;

    grid_span(gctx, top, bottom, &left, &right);
    gctx->narrow = right - left < (half ? HALF_BODY_W : WIDE_LEAST_W);

    // a big half width panel hugs the middle of the watch wherever it is. the ones without own_quarter go by that
    // and leave their square 2x2 out of a round build, so this has to hold in every row
    if (half && gctx->size == MSIZE_2x2 && !own_layout)
    {
        gctx->narrow = true;
    }

    if (gctx->narrow && half && gctx->size == MSIZE_1x2)
    {
        // with the header out on the ring a reading has room to sit clear of the edge
        if (gctx->rim)
        {
            top += CORNER_IN;
            bottom -= CORNER_IN;
        }
        if (gctx->flat_below)
        {
            top = bottom - NARROW_BODY_H;
        }
        bottom = top + NARROW_BODY_H;
        grid_span(gctx, top + NARROW_INK_IN, bottom - NARROW_INK_IN, &left, &right);
    }

    // a big panel's quarter gets the block by its wide edge that its usual height fits in. the panels
    // made for a quarter go past it, and ask grid_span how far. a wide panel at the top or bottom of
    // the watch gets one the same way
    if (gctx->narrow && gctx->size != MSIZE_1x2)
    {
        int block = gctx->size != MSIZE_1x4 ? QUARTER_BODY_H : gctx->headerless ? CAP_ROW_TALL_H : CAP_ROW_H;
        if (gctx->flat_below)
        {
            top = bottom - block;
        }
        bottom = top + block;
        grid_span(gctx, top, bottom, &left, &right);
    }

    // a body over its header starts with the border's line and one under it ends with that line, so it
    // moves down by the line to leave a reading the same room above and below either way
    bool over_header = area.origin.y == 0 && area.size.h < gctx->bounds.size.h;
    if (!gctx->narrow && over_header)
    {
        top += 1;
        bottom += 1;
    }

    if (!half && right - left > WIDE_BODY_W)
    {
        left += (right - left - WIDE_BODY_W) / 2;
        right = left + WIDE_BODY_W;
    }
    return GRect(left, top, right - left, bottom - top);
}

/**
 * @brief Paints a header along the ring: a solid block behind the label and the checker past it.
 *
 * The block starts against the middle of the watch, where the ring is level and the label reads best. A
 * full width panel has one either side of the middle, which makes a single block around its label. It goes
 * straight into the frame buffer, since the checker has to keep to a curve.
 *
 * @param gctx The grid context, whose rim is the header's thickness.
 * @param ends Where the label's block ends, as the angle from straight up or down.
 */
static void paint_curved_header(GridCtx *gctx, int32_t ends)
{
    GBitmap *screen = graphics_capture_frame_buffer(gctx->ctx);
    if (!screen)
    {
        return;
    }

    // how far across the block's end points from the middle of the watch, and how far up or down
    int32_t end_out = sin_lookup(ends);
    int32_t end_down = cos_lookup(ends);
    int inside = ROUND_RING - gctx->rim;
    int left = gctx->screen.x;
    int right = gctx->screen.x + gctx->bounds.size.w;

    for (int line = gctx->screen.y; line < gctx->screen.y + gctx->bounds.size.h; line++)
    {
        GBitmapDataRowInfo info = gbitmap_get_data_row_info(screen, line);
        int outer = round_reach(line);
        int inner = round_reach_at(inside, line);
        // the header's inside edge is a run of pixels a line, the same way draw_outline draws the ring
        int beyond = round_reach_at(inside, line < ROUND_MID ? line - 1 : line + 1);
        int edge = inner - beyond > 0 ? inner - beyond : 1;
        // twice the distance from the middle, since it falls between two lines
        int down = 2 * (line - ROUND_MID) + 1;
        down = down < 0 ? -down : down;

        for (int out = inner; out < outer; out++)
        {
            bool block = (2 * out + 1) * end_down <= down * end_out;
            const int columns[] = {ROUND_MID - 1 - out, ROUND_MID + out};
            for (int side = 0; side < 2; side++)
            {
                int x = columns[side];
                bool paint = block || out < inner + edge || ((x + line) & 1) == 0;
                if (paint && x >= left && x < right && x >= info.min_x && x <= info.max_x)
                {
                    info.data[x] = gctx->color_accent.argb;
                }
            }
        }
    }

    graphics_release_frame_buffer(gctx->ctx, screen);
}

/**
 * @brief Draws a header along the ring with its label.
 *
 * @param gctx The grid context, whose rim is set for the body that goes inside it.
 * @param label The label.
 */
static void draw_curved_header(GridCtx *gctx, const char *label)
{
    bool half = gctx->bounds.size.w < FULL_CELL_W;
    int middle = ROUND_RING - HEADER_H / 2; // the radius the label sits on
    gctx->rim = HEADER_H;

    // the ring runs from straight up or down to where the panel's wide edge cuts it
    int wide = gctx->flat_below ? gctx->screen.y + gctx->bounds.size.h - 1 : gctx->screen.y;
    int32_t arc = atan2_lookup((int16_t)round_reach_at(middle, wide), (int16_t)abs(wide - ROUND_MID));
    int room = arc * middle / RADIAN * (half ? 1 : 2) - CURVED_PAD - (half ? CURVED_LEAD : CURVED_PAD);

    RingWord *word = &s_labels[(gctx->flat_below ? 0 : 2) + (half && !gctx->spine_right ? 1 : 0)];
    int size = s_header->curved;
    int length = ring_word_length(word, s_header->letters, label, size);
    for (; length > room && size > CURVED_SMALLEST; size--)
    {
        length = ring_word_length(word, s_header->letters, label, size - 1);
    }

    // how far along the ring the block ends and the label's middle is, from straight up or down
    int block = half ? CURVED_LEAD + length + CURVED_PAD : length / 2 + CURVED_PAD;
    int32_t ends = block * RADIAN / middle;
    if (ends > arc - CURVED_HATCH_LEAST * RADIAN / middle)
    {
        ends = TRIG_MAX_ANGLE / 4; // too little checker left to be worth showing
    }
    paint_curved_header(gctx, ends);

    int degrees = half ? TRIGANGLE_TO_DEG((CURVED_LEAD + length / 2) * RADIAN / middle) : 0;
    bool clockwise = gctx->flat_below != gctx->spine_right;
    RingPlace place = {
        .degrees = (gctx->flat_below ? 270 : 90) + (clockwise ? degrees : -degrees),
        .radius = middle * 10,
        .size = size,
        .bold = true,
    };
    ring_word_draw(gctx->ctx, word, s_header->letters, label, place, gctx->color_label);
}

#define SHARE_MOST 12 ///< two sizes further apart than this keep their own, since they don't read as a mismatch

// the reading size each cell wants on its own, from the last time it drew
typedef struct
{
    uint8_t kind;
    uint8_t size;
} SizeWant;

static SizeWant s_wants[PANEL_SLOTS_MAX];
static bool s_share_queued; // a repaint is on its way for a size that changed

static void share_repaint(void *context)
{
    (void)context;
    s_share_queued = false;
    engine_mark_dirty();
}

int grid_share_size(const GridCtx *gctx, ShareKind kind, int size, bool record)
{
    const PanelSlot *own = &s_slots[gctx->slot];
    const SizeWant want = { kind, size };
    bool changed = record && (s_wants[gctx->slot].kind != want.kind || s_wants[gctx->slot].size != want.size);
    s_wants[gctx->slot] = record ? want : s_wants[gctx->slot];

    for (int index = 0; index < PANEL_SLOTS_MAX; index++)
    {
        const PanelSlot *other = &s_slots[index];
        // a cell past the layout's last has no kind, and neither has one that drew no reading
        if (index == gctx->slot || s_wants[index].kind != kind || other->msize != own->msize ||
            other->frame.origin.y != own->frame.origin.y)
        {
            continue;
        }

        // the other one may have drawn already, going by the old size. a cell can't repaint while it draws
        if (changed && !s_share_queued)
        {
            s_share_queued = app_timer_register(1, share_repaint, NULL) != NULL;
        }
        int theirs = s_wants[index].size;
        return size > theirs && size - theirs <= SHARE_MOST ? theirs : size;
    }
    return size;
}

/**
 * @brief Blanks what the header strip painted outside the ring, a line at a time.
 *
 * @param gctx The grid context.
 * @param top The strip's first line.
 */
static void trim_strip(GridCtx *gctx, int top)
{
    int mid = ROUND_MID - gctx->screen.x;
    int width = gctx->bounds.size.w;

    graphics_context_set_fill_color(gctx->ctx, theme_background(s_theme));
    for (int y = top; y < top + HEADER_H; y++)
    {
        int reach = round_reach(gctx->screen.y + y);
        if (mid - reach > 0)
        {
            graphics_fill_rect(gctx->ctx, GRect(0, y, mid - reach, 1), 0, GCornerNone);
        }
        if (mid + reach < width)
        {
            graphics_fill_rect(gctx->ctx, GRect(mid + reach, y, width - mid - reach, 1), 0, GCornerNone);
        }
    }
}

/**
 * @brief How many pixels of the ring's curve the outline lays along one line of the screen, from that line's
 * reach in to the next one's.
 *
 * @param line The screen line.
 * @return The run, at least 1.
 */
static int outline_run(int line)
{
    int run = round_reach(line) - round_reach(line < ROUND_MID ? line - 1 : line + 1);
    return run > 0 ? run : 1;
}

/**
 * @brief Draws the cell's own piece of the ring and the straight edges that close it.
 *
 * The curve is a run of pixels a line, from that line's reach in to the next one's. The SDK's own arc
 * blends its edge, and at the ring's widest that puts half the line outside the cell, where it is cut
 * off. These runs also end where trim_strip cuts the header, so the two always meet.
 *
 * @param gctx The grid context.
 */
static void draw_outline(GridCtx *gctx)
{
    int mid = ROUND_MID - gctx->screen.x;
    int right = gctx->bounds.size.w - 1;
    int bottom = gctx->bounds.size.h - 1;

    graphics_context_set_stroke_color(gctx->ctx, gctx->color_accent);
    graphics_context_set_fill_color(gctx->ctx, gctx->color_accent);
    for (int y = 0; y <= bottom; y++)
    {
        int line = gctx->screen.y + y;
        int reach = round_reach(line);
        int run = outline_run(line);
        if (mid - reach >= 0)
        {
            graphics_fill_rect(gctx->ctx, GRect(mid - reach, y, run, 1), 0, GCornerNone);
        }
        if (mid + reach <= right + 1)
        {
            graphics_fill_rect(gctx->ctx, GRect(mid + reach - run, y, run, 1), 0, GCornerNone);
        }
    }

    const int edges[] = {0, bottom};
    for (int edge = 0; edge < 2; edge++)
    {
        int reach = round_reach(gctx->screen.y + edges[edge]);
        int from = mid - reach > 0 ? mid - reach : 0;
        int to = mid + reach - 1 < right ? mid + reach - 1 : right;
        graphics_draw_line(gctx->ctx, GPoint(from, edges[edge]), GPoint(to, edges[edge]));
    }

    // a half width cell closes against the middle
    if (gctx->bounds.size.w < FULL_CELL_W)
    {
        int spine = gctx->spine_right ? right : 0;
        graphics_draw_line(gctx->ctx, GPoint(spine, 0), GPoint(spine, bottom));
    }
}
#else
static HeaderStrip header_strip(const GridCtx *gctx)
{
    return (HeaderStrip){.top = gctx->bounds.origin.y, .from = gctx->bounds.origin.x,
                         .to = gctx->bounds.origin.x + gctx->bounds.size.w};
}

static void draw_outline(GridCtx *gctx)
{
    graphics_context_set_stroke_color(gctx->ctx, gctx->color_accent);
    if (s_radius > 0)
    {
        graphics_draw_round_rect(gctx->ctx, gctx->bounds, s_radius);
    }
    else
    {
        graphics_draw_rect(gctx->ctx, gctx->bounds);
    }
}
#endif

/**
 * @brief Fills a panel's box with its own background, under the header and the body.
 *
 * With the border on the fill runs under it. With the border off it keeps off the line the border takes, so the
 * face's own background shows there and the panel gets no edge in its fill colour. On a square watch it takes the
 * border's rounded corners. On a round one it goes a line at a time from the ring's left
 * edge to its right, the same lines draw_outline runs along, so nothing past the ring is painted.
 *
 * @param gctx The grid context.
 * @param color The fill.
 */
static void fill_background(GridCtx *gctx, GColor color)
{
    graphics_context_set_fill_color(gctx->ctx, color);
#if defined(PBL_ROUND)
    // a border draws over the edge lines itself, so only a panel without one keeps the fill off them
    bool keep_off = gctx->borderless;
    bool half = gctx->bounds.size.w < FULL_CELL_W;
    int mid = ROUND_MID - gctx->screen.x;
    int edge = keep_off ? 1 : 0;
    for (int y = edge; y < gctx->bounds.size.h - edge; y++)
    {
        int line = gctx->screen.y + y;
        int from = 0;
        int width = round_cell_span(gctx->screen.x, gctx->bounds.size.w, line, &from);
        if (keep_off)
        {
            int reach = round_reach(line);
            // the ring's curve on either side, or the straight edge a half width cell closes with at the middle
            int left = mid - reach >= 0 ? outline_run(line) : (half && !gctx->spine_right ? 1 : 0);
            int right = mid + reach <= gctx->bounds.size.w ? outline_run(line) : (half && gctx->spine_right ? 1 : 0);
            from += left;
            width -= left + right;
        }
        if (width > 0)
        {
            graphics_fill_rect(gctx->ctx, GRect(from, y, width, 1), 0, GCornerNone);
        }
    }
#else
    // a border draws over its own line, so only a panel without one keeps the fill inside that line
    GRect box = gctx->bounds;
    uint16_t radius = s_radius;
    if (gctx->borderless)
    {
        box = grect_inset(box, GEdgeInsets(1));
        radius = radius > 0 ? radius - 1 : 0;
    }
    graphics_fill_rect(gctx->ctx, box, radius, GCornersAll);
#endif
}

/**
 * @brief Draws a panel's border and header in the layer's own space, and leaves the context's body set to what
 * is left for the module.
 *
 * On a round screen the header follows the ring at the top and bottom of the watch. In the middle it goes
 * straight across, along the panel's bottom edge when flat_below is set.
 *
 * @param gctx The grid context, with its headerless and borderless flags set.
 * @param def The module description.
 * @param label_text The header's words.
 */
static void draw_frame(GridCtx *gctx, const ModuleDef *def, const char *label_text)
{
    // the outer outline is identical in the headed and headerless layouts, so draw it once here.
    // borderless skips it for a frameless look, independent of the header
    // a round panel with a header draws it further down, once the strip has been cut to the ring
#if defined(PBL_ROUND)
    bool outline_now = gctx->headerless;
#else
    bool outline_now = true;
#endif
    if (!gctx->borderless && outline_now)
    {
        draw_outline(gctx);
    }

    // headerless drops the 14px header strip and hands the module the whole tile. the body
    // reads gctx->headerless when its layout depends on which it got (e.g. the analog clock)
    if (gctx->headerless)
    {
        gctx->body = gctx->bounds;
#if defined(PBL_ROUND)
        gctx->body = round_body(gctx, gctx->body, def->own_quarter);
#endif
        return;
    }

    // --- header. solid label block plus a 50% checker pattern across the strip ---
    // the header font is the user's Header Font pick (registered as FONT_HEADER). s_header
    // seats that font in the strip, and is picked once per build in panel_engine_begin

#if defined(PBL_ROUND)
    if (!gctx->level)
    {
        draw_curved_header(gctx, label_text);
        if (!gctx->borderless)
        {
            draw_outline(gctx);
        }

        // the wide edge has only the border on it, so the body starts past that line
        gctx->body = round_body(gctx, GRect(0, gctx->flat_below ? 0 : 1, gctx->bounds.size.w, gctx->bounds.size.h - 1), def->own_quarter);
        return;
    }
#endif

    GFont header_font = fonts_get(FONT_HEADER);
    GSize text_size = graphics_text_layout_get_content_size(label_text, header_font,
                                                            GRect(0, 0, gctx->bounds.size.w, HEADER_H),
                                                            GTextOverflowModeFill, GTextAlignmentLeft);

    HeaderStrip strip = header_strip(gctx);
    int strip_w = strip.to - strip.from;
    int label_w = text_size.w + HEADER_TEXT_PAD + PANEL_PAD;
    // a label that would leave the hatch less than 12px takes the whole strip rather than cutting
    // short, so a label only ends in "..." when it is wider than the panel itself
    if (label_w > strip_w - 12)
    {
        label_w = strip_w;
    }

    // fit the label to the block, adding a plain "..." when it overflows so truncation looks the
    // same on every font (see fit_header_label). the block width itself stays as sized above
    char label_buf[24];
    label_text = fit_header_label(label_text, header_font, label_w - HEADER_TEXT_PAD - PANEL_PAD,
                                  label_buf, sizeof(label_buf));

    int left = gctx->bounds.origin.x;
    int right = gctx->bounds.origin.x + gctx->bounds.size.w;
    int top = strip.top;
    int strip_h = HEADER_H - 1;   // the row nearest the body is the divider
    int block_top = strip.below ? top + 1 : top;

    // the block runs from the panel's own edge to the end of the label, which on a round screen starts
    // further in where the ring is clear of it
    int label_x = strip.label_right ? strip.to - label_w : strip.from;
    int block_x = strip.label_right ? label_x : left;
    int block_w = strip.label_right ? right - label_x : label_x + label_w - left;
    int dither_x = strip.label_right ? left : block_x + block_w;
    int dither_w = right - left - block_w;

    // 1. checker dither fills the side opposite the label, unless the label takes the whole strip
    if (dither_w > 0)
    {
        panel_checker(gctx->ctx, GRect(dither_x, block_top + (strip.below ? 0 : 1), dither_w, strip_h - 1), gctx->color_accent);
    }

    // 2. solid block behind the label. on a rounded panel its top outer corner follows the border,
    // since the block runs right into the corner the curve just cut away. a block across the whole
    // strip reaches both corners
    GCornerMask block_corner = GCornerNone;
    if (s_radius > 0)
    {
        block_corner = dither_w <= 0 ? GCornersTop : GCornerTopLeft;
    }
    graphics_context_set_fill_color(gctx->ctx, gctx->color_accent);
    graphics_fill_rect(gctx->ctx, GRect(block_x, block_top, block_w, strip_h), s_radius, block_corner);

    // 3. the divider between the strip and the body
    int divider = strip.below ? top : top + HEADER_H - 1;
    graphics_context_set_stroke_color(gctx->ctx, gctx->color_accent);
    graphics_draw_line(gctx->ctx, GPoint(left, divider), GPoint(right - 1, divider));

    // 4. label text. flipped colour, left-aligned HEADER_TEXT_PAD in from the block. s_header's nudges seat
    // the chosen font (0/0 for the default Share Tech Mono, so this is the usual HEADER_TEXT_PAD / top - 1)
    GRect label_rect = GRect(label_x + HEADER_TEXT_PAD + header_label_dx(s_header, label_text), block_top - 1 + s_header->dy,
                             label_w - HEADER_TEXT_PAD - PANEL_PAD, HEADER_H);
    graphics_context_set_text_color(gctx->ctx, gctx->color_label);
    graphics_draw_text(gctx->ctx, label_text, header_font, label_rect,
                       GTextOverflowModeFill, GTextAlignmentLeft, NULL);

#if defined(PBL_ROUND)
    // the strip was painted square, so it is cut to the ring before the outline goes over it
    trim_strip(gctx, top);
    if (!gctx->borderless)
    {
        draw_outline(gctx);
    }
    gctx->body = round_body(gctx, GRect(0, strip.below ? 0 : HEADER_H, gctx->bounds.size.w, gctx->bounds.size.h - HEADER_H), def->own_quarter);
#endif
}

/**
 * @brief Picks black or white for the header label so it stays readable on the accent block.
 *
 * The label sits on top of the solid accent colour, so a light accent wants black text and a
 * dark accent wants white. The channels are weighted by how bright the eye sees each one.
 *
 * @param accent The accent colour the label sits on.
 * @return GColorBlack on a light accent and GColorWhite on a dark one.
 */
static GColor label_color_for(GColor accent)
{
    int lum = accent.r * 21 + accent.g * 72 + accent.b * 7; // 0 (black) to 300 (white)
    return lum >= 150 ? GColorBlack : GColorWhite;
}

/**
 * @brief Lays one colour over another, unless it is GColorClear, which keeps what is under it.
 *
 * @param under The colour to change.
 * @param over The colour laid on.
 */
static void lay_color(GColor *under, GColor over)
{
    if (!gcolor_equal(over, GColorClear))
    {
        *under = over;
    }
}

/**
 * @brief Lays a module's colours over a palette one part at a time.
 *
 * @param pal The palette to change.
 * @param own The colours laid on, GColorClear for a part that keeps the palette's.
 */
static void lay_colors(Palette *pal, const ModuleColors *own)
{
    lay_color(&pal->accent, own->accent);
    lay_color(&pal->value, own->value);
    lay_color(&pal->icon, own->icon);
    lay_color(&pal->subtitle, own->subtitle);
}

/**
 * @brief Works out the colours a panel paints with under the current theme.
 *
 * Every theme starts from its base. VIBRANT lays its table's colours for the panel's group on top, then the
 * panel's own Look colours from the settings page go over that, and GColorClear in either keeps what is under
 * it. A ~6 or ~7 Look string shows in every theme. A ~3 or ~4 one shows only under THEME_CUSTOM, so a watch
 * updated before the page has been through draws as it did.
 *
 * @param own The panel's own id, which its Look colours are kept under.
 * @param group The id its Vibrant colours are kept under, already resolved through its theme_alias.
 * @return The four colours.
 */
static Palette module_palette(uint8_t own, uint8_t group)
{
    Palette pal = s_base_pal;
    if (s_theme == THEME_VIBRANT)
    {
        lay_colors(&pal, &MODULE_VIBRANT[module_row((ModuleType)group)]);
    }
#if defined(PANEL_KIT_SIGNATURE)
    if (s_theme == THEME_SIGNATURE)
    {
        pal = panel_kit_signature_palette(module_def((ModuleType)group)->features);
    }
#endif

    if (s_theme == THEME_CUSTOM || panel_kit_custom_everywhere())
    {
        ModuleColors look = panel_kit_custom_color(own);
        lay_colors(&pal, &look);
    }
    return pal;
}

/**
 * @brief Works out what a panel sits on: its own background when it has one, then its Look background, then
 * the theme's.
 *
 * The Look background follows the same theme rule as the Look colours in module_palette.
 *
 * @param module The panel's id, which its Look background is kept under.
 * @param own A Plugin panel's own background, GColorClear to fall back on the rest.
 * @return The background.
 */
static GColor work_out_background(ModuleType module, GColor own)
{
    GColor background = theme_background(s_theme);
    if (s_theme == THEME_CUSTOM || panel_kit_custom_everywhere())
    {
        lay_color(&background, panel_kit_custom_background(module));
    }
    lay_color(&background, own);
    return background;
}

void grid_ctx_use_colors_of(GridCtx *gctx, ModuleType module)
{
    // an id past the catalogue paints in the plain base colours, the way an empty cell does, so it
    // never reads past the end of the vibrant table
    uint8_t own = module < MOD_TYPE_COUNT ? (uint8_t)module : (uint8_t)MOD_EMPTY;

    // grouped panels share their head's Vibrant colours through theme_alias (the daily forecast reads
    // as the hourly panel, the watchlist as the stock panel). the Look colours are each panel's own
    const ModuleDef *def = module_def(own);
    Palette pal = module_palette(own, def->theme_alias ? def->theme_alias : own);

    gctx->color_value = pal.value;
    gctx->color_subtitle = pal.subtitle;
    gctx->color_accent = pal.accent;
    gctx->color_icon = pal.icon;
    gctx->color_label = label_color_for(pal.accent);
}

void panel_draw(GContext *ctx, GRect bounds, const void *data)
{
    const PanelSlot *slot = data;
    const ModuleDef *def = module_def(slot->module);

    GridCtx gctx = {
        .ctx = ctx,
        .bounds = bounds,
        .body = GRect(bounds.origin.x, bounds.origin.y + HEADER_H, bounds.size.w, bounds.size.h - HEADER_H),
        .size = slot->msize,
        .module = slot->module,
#if defined(PBL_ROUND)
        .screen = slot->frame.origin,
        .slot = slot - s_slots,
        .spine_right = slot->msize != MSIZE_1x4 && slot->msize != MSIZE_2x4 && slot->frame.origin.x < ROUND_MID - ROUND_GAP,
        .level = !slot->header_curves,
        // a panel in the middle of the watch has no narrow end, so it hangs from its header
        .flat_below = slot->header_curves ? slot->frame.origin.y + slot->frame.size.h / 2 < ROUND_MID : slot->header_below,
#endif
    };
    // a Plugin panel sets its own header, border, and colour, so it says how this placement looks
    bool own_look = module_is_plugin(slot->module);
    PanelLook look = {0};
    if (own_look)
    {
        plugin_panel_look(slot->module, &look);
    }

    // the Vibrant colours follow theme_alias, but the Look colours and the header/border flags below stay
    // per module id, so two grouped panels still keep their own
    grid_ctx_use_colors_of(&gctx, slot->module);

    // a panel's own colours go over the theme's one part at a time, the way the Look colours do, and a
    // part left clear keeps the theme's
    lay_color(&gctx.color_accent, look.colors.accent);
    lay_color(&gctx.color_value, look.colors.value);
    lay_color(&gctx.color_icon, look.colors.icon);
    lay_color(&gctx.color_subtitle, look.colors.subtitle);
    gctx.color_label = label_color_for(gctx.color_accent);

    // every module goes through draw_frame. the header is dropped for always-headerless
    // modules (the clock bar) or when this size's toggle hides it. the flags are per size AND
    // per module (its own id, not the theme head) so a grouped panel keeps its own
    // header/border toggle even while it shares its head's Vibrant colours
    bool never_headed = def->headerless_sizes & (1 << slot->msize);
#if defined(PBL_ROUND)
    // some of those modules have room for a header after all where it follows the ring, and then the toggle decides
    never_headed = never_headed && !(slot->header_curves && (def->curved_sizes & (1 << slot->msize)));
#endif
    // a Plugin panel carries its own header and border settings, so the face's switches never apply
    gctx.headerless = never_headed || (own_look ? look.headerless : panel_kit_headerless(slot->module, slot->msize));
    gctx.borderless = own_look ? look.borderless : panel_kit_borderless(slot->module, slot->msize);
    const char *label_text = look.label ? look.label : (def->get_label ? def->get_label(gctx.size) : def->label);

    // the canvas wipes the cell with the theme's background before this draws, so a panel on that one fills
    // nothing more
    s_panel_background = work_out_background(slot->module, look.background);
    if (!gcolor_equal(s_panel_background, theme_background(s_theme)))
    {
        fill_background(&gctx, s_panel_background);
    }
    draw_frame(&gctx, def, label_text);

    // a module paints its own body (e.g. the battery gauge) inside the frame
    if (def->body)
    {
        def->body(&gctx);
    }
}

void panel_engine_begin(const PanelSlot *slots)
{
    s_slots = slots;

    // every rebuild starts the icon cache empty, so the old layout's icons leave the heap before anything
    // else the new one needs, such as its ring labels or the health read, asks for room. the new layout loads
    // its own on its first paint
    icons_cleanup();

    // the theme and base palette are the same for every cell, so resolve them once here
    // rather than per cell. this runs again on a theme change via engine_rebuild
    s_theme = panel_kit_theme();
    s_base_pal = palette_for_theme(s_theme);
    s_panel_background = theme_background(s_theme);

    // the header font's seating nudge is the same for every cell too, so resolve it here from
    // the user's Header Font pick (the font handle itself lives under FONT_HEADER, set by the face)
    s_header = header_font_spec(panel_kit_header_font());

#if defined(PBL_ROUND)
    // a panel that follows the ring has no corners to round, so the Panel Style pick is left alone and the settings
    // page hides it there
    s_radius = 0;
    memset(s_wants, 0, sizeof(s_wants));
    free_labels(); // a layout with fewer headers on the ring would keep the old ones' pictures for nothing
#else
    // and the same for the Panel Style pick, so draw_frame reads a plain radius per cell
    s_radius = panel_style_radius(panel_kit_panel_style());
#endif
}
