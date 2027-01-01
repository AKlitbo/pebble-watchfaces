/**
 * @file custom_colors.c
 * @brief Keeps the packed appearance string and decodes it into per-panel colours and flags. See custom_colors.h.
 *
 * @ingroup lib-panel-kit
 */
#include "panel-kit/look/custom_colors.h"

#include "panel-kit/engine/panel_engine.h"
#include "panel-kit/look/look_string.h"

#include <stdio.h>
#include <string.h>

/**
 * @addtogroup lib-panel-kit
 * @{
 */

/** @brief The colour half of the packed string, under its own key. */
typedef struct
{
    uint8_t version;
    char    colors[PANEL_KIT_CUSTOM_COLORS_LEN];
} PanelKitCustomTheme;
_Static_assert(sizeof(PanelKitCustomTheme) == 251, "custom theme blob size is frozen; fields append only");

/** @brief The flag half, under its own key so neither can crowd the other past the 256 bytes one holds. */
typedef struct
{
    uint8_t version;
    char    flags[PANEL_KIT_CUSTOM_FLAGS_LEN];
} PanelKitCustomFlags;
_Static_assert(sizeof(PanelKitCustomFlags) >= PANEL_KIT_CUSTOM_FLAGS_FIRST_SIZE, "custom flags blob size is frozen; fields append only");

static PanelKitCustomTheme s_custom_theme;
static PanelKitCustomFlags s_custom_flags;

// storage only. neither schema lists a field, since the joined string arrives on its own key and
// panel_kit_set_custom_colors splits it, so the framework's sanitize pass never looks at the two and
// every read of them has to stop at the end of the buffer by itself
static const SettingsSchema s_custom_flags_schema = {
    .key = PANEL_KIT_CUSTOM_FLAGS_KEY,
    .version = PANEL_KIT_CUSTOM_FLAGS_VERSION,
    SETTINGS_BLOB(s_custom_flags, PANEL_KIT_CUSTOM_FLAGS_FIRST_SIZE),
};

const SettingsSchema panel_kit_custom_theme_schema = {
    .key = PANEL_KIT_CUSTOM_THEME_KEY,
    .version = PANEL_KIT_CUSTOM_THEME_VERSION,
    SETTINGS_BLOB(s_custom_theme, 251),
    .companion = &s_custom_flags_schema,
};

// the alphabet, the id tokens, the tags, and the walk live in look_string.c, which a host spec covers.
// this file keeps the blobs and the overflow, and hands look_string_read what they hold

// each module's colours and flags as the string sets them, by module_row
static LookEntry s_looks[MOD_ROW_COUNT];
// false until the saved blobs have been parsed into s_looks. panel_kit_set_custom_colors parses the string it is
// handed, so only the first read after a launch parses here
static bool s_custom_parsed;

/**
 * @brief Reads the colour half past key 2's piece out of its own key.
 *
 * Nothing holds the piece between reads. The overflow key sits outside the schema chain, and the parse and the
 * settings reply each read it into a buffer of their own, which keeps 256 bytes of app memory free for the heap.
 *
 * @param out Where it goes, with its end.
 * @param size The buffer's size, at least 1.
 * @return How many chars it holds, 0 when the key was never written.
 */
static size_t read_more(char *out, size_t size)
{
    // the piece is saved without an end, and one saved with persist_write_string carries its own. either reads
    // the same once it is ended at what came back
    int got = persist_read_data(PANEL_KIT_CUSTOM_MORE_KEY, out, size - 1);
    out[got > 0 ? got : 0] = '\0';
    return strlen(out);
}

/**
 * @brief Parses the colour blobs and the overflow piece into the per-module cache.
 *
 * @param more The colour half past key 2's piece, which need not be ended.
 * @param more_cap How many chars of it can be read.
 */
static void parse_looks(const char *more, size_t more_cap)
{
    s_custom_parsed = true;

    // an older string's colours are keyed by each group's head, so the walk needs every module's head
    uint8_t alias[MOD_ROW_COUNT];
    for (int id = 0; id < MOD_ROW_COUNT; id++)
    {
        alias[id] = module_def((ModuleType)id)->theme_alias;
    }

    look_string_read(s_custom_theme.colors, sizeof(s_custom_theme.colors), more, more_cap, s_custom_flags.flags,
                     sizeof(s_custom_flags.flags), alias, s_looks, MOD_ROW_COUNT);
}

/**
 * @brief Parses the saved custom colours into the per-module cache, unless it is already up to date.
 *
 * The first read after a launch lands here from a panel's paint, so the 256 byte buffer sits on the stack only
 * for the parse and is gone before the panel's body draws.
 */
static void ensure_custom_parsed(void)
{
    if (s_custom_parsed)
    {
        return;
    }

    char more[PANEL_KIT_CUSTOM_MORE_LEN];
    parse_looks(more, read_more(more, sizeof(more)));
}

