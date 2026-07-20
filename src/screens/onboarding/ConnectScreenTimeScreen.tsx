import React, {useCallback, useState} from 'react';
import {View, Text, StyleSheet, TouchableOpacity, Alert} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {OnboardingStackParamList} from '../../app/navigation/types';
import Animated, {FadeIn, FadeInDown, FadeInUp} from 'react-native-reanimated';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {OnboardingLayout} from './OnboardingLayout';
import {colors} from '../../shared/theme/colors';
import {spacing} from '../../shared/theme/spacing';
import {PlatformUsage} from '../../native/PlatformUsage';

type Nav = NativeStackNavigationProp<
  OnboardingStackParamList,
  'ConnectScreenTime'
>;

interface BulletRow {
  emoji: string;
  title: string;
  body: string;
}

const BULLETS: BulletRow[] = [
  {
    emoji: '🌧️',
    title: 'Real screen time data',
    body: 'TouchGrass waters your garden using your actual app usage — not estimates.',
  },
  {
    emoji: '🔒',
    title: 'Stays on your device',
    body: 'We never upload your usage data. Apple\u2019s Screen Time keeps it private.',
  },
  {
    emoji: '🌻',
    title: 'Accurate habits',
    body: 'Streaks, health score, and pest control all rely on real numbers.',
  },
];

export function ConnectScreenTimeScreen() {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(false);

  const goNext = useCallback(() => {
    // Route through FreshStart so the user sees the "your clock starts
    // now" reveal BEFORE we flip them into the game — this is where
    // today's pre-onboarding usage stops counting against their Sproutly.
    navigation.navigate('FreshStart');
  }, [navigation]);

  // Present the app picker AFTER auth is granted, then validate the
  // selection and nudge the user to broaden it if it's too thin. Apple
  // forbids programmatically pre-selecting all apps (tokens are opaque
  // privacy handles), so this is the closest we can get to "zero-effort
  // full-phone tracking" — one mandatory trip through the picker with
  // guidance to tap every category tile.
  //
  // "Thin" = fewer than 3 categories AND fewer than 10 individual apps.
  // A user with 0 categories + 1 app will have their Monitor-bucket
  // health signal capped at that one app's usage, which is what drove
  // the "9h screen time but 39% health" bug. Anything above the
  // threshold is realistic full-phone coverage.
  const promptForAppSelection = useCallback(async (): Promise<void> => {
    const res = await PlatformUsage.showAppPicker();
    if (!res || res.appCount === 0) {
      // User hit Cancel (or picker errored). Don't loop — they can pick
      // apps later from Protect. We'll still proceed with onboarding.
      return;
    }
    const breakdown = await PlatformUsage.getSelectedAppCount();
    const thinSelection =
      breakdown.categoryTokens < 3 && breakdown.appTokens < 10;
    if (thinSelection) {
      await new Promise<void>(resolve => {
        Alert.alert(
          'Track your whole phone',
          `You selected ${breakdown.appTokens} app${breakdown.appTokens === 1 ? '' : 's'}${breakdown.categoryTokens > 0 ? ` and ${breakdown.categoryTokens} categor${breakdown.categoryTokens === 1 ? 'y' : 'ies'}` : ''}. TouchGrass works best when you tap every category tile — that way your health score reflects real screen time across your whole phone.`,
          [
            {
              text: 'Keep current selection',
              style: 'cancel',
              onPress: () => resolve(),
            },
            {
              text: 'Pick again',
              onPress: async () => {
                await promptForAppSelection();
                resolve();
              },
            },
          ],
        );
      });
    }
    // Arm the Monitor-based health signal with the fresh selection so
    // the 7 fractional-goal thresholds start firing today.
    try {
      const {Settings} = await import('../../db/settingsRepository');
      await PlatformUsage.startHealthMonitoring(Settings.getDailyGoalMs());
    } catch {
      // Non-fatal; App.tsx's startup call will pick it up.
    }
  }, []);

  const handleEnable = useCallback(async () => {
    if (loading) return;
    setLoading(true);
    ReactNativeHapticFeedback.trigger('impactMedium', {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });

    try {
      const result = await PlatformUsage.requestScreenTimeAuth();
      if (result === 'approved') {
        ReactNativeHapticFeedback.trigger('notificationSuccess', {
          enableVibrateFallback: true,
          ignoreAndroidSystemSettings: false,
        });
        // Kick off monitoring immediately so the user's first day has data.
        try {
          await PlatformUsage.startMonitoring();
        } catch {
          // non-fatal — settings screen can re-start monitoring later
        }
        // Auto-present the app picker. This is the critical step that
        // turns an "auth approved but nothing selected" into a "fully
        // armed Monitor extension tracking every category on the phone".
        // Without it, the fractional-goal bucket signal never sees the
        // user's real usage, and health % stays pegged at whatever the
        // stale default selection adds up to.
        await promptForAppSelection();
      } else if (result === 'unavailable') {
        // Simulator or old iOS — let the user proceed without blocking.
      }
    } catch (err: any) {
      Alert.alert(
        'Screen Time',
        err?.message ||
          'Couldn\u2019t connect Screen Time. You can enable it later from the Maintain tab.',
      );
    } finally {
      setLoading(false);
      goNext();
    }
  }, [loading, goNext, promptForAppSelection]);

  const handleMaybeLater = useCallback(() => {
    ReactNativeHapticFeedback.trigger('impactLight', {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });
    goNext();
  }, [goNext]);

  return (
    <OnboardingLayout
      step={9.5}
      onContinue={handleEnable}
      continueLabel={loading ? 'Connecting\u2026' : 'Enable Screen Time'}
      continueDisabled={loading}>
      <View style={styles.container}>
        <Animated.Text
          entering={FadeInDown.duration(500)}
          style={styles.title}>
          Let the rain in
        </Animated.Text>

        <Animated.Text
          entering={FadeInDown.duration(500).delay(100)}
          style={styles.subtitle}>
          To water your garden, TouchGrass needs access to your Screen Time.
        </Animated.Text>

        <View style={styles.bulletsWrap}>
          {BULLETS.map((b, i) => (
            <Animated.View
              key={b.title}
              entering={FadeInUp.duration(500).delay(250 + i * 120)}
              style={styles.bulletRow}>
              <Text style={styles.bulletEmoji}>{b.emoji}</Text>
              <View style={styles.bulletText}>
                <Text style={styles.bulletTitle}>{b.title}</Text>
                <Text style={styles.bulletBody}>{b.body}</Text>
              </View>
            </Animated.View>
          ))}
        </View>

        <Animated.View
          entering={FadeIn.duration(500).delay(700)}
          style={styles.laterWrap}>
          <TouchableOpacity onPress={handleMaybeLater} disabled={loading}>
            <Text style={styles.laterText}>Maybe later</Text>
          </TouchableOpacity>
          <Text style={styles.laterHint}>
            You can enable this anytime in the Maintain tab.
          </Text>
        </Animated.View>
      </View>
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.xs,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.md,
  },
  bulletsWrap: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.surfaceLight,
    borderRadius: 16,
    padding: spacing.md,
    gap: spacing.md,
  },
  bulletEmoji: {
    fontSize: 24,
    marginTop: 2,
  },
  bulletText: {
    flex: 1,
  },
  bulletTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  bulletBody: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  laterWrap: {
    alignItems: 'center',
    gap: 6,
  },
  laterText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textMuted,
    textDecorationLine: 'underline',
    padding: 8,
  },
  laterHint: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
    opacity: 0.8,
  },
});
