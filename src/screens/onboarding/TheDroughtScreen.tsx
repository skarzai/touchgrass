import React, {useEffect, useState} from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {OnboardingStackParamList} from '../../app/navigation/types';
import Animated, {FadeInDown, FadeInUp} from 'react-native-reanimated';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {OnboardingLayout} from './OnboardingLayout';
import {colors} from '../../shared/theme/colors';
import {spacing} from '../../shared/theme/spacing';
import {Settings} from '../../db/settingsRepository';

type Nav = NativeStackNavigationProp<OnboardingStackParamList, 'TheDrought'>;

const COUNT_DURATION_MS = 2500;
const INTERVAL_MS = 30;

export function TheDroughtScreen() {
  const navigation = useNavigation<Nav>();

  const hours = Settings.getOnboardingScreenTime();
  const lifetimeYears = parseFloat(
    ((hours * 365 * 50) / 8760).toFixed(1),
  );
  const lifetimeDays = Math.round((hours * 365 * 50) / 24);

  const [displayedYears, setDisplayedYears] = useState(0);

  useEffect(() => {
    const steps = COUNT_DURATION_MS / INTERVAL_MS;
    const increment = lifetimeYears / steps;
    let current = 0;

    const interval = setInterval(() => {
      current += increment;
      if (current >= lifetimeYears) {
        setDisplayedYears(lifetimeYears);
        clearInterval(interval);
      } else {
        setDisplayedYears(parseFloat(current.toFixed(1)));
      }
    }, INTERVAL_MS);

    return () => clearInterval(interval);
  }, [lifetimeYears]);

  function handleContinue() {
    ReactNativeHapticFeedback.trigger('impactMedium', {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });
    navigation.navigate('GardenPlot');
  }

  return (
    <OnboardingLayout
      step={6}
      onContinue={handleContinue}
      continueLabel="Show me"
      showProgress>
      <View style={styles.container}>
        <Animated.Text
          entering={FadeInDown.duration(500)}
          style={styles.topText}>
          Your garden has been in a drought
        </Animated.Text>

        <Animated.View
          entering={FadeInUp.duration(600).delay(200)}
          style={styles.numberContainer}>
          <Text style={styles.bigNumber}>{displayedYears.toFixed(1)}</Text>
          <Text style={styles.yearsLabel}>years of sunshine lost</Text>
        </Animated.View>

        <Animated.Text
          entering={FadeInUp.duration(500).delay(600)}
          style={styles.description}>
          {`At ${hours}h a day, that's ${lifetimeDays.toLocaleString()} days spent indoors staring at a screen over the next 50 years.`}
        </Animated.Text>
      </View>
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingHorizontal: spacing.md,
  },
  topText: {
    fontSize: 20,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
    lineHeight: 28,
  },
  numberContainer: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  bigNumber: {
    fontSize: 80,
    fontWeight: '900',
    color: colors.sunYellow,
    textAlign: 'center',
    lineHeight: 88,
  },
  yearsLabel: {
    fontSize: 18,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  description: {
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: spacing.sm,
  },
});
