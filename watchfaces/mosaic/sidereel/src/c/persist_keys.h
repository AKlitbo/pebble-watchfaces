/**
 * @file persist_keys.h
 * @brief Every persist key this face uses, in one place.
 *
 * Each key is pinned to an explicit number and must never change or be reused once shipped: a
 * watch in the field holds its data under that exact number. Keeping them all here (rather than
 * scattered as literals) is what stops a new one from silently colliding with an existing one.
 *
 * The range is split by convention: settings blobs sit in a low band and store snapshots in a high
 * one, so the two groups grow toward each other with plenty of room between. The framework's stores
 * don't know their own key, so the face hands it to each one through its config.
 *
 * @ingroup watchface-sidereel
 */
#pragma once

// --- settings blobs (low band, owned by settings_schema.c) ---
#define SIDEREEL_SETTINGS_KEY 1

// the packed appearance string outgrows one 256 byte slot, so its two halves get a key each
// (owned by theme/custom_colors.c)
#define SIDEREEL_CUSTOM_THEME_KEY 2
#define SIDEREEL_CUSTOM_FLAGS_KEY 3

// how long each half may run. 46 panels is at most 230 characters of colour and 140 of flags,
// counting the two ids past 63 that take an extra character, so both sit inside a slot with room
// to append
#define SIDEREEL_CUSTOM_COLORS_LEN 250
#define SIDEREEL_CUSTOM_FLAGS_LEN  160
/// the most the joined string takes on the long text channel. sidereel_get_custom_colors writes each
/// half up to its whole buffer with a bar between them, and the end of the text after
#define SIDEREEL_CUSTOM_COLORS_CAP (SIDEREEL_CUSTOM_COLORS_LEN + 1 + SIDEREEL_CUSTOM_FLAGS_LEN + 1)

/// the Goal Met Vibe rides its own key: the two rhythm strings come to 187 bytes, which the main
/// blob has no room for beside the layout and the place name
#define SIDEREEL_GOAL_VIBE_KEY 4

// the night and Quiet Time layouts each ride their own key. both would fit beside each other
// today, since a sidereel layout is 64 bytes rather than gridlock's 128, but a layout that grew
// later would push the pair past the 256 a persist key holds and there is no way back from that
// for a watch in the field
#define SIDEREEL_NIGHT_KEY 5
#define SIDEREEL_QUIET_KEY 6

// --- store snapshots (high band, handed to each store's init) ---
// 251 (calendar) and 254 (stock) are left reserved: this face wires neither. 253 belongs to the
// location store, which owns its key itself
#define HEALTH_STORE_KEY  252
#define WEATHER_STORE_KEY 255

// a stray edit that lets the two bands meet breaks the build instead of a watch in the field
_Static_assert(SIDEREEL_QUIET_KEY < HEALTH_STORE_KEY, "settings keys must stay below the store keys");
