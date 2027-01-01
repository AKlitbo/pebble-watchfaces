/**
 * @file look.c
 * @brief Saved setups on the watch: reading the setup codes, and putting the Night or Quiet Time look on
 * show when the role switch says so.
 *
 * @ingroup watchface-sketchbook
 */
#include "look.h"

#include "look_code.h"
#include "settings_schema.h"
#include "system/role/role_switch.h"

// the Night and Quiet Time looks as last read, and whether each holds a whole look
static HorizonLook s_night;
static HorizonLook s_quiet;
static bool s_night_set;
static bool s_quiet_set;

void sketchbook_look_load(void)
{
    HorizonLook day;
    sketchbook_day_look(&day);

    // a code the phone sent wins, and a watch still on the Clay page's palette rows wears them as looks
    s_night_set = look_code_role(sketchbook_night_setup(), &day, sketchbook_clay_swap(ROLE_NIGHT), &s_night);
    s_quiet_set = look_code_role(sketchbook_quiet_setup(), &day, sketchbook_clay_swap(ROLE_QUIET), &s_quiet);
}

/**
 * @brief The look a role wears.
 *
 * @param role The role.
 * @return Its setup, or NULL for the day look.
 */
static const HorizonLook *look_for(Role role)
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

bool sketchbook_look_sync(void)
{
    bool moved = role_switch_sync(sketchbook_role_schedule(), s_night_set, s_quiet_set);

    // set every time, since a save can change the code behind the role on show without moving the role
    sketchbook_set_look(look_for(role_switch_role()));

    return moved;
}

void sketchbook_look_each(void (*visit)(void *context), void *context)
{
    const HorizonLook *on_show = sketchbook_look();
    const HorizonLook *looks[] = {NULL, s_night_set ? &s_night : NULL, s_quiet_set ? &s_quiet : NULL};

    for (size_t index = 0; index < ARRAY_LENGTH(looks); index++)
    {
        // the day look is the NULL first entry, and an unset setup is skipped
        if (index > 0 && !looks[index])
        {
            continue;
        }

        sketchbook_set_look(looks[index]);
        visit(context);
    }

    sketchbook_set_look(on_show);
}
