/**
 * @file grid_engine.c
 * @brief The Gridlock grid, built on the shared slot engine. Each layout cell becomes a
 * draw-slot: the shared engine owns the per-cell clipped layer and the repaint, and this
 * file just paints one cell. A cell gets its border, its header label, and the checker past it, and
 * the module paints the body inside them. The stores own the readings. When one changes, only the
 * cells that read it repaint.
 *
 * On a round screen each cell is the box around its slice of the ring. The engine draws the slice's
 * border and header and hands the module a body that fits inside the curve. A panel at the top or bottom
 * wears its header along the ring, and the rest wear it straight across.
 * @ingroup gridlock_engine
 */
#include "engine/grid_engine.h"

#include "engine/layouts.h"
#if defined(PBL_ROUND)
#include "engine/round_rows.h"
#include "ui/ring_words.h"
#endif
#include "mosaic/engine/catalog.h"
#include "mosaic/engine/vibrant_table.g.h"
#include "ui/fonts.h"
#include "mosaic/draw/header_fonts.h"
#include "mosaic/draw/panel_styles.h"
#include "theme/theme.h"
#include "system/settings/settings.h"
#include "settings_schema.h"

/// the header label sits 2px nearer the block's left edge than the body's PANEL_PAD, since the
/// header fonts carry their own left-bearing and a full PANEL_PAD read as a gap. the block keeps
/// PANEL_PAD after the text, so it shrinks by the same 2px
#define HEADER_TEXT_PAD (PANEL_PAD - 2)

#define HEADER_H 14    ///< header strip height

GRect grid_anchor(GridCtx *gctx, GSize size, GAlign anchor, int dx, int dy)
{
    GRect r = GRect(0, 0, size.w, size.h);
    switch (anchor)
    {
        case GAlignTopLeft:      r.origin = GPoint(gctx->body.origin.x, gctx->body.origin.y); break;
        case GAlignTop:          r.origin = GPoint(gctx->body.origin.x + (gctx->body.size.w - size.w) / 2, gctx->body.origin.y); break;
        case GAlignTopRight:     r.origin = GPoint(gctx->body.origin.x + gctx->body.size.w - size.w, gctx->body.origin.y); break;
        case GAlignLeft:         r.origin = GPoint(gctx->body.origin.x, gctx->body.origin.y + (gctx->body.size.h - size.h) / 2); break;
        case GAlignCenter:       r.origin = GPoint(gctx->body.origin.x + (gctx->body.size.w - size.w) / 2, gctx->body.origin.y + (gctx->body.size.h - size.h) / 2); break;
        case GAlignRight:        r.origin = GPoint(gctx->body.origin.x + gctx->body.size.w - size.w, gctx->body.origin.y + (gctx->body.size.h - size.h) / 2); break;
        case GAlignBottomLeft:   r.origin = GPoint(gctx->body.origin.x, gctx->body.origin.y + gctx->body.size.h - size.h); break;
        case GAlignBottom:       r.origin = GPoint(gctx->body.origin.x + (gctx->body.size.w - size.w) / 2, gctx->body.origin.y + gctx->body.size.h - size.h); break;
        case GAlignBottomRight:  r.origin = GPoint(gctx->body.origin.x + gctx->body.size.w - size.w, gctx->body.origin.y + gctx->body.size.h - size.h); break;
    }
    r.origin.x += dx;
    r.origin.y += dy;
    return r;
}

// the cells of the current layout, held so the draw-slots can point at them
static ResolvedSlot s_resolved[GRIDLOCK_MAX_CELLS];

// the theme and its base palette, worked out once per build. every cell shares the same
// base, so this stays out of the per-cell path. a theme change goes through engine_rebuild
// (see on_settings_changed), which re-runs gridlock_build and refreshes these
static uint8_t s_theme;
static Palette s_base_pal;

// the user's chosen Header Font, whose nudges seat its labels in the strip, picked once per build
// alongside the theme. 0/0 for the default Share Tech Mono
static const HeaderFontSpec *s_header;
static int8_t s_header_dy;

// the corner radius from the user's Panel Style pick, resolved once per build like the theme
// above so the per-cell path reads a number instead of the setting. 0 is the square Classic look
static uint8_t s_radius;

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

static void free_labels(void)
{
    for (int label = 0; label < CURVED_HEADERS; label++)
    {
        ring_word_free(&s_labels[label]);
    }
}
#endif

void gridlock_engine_cleanup(void)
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

