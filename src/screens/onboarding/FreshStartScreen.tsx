import React, {useCallback, useEffect, useRef, useState} from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {OnboardingStackParamList} from '../../app/navigation/types';
import Animated, {FadeIn, FadeInDown, FadeInUp} from 'react-native-reanimated';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {OnboardingLayout} from './OnboardingLayout';
import {colors} from '../../shared/theme/colors';
import {spacing} from '../../shared/theme/spacing';
import {PlatformUsage} from '../../native/PlatformUsage';
import {Settings} from '../../db/settingsRepository';

type Nav = NativeStackNavigationProp<OnboardingStackParamList, 'FreshStart'>;

/**
 * "Your clock starts now" reveal.
 *
 * Category research (Jomo, Roots, Opal, ScreenZen, One Sec, Apple's own
 * Screen Time 7-day grace) shows every successful digital-wellbeing app
 * treats day-1 legacy usage as context, not as a penalty. Without this
 * screen, a user who downloads us at 8pm with 10h of existing Screen
 * Time lands on the Garden with Sproutly already wilting — then churns.
 *
 * This screen does two things:
 *   1. Displays their pre-install usage as a dramatic "shock stat"
 *      (Opal pattern — narrative fuel, not a penalty).
 *   2. Writes the `onboarding.baseline` snapshot that useBrainHealth
 *      subtracts so Sproutly actually starts at 100% health when the
 *      user lands on the Garden.
 *
 * For users who skipped Screen Time auth (tapped "Maybe later") this
 * just shows a plain "fresh start" message — no shock number, baseline
 * stays at 0 which means nothing to subtract (their health is computed
 * from own-app foreground time which is tiny anyway).
 */
export function FreshStartScreen() {
  const navigation = useNavigation<Nav>();
  // Best-of-N read. The DeviceActivityReport extension is lazy on cold
  // boot — first read can be stale-low. Polling a few times with
  // delays and taking the MAX matches what useBrainHealth.refresh does
  // and gives us an accurate snapshot before the user commits.
  const [usageMs, setUsageMs] = useState(0);
  const [isMeasuring, setIsMeasuring] = useState(true);
  const cancelledRef = useRef(false);

  useEffect(() => {
    cancelledRef.current = false;
    (async () => {
      try {
        // Fuse both signals the Home screen uses — native extension
        // total AND the DeviceActivityMonitor bucket lower-bound. The
        // Report extension is cold on first launch and can return 0,
        // but the bucket signal is already persistent in shared
        // UserDefaults from earlier sessions. Capturing their MAX as
        // baseline ensures that when useBrainHealth later reads the
        // bucket and sees (say) 3h crossed, baseline has already
        // absorbed that 3h and effective=0 (Sproutly stays happy). If
        // we only captured native, a fresh-onboard user with bucket=7
        // from pre-install usage would land on Home at 0% health.
        const readSnapshotMs = async (): Promise<number> => {
          let n = 0;
          try {
            n = await PlatformUsage.getTodayTotalMs();
          } catch {}
          try {
            const signal = await PlatformUsage.getHealthSignal();
            if (signal && signal.bucket > 0 && signal.goalSeconds > 0) {
              const fractions = [0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 2.0];
              const idx = Math.min(signal.bucket - 1, fractions.length - 1);
              const bucketMs = fractions[idx] * signal.goalSeconds * 1000;
              if (bucketMs > n) n = bucketMs;
            }
          } catch {}
          return n;
        };
        let best = await readSnapshotMs();
        if (cancelledRef.current) return;
        if (best > 0) setUsageMs(best);
        // Short delays — we don't want to stall the onboarding, but we
        // do want to give the extension a chance to deliver a fresh
        // value if the first read was stale.
        for (const delay of [500, 1200, 2200]) {
          await new Promise<void>(r => setTimeout(r, delay));
          if (cancelledRef.current) return;
          const fresh = await readSnapshotMs();
          if (fresh > best) {
            best = fresh;
            setUsageMs(best);
          }
        }
      } catch {
        // Non-fatal — worst case we show the "plain fresh start" copy
        // and the baseline write below stores 0.
      } finally {
        if (!cancelledRef.current) setIsMeasuring(false);
      }
    })();
    return () => {
      cancelledRef.current = true;
    };
  }, []);

  const handleContinue = useCallback(() => {
    ReactNativeHapticFeedback.trigger('impactMedium', {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });
    // Commit the baseline. From this point forward, useBrainHealth will
    // subtract `usageMs` from today's raw Screen Time number before
    // computing health. If the extension surfaces more minutes between
    // now and when the user lands on the Garden (say they spend 40s
    // naming Sproutly), that delta correctly counts AGAINST them —
    // they're technically "using the app" so it's honest to track it.
    Settings.setOnboardingBaseline(usageMs);
    navigation.navigate('PlantFirstSeed');
  }, [navigation, usageMs]);

  const hasShockStat = usageMs > 0;

  return (
    <OnboardingLayout
      step={9.75}
      onContinue={handleContinue}
      continueLabel="Start fresh"
      continueDisabled={isMeasuring && usageMs === 0}>
      <View style={styles.container}>
        <Animated.Text
          entering={FadeInDown.duration(500)}
          style={styles.kicker}>
          {hasShockStat ? 'Before today' : 'Your clock'}
        </Animated.Text>

        <Animated.Text
          entering={FadeInDown.duration(500).delay(120)}
          style={styles.title}>
          {hasShockStat
            ? 'You\u2019ve been on your phone'
            : 'Starts right now'}
        </Animated.Text>

        {hasShockStat && (
          <Animated.View
            entering={FadeIn.duration(700).delay(350)}
            style={styles.statBlock}>
            <Text style={styles.statNumber}>{formatHours(usageMs)}</Text>
            <Text style={styles.statLabel}>today, so far</Text>
          </Animated.View>
        )}

        <Animated.View
          entering={FadeInUp.duration(500).delay(hasShockStat ? 650 : 300)}
          style={styles.reassureBlock}>
          <Text style={styles.reassureTitle}>
            {hasShockStat
              ? 'That doesn\u2019t count against Sproutly.'
              : 'Sproutly starts at 100% health.'}
          </Text>
          <Text style={styles.reassureBody}>
            {hasShockStat
              ? 'Your clock starts right now. Sproutly begins at 100% health — only the time from this moment on waters your garden (or wilts it).'
              : 'Only the screen time from this moment on counts — yesterday\u2019s habits don\u2019t follow you here.'}
          </Text>
        </Animated.View>

        <Animated.Text
          entering={FadeIn.duration(500).delay(hasShockStat ? 900 : 500)}
          style={styles.footer}>
          {isMeasuring && usageMs === 0
            ? 'Checking your Screen Time\u2026'
            : '\u{1F331} Tomorrow is Sproutly\u2019s first full day.'}
        </Animated.Text>
      </View>
    </OnboardingLayout>
  );
}

function formatHours(ms: number): string {
  const totalMinutes = Math.floor(ms / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
  },
  kicker: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: spacing.xs,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.lg,
    lineHeight: 34,
  },
  statBlock: {
    alignItems: 'center',
    backgroundColor: colors.surfaceLight,
    borderRadius: 20,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.xl,
    width: '100%',
  },
  statNumber: {
    fontSize: 64,
    fontWeight: '900',
    color: colors.grassGreen,
    letterSpacing: -2,
  },
  statLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
    fontWeight: '600',
  },
  reassureBlock: {
    alignItems: 'center',
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.sm,
  },
  reassureTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.grassGreenLight,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  reassureBody: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
  },
  footer: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});
