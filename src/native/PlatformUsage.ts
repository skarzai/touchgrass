import {NativeModules, Platform} from 'react-native';

const {UsageTracker, ScreenTimeManager} = NativeModules;

export interface UsageRecord {
  appId: string;
  appName: string;
  category: string;
  usageMs: number;
  openCount: number;
}

export interface DailyUsage {
  date: string;
  usageMs: number;
}

export interface AppLimitConfig {
  appId: string;
  appName: string;
  dailyLimitMs: number;
}

export interface FocusConfig {
  blockedAppIds: string[];
  durationMs: number;
}

export type PermissionStatus = 'granted' | 'denied' | 'not_determined' | 'unavailable';
export type AuthStatus = 'approved' | 'denied' | 'not_determined' | 'unavailable' | 'unknown';

/**
 * Monitor-based health signal. The DeviceActivityMonitor extension fires
 * `eventDidReachThreshold` as the user crosses fractions of their goal and
 * writes a 1-7 bucket index to shared UserDefaults. JS computes sun% from
 * the bucket. See ScreenTimeManager.startHealthMonitoring for the thresholds.
 *
 * bucket 0: nothing crossed yet (under 25% of goal)
 * bucket 1: crossed 25% of goal
 * bucket 2: crossed 50%
 * bucket 3: crossed 75%
 * bucket 4: crossed 100% (goal hit)
 * bucket 5: crossed 125%
 * bucket 6: crossed 150%
 * bucket 7: crossed 200% (way over)
 */
export interface HealthSignal {
  bucket: number;          // 0-7
  lastThresholdAt: number; // unix seconds of most recent threshold crossing (0 = none yet today)
  goalSeconds: number;     // the goal used when monitoring was armed
  monitoringActive: boolean;
  totalBuckets: number;    // 7 — for sun% math
}

export interface DebugState {
  reportViewCreatedAt: number;
  reportViewAttachedAt: number;
  periodReportViewCreatedAt: number;
  periodReportViewAttachedAt: number;
  extProcessStartedAt: number;
  makeConfigCalledAt: number;
  lastUsageUpdate: number;
  todayTotalSeconds: number;
  monitoringActive: boolean;
  blockedAppsCount: number;
  authStatus: string;
  appGroup: string;
  mainHasContainer: boolean;
  extensionFileExists: boolean;
  extensionFileContent: string;
  fileBackupTotalSeconds: number;
  fileBackupLastUpdate: number;
  // Fix A/B instrumentation
  makeconfigProofStatus: string;
  proofFileExists: boolean;
  lastReadSource: string;
  lastReadAt: number;
}

/**
 * Cross-platform usage tracking.
 *
 * iOS has two modes:
 * 1. Basic: Tracks time spent in OUR app via lifecycle events (UsageTracker)
 * 2. FamilyControls: Tracks ALL app usage via Screen Time API (ScreenTimeManager)
 *
 * When FamilyControls is authorized, we get real per-app data.
 * Otherwise, we fall back to estimated breakdowns from our own app's usage.
 */
