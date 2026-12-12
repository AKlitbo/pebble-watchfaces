/**
 * @file desktop.c
 * @brief The layout table for each desktop.
 *
 * Every rect is in watch pixels and matches the frame page it draws over. A font of size N puts
 * its baseline N pixels below the top of the rect, so each text rect starts where the font's own
 * blank space above the capitals lines the ink up with the chrome. Share Tech Mono 14 inks from
 * y+4, VT323 20 from y+9, VT323 75 from y+33, VT323 84 from y+36, VT323 100 from y+44,
 * Cousine Bold 64 from y+20, and Teko 82 from y+30.
 *
 * @ingroup watchface-vscode
 */
#include "desktop.h"

#include "ui/readouts.h"

/**
 * @addtogroup watchface-vscode
 * @{
 */

/** The date as a line of code, quoted and ended with a semicolon. */
static void date_quoted(char *out, size_t n)
{
    char date[24];
    readout_date(date, sizeof(date));
    snprintf(out, n, "\"%s\";", date);
}

// the 95 Dark look: white on the black page, console, and fields, and the date's blue brightened
// so it reads on black
static const DesktopColors s_win95_dark = {
    .time = GColorWhite,
    .date = GColorPictonBlue,
    .values = {GColorWhite, GColorWhite, GColorWhite},
    .label = GColorLightGray,
    .batt = GColorWhite,
    .batt_fill = GColorIslamicGreen,
    .status = GColorWhite,
    .status_off = GColorLightGray,
    .quiet = GColorWhite,
};

// the 2000 Dark look: white in the black fields and on the dark grey dialog, and the date's navy
// lightened so it reads on dark grey
static const DesktopColors s_win2000_dark = {
    .time = GColorWhite,
    .date = GColorBabyBlueEyes,
    .values = {GColorWhite, GColorWhite, GColorWhite},
    .label = GColorWhite,
    .batt = GColorWhite,
    .batt_fill = GColorIslamicGreen,
    .status = GColorWhite,
    .status_off = GColorLightGray,
    .quiet = GColorWhite,
};

// the Turbo C++ Dark look: its Classic colours, with the labels lightened to read on dark cyan
static const DesktopColors s_dos_ide_dark = {
    .time = GColorIcterine,
    .date = GColorWhite,
    .values = {GColorWhite, GColorWhite, GColorWhite},
    .label = GColorLightGray,
    .batt = GColorWhite,
    .batt_fill = GColorWhite,
    .status = GColorWhite,
    .status_off = GColorWhite,
    .quiet = GColorWhite,
};

// the NetBeans Dark look: a white clock, the string orange of its dark syntax for the date, and
// each readout's colour lightened to read on the near-black output panel
static const DesktopColors s_netbeans_dark = {
    .time = GColorWhite,
    .date = GColorRajah,
    .values = {GColorPictonBlue, GColorSunsetOrange, GColorElectricBlue},
    .label = GColorWhite,
    .batt = GColorWhite,
    .batt_fill = GColorIslamicGreen,
    .status = GColorWhite,
    .status_off = GColorLightGray,
    .quiet = GColorWhite,
    .built = GColorScreaminGreen,
};

