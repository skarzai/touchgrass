/**
 * TouchGrass Notification Service
 *
 * Handles three notification categories via @notifee/react-native:
 *   1. Usage Warnings  — fired when an app approaches / hits / exceeds its limit
 *   2. Periodic Check-ins — fired at screen-time milestones (30 min, 1 h, goal, over goal)
 *   3. Motivational Nudges — scheduled once per day at 9 am, 2 pm and 8 pm
 */

import notifee, {
  AndroidImportance,
  TriggerType,
  TimestampTrigger,
  AndroidColor,
} from '@notifee/react-native';
import {formatDuration} from '../../shared/utils/time';
import {
  UsageWarningMessages,
  CheckInMessages,
  NudgeMessages,
} from './notificationMessages';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const CHANNEL_ID = 'touchgrass-alerts';
const BRAND_COLOR = '#34D399';
const SMALL_ICON = 'ic_notification';

/** Stable notification IDs — using a string ID lets us overwrite in-flight alerts. */
const NotifId = {
  // Usage warnings are keyed by app package name at call-site
  usageWarningPrefix: 'usage-warn',

  // Check-in IDs (one active at a time per milestone)
  checkIn30min: 'checkin-30min',
  checkIn1hour: 'checkin-1hour',
  checkInGoal: 'checkin-goal',
  checkInOverGoal: 'checkin-overgoal',

  // Motivational nudges
  nudgeMorning: 'nudge-morning',
  nudgeAfternoon: 'nudge-afternoon',
  nudgeEvening: 'nudge-evening',

  // Garden reminders
  gardenMorning: 'garden-morning',
  gardenMidday: 'garden-midday',
} as const;

// ---------------------------------------------------------------------------
// Channel setup
// ---------------------------------------------------------------------------

/**
 * Create the Android notification channel.
 * Safe to call multiple times — notifee is idempotent on channel creation.
 * Call this once on app start (e.g., inside App.tsx useEffect).
 */
