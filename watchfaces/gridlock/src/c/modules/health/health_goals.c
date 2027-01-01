/**
 * @file health_goals.c
 * @brief The Daily Goals panel: steps, calories, and active minutes, each in its own panel's colour with a
 * bar that is full once its goal is met. At the top or bottom of a round watch the bars ride the ring.
 * @ingroup gridlock_mod_health
 */
#include "health_goals.h"
#include "contract/fonts.h"
#include "panel-kit/draw/ink_text.h"
#include "contract/contract.h"
#include "math/pct.h"
#include "panel-kit/draw/icons.h"
#include "panel-kit/modules/health/health_activity.h"
#include "panel-kit/modules/health/health_calories.h"
#include "panel-kit/modules/health/health_steps.h"

enum
{
    GOAL_STEPS,
    GOAL_CALORIES,
    GOAL_ACTIVE,
    GOAL_COUNT
};

/** @brief One of the panel's goals, ready to draw. */
typedef struct
{
    GridCtx     gctx;      ///< a copy in that goal's own colours
    const char *label;     ///< what it is, in capitals
    char        value[16]; ///< the reading
    const char *unit;      ///< a small unit after it, or NULL
    int         pct;       ///< how far to the goal it is, from 0 to 100
    uint32_t    icon;      ///< its picture
} Goal;

static void read_goals(GridCtx *gctx, Goal goals[GOAL_COUNT])
{
    static const struct
    {
        const StatPanelDesc *desc;
        const char *label;
        uint8_t module;
    } sources[GOAL_COUNT] = {
        [GOAL_STEPS] = { &health_steps_goal_desc, "STEPS", MOD_HEALTH_STEPS },
        [GOAL_CALORIES] = { &health_calories_desc, "KCAL", MOD_HEALTH_CALORIES },
        [GOAL_ACTIVE] = { &health_activity_desc, "ACTIVE", MOD_HEALTH_ACTIVITY },
    };

    for (int index = 0; index < GOAL_COUNT; index++)
    {
        Goal *goal = &goals[index];
        const StatPanelDesc *desc = sources[index].desc;
        *goal = (Goal){ .gctx = *gctx, .label = sources[index].label, .icon = desc->base.icon->res };
        grid_ctx_use_colors_of(&goal->gctx, sources[index].module);
        desc->base.value_1x2(goal->value, sizeof(goal->value), &goal->unit);

        char target_text[16];
        int value = 0;
        int target = 0;
        desc->goal_2x2(target_text, sizeof(target_text), &value, &target);
        goal->pct = pct_of(value, target);
    }
}

#if defined(PBL_ROUND)
#define CAP_OUT 3       ///< the numbers' gap from the panel's wide edge, and between everything over them
#define CAP_LABEL_GAP 2 ///< between KCAL and its number
#define CAP_CELL_PAD 6  ///< between the line down the middle and the two numbers beside it

// draws the steps on their own at the biggest size the bars leave room for, with their label past them
static void draw_cap_steps(Goal *steps, int out)
{
    static const uint8_t sizes[] = { FONT_TEKO_54, FONT_TEKO_46, FONT_TEKO_42, FONT_TEKO_34, FONT_TEKO_26 };
    GridCtx *gctx = &steps->gctx;
    int middle = gctx->bounds.size.w / 2;
    int label_h = ink_height(FONT_STM_12);

    for (size_t index = 0; index < ARRAY_LENGTH(sizes); index++)
    {
        int height = ink_height(sizes[index]);
        int width = gh_text_w(steps->value, sizes[index]);
        int top = gh_out(gctx, out, height);
        int label_top = gh_out(gctx, out + height + CAP_OUT, label_h);
        int label_w = gh_text_w(steps->label, FONT_STM_12);
        int left = 0;
        int right = 0;
        int label_left = 0;
        int label_right = 0;
        grid_span(gctx, top, top + height, &left, &right);
        grid_span(gctx, label_top, label_top + label_h, &label_left, &label_right);
        bool fits = width <= right - left - PANEL_PAD && label_w <= label_right - label_left - PANEL_PAD;
        if (fits || index == ARRAY_LENGTH(sizes) - 1)
        {
            ink_text(gctx, steps->value, sizes[index], gctx->color_value, middle - width / 2, top);
            ink_text(gctx, steps->label, FONT_STM_12, gctx->color_subtitle, middle - label_w / 2, label_top);
            return;
        }
    }
}