static const DesktopLayout s_desktops[DESKTOP_COUNT] = {
    // the editor right of an 18px activity bar, with a terminal panel at the foot. it has no
    // colours here, since the Editor Theme paints them all
    [DESKTOP_VSCODE] = {
        .fonts = {
            [FONT_CLOCK] = RESOURCE_ID_FONT_TEKO_82,
            [FONT_CLOCK_SMALL] = RESOURCE_ID_FONT_TEKO_78,
            [FONT_DATE] = RESOURCE_ID_FONT_STM_20,
            [FONT_TEXT] = RESOURCE_ID_FONT_STM_14,
            [FONT_SMALL] = RESOURCE_ID_FONT_STM_12,
        },
        .zones = {
            // the widest time in Teko 82, 00:04, is 166px of ink, which leaves it 9px and 7px inside
            // the editor. the rect is 172 wide so the 179px .beats reading overflows it and drops
            // to Teko 78, and both sizes end at y104
            [ZONE_TIME] = {.rect = {{23, 22}, {172, 86}}, .font_id = FONT_CLOCK, .align = GTextAlignmentCenter,
                           .font_id_fallback = FONT_CLOCK_SMALL, .rect_fallback = {{23, 26}, {172, 82}}},
            [ZONE_DATE] = {.rect = {{18, 110}, {182, 22}}, .font_id = FONT_DATE, .align = GTextAlignmentCenter,
                           .font_id_fallback = FONT_TEXT, .rect_fallback = {{18, 110}, {182, 22}}},
            // the terminal's 2x2 grid
            [ZONE_SLOTS + SLOT_1] = {.rect = {{38, 176}, {70, 18}}, .font_id = FONT_TEXT, .align = GTextAlignmentLeft,
                           .font_id_fallback = FONT_SMALL, .rect_fallback = {{38, 176}, {70, 18}}},
            [ZONE_SLOTS + SLOT_2] = {.rect = {{124, 176}, {76, 18}}, .font_id = FONT_TEXT, .align = GTextAlignmentLeft,
                           .font_id_fallback = FONT_SMALL, .rect_fallback = {{124, 176}, {76, 18}}},
            [ZONE_SLOTS + SLOT_3] = {.rect = {{38, 189}, {70, 18}}, .font_id = FONT_TEXT, .align = GTextAlignmentLeft,
                           .font_id_fallback = FONT_SMALL, .rect_fallback = {{38, 189}, {70, 18}}},
            [ZONE_SLOTS + SLOT_4] = {.rect = {{124, 189}, {76, 18}}, .font_id = FONT_TEXT, .align = GTextAlignmentLeft,
                           .font_id_fallback = FONT_SMALL, .rect_fallback = {{124, 189}, {76, 18}}},
        },
        .defaults = {READOUT_CONDITIONS, READOUT_HEART, READOUT_TEMPERATURE, READOUT_STEPS},
        // a 12px glyph left of each value
        .form = READOUT_FORM_GLYPH,
        .labels = {
            [SLOT_1] = {{24, 179}, {12, 12}},
            [SLOT_2] = {{110, 179}, {12, 12}},
            [SLOT_3] = {{24, 192}, {12, 12}},
            [SLOT_4] = {{110, 192}, {12, 12}},
        },
        // the right end of the tab strip, packed from the cell at the right edge. the cell and the
        // percentage's capitals both centre on y27.5
        .batt_style = BATT_STYLE_OUTLINE,
        .batt_icon = {{181, 24}, {13, 8}},
        .batt_text = {{0, 19}, {0, 18}},
        .batt_font = FONT_TEXT,
        .status = STATUS_EDITOR,
    },

    // a code editor window over a prompt window, on a teal desktop with a taskbar
    [DESKTOP_WIN95] = {
        .background = RESOURCE_ID_IMAGE_BG_WIN95,
        .background_terminal = RESOURCE_ID_IMAGE_BG_WIN95_TERMINAL,
        .background_dark = RESOURCE_ID_IMAGE_BG_WIN95_DARK,
        .background_amber = RESOURCE_ID_IMAGE_BG_WIN95_AMBER,
        .colors = {
            .time = GColorBlack,
            .date = GColorDukeBlue,
            .values = {GColorWhite, GColorWhite, GColorWhite},
            .label = GColorLightGray,
            .batt = GColorBlack,
            .batt_fill = GColorIslamicGreen,
            .status = GColorBlack,
            .status_off = GColorDarkGray,
            .quiet = GColorBlack,
        },
        .dark = &s_win95_dark,
        .fonts = {
            [FONT_CLOCK] = RESOURCE_ID_FONT_VT_84,
            [FONT_DATE] = RESOURCE_ID_FONT_STM_14,
            [FONT_TEXT] = RESOURCE_ID_FONT_VT_20,
            [FONT_SMALL] = RESOURCE_ID_FONT_STM_12,
        },
        .zones = {
            // the clock and date sit centred in the text area right of the gutter (x21..193), under
            // the baked comment, inked y53..101 and y110..120. VT323 84 lands cleanly on the watch's
            // pixels where 80 does not, and its widest time is 170px, so it fills the text area.
            // the .beats reading fits it too, so the clock has no smaller size
            [ZONE_TIME] = {.rect = {{21, 17}, {172, 90}}, .font_id = FONT_CLOCK, .align = GTextAlignmentCenter},
            [ZONE_DATE] = {.rect = {{21, 106}, {172, 18}}, .font_id = FONT_DATE, .align = GTextAlignmentCenter,
                           .font_id_fallback = FONT_SMALL, .rect_fallback = {{21, 108}, {172, 16}}},
            // the prompt's two rows under the baked status.bat line. a value too wide for VT323 20 drops to
            // Share Tech Mono 12 on the same baseline, 8px lower
            [ZONE_SLOTS + SLOT_1] = {.rect = {{42, 168}, {58, 24}}, .font_id = FONT_TEXT, .align = GTextAlignmentLeft,
                           .font_id_fallback = FONT_SMALL, .rect_fallback = {{42, 176}, {58, 16}}},
            [ZONE_SLOTS + SLOT_2] = {.rect = {{136, 168}, {58, 24}}, .font_id = FONT_TEXT, .align = GTextAlignmentLeft,
                           .font_id_fallback = FONT_SMALL, .rect_fallback = {{136, 176}, {58, 16}}},
            [ZONE_SLOTS + SLOT_3] = {.rect = {{42, 182}, {58, 24}}, .font_id = FONT_TEXT, .align = GTextAlignmentLeft,
                           .font_id_fallback = FONT_SMALL, .rect_fallback = {{42, 190}, {58, 16}}},
            [ZONE_SLOTS + SLOT_4] = {.rect = {{136, 182}, {58, 24}}, .font_id = FONT_TEXT, .align = GTextAlignmentLeft,
                           .font_id_fallback = FONT_SMALL, .rect_fallback = {{136, 190}, {58, 16}}},
        },
        .defaults = {READOUT_TEMPERATURE, READOUT_CONDITIONS, READOUT_HEART, READOUT_STEPS},
        // three letters left of each value, on the same baseline
        .form = READOUT_FORM_CODE,
        .labels = {
            [SLOT_1] = {{10, 168}, {32, 24}},
            [SLOT_2] = {{104, 168}, {32, 24}},
            [SLOT_3] = {{10, 182}, {32, 24}},
            [SLOT_4] = {{104, 182}, {32, 24}},
        },
        .date_text = date_quoted,
        // the taskbar tray (x110..198, y210..225), packed from the percentage at its right end, where a
        // tray keeps its clock. its capitals ink y212..222, and the battery and the pictures
        // centre on them, clear of the tray's bottom bevel
        .batt_style = BATT_STYLE_OUTLINE,
        .batt_icon = {{181, 214}, {13, 8}},
        .batt_text = {{0, 203}, {0, 24}},
        .batt_font = FONT_TEXT,
        .status = STATUS_TRAY,
    },

    // a Watch Properties dialog on a slate desktop, its Time tab holding a Current Time group over a
    // Sensors group of four labelled fields, the weather pair stacked on the left and the health pair
    // on the right
    [DESKTOP_WIN2000] = {
        .background = RESOURCE_ID_IMAGE_BG_WIN2000,
        .background_terminal = RESOURCE_ID_IMAGE_BG_WIN2000_TERMINAL,
        .background_dark = RESOURCE_ID_IMAGE_BG_WIN2000_DARK,
        .background_amber = RESOURCE_ID_IMAGE_BG_WIN2000_AMBER,
        .colors = {
            .time = GColorBlack,
            .date = GColorOxfordBlue,
            .values = {GColorBlack, GColorBlack, GColorBlack},
            .label = GColorBlack,
            .batt = GColorBlack,
            .batt_fill = GColorIslamicGreen,
            .status = GColorBlack,
            .status_off = GColorDarkGray,
            .quiet = GColorBlack,
        },
        .dark = &s_win2000_dark,
        .fonts = {
            [FONT_CLOCK] = RESOURCE_ID_FONT_VT_75,
        },
        // the firmware's Gothic Bold is hand-hinted for the watch, so it reads crisper than any
        // sans the font tool can rasterize at this size. it inks its capitals y+7..y+18
        .system_fonts = {
            [FONT_DATE] = FONT_KEY_GOTHIC_18_BOLD,
            [FONT_TEXT] = FONT_KEY_GOTHIC_18_BOLD,
        },
        .zones = {
            // the clock and date sit centred in the Current Time group (x10..190), inked y50..92
            // and y99..109, so the group's label gets 4px of air above the clock
            [ZONE_TIME] = {.rect = {{11, 17}, {178, 80}}, .font_id = FONT_CLOCK, .align = GTextAlignmentCenter},
            [ZONE_DATE] = {.rect = {{11, 92}, {178, 22}}, .font_id = FONT_DATE, .align = GTextAlignmentCenter},
            // each value's capitals sit centred in its sunken field, 2px clear of the bevel each side
            [ZONE_SLOTS + SLOT_1] = {.rect = {{19, 138}, {75, 22}}, .font_id = FONT_TEXT, .align = GTextAlignmentLeft},
            [ZONE_SLOTS + SLOT_2] = {.rect = {{107, 138}, {75, 22}}, .font_id = FONT_TEXT, .align = GTextAlignmentLeft},
            [ZONE_SLOTS + SLOT_3] = {.rect = {{19, 171}, {75, 22}}, .font_id = FONT_TEXT, .align = GTextAlignmentLeft},
            [ZONE_SLOTS + SLOT_4] = {.rect = {{107, 171}, {75, 22}}, .font_id = FONT_TEXT, .align = GTextAlignmentLeft},
        },
        .defaults = {READOUT_TEMPERATURE, READOUT_HEART, READOUT_CONDITIONS, READOUT_STEPS},
        // a full name over each field, in the firmware's Gothic 14
        .form = READOUT_FORM_TITLE,
        .labels = {
            [SLOT_1] = {{16, 125}, {84, 18}},
            [SLOT_2] = {{104, 125}, {84, 18}},
            [SLOT_3] = {{16, 158}, {84, 18}},
            [SLOT_4] = {{104, 158}, {84, 18}},
        },
        // the taskbar tray (x110..198, y210..225), packed from the percentage at its right end, where a
        // tray keeps its clock. its capitals ink y212..222, and the battery and the pictures
        // centre on them, clear of the tray's bottom bevel
        .batt_style = BATT_STYLE_OUTLINE,
        .batt_icon = {{181, 214}, {13, 8}},
        .batt_text = {{0, 205}, {0, 22}},
        .batt_font = FONT_TEXT,
        .status = STATUS_TRAY,
    },

    // a two-panel file manager: a clock panel across the top, then a file list beside an Info
    // panel of labelled values, a command line, and the function keys
    [DESKTOP_DOS] = {
        .background = RESOURCE_ID_IMAGE_BG_DOS,
        .background_terminal = RESOURCE_ID_IMAGE_BG_DOS_TERMINAL,
        .background_dark = RESOURCE_ID_IMAGE_BG_DOS_DARK,
        .background_amber = RESOURCE_ID_IMAGE_BG_DOS_AMBER,
        .colors = {
            .time = GColorWhite,
            .date = GColorIcterine,
            .values = {GColorWhite, GColorWhite, GColorWhite},
            .label = GColorElectricBlue,
            .batt = GColorWhite,
            .batt_fill = GColorWhite,
            .status = GColorScreaminGreen,
            .status_off = GColorLightGray,
            .quiet = GColorIcterine,
        },
        .fonts = {
            [FONT_CLOCK] = RESOURCE_ID_FONT_VT_84,
            [FONT_DATE] = RESOURCE_ID_FONT_VT_20,
            [FONT_TEXT] = RESOURCE_ID_FONT_VT_20,
            [FONT_SMALL] = RESOURCE_ID_FONT_STM_12,
        },
        .zones = {
            // the clock inks y15..63 and the date y68..79, clear of the panel titles on the border
            // under it at y82. the clock's rect starts above the screen
            [ZONE_TIME] = {.rect = {{4, -21}, {192, 90}}, .font_id = FONT_CLOCK, .align = GTextAlignmentCenter},
            [ZONE_DATE] = {.rect = {{4, 59}, {192, 24}}, .font_id = FONT_DATE, .align = GTextAlignmentCenter},
            // the Info panel's values, one a row 14px apart, in a column at x137 that clears the
            // batt row's gauge beside its label
            [ZONE_SLOTS + SLOT_1] = {.rect = {{137, 87}, {59, 24}}, .font_id = FONT_TEXT, .align = GTextAlignmentLeft,
                           .font_id_fallback = FONT_SMALL, .rect_fallback = {{137, 95}, {59, 16}}},
            [ZONE_SLOTS + SLOT_2] = {.rect = {{137, 101}, {59, 24}}, .font_id = FONT_TEXT, .align = GTextAlignmentLeft,
                           .font_id_fallback = FONT_SMALL, .rect_fallback = {{137, 109}, {59, 16}}},
            [ZONE_SLOTS + SLOT_3] = {.rect = {{137, 115}, {59, 24}}, .font_id = FONT_TEXT, .align = GTextAlignmentLeft,
                           .font_id_fallback = FONT_SMALL, .rect_fallback = {{137, 123}, {59, 16}}},
            [ZONE_SLOTS + SLOT_4] = {.rect = {{137, 129}, {59, 24}}, .font_id = FONT_TEXT, .align = GTextAlignmentLeft,
                           .font_id_fallback = FONT_SMALL, .rect_fallback = {{137, 137}, {59, 16}}},
        },
        .defaults = {READOUT_TEMPERATURE, READOUT_CONDITIONS, READOUT_HEART, READOUT_STEPS},
        // a word left of each value, in the column the baked bt, quiet, and batt labels use
        .form = READOUT_FORM_WORD,
        .labels = {
            [SLOT_1] = {{72, 87}, {64, 24}},
            [SLOT_2] = {{72, 101}, {64, 24}},
            [SLOT_3] = {{72, 115}, {64, 24}},
            [SLOT_4] = {{72, 129}, {64, 24}},
        },
        // the batt row: a ten-block gauge beside the label, then the percentage in the value column
        .batt_style = BATT_STYLE_GAUGE,
        .batt_icon = {{105, 182}, {30, 8}},
        .batt_text = {{137, 171}, {59, 24}},
        .batt_align = GTextAlignmentLeft,
        .batt_text_always = true,
        .batt_font = FONT_TEXT,
        .bt = {{137, 143}, {59, 24}},
        .quiet = {{137, 157}, {59, 24}},
        .status = STATUS_WORDS,
    },

    // a text-mode code editor: a menu bar, the clock as a line of code in the editor window, and a
    // Watch window of labelled values in two columns over a status line of function keys
    [DESKTOP_DOS_IDE] = {
        .background = RESOURCE_ID_IMAGE_BG_DOS_IDE,
        .background_terminal = RESOURCE_ID_IMAGE_BG_DOS_IDE_TERMINAL,
        .background_dark = RESOURCE_ID_IMAGE_BG_DOS_IDE_DARK,
        .background_amber = RESOURCE_ID_IMAGE_BG_DOS_IDE_AMBER,
        .colors = {
            .time = GColorIcterine,
            .date = GColorWhite,
            .values = {GColorWhite, GColorWhite, GColorWhite},
            .label = GColorBlack,
            .batt = GColorWhite,
            .batt_fill = GColorWhite,
            .status = GColorWhite,
            .status_off = GColorWhite,
            .quiet = GColorWhite,
        },
        .dark = &s_dos_ide_dark,
        .fonts = {
            [FONT_CLOCK] = RESOURCE_ID_FONT_VT_100,
            [FONT_DATE] = RESOURCE_ID_FONT_VT_20,
            [FONT_TEXT] = RESOURCE_ID_FONT_VT_20,
            [FONT_SMALL] = RESOURCE_ID_FONT_STM_12,
        },
        .zones = {
            // the clock and date sit under the baked "char *now =", inked y49..105 and y117..128. the
            // taller @ of a .beats reading inks from y41, still clear of the code line ending at y39. both
            // centre in x3..189, the room left of the baked scrollbar
            [ZONE_TIME] = {.rect = {{3, 5}, {187, 104}}, .font_id = FONT_CLOCK, .align = GTextAlignmentCenter},
            [ZONE_DATE] = {.rect = {{3, 108}, {187, 24}}, .font_id = FONT_DATE, .align = GTextAlignmentCenter},
            // the Watch window's four rows, 14px apart, laid out as a table: the left labels at x6 and
            // their values at x49, the right labels at x105 and their values at x147. a value too wide
            // for its column drops to Share Tech Mono 12 on the same baseline, 8px lower
            [ZONE_SLOTS + SLOT_1] = {.rect = {{49, 144}, {55, 24}}, .font_id = FONT_TEXT, .align = GTextAlignmentLeft,
                           .font_id_fallback = FONT_SMALL, .rect_fallback = {{49, 152}, {55, 16}}},
            [ZONE_SLOTS + SLOT_2] = {.rect = {{147, 144}, {50, 24}}, .font_id = FONT_TEXT, .align = GTextAlignmentLeft,
                           .font_id_fallback = FONT_SMALL, .rect_fallback = {{147, 152}, {50, 16}}},
            [ZONE_SLOTS + SLOT_3] = {.rect = {{49, 158}, {55, 24}}, .font_id = FONT_TEXT, .align = GTextAlignmentLeft,
                           .font_id_fallback = FONT_SMALL, .rect_fallback = {{49, 166}, {55, 16}}},
            [ZONE_SLOTS + SLOT_4] = {.rect = {{147, 158}, {50, 24}}, .font_id = FONT_TEXT, .align = GTextAlignmentLeft,
                           .font_id_fallback = FONT_SMALL, .rect_fallback = {{147, 166}, {50, 16}}},
        },
        .defaults = {READOUT_TEMPERATURE, READOUT_CONDITIONS, READOUT_HEART, READOUT_STEPS},
        // a name and a colon left of each value, lined up with the baked bt:, mute:, batt:, and pwr:
        .form = READOUT_FORM_VARIABLE,
        .labels = {
            [SLOT_1] = {{6, 144}, {42, 24}},
            [SLOT_2] = {{105, 144}, {42, 24}},
            [SLOT_3] = {{6, 158}, {42, 24}},
            [SLOT_4] = {{105, 158}, {42, 24}},
        },
        .date_text = date_quoted,
        // VT323 lands cleanly on the watch's pixels at 100 and no size between 84 and 100, but at its
        // own 40px advance the widest time is 200px, too wide for the editor. drawn a glyph at a
        // time 38px apart with a 24px colon, the widest time is 176px and keeps 5px clear on each side
        .clock_pitch = 38,
        .clock_colon_pitch = 24,
        // bt: and mute: share the third row, and batt: and pwr: the last. no battery icon
        .batt_text = {{49, 186}, {55, 24}},
        .batt_align = GTextAlignmentLeft,
        .batt_text_always = true,
        .batt_font = FONT_TEXT,
        .bt = {{49, 172}, {55, 24}},
        .quiet = {{147, 172}, {50, 24}},
        .power = {{147, 186}, {50, 24}},
        .status = STATUS_WORDS,
    },

    // a Java IDE: a menu bar and toolbar, side tabs, the clock as a line of code in the editor, and
    // an output panel with the readouts over a build line
    [DESKTOP_NETBEANS] = {
        .background = RESOURCE_ID_IMAGE_BG_NETBEANS,
        .background_terminal = RESOURCE_ID_IMAGE_BG_NETBEANS_TERMINAL,
        .background_dark = RESOURCE_ID_IMAGE_BG_NETBEANS_DARK,
        .background_amber = RESOURCE_ID_IMAGE_BG_NETBEANS_AMBER,
        .colors = {
            .time = GColorBlack,
            .date = GColorWindsorTan,
            .values = {GColorCobaltBlue, GColorDarkCandyAppleRed, GColorMidnightGreen},
            .label = GColorBlack,
            .batt = GColorBlack,
            .batt_fill = GColorIslamicGreen,
            .status = GColorBlack,
            .status_off = GColorDarkGray,
            .quiet = GColorBlack,
            .built = GColorIslamicGreen,
        },
        .dark = &s_netbeans_dark,
        .fonts = {
            [FONT_CLOCK] = RESOURCE_ID_FONT_COUSINE_64,
            [FONT_DATE] = RESOURCE_ID_FONT_STM_20,
            [FONT_TEXT] = RESOURCE_ID_FONT_STM_14,
            [FONT_SMALL] = RESOURCE_ID_FONT_STM_12,
        },
        .zones = {
            // the clock and date sit centred in the editor right of the gutter (x22..200), inked
            // y64..109 and y120..134. a date too long for Share Tech Mono 20 drops to 14
            [ZONE_TIME] = {.rect = {{22, 44}, {178, 80}}, .font_id = FONT_CLOCK, .align = GTextAlignmentCenter},
            [ZONE_DATE] = {.rect = {{22, 114}, {178, 22}}, .font_id = FONT_DATE, .align = GTextAlignmentCenter,
                           .font_id_fallback = FONT_TEXT, .rect_fallback = {{22, 117}, {178, 20}}},
            // the output panel's 2x2 grid
            [ZONE_SLOTS + SLOT_1] = {.rect = {{31, 162}, {70, 18}}, .font_id = FONT_TEXT, .align = GTextAlignmentLeft,
                           .font_id_fallback = FONT_SMALL, .rect_fallback = {{31, 162}, {70, 18}}},
            [ZONE_SLOTS + SLOT_2] = {.rect = {{119, 162}, {78, 18}}, .font_id = FONT_TEXT, .align = GTextAlignmentLeft,
                           .font_id_fallback = FONT_SMALL, .rect_fallback = {{119, 162}, {78, 18}}},
            [ZONE_SLOTS + SLOT_3] = {.rect = {{31, 177}, {70, 18}}, .font_id = FONT_TEXT, .align = GTextAlignmentLeft,
                           .font_id_fallback = FONT_SMALL, .rect_fallback = {{31, 177}, {70, 18}}},
            [ZONE_SLOTS + SLOT_4] = {.rect = {{119, 177}, {78, 18}}, .font_id = FONT_TEXT, .align = GTextAlignmentLeft,
                           .font_id_fallback = FONT_SMALL, .rect_fallback = {{119, 177}, {78, 18}}},
        },
        .defaults = {READOUT_CONDITIONS, READOUT_HEART, READOUT_TEMPERATURE, READOUT_STEPS},
        // a 12px glyph left of each value
        .form = READOUT_FORM_GLYPH,
        .labels = {
            [SLOT_1] = {{17, 165}, {12, 12}},
            [SLOT_2] = {{105, 165}, {12, 12}},
            [SLOT_3] = {{17, 180}, {12, 12}},
            [SLOT_4] = {{105, 180}, {12, 12}},
        },
        .date_text = date_quoted,
        // Cousine Bold renders crisply at 64, but at its own 38px advance the widest time is 190px.
        // drawn a glyph at a time 36px apart with a 22px colon, it is 166px and fits the editor
        .clock_pitch = 36,
        .clock_colon_pitch = 22,
        // the toolbar's right end, packed from the cell at the right edge. the cell and the
        // percentage's capitals both centre on y19.5
        .batt_style = BATT_STYLE_OUTLINE,
        .batt_icon = {{181, 16}, {13, 8}},
        .batt_text = {{0, 11}, {0, 18}},
        .batt_font = FONT_TEXT,
        .status = STATUS_BUILD,
    },
};

const DesktopLayout *desktop_layout(uint8_t desktop)
{
    return &s_desktops[desktop < DESKTOP_COUNT ? desktop : DESKTOP_VSCODE];
}

/** @} */
