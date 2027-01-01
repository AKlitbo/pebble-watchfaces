/**
 * @file look.h
 * @brief Saved setups on the watch: the Night and Quiet Time looks the phone sends as setup codes, and
 * which look is on show.
 *
 * By day the watch wears the look from the ordinary settings. At night and during Quiet Time it can wear
 * a saved setup instead, and while one is on show the look accessors in settings_schema.h read from it.
 * The framework's role switch decides which role is on show.
 *
 * @ingroup watchface-vscode
 */
#pragma once
#include <pebble.h>

/**
 * @addtogroup watchface-vscode
 * @{
 */

/**
 * @brief Reads the Night and Quiet Time setups out of the saved settings. Call after the settings load
 * and after every save, before runtime_look_sync.
 */
void runtime_look_load(void);

/**
 * @brief Puts on the look the hour and Quiet Time call for: the Quiet Time setup during Quiet Time, the
 * Night setup at night, and the day look otherwise. A role with no setup keeps the day look.
 *
 * It reads the time store, so call it after time_store_init. At launch it can say the look moved
 * before anything is drawn, and the first build reads the look on show anyway.
 *
 * @return True when the role on show moved, so the caller loads the new look's fonts and frame and
 * rebuilds.
 */
bool runtime_look_sync(void);

/**
 * @brief Whether any look the watch can wear passes a test: the day look, and the Night and Quiet Time
 * setups when they are set. The look on show is put back afterwards.
 *
 * A reading behind a slot is gathered while any of these shows it, so a Night slot on sleep has the
 * reading ready when night comes.
 *
 * @param test The test, asked with each look on show in turn.
 * @param id What to hand the test, such as a ReadoutId.
 * @return True when any of them passes.
 */
bool runtime_look_any(bool (*test)(uint8_t id), uint8_t id);

/**
 * @brief Visits every look the watch can wear, the same looks runtime_look_any asks, with each on show in turn.
 * The look on show is put back afterwards.
 *
 * @param visit Called once for each look.
 * @param context What to hand @p visit.
 */
void runtime_look_each(void (*visit)(void *context), void *context);

/** @} */
