/**
 * @file desktop.h
 * @brief The desktops the face can wear, and the layout table each one draws from.
 *
 * Every desktop is a baked frame plus a table saying where the watch draws over it: the zone
 * rects, fonts, and colours, the four readout slots, the battery, and how the phone link and Quiet
 * Time show. The frame pages under frame/ are drawn to the same pixels, so a rect here and the
 * chrome around it in the page move together.
 *
 * @ingroup watchface-vscode
 */
#pragma once
#include <pebble.h>

#include "ui/zone.h"
#include "draw/fonts.h"
#include "readout/readout.h"

/**
 * @addtogroup watchface-vscode
 * @{
 */

/** @brief The Desktop setting's values, in the order the settings page lists them. */
typedef enum
{
    DESKTOP_VSCODE,
    DESKTOP_WIN95,
    DESKTOP_WIN2000,
    DESKTOP_DOS,
    DESKTOP_DOS_IDE,
    DESKTOP_NETBEANS,
    DESKTOP_COUNT
} DesktopId;

/**
 * @brief The Desktop Theme setting's values, the looks every desktop but VS Code has.
 *
 * A saved look is its number, so a new look goes on the end. The settings page lists them in its own
 * order.
 */
typedef enum
{
    DESKTOP_THEME_CLASSIC,
    DESKTOP_THEME_TERMINAL,  ///< green phosphor on black
    DESKTOP_THEME_DARK,      ///< the desktop's own chrome, darkened
    DESKTOP_THEME_AMBER,     ///< amber phosphor on black
    DESKTOP_THEME_COUNT
} DesktopTheme;

/** @brief The engine text-slot ids, the clock and the date and then the four readout slots. */
enum
{
    ZONE_TIME,
    ZONE_DATE,
    ZONE_SLOTS,                             ///< the first readout slot, with the rest after it
    ZONE_COUNT = ZONE_SLOTS + SLOT_COUNT
};

/** @brief A look's live colours: the clock, the readouts, the battery, and the status. */
typedef struct DesktopColors
{
    GColor time;                    ///< the clock
    GColor date;                    ///< the date
    GColor values[READOUT_KIND_COUNT]; ///< a readout and its glyph, by what it reads
    GColor label;                   ///< the name beside a readout, on a desktop that writes one
    GColor batt;                    ///< the percentage, and the battery's outline or full blocks
    GColor batt_fill;               ///< the cell's fill above 20%
    GColor status;                  ///< a status glyph's outline, or the status text while on
    GColor status_off;              ///< the status text while off
    GColor quiet;                   ///< Quiet Time's ON text, and AC while charging
    GColor built;                   ///< the build line while the phone is connected
    bool   outline_only;            ///< the tray glyphs keep to their outline, for a look in one colour
} DesktopColors;

/** @brief Writes a readout's text, the same shape as the framework's readouts. */
typedef void (*ReadoutText)(char *out, size_t n);

/** @brief The space between the packed status items, measured between their visible art. */
#define STATUS_GAP 4

/** @brief How a desktop draws the battery beside its percentage. */
typedef enum
{
    BATT_STYLE_OUTLINE,  ///< an outlined cell that fills to the charge level
    BATT_STYLE_GAUGE,    ///< a row of ten blocks, shaded past the charge level
} BattStyle;

/** @brief How a desktop shows the phone link and Quiet Time. */
typedef enum
{
    STATUS_EDITOR,  ///< the status bar's problem counts and its bell
    STATUS_TRAY,    ///< a network and a speaker glyph in the taskbar tray
    STATUS_WORDS,   ///< LINK or DOWN and ON or OFF on labelled lines
    STATUS_BUILD,   ///< the output panel's build line, and a bell in the status bar
} StatusStyle;

/**
 * @brief One desktop's layout.
 *
 * A zero-sized rect leaves that piece out. VS Code takes its colours from the Editor Theme setting,
 * so its table leaves them empty. The other desktops hold their Classic colours and their Dark ones,
 * and the Terminal and Amber looks share one set of colours across every desktop.
 *
 * A desktop with glyphs packs the battery leftwards from its right end: the icon then the
 * percentage, or in a tray the percentage, the icon, the speaker, and the network, with anything
 * hidden closing up. The battery icon's rect gives where the row ends, and the
 * percentage's gives just its row and height. A desktop that writes its status as words gives each a
 * fixed rect.
 */
typedef struct DesktopLayout
{
    uint32_t    background;            ///< the baked frame, or 0 when the theme picks it
    uint32_t    background_terminal;   ///< the baked frame for the Terminal look
    uint32_t    background_dark;       ///< the baked frame for the Dark look
    uint32_t    background_amber;      ///< the baked frame for the Amber look
    DesktopColors colors;              ///< the Classic look's live colours
    const DesktopColors *dark;         ///< the Dark look's live colours, or NULL to keep the Classic ones
    uint32_t    fonts[FONT_COUNT];     ///< the font resource for each slot, 0 for a slot left empty
    const char *system_fonts[FONT_COUNT]; ///< a built-in font key for a slot, which costs no resource
    Zone        zones[ZONE_COUNT];     ///< where each readout sits and in which font
    ReadoutText date_text;             ///< the date written its own way, or NULL for the plain one
    uint8_t     clock_pitch;           ///< draw the clock a glyph at a time, each digit this far apart, or 0 for plain text
    uint8_t     clock_colon_pitch;     ///< the colon's share of the width when the clock is drawn a glyph at a time
    uint8_t     defaults[SLOT_COUNT];  ///< the ReadoutId each slot shows while its pick is Default
    ReadoutForm form;                  ///< how the readouts are named and how tightly they are written
    GRect       labels[SLOT_COUNT];    ///< each slot's glyph or name
    BattStyle   batt_style;            ///< the cell or the gauge
    GRect       batt_icon;             ///< the cell or the gauge, hidden by Battery Display
    GRect       batt_text;             ///< the percentage
    GTextAlignment batt_align;         ///< how the percentage sits in a fixed rect
    bool        batt_text_always;      ///< the percentage has a labelled spot of its own, so it shows whatever Battery Display says and stays out of the packed row
    FontId      batt_font;             ///< the percentage's font slot, also used for status words
    StatusStyle status;                ///< how the phone link and Quiet Time show
    GRect       bt;                    ///< the LINK or DOWN text
    GRect       quiet;                 ///< the ON or OFF text
    GRect       power;                 ///< the AC or BAT text
} DesktopLayout;

/**
 * @brief The layout table for a desktop.
 *
 * @param desktop The Desktop setting value. Anything out of range gets VS Code.
 * @return The table, which lives for the whole run.
 */
const DesktopLayout *desktop_layout(uint8_t desktop);

/** @} */
