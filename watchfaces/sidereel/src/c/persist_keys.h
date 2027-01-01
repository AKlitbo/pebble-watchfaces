/**
 * @file persist_keys.h
 * @brief Every persist key this face uses, in one place, with the numbers the shared settings blobs
 * need from the face.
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

// --- settings blobs (low band). the PANEL_KIT_ ones are read by the shared code, the rest by settings_schema.c ---
#define SIDEREEL_SETTINGS_KEY 1

// the packed appearance string outgrows one 256 byte slot, so its two halves get a key each
#define PANEL_KIT_CUSTOM_THEME_KEY 2
#define PANEL_KIT_CUSTOM_FLAGS_KEY 3

/// the Goal Met Vibe rides its own key: the two rhythm strings come to 187 bytes, which the main
/// blob has no room for beside the layout and the place name
#define SIDEREEL_GOAL_VIBE_KEY 4

// the night and Quiet Time layouts each ride their own key. both would fit beside each other
// today, since a sidereel layout is 64 bytes rather than gridlock's 128, but a layout that grew
// later would push the pair past the 256 a persist key holds and there is no way back from that
// for a watch in the field
#define PANEL_KIT_NIGHT_KEY 5
#define PANEL_KIT_QUIET_KEY 6

/// the Look colours past what key 2 holds. it stays out of the settings schema chain, since a schema the
/// chain gains has no saved blob on its first launch, and the watch would read as fresh and ask the phone
/// for a restore. custom_colors.c reads it and the long text receiver writes it
#define PANEL_KIT_CUSTOM_MORE_KEY 7

/// how long a layout string can be, with its end. four records of "mm,r,c,w,h;" fit inside this. the day,
/// night, and Quiet Time blobs each hold one
#define PANEL_KIT_LAYOUT_LEN 64

// the version of each shared blob, and its size in its first release, which a save from before an append
// still has. the night and Quiet Time ones grew a byte when the theme was appended
#define PANEL_KIT_NIGHT_VERSION           1
#define PANEL_KIT_NIGHT_FIRST_SIZE        68
#define PANEL_KIT_QUIET_VERSION           1
#define PANEL_KIT_QUIET_FIRST_SIZE        65
#define PANEL_KIT_CUSTOM_THEME_VERSION    1
#define PANEL_KIT_CUSTOM_FLAGS_VERSION    1
#define PANEL_KIT_CUSTOM_FLAGS_FIRST_SIZE 161
/// how long the flag half of the custom colours can be, with its end. 46 panels take at most 140 characters,
/// counting the two ids past 63 that take an extra one
#define PANEL_KIT_CUSTOM_FLAGS_LEN        160
/// how long the overflow of the custom colours can be, with its end, which is all one key holds
#define PANEL_KIT_CUSTOM_MORE_LEN         256

// --- store snapshots (high band, handed to each store's init) ---
// 251 (calendar) and 254 (stock) are left reserved: this face wires neither. 253 belongs to the
// location store, which owns its key itself
#define HEALTH_STORE_KEY  252
#define WEATHER_STORE_KEY 255

// a stray edit that lets the two bands meet breaks the build instead of a watch in the field
_Static_assert(PANEL_KIT_CUSTOM_MORE_KEY < HEALTH_STORE_KEY, "settings keys must stay below the store keys");
