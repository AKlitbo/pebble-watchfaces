/**
 * @file custom_colors.c
 * @brief Keeps the packed appearance string and decodes it into per-panel colours and flags. See custom_colors.h.
 *
 * @ingroup family-mosaic
 */
#include "mosaic/custom_colors.h"

#include "mosaic/engine/panel_engine.h"
#include "mosaic/look_string.h"

#include <stdio.h>
#include <string.h>

/**
 * @addtogroup family-mosaic
 * @{
 */

/** @brief The colour half of the packed string, under its own key. */
typedef struct
{
    uint8_t version;
    char    colors[MOSAIC_CUSTOM_COLORS_LEN];
} MosaicCustomTheme;
_Static_assert(sizeof(MosaicCustomTheme) == 251, "custom theme blob size is frozen; fields append only");

/** @brief The flag half, under its own key so neither can crowd the other past the 256 bytes one holds. */
typedef struct
{
    uint8_t version;
    char    flags[MOSAIC_CUSTOM_FLAGS_LEN];
} MosaicCustomFlags;
_Static_assert(sizeof(MosaicCustomFlags) >= MOSAIC_CUSTOM_FLAGS_FIRST_SIZE, "custom flags blob size is frozen; fields append only");

static MosaicCustomTheme s_custom_theme;
static MosaicCustomFlags s_custom_flags;

// storage only. neither schema lists a field, since the joined string arrives on its own key and
// mosaic_set_custom_colors splits it, so the framework's sanitize pass never looks at the two and
// every read of them has to stop at the end of the buffer by itself
static const SettingsSchema s_custom_flags_schema = {
    .key = MOSAIC_CUSTOM_FLAGS_KEY,
    .version = MOSAIC_CUSTOM_FLAGS_VERSION,
    SETTINGS_BLOB(s_custom_flags, MOSAIC_CUSTOM_FLAGS_FIRST_SIZE),
};

const SettingsSchema mosaic_custom_theme_schema = {
    .key = MOSAIC_CUSTOM_THEME_KEY,
    .version = MOSAIC_CUSTOM_THEME_VERSION,
    SETTINGS_BLOB(s_custom_theme, 251),
    .companion = &s_custom_flags_schema,
};

// the alphabet, the id tokens, the tags, and the walk live in look_string.c, which a host spec covers.
// this file keeps the blobs and the overflow, and hands look_string_read what they hold

// the colour half past key 2's piece. the overflow key sits outside the schema chain, so it is read here the
// first time anything needs it, and mosaic_set_custom_colors fills it in memory like the blobs
static char s_custom_more[MOSAIC_CUSTOM_MORE_LEN];
static bool s_custom_more_read;

// each module's colours and flags as the string sets them, by module_row
static LookEntry s_looks[MOD_ROW_COUNT];
// false until the saved blobs have been parsed into s_looks. mosaic_set_custom_colors clears it so the next
// read parses again. cheaper than holding a copy of the string to compare
static bool s_custom_parsed;

/**
 * @brief Reads the overflow key into its buffer, once.
 */
static void ensure_more_read(void)
{
    if (s_custom_more_read)
    {
        return;
    }
    s_custom_more_read = true;

    // a key that was never written leaves the buffer as it is, which is empty
    s_custom_more[0] = '\0';
    persist_read_string(MOSAIC_CUSTOM_MORE_KEY, s_custom_more, sizeof(s_custom_more));
}

/**
 * @brief Parses the custom colour blobs into the per-module cache, unless it is already up to date.
 */
static void ensure_custom_parsed(void)
{
    if (s_custom_parsed)
    {
        return;
    }
    s_custom_parsed = true;
    ensure_more_read();

    // an older string's colours are keyed by each group's head, so the walk needs every module's head
    uint8_t alias[MOD_ROW_COUNT];
    for (int id = 0; id < MOD_ROW_COUNT; id++)
    {
        alias[id] = module_def((ModuleType)id)->theme_alias;
    }

    look_string_read(s_custom_theme.colors, sizeof(s_custom_theme.colors), s_custom_more, sizeof(s_custom_more),
                     s_custom_flags.flags, sizeof(s_custom_flags.flags), alias, s_looks, MOD_ROW_COUNT);
}

