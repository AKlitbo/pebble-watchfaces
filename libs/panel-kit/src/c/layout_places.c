/**
 * @file layout_places.c
 * @brief Walks a layout wire string record by record. See layout_places.h.
 *
 * @ingroup panel_kit_engine
 */
#include "layout_places.h"

#include "layout/layout_string.h"

/** @brief Reads one number and steps past the comma after it. */
static int read_field(const char **cursor)
{
    int value = layout_parse_int(cursor);
    if (**cursor == ',')
    {
        (*cursor)++;
    }
    return value;
}

bool layout_next_record(const char **cursor, LayoutRecord *record)
{
    if (!*cursor || !**cursor)
    {
        return false;
    }

    record->module = read_field(cursor);
    record->row = read_field(cursor);
    record->col = read_field(cursor);
    record->w = read_field(cursor);
    record->h = read_field(cursor);

    // skip anything trailing and the semicolon, onto the next record
    while (**cursor && **cursor != ';')
    {
        (*cursor)++;
    }
    if (**cursor == ';')
    {
        (*cursor)++;
    }
    return true;
}

bool layout_places_module(const char *layout, uint8_t type)
{
    LayoutRecord record;
    while (layout_next_record(&layout, &record))
    {
        if (record.module == type)
        {
            return true;
        }
    }

    return false;
}