export async function setupNotificationChannel(): Promise<void> {
  await notifee.createChannel({
    id: CHANNEL_ID,
    name: 'TouchGrass Alerts',
    importance: AndroidImportance.HIGH,
    vibration: true,
    lights: true,
    lightColor: AndroidColor.GREEN,
  });
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/** Post an immediate notification with consistent TouchGrass styling. */
async function postImmediate(
  id: string,
  title: string,
  body: string,
): Promise<void> {
  await notifee.displayNotification({
    id,
    title,
    body,
    android: {
      channelId: CHANNEL_ID,
      smallIcon: SMALL_ICON,
      color: BRAND_COLOR,
      pressAction: {id: 'default'},
    },
  });
}

/** Schedule a notification at a specific Date. */
async function scheduleAt(
  id: string,
  title: string,
  body: string,
  fireDate: Date,
): Promise<void> {
  const trigger: TimestampTrigger = {
    type: TriggerType.TIMESTAMP,
    timestamp: fireDate.getTime(),
  };

  await notifee.createTriggerNotification(
    {
      id,
      title,
      body,
      android: {
        channelId: CHANNEL_ID,
        smallIcon: SMALL_ICON,
        color: BRAND_COLOR,
        pressAction: {id: 'default'},
      },
    },
    trigger,
  );
}

/** Build a Date for today at a given hour and minute. */
function todayAt(hour: number, minute: number = 0): Date {
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return d;
}

// ---------------------------------------------------------------------------
// 1. Usage Warnings
// ---------------------------------------------------------------------------

/**
 * Send an immediate usage warning notification for a specific app.
 *
 * @param appName   Display name of the app (e.g. "Instagram")
 * @param usageMs   How long the user has used the app today (ms)
 * @param limitMs   The configured daily limit for the app (ms)
 */
export async function sendUsageWarning(
  appName: string,
  usageMs: number,
  limitMs: number,
): Promise<void> {
  if (limitMs <= 0) {
    return;
  }

  const ratio = usageMs / limitMs;
  const usedFormatted = formatDuration(usageMs);
  const limitFormatted = formatDuration(limitMs);
  const remainingMs = Math.max(0, limitMs - usageMs);
  const remainingFormatted = formatDuration(remainingMs);
  const overMs = Math.max(0, usageMs - limitMs);
  const overFormatted = formatDuration(overMs);

  // Unique ID per app so multiple apps can warn independently
  const notifId = `${NotifId.usageWarningPrefix}-${appName.toLowerCase().replace(/\s+/g, '-')}`;

  let message: {title: string; body: string};

  if (ratio > 1.0) {
    message = UsageWarningMessages.over({
      appName,
      usedFormatted,
      remainingFormatted,
      overFormatted,
      limitFormatted,
    });
  } else if (ratio >= 1.0) {
    message = UsageWarningMessages.limit({
      appName,
      usedFormatted,
      remainingFormatted,
      overFormatted,
      limitFormatted,
    });
  } else if (ratio >= 0.8) {
    message = UsageWarningMessages.approaching({
      appName,
      usedFormatted,
      remainingFormatted,
      overFormatted,
      limitFormatted,
    });
  } else {
    // Not yet at warning threshold — nothing to send
    return;
  }

  await postImmediate(notifId, message.title, message.body);
}

// ---------------------------------------------------------------------------
// 2. Periodic Check-ins
// ---------------------------------------------------------------------------

/**
 * Send an immediate screen-time check-in notification.
 * Call this whenever a usage milestone is hit (30 min, 1 h, at goal, over goal).
 *
 * @param totalUsageMs   Total screen time so far today (ms)
 * @param goalMs         User's configured daily goal (ms)
 */
export async function sendScreenTimeCheckIn(
  totalUsageMs: number,
  goalMs: number,
): Promise<void> {
  const usedFormatted = formatDuration(totalUsageMs);
  const goalFormatted = formatDuration(goalMs);
  const overMs = Math.max(0, totalUsageMs - goalMs);
  const overFormatted = formatDuration(overMs);

  const totalMinutes = Math.floor(totalUsageMs / 60000);
  const goalMinutes = Math.floor(goalMs / 60000);

  let id: string;
  let message: {title: string; body: string};

  if (totalUsageMs >= goalMs && overMs > 0) {
    // Over goal
    id = NotifId.checkInOverGoal;
    message = CheckInMessages.overGoal({usedFormatted, goalFormatted, overFormatted});
  } else if (totalUsageMs >= goalMs) {
    // Exactly at goal (within a 1-minute window)
    id = NotifId.checkInGoal;
    message = CheckInMessages.atGoal({usedFormatted, goalFormatted, overFormatted});
  } else if (totalMinutes >= 60 && totalMinutes % 60 < 5) {
    // Each full hour milestone (fire within first 5 minutes of the hour)
    id = NotifId.checkIn1hour;
    message = CheckInMessages.oneHour({usedFormatted, goalFormatted, overFormatted});
  } else if (totalMinutes >= 30 && totalMinutes < 35) {
    // 30-minute milestone window
    id = NotifId.checkIn30min;
    message = CheckInMessages.thirtyMin({usedFormatted, goalFormatted, overFormatted});
  } else {
    // Not at a milestone — nothing to post
    return;
  }

  // Guard: don't spam if we just fired this exact milestone recently.
  // Callers are responsible for rate-limiting; here we just post.
  await postImmediate(id, message.title, message.body);
}

// ---------------------------------------------------------------------------
// 3. Motivational Nudges
// ---------------------------------------------------------------------------

/**
 * Schedule the three daily motivational nudges for today.
 * Any existing nudge notifications are cancelled first to avoid duplicates.
 * Safe to call every app launch — if the fire time has already passed today
 * the notification is simply skipped.
 *
 * @param yesterdayUsageMs  Total screen time from yesterday (ms). Pass 0 if unavailable.
 */
export async function scheduleMotivationalNudges(
  yesterdayUsageMs: number,
): Promise<void> {
  // Cancel existing nudges before rescheduling
  await cancelNudges();

  const yesterdayFormatted = formatDuration(
    yesterdayUsageMs > 0 ? yesterdayUsageMs : 0,
  );
  const now = Date.now();

  // --- Morning (9:00 am) ---
  const morningTime = todayAt(9, 0);
  if (morningTime.getTime() > now) {
    const msg = NudgeMessages.morning({
      yesterdayFormatted:
        yesterdayUsageMs > 0 ? yesterdayFormatted : 'some time',
    });
    await scheduleAt(NotifId.nudgeMorning, msg.title, msg.body, morningTime);
  }

  // --- Afternoon (2:00 pm) ---
  const afternoonTime = todayAt(14, 0);
  if (afternoonTime.getTime() > now) {
    // We don't know future usage at schedule-time, so we use a placeholder.
    // The actual check-in mechanism (sendScreenTimeCheckIn) handles real-time data.
    // Here we provide an encouraging general message.
    const msg = NudgeMessages.afternoon({soFarFormatted: 'some'});
    await scheduleAt(
      NotifId.nudgeAfternoon,
      msg.title,
      msg.body,
      afternoonTime,
    );
  }

  // --- Evening (8:00 pm) ---
  const eveningTime = todayAt(20, 0);
  if (eveningTime.getTime() > now) {
    // Evening uses a neutral placeholder — real usage data would require a
    // background task to reschedule closer to 8 pm. This is handled via
    // updateEveningNudge() below.
    const msg = NudgeMessages.evening({
      totalFormatted: 'some time',
      goalFormatted: 'your goal',
      underGoal: true,
      differenceFormatted: 'a bit',
    });
    await scheduleAt(NotifId.nudgeEvening, msg.title, msg.body, eveningTime);
  }
}

/**
 * Reschedule the evening nudge with actual usage data.
 * Call this from your background usage-tracking logic before 8 pm.
 *
 * @param totalUsageMs  Total screen time today so far (ms)
 * @param goalMs        User's configured daily goal (ms)
 */
export async function updateEveningNudge(
  totalUsageMs: number,
  goalMs: number,
): Promise<void> {
  const eveningTime = todayAt(20, 0);
  if (eveningTime.getTime() <= Date.now()) {
    // Already past 8 pm — nothing to reschedule
    return;
  }

  const totalFormatted = formatDuration(totalUsageMs);
  const goalFormatted = formatDuration(goalMs);
  const underGoal = totalUsageMs <= goalMs;
  const diffMs = Math.abs(totalUsageMs - goalMs);
  const differenceFormatted = formatDuration(diffMs);

  const msg = NudgeMessages.evening({
    totalFormatted,
    goalFormatted,
    underGoal,
    differenceFormatted,
  });

  await scheduleAt(NotifId.nudgeEvening, msg.title, msg.body, eveningTime);
}

// ---------------------------------------------------------------------------
// 4. Focus Session Notifications (lock-screen banners)
// ---------------------------------------------------------------------------

/** Stable ID prefix for focus session notifications. */
const FOCUS_NOTIF_PREFIX = 'focus-session';

/**
 * Schedule all lock-screen notifications for a Pomodoro / focus session.
 * Fires a notification at the end of each focus period, each break, and
 * the final completion — even if the phone is locked.
 *
 * @param focusDurationMs  Focus period length in ms (e.g. 25 min)
 * @param breakDurationMs  Break period length in ms (e.g. 5 min), 0 = no breaks
 * @param totalRounds      Number of focus rounds
 */
export async function scheduleFocusSessionNotifications(
  focusDurationMs: number,
  breakDurationMs: number,
  totalRounds: number,
): Promise<void> {
  // Cancel any lingering focus notifications first
  await cancelFocusSessionNotifications();

  const now = Date.now();
  let cursor = now;

  for (let round = 1; round <= totalRounds; round++) {
    // End of focus period
    cursor += focusDurationMs;
    const focusEndDate = new Date(cursor);

    if (round < totalRounds && breakDurationMs > 0) {
      // Mid-session: focus ended, break starting
      const breakMin = Math.round(breakDurationMs / 60000);
      await scheduleAt(
        `${FOCUS_NOTIF_PREFIX}-focus-end-${round}`,
        `☕ Break Time! Round ${round} done!`,
        `Great focus! Take a ${breakMin}-minute break. Stretch, hydrate, look away from your screen.`,
        focusEndDate,
      );

      // End of break period
      cursor += breakDurationMs;
      const breakEndDate = new Date(cursor);
      await scheduleAt(
        `${FOCUS_NOTIF_PREFIX}-break-end-${round}`,
        `🔔 Break's over! Time to lock back in.`,
        `Round ${round + 1} of ${totalRounds} starting now. You've got this!`,
        breakEndDate,
      );
    } else if (round === totalRounds) {
      // Final round complete
      const totalFocusMin = totalRounds * Math.round(focusDurationMs / 60000);
      await scheduleAt(
        `${FOCUS_NOTIF_PREFIX}-complete`,
        `🎉 All ${totalRounds} Rounds Complete!`,
        `You crushed ${totalFocusMin} minutes of deep focus. You're built different. 🌿`,
        focusEndDate,
      );
    } else {
      // Simple focus session (no breaks) — just the end
      await scheduleAt(
        `${FOCUS_NOTIF_PREFIX}-complete`,
        '🌿 Focus Session Complete!',
        'Great job staying focused! Your brain thanks you.',
        focusEndDate,
      );
    }
  }
}

/**
 * Cancel all scheduled focus session notifications.
 * Call when the user ends a session early.
 */
export async function cancelFocusSessionNotifications(): Promise<void> {
  // Get all pending trigger notifications and cancel focus ones
  const triggers = await notifee.getTriggerNotificationIds();
  const focusIds = triggers.filter(id => id.startsWith(FOCUS_NOTIF_PREFIX));
  await Promise.allSettled(focusIds.map(id => notifee.cancelNotification(id)));
}

// ---------------------------------------------------------------------------
// 5. Garden Reminders
// ---------------------------------------------------------------------------

const GARDEN_MORNING_MESSAGES = [
  "🌱 Your garden needs water! Open TouchGrass and give it a splash.",
  "💧 Good morning! Your garden is thirsty — tap to water it before you start scrolling.",
  "🌿 Rise and shine! Water your garden to start the day right.",
  "☀️ Your garden is waiting for its morning water. Just one tap!",
];

const GARDEN_MIDDAY_MESSAGES = [
  "🌻 Midday check: your garden could use some attention. How's your screen time?",
  "🪴 Your garden needs some sunlight. Put the phone down and let it breathe.",
  "🌱 Your plants are soaking up sunlight — but only if you're not on your phone!",
  "💧 Afternoon reminder: water your garden and check on your screen time.",
];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Schedule garden watering reminders.
 * Morning (8:30am) and midday (12:30pm).
 */
export async function scheduleGardenReminders(): Promise<void> {
  const now = Date.now();

  // Morning garden reminder (8:30am)
  const morningTime = todayAt(8, 30);
  if (morningTime.getTime() > now) {
    await scheduleAt(
      NotifId.gardenMorning,
      '🌱 Water your garden!',
      pickRandom(GARDEN_MORNING_MESSAGES),
      morningTime,
    );
  }

  // Midday garden reminder (12:30pm)
  const middayTime = todayAt(12, 30);
  if (middayTime.getTime() > now) {
    await scheduleAt(
      NotifId.gardenMidday,
      '🌿 Garden check-in',
      pickRandom(GARDEN_MIDDAY_MESSAGES),
      middayTime,
    );
  }
}

// ---------------------------------------------------------------------------
// Cancellation helpers
// ---------------------------------------------------------------------------

/** Cancel only the scheduled motivational nudges. */
async function cancelNudges(): Promise<void> {
  await Promise.allSettled([
    notifee.cancelNotification(NotifId.nudgeMorning),
    notifee.cancelNotification(NotifId.nudgeAfternoon),
    notifee.cancelNotification(NotifId.nudgeEvening),
  ]);
}

/**
 * Cancel all TouchGrass scheduled notifications (nudges + check-ins).
 * Useful when the user disables notifications in Settings.
 */
export async function cancelAllScheduledNotifications(): Promise<void> {
  await notifee.cancelAllNotifications();
}
