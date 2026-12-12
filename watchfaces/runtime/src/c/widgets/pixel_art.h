/**
 * @file pixel_art.h
 * @brief The status pictures drawn a pixel at a time, small enough that a scaled icon would blur.
 *
 * @ingroup watchface-vscode
 */
#pragma once
#include <pebble.h>

/**
 * @addtogroup watchface-vscode
 * @{
 */

/** @brief The pictures. */
typedef enum
{
    ART_SPEAKER,        ///< a tray speaker with its sound waves
    ART_SPEAKER_MUTED,  ///< the speaker with a red cross for its waves
    ART_NETWORK,        ///< two linked computers with their screens lit
    ART_NETWORK_DOWN,   ///< the two computers with grey screens and a red cross
    ART_BELL,           ///< a notification bell
    ART_BELL_MUTED,     ///< the bell with a line through it
    ART_ERROR,          ///< a cross in a circle, the same as the one baked into the VS Code frame
    ART_COUNT
} ArtId;

/**
 * @brief The size of a picture.
 *
 * @param art The picture.
 * @return Its width and height in pixels.
 */
GSize pixel_art_size(ArtId art);

/**
 * @brief Draw a picture.
 *
 * @param ctx The graphics context.
 * @param art The picture.
 * @param origin Where its top left pixel goes.
 * @param ink The colour of its outline.
 * @param outline_only Leave out the coloured fills, for a look in one colour. A red cross stays red.
 */
void pixel_art_draw(GContext *ctx, ArtId art, GPoint origin, GColor ink, bool outline_only);

/** @} */
