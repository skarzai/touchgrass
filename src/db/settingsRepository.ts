import {createMMKV} from 'react-native-mmkv';
import {PlatformUsage} from '../native/PlatformUsage';

const storage = createMMKV({id: 'touchgrass-settings'});

// Default daily goal: 2 hours
const DEFAULT_GOAL_MS = 2 * 60 * 60 * 1000;

export {storage as settingsStorage};

export const Settings = {
  // Onboarding
  isOnboardingComplete(): boolean {
    return storage.getBoolean('onboarding.completed') ?? false;
  },
  setOnboardingComplete(value: boolean): void {
    storage.set('onboarding.completed', value);
  },

  // Tracks whether we've already nudged the user about a thin
  // FamilyActivity selection (e.g. picked only 1 app). Without this
  // latch, App.tsx would re-prompt every cold launch even after the
  // user explicitly chose to keep a narrow selection.
  hasDismissedThinSelectionNudge(): boolean {
    return storage.getBoolean('picker.thinNudgeDismissed') ?? false;
  },
  setThinSelectionNudgeDismissed(value: boolean): void {
    storage.set('picker.thinNudgeDismissed', value);
  },

  // Daily goal
  getDailyGoalMs(): number {
    return storage.getNumber('dailyGoal.ms') ?? DEFAULT_GOAL_MS;
  },
  setDailyGoalMs(ms: number): void {
    storage.set('dailyGoal.ms', ms);
    // Mirror into shared UserDefaults so the DeviceActivityReport
    // extension sees the new goal and draws the right goal band/ring.
    PlatformUsage.setDailyGoalMs(ms);
    // Re-arm the Monitor-based health signal with the new goal so the
    // 7 threshold events (0.25×/0.5×/.../2.0× of goal) recalculate. Silent
    // no-op if the user hasn't picked apps yet via the Protect screen —
    // AppLimitsScreen.handleOpenPicker re-arms it as soon as they do.
    PlatformUsage.startHealthMonitoring(ms);
  },

  // Notifications
  isLimitWarningEnabled(): boolean {
    return storage.getBoolean('notifications.limitWarning') ?? true;
  },
  setLimitWarningEnabled(value: boolean): void {
    storage.set('notifications.limitWarning', value);
  },

  isDailyReportEnabled(): boolean {
    return storage.getBoolean('notifications.dailyReport') ?? true;
  },
  setDailyReportEnabled(value: boolean): void {
    storage.set('notifications.dailyReport', value);
  },

  // Reminders
  isUsageWarningsEnabled(): boolean {
    return storage.getBoolean('reminders.usageWarnings') ?? true;
  },
  setUsageWarningsEnabled(value: boolean): void {
    storage.set('reminders.usageWarnings', value);
  },

  isPeriodicCheckInsEnabled(): boolean {
    return storage.getBoolean('reminders.periodicCheckIns') ?? true;
  },
  setPeriodicCheckInsEnabled(value: boolean): void {
    storage.set('reminders.periodicCheckIns', value);
  },

  isDailyNudgesEnabled(): boolean {
    return storage.getBoolean('reminders.dailyNudges') ?? true;
  },
  setDailyNudgesEnabled(value: boolean): void {
    storage.set('reminders.dailyNudges', value);
  },

  // Theme
  getThemeMode(): 'dark' | 'light' | 'system' {
    return (storage.getString('theme.mode') as 'dark' | 'light' | 'system') ?? 'dark';
  },
  setThemeMode(mode: 'dark' | 'light' | 'system'): void {
    storage.set('theme.mode', mode);
  },
  getThemeId(): string {
    return storage.getString('theme.id') ?? 'forest_dark';
  },
  setThemeId(id: string): void {
    storage.set('theme.id', id);
  },

  // Cached brain health score (for instant display before DB loads)
  getCachedHealthScore(): number {
    return storage.getNumber('avatar.lastHealthScore') ?? 1.0;
  },
  setCachedHealthScore(score: number): void {
    storage.set('avatar.lastHealthScore', score);
  },

  // ─── Avatar Accessories ─────────────────────────────────────────
  getEquippedAccessories(): Record<string, string | null> {
    // Always merge with defaults so that:
    //   1. Old saves written before the `effect` slot existed still
    //      surface a defined `effect: null` to consumers.
    //   2. Future slots added to the schema get a safe default for
    //      installs that haven't been re-saved yet.
    const defaults: Record<string, string | null> = {
      hat: null,
      face: null,
      neck: null,
      effect: null,
    };
    const raw = storage.getString('avatar.equipped');
    if (!raw) return defaults;
    try {
      const parsed = JSON.parse(raw) as Record<string, string | null>;
      return {...defaults, ...parsed};
    } catch {
      return defaults;
    }
  },
  setEquippedAccessory(slot: string, accessoryId: string | null): void {
    const current = Settings.getEquippedAccessories();
    current[slot] = accessoryId;
    storage.set('avatar.equipped', JSON.stringify(current));
  },
  clearEquippedSlot(slot: string): void {
    Settings.setEquippedAccessory(slot, null);
  },

  // ─── Milestone Counters (for unlocking accessories) ─────────────
  getFocusSessionsCompleted(): number {
    return storage.getNumber('milestones.focusSessions') ?? 0;
  },
  incrementFocusSessions(): void {
    const current = Settings.getFocusSessionsCompleted();
    storage.set('milestones.focusSessions', current + 1);
  },
  getExamSessionsCompleted(): number {
    return storage.getNumber('milestones.examSessions') ?? 0;
  },
  incrementExamSessions(): void {
    const current = Settings.getExamSessionsCompleted();
    storage.set('milestones.examSessions', current + 1);
  },

  // ─── Onboarding Answers ─────────────────────────────────────────
  setOnboardingGoals(goals: string[]): void {
    storage.set('onboarding.goals', JSON.stringify(goals));
  },
  getOnboardingGoals(): string[] {
    const raw = storage.getString('onboarding.goals');
    return raw ? JSON.parse(raw) : [];
  },
  getOnboardingEffects(): string[] {
    const raw = storage.getString('onboarding.effects');
    return raw ? JSON.parse(raw) : [];
  },
  setOnboardingEffects(effects: string[]): void {
    storage.set('onboarding.effects', JSON.stringify(effects));
  },
  setOnboardingTriedBefore(value: string): void {
    storage.set('onboarding.triedBefore', value);
  },
  setOnboardingAge(value: string): void {
    storage.set('onboarding.age', value);
  },
  getOnboardingAge(): string {
    return storage.getString('onboarding.age') ?? '18-24';
  },
  setOnboardingScreenTime(hours: number): void {
    storage.set('onboarding.screenTimeHours', hours);
  },
  getOnboardingScreenTime(): number {
    return storage.getNumber('onboarding.screenTimeHours') ?? 4;
  },
  setOnboardingProfile(profile: string): void {
    storage.set('onboarding.profile', profile);
  },
  getOnboardingProfile(): string {
    return storage.getString('onboarding.profile') ?? '';
  },

  // ─── Sproutly Name ──────────────────────────────────────────────
  getSproutlyName(): string {
    return storage.getString('sproutly.name') ?? 'Sproutly';
  },
  setSproutlyName(name: string): void {
    storage.set('sproutly.name', name);
  },

  // ─── Tutorial ───────────────────────────────────────────────────
  isTutorialCompleted(): boolean {
    return storage.getBoolean('tutorial.completed') ?? false;
  },
  setTutorialCompleted(value: boolean): void {
    storage.set('tutorial.completed', value);
  },

  // ─── Pro Status ─────────────────────────────────────────────────
  isPro(): boolean {
    return storage.getBoolean('purchase.pro') ?? false;
  },
  setPro(value: boolean): void {
    storage.set('purchase.pro', value);
  },

  // ─── Onboarding Baseline ────────────────────────────────────────
  // Snapshot of today's Screen Time at the moment the user completed
  // onboarding. useBrainHealth subtracts this from the raw usage so
  // Sproutly's day-1 health reflects the user's life AFTER joining,
  // not the 10h they'd already burned before downloading the app.
  // Matches the category pattern (Jomo / Roots / Opal / ScreenZen /
  // One Sec / Apple Screen Time's 7-day grace): pre-install usage is
  // context, not a penalty on the reward object.
  getOnboardingBaseline(): {
    dateISO: string;
    usageMs: number;
    completedAtMs: number;
  } | null {
    const raw = storage.getString('onboarding.baseline');
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        typeof parsed.dateISO === 'string' &&
        typeof parsed.usageMs === 'number' &&
        typeof parsed.completedAtMs === 'number'
      ) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  },
  setOnboardingBaseline(usageMs: number): void {
    const dateISO = new Date().toISOString().slice(0, 10);
    storage.set(
      'onboarding.baseline',
      JSON.stringify({
        dateISO,
        usageMs: Math.max(0, Math.round(usageMs)),
        completedAtMs: Date.now(),
      }),
    );
  },
  clearOnboardingBaseline(): void {
    storage.remove('onboarding.baseline');
  },
};
