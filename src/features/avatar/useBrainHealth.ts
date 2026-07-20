import {useState, useEffect, useCallback, useRef} from 'react';
import {AppState} from 'react-native';
import {getTotalUsageForDate} from '../../db/usageRepository';
import {Settings, settingsStorage} from '../../db/settingsRepository';
import {getDB} from '../../db/database';
import {todayISO, daysAgoISO} from '../../shared/utils/time';
import type {BrainState} from '../../db/models';
import {brainStateFromScore} from '../../db/models';
import {PlatformUsage} from '../../native/PlatformUsage';

interface BrainHealthData {
  healthScore: number;
  brainState: BrainState;
  todayUsageMs: number;
  goalMs: number;
  streakDays: number;
  /**
   * False until refresh() has pulled at least one real reading from the
   * native Screen Time extension (or confirmed unauthorized). Useful for
   * UI that wants to suppress a stale cached number flashing on screen
   * before the fresh value arrives.
   */
  isLoaded: boolean;
  refresh: () => void;
}

function computeStreak(): number {
  const db = getDB();
  let streak = 0;

  for (let i = 1; i <= 30; i++) {
    const date = daysAgoISO(i);
    const result = db.executeSync(
      'SELECT health_score FROM brain_health WHERE date = ?',
      [date],
    );
    const score = result.rows?.[0]?.health_score as number | undefined;
    if (score !== undefined && score >= 0.5) {
      streak++;
    } else {
      break;
    }
  }

  return streak;
}

function computeHealthScore(usageMs: number, goalMs: number, streak: number): number {
  if (goalMs <= 0) return 1.0;

  // Base score: 1.0 at 0 usage, 0.5 at goal, 0.0 at 2x goal
  const baseScore = 1.0 - usageMs / (goalMs * 2);

  // Streak multiplier rewards consistency
  let streakMultiplier = 1.0;
  if (streak >= 7) streakMultiplier = 1.15;
  else if (streak >= 4) streakMultiplier = 1.1;
  else if (streak >= 1) streakMultiplier = 1.05;

  return Math.max(0, Math.min(1.0, baseScore * streakMultiplier));
}

/**
 * Read today's last-known usage total from the brain_health cache.
 * We ONLY use brain_health (what useBrainHealth itself last persisted)
 * and NEVER fall back to the aggregated usage_daily sum — the latter is
 * own-app foreground time from UsageTracker, not real Screen Time, so
 * seeding from it would flash a misleadingly-high health score on cold
 * launch ("96% Thriving!") only to crater to the real value a second
 * later when the extension finishes writing fresh data. Returning 0
 * + showing a loading state in the UI is strictly better than flashing
 * wrong data.
 */
const BRAIN_HEALTH_LAST_WRITE_DATE_KEY = 'brainHealth.lastWriteDate';

function initialTodayUsageMs(): number {
  try {
    const today = todayISO();
    // Only trust the cached row if we wrote it TODAY. The monotonic
    // clamp in refresh() has no date awareness — if the app was awake
    // across midnight, it will have carried yesterday's usage forward
    // and written it under today's date in brain_health (a corrupted
    // row that, without this guard, would seed `todayUsageMs` with
    // 10h+ and lock Sproutly at 0% permanently). The sidechannel
    // MMKV key is updated alongside every successful brain_health
    // write so we can detect the midnight-carryover case and return
    // 0 instead — a brief 100% flash before refresh() corrects to the
    // real value is strictly better than a persistent wilting Sproutly.
    const lastWriteDate = settingsStorage.getString(
      BRAIN_HEALTH_LAST_WRITE_DATE_KEY,
    );
    if (lastWriteDate !== today) return 0;
    const db = getDB();
    const result = db.executeSync(
      'SELECT total_usage_ms FROM brain_health WHERE date = ?',
      [today],
    );
    const cached = result.rows?.[0]?.total_usage_ms as number | undefined;
    if (cached !== undefined && cached > 0) return cached;
  } catch {
    // Fall through to zero
  }
  return 0;
}

