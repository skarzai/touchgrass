import React, {useEffect} from 'react';
import {StatusBar, AppState, Alert} from 'react-native';
import notifee from '@notifee/react-native';
import BootSplash from 'react-native-bootsplash';
import {RootNavigator} from './navigation/RootNavigator';
import {getDB} from '../db/database';
import {
  setupNotificationChannel,
  scheduleMotivationalNudges,
  scheduleGardenReminders,
  sendScreenTimeCheckIn,
} from '../features/notifications/notificationService';
import {Settings} from '../db/settingsRepository';
import {PlatformUsage} from '../native/PlatformUsage';
import {runDemoSeedIfNeeded} from '../dev/demoSeed';

// Run seeder at module load so Settings flags are in place BEFORE
// RootNavigator's initial useState / useEffect reads them.
// Need DB ready for upsertUsage, so ensure it too.
getDB();
runDemoSeedIfNeeded();

export default function App() {
  useEffect(() => {
    // Initialize database on app start
    getDB();

    // Push the current daily goal into shared UserDefaults so the
    // DeviceActivityReport extension can draw the goal band + ring. Done
    // once at startup in addition to on-change (settingsRepository.ts).
    PlatformUsage.setDailyGoalMs(Settings.getDailyGoalMs());

    // Arm the Monitor-based health signal every launch so iOS re-schedules
    // today's 7 fractional-goal threshold events. If the user already picked
    // apps in a past session, `blocked_apps_selection` is persisted in the
    // shared App Group — the native side reads it and re-registers events
    // for those app tokens. No-op if the user hasn't selected apps yet.
    PlatformUsage.startHealthMonitoring(Settings.getDailyGoalMs());

    // Request notification permission + set up channels + schedule nudges
    (async () => {
      // Request permission (iOS will show the system prompt)
      await notifee.requestPermission();

      // Set up Android notification channel
      await setupNotificationChannel();

      // Schedule daily motivational nudges (morning 9am, afternoon 2pm, evening 8pm)
      await scheduleMotivationalNudges(0);

      // Schedule garden watering reminders (8:30am, 12:30pm)
      await scheduleGardenReminders();
    })();
  }, []);

  // Existing users with a thin FamilyActivity selection (e.g. only 1 app
  // picked during a past session) get "bucket-capped" health — the
  // Monitor-based signal only counts usage from selected apps, so a user
  // who picked 1 app during onboarding will see health pegged at that
  // one app's share of goal even when total screen time is 3× goal.
  // Apple forbids us from programmatically filling the selection (tokens
  // are opaque privacy handles), so the closest we can get to "auto-cover
  // the whole phone" is to detect thin selections and nudge the user to
  // re-pick with every category tile tapped. One-shot per install: once
  // they dismiss or re-pick, we latch it off via Settings.
  useEffect(() => {
    const checkThinSelection = async () => {
      try {
        if (!Settings.isOnboardingComplete()) return;
        if (Settings.hasDismissedThinSelectionNudge()) return;
        const breakdown = await PlatformUsage.getSelectedAppCount();
        if (!breakdown || breakdown.total === 0) {
          // User never authorized Screen Time; Maintain tab will
          // re-prompt. Don't nag here.
          return;
        }
        const isThin =
          breakdown.categoryTokens < 3 && breakdown.appTokens < 10;
        if (!isThin) return;
        Alert.alert(
          'Track your whole phone',
          `You've only selected ${breakdown.appTokens} app${breakdown.appTokens === 1 ? '' : 's'}${breakdown.categoryTokens > 0 ? ` and ${breakdown.categoryTokens} categor${breakdown.categoryTokens === 1 ? 'y' : 'ies'}` : ''}. Your health score is capped at that subset's usage — tap every category tile to cover your whole phone.`,
          [
            {
              text: 'Not now',
              style: 'cancel',
              onPress: () => {
                Settings.setThinSelectionNudgeDismissed(true);
              },
            },
            {
              text: 'Update selection',
              onPress: async () => {
                try {
                  await PlatformUsage.showAppPicker();
                  await PlatformUsage.startHealthMonitoring(
                    Settings.getDailyGoalMs(),
                  );
                } catch {
                  // Non-fatal; user can re-pick later from Protect.
                } finally {
                  Settings.setThinSelectionNudgeDismissed(true);
                }
              },
            },
          ],
        );
      } catch {
        // Silent fail — nudge is non-critical and native may not yet
        // have the getSelectedAppCount method on an old build.
      }
    };
    // Defer so the nudge stacks on top of a real screen (Garden/Home)
    // instead of racing the navigator's splash-to-root transition.
    const t = setTimeout(checkThinSelection, 1200);
    return () => clearTimeout(t);
  }, []);

  // Check usage milestones when app comes to foreground
  useEffect(() => {
    const checkMilestones = async () => {
      try {
        const usageMs = await PlatformUsage.getTodayTotalMs();
        const goalMs = Settings.getDailyGoalMs();

        if (usageMs > 0 && Settings.isPeriodicCheckInsEnabled()) {
          await sendScreenTimeCheckIn(usageMs, goalMs);
        }
      } catch {
        // Silently fail - notifications are non-critical
      }
    };

    const sub = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        checkMilestones();
      }
    });

    return () => sub.remove();
  }, []);

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#0A1A14" />
      <RootNavigator
        onReady={() => {
          // Hide the iOS bootsplash once the navigator has mounted its
          // first screen. Fade keeps the transition smooth — without it
          // there's a single-frame snap from splash to first screen that
          // looks janky even though it's technically faster.
          BootSplash.hide({fade: true}).catch(() => {});
        }}
      />
      {/*
        Screen Time data is populated via the explicit
        PlatformUsage.presentUsageReport() modal (Settings → Refresh Data).
        The hidden-view trick at 1×1 alpha 0.01 does NOT reliably trigger
        iOS's DeviceActivityReport extension — the compositor skips tiny
        alpha-near-zero views, so the extension never renders and never
        writes data. Explicit modal is the only reliable path.
      */}
    </>
  );
}