ModuleColors panel_kit_custom_color(uint8_t module)
{
    // no record is kept for the empty module, so an id past the catalogue reads as unset through it
    ensure_custom_parsed();
    const LookEntry *entry = &s_looks[module < MOD_TYPE_COUNT ? module_row((ModuleType)module) : MOD_EMPTY];
    return (ModuleColors){ .accent = { .argb = entry->accent }, .value = { .argb = entry->value },
                           .icon = { .argb = entry->icon }, .subtitle = { .argb = entry->subtitle } };
}

GColor panel_kit_custom_background(uint8_t module)
{
    // the same empty module stands in for an id past the catalogue, so it reads as unset too
    ensure_custom_parsed();
    const LookEntry *entry = &s_looks[module < MOD_TYPE_COUNT ? module_row((ModuleType)module) : MOD_EMPTY];
    return (GColor){ .argb = entry->background };
}

bool panel_kit_custom_everywhere(void)
{
    // only the tag is read, so this costs nothing next to the parse
    return look_string_everywhere(s_custom_theme.colors, sizeof(s_custom_theme.colors));
}

bool panel_kit_headerless(uint8_t module, ModuleSize size)
{
    ensure_custom_parsed();
    if (module < MOD_TYPE_COUNT && size < MSIZE_COUNT)
    {
        return (s_looks[module_row((ModuleType)module)].flags & (1 << size)) != 0;
    }
    return false;
}

bool panel_kit_borderless(uint8_t module, ModuleSize size)
{
    ensure_custom_parsed();
    if (module < MOD_TYPE_COUNT && size < MSIZE_COUNT)
    {
        return (s_looks[module_row((ModuleType)module)].flags & (1 << (4 + size))) != 0;
    }
    return false;
}

void panel_kit_set_custom_colors(const char *text)
{
    // split at the bar. a string without one is all colours, and the flags go empty. the colour half fills
    // key 2's piece before any goes in the overflow, and anything past what both hold is cut
    size_t bar = strcspn(text, "|");
    size_t first = bar < sizeof(s_custom_theme.colors) - 1 ? bar : sizeof(s_custom_theme.colors) - 1;
    size_t more = bar - first < PANEL_KIT_CUSTOM_MORE_LEN - 1 ? bar - first : PANEL_KIT_CUSTOM_MORE_LEN - 1;
    snprintf(s_custom_theme.colors, sizeof(s_custom_theme.colors), "%.*s", (int)first, text);
    snprintf(s_custom_flags.flags, sizeof(s_custom_flags.flags), "%s", text[bar] ? text + bar + 1 : "");

    // the overflow piece is read straight out of the string, so no buffer holds it
    parse_looks(text + first, more);

    // the overflow key sits outside the schema chain, so it is saved here rather than by the settings save. a
    // dev build never saves the blobs, since settings_save skips every schema under DEV_MODE. writing the
    // overflow anyway would leave it out of step with key 2, and a dev tail could later join a release key 2,
    // so the dev build leaves the key alone too, and its settings reply carries whatever the key last held
#if !(defined(DEV_MODE) && DEV_MODE)
    if (more)
    {
        persist_write_data(PANEL_KIT_CUSTOM_MORE_KEY, text + first, more);
    }
    else if (persist_exists(PANEL_KIT_CUSTOM_MORE_KEY))
    {
        persist_delete(PANEL_KIT_CUSTOM_MORE_KEY);
    }
#endif
}

void panel_kit_get_custom_colors(char *out, size_t n)
{
    // this has to match what the page sends letter for letter, or a save that changed no colour counts as a
    // change. the page sends "0" for no colours at all, and every "~" string has the bar even with no flags
    // after it. an older string with no "~" goes back as it was saved. the page reads it as no colours and the
    // watch draws it plain, so the save that puts "0" over it changes nothing on the screen
    const char *colors = s_custom_theme.colors[0] ? s_custom_theme.colors : "0";
    bool bar = colors[0] == LOOK_FORMAT_MARKER || s_custom_flags.flags[0];
    snprintf(out, n, "%.*s", (int)sizeof(s_custom_theme.colors), colors);
    size_t at = strlen(out);

    // the overflow is read straight into the reply after the colours, so no buffer holds it. it only carries on
    // from a full key 2 piece, the same rule the parse reads it by. neither blob is checked for an end on load,
    // so each read stops at its buffer's
    size_t room = n - at < PANEL_KIT_CUSTOM_MORE_LEN ? n - at : PANEL_KIT_CUSTOM_MORE_LEN;
    read_more(out + at, room);
    at += look_string_more_len(s_custom_theme.colors, sizeof(s_custom_theme.colors), out + at, room);

    snprintf(out + at, n - at, "%s%.*s", bar ? "|" : "", (int)sizeof(s_custom_flags.flags), s_custom_flags.flags);
}

/** @} */