export function useBrainHealth(): BrainHealthData {
  // Seed from DB so a warm start doesn't flash 100% health while the
  // native DeviceActivityReport extension is still spinning up and
  // `today_total_seconds` in shared UserDefaults is still 0.
  const [todayUsageMs, setTodayUsageMs] = useState(initialTodayUsageMs);
  // Same idea for streak — computeStreak reads yesterday-and-earlier
  // rows so it's stable across refresh cycles. Initializing from 0 and
  // then setting to the real value on refresh would briefly stomp the
  // brain_health row's streak_days with 0 before correcting it.
  const [streakDays, setStreakDays] = useState(() => {
    try {
      return computeStreak();
    } catch {
      return 0;
    }
  });
  // goalMs is state (not a sync read on every render) so that changing
  // the daily goal in MaintainScreen propagates to Home immediately —
  // before the fix, this hook re-read the value on each render but
  // nothing triggered a re-render after the user changed it, so the
  // health % stayed pinned to the OLD goal until something else nudged
  // a re-render (foreground sync, focus change, etc).
  //
  // We subscribe to MMKV value-change events on the settings store and
  // pull the new goal whenever `dailyGoal.ms` is updated anywhere in
  // the app. The listener fires synchronously on the writer side, so
  // the next render of HomeScreen sees the new goalMs and recomputes
  // healthScore in the same frame.
  const [goalMs, setGoalMs] = useState(() => Settings.getDailyGoalMs());
  useEffect(() => {
    const sub = settingsStorage.addOnValueChangedListener(key => {
      if (key === 'dailyGoal.ms') {
        setGoalMs(Settings.getDailyGoalMs());
      }
    });
    return () => sub.remove();
  }, []);
  // Once we get a non-zero reading from native we know the extension has
  // woken up. After that, subsequent 0-reads (which can happen when
  // UserDefaults cross-process sync flakes for a moment) should NOT
  // overwrite good data back to 0.
  const hasRealDataRef = useRef(false);
  // Mirror of hasRealDataRef as state so consumers can re-render when
  // the first real value lands and UI can reveal the health %.
  const [isLoaded, setIsLoaded] = useState(false);
  // The date the current todayUsageMs state represents. Initialized to
  // today on mount. If a refresh runs and finds the date has rolled
  // over (midnight passed), we MUST reset state — otherwise the
  // monotonic clamp below will keep yesterday's 10h+ value rather
  // than accepting today's legitimately-smaller reading.
  const lastKnownDateRef = useRef<string>(todayISO());
  // Gate for the monotonic clamp. On the FIRST refresh of any session
  // the seed in todayUsageMs comes from the brain_health DB cache,
  // which we can't fully trust (the guard in initialTodayUsageMs helps
  // but edge cases exist). Skipping the clamp once lets the first
  // live reading overwrite the seed cleanly — clamp re-engages from
  // then on to resist extension-flake 0-reads mid-session.
  const hasFirstRefreshedRef = useRef(false);

  const refresh = useCallback(async () => {
    // Day-boundary reset. If the date has changed since the last state
    // we wrote, our accumulated todayUsageMs is yesterday's — the
    // monotonic clamp would silently block today's smaller reading.
    // Wipe any brain_health row that was corrupted by yesterday's
    // clamp carrying across midnight, then let the fresh refresh path
    // re-seed normally.
    const currentDate = todayISO();
    if (currentDate !== lastKnownDateRef.current) {
      lastKnownDateRef.current = currentDate;
      hasRealDataRef.current = false;
      hasFirstRefreshedRef.current = false;
      setTodayUsageMs(0);
      setIsLoaded(false);
      try {
        const db = getDB();
        db.executeSync('DELETE FROM brain_health WHERE date = ?', [
          currentDate,
        ]);
      } catch {
        // Non-fatal — the sidechannel date key in initialTodayUsageMs
        // will still cause the corrupt row to be ignored next cold launch.
      }
      settingsStorage.remove(BRAIN_HEALTH_LAST_WRITE_DATE_KEY);
    }


    // Get real usage from native module. The DeviceActivityReport
    // extension is lazy — on a cold launch it may not have populated
    // shared UserDefaults yet, which would mean `nativeUsage === 0`
    // even when the user has hours of screen time.
    //
    // Even more subtly: when the caller just triggered a PeriodReportView
    // remount (via focus), iOS launches the extension in a separate
    // process and the write lands 1-2s LATER. Our first read might return
    // a stale small value from an older render (say 2.3h when reality is
    // 9h). Reading once and short-circuiting on the first non-zero leaves
    // health pinned at that stale value until the next 30s interval tick.
    //
    // Fix: take MULTIPLE reads with delays and use the MAX. Usage only
    // grows within a day, so a larger read is always fresher and more
    // correct. We also keep polling when the first read is 0 (cold
    // start).
    let nativeUsage = await PlatformUsage.getTodayTotalMs();
    // The DeviceActivityReport extension can take up to ~4s to write fresh
    // data to shared UserDefaults after a remount — especially on cold
    // launch. Poll with a wider window, taking MAX since usage is monotonic.
    const delays = nativeUsage === 0 ? [500, 1000, 2000, 4000] : [750, 1500, 3000];
    for (const delay of delays) {
      await new Promise<void>(r => setTimeout(() => r(), delay));
      const fresh = await PlatformUsage.getTodayTotalMs();
      if (fresh > nativeUsage) nativeUsage = fresh;
      // Stop only if two consecutive reads agree AND we've given the
      // extension at least 2s to deliver a fresh number. Without the 2s
      // floor, a stale 3h value reads twice quickly and we bail before
      // the real 9h write lands.
      if (nativeUsage > 0 && fresh <= nativeUsage && delay >= 2000) break;
    }

    // Monitor-based fallback. The Report extension's cross-process sync
    // has historically been flaky on iOS 26 — when it fails, nativeUsage
    // stays pinned at 0 even though the user has hours on their phone.
    // The DeviceActivityMonitor extension fires `eventDidReachThreshold`
    // independently, written to shared UserDefaults by a different code
    // path that iOS handles more reliably. Each bucket represents a
    // fraction-of-goal threshold the user has crossed today, so we can
    // derive a lower-bound usage from the bucket index. We take the max
    // of that and nativeUsage so the signal comes up even when the Report
    // extension has given up.
    const signal = await PlatformUsage.getHealthSignal();
    let bucketUsage = 0;
    if (signal && signal.bucket > 0 && signal.goalSeconds > 0) {
      // Bucket N crossed means usage ≥ fraction[N-1] * goal
      const fractions = [0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 2.0];
      const idx = Math.min(signal.bucket - 1, fractions.length - 1);
      bucketUsage = fractions[idx] * signal.goalSeconds * 1000;
    }

    // Also check DB (for any historical data)
    const todayStr = todayISO();
    const dbUsage = getTotalUsageForDate(todayStr);
    // Use whichever is largest — they're all lower bounds on real usage.
    const best = Math.max(nativeUsage, bucketUsage, dbUsage);

    // Pre-onboarding usage doesn't count toward day-1 health. When the
    // user finishes onboarding, FreshStartScreen writes a snapshot of
    // today's Screen Time total into `onboarding.baseline`. Here we
    // subtract it so health reflects only usage that happened AFTER
    // the user joined — a new user who onboards at 8pm with 10h of
    // existing Screen Time sees Sproutly at 100%, not dying. The
    // baseline's `dateISO` guards against carrying it into tomorrow.
    // Category pattern (Jomo / Roots / Opal / ScreenZen / One Sec /
    // Apple's 7-day grace): legacy usage is context, not a penalty.
    const baseline = Settings.getOnboardingBaseline();
    const baselineMs =
      baseline && baseline.dateISO === todayStr ? baseline.usageMs : 0;
    // Clamp at 0 so a slightly-stale baseline (e.g. the extension
    // caught up after we snapshotted) can never force todayUsageMs
    // negative and explode the health formula.
    const effective = Math.max(0, best - baselineMs);

    if (best > 0) {
      hasRealDataRef.current = true;
      setIsLoaded(true);
      // First refresh of the session: bypass the monotonic clamp. The
      // seed value in todayUsageMs came from brain_health DB, which
      // could be stale from a midnight-carryover (see initialTodayUsageMs
      // comment). Accepting the live reading here lets us CORRECT a
      // stale-high seed — otherwise the clamp would block the fix.
      // Steady-state (second refresh onward): apply the monotonic clamp
      // so a flake 0-read from the extension can't regress good data.
      if (!hasFirstRefreshedRef.current) {
        hasFirstRefreshedRef.current = true;
        setTodayUsageMs(effective);
      } else {
        // Monotonic update: usage only grows within a day. If a previous
        // refresh already saw 9h36 but the extension's next cross-process
        // sync happens to return a stale 3h snapshot, we MUST NOT regress
        // — that's how users end up with 39% health on a 9h+ day. The
        // subtraction is applied BEFORE the monotonic clamp so the clamp
        // operates in post-baseline space (consistent across a session).
        setTodayUsageMs(prev => (effective > prev ? effective : prev));
      }
    } else if (!hasRealDataRef.current) {
      // Cold start, no data in any source yet. Mark loaded so the UI
      // stops showing the spinner — but leave todayUsageMs at 0 which
      // will compute as 100% health (accurate for "zero usage today").
      setIsLoaded(true);
    }
    setStreakDays(computeStreak());
  }, []);

  // Refresh on mount and when app comes back to foreground
  const appStateRef = useRef(AppState.currentState);
  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', nextState => {
      if (appStateRef.current.match(/inactive|background/) && nextState === 'active') {
        refresh();
      }
      appStateRef.current = nextState;
    });
    // Also refresh every 30 seconds while app is open
    const interval = setInterval(refresh, 30000);
    return () => {
      sub.remove();
      clearInterval(interval);
    };
  }, [refresh]);

  const healthScore = computeHealthScore(todayUsageMs, goalMs, streakDays);
  const brainState = brainStateFromScore(healthScore);

  // Cache for instant display on next launch
  Settings.setCachedHealthScore(healthScore);

  // Persist today's health snapshot. We skip writes while todayUsageMs
  // is still 0 AND we've never had a real reading this session — no point
  // stomping a good cached value with a placeholder zero just because
  // the native extension hasn't warmed up yet.
  useEffect(() => {
    if (todayUsageMs === 0 && !hasRealDataRef.current) return;
    const today = todayISO();
    const db = getDB();
    db.executeSync(
      `INSERT INTO brain_health (date, health_score, total_usage_ms, goal_ms, streak_days)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(date) DO UPDATE SET
         health_score = excluded.health_score,
         total_usage_ms = excluded.total_usage_ms,
         streak_days = excluded.streak_days`,
      [today, healthScore, todayUsageMs, goalMs, streakDays],
    );
    // Sidechannel: record the date we wrote this row for so that on
    // next cold launch, initialTodayUsageMs can detect a midnight-
    // carryover (date key ≠ today) and refuse to seed from a possibly
    // corrupt row. See the long comment in initialTodayUsageMs.
    settingsStorage.set(BRAIN_HEALTH_LAST_WRITE_DATE_KEY, today);
  }, [healthScore, todayUsageMs, goalMs, streakDays]);

  return {
    healthScore,
    brainState,
    todayUsageMs,
    goalMs,
    streakDays,
    isLoaded,
    refresh,
  };
}
