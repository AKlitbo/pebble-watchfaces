/**
 * @file look.h
 * @brief Saved setups on the watch: the Night and Quiet Time looks the phone sends as setup codes, and
 * which look is on show.
 *
 * By day the watch wears the look from the ordinary settings. At night and during Quiet Time it can wear
 * a saved setup instead, and while one is on show the look accessors in settings_schema.h read from it.
 * The framework's role switch decides which role is on show. A watch updated from the Clay page wears its
 * Night and Quiet Time palettes as looks until the settings page saves setups.
 *
 * @ingroup watchface-sketchbook
 */
#pragma once
#include <pebble.h>

/**
 * @addtogroup watchface-sketchbook
 * @{
 */

/**
 * @brief Reads the Night and Quiet Time setups out of the saved settings. Call after the settings load
 * and after every save, before sketchbook_look_sync.
 */
void sketchbook_look_load(void);

/**
 * @brief Puts on the look the hour and Quiet Time call for: the Quiet Time setup during Quiet Time, the
 * Night setup at night, and the day look otherwise. A role with no setup keeps the day look.
 *
 * It reads the time store, so call it after time_store_init. At launch it can say the look moved
 * before anything is drawn, and the first build reads the look on show anyway.
 *
 * @return True when the role on show moved, so the caller puts up the new look's scene and rebuilds.
 */
bool sketchbook_look_sync(void);

/**
 * @brief Visits every look the watch can wear, with each on show in turn: the day look, and the Night and
 * Quiet Time setups when they are set. The look on show is put back afterwards.
 *
 * What the phone sends for the stats spots is gathered this way, so a Night spot's reading is ready when
 * night comes.
 *
 * @param visit Called once for each look.
 * @param context What to hand @p visit.
 */
void sketchbook_look_each(void (*visit)(void *context), void *context);

/** @} */
