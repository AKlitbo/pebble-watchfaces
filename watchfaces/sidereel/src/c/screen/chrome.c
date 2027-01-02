/**
 * @file chrome.c
 * @brief Works out the colours the face paints itself with, from the reel style and the theme.
 *
 * The three themes every face shares are worked out from a black or white field, so a style only says whether
 * its reel contrasts with the field or matches it. Signature is a row of its own for each style. Whichever is
 * running, the reel and pointer colours can be overridden from the config page.
 *
 * @ingroup watchface-sidereel
 */
#include "chrome.h"

#include "panel-kit/engine/catalog.h"
#include "screen/reel_style.h"
#include "settings_schema.h"

/**
 * @addtogroup watchface-sidereel
 * @{
 */

// every style's own colours, which Signature paints with
static const Chrome SIGNATURES[REEL_STYLE_COUNT] = {
    // a colour negative: an orange base with the picture turned over on it
    [REEL_STYLE_FILM] = {
        .background = GColorBlack, .panel = GColorChromeYellow, .reel_ink = GColorBulgarianRose,
        .dim = GColorWindsorTan, .highlight = GColorBulgarianRose, .highlight_ink = GColorChromeYellow,
        .pointer = GColorMidnightGreen, .pointer_ink = GColorWhite, .trim = GColorWhite,
        .accent = GColorTiffanyBlue, .accent2 = GColorWindsorTan, .line = GColorBulgarianRose,
        .band_day = GColorChromeYellow, .band_night = GColorBulgarianRose, .band_now = GColorCeleste,
        .status_ink = GColorCadetBlue, .time_ink = GColorCeleste, .weather_ink = GColorChromeYellow,
    },
    [REEL_STYLE_TAPE_MEASURE] = {
        .background = GColorBlack, .panel = GColorIcterine, .reel_ink = GColorBlack,
        .dim = GColorArmyGreen, .highlight = GColorYellow, .highlight_ink = GColorBlack,
        .pointer = GColorDarkGray, .pointer_ink = GColorWhite, .trim = GColorLightGray,
        .accent = GColorRed, .accent2 = GColorLightGray, .line = GColorBlack,
        .band_day = GColorIcterine, .band_night = GColorDarkGray, .band_now = GColorRed,
        .status_ink = GColorIcterine, .time_ink = GColorWhite, .weather_ink = GColorRajah,
    },
    [REEL_STYLE_GREENBAR] = {
        .background = GColorBlack, .panel = GColorWhite, .reel_ink = GColorBlack,
        .dim = GColorMintGreen, .highlight = GColorDarkGreen, .highlight_ink = GColorScreaminGreen,
        .pointer = GColorDarkGreen, .pointer_ink = GColorWhite, .trim = GColorMintGreen,
        .accent = GColorMayGreen, .accent2 = GColorMintGreen, .line = GColorDarkGray,
        .band_day = GColorMintGreen, .band_night = GColorMidnightGreen, .band_now = GColorWhite,
        .status_ink = GColorMintGreen, .time_ink = GColorScreaminGreen, .weather_ink = GColorCeleste,
    },
    [REEL_STYLE_METRO_LINE] = {
        .background = GColorBlack, .panel = GColorWhite, .reel_ink = GColorBlack,
        .dim = GColorLightGray, .highlight = GColorCobaltBlue, .highlight_ink = GColorWhite,
        .pointer = GColorCobaltBlue, .pointer_ink = GColorWhite, .trim = GColorWhite,
        .accent = GColorRed, .accent2 = GColorChromeYellow, .line = GColorCobaltBlue,
        .band_day = GColorChromeYellow, .band_night = GColorCobaltBlue, .band_now = GColorRed,
        .status_ink = GColorPictonBlue, .time_ink = GColorChromeYellow, .weather_ink = GColorMediumSpringGreen,
    },
    [REEL_STYLE_RADIO_TUNER] = {
        .background = GColorBlack, .panel = GColorBlack, .reel_ink = GColorLightGray,
        .dim = GColorDarkGray, .highlight = GColorBulgarianRose, .highlight_ink = GColorPastelYellow,
        .pointer = GColorWhite, .pointer_ink = GColorBlack, .trim = GColorDarkGray,
        .accent = GColorOrange, .accent2 = GColorChromeYellow, .line = GColorChromeYellow,
        .band_day = GColorChromeYellow, .band_night = GColorDarkGray, .band_now = GColorOrange,
        .status_ink = GColorRajah, .time_ink = GColorCeleste, .weather_ink = GColorMintGreen,
    },
    [REEL_STYLE_NEON_GRID] = {
        .background = GColorBlack, .panel = GColorBlack, .reel_ink = GColorTiffanyBlue,
        .dim = GColorOxfordBlue, .highlight = GColorImperialPurple, .highlight_ink = GColorWhite,
        .pointer = GColorFolly, .pointer_ink = GColorWhite, .trim = GColorYellow,
        .accent = GColorCyan, .accent2 = GColorFolly, .line = GColorFolly,
        .band_day = GColorCyan, .band_night = GColorImperialPurple, .band_now = GColorYellow,
        .status_ink = GColorCyan, .time_ink = GColorShockingPink, .weather_ink = GColorYellow,
    },
    [REEL_STYLE_ARCADE] = {
        .background = GColorBlack, .panel = GColorBlack, .reel_ink = GColorElectricBlue,
        .dim = GColorDukeBlue, .highlight = GColorDukeBlue, .highlight_ink = GColorYellow,
        .pointer = GColorDarkCandyAppleRed, .pointer_ink = GColorWhite, .trim = GColorYellow,
        .accent = GColorYellow, .accent2 = GColorCyan, .line = GColorOrange,
        .band_day = GColorYellow, .band_night = GColorDukeBlue, .band_now = GColorRed,
        .status_ink = GColorScreaminGreen, .time_ink = GColorCyan, .weather_ink = GColorYellow,
    },
    [REEL_STYLE_BLUEPRINT] = {
        .background = GColorOxfordBlue, .panel = GColorDukeBlue, .reel_ink = GColorCeleste,
        .dim = GColorCobaltBlue, .highlight = GColorCobaltBlue, .highlight_ink = GColorWhite,
        .pointer = GColorDukeBlue, .pointer_ink = GColorWhite, .trim = GColorWhite,
        .accent = GColorWhite, .accent2 = GColorElectricBlue, .line = GColorWhite,
        .band_day = GColorWhite, .band_night = GColorCobaltBlue, .band_now = GColorYellow,
        .status_ink = GColorWhite, .time_ink = GColorCeleste, .weather_ink = GColorBabyBlueEyes,
    },
    [REEL_STYLE_POP_ART] = {
        .background = GColorWhite, .panel = GColorWhite, .reel_ink = GColorBlack,
        .dim = GColorLightGray, .highlight = GColorBlack, .highlight_ink = GColorYellow,
        .pointer = GColorYellow, .pointer_ink = GColorBlack, .trim = GColorRed,
        .accent = GColorRed, .accent2 = GColorVividCerulean, .line = GColorBlack,
        .band_day = GColorYellow, .band_night = GColorBlack, .band_now = GColorRed,
        .status_ink = GColorDarkCandyAppleRed, .time_ink = GColorCobaltBlue, .weather_ink = GColorBlack,
    },
    [REEL_STYLE_SONAR] = {
        .background = GColorBlack, .panel = GColorBlack, .reel_ink = GColorKellyGreen,
        .dim = GColorDarkGreen, .highlight = GColorDarkGreen, .highlight_ink = GColorScreaminGreen,
        .pointer = GColorDarkGreen, .pointer_ink = GColorGreen, .trim = GColorKellyGreen,
        .accent = GColorGreen, .accent2 = GColorScreaminGreen, .line = GColorGreen,
        .band_day = GColorKellyGreen, .band_night = GColorDarkGreen, .band_now = GColorGreen,
        .status_ink = GColorScreaminGreen, .time_ink = GColorKellyGreen, .weather_ink = GColorMintGreen,
    },
    [REEL_STYLE_TICKET_ROLL] = {
        .background = GColorBlack, .panel = GColorPastelYellow, .reel_ink = GColorDarkCandyAppleRed,
        .dim = GColorMelon, .highlight = GColorDarkCandyAppleRed, .highlight_ink = GColorPastelYellow,
        .pointer = GColorPastelYellow, .pointer_ink = GColorDarkCandyAppleRed, .trim = GColorDarkCandyAppleRed,
        .accent = GColorSunsetOrange, .accent2 = GColorMelon, .line = GColorDarkCandyAppleRed,
        .band_day = GColorPastelYellow, .band_night = GColorBulgarianRose, .band_now = GColorRed,
        .status_ink = GColorMelon, .time_ink = GColorPastelYellow, .weather_ink = GColorRajah,
    },
    [REEL_STYLE_FLIGHT_TAPE] = {
        .background = GColorBlack, .panel = GColorCobaltBlue, .reel_ink = GColorWhite,
        .dim = GColorWindsorTan, .highlight = GColorBlack, .highlight_ink = GColorWhite,
        .pointer = GColorBlack, .pointer_ink = GColorWhite, .trim = GColorWhite,
        .accent = GColorYellow, .accent2 = GColorYellow, .line = GColorWhite,
        .band_day = GColorPictonBlue, .band_night = GColorWindsorTan, .band_now = GColorYellow,
        .status_ink = GColorPictonBlue, .time_ink = GColorYellow, .weather_ink = GColorRajah,
    },
};

