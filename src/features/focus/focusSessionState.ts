import {createMMKV} from 'react-native-mmkv';

const storage = createMMKV({id: 'touchgrass-settings'});

export interface FocusSessionData {
  isActive: boolean;
  mode: 'focus' | 'pomodoro';
  phase: 'focus' | 'break';
  startedAt: number;       // Date.now() when session started
  endsAt: number;          // Date.now() when current phase ends
  totalDurationMs: number; // total duration of current phase
  pomodoroRound: number;
  totalPomodoroRounds: number;
  focusDurationMs: number; // per-round focus duration
  completedSessions: number; // count of completed focus phases this run
  /**
   * The `endsAt` of the most recent phase that we've already recorded as
   * completed (i.e. bumped `completedSessions` and shown the alert for).
   * Idempotency guard for `checkCompletion`: if the user backgrounds the
   * app during the completion alert and returns to foreground, the next
   * `checkCompletion` would otherwise see `Date.now() >= endsAt` AGAIN,
   * increment again, and re-show the alert. We also use this to award
   * the leaves to the day the phase ENDED (not the day the user
   * acknowledged), so a session finishing at 11:55pm stays on day X
   * even if the user doesn't open the app until day X+1.
   */
  lastAcknowledgedEndsAt: number;
}

const EMPTY_SESSION: FocusSessionData = {
  isActive: false,
  mode: 'focus',
  phase: 'focus',
  startedAt: 0,
  endsAt: 0,
  totalDurationMs: 0,
  pomodoroRound: 1,
  totalPomodoroRounds: 4,
  focusDurationMs: 30 * 60 * 1000,
  completedSessions: 0,
  lastAcknowledgedEndsAt: 0,
};

/** Build the "YYYY-MM-DD" key for whatever LOCAL day this timestamp falls in. */
function dayKeyFor(ms: number): string {
  const d = new Date(ms);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export const FocusSession = {
  get(): FocusSessionData {
    const raw = storage.getString('focus.session');
    if (raw) {
      try {
        return JSON.parse(raw) as FocusSessionData;
      } catch {
        // fall through
      }
    }
    return {...EMPTY_SESSION};
  },

  save(session: FocusSessionData): void {
    storage.set('focus.session', JSON.stringify(session));
  },

  /** Start a new focus/pomodoro session. Persists immediately. */
  start(opts: {
    mode: 'focus' | 'pomodoro';
    durationMs: number;
    pomodoroRounds: number;
  }): FocusSessionData {
    const now = Date.now();
    const session: FocusSessionData = {
      isActive: true,
      mode: opts.mode,
      phase: 'focus',
      startedAt: now,
      endsAt: now + opts.durationMs,
      totalDurationMs: opts.durationMs,
      pomodoroRound: 1,
      totalPomodoroRounds: opts.pomodoroRounds,
      focusDurationMs: opts.durationMs,
      completedSessions: 0,
      lastAcknowledgedEndsAt: 0,
    };
    FocusSession.save(session);
    return session;
  },

  /**
   * Check if the current phase has ended (phone may have been locked).
   * Idempotent: only returns `justCompleted: true` once per phase end. If the
   * user backgrounds during the completion alert and re-foregrounds, this
   * returns `{justCompleted: false}` so we don't re-fire the alert or
   * double-count the leaves.
   */
  checkCompletion(): {session: FocusSessionData; justCompleted: boolean} {
    const session = FocusSession.get();
    if (!session.isActive) return {session, justCompleted: false};

    const phaseEnded = Date.now() >= session.endsAt;
    const alreadyAcknowledged = session.lastAcknowledgedEndsAt === session.endsAt;

    if (phaseEnded && !alreadyAcknowledged) {
      // First time we've seen this phase end — record it
      if (session.phase === 'focus') {
        session.completedSessions += 1;
      }
      session.lastAcknowledgedEndsAt = session.endsAt;
      FocusSession.save(session);
      return {session, justCompleted: true};
    }
    return {session, justCompleted: false};
  },

  /** Get remaining ms for current phase. */
  remainingMs(session: FocusSessionData): number {
    if (!session.isActive) return 0;
    return Math.max(0, session.endsAt - Date.now());
  },

  /** Advance to next pomodoro phase (focus→break or break→focus). */
  advancePomodoro(session: FocusSessionData, breakDurationMs: number): FocusSessionData {
    const now = Date.now();
    if (session.phase === 'focus') {
      // Move to break
      session.phase = 'break';
      session.endsAt = now + breakDurationMs;
      session.totalDurationMs = breakDurationMs;
    } else {
      // Move to next focus round
      session.pomodoroRound += 1;
      session.phase = 'focus';
      session.endsAt = now + session.focusDurationMs;
      session.totalDurationMs = session.focusDurationMs;
    }
    FocusSession.save(session);
    return session;
  },

  /** End session and return how many focus phases were completed. */
  end(): number {
    const session = FocusSession.get();
    const completed = session.completedSessions;
    FocusSession.save({...EMPTY_SESSION});
    return completed;
  },

  /** Get total completed focus sessions today (persisted separately). */
  getTodayCount(): number {
    const todayKey = dayKeyFor(Date.now());
    const raw = storage.getString('focus.todayDate');
    if (raw !== todayKey) {
      // New day — reset counter
      storage.set('focus.todayDate', todayKey);
      storage.set('focus.todayCount', 0);
      return 0;
    }
    return storage.getNumber('focus.todayCount') ?? 0;
  },

  /**
   * Increment today's completed session count.
   *
   * Pass `endedAtMs` to attribute the count to the day the phase actually
   * ENDED, not the day the user opened the app. Without this, a session
   * that finishes at 11:55pm but isn't acknowledged until the next morning
   * would (incorrectly) count toward the new day, and the previous day's
   * count would be reset to zero by the day-key check.
   */
  addCompleted(count: number = 1, endedAtMs?: number): number {
    const targetKey = dayKeyFor(endedAtMs ?? Date.now());
    const currentDate = storage.getString('focus.todayDate');

    if (currentDate !== targetKey) {
      // The stored counter is for a different day than the one we want to
      // attribute to. Two cases:
      //   (a) targetKey > currentDate (normal: it's a new day) → reset.
      //   (b) targetKey < currentDate (session ended on a past day, e.g.
      //       crossed midnight before the user reopened the app) → don't
      //       clobber today's counter; just attribute to that past day's
      //       per-day store and leave the live "today" counter alone.
      const todayKey = dayKeyFor(Date.now());

      if (targetKey === todayKey) {
        // Normal new-day rollover
        storage.set('focus.todayDate', targetKey);
        storage.set('focus.todayCount', count);
        return count;
      }

      // Late-arriving past-day completion: bump that day's bucket without
      // touching today's live counter. Stored as `focus.dayCount.<key>`.
      const pastKey = `focus.dayCount.${targetKey}`;
      const prev = storage.getNumber(pastKey) ?? 0;
      storage.set(pastKey, prev + count);
      // Return today's live count so callers showing "completed today"
      // don't see the past-day bump bleed in.
      return storage.getNumber('focus.todayCount') ?? 0;
    }

    const current = storage.getNumber('focus.todayCount') ?? 0;
    const newCount = current + count;
    storage.set('focus.todayCount', newCount);
    return newCount;
  },
};
