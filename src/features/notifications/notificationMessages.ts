/**
 * Randomized message templates for TouchGrass notifications.
 * Multiple variants per type keep things fresh and non-repetitive.
 */

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Pick a random element from an array. */
function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ---------------------------------------------------------------------------
// Usage Warning messages
// ---------------------------------------------------------------------------

export type UsageWarningLevel = 'approaching' | 'limit' | 'over';

interface UsageWarningContext {
  appName: string;
  usedFormatted: string;    // e.g. "1h 20m"
  remainingFormatted: string; // e.g. "10m"  (only for approaching)
  overFormatted: string;    // e.g. "5m"    (only for over)
  limitFormatted: string;   // e.g. "1h 30m"
}

const APPROACHING_BODIES = [
  (ctx: UsageWarningContext) =>
    `You've used ${ctx.appName} for ${ctx.usedFormatted}. Only ${ctx.remainingFormatted} left — finish strong!`,
  (ctx: UsageWarningContext) =>
    `${ctx.appName} is almost tapped out. ${ctx.remainingFormatted} remains before your limit. Maybe wrap up?`,
  (ctx: UsageWarningContext) =>
    `Almost at your ${ctx.limitFormatted} limit for ${ctx.appName}. ${ctx.remainingFormatted} to go — use it wisely.`,
  (ctx: UsageWarningContext) =>
    `${ctx.remainingFormatted} left on ${ctx.appName}. Go finish your scroll session like the champion you are.`,
];

const LIMIT_BODIES = [
  (ctx: UsageWarningContext) =>
    `You've hit your ${ctx.limitFormatted} limit for ${ctx.appName}. Time to skill-issue your way off the screen.`,
  (ctx: UsageWarningContext) =>
    `${ctx.limitFormatted} on ${ctx.appName} — that's your lot. The grass outside is free and abundant.`,
  (ctx: UsageWarningContext) =>
    `Limit reached on ${ctx.appName} (${ctx.limitFormatted}). Your future self thanks you for stopping here.`,
  (ctx: UsageWarningContext) =>
    `${ctx.appName} says goodbye for today. You hit your ${ctx.limitFormatted} cap. Touch some grass, king.`,
];

const OVER_BODIES = [
  (ctx: UsageWarningContext) =>
    `${ctx.appName} is ${ctx.overFormatted} over your limit. Your brain cells are filing a complaint.`,
  (ctx: UsageWarningContext) =>
    `${ctx.overFormatted} over limit on ${ctx.appName}. At this point the grass is touching you.`,
  (ctx: UsageWarningContext) =>
    `${ctx.appName}: ${ctx.overFormatted} past the limit. Certified brain rot in progress — close it!`,
  (ctx: UsageWarningContext) =>
    `You owe your limit an apology. ${ctx.appName} is ${ctx.overFormatted} over. Step outside.`,
];

export const UsageWarningMessages = {
  approaching(ctx: UsageWarningContext): {title: string; body: string} {
    return {
      title: `Heads up! ${ctx.appName}`,
      body: pick(APPROACHING_BODIES)(ctx),
    };
  },
  limit(ctx: UsageWarningContext): {title: string; body: string} {
    return {
      title: `Time's up on ${ctx.appName}`,
      body: pick(LIMIT_BODIES)(ctx),
    };
  },
  over(ctx: UsageWarningContext): {title: string; body: string} {
    return {
      title: `Brain rot alert — ${ctx.appName}`,
      body: pick(OVER_BODIES)(ctx),
    };
  },
};

// ---------------------------------------------------------------------------
// Periodic Check-in messages
// ---------------------------------------------------------------------------

export type CheckInLevel = 'thirtyMin' | 'oneHour' | 'atGoal' | 'overGoal';

interface CheckInContext {
  usedFormatted: string;  // e.g. "30m" or "2h 15m"
  goalFormatted: string;  // e.g. "2h"
  overFormatted: string;  // e.g. "45m" (only for overGoal)
}

const THIRTY_MIN_BODIES = [
  (ctx: CheckInContext) =>
    `${ctx.usedFormatted} on the phone today. Still going strong — or are you? Just checking.`,
  (ctx: CheckInContext) =>
    `Half an hour down. ${ctx.usedFormatted} total so far. How's the outside world looking?`,
  (ctx: CheckInContext) =>
    `${ctx.usedFormatted} of screen time clocked. Your thumbs are getting a workout.`,
  (ctx: CheckInContext) =>
    `${ctx.usedFormatted} in. This is your friendly grass-touching reminder. We're just saying.`,
];

const ONE_HOUR_BODIES = [
  (ctx: CheckInContext) =>
    `${ctx.usedFormatted} of screen time today. Studies show plants exist and sunlight is free.`,
  (ctx: CheckInContext) =>
    `${ctx.usedFormatted} in. Your brain could use a breath of non-digital air right about now.`,
  (ctx: CheckInContext) =>
    `You've scrolled for ${ctx.usedFormatted}. There are ${ctx.usedFormatted} worth of things you could do outside.`,
  (ctx: CheckInContext) =>
    `${ctx.usedFormatted} on the screen. The grass outside has been asking about you.`,
];

const AT_GOAL_BODIES = [
  (ctx: CheckInContext) =>
    `You nailed your ${ctx.goalFormatted} daily goal! Now put it down and go be a person.`,
  (ctx: CheckInContext) =>
    `${ctx.goalFormatted} goal reached. Chef's kiss. The rest of today is phone-free territory.`,
  (ctx: CheckInContext) =>
    `You hit ${ctx.goalFormatted} — your goal! Celebrate by doing literally anything outside.`,
  (ctx: CheckInContext) =>
    `Goal achieved: ${ctx.goalFormatted}. Your ancestors didn't survive to watch you keep scrolling. Log off.`,
];

