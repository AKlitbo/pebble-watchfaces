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
 * @ingroup gridlock_settings
 */
#pragma once

// --- settings blobs (low band). the PANEL_KIT_ ones are read by the shared code, the rest by settings_schema.c ---
#define GRIDLOCK_CORE_KEY         1
#define PANEL_KIT_CUSTOM_THEME_KEY   2
#define GRIDLOCK_WEATHER_KEY      3
#define GRIDLOCK_HEALTH_KEY       4
#define GRIDLOCK_CLOCK_KEY        5
#define GRIDLOCK_BLUETOOTH_KEY    6
// 7 stays unused, since a watch that ran Gridlock 1 can still hold its stock settings there
#define PANEL_KIT_CUSTOM_FLAGS_KEY   8
#define GRIDLOCK_ANALOG_KEY       9
#define GRIDLOCK_CALENDAR_KEY     10
#define GRIDLOCK_GOAL_VIBE_KEY    11
/// the night layout keeps its own key rather than riding the core blob. core is 132 bytes, and a
/// second 128-byte layout would push it past the 256 a persist key holds. the watch saves only
/// the first 256 bytes of a longer write, so the end of the blob would come back as defaults
#define PANEL_KIT_NIGHT_KEY          12
#define PANEL_KIT_QUIET_KEY          13 ///< and the Quiet Time layout its own again, for the same reason
/// the Look colours past what key 2 holds. it stays out of the settings schema chain, since a schema the
/// chain gains has no saved blob on its first launch, and the watch would read as fresh and ask the phone
/// for a restore. custom_colors.c reads it and the long text receiver writes it
#define PANEL_KIT_CUSTOM_MORE_KEY    14

/// how long a layout string can be, with its end. the day, night, and Quiet Time blobs each hold one
#define PANEL_KIT_LAYOUT_LEN 128

// the version of each shared blob, and its size in its first release, which a save from before an append
// still has. the night and Quiet Time ones grew a byte when the theme was appended. version 2 of the
// custom colours changed the format inside the same struct, and of the custom flags made room for more panels
#define PANEL_KIT_NIGHT_VERSION           2
#define PANEL_KIT_NIGHT_FIRST_SIZE        132
#define PANEL_KIT_QUIET_VERSION           2
#define PANEL_KIT_QUIET_FIRST_SIZE        129
#define PANEL_KIT_CUSTOM_THEME_VERSION    2
#define PANEL_KIT_CUSTOM_FLAGS_VERSION    2
#define PANEL_KIT_CUSTOM_FLAGS_FIRST_SIZE 251
/// how long the flag half of the custom colours can be, with its end. it fills a key, so past this the flags
/// need a second one. config.spec.ts checks every panel's record fits
#define PANEL_KIT_CUSTOM_FLAGS_LEN        255
/// how long the overflow of the custom colours can be, with its end, which is all one key holds
#define PANEL_KIT_CUSTOM_MORE_LEN         256

// --- store snapshots (high band, handed to each store's init) ---
// 253 is the location store's slot, left reserved: this face doesn't wire location
#define HRV_STORE_KEY      250
#define CALENDAR_STORE_KEY 251
#define HEALTH_STORE_KEY   252
#define STOCK_STORE_KEY    254
#define WEATHER_STORE_KEY  255

// a stray edit that lets the two bands meet breaks the build instead of a watch in the field
_Static_assert(PANEL_KIT_CUSTOM_MORE_KEY < HRV_STORE_KEY, "settings keys must stay below the store keys");