// the three bars follow the ring, one inside the other, and the readings go in the dome they leave
static void draw_cap(GridCtx *gctx, Goal goals[GOAL_COUNT])
{
    for (int index = 0; index < GOAL_COUNT; index++)
    {
        goals[index].gctx.rim = gctx->rim;
        grid_rim_bar(&goals[index].gctx, goals[index].pct, 0);
        gctx->rim = goals[index].gctx.rim;
    }
    for (int index = 0; index < GOAL_COUNT; index++)
    {
        goals[index].gctx.rim = gctx->rim;
    }

    // calories and active minutes share the wide edge, either side of a line down the middle
    Goal *calories = &goals[GOAL_CALORIES];
    Goal *active = &goals[GOAL_ACTIVE];
    const FontId font = FONT_TEKO_26;
    int height = ink_height(font);
    int middle = gctx->bounds.size.w / 2;
    int top = gh_out(gctx, CAP_OUT, height);
    int unit_top = top + height - ink_height(FONT_STM_12);
    int number_w = gh_text_w(calories->value, font);
    int label_w = gh_text_w(calories->label, FONT_STM_12) + CAP_LABEL_GAP;

    // a long count would reach the bars, so then the line moves over with it
    int left = 0;
    int right = 0;
    grid_span(gctx, top, top + height, &left, &right);
    int needed = left + PANEL_PAD + label_w + number_w + CAP_CELL_PAD;
    middle = needed > middle ? needed : middle;

    int number_x = middle - CAP_CELL_PAD - number_w;
    ink_text(&calories->gctx, calories->value, font, calories->gctx.color_value, number_x, top);
    ink_text(&calories->gctx, calories->label, FONT_STM_12, gctx->color_subtitle, number_x - label_w, unit_top);
    ink_number(&active->gctx, active->value, font, active->unit, middle + CAP_CELL_PAD, top);

    int rule_out = CAP_OUT * 2 + height;
    int rule = gh_out(gctx, rule_out, 1);
    int edge = gctx->flat_below ? gctx->bounds.size.h - 2 : 1;
    gh_dotted_across(gctx, rule);
    gh_dotted_down(gctx, middle, rule < edge ? rule : edge, rule < edge ? edge : rule);
    draw_cap_steps(&goals[GOAL_STEPS], rule_out + 1 + CAP_OUT);
}
#endif

#define ROW_BAR_H 6  ///< how thick a row's bar is
#define ROW_GAP 5    ///< between the picture, the label, the bar, and the number

// a row for each goal: its picture, its name, its bar, and its number
static void draw_rows(GridCtx *gctx, Goal goals[GOAL_COUNT])
{
    int from = 0;
    int to = 0;
    int left = 0;
    int right = 0;
    ink_lines(gctx, &from, &to);
    ink_span(gctx, from + 2, to - 2, &left, &right);

    // the columns are as wide as their widest row, so the bars all start and end together
    int icon_w = 0;
    int label_w = 0;
    int number_w = 0;
    for (int index = 0; index < GOAL_COUNT; index++)
    {
        int art_w = icon_art(goals[index].icon).w;
        int name_w = gh_text_w(goals[index].label, FONT_STM_12);
        int value_w = ink_number_width(goals[index].value, FONT_TEKO_26, goals[index].unit);
        icon_w = art_w > icon_w ? art_w : icon_w;
        label_w = name_w > label_w ? name_w : label_w;
        number_w = value_w > number_w ? value_w : number_w;
    }

    int bar_x = left + icon_w + ROW_GAP + label_w + ROW_GAP;
    int bar_w = right - number_w - ROW_GAP - bar_x;
    int number_h = ink_height(FONT_TEKO_26);
    for (int index = 0; index < GOAL_COUNT; index++)
    {
        Goal *goal = &goals[index];
        int row = from + (to - from) * index / GOAL_COUNT;
        int middle = (row + from + (to - from) * (index + 1) / GOAL_COUNT) / 2;
        GSize art = icon_art(goal->icon);
        icon_draw_art(&goal->gctx, goal->icon, left + (icon_w - art.w) / 2, middle - art.h / 2);
        ink_text(&goal->gctx, goal->label, FONT_STM_12, goal->gctx.color_subtitle, left + icon_w + ROW_GAP,
                 middle - ink_height(FONT_STM_12) / 2);
        gh_progress_bar(&goal->gctx, GRect(bar_x, middle - ROW_BAR_H / 2, bar_w, ROW_BAR_H), goal->pct);
        ink_number(&goal->gctx, goal->value, FONT_TEKO_26, goal->unit,
                   right - ink_number_width(goal->value, FONT_TEKO_26, goal->unit), middle - number_h / 2);
        if (index > 0)
        {
            int start = 0;
            int end = 0;
            ink_span(gctx, row, row + 1, &start, &end);
            ink_dotted(gctx, GPoint(start - PANEL_PAD, row), GPoint(end + PANEL_PAD - 1, row));
        }
    }
}

static void health_goals_body(GridCtx *gctx)
{
    Goal goals[GOAL_COUNT];
    read_goals(gctx, goals);
#if defined(PBL_ROUND)
    if (gctx->narrow)
    {
        draw_cap(gctx, goals);
        return;
    }
#endif
    draw_rows(gctx, goals);
}

const ModuleDef mod_health_goals_def = {
    .label = "DAILY GOALS",
    .sizes = SZ_2x4,
    .features = FEATURE_HEALTH,
    .theme_alias = MOD_HEALTH_STEPS,
    .body = health_goals_body,
};
