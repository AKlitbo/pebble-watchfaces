/**
 * @file plugin_text.h
 * @brief A Plugin panel's reading written into a slot: its label in each desktop's form, and its value cut
 * to fit the slot.
 *
 * The phone sends a panel's text in the plugin's own case, so each desktop shapes the label its own way, the
 * way it names its own readouts. A plugin's value can be far longer than any of the face's own, so it is
 * fitted to the slot. This needs nothing from the SDK, and the face hands it a test of whether a text fits,
 * so plugin_text.spec.c pins it on the computer.
 *
 * @ingroup watchface-vscode
 */
#pragma once
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#include "wire/readings_panels.h"

/**
 * @addtogroup watchface-vscode
 * @{
 */

/// the letters a code takes, such as PRE for Pressure
#define PLUGIN_CODE_LETTERS 3

/// the letters a variable takes before its colon, such as gara: for Garage Door
#define PLUGIN_VARIABLE_LETTERS 4

/// the most letters a lowercase word takes, the longest of the face's own words
#define PLUGIN_WORD_LETTERS 7

/**
 * @brief Whether a text fits where it goes, as the face measures it.
 *
 * @param text The text.
 * @param context What the face handed over with the test.
 * @return True when it fits.
 */
typedef bool (*PluginTextFits)(const char *text, const void *context);

/// the words a slot's label takes when its panel gives nothing to name it by. each desktop shapes them as it
/// shapes a label, so a code reads PLU
#define PLUGIN_TEXT_WORDS "Plugin"

/**
 * @brief Whether a slot names its reading by the wearer's own text, which the settings page calls a Custom label.
 *
 * The phone writes that text into the first field's name. A Custom label with no ASCII letter or digit in it, such
 * as one typed in characters the fonts lack or only in symbols, names the reading the Auto way, since a code, a
 * word, or a variable keeps nothing else.
 *
 * @param header The panel's header, one of ReadingsPanelHeader.
 * @param name The first field's name, or NULL.
 * @return True for a Custom label with a letter or a digit.
 */
bool plugin_text_is_own(uint8_t header, const char *name);

/**
 * @brief The words a slot names a panel's reading by, which each desktop then shapes its own way.
 *
 * A slot draws in its desktop's own style, so only a Custom label is read of the panel's header. A Custom label
 * gives the wearer's own text, which the phone writes into the name. Auto gives the field's label, as the face's
 * own readouts are named, the name standing in for a label that has not come yet, and PLUGIN_TEXT_WORDS for a
 * panel with neither.
 *
 * @param label The first field's label, or NULL.
 * @param name The first field's name, or NULL.
 * @param own Whether the label is Custom, from plugin_text_is_own.
 * @return The words, never empty.
 */
const char *plugin_text_words(const char *label, const char *name, bool own);

/**
 * @brief Writes words as a code: their first letters and digits in capitals, such as PRE for Pressure.
 *
 * @param words The words.
 * @param[out] out Where the code goes, ended.
 * @param n The size of @p out.
 */
void plugin_text_code(const char *words, char *out, size_t n);

/**
 * @brief Writes words as a title: the words as they are with their first letter in capitals, such as
 * Temperature for temperature, the way the title desktops name their own readouts. A Custom label keeps the
 * wearer's own case, so pH stays pH.
 *
 * @param words The words.
 * @param own Whether the words are a Custom label.
 * @param[out] out Where the title goes, ended.
 * @param n The size of @p out.
 */
void plugin_text_title(const char *words, bool own, char *out, size_t n);

/**
 * @brief Writes words as one lowercase word: the first of them, such as garage for Garage Door, cut to
 * PLUGIN_WORD_LETTERS. A Custom label is the wearer's whole text in lowercase, spaces included, so Back Door is
 * back door, and only its box holds it back.
 *
 * @param words The words.
 * @param own Whether the words are a Custom label.
 * @param[out] out Where the word goes, ended.
 * @param n The size of @p out.
 */
void plugin_text_word(const char *words, bool own, char *out, size_t n);

/**
 * @brief Writes words as a variable: their first letters and digits in lowercase and a colon, such as gara:
 * for Garage Door. A Custom label is the wearer's whole text in lowercase with the colon, so Back Door is
 * back door:, and only its box holds it back.
 *
 * @param words The words.
 * @param own Whether the words are a Custom label.
 * @param[out] out Where the variable goes, ended.
 * @param n The size of @p out.
 */
void plugin_text_variable(const char *words, bool own, char *out, size_t n);

/**
 * @brief Writes a reading's value with its unit, fitted to the slot.
 *
 * The value keeps its unit while the two fit together, with a space between unless the unit is one
 * character, such as % or C. One that does not fit with it drops the unit, and one
 * that still does not fit loses characters from its end until it does, keeping at least one. A cut never
 * splits a character that takes more than one byte.
 *
 * @param value The value as the readings store wrote it.
 * @param unit Its unit, or NULL or "" for none.
 * @param tight Join the unit straight on, as in 21.2mi, for a desktop that keeps its values tight.
 * @param fits Whether a text fits the slot.
 * @param context What to hand @p fits.
 * @param[out] out Where the text goes, ended.
 * @param n The size of @p out.
 */
void plugin_text_value(const char *value, const char *unit, bool tight, PluginTextFits fits, const void *context,
                       char *out, size_t n);

/**
 * @brief Cuts a text in place from its end until it fits, keeping at least one character.
 *
 * @param[in,out] text The text.
 * @param fits Whether a text fits.
 * @param context What to hand @p fits.
 */
void plugin_text_cut(char *text, PluginTextFits fits, const void *context);

/**
 * @brief Cuts a Custom label in place from the end of its words until it fits, keeping its last few bytes, such
 * as a variable's colon, and at least one character before them. A space the cut leaves at the end of the
 * words goes too, so back door: cut short reads back: rather than back :.
 *
 * @param[in,out] text The label.
 * @param keep How many bytes at its end stay, 0 to 3.
 * @param fits Whether a text fits.
 * @param context What to hand @p fits.
 */
void plugin_text_cut_keeping(char *text, size_t keep, PluginTextFits fits, const void *context);

/** @} */
