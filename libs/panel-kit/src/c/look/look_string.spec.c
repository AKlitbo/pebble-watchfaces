/**
 * @file look_string.spec.c
 * @brief Host tests for reading the Look string into each panel's colours and flags.
 *
 * The engine paints every panel from the table this fills. A record read wrong puts colours on the wrong
 * panel, and a walk that misses the end reads off the blob into whatever follows. Worth pinning are the id
 * tokens, the record length for each tag, a record lying across the two colour buffers, which tags read a
 * group's head onto its members, and which Look strings show in every theme. The bugs are a panel painted with its neighbour's
 * colours, or a released wearer's grouped panels changing before the page has been opened.
 *
 * Ids used: Steps 6 ('G'), the UV index 21 ('V'), Weather Now 27 ('b'), and Daily Goals 79 ('!' then 'P'),
 * which takes its colours from Steps.
 *
 * Run from the lib's folder, with the framework's Unity:
 *   cc -std=c11 -Wall -Wextra -I<framework>/tests/c/spec/unity -Isrc/c \
 *      src/c/look/look_string.spec.c src/c/look/look_string.c <framework>/tests/c/spec/unity/unity.c && ./a.out
 */
#include "unity.h"

#include "look_string.h"

#include <string.h>

/// room for every id a string can name
#define TABLE 128

static LookEntry s_table[TABLE];
static uint8_t s_alias[TABLE];

void setUp(void)
{
    memset(s_alias, 0, sizeof(s_alias));
    s_alias[79] = 6;
}

void tearDown(void) {}

/** @brief Reads a whole string held in the first colour buffer, with no flags, and hands back one panel's entry. */
static LookEntry read_one(const char *colours, uint8_t id)
{
    look_string_read(colours, strlen(colours) + 1, NULL, 0, NULL, 0, s_alias, s_table, TABLE);
    return s_table[id];
}

/** @brief A panel's record after other panels' still counts, or only the first coloured panel would wear its colours. */
void test_look_string_read_finds_a_record_after_others(void)
{
    LookEntry result = read_one("~6bBBBBVCDEF", 21);

    TEST_ASSERT_EQUAL_HEX8(0xC2, result.accent);
    TEST_ASSERT_EQUAL_HEX8(0xC3, result.value);
    TEST_ASSERT_EQUAL_HEX8(0xC4, result.icon);
    TEST_ASSERT_EQUAL_HEX8(0xC5, result.subtitle);
}

/** @brief An id past 63 is read through its escape, or Daily Goals and Battery Pair would never find their colours. */
void test_look_string_read_reads_an_escaped_id(void)
{
    LookEntry result = read_one("~6bBBBB!PCCCC", 79);

    TEST_ASSERT_EQUAL_HEX8(0xC2, result.accent);
}

/** @brief The escape's second char is part of the id, so 'P' after it is not panel 15's record. */
void test_look_string_read_does_not_read_an_escaped_id_as_its_low_char(void)
{
    LookEntry result = read_one("~6!PCCCC", 15);

    TEST_ASSERT_EQUAL_HEX8(0, result.accent);
}

/** @brief A record cut short at the end of the text is left out, or a cut string would paint half a panel. */
void test_look_string_read_refuses_a_record_past_the_end(void)
{
    LookEntry result = read_one("~6bBBBBVCC", 21);

    TEST_ASSERT_EQUAL_HEX8(0, result.accent);
}

/**
 * @brief A buffer with no end is read only to its cap.
 *
 * A damaged blob can arrive with no terminator. The bytes past the buffer would finish Weather Now's record, so
 * finding it means the walk read off the end of the blob.
 */
void test_look_string_read_stops_at_the_cap_with_no_end(void)
{
    struct
    {
        char colours[6];
        char after[8];
    } blob;
    memcpy(blob.colours, "~6bBBB", sizeof(blob.colours));
    memcpy(blob.after, "B", 2);

    look_string_read(blob.colours, sizeof(blob.colours), NULL, 0, NULL, 0, s_alias, s_table, TABLE);
    LookEntry result = s_table[27];

    TEST_ASSERT_EQUAL_HEX8(0, result.accent);
}

/** @brief A record's sub left '.' takes its accent, which is how the picker's Same as Accent reads on the watch. */
void test_look_string_read_gives_an_unset_sub_the_accent(void)
{
    LookEntry result = read_one("~6bB...", 27);

    TEST_ASSERT_EQUAL_HEX8(0xC1, result.subtitle);
}