// worked out by theme_refresh rather than per draw, so a repaint only reads it
static Chrome s_live;

/** @brief Whether a style's reel is the field's own colour under the shared themes, rather than the opposite. */
static bool reel_matches_field(ReelStyle style, bool light)
{
    switch (style)
    {
        case REEL_STYLE_RADIO_TUNER:
        case REEL_STYLE_NEON_GRID:
        case REEL_STYLE_ARCADE:
        case REEL_STYLE_BLUEPRINT:
        case REEL_STYLE_SONAR:
        case REEL_STYLE_FLIGHT_TAPE:
            return true;
        case REEL_STYLE_POP_ART:
            return light;  // a comic page is white on either field
        default:
            return false;
    }
}

/** @brief Whether a style shows the current minute turned over, the reel's ink behind and its panel in front. */
static bool turns_current_over(ReelStyle style)
{
    return style == REEL_STYLE_GREENBAR || style == REEL_STYLE_POP_ART || style == REEL_STYLE_TICKET_ROLL;
}

/** @brief The grey to put behind text of this colour, dark under light text and light under dark. */
static GColor grey_behind(GColor ink)
{
    // green carries most of how bright a colour looks and blue the least, out of 24 in all
    bool light = ink.r * 2 + ink.g * 5 + ink.b >= 12;

    return light ? GColorDarkGray : GColorLightGray;
}

