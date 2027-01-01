/**
 * @file persist_keys.h
 * @brief Every persist key this face uses, in one place.
 *
 * Each key is pinned to an explicit number and must never change or be reused once shipped: a
 * watch in the field holds its data under that exact number. Keeping them all here (rather than
 * scattered as literals) is what stops a new one from silently colliding with an existing one.
 *
 * The range is split by convention: settings blobs sit in a low band, store snapshots in a high
 * one, so the two groups grow toward each other with plenty of room between. The framework's stores
 * don't know their own key, the face hands it to each one through its config.
 *
 * @ingroup watchface-vscode
 */
#pragma once
#include "system/settings/settings.h"

// --- settings blobs (low band, owned by settings_schema.c) ---
#define VSCODE_SETTINGS_KEY 1
#define RUNTIME_ROLES_KEY   2  ///< when night comes and the Night and Quiet Time setups, chained after key 1

// --- store snapshots (high band, handed to each store's init) ---
// 251 (calendar) and 254 (stock) are left reserved: this face wires neither. 253 belongs to the
// location store, which owns its key itself. SETTINGS_PLUGIN_SOURCE_KEY (249) holds the framework's
// own copy of the weather source choice
#define HEALTH_STORE_KEY  252
#define WEATHER_STORE_KEY 255

// a stray edit that lets the two bands meet breaks the build instead of a watch in the field
_Static_assert(VSCODE_SETTINGS_KEY < HEALTH_STORE_KEY && RUNTIME_ROLES_KEY < HEALTH_STORE_KEY,
               "settings keys must stay below the store keys");
_Static_assert(RUNTIME_ROLES_KEY != VSCODE_SETTINGS_KEY, "the two settings blobs need keys of their own");

// the framework saves the weather source choice under its own key and cannot see these, so a store
// key landing on it would have the two overwrite each other
_Static_assert(HEALTH_STORE_KEY != SETTINGS_PLUGIN_SOURCE_KEY && WEATHER_STORE_KEY != SETTINGS_PLUGIN_SOURCE_KEY,
               "a store key collides with the framework's weather source key");

// --- the placed Plugin panels (240 to 244, the framework's own) ---
// the framework keeps them across SETTINGS_PANELS_KEY_COUNT keys from SETTINGS_PANELS_FIRST_KEY, so a
// reinstalled Pebble app gets them back. a key of the face's inside that run would be written over
#define PANELS_KEPT_LAST_KEY (SETTINGS_PANELS_FIRST_KEY + SETTINGS_PANELS_KEY_COUNT - 1)

_Static_assert(RUNTIME_ROLES_KEY < SETTINGS_PANELS_FIRST_KEY, "the settings keys must stay below the kept panels");
_Static_assert(PANELS_KEPT_LAST_KEY < SETTINGS_PLUGIN_SOURCE_KEY && PANELS_KEPT_LAST_KEY < HEALTH_STORE_KEY,
               "the kept panels must stay below the weather source key and the store keys");
