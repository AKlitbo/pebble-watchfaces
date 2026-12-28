/**
 * @file calendar_format.h
 * @brief Small formatting and drawing helpers shared by the calendar modules: an event's clock
 * time (or day word for an all-day event), a two-letter weekday code, the shared text drawer,
 * an event on one line, and one agenda-list row.
 *
 * @ingroup gridlock_mod_calendar
 */
#pragma once
#include <pebble.h>
#include "mosaic/draw/grid_helpers.h"        // GridCtx, FontId, PANEL_PAD
#include "io/stores/calendar_store.h" // CalendarEvent

#define CAL_ROW_H 16 ///< one agenda-list row's height, so a panel laying out a list can step by it

/**
 * @brief Formats an event start for display.
 *
 * A timed event becomes a clock time ("19:30", honouring the 12/24h setting). An all-day event
 * has no clock, so it becomes the day it lands on ("Today" / "Tomorrow" / a short weekday).
 *
 * @param out The buffer to fill.
 * @param n Its size.
 * @param start The event start epoch.
 * @param all_day True when the event is all-day.
 */
void cal_fmt_time(char *out, size_t n, time_t start, bool all_day);

/**
 * @brief Writes a two-letter uppercase weekday code for an event ("MO", "TU", ... "SU"). The
 * one-week lookahead means these never repeat, so they place an event on its day unambiguously.
 *
 * @param out The buffer to fill.
 * @param n Its size.
 * @param start The event start epoch.
 */
void cal_fmt_day_code(char *out, size_t n, time_t start);

/**
 * @brief Draws text into a box with the font's top padding removed and a trailing ellipsis. The
 * shared text drawer for the calendar rows and captions.
 *
 * @param gctx The grid context.
 * @param text The text to draw.
 * @param font The font.
 * @param color The text colour.
 * @param box The box to draw into.
 * @param align The horizontal alignment.
 */
void cal_draw_text(GridCtx *gctx, const char *text, FontId font, GColor color, GRect box,
                   GTextAlignment align);

/**
 * @brief Draws an event on one line: a grey day code, the accent clock time, then the title clipped to
 * what is left. An all-day event has no time, so its title follows the day code.
 *
 * @param gctx The grid context.
 * @param event The event to draw.
 * @param font The font for all three.
 * @param gap The room between them.
 * @param line The box the line goes in.
 */
void cal_draw_event_line(GridCtx *gctx, const CalendarEvent *event, FontId font, int gap, GRect line);

/**
 * @brief Draws one agenda row at y: a grey day code, the accent clock time (blank for an all-day
 * event), then the title filling the rest. Shared by the Agenda 2x4 and the Timeline 2x4 list.
 *
 * On a round watch the day goes in a filled badge, and the next event is brighter.
 *
 * @param gctx The grid context.
 * @param event The event to draw.
 * @param body The panel body rect (for the row's left inset and width).
 * @param y The row's top, body-relative already applied by the caller.
 * @param next Whether this is the next event.
 */
void cal_draw_agenda_row(GridCtx *gctx, const CalendarEvent *event, GRect body, int y, bool next);

/**
 * @brief Draws the next few events as agenda rows, from a line down.
 *
 * @param gctx The grid context.
 * @param rows The most events to draw.
 * @param top The first row's line.
 * @param now The time to look from.
 */
void cal_draw_agenda_list(GridCtx *gctx, int rows, int top, time_t now);

/**
 * @brief Draws the next few events as agenda rows, in the middle of the lines they are given.
 *
 * @param gctx The grid context.
 * @param rows The most events to draw.
 * @param from The first line they can use.
 * @param to The line after the last.
 * @param now The time to look from.
 */
void cal_draw_agenda_rows(GridCtx *gctx, int rows, int from, int to, time_t now);

/**
 * @brief The event at a place in the agenda once anything already over is skipped, or NULL when
 * there are not that many left.
 *
 * The store keeps the agenda as the phone sent it, so a meeting that finished since the last
 * refresh stays in it until the next one lands. A long meeting still running can sit ahead of a
 * short one that has ended, so every event is checked rather than starting from the first one
 * still on.
 *
 * @param index Which upcoming event to read, 0 for the next one.
 * @param now The time to measure against.
 * @return The event, or NULL.
 */
const CalendarEvent *cal_upcoming(uint8_t index, time_t now);

#if defined(PBL_ROUND)
/**
 * @brief Draws agenda rows at the top or bottom of a round watch, out from the panel's wide edge.
 *
 * Each row starts with its day in a filled badge and runs from the ring on one side to the ring on the other, so
 * the badges follow it round. The next event is brighter, and a calendar goes in the dome past the rows.
 *
 * @param gctx The grid context.
 * @param out How far the rows start from the wide edge.
 * @param rows How many rows to show.
 * @param now The time to show events from.
 */
void cal_draw_cap_rows(GridCtx *gctx, int out, int rows, time_t now);
#endif

