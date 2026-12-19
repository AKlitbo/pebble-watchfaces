/**
 * @file grid_engine.c
 * @brief The Gridlock grid, built on the shared slot engine. Each layout cell becomes a
 * draw-slot: the slot engine owns the per-cell clipped layer and the repaint, and the shared panel engine
 * paints the cell.
 *
 * @ingroup gridlock_engine
 */
#include "engine/grid_engine.h"

#include "engine/layouts.h"

// the cells of the current layout, held so the draw-slots can point at them
static PanelSlot s_resolved[PANEL_SLOTS_MAX];

uint8_t gridlock_build(EngineSlot *out, uint8_t max, GRect bounds)
{
    (void)bounds;  // the layout resolves cells to absolute rects itself

    panel_engine_begin(s_resolved);

    uint8_t count = layouts_build(s_resolved, PANEL_SLOTS_MAX);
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
            .draw = panel_draw,
            .data = &s_resolved[i],
            .tags = module_def(s_resolved[i].module)->features,
        };
    }

    return count;
}