/** @brief An untagged string carries no colours, so an old saved string the page has not moved paints nothing. */
void test_look_string_read_reads_nothing_from_an_untagged_string(void)
{
    LookEntry result = read_one("bBBBB", 27);

    TEST_ASSERT_EQUAL_HEX8(0, result.accent);
}

/**
 * @brief A record lying across the two colour buffers reads whole.
 *
 * The first buffer is full at one char short of its size, and Daily Goals' escape is its last char. Reading
 * each buffer on its own would lose the record, or read 'P' as panel 15's.
 */
void test_look_string_read_reads_a_6_record_split_across_the_buffers(void)
{
    const char colours[4] = "~6!";
    const char more[6] = "PCCCC";

    look_string_read(colours, sizeof(colours), more, sizeof(more), NULL, 0, s_alias, s_table, TABLE);
    LookEntry result = s_table[79];

    TEST_ASSERT_EQUAL_HEX8(0xC2, result.accent);
    TEST_ASSERT_EQUAL_HEX8(0xC2, result.subtitle);
    TEST_ASSERT_EQUAL_HEX8(0, s_table[15].accent);
}

/**
 * @brief The second buffer stops at its size even with no end of its own.
 *
 * A save hands over the overflow piece straight out of the joined string, with more records' text after it.
 * Reading past the piece would colour a panel from text that belongs to no buffer.
 */
void test_look_string_read_stops_an_unended_second_buffer_at_its_size(void)
{
    const char colours[4] = "~6!";
    const char joined[] = "PCCCCVCCCC";

    look_string_read(colours, sizeof(colours), joined, 5, NULL, 0, s_alias, s_table, TABLE);
    LookEntry result = s_table[21];

    TEST_ASSERT_EQUAL_HEX8(0, result.accent);
    TEST_ASSERT_EQUAL_HEX8(0xC2, s_table[79].accent);
}

/**
 * @brief The second buffer only joins a full first one.
 *
 * A second buffer left over beside a shorter first would tack stray records onto the end, painting a panel the
 * wearer never coloured.
 */
void test_look_string_read_leaves_out_a_second_buffer_after_a_short_first(void)
{
    const char colours[16] = "~6bBBBB";
    const char more[6] = "VCCCC";

    look_string_read(colours, sizeof(colours), more, sizeof(more), NULL, 0, s_alias, s_table, TABLE);
    LookEntry result = s_table[21];

    TEST_ASSERT_EQUAL_HEX8(0, result.accent);
}

/**
 * @brief In a ~4 string a member takes its head's colours, over a record of its own.
 *
 * The released watch always read a member's colours off its head, and the released page's import could leave a
 * stray member record behind. Painting that record would change a released wearer's Daily Goals before the page
 * has been opened.
 */
void test_look_string_read_gives_a_4_member_its_heads_colours(void)
{
    LookEntry result = read_one("~4GBBBB!PCCCC", 79);

    TEST_ASSERT_EQUAL_HEX8(0xC1, result.accent);
    TEST_ASSERT_EQUAL_HEX8(0xC1, result.subtitle);
}

/** @brief A ~4 member keeps its own header and border, so turning one off on Steps leaves Daily Goals as it was. */
void test_look_string_read_keeps_a_4_members_own_flags(void)
{
    const char colours[] = "~4GBBBB";
    const char flags[] = "GBA";

    look_string_read(colours, sizeof(colours), NULL, 0, flags, sizeof(flags), s_alias, s_table, TABLE);
    LookEntry result = s_table[79];

    TEST_ASSERT_EQUAL_HEX8(0, result.flags);
    TEST_ASSERT_EQUAL_HEX8(1, s_table[6].flags);
}

/** @brief In a ~6 string a head's colours stay on the head, so colouring Steps leaves Daily Goals in its own. */
void test_look_string_read_keeps_a_6_heads_colours_off_its_members(void)
{
    LookEntry result = read_one("~6GBBBB", 79);

    TEST_ASSERT_EQUAL_HEX8(0, result.accent);
}

/** @brief A ~6 member's own record is the one it wears, not its head's. */
void test_look_string_read_paints_a_6_member_with_its_own_record(void)
{
    LookEntry result = read_one("~6GBBBB!PCCCC", 79);

    TEST_ASSERT_EQUAL_HEX8(0xC2, result.accent);
}

/** @brief A ~7 record's fifth char is the panel's background, or the Background pick would never reach the watch. */
void test_look_string_read_sets_the_background_from_a_7_record(void)
{
    LookEntry result = read_one("~7bBCDEF", 27);

    TEST_ASSERT_EQUAL_HEX8(0xC5, result.background);
    TEST_ASSERT_EQUAL_HEX8(0xC1, result.accent);
    TEST_ASSERT_EQUAL_HEX8(0xC4, result.subtitle);
}