/**
 * @brief Fills a rect with a 50% checkerboard pattern in `color`, blitting a cached bitmap.
 *
 * @param ctx The graphics context.
 * @param area The rect to fill (in the layer's own coordinates).
 * @param color The pixel colour.
 */
static void draw_checker(GContext *ctx, GRect area, GColor color)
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
#define FULL_CELL_W (ROUND_RING * 2)
#define RADIAN (TRIG_MAX_ANGLE * 100 / 628) ///< a turn as long round a circle as the circle's radius
#define CURVED_PAD 5         ///< kept either side of a label on the ring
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

static HeaderStrip header_strip(const GridCtx *gctx, bool below)
{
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

/** @brief Where the label's block ends on a curved header, as the direction from the middle of the watch. */
typedef struct
{
    int32_t out;  ///< how far across it points
    int32_t down; ///< how far up or down it points
} LabelEnd;

/**
 * @brief Paints a header along the ring: a solid block behind the label and the checker past it.
 *
 * The block starts against the middle of the watch, where the ring is level and the label reads best. A
 * full width panel has one either side of the middle, which makes a single block around its label. It goes
 * straight into the frame buffer, since the checker has to keep to a curve.
 *
 * @param gctx The grid context, whose rim is the header's thickness.
 * @param end Where the label's block ends.
 */
static void paint_curved_header(GridCtx *gctx, LabelEnd end)
{
    GBitmap *screen = graphics_capture_frame_buffer(gctx->ctx);
    if (!screen)
    {
        return;
    }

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
            bool block = (2 * out + 1) * end.down <= down * end.out;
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
    int room = arc * middle / RADIAN * (half ? 1 : 2) - CURVED_PAD * 2;

    RingWord *word = &s_labels[(gctx->flat_below ? 0 : 2) + (half && !gctx->spine_right ? 1 : 0)];
    int size = s_header->curved;
    int length = ring_word_length(word, s_header->letters, label, size);
    for (; length > room && size > CURVED_SMALLEST; size--)
    {
        length = ring_word_length(word, s_header->letters, label, size - 1);
    }

    // how far along the ring the block ends and the label's middle is, from straight up or down
    int block = half ? length + CURVED_PAD * 2 : length / 2 + CURVED_PAD;
    int32_t ends = block * RADIAN / middle;
    if (ends > arc - CURVED_HATCH_LEAST * RADIAN / middle)
    {
        ends = TRIG_MAX_ANGLE / 4; // too little checker left to be worth showing
    }
    paint_curved_header(gctx, (LabelEnd){.out = sin_lookup(ends), .down = cos_lookup(ends)});

    int degrees = half ? TRIGANGLE_TO_DEG((CURVED_PAD + length / 2) * RADIAN / middle) : 0;
    bool clockwise = gctx->flat_below != gctx->spine_right;
    RingPlace place = {
        .degrees = (gctx->flat_below ? 270 : 90) + (clockwise ? degrees : -degrees),
        .span = 180,
        .radius = middle * 10,
        .size = size,
        .smallest = size,
        .bold = true,
    };
    ring_word_draw(gctx->ctx, word, s_header->letters, label, place, gctx->color_label);
}

#define RIM_BAR_GAP 2       ///< between the header, or the ring, and the bar riding it
#define RIM_BAR_H 4         ///< how thick an unbroken bar is, the same as a straight one
#define RIM_GAUGE_H 6       ///< and one cut into cells, where the panel is big enough to spare it
#define RIM_STRIP_H 8       ///< and one whose cells are shaded in part, which need room inside their outline
#define RIM_BAR_END 3       ///< kept clear of the panel's straight borders
#define RIM_CELL_GAP 2      ///< between two cells

// how far round the ring a point is from straight up or down, in pixels along a circle of this radius
static int along_ring(int out, int down, int radius)
{
    return atan2_lookup((int16_t)out, (int16_t)down) * radius / RADIAN;
}

#define SHARE_MOST 12 ///< two sizes further apart than this keep their own, since they don't read as a mismatch

// the reading size each cell wants on its own, from the last time it drew
typedef struct
{
    uint8_t kind;
    uint8_t size;
} SizeWant;

static SizeWant s_wants[GRIDLOCK_MAX_CELLS];
static bool s_share_queued; // a repaint is on its way for a size that changed

static void share_repaint(void *context)
{
    (void)context;
    s_share_queued = false;
    engine_mark_dirty();
}

int grid_share_size(const GridCtx *gctx, ShareKind kind, int size, bool record)
{
    const ResolvedSlot *own = &s_resolved[gctx->slot];
    const SizeWant want = { kind, size };
    bool changed = record && (s_wants[gctx->slot].kind != want.kind || s_wants[gctx->slot].size != want.size);
    s_wants[gctx->slot] = record ? want : s_wants[gctx->slot];

    for (int index = 0; index < GRIDLOCK_MAX_CELLS; index++)
    {
        const ResolvedSlot *other = &s_resolved[index];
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

// a bar riding the ring, as the sums that place it
typedef struct
{
    int  first;    ///< the first line it may draw on
    int  last;     ///< the line after its last
    int  outside;  ///< the radius of its outer edge
    int  inside;   ///< and of its inner one
    int  middle;   ///< halfway between them, which its length is measured along
    int  spine;    ///< where a half width panel's bar starts, from the middle of the watch
    int  near;     ///< how far along the ring that is
    int  far;      ///< how far along it the bar ends
    int  length;
    int  segments; ///< how many cells it is cut into, or 0
    bool half;     ///< whether it is one side only
} RimBar;

// which cell of the bar a pixel is in, and how far along the bar that is from the left. -1 is none, and an
// unbroken bar is all one cell. side is 0 left of the middle of the watch and 1 right of it
static int rim_cell(const RimBar *bar, int out, int line, int side, int *at)
{
    if (out < 0)
    {
        out = -1 - out; // over the middle, onto the other side
        side = !side;
    }
    if (line < bar->first || line >= bar->last || out < bar->spine || out >= round_reach_at(bar->outside, line) ||
        out < round_reach_at(bar->inside, line))
    {
        return -1;
    }

    int down = line < ROUND_MID ? ROUND_MID - line : line - ROUND_MID + 1;
    int along = along_ring(out, down, bar->middle);
    *at = bar->half ? (side ? along - bar->near : bar->far - 1 - along) : (side ? bar->far + along : bar->far - 1 - along);
    // the last line cuts the end off level, so the corner past the end's own middle still counts
    *at = *at < 0 ? 0 : *at >= bar->length ? bar->length - 1 : *at;
    if (bar->segments == 0)
    {
        return 0;
    }

    int cell = *at * bar->segments / bar->length;
    int end = (cell + 1) * bar->length / bar->segments - (cell < bar->segments - 1 ? RIM_CELL_GAP : 0);
    return *at < end ? cell : -1;
}

// draws a bar along the ring. it fills up to pct, or with spans it shades each cell's own piece instead.
// with another context the second cell wears that one's accent
static void draw_rim_bar(GridCtx *gctx, int pct, int segments, int thick, const RimSpan *spans, const GridCtx *other)
{
    GBitmap *screen = graphics_capture_frame_buffer(gctx->ctx);
    if (!screen)
    {
        return;
    }

    RimBar bar = { .segments = segments, .half = gctx->bounds.size.w < FULL_CELL_W };
    bar.outside = ROUND_RING - (gctx->rim ? gctx->rim : 1) - RIM_BAR_GAP;
    bar.inside = bar.outside - thick;
    bar.middle = bar.outside - thick / 2;
    bar.first = gctx->screen.y + (gctx->flat_below ? 0 : RIM_BAR_END + 1);
    bar.last = gctx->screen.y + gctx->bounds.size.h - (gctx->flat_below ? RIM_BAR_END + 1 : 0);
    bar.spine = bar.half ? ROUND_GAP / 2 + 1 + RIM_BAR_END : 0;

    // the bar runs from near to far along the ring on one side, or across the top from one far end to the other
    int wide = gctx->flat_below ? ROUND_MID - bar.last : bar.first - ROUND_MID;
    bar.near = along_ring(bar.spine, bar.middle, bar.middle);
    bar.far = along_ring(round_reach_at(bar.middle, gctx->flat_below ? bar.last - 1 : bar.first), wide, bar.middle);
    bar.length = bar.half ? bar.far - bar.near : bar.far * 2;
    int fill = bar.length * pct / 100;
    int lit = (segments * pct + 50) / 100;
    lit = lit == 0 && pct > 0 ? 1 : lit;

    for (int line = bar.first; line < bar.last; line++)
    {
        GBitmapDataRowInfo info = gbitmap_get_data_row_info(screen, line);
        int outer = round_reach_at(bar.outside, line);
        int inner = round_reach_at(bar.inside, line);

        for (int out = inner > bar.spine ? inner : bar.spine; out < outer; out++)
        {
            for (int side = bar.half ? !gctx->spine_right : 0; side < (bar.half && gctx->spine_right ? 1 : 2); side++)
            {
                int at = 0;
                int cell = rim_cell(&bar, out, line, side, &at);
                int x = side ? ROUND_MID + out : ROUND_MID - 1 - out;
                if (cell < 0 || x < info.min_x || x > info.max_x)
                {
                    continue;
                }

                // a span is in sixtieths of its cell, as the minutes of an hour are
                bool full = segments > 0 ? cell < lit : at < fill;
                if (spans)
                {
                    int sixtieth = (at - cell * bar.length / segments) * 60 * segments / bar.length;
                    full = sixtieth >= spans[cell].from && sixtieth < spans[cell].to;
                }

                // an empty stretch is only its outline, which is every pixel with a neighbour outside its cell
                int beside = 0;
                if (full || rim_cell(&bar, out - 1, line, side, &beside) != cell ||
                    rim_cell(&bar, out + 1, line, side, &beside) != cell || rim_cell(&bar, out, line - 1, side, &beside) != cell ||
                    rim_cell(&bar, out, line + 1, side, &beside) != cell)
                {
                    GColor ink = spans && !other && !full ? gctx->color_subtitle : gctx->color_accent;
                    info.data[x] = other && cell == 1 ? other->color_accent.argb : ink.argb;
                }
            }
        }
    }

    graphics_release_frame_buffer(gctx->ctx, screen);
    gctx->rim = ROUND_RING - bar.inside;
    gctx->rim_bar = true;
}

void grid_rim_bar(GridCtx *gctx, int pct, int segments)
{
    draw_rim_bar(gctx, pct, segments, segments > 0 && gctx->size != MSIZE_1x2 ? RIM_GAUGE_H : RIM_BAR_H, NULL, NULL);
}

void grid_rim_strip(GridCtx *gctx, const RimSpan *spans, int cells)
{
    draw_rim_bar(gctx, 0, cells, RIM_STRIP_H, spans, NULL);
}

void grid_rim_pair(GridCtx *gctx, const GridCtx *other, int pct, int other_pct)
{
    const RimSpan spans[] = { { 0, pct * 60 / 100 }, { 0, other_pct * 60 / 100 } };
    draw_rim_bar(gctx, 0, ARRAY_LENGTH(spans), RIM_BAR_H, spans, other);
}

// where a mark's middle can go along the ring in a corner: from beside the middle of the watch to over the panel's
// wide edge, as angles from straight up or down. along is how far out the marks are and reach how big one is
static void rim_ends(const GridCtx *gctx, int along, int reach, int32_t *near, int32_t *far)
{
    int spine = ROUND_GAP / 2 + 1 + RIM_BAR_END + reach;
    int edge = gctx->flat_below ? gctx->screen.y + gctx->bounds.size.h - 2 - RIM_BAR_END - reach
                                : gctx->screen.y + 1 + RIM_BAR_END + reach;
    *near = atan2_lookup((int16_t)spine, (int16_t)round_reach_at(along, ROUND_MID + spine));
    *far = atan2_lookup((int16_t)round_reach_at(along, edge), (int16_t)abs(edge - ROUND_MID));
}

// the pixel that far round from straight up or down, on one side
static GPoint rim_point(const GridCtx *gctx, int along, int32_t angle, bool left_side)
{
    int out = (sin_lookup(angle) * along + TRIG_MAX_RATIO / 2) / TRIG_MAX_RATIO;
    int down = (cos_lookup(angle) * along + TRIG_MAX_RATIO / 2) / TRIG_MAX_RATIO;
    return GPoint((left_side ? ROUND_MID - 1 - out : ROUND_MID + out) - gctx->screen.x,
                  (gctx->flat_below ? ROUND_MID - 1 - down : ROUND_MID + down) - gctx->screen.y);
}

void grid_rim_points(GridCtx *gctx, GPoint *points, int count, int radius)
{
    int along = ROUND_RING - (gctx->rim ? gctx->rim : 1) - RIM_BAR_END - radius;
    int32_t near = 0;
    int32_t far = 0;
    rim_ends(gctx, along, radius, &near, &far);

    for (int index = 0; index < count; index++)
    {
        int step = gctx->spine_right ? count - 1 - index : index;
        points[index] = rim_point(gctx, along, near + (far - near) * step / (count - 1), gctx->spine_right);
    }
    gctx->rim = ROUND_RING - along + radius;
    gctx->rim_bar = true;
}

#define TRACK_DOT 3  ///< the dot's radius
#define TRACK_DOT_FULL 2 ///< and in a full width panel, whose words go closer to the line
#define TRACK_OUT 8  ///< from the header to the line
#define TRACK_OUT_FULL 6 ///< and in a full width panel

// part of the line, between two angles from straight up or down. left of the middle is below zero
static void track_arc(GridCtx *gctx, int along, int32_t from, int32_t to, int width, GColor color)
{
    // the SDK counts clockwise from the top, so the bottom of the watch runs the other way round
    int32_t start = gctx->flat_below ? from : TRIG_MAX_ANGLE / 2 - to;
    int32_t end = gctx->flat_below ? to : TRIG_MAX_ANGLE / 2 - from;

    GRect ring = GRect(ROUND_MID - along - gctx->screen.x, ROUND_MID - along - gctx->screen.y, along * 2, along * 2);
    graphics_context_set_stroke_color(gctx->ctx, color);
    graphics_context_set_stroke_width(gctx->ctx, width);
    graphics_draw_arc(gctx->ctx, ring, GOvalScaleModeFitCircle, start, end);
    graphics_context_set_stroke_width(gctx->ctx, 1);
}

void grid_rim_track(GridCtx *gctx, int pct, GColor dim, GColor dot)
{
    bool full = gctx->bounds.size.w >= FULL_CELL_W;
    int along = ROUND_RING - (gctx->rim ? gctx->rim : 1) - (full ? TRACK_OUT_FULL : TRACK_OUT);
    int32_t near = 0;
    int32_t far = 0;
    rim_ends(gctx, along, TRACK_DOT, &near, &far);

    // a full width panel's goes over the middle, from one far end to the other
    int32_t left = full || gctx->spine_right ? -far : near;
    int32_t right = full || !gctx->spine_right ? far : -near;
    track_arc(gctx, along, left, right, 1, dim);

    if (pct >= 0)
    {
        int32_t at = left + (right - left) * pct / 100;
        bool left_side = at < 0;
        track_arc(gctx, along, left, at, 2, gctx->color_accent);
        graphics_context_set_fill_color(gctx->ctx, dot);
        graphics_fill_circle(gctx->ctx, rim_point(gctx, along, left_side ? -at : at, left_side), full ? TRACK_DOT_FULL : TRACK_DOT);
    }
    gctx->rim = ROUND_RING - along + 1;
    gctx->rim_bar = true;
}

#define RIM_WORD_GAP 3  ///< between the header and the tops or feet of a word inside it
#define RIM_WORD_HALF 4 ///< half the height of its capitals

// the radius the middle of a word inside the header sits on
static int rim_word_radius(const GridCtx *gctx)
{
    return ROUND_RING - (gctx->rim ? gctx->rim : 1) - RIM_WORD_GAP - RIM_WORD_HALF - 1;
}

int grid_rim_word(GridCtx *gctx, const char *text, int along, int lead, GColor ink)
{
    // a full width panel's header takes the first of its end's two labels, which leaves the second
    RingWord *word = &s_labels[gctx->flat_below ? 1 : 3];
    int radius = rim_word_radius(gctx);
    int length = ring_word_length(word, s_header->letters, text, s_header->curved);
    int degrees = TRIGANGLE_TO_DEG((along + lead / 2) * RADIAN / radius);
    RingPlace place = {
        .degrees = gctx->flat_below ? 270 + degrees : 90 - degrees,
        .span = 180,
        .radius = radius * 10,
        .size = s_header->curved,
        .smallest = s_header->curved,
        .bold = true,
    };
    ring_word_draw(gctx->ctx, word, s_header->letters, text, place, ink);

    // from the whole degree the word went to, so the mark keeps its gap
    return DEG_TO_TRIGANGLE(degrees) * radius / RADIAN - length / 2 - lead;
}

#define BLOCK_SUB 3 ///< each pixel is looked at in this many places across and down, to smooth a block's edges

// draws one block turned to stand at its place on the ring
static void draw_rim_block(GBitmap *screen, GRect block, int along, int radius, bool top, GColor ink)
{
    // a sample is counted in halves of a step from the middle of the watch, which falls between two pixels
    const int32_t unit = TRIG_MAX_RATIO * BLOCK_SUB * 2;
    int32_t angle = (2 * (along + block.origin.x) + block.size.w) * RADIAN / (2 * radius);
    int32_t across = cos_lookup(angle);
    int32_t lean = sin_lookup(angle);
    int up = block.origin.y + block.size.h / 2 - RIM_WORD_HALF;
    int away = top ? radius + up : radius - up;
    int middle_x = ROUND_MID + lean * away / TRIG_MAX_RATIO;
    int middle_y = ROUND_MID + (top ? -1 : 1) * (across * away / TRIG_MAX_RATIO);
    int reach = (block.size.w + block.size.h) / 2 + 2;

    for (int y = middle_y - reach; y <= middle_y + reach; y++)
    {
        GBitmapDataRowInfo info = gbitmap_get_data_row_info(screen, y);
        for (int x = middle_x - reach; x <= middle_x + reach; x++)
        {
            int hits = 0;
            for (int sample = 0; sample < BLOCK_SUB * BLOCK_SUB; sample++)
            {
                int32_t right = (x - ROUND_MID) * BLOCK_SUB * 2 + 1 + sample % BLOCK_SUB * 2;
                int32_t down = (y - ROUND_MID) * BLOCK_SUB * 2 + 1 + sample / BLOCK_SUB * 2;
                int32_t out = top ? -down : down;
                int32_t beside = right * across - out * lean;
                int32_t height = right * lean + out * across - radius * unit;
                height = (top ? height : -height) + RIM_WORD_HALF * unit;
                hits += 2 * (beside < 0 ? -beside : beside) <= block.size.w * unit && height >= block.origin.y * unit &&
                        height < (block.origin.y + block.size.h) * unit;
            }
            if (hits == 0 || x < info.min_x || x > info.max_x)
            {
                continue;
            }

            const int all = BLOCK_SUB * BLOCK_SUB;
            GColor under = { .argb = info.data[x] };
            under.r = (under.r * (all - hits) + ink.r * hits + all / 2) / all;
            under.g = (under.g * (all - hits) + ink.g * hits + all / 2) / all;
            under.b = (under.b * (all - hits) + ink.b * hits + all / 2) / all;
            info.data[x] = under.argb;
        }
    }
}

void grid_rim_blocks(GridCtx *gctx, const GRect *blocks, int count, int along, GColor ink)
{
    GBitmap *screen = graphics_capture_frame_buffer(gctx->ctx);
    if (!screen)
    {
        return;
    }

    for (int index = 0; index < count; index++)
    {
        draw_rim_block(screen, blocks[index], along, rim_word_radius(gctx), gctx->flat_below, ink);
    }
    graphics_release_frame_buffer(gctx->ctx, screen);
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
        int run = reach - round_reach(line < ROUND_MID ? line - 1 : line + 1);
        run = run > 0 ? run : 1;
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
static HeaderStrip header_strip(const GridCtx *gctx, bool below)
{
    (void)below;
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
 * @brief Draws the usual panel frame and body for a module in the layer's own space.
 *
 * @param gctx The grid context.
 * @param def The module description.
 * @param headerless Drop the header strip.
 * @param borderless Skip the outline.
 * @param below Put the header along the bottom edge. Only a round screen asks for it.
 * @param curved Run the header along the ring. Only a round screen asks for it.
 */
static void draw_panel(GridCtx *gctx, const ModuleDef *def, bool headerless, bool borderless, bool below, bool curved)
{
    // remember the frame state so helpers can adapt (EDGE_PAD, headerless font scaling)
    gctx->borderless = borderless;
    gctx->headerless = headerless;

    // the outer outline is identical in the headed and headerless layouts, so draw it once here.
    // borderless skips it for a frameless look, independent of the header
    // a round panel with a header draws it further down, once the strip has been cut to the ring
#if defined(PBL_ROUND)
    bool outline_now = headerless;
#else
    bool outline_now = true;
#endif
    if (!borderless && outline_now)
    {
        draw_outline(gctx);
    }

    // headerless drops the 14px header strip and hands the module the whole tile. the body
    // reads gctx->headerless when its layout depends on which it got (e.g. the analog clock)
    if (headerless)
    {
        gctx->body = gctx->bounds;
#if defined(PBL_ROUND)
        gctx->body = round_body(gctx, gctx->body, def->own_quarter);
#endif
        if (def->body)
        {
            def->body(gctx);
        }
        return;
    }

    // --- header. solid label block plus a 50% checker pattern across the strip ---
    // the header font is the user's Header Font pick (registered as FONT_HEADER). s_header
    // and s_header_dy seat that font in the strip. worked out once per build in gridlock_build
    const char *label_text = def->get_label ? def->get_label(gctx->size) : def->label;

#if defined(PBL_ROUND)
    if (curved)
    {
        draw_curved_header(gctx, label_text);
        if (!borderless)
        {
            draw_outline(gctx);
        }

        // the wide edge has only the border on it, so the body starts past that line
        gctx->body = round_body(gctx, GRect(0, gctx->flat_below ? 0 : 1, gctx->bounds.size.w, gctx->bounds.size.h - 1), def->own_quarter);
        if (def->body)
        {
            def->body(gctx);
        }
        return;
    }
#else
    (void)curved;
#endif

    GFont header_font = fonts_get(FONT_HEADER);
    GSize text_size = graphics_text_layout_get_content_size(label_text, header_font,
                                                            GRect(0, 0, gctx->bounds.size.w, HEADER_H),
                                                            GTextOverflowModeFill, GTextAlignmentLeft);

    HeaderStrip strip = header_strip(gctx, below);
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
        draw_checker(gctx->ctx, GRect(dither_x, block_top + (strip.below ? 0 : 1), dither_w, strip_h - 1), gctx->color_accent);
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
    GRect label_rect = GRect(label_x + HEADER_TEXT_PAD + header_label_dx(s_header, label_text), block_top - 1 + s_header_dy,
                             label_w - HEADER_TEXT_PAD - PANEL_PAD, HEADER_H);
    graphics_context_set_text_color(gctx->ctx, gctx->color_label);
    graphics_draw_text(gctx->ctx, label_text, header_font, label_rect,
                       GTextOverflowModeFill, GTextAlignmentLeft, NULL);

#if defined(PBL_ROUND)
    // the strip was painted square, so it is cut to the ring before the outline goes over it
    trim_strip(gctx, top);
    if (!borderless)
    {
        draw_outline(gctx);
    }
    gctx->body = round_body(gctx, GRect(0, below ? 0 : HEADER_H, gctx->bounds.size.w, gctx->bounds.size.h - HEADER_H), def->own_quarter);
#endif

    // a module paints its own body (e.g. the battery gauge) under the shared header above
    if (def->body)
    {
        def->body(gctx);
    }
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
 * @brief Works out the colours a panel paints with under the current theme.
 *
 * VIBRANT paints each module's own colours on top of the mono base, and GColorClear in its table
 * means keep the base. CUSTOM starts from the plain mono look and takes only the channels the
 * config page set. MONO and MONO_INVERSE stay on the plain base palette.
 *
 * @param theme_module The module whose colours to use, already resolved through its theme_alias.
 * @return The four colours.
 */
static Palette module_palette(uint8_t theme_module)
{
    Palette pal = s_base_pal;

    if (s_theme == THEME_VIBRANT)
    {
        const ModuleColors *v = &MODULE_VIBRANT[theme_module];
        if (!gcolor_equal(v->accent, GColorClear))   pal.accent = v->accent;
        if (!gcolor_equal(v->value, GColorClear))    pal.value = v->value;
        if (!gcolor_equal(v->icon, GColorClear))     pal.icon = v->icon;
        if (!gcolor_equal(v->subtitle, GColorClear)) pal.subtitle = v->subtitle;
    }

    if (s_theme == THEME_CUSTOM)
    {
        GridlockCustomColor custom = gridlock_custom_color(theme_module);
        if (custom.accent_set)
        {
            pal.accent = custom.accent;
            pal.subtitle = custom.accent; // the caption follows the accent by default
        }
        if (custom.value_set)    pal.value = custom.value;
        if (custom.icon_set)     pal.icon = custom.icon;
        if (custom.subtitle_set) pal.subtitle = custom.subtitle; // its own colour wins when set
    }

    return pal;
}

void grid_ctx_use_colors_of(GridCtx *gctx, ModuleType module)
{
    // an id past the catalogue paints in the plain base colours, the way an empty cell does, so it
    // never reads past the end of the vibrant table
    uint8_t own = module < MOD_TYPE_COUNT ? (uint8_t)module : (uint8_t)MOD_EMPTY;

    // grouped panels borrow their primary's colours via theme_alias (the daily forecast reads
    // as the hourly panel, the watchlist as the stock panel)
    const ModuleDef *def = module_def(own);
    Palette pal = module_palette(def->theme_alias ? def->theme_alias : own);

    gctx->color_value = pal.value;
    gctx->color_subtitle = pal.subtitle;
    gctx->color_accent = pal.accent;
    gctx->color_icon = pal.icon;
    gctx->color_label = label_color_for(pal.accent);
}

/**
 * @brief Draw-slot callback: paints one cell's module. `data` points at the cell's
 * ResolvedSlot and `bounds` is the cell's own (layer-local) rect.
 *
 * @param ctx The graphics context.
 * @param bounds The cell bounds in its own coordinates.
 * @param data The ResolvedSlot for this cell.
 */
static void cell_draw(GContext *ctx, GRect bounds, const void *data)
{
    const ResolvedSlot *slot = data;
    const ModuleDef *def = module_def(slot->module);

    GridCtx gctx = {
        .ctx = ctx,
        .bounds = bounds,
        .body = GRect(bounds.origin.x, bounds.origin.y + HEADER_H, bounds.size.w, bounds.size.h - HEADER_H),
        .size = slot->msize,
#if defined(PBL_ROUND)
        .screen = slot->frame.origin,
        .slot = slot - s_resolved,
        .spine_right = slot->msize != MSIZE_1x4 && slot->msize != MSIZE_2x4 && slot->frame.origin.x < ROUND_MID - ROUND_GAP,
        .level = !slot->header_curves,
        // a panel in the middle of the watch has no narrow end, so it hangs from its header
        .flat_below = slot->header_curves ? slot->frame.origin.y + slot->frame.size.h / 2 < ROUND_MID : slot->header_below,
#endif
    };
    // the colours follow theme_alias, but the header/border flags below stay per size and per
    // module id, so two grouped panels still toggle independently
    grid_ctx_use_colors_of(&gctx, (ModuleType)slot->module);

    // every module goes through draw_panel. the header is dropped for always-headerless
    // modules (the clock bar) or when this size's toggle hides it. the flags are per size AND
    // per module (its own id, not the theme head) so a grouped panel keeps its own
    // header/border toggle even while it shares its primary's colour
    bool never_headed = def->headerless_sizes & (1 << slot->msize);
#if defined(PBL_ROUND)
    // some of those modules have room for a header after all where it follows the ring, and then the toggle decides
    never_headed = never_headed && !(slot->header_curves && (def->curved_sizes & (1 << slot->msize)));
#endif
    bool headerless = never_headed || gridlock_module_headerless(slot->module, slot->msize);
    bool borderless = gridlock_module_borderless(slot->module, slot->msize);
#if defined(PBL_ROUND)
    draw_panel(&gctx, def, headerless, borderless, slot->header_below, slot->header_curves);
#else
    draw_panel(&gctx, def, headerless, borderless, false, false);
#endif
}

uint8_t gridlock_build(EngineSlot *out, uint8_t max, GRect bounds)
{
    (void)bounds;  // the layout resolves cells to absolute rects itself

    // the theme and base palette are the same for every cell, so resolve them once here
    // rather than per cell in cell_draw. this runs again on a theme change via engine_rebuild
    s_theme = settings_u8(SETTING_THEME);
    s_base_pal = palette_for_theme(s_theme);

    // the header font's seating nudge is the same for every cell too, so resolve it here from
    // the user's Header Font pick (the font handle itself lives under FONT_HEADER, set in main)
    const HeaderFontSpec *header = header_font_spec(gridlock_header_font());
    s_header = header;
    s_header_dy = header->dy;

    // and the same for the Panel Style pick, so draw_panel reads a plain radius per cell
    s_radius = panel_style_radius(gridlock_panel_style());

#if defined(PBL_ROUND)
    memset(s_wants, 0, sizeof(s_wants));
    free_labels(); // a layout with fewer headers on the ring would keep the old ones' pictures for nothing
#endif

    uint8_t count = layouts_build(s_resolved, GRIDLOCK_MAX_CELLS);
    if (count > max)
    {
        count = max;
    }

    for (uint8_t i = 0; i < count; i++)
    {
        // a draw-slot per cell: the shared engine makes the clipped layer, we paint it. tags
        // are the module's feature mask so a store change only repaints the cells that read it
        out[i] = (EngineSlot){
            .frame = s_resolved[i].frame,
            .draw = cell_draw,
            .data = &s_resolved[i],
            .tags = module_def(s_resolved[i].module)->features,
        };
    }

    return count;
}
