/**
 * @file look.c
 * @brief Saved setups on the watch: reading the setup codes, and putting the Night or Quiet Time look on
 * show when the role switch says so.
 *
 * @ingroup watchface-vscode
 */
#include "look.h"

#include "look_code.h"
#include "settings_schema.h"
#include "system/role/role_switch.h"

// the Night and Quiet Time setups as last read, and whether each holds a whole look
static RuntimeLook s_night;
static RuntimeLook s_quiet;
static bool s_night_set;
static bool s_quiet_set;

void runtime_look_load(void)
{
    s_night_set = look_code_parse(vscode_night_setup(), &s_night);
    s_quiet_set = look_code_parse(vscode_quiet_setup(), &s_quiet);
}

/**
 * @brief The look a role wears.
 *
 * @param role The role.
 * @return Its setup, or NULL for the day look.
 */
static const RuntimeLook *look_for(Role role)
{
    switch (role)
    {
        case ROLE_NIGHT:
            return s_night_set ? &s_night : NULL;
        case ROLE_QUIET:
            return s_quiet_set ? &s_quiet : NULL;
        default:
            return NULL;
    }
}

bool runtime_look_sync(void)
{
    bool moved = role_switch_sync(vscode_role_schedule(), s_night_set, s_quiet_set);

    // set every time, since a save can change the code behind the role on show without moving the role
    vscode_set_look(look_for(role_switch_role()));

    return moved;
}

/**
 * @brief Puts every look the watch can wear on show in turn and takes a step with each, until a step says
 * to stop. The look on show is put back afterwards.
 *
 * @return True when a step stopped the walk.
 */
static bool walk_looks(bool (*step)(void *context), void *context)
{
    const RuntimeLook *on_show = vscode_look();
    const RuntimeLook *looks[] = {NULL, s_night_set ? &s_night : NULL, s_quiet_set ? &s_quiet : NULL};
    bool stopped = false;

    for (size_t index = 0; index < ARRAY_LENGTH(looks) && !stopped; index++)
    {
        // the day look is the NULL first entry, and an unset setup is skipped
        if (index > 0 && !looks[index])
        {
            continue;
        }

        vscode_set_look(looks[index]);
        stopped = step(context);
    }

    vscode_set_look(on_show);
    return stopped;
}

/** @brief A test runtime_look_any asks of each look, and what it hands the test. */
typedef struct
{
    bool (*test)(uint8_t id);
    uint8_t id;
} LookTest;

/** @brief Stops the walk at the first look that passes the test. */
static bool test_step(void *context)
{
    const LookTest *look_test = context;
    return look_test->test(look_test->id);
}

bool runtime_look_any(bool (*test)(uint8_t id), uint8_t id)
{
    LookTest look_test = {.test = test, .id = id};
    return walk_looks(test_step, &look_test);
}

/** @brief A visit runtime_look_each makes to each look, and what it hands the visit. */
typedef struct
{
    void (*visit)(void *context);
    void *context;
} LookVisit;

/** @brief Visits a look and never stops the walk. */
static bool visit_step(void *context)
{
    const LookVisit *look_visit = context;
    look_visit->visit(look_visit->context);
    return false;
}

void runtime_look_each(void (*visit)(void *context), void *context)
{
    LookVisit look_visit = {.visit = visit, .context = context};
    (void)walk_looks(visit_step, &look_visit);
}