/** @brief A ~6 record keeps four colours and no background, so an upgrading wearer's panels draw as they did. */
void test_look_string_read_leaves_a_6_record_without_a_background(void)
{
    LookEntry result = read_one("~6bBCDEVCCCC", 27);

    TEST_ASSERT_EQUAL_HEX8(0, result.background);
    TEST_ASSERT_EQUAL_HEX8(0xC1, result.accent);
    TEST_ASSERT_EQUAL_HEX8(0xC2, result.value);
    TEST_ASSERT_EQUAL_HEX8(0xC3, result.icon);
    TEST_ASSERT_EQUAL_HEX8(0xC4, result.subtitle);
    TEST_ASSERT_EQUAL_HEX8(0xC2, s_table[21].accent);
}

/** @brief A ~7 record cut short of its background is left out, or a cut string would fill a panel from the next record. */
void test_look_string_read_refuses_a_7_record_past_the_end(void)
{
    LookEntry result = read_one("~7bBBBBBVCCCC", 21);

    TEST_ASSERT_EQUAL_HEX8(0, result.accent);
    TEST_ASSERT_EQUAL_HEX8(0, result.background);
    TEST_ASSERT_EQUAL_HEX8(0xC1, s_table[27].background);
}

/** @brief A ~6 Look string, which the page writes, shows its colours in every theme. */
void test_look_string_everywhere_is_true_for_a_6_string(void)
{
    bool result = look_string_everywhere("~6bBBBB", 16);

    TEST_ASSERT_TRUE(result);
}

/** @brief A ~7 string shows in every theme too, or one Background pick would hide every Look colour outside Custom. */
void test_look_string_everywhere_is_true_for_a_7_string(void)
{
    bool result = look_string_everywhere("~7bBBBBB", 16);

    TEST_ASSERT_TRUE(result);
}

/**
 * @brief A ~3 string keeps its colours under the old Custom theme only.
 *
 * Reading them in every theme would put a Vibrant wearer's long forgotten Custom colours on the watch the moment
 * the face updates, before the page has moved them.
 */
void test_look_string_everywhere_is_false_for_a_3_string(void)
{
    bool result = look_string_everywhere("~3bBBBB", 16);

    TEST_ASSERT_FALSE(result);
}

/** @brief A ~4 string, the one the released page writes, keeps its colours under the old Custom theme only. */
void test_look_string_everywhere_is_false_for_a_4_string(void)
{
    bool result = look_string_everywhere("~4bBBBB", 16);

    TEST_ASSERT_FALSE(result);
}

int main(void)
{
    UNITY_BEGIN();
    RUN_TEST(test_look_string_read_finds_a_record_after_others);
    RUN_TEST(test_look_string_read_reads_an_escaped_id);
    RUN_TEST(test_look_string_read_does_not_read_an_escaped_id_as_its_low_char);
    RUN_TEST(test_look_string_read_refuses_a_record_past_the_end);
    RUN_TEST(test_look_string_read_stops_at_the_cap_with_no_end);
    RUN_TEST(test_look_string_read_gives_an_unset_sub_the_accent);
    RUN_TEST(test_look_string_read_reads_nothing_from_an_untagged_string);
    RUN_TEST(test_look_string_read_reads_a_6_record_split_across_the_buffers);
    RUN_TEST(test_look_string_read_leaves_out_a_second_buffer_after_a_short_first);
    RUN_TEST(test_look_string_read_gives_a_4_member_its_heads_colours);
    RUN_TEST(test_look_string_read_keeps_a_4_members_own_flags);
    RUN_TEST(test_look_string_read_keeps_a_6_heads_colours_off_its_members);
    RUN_TEST(test_look_string_read_paints_a_6_member_with_its_own_record);
    RUN_TEST(test_look_string_read_sets_the_background_from_a_7_record);
    RUN_TEST(test_look_string_read_leaves_a_6_record_without_a_background);
    RUN_TEST(test_look_string_read_refuses_a_7_record_past_the_end);
    RUN_TEST(test_look_string_everywhere_is_true_for_a_6_string);
    RUN_TEST(test_look_string_everywhere_is_true_for_a_7_string);
    RUN_TEST(test_look_string_everywhere_is_false_for_a_3_string);
    RUN_TEST(test_look_string_everywhere_is_false_for_a_4_string);
    return UNITY_END();
}
