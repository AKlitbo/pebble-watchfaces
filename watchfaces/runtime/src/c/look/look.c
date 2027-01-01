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

bool runtime_look_any(bool (*test)(uint8_t id), uint8_t id)
{
    const RuntimeLook *on_show = vscode_look();
    const RuntimeLook *looks[] = {NULL, s_night_set ? &s_night : NULL, s_quiet_set ? &s_quiet : NULL};
    bool found = false;

    for (size_t index = 0; index < ARRAY_LENGTH(looks) && !found; index++)
    {
        // the day look is the NULL first entry, and an unset setup is skipped
        if (index > 0 && !looks[index])
        {
            continue;
        }

        vscode_set_look(looks[index]);
        found = test(id);
    }

    vscode_set_look(on_show);
    return found;
}
