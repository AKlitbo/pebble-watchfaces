/**
 * @file anim.c
 * @brief The burst's frame counter, the timer that steps it, and the opening, the flick, and the
 * wrist raise that start one. The framework's wake service watches for the flick and the raise.
 *
 * @ingroup watchface-sketchbook
 */
#include "anim/anim.h"

#include "system/wake/wake.h"

/**
 * @addtogroup watchface-sketchbook
 * @{
 */

static uint8_t s_tick;
static uint8_t s_ticks = ANIM_TICKS;
static AppTimer *s_timer;
static bool s_extras;  ///< The burst running brings the birds and the shooting star

// counts the bursts round to ANIM_EXTRAS_EVERY. the one that starts on 0 brings the birds and the
// shooting star
static uint8_t s_bursts;
static void (*s_repaint)(void);
static uint8_t (*s_length)(void);

#if !DEV_MODE
static AnimTrigger s_trigger;  ///< What is being watched for, besides the opening
static bool s_low_battery_rest = true;  ///< The bursts rest at low battery, off the charger

// the settings page saves the trigger as the wake service's own values, so the cast is safe
_Static_assert(ANIM_ON_FLICK == (int)WAKE_FLICK && ANIM_ON_RAISE == (int)WAKE_RAISE,
               "AnimTrigger has to match WakeTrigger for the cast in anim_enable");
#endif

#if DEV_MODE
static bool s_pinned;  ///< A dev walk holds the frame, so no burst may move it
#endif

/**
 * @brief Move the burst on a frame, or end it, and repaint.
 *
 * The next frame is booked before the repaint, so a slow paint eats into the gap rather than
 * stretching the burst. A paint that runs past the gap is not doubled up, since the SDK drops a
 * second repaint request while one is still waiting.
 *
 * @param data Unused.
 */
static void on_frame(void *data)
{
    s_tick++;

    if (s_tick >= s_ticks)
    {
        s_tick = 0;
        s_timer = NULL;
    }
    else
    {
        s_timer = app_timer_register(ANIM_FRAME_MS, on_frame, NULL);
    }

    if (s_repaint)
    {
        s_repaint();
    }
}

/** @brief End any burst where it stands and put the counter back on the still frame. */
static void stop(void)
{
    if (s_timer)
    {
        app_timer_cancel(s_timer);
        s_timer = NULL;
    }

    s_tick = 0;
}

#if !DEV_MODE
/** @brief Cut a running burst short and repaint, so the still frame is what stays on screen. */
static void end_burst(void)
{
    bool running = s_timer || s_tick;

    stop();

    if (running && s_repaint)
    {
        s_repaint();
    }
}

/** @brief Start a burst as long as the weather on screen asks for. */
static void start(void)
{
    anim_burst(s_length ? s_length() : ANIM_TICKS);
}

/**
 * @brief Something is about to cover the face, such as a notification. A running burst ends on its
 * still frame, so the face is still when it comes back into view.
 *
 * @param in_focus False when the face is about to be covered.
 */
static void on_will_focus(bool in_focus)
{
    if (!in_focus)
    {
        wake_focus(false);
        end_burst();
    }
}

/**
 * @brief The face came into view, at launch or with a notification closing over it.
 *
 * @param in_focus True once the face is the one on screen.
 */
static void on_did_focus(bool in_focus)
{
    if (in_focus)
    {
        wake_focus(true);
        start();
    }
}
#endif

void anim_init(void (*repaint)(void), uint8_t (*length)(void))
{
    s_repaint = repaint;
    s_length = length;
    // starting the count from the clock means a face reopened often still lands on the birds now
    // and then, rather than always or never on its opening burst
    s_bursts = (uint8_t)(time(NULL) % ANIM_EXTRAS_EVERY);
}

void anim_enable(AnimTrigger trigger, uint8_t raise_delay, bool low_battery_rest)
{
#if DEV_MODE
    // the dev walk steps on the same tap and pins its frames itself, so it keeps the face still
    (void)trigger;
    (void)raise_delay;
    (void)low_battery_rest;
#else
    if (trigger == ANIM_OFF)
    {
        if (s_trigger != ANIM_OFF)
        {
            wake_stop();
            app_focus_service_unsubscribe();
            s_trigger = ANIM_OFF;
            end_burst();
        }

        return;
    }

    if (s_trigger == ANIM_OFF)
    {
        // the face is in view when the bursts are turned on, at launch or from the settings page
        wake_focus(true);
        app_focus_service_subscribe_handlers((AppFocusHandlers){.will_focus = on_will_focus,
                                                                .did_focus = on_did_focus});
    }

    s_trigger = trigger;
    s_low_battery_rest = low_battery_rest;
    // the same trigger only takes the new Raise Delay, so a save leaves a raise in progress alone
    wake_start(&(WakeConfig){.trigger = (WakeTrigger)trigger,
                             .raise_delay = raise_delay,
                             .rest_on_low_battery = low_battery_rest,
                             .woke = start});
#endif
}

void anim_deinit(void)
{
#if !DEV_MODE
    if (s_trigger != ANIM_OFF)
    {
        wake_stop();
        app_focus_service_unsubscribe();
        s_trigger = ANIM_OFF;
    }
#endif

    // the window is on its way down, so the burst just stops with no repaint
    stop();
}

void anim_burst(uint8_t ticks)
{
    if (s_timer || ticks < 2 || wake_resting(s_low_battery_rest))
    {
        return;
    }

#if DEV_MODE
    if (s_pinned)
    {
        return;
    }
#endif

    s_ticks = ticks;
    s_tick = 0;
    s_extras = s_bursts == 0;
    s_bursts = (uint8_t)((s_bursts + 1) % ANIM_EXTRAS_EVERY);
    s_timer = app_timer_register(ANIM_FRAME_MS, on_frame, NULL);
}

AnimPhase anim_phase(void)
{
    return (AnimPhase){.tick = s_tick, .ticks = s_ticks, .extras = s_tick != 0 && s_extras};
}

#if DEV_MODE
void anim_pin(uint8_t tick, uint8_t ticks, bool extras)
{
    if (s_timer)
    {
        app_timer_cancel(s_timer);
        s_timer = NULL;
    }

    s_pinned = true;
    s_ticks = ticks < 2 ? ANIM_TICKS : ticks;
    s_tick = tick < s_ticks ? tick : 0;
    s_extras = extras;
}
#endif

/** @} */