const OVER_GOAL_BODIES = [
  (ctx: CheckInContext) =>
    `${ctx.usedFormatted} of screen time — ${ctx.overFormatted} past your goal. The grass awaits. Urgently.`,
  (ctx: CheckInContext) =>
    `You're ${ctx.overFormatted} over your ${ctx.goalFormatted} goal. This is a certified grass-touching emergency.`,
  (ctx: CheckInContext) =>
    `${ctx.overFormatted} over goal. At this point the algorithm is your therapist. Step outside.`,
  (ctx: CheckInContext) =>
    `${ctx.usedFormatted} total. That's ${ctx.overFormatted} of bonus rot on top of your ${ctx.goalFormatted} goal. Send help.`,
];

export const CheckInMessages = {
  thirtyMin(ctx: CheckInContext): {title: string; body: string} {
    return {
      title: 'Phone check-in',
      body: pick(THIRTY_MIN_BODIES)(ctx),
    };
  },
  oneHour(ctx: CheckInContext): {title: string; body: string} {
    return {
      title: 'Screen time update',
      body: pick(ONE_HOUR_BODIES)(ctx),
    };
  },
  atGoal(ctx: CheckInContext): {title: string; body: string} {
    return {
      title: 'Daily goal reached!',
      body: pick(AT_GOAL_BODIES)(ctx),
    };
  },
  overGoal(ctx: CheckInContext): {title: string; body: string} {
    return {
      title: 'Over your daily goal',
      body: pick(OVER_GOAL_BODIES)(ctx),
    };
  },
};

// ---------------------------------------------------------------------------
// Motivational Nudge messages
// ---------------------------------------------------------------------------

export type NudgeTime = 'morning' | 'afternoon' | 'evening';

interface MorningContext {
  yesterdayFormatted: string; // e.g. "3h 20m"
}

interface AfternoonContext {
  soFarFormatted: string; // e.g. "1h 45m"
}

interface EveningContext {
  totalFormatted: string;     // e.g. "4h 10m"
  goalFormatted: string;      // e.g. "2h"
  underGoal: boolean;
  differenceFormatted: string; // how far under or over
}

const MORNING_BODIES = [
  (ctx: MorningContext) =>
    `Yesterday: ${ctx.yesterdayFormatted} of screen time. Today is a fresh slate — make it greener.`,
  (ctx: MorningContext) =>
    `Yesterday you clocked ${ctx.yesterdayFormatted}. Let's see if today's you can do better.`,
  (ctx: MorningContext) =>
    `Morning! Yesterday was ${ctx.yesterdayFormatted}. The grass is dewy. The phone can wait.`,
  (ctx: MorningContext) =>
    `New day, new chance. Yesterday: ${ctx.yesterdayFormatted}. Try to beat it in the good direction.`,
];

const AFTERNOON_BODIES = [
  (ctx: AfternoonContext) =>
    `Afternoon check: ${ctx.soFarFormatted} on screen so far. A quick grass-touching break won't kill you.`,
  (ctx: AfternoonContext) =>
    `${ctx.soFarFormatted} in — how's the vibe? The 2pm slump is better solved with fresh air than scrolling.`,
  (ctx: AfternoonContext) =>
    `Mid-afternoon ping: you've had ${ctx.soFarFormatted} of screen time. Hydrate, stretch, go outside. In that order.`,
  (ctx: AfternoonContext) =>
    `${ctx.soFarFormatted} on the phone today. The afternoon sun is hitting different outside right now.`,
];

const EVENING_GOOD_BODIES = [
  (ctx: EveningContext) =>
    `${ctx.totalFormatted} today — ${ctx.differenceFormatted} under your goal. Genuinely impressive. Sleep well.`,
  (ctx: EveningContext) =>
    `You came in at ${ctx.totalFormatted}, which is ${ctx.differenceFormatted} under goal. Your brain thanks you.`,
  (ctx: EveningContext) =>
    `Evening report: ${ctx.totalFormatted} total. ${ctx.differenceFormatted} to spare. You actually touched grass today.`,
  (ctx: EveningContext) =>
    `${ctx.totalFormatted} and ${ctx.differenceFormatted} under the limit. That's a W. Now put the phone down and sleep.`,
];

const EVENING_WARN_BODIES = [
  (ctx: EveningContext) =>
    `${ctx.totalFormatted} today — ${ctx.differenceFormatted} over goal. Tomorrow, touch one piece of grass for every minute over.`,
  (ctx: EveningContext) =>
    `End of day: ${ctx.totalFormatted}. That's ${ctx.differenceFormatted} more than planned. The grass misses you.`,
  (ctx: EveningContext) =>
    `${ctx.differenceFormatted} over your goal today (${ctx.totalFormatted} total). The algorithm won tonight — get it back tomorrow.`,
  (ctx: EveningContext) =>
    `${ctx.totalFormatted} on screen today. ${ctx.differenceFormatted} over budget. At least now you can sleep it off.`,
];

export const NudgeMessages = {
  morning(ctx: MorningContext): {title: string; body: string} {
    return {
      title: 'Good morning from TouchGrass',
      body: pick(MORNING_BODIES)(ctx),
    };
  },
  afternoon(ctx: AfternoonContext): {title: string; body: string} {
    return {
      title: 'Afternoon check-in',
      body: pick(AFTERNOON_BODIES)(ctx),
    };
  },
  evening(ctx: EveningContext): {title: string; body: string} {
    return {
      title: 'Evening wrap-up',
      body: ctx.underGoal
        ? pick(EVENING_GOOD_BODIES)(ctx)
        : pick(EVENING_WARN_BODIES)(ctx),
    };
  },
};
