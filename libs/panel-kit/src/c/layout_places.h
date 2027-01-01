/**
 * @file layout_places.h
 * @brief Reads a layout wire string one record at a time, and whether one places a given panel.
 *
 * A face parses the layout on screen into its own blocks with layout_next_record, and keeps its own rules for
 * what it does with a record that does not fit its grid.
 *
 * A face holds its day, night, and Quiet Time layouts as wire strings, and only parses the one on
 * screen. Something that has to run whichever layout is showing, such as a reminder or a reading from
 * the phone, asks this about each string rather than parsing them all.
 *
 * @ingroup panel_kit_engine
 */
#pragma once
#include <stdbool.h>
#include <stdint.h>

/** @brief One record of a layout string, as it was written. A number too big for any field is -1. */
typedef struct
{
    int module; ///< the panel's ModuleType, or 0 for none
    int row;
    int col;
    int w;
    int h;
} LayoutRecord;

/**
 * @brief Reads the next record and moves the cursor past it.
 *
 * A field the record leaves out reads as 0, and anything after the fifth is skipped.
 *
 * @param cursor The read position in the wire string ("module,row,col,w,h;..."), which may point at NULL.
 * @param record Filled in with the record.
 * @return True when there was one, false at the end of the string.
 */
bool layout_next_record(const char **cursor, LayoutRecord *record);

/**
 * @brief Whether a layout string places a panel, without parsing it into blocks.
 *
 * Only the first field of each record is the panel, so a row, column, or size that happens to match
 * the panel's number does not count.
 *
 * @param layout The wire string ("module,row,col,w,h;..."), or NULL.
 * @param type The panel's ModuleType.
 * @return True when a record in the string names the panel.
 */
bool layout_places_module(const char *layout, uint8_t type);
