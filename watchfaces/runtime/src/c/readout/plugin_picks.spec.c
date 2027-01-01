/**
 * @file plugin_picks.spec.c
 * @brief Host tests for the reading slots a look's panel picks keep.
 *
 * The phone subscribes to the slots in the readings store's mask and no others. A slot left out shows a dash
 * for good, and one put in for nothing wakes the watch and can ask the wearer for a permission. What is worth
 * pinning is which pick names which panel, since one off would show another panel's reading, that a slot
 * holds one field of a panel with more, and that the word desktops keep no icons.
 *
 * Run from the unit's folder with `make spec`, which passes the framework's Unity.
 */
#include "unity.h"

#include "readout/plugin_picks.h"

#include <string.h>

void setUp(void) {}

void tearDown(void) {}

/** @brief Panels with nothing placed, and a three field panel on watch number 2 reading slots 4 to 6. */
static ReadingsPanels three_field_panel(void)
{
    ReadingsPanels panels;
    memset(&panels, 0, sizeof(panels));
    panels.panel[2] = (ReadingsPanelPlace){.fields = 3, .first_slot = 4};

    return panels;
}

/** @brief The face's own readouts keep no reading slot, so a look with none of the panels asks the phone for nothing. */
void test_plugin_picks_add_keeps_nothing_for_the_face_s_own_readouts(void)
{
    ReadingsPanels panels = three_field_panel();
    ReadingsPanelSlots slots = {0};
    const uint8_t picks[] = {0, 3, 21, 23};

    plugin_picks_add(&slots, &panels, picks, 4, true);

    TEST_ASSERT_EQUAL_HEX16(0, slots.mask);
}

/** @brief A slot is one line, so a panel with three fields keeps its first field's slot and no more. */
void test_plugin_picks_add_keeps_one_field_of_a_panel_with_more(void)
{
    ReadingsPanels panels = three_field_panel();
    ReadingsPanelSlots slots = {0};
    const uint8_t picks[] = {PLUGIN_PICK_FIRST + 2, 0, 0, 0};

    plugin_picks_add(&slots, &panels, picks, 4, true);

    TEST_ASSERT_EQUAL_HEX16(0x0010, slots.mask);
}

/** @brief The last pick names the last watch number, so the sixteenth panel reads its own slot. */
void test_plugin_picks_add_takes_the_last_pick_as_the_last_panel(void)
{
    ReadingsPanels panels = three_field_panel();
    panels.panel[READINGS_PANELS_MAX - 1] = (ReadingsPanelPlace){.fields = 1, .first_slot = 15};
    ReadingsPanelSlots slots = {0};
    const uint8_t picks[] = {PLUGIN_PICK_END - 1, 0, 0, 0};

    plugin_picks_add(&slots, &panels, picks, 4, true);

    TEST_ASSERT_EQUAL_HEX16(0x8000, slots.mask);
}

/** @brief A pick whose panel the settings page placed nothing on keeps no slot, and shows a dash. */
void test_plugin_picks_add_keeps_nothing_for_a_free_number(void)
{
    ReadingsPanels panels = three_field_panel();
    ReadingsPanelSlots slots = {0};
    const uint8_t picks[] = {PLUGIN_PICK_FIRST + 5, 0, 0, 0};

    plugin_picks_add(&slots, &panels, picks, 4, true);

    TEST_ASSERT_EQUAL_HEX16(0, slots.mask);
}

/** @brief A word desktop draws no icon, so its slots keep none and the phone sends none for them. */
void test_plugin_picks_add_keeps_no_icon_on_a_word_desktop(void)
{
    ReadingsPanels panels = three_field_panel();
    ReadingsPanelSlots slots = {0};
    const uint8_t picks[] = {PLUGIN_PICK_FIRST + 2, 0, 0, 0};

    plugin_picks_add(&slots, &panels, picks, 4, false);

    TEST_ASSERT_EQUAL_HEX16(0x0010, readings_panel_slots_iconless(&slots));
}

/**
 * @brief A panel a word desktop shows by day and a glyph desktop shows at night keeps its icon, so it is ready
 * when night comes.
 */
void test_plugin_picks_add_keeps_an_icon_any_look_draws(void)
{
    ReadingsPanels panels = three_field_panel();
    ReadingsPanelSlots slots = {0};
    const uint8_t day[] = {PLUGIN_PICK_FIRST + 2, 0, 0, 0};
    const uint8_t night[] = {0, 0, 0, PLUGIN_PICK_FIRST + 2};
    plugin_picks_add(&slots, &panels, day, 4, false);

    plugin_picks_add(&slots, &panels, night, 4, true);

    TEST_ASSERT_EQUAL_HEX16(0x0010, slots.mask);
    TEST_ASSERT_EQUAL_HEX16(0, readings_panel_slots_iconless(&slots));
}

int main(void)
{
    UNITY_BEGIN();
    RUN_TEST(test_plugin_picks_add_keeps_nothing_for_the_face_s_own_readouts);
    RUN_TEST(test_plugin_picks_add_keeps_one_field_of_a_panel_with_more);
    RUN_TEST(test_plugin_picks_add_takes_the_last_pick_as_the_last_panel);
    RUN_TEST(test_plugin_picks_add_keeps_nothing_for_a_free_number);
    RUN_TEST(test_plugin_picks_add_keeps_no_icon_on_a_word_desktop);
    RUN_TEST(test_plugin_picks_add_keeps_an_icon_any_look_draws);
    return UNITY_END();
}
