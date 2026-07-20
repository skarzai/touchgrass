import {NativeModules, Platform} from 'react-native';

const {LiveActivityManager} = NativeModules;

/**
 * Thin wrapper around the iOS ActivityKit Live Activity that displays
 * the current Zen / Pomodoro phase on the lock screen and Dynamic Island.
 *
 * Failure modes are SILENT by design: if Live Activities aren't supported
 * (Android, simulator pre-iOS 16.1, user disabled them in Settings →
 * TouchGrass → Live Activities), every method below resolves to a
 * no-op result. The in-app timer doesn't depend on this — it's purely
 * a homescreen convenience layer. Don't surface errors from here as
 * dialogs.
 */
export interface StartFocusActivityParams {
  mode: 'focus' | 'pomodoro';
  phase: 'focus' | 'break';
  endsAtMs: number;          // Date.now()-style ms
  phaseStartedAtMs: number;  // Date.now()-style ms
  pomodoroRound: number;
  totalPomodoroRounds: number;
}

export interface UpdateFocusActivityParams {
  phase?: 'focus' | 'break' | 'done';
  mode?: 'focus' | 'pomodoro';
  endsAtMs?: number;
  phaseStartedAtMs?: number;
  pomodoroRound?: number;
  totalPomodoroRounds?: number;
}

export interface StartResult {
  started: boolean;
  id?: string;
  reason?: 'disabled' | 'unsupported';
}

export const LiveActivity = {
  /**
   * Returns whether the user has Live Activities enabled at the system
   * level. Useful if you want to show a "want a lock-screen timer? turn
   * on Live Activities" hint, but NOT required to call before start —
   * start() handles disabled cleanly.
   */
  async isAvailable(): Promise<boolean> {
    if (Platform.OS !== 'ios' || !LiveActivityManager) return false;
    try {
      return await LiveActivityManager.areActivitiesEnabled();
    } catch {
      return false;
    }
  },

  /**
   * Begin a Live Activity for the just-started focus session. Safe to
   * call without checking availability first; non-iOS / unsupported
   * resolve cleanly with `started: false`.
   */
  async start(params: StartFocusActivityParams): Promise<StartResult> {
    if (Platform.OS !== 'ios' || !LiveActivityManager) {
      return {started: false, reason: 'unsupported'};
    }
    try {
      const result = await LiveActivityManager.startFocusActivity({
        mode: params.mode,
        phase: params.phase,
        endsAtMs: params.endsAtMs,
        phaseStartedAtMs: params.phaseStartedAtMs,
        pomodoroRound: params.pomodoroRound,
        totalPomodoroRounds: params.totalPomodoroRounds,
      });
      return result as StartResult;
    } catch {
      // Don't surface — see file header.
      return {started: false, reason: 'unsupported'};
    }
  },

  /**
   * Push a new ContentState into the running activity. Only call this
   * on actual phase transitions — between transitions the SwiftUI side
   * is using `Text(timerInterval:)` and ticking the countdown locally,
   * so per-second updates from JS would only burn the ActivityKit
   * update budget without changing what the user sees.
   */
  async update(params: UpdateFocusActivityParams): Promise<boolean> {
    if (Platform.OS !== 'ios' || !LiveActivityManager) return false;
    try {
      const result = await LiveActivityManager.updateFocusActivity(params);
      return !!result?.updated;
    } catch {
      return false;
    }
  },

  /**
   * End the activity. Use `.immediate` dismissal so the lock-screen
   * pill disappears right away — the default 4-hour grace window would
   * leave a "session over" tile sitting on the lock screen all evening.
   */
  async end(): Promise<boolean> {
    if (Platform.OS !== 'ios' || !LiveActivityManager) return false;
    try {
      const result = await LiveActivityManager.endFocusActivity();
      return !!result?.ended;
    } catch {
      return false;
    }
  },
};
