/**
 * @file rim.c
 * @brief What rides the ring inside a round panel's header: bars, strips, marks, a track with a dot, and a word.
 * See panel_engine.h.
 *
 * Each one takes its piece of the ring and grows the context's rim by it, so whatever is drawn after keeps inside.
 *
 * @ingroup lib-panel-kit
 */
#include "engine/grid_engine.h"

#if defined(PBL_ROUND)
#include "panel-kit/engine/ring_parts.h"
#include "panel-kit/engine/round_rows.h"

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

#define RIM_LINES ROUND_RING ///< more than a bar covers, since no panel at the top or bottom reaches the middle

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
    uint8_t outer[RIM_LINES]; ///< how far out its outer edge is on each line from the first, so it is worked out once
    uint8_t inner[RIM_LINES]; ///< and its inner one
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
    int row = line - bar->first;
    if (line < bar->first || line >= bar->last || out < bar->spine || out >= bar->outer[row] || out < bar->inner[row])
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
    bar.spine = bar.half ? ROUND_INNER + 1 + RIM_BAR_END : 0;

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
        bar.outer[line - bar.first] = round_reach_at(bar.outside, line);
        bar.inner[line - bar.first] = round_reach_at(bar.inside, line);
    }

    for (int line = bar.first; line < bar.last; line++)
    {
        GBitmapDataRowInfo info = gbitmap_get_data_row_info(screen, line);
        int outer = bar.outer[line - bar.first];
        int inner = bar.inner[line - bar.first];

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
    int spine = ROUND_INNER + 1 + RIM_BAR_END + reach;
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

GPoint grid_rim_track(GridCtx *gctx, int pct, GColor dim, GColor dot, int mark)
{
    bool full = gctx->bounds.size.w >= FULL_CELL_W;
    int along = ROUND_RING - (gctx->rim ? gctx->rim : 1) - (full ? TRACK_OUT_FULL : TRACK_OUT);
    int32_t near = 0;
    int32_t far = 0;
    rim_ends(gctx, along, mark > TRACK_DOT ? mark : TRACK_DOT, &near, &far);

    // a full width panel's goes over the middle, from one far end to the other
    int32_t left = full || gctx->spine_right ? -far : near;
    int32_t right = full || !gctx->spine_right ? far : -near;
    track_arc(gctx, along, left, right, 1, dim);

    int32_t at = left + (right - left) * pct / 100;
    bool left_side = at < 0;
    GPoint middle = rim_point(gctx, along, left_side ? -at : at, left_side);
    if (pct >= 0)
    {
        track_arc(gctx, along, left, at, 2, gctx->color_accent);
        graphics_context_set_fill_color(gctx->ctx, dot);
        graphics_fill_circle(gctx->ctx, middle, full ? TRACK_DOT_FULL : TRACK_DOT);
    }
    gctx->rim = ROUND_RING - along + 1;
    gctx->rim_bar = true;
    return middle;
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
    RingWord *word = panel_ring_label(gctx->flat_below ? 1 : 3);
    const HeaderFontSpec *header = panel_header_font();
    int radius = rim_word_radius(gctx);
    int length = ring_word_length(word, header->letters, text, header->curved);
    int degrees = TRIGANGLE_TO_DEG((along + lead / 2) * RADIAN / radius);
    RingPlace place = {
        .degrees = gctx->flat_below ? 270 + degrees : 90 - degrees,
        .radius = radius * 10,
        .size = header->curved,
        .bold = true,
    };
    ring_word_draw(gctx->ctx, word, header->letters, text, place, ink);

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
#endif