ModuleColors mosaic_custom_color(uint8_t module)
{
    // no record is kept for the empty module, so an id past the catalogue reads as unset through it
    ensure_custom_parsed();
    const LookEntry *entry = &s_looks[module < MOD_TYPE_COUNT ? module_row((ModuleType)module) : MOD_EMPTY];
    return (ModuleColors){ .accent = { .argb = entry->accent }, .value = { .argb = entry->value },
                           .icon = { .argb = entry->icon }, .subtitle = { .argb = entry->subtitle } };
}

bool mosaic_custom_everywhere(void)
{
    // only the tag is read, so this costs nothing next to the parse
    return look_string_everywhere(s_custom_theme.colors, sizeof(s_custom_theme.colors));
}

bool mosaic_headerless(uint8_t module, ModuleSize size)
{
    ensure_custom_parsed();
    if (module < MOD_TYPE_COUNT && size < MSIZE_COUNT)
    {
        return (s_looks[module_row((ModuleType)module)].flags & (1 << size)) != 0;
    }
    return false;
}

bool mosaic_borderless(uint8_t module, ModuleSize size)
{
    ensure_custom_parsed();
    if (module < MOD_TYPE_COUNT && size < MSIZE_COUNT)
    {
        return (s_looks[module_row((ModuleType)module)].flags & (1 << (4 + size))) != 0;
    }
    return false;
}

void mosaic_set_custom_colors(const char *text)
{
    // split at the bar. a string without one is all colours, and the flags go empty. the colour half fills
    // key 2's piece before any goes in the overflow, and anything past what both hold is cut
    size_t bar = strcspn(text, "|");
    size_t first = bar < sizeof(s_custom_theme.colors) - 1 ? bar : sizeof(s_custom_theme.colors) - 1;
    snprintf(s_custom_theme.colors, sizeof(s_custom_theme.colors), "%.*s", (int)first, text);
    snprintf(s_custom_more, sizeof(s_custom_more), "%.*s", (int)(bar - first), text + first);
    snprintf(s_custom_flags.flags, sizeof(s_custom_flags.flags), "%s", text[bar] ? text + bar + 1 : "");

    s_custom_more_read = true;
    s_custom_parsed = false;
}

void mosaic_save_custom_more(void)
{
    // a dev build never saves the blobs, since settings_save skips every schema under DEV_MODE. writing the
    // overflow here anyway would leave it out of step with key 2, and a dev tail could later join a release
    // key 2, so the dev build leaves the key alone too
#if !(defined(DEV_MODE) && DEV_MODE)
    ensure_more_read();
    if (s_custom_more[0])
    {
        persist_write_string(MOSAIC_CUSTOM_MORE_KEY, s_custom_more);
    }
    else if (persist_exists(MOSAIC_CUSTOM_MORE_KEY))
    {
        persist_delete(MOSAIC_CUSTOM_MORE_KEY);
    }
#endif
}

void mosaic_get_custom_colors(char *out, size_t n)
{
    // this has to match what the page sends letter for letter, or a save that changed no colour counts as a
    // change. the page sends "0" for no colours at all, and every "~" string has the bar even with no flags
    // after it. an older string with no "~" goes back as it was saved. the page reads it as no colours and the
    // watch draws it plain, so the save that puts "0" over it changes nothing on the screen
    ensure_more_read();
    const char *colors = s_custom_theme.colors[0] ? s_custom_theme.colors : "0";
    bool bar = colors[0] == LOOK_FORMAT_MARKER || s_custom_flags.flags[0];

    // the overflow only carries on from a full key 2 piece, the same rule the parse reads it by. neither blob is
    // checked for an end on load, so each read stops at its buffer's
    size_t more = look_string_more_len(s_custom_theme.colors, sizeof(s_custom_theme.colors), s_custom_more,
                                       sizeof(s_custom_more));
    snprintf(out, n, "%.*s%.*s%s%.*s", (int)sizeof(s_custom_theme.colors), colors, (int)more, s_custom_more,
             bar ? "|" : "", (int)sizeof(s_custom_flags.flags), s_custom_flags.flags);
}

/** @} */
