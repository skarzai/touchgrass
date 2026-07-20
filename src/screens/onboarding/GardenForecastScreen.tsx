import React, {useEffect, useRef, useState} from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {OnboardingStackParamList} from '../../app/navigation/types';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  Easing,
  FadeInDown,
} from 'react-native-reanimated';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {OnboardingLayout} from './OnboardingLayout';
import {colors} from '../../shared/theme/colors';
import {spacing} from '../../shared/theme/spacing';
import {Settings} from '../../db/settingsRepository';

type Nav = NativeStackNavigationProp<OnboardingStackParamList, 'GardenForecast'>;

type ForecastItemState = 'idle' | 'loading' | 'done';

interface ForecastItem {
  id: number;
  loadingLabel: string;
  doneLabel: string;
}

export function GardenForecastScreen() {
  const navigation = useNavigation<Nav>();
  const hasNavigated = useRef(false);

  const hours = Settings.getOnboardingScreenTime();
  const goals = Settings.getOnboardingGoals();

  const gardenHealth =
    hours <= 3 ? 'Thriving' : hours <= 5 ? 'Average' : 'Struggling';
  const waterLevel =
    goals.length >= 3 ? 'Good' : goals.length === 2 ? 'Low' : 'Critical';

  const forecastItems: ForecastItem[] = [
    {
      id: 0,
      loadingLabel: '💧  Hydration check...',
      doneLabel: `Water level: ${waterLevel}`,
    },
    {
      id: 1,
      loadingLabel: '☀️  Sunlight exposure...',
      doneLabel: `Sunlight: ${gardenHealth}`,
    },
    {
      id: 2,
      loadingLabel: '🌱  Growth forecast...',
      doneLabel: `Garden potential: ${hours <= 3 ? 'High' : hours <= 5 ? 'Moderate' : 'Low'}`,
    },
  ];

  const [itemStates, setItemStates] = useState<ForecastItemState[]>([
    'idle',
    'idle',
    'idle',
  ]);

  // Pulsing seed scale
  const seedScale = useSharedValue(1);
  const seedStyle = useAnimatedStyle(() => ({
    transform: [{scale: seedScale.value}],
  }));

  useEffect(() => {
    seedScale.value = withSequence(
      withTiming(1.1, {duration: 700, easing: Easing.inOut(Easing.ease)}),
      withTiming(1, {duration: 700, easing: Easing.inOut(Easing.ease)}),
    );

    const pulse = setInterval(() => {
      seedScale.value = withSequence(
        withTiming(1.1, {duration: 700, easing: Easing.inOut(Easing.ease)}),
        withTiming(1, {duration: 700, easing: Easing.inOut(Easing.ease)}),
      );
    }, 1400);

    return () => clearInterval(pulse);
  }, [seedScale]);

  // Sequential reveal — each item: loading for 1.5s, then done
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];

    // Item 0: start loading immediately
    setItemStates(['loading', 'idle', 'idle']);

    timers.push(
      setTimeout(() => {
        // Item 0 done, item 1 loading
        setItemStates(['done', 'loading', 'idle']);
      }, 1500),
    );

    timers.push(
      setTimeout(() => {
        // Item 1 done, item 2 loading
        setItemStates(['done', 'done', 'loading']);
      }, 3000),
    );

    timers.push(
      setTimeout(() => {
        // Item 2 done
        setItemStates(['done', 'done', 'done']);
      }, 4500),
    );

    // Navigate after all done
    timers.push(
      setTimeout(() => {
        if (!hasNavigated.current) {
          hasNavigated.current = true;
          ReactNativeHapticFeedback.trigger('notificationSuccess', {
            enableVibrateFallback: true,
            ignoreAndroidSystemSettings: false,
          });
          navigation.navigate('TheDrought');
        }
      }, 5200),
    );

    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <OnboardingLayout step={5} showButton={false} showProgress>
      <View style={styles.container}>
        <Animated.Text style={[styles.seedEmoji, seedStyle]}>
          🌱
        </Animated.Text>

        <Text style={styles.title}>Checking your garden's forecast...</Text>

        <View style={styles.itemsContainer}>
          {forecastItems.map((item, index) => (
            <ForecastItemRow
              key={item.id}
              item={item}
              state={itemStates[index]}
              index={index}
            />
          ))}
        </View>
      </View>
    </OnboardingLayout>
  );
}

interface ForecastItemRowProps {
  item: ForecastItem;
  state: ForecastItemState;
  index: number;
}

function ForecastItemRow({item, state, index}: ForecastItemRowProps) {
  const progressWidth = useSharedValue(0);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progressWidth.value * 100}%` as `${number}%`,
  }));

  useEffect(() => {
    if (state === 'loading') {
      progressWidth.value = 0;
      progressWidth.value = withTiming(1, {
        duration: 1400,
        easing: Easing.out(Easing.cubic),
      });
    } else if (state === 'done') {
      progressWidth.value = 1;
    }
  }, [state, progressWidth]);

  const isVisible = state !== 'idle';

  if (!isVisible) {
    return <View style={styles.itemPlaceholder} />;
  }

  const isDone = state === 'done';

  return (
    <Animated.View
      entering={FadeInDown.duration(300).delay(index * 50)}
      style={styles.itemContainer}>
      <View style={styles.itemRow}>
        <Text
          style={[
            styles.itemLabel,
            isDone ? styles.itemLabelDone : styles.itemLabelLoading,
          ]}>
          {isDone ? item.doneLabel : item.loadingLabel}
        </Text>
        {isDone && <Text style={styles.checkmark}>✓</Text>}
      </View>
      <View style={styles.progressTrack}>
        <Animated.View style={[styles.progressFill, progressStyle]} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingHorizontal: spacing.md,
  },
  seedEmoji: {
    fontSize: 56,
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.xxl,
    lineHeight: 30,
  },
  itemsContainer: {
    width: '100%',
    gap: spacing.lg,
  },
  itemPlaceholder: {
    height: 52,
  },
  itemContainer: {
    width: '100%',
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  itemLabel: {
    fontSize: 16,
    fontWeight: '500',
    flex: 1,
  },
  itemLabelLoading: {
    color: colors.textMuted,
  },
  itemLabelDone: {
    color: colors.textPrimary,
  },
  checkmark: {
    fontSize: 16,
    color: colors.grassGreen,
    fontWeight: '700',
    marginLeft: spacing.sm,
  },
  progressTrack: {
    height: 3,
    backgroundColor: colors.surfaceLight,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: 3,
    backgroundColor: colors.grassGreen,
    borderRadius: 2,
  },
});
