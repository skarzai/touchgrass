import React, {useMemo} from 'react';
import {View, Text, StyleSheet, Image} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {OnboardingStackParamList} from '../../app/navigation/types';
import Animated, {FadeIn, FadeInDown, FadeInUp} from 'react-native-reanimated';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {OnboardingLayout} from './OnboardingLayout';
import {colors} from '../../shared/theme/colors';
import {spacing} from '../../shared/theme/spacing';
import {Settings} from '../../db/settingsRepository';

type Nav = NativeStackNavigationProp<OnboardingStackParamList, 'RainIsComing'>;

const mascotImage = require('../../../assets/sproutly-sprout-default.png');

const TOTAL_SQUARES = 80;

function parseAgeToNumber(age: string): number {
  switch (age) {
    case 'under-18':
      return 16;
    case '18-24':
      return 21;
    case '25-34':
      return 30;
    case '35-44':
      return 40;
    case '45+':
      return 50;
    default:
      return 21;
  }
}

export function RainIsComingScreen() {
  const navigation = useNavigation<Nav>();

  const ageString = Settings.getOnboardingAge();
  const screenTimeHours = Settings.getOnboardingScreenTime();

  const ageNumber = parseAgeToNumber(ageString);
  const remainingYears = TOTAL_SQUARES - ageNumber;
  const phoneYears = Math.ceil((screenTimeHours / 24) * remainingYears);
  const yearsBack = phoneYears / 2;

  function handleContinue() {
    ReactNativeHapticFeedback.trigger('impactMedium', {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });
    navigation.navigate('HowWeGrow');
  }

  return (
    <OnboardingLayout
      step={8}
      onContinue={handleContinue}
      continueLabel="I want those years"
      showProgress>
      <View style={styles.container}>
        <Animated.Text
          entering={FadeInDown.duration(500)}
          style={styles.title}>
          But the rain is coming
        </Animated.Text>

        {/* Glow circle behind the central content */}
        <View style={styles.glowWrapper}>
          <Animated.View
            entering={FadeIn.duration(800).delay(300)}
            style={styles.glowCircle}
          />

          <Animated.View
            entering={FadeInUp.duration(500).delay(200)}
            style={styles.numberBlock}>
            <Text style={styles.bigNumber}>{yearsBack.toFixed(1)}</Text>
            <Text style={styles.yearsBackLabel}>years you can grow back</Text>
          </Animated.View>
        </View>

        <Animated.View
          entering={FadeInUp.duration(500).delay(400)}
          style={styles.mascotContainer}>
          <Image
            source={mascotImage}
            style={styles.mascot}
            resizeMode="contain"
          />
        </Animated.View>

        <Animated.Text
          entering={FadeInUp.duration(500).delay(600)}
          style={styles.bodyText}>
          By cutting your screen time in half, you reclaim years of real
          sunlight, real people, and real life.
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
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.grassGreen,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  glowWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  glowCircle: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: 'rgba(52,211,153,0.08)',
  },
  numberBlock: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  bigNumber: {
    fontSize: 72,
    fontWeight: '900',
    color: colors.grassGreen,
    textAlign: 'center',
    lineHeight: 80,
  },
  yearsBackLabel: {
    fontSize: 18,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  mascotContainer: {
    marginBottom: spacing.lg,
  },
  mascot: {
    width: 140,
    height: 140,
  },
  bodyText: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: spacing.sm,
  },
});