/** @brief A style's colours under one of the three shared themes. */
static Chrome shared_chrome(ReelStyle style, uint8_t theme)
{
    bool light = theme == THEME_MONO_INVERSE;
    bool vibrant = theme == THEME_VIBRANT;
    bool matches = reel_matches_field(style, light);

    GColor field = light ? GColorWhite : GColorBlack;
    GColor ink = light ? GColorBlack : GColorWhite;
    GColor panel = matches ? field : ink;
    GColor reel_ink = matches ? ink : field;
    GColor dim = grey_behind(reel_ink);

    Chrome chrome = {
        .background = field,
        .panel = panel,
        .reel_ink = reel_ink,
        .dim = dim,
        .highlight = dim,
        .highlight_ink = reel_ink,
        .pointer = vibrant ? GColorRed : ink,
        .pointer_ink = vibrant ? GColorWhite : field,
        .trim = vibrant ? GColorWhite : field,
        .accent = vibrant ? GColorRed : reel_ink,
        .accent2 = GColorDarkGray,
        .line = reel_ink,
        .band_day = vibrant ? GColorYellow : ink,
        .band_night = vibrant ? GColorImperialPurple : light ? GColorLightGray : GColorDarkGray,
        .band_now = vibrant ? GColorRed : light ? GColorDarkGray : GColorLightGray,
        // the panels only take these under Signature
        .status_ink = ink,
        .time_ink = ink,
        .weather_ink = ink,
    };

    // the strips made of lines rather than a surface carry Vibrant's red along their length
    if (vibrant && (matches || style == REEL_STYLE_METRO_LINE))
    {
        chrome.line = chrome.accent;
    }

    if (turns_current_over(style))
    {
        chrome.highlight = reel_ink;
        chrome.highlight_ink = panel;
    }

    return chrome;
}