export const PlatformUsage = {

  // ─── FamilyControls Authorization ──────────────────────────────────────────

  /**
   * Request Screen Time / FamilyControls authorization.
   * Shows Apple's system permission dialog.
   * Returns the authorization result.
   */
  async requestScreenTimeAuth(): Promise<AuthStatus> {
    if (Platform.OS === 'ios' && ScreenTimeManager) {
      // Don't catch - let errors bubble up with full details
      return await ScreenTimeManager.requestAuthorization();
    }
    return 'unavailable';
  },

  /**
   * Revoke FamilyControls authorization, then immediately request it again.
   * The fix for a known iOS issue where `authorizationStatus` returns
   * `.approved` but the OS has lost the binding between the grant and the
   * current extension binary (happens after rebuilds, cert changes, or
   * cross-build install on the same bundle ID). Re-binding requires a
   * full revoke → request round-trip.
   */
  async reauthorizeScreenTime(): Promise<AuthStatus> {
    if (Platform.OS === 'ios' && ScreenTimeManager) {
      return await ScreenTimeManager.reauthorize();
    }
    return 'unavailable';
  },

  /**
   * Check current Screen Time authorization status without prompting.
   */
  async getScreenTimeAuthStatus(): Promise<AuthStatus> {
    if (Platform.OS === 'ios' && ScreenTimeManager) {
      try {
        return await ScreenTimeManager.getAuthorizationStatus();
      } catch {
        return 'unavailable';
      }
    }
    return 'unavailable';
  },

  /**
   * Check if we have real Screen Time tracking available
   */
  async hasRealScreenTimeAccess(): Promise<boolean> {
    const status = await this.getScreenTimeAuthStatus();
    return status === 'approved';
  },

  // ─── Monitoring Control ────────────────────────────────────────────────────

  /**
   * Start daily activity monitoring.
   * Activates the DeviceActivityMonitor extension to track all app usage.
   */
  async startMonitoring(): Promise<boolean> {
    if (Platform.OS === 'ios' && ScreenTimeManager) {
      try {
        return await ScreenTimeManager.startDailyMonitoring();
      } catch {
        return false;
      }
    }
    return false;
  },

  /**
   * Stop all activity monitoring.
   */
  async stopMonitoring(): Promise<boolean> {
    if (Platform.OS === 'ios' && ScreenTimeManager) {
      try {
        return await ScreenTimeManager.stopMonitoring();
      } catch {
        return false;
      }
    }
    return false;
  },

  /**
   * Check if monitoring is currently active.
   */
  async isMonitoringActive(): Promise<boolean> {
    if (Platform.OS === 'ios' && ScreenTimeManager) {
      try {
        return await ScreenTimeManager.isMonitoringActive();
      } catch {
        return false;
      }
    }
    return false;
  },

  // ─── Usage Data ────────────────────────────────────────────────────────────

  /**
   * Get real total screen time for today in ms.
   *
   * IMPORTANT: If FamilyControls is authorized, we report EITHER the real
   * Screen Time number OR 0 — never our own-app foreground time. Falling
   * back to UsageTracker.getTodayUsageMs was silently corrupting the
   * Home screen's health calculation: a user who'd had the app open for
   * ~5 minutes got a ~300,000ms "total" that pegged their sunlight at
   * 100% even when their real screen time was hours over goal. A true
   * zero is the signal useBrainHealth.refresh()'s retry loop needs to
   * know it should poll the extension again.
   *
   * We only fall back to UsageTracker when the user is explicitly
   * unauthorized (e.g. denied FamilyControls) — then own-app time is
   * the best we have, and it's labelled as such in the UI.
   */
  async getTodayTotalMs(): Promise<number> {
    if (Platform.OS !== 'ios') return 0;

    // Screen Time path — the only one that reflects actual phone usage.
    if (ScreenTimeManager) {
      try {
        const status = await this.getScreenTimeAuthStatus();
        const realMs = await ScreenTimeManager.getTodayScreenTimeMs();
        if (realMs > 0) return realMs;
        // Authorized but extension hasn't populated shared state yet
        // (or UserDefaults cross-process sync is flaking). Return 0 so
        // the caller's retry loop kicks in rather than masking the gap
        // with misleading own-app-only foreground time.
        if (status === 'approved') return 0;
      } catch {
        // Fall through
      }
    }

    // Unauthorized fallback: own-app foreground time. This is NEVER the
    // real Screen Time, but it's all we can legally measure without
    // FamilyControls approval, and it's surfaced transparently.
    if (UsageTracker) {
      try {
        return await UsageTracker.getTodayUsageMs();
      } catch {
        return 0;
      }
    }

    return 0;
  },

  /**
   * Get number of times the app was opened today
   */
  async getSessionCount(): Promise<number> {
    if (Platform.OS === 'ios' && UsageTracker) {
      try {
        return await UsageTracker.getSessionCount();
      } catch {
        return 0;
      }
    }
    return 0;
  },

  /**
   * Get current session duration in ms
   */
  async getCurrentSessionMs(): Promise<number> {
    if (Platform.OS === 'ios' && UsageTracker) {
      try {
        return await UsageTracker.getCurrentSessionMs();
      } catch {
        return 0;
      }
    }
    return 0;
  },

  /**
   * Get weekly usage data (last 7 days)
   */
  async getWeeklyUsage(): Promise<DailyUsage[]> {
    if (Platform.OS === 'ios' && UsageTracker) {
      try {
        return await UsageTracker.getWeeklyUsage();
      } catch {
        return [];
      }
    }
    return [];
  },

  /**
   * Get per-app usage for today.
   * With FamilyControls authorized: returns REAL per-app data from Screen Time.
   * Without: returns an estimated breakdown (labelled as such at the call site).
   *
   * IMPORTANT: If FamilyControls IS authorized but no per-app data has made
   * it into shared UserDefaults yet (e.g. right after install, or before the
   * DeviceActivityReport extension has fired), we return []. Previously this
   * path fell through to the fake breakdown, which looked like real data on
   * the Home screen "Top Garden Pests" list. Now we'd rather show nothing
   * than show fabricated apps.
   */
  async getTodayUsage(): Promise<UsageRecord[]> {
    if (Platform.OS !== 'ios') return [];

    // Try real Screen Time data first
    if (ScreenTimeManager) {
      try {
        const hasAccess = await this.hasRealScreenTimeAccess();
        if (hasAccess) {
          const appUsages = await ScreenTimeManager.getAppUsages();
          if (appUsages && appUsages.length > 0) {
            return appUsages.map((app: any) => ({
              appId: app.bundleId || 'unknown',
              appName: app.name || 'Unknown App',
              category: app.category || 'Other',
              usageMs: app.durationMs || 0,
              openCount: app.pickups || 0,
            }));
          }
          // Authorized but no data yet — show an empty list. Do NOT
          // fabricate a "Social Media 35%, Entertainment 20%..." breakdown.
          return [];
        }
      } catch {
        // Fall through to estimated breakdown (unauthorized path)
      }
    }

    // Unauthorized fallback: estimated breakdown (used only when FamilyControls
    // is not approved at all — e.g. in the simulator or before the user grants
    // permission on first launch).
    const totalMs = await this.getTodayTotalMs();
    const sessions = await this.getSessionCount();
    if (totalMs === 0) return [];
    return getEstimatedBreakdown(totalMs, sessions);
  },

  async getTotalScreenTimeToday(): Promise<number> {
    return this.getTodayTotalMs();
  },

  /**
   * Get timestamp of last usage data update from extensions
   */
  async getLastUpdateTimestamp(): Promise<number> {
    if (Platform.OS === 'ios' && ScreenTimeManager) {
      try {
        return await ScreenTimeManager.getLastUpdateTimestamp();
      } catch {
        return 0;
      }
    }
    return 0;
  },

  /**
   * Request a refresh of usage data from the report extension
   */
  async refreshUsageData(): Promise<boolean> {
    if (Platform.OS === 'ios' && ScreenTimeManager) {
      try {
        return await ScreenTimeManager.refreshUsageData();
      } catch {
        return false;
      }
    }
    return false;
  },

  /**
   * Present a full-screen modal hosting Apple's DeviceActivityReport view.
   * Rendering it at real size is what actually triggers the
   * DeviceActivityReportExtension to populate shared UserDefaults —
   * the hidden-view trick at the app root isn't reliable on its own.
   * Modal auto-dismisses after a few seconds. Resolves with the latest
   * totals read from the shared store.
   */
  async presentUsageReport(): Promise<{todayTotalSeconds: number; lastUsageUpdate: number} | null> {
    if (Platform.OS === 'ios' && ScreenTimeManager) {
      try {
        return await ScreenTimeManager.presentUsageReport();
      } catch {
        return null;
      }
    }
    return null;
  },

  /**
   * Push the user's daily screen-time goal (in ms) into shared
   * UserDefaults so the DeviceActivityReport extension can draw a goal
   * band on the chart and compute the "under goal" ring. Call this
   * whenever Settings.setDailyGoalMs changes, and also at app startup
   * (so a fresh install propagates the default).
   */
  async setDailyGoalMs(goalMs: number): Promise<void> {
    if (Platform.OS === 'ios' && ScreenTimeManager) {
      try {
        await ScreenTimeManager.setDailyGoalSeconds(goalMs / 1000);
      } catch {
        // Non-fatal — extension falls back to its hardcoded default.
      }
    }
  },

  /**
   * Present Apple's FamilyActivityPicker so the user can select apps /
   * categories. Resolves with the selection count once the user taps
   * Done. Users who Cancel get `appCount: 0`.
   *
   * For accurate Monitor-bucket health tracking, the user should select
   * ENTIRE CATEGORIES (tapping a category tile once) rather than
   * drilling into a single app. Our wrapper view renders guidance to
   * that effect above the picker.
   */
  async showAppPicker(): Promise<{appCount: number} | null> {
    if (Platform.OS === 'ios' && ScreenTimeManager) {
      try {
        return await ScreenTimeManager.showAppPicker();
      } catch {
        return null;
      }
    }
    return null;
  },

  /**
   * Read the current selection's breakdown. Use this at launch to detect
   * a "thin" selection — e.g. `{appTokens: 1, categoryTokens: 0}` means
   * the user picked a single app, which caps the Monitor-bucket signal
   * at that app's usage and makes health % stay high on heavy days.
   */
  async getSelectedAppCount(): Promise<{
    appTokens: number;
    categoryTokens: number;
    webDomainTokens: number;
    total: number;
  }> {
    if (Platform.OS === 'ios' && ScreenTimeManager) {
      try {
        return await ScreenTimeManager.getSelectedAppCount();
      } catch {
        // Fall through to zero
      }
    }
    return {appTokens: 0, categoryTokens: 0, webDomainTokens: 0, total: 0};
  },

  /**
   * Arm the Monitor-based health signal. Must be called after the user has
   * picked apps via showAppPicker — iOS needs an ApplicationToken set to
   * measure usage against. Safe to re-call on goal changes (it replaces
   * the existing events cleanly).
   *
   * Throws if no apps are selected. Caller should prompt the user to pick
   * apps in that case.
   */
  async startHealthMonitoring(goalMs: number): Promise<boolean> {
    if (Platform.OS === 'ios' && ScreenTimeManager) {
      try {
        const res = await ScreenTimeManager.startHealthMonitoring(
          Math.max(60, Math.round(goalMs / 1000)),
        );
        return !!res?.monitoring;
      } catch {
        return false;
      }
    }
    return false;
  },

  /**
   * Read the current health signal. Returns null if unavailable (non-iOS
   * or the native method errored). `bucket` is 0 until the first
   * threshold of the day fires.
   */
  async getHealthSignal(): Promise<HealthSignal | null> {
    if (Platform.OS === 'ios' && ScreenTimeManager) {
      try {
        return await ScreenTimeManager.getHealthSignal();
      } catch {
        return null;
      }
    }
    return null;
  },

  /**
   * Diagnostic: returns shared-UserDefaults state so the UI can show a
   * debug panel. Useful for figuring out whether the DeviceActivityReport
   * extension is firing at all.
   */
  async getDebugState(): Promise<DebugState | null> {
    if (Platform.OS === 'ios' && ScreenTimeManager) {
      try {
        return await ScreenTimeManager.getDebugState();
      } catch {
        return null;
      }
    }
    return null;
  },

  // ─── Legacy permission methods (kept for compatibility) ────────────────────

  async requestPermissions(): Promise<PermissionStatus> {
    const status = await this.getScreenTimeAuthStatus();
    if (status === 'not_determined') {
      const result = await this.requestScreenTimeAuth();
      return result === 'approved' ? 'granted' : 'denied';
    }
    return status === 'approved' ? 'granted' : status === 'denied' ? 'denied' : 'not_determined';
  },

  async checkPermissions(): Promise<PermissionStatus> {
    const status = await this.getScreenTimeAuthStatus();
    return status === 'approved' ? 'granted' : status === 'denied' ? 'denied' : 'not_determined';
  },

  async setAppLimits(_limits: AppLimitConfig[]): Promise<void> {
    // TODO: Implement via ManagedSettings when FamilyControls is approved
  },

  async removeAppLimit(_appId: string): Promise<void> {
    // TODO: Implement via ManagedSettings
  },

  async startFocusSession(_config: FocusConfig): Promise<void> {
    // TODO: Implement via DeviceActivityCenter with event thresholds
  },

  async endFocusSession(): Promise<void> {
    // TODO: Implement
  },
};

/**
 * Estimate per-app breakdown from total usage.
 * Used as fallback when FamilyControls is not authorized.
 * Shown transparently to users as an estimate.
 */
function getEstimatedBreakdown(totalMs: number, sessions: number): UsageRecord[] {
  const breakdown = [
    {appId: 'social', appName: 'Social Media', category: 'Social', fraction: 0.35, openFraction: 0.30},
    {appId: 'entertainment', appName: 'Entertainment', category: 'Entertainment', fraction: 0.20, openFraction: 0.15},
    {appId: 'messaging', appName: 'Messaging', category: 'Communication', fraction: 0.18, openFraction: 0.25},
    {appId: 'browsing', appName: 'Web Browsing', category: 'Productivity', fraction: 0.12, openFraction: 0.15},
    {appId: 'other', appName: 'Other Apps', category: 'Other', fraction: 0.15, openFraction: 0.15},
  ];

  return breakdown
    .map(b => ({
      appId: b.appId,
      appName: b.appName,
      category: b.category,
      usageMs: Math.round(totalMs * b.fraction),
      openCount: Math.max(1, Math.round(sessions * b.openFraction)),
    }))
    .filter(r => r.usageMs > 0);
}