/**
 * @brief Paints the wearer's own reel and pointer colours over a look.
 *
 * The marks drawn on the reel and on the pointer take the picked text colours, since those are the ones the
 * wearer chose to read on the backgrounds they picked. The greys behind the minutes are worked out from the picked
 * text again, so it reads on them. Film keeps its theme's grey, so a reel a wearer has already coloured stays as
 * they left it.
 *
 * @param chrome The look to paint over.
 * @param style The running style.
 * @param signature Whether the look is the style's own, whose current minute keeps its colours.
 */
static void lay_face_colors(Chrome *chrome, ReelStyle style, bool signature)
{
    if (gcolor_equal(chrome->accent, chrome->reel_ink))
    {
        chrome->accent = sidereel_reel_ink();
    }

    chrome->pointer = sidereel_pointer_color();
    chrome->pointer_ink = sidereel_pointer_ink();
    chrome->trim = chrome->pointer_ink;
    chrome->panel = sidereel_reel_color();
    chrome->reel_ink = sidereel_reel_ink();
    chrome->line = chrome->reel_ink;

    if (style != REEL_STYLE_FILM)
    {
        chrome->dim = grey_behind(chrome->reel_ink);
    }

    if (signature)
    {
        return;
    }

    chrome->highlight = chrome->dim;
    chrome->highlight_ink = chrome->reel_ink;

    if (turns_current_over(style))
    {
        chrome->highlight = chrome->reel_ink;
        chrome->highlight_ink = chrome->panel;
    }
}

void theme_refresh(void)
{
    uint8_t theme = panel_kit_theme();
    ReelStyle style = sidereel_reel_style();
    bool signature = theme == THEME_SIGNATURE;

    s_live = signature ? SIGNATURES[style] : shared_chrome(style, theme);

    if (sidereel_face_colors())
    {
        lay_face_colors(&s_live, style, signature);
    }
}

const Chrome *theme_chrome(void)
{
    return &s_live;
}

GColor panel_kit_signature_background(void)
{
    return s_live.background;
}

Palette panel_kit_signature_palette(uint32_t features)
{
    GColor ink = s_live.status_ink;

    // a sun panel also reads the time, and the alarm is a time the watch itself keeps, so only a panel that reads
    // the time alone counts as a clock
    if (features & FEATURE_WEATHER)
    {
        ink = s_live.weather_ink;
    }
    else if ((features & (FEATURE_TIME | FEATURE_SYSTEM)) == FEATURE_TIME)
    {
        ink = s_live.time_ink;
    }

    return (Palette){
        .accent = ink,
        .value = ink,
        .icon = ink,
        .subtitle = gcolor_equal(s_live.background, GColorWhite) ? GColorDarkGray : GColorLightGray,
    };
}

/** @} */
