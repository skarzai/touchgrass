import React, {useState, useCallback} from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {OnboardingStackParamList} from '../../app/navigation/types';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {OnboardingLayout} from './OnboardingLayout';
import {colors} from '../../shared/theme/colors';
import {spacing} from '../../shared/theme/spacing';

type Nav = NativeStackNavigationProp<OnboardingStackParamList, 'PlantFirstSeed'>;

const TOTAL_SEEDS = 5;
const PLANTED_EMOJIS = ['🌱', '🌿', '🌻', '🌸', '🌳'];

function SeedSlot({planted, emoji}: {planted: boolean; emoji: string}) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{scale: scale.value}],
  }));

  // Expose the trigger so the parent can animate this slot when it becomes planted.
  // We use a ref pattern: parent calls animate() after state updates.
  // Instead, we detect the transition via a local ref and fire once.
  const hasAnimated = React.useRef(false);

  React.useEffect(() => {
    if (planted && !hasAnimated.current) {
      hasAnimated.current = true;
      scale.value = withSequence(
        withTiming(0.5, {duration: 60}),
        withSpring(1.2, {damping: 6, stiffness: 300}),
        withSpring(1.0, {damping: 10, stiffness: 200}),
      );
    }
  }, [planted, scale]);

  return (
    <Animated.View style={[styles.seedSlot, planted && styles.seedSlotFilled, animatedStyle]}>
      {planted ? (
        <Text style={styles.seedEmoji}>{emoji}</Text>
      ) : (
        <View style={styles.emptyDot} />
      )}
    </Animated.View>
  );
}

export function PlantFirstSeedScreen() {
  const navigation = useNavigation<Nav>();
  const [tapCount, setTapCount] = useState(0);
  const [allDone, setAllDone] = useState(false);

  const navigate = useCallback(() => {
    navigation.navigate('NameSproutly');
  }, [navigation]);

  const handleTap = useCallback(() => {
    if (allDone) {
      return;
    }

    const next = tapCount + 1;

    ReactNativeHapticFeedback.trigger('impactMedium', {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });

    setTapCount(next);

    if (next === TOTAL_SEEDS) {
      setAllDone(true);
      ReactNativeHapticFeedback.trigger('notificationSuccess', {
        enableVibrateFallback: true,
        ignoreAndroidSystemSettings: false,
      });
      setTimeout(() => {
        navigate();
      }, 600);
    }
  }, [tapCount, allDone, navigate]);

  const remaining = TOTAL_SEEDS - tapCount;

  return (
    <OnboardingLayout step={10} showButton={false}>
      <View style={styles.container}>
        <Text style={styles.title}>Plant your first seeds</Text>
        <Text style={styles.subtitle}>Tap each seed to plant it in your garden</Text>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleTap}
          style={styles.tapZone}
          accessibilityRole="button"
          accessibilityLabel={
            allDone
              ? 'Your garden is planted'
              : `Plant a seed. ${remaining} remaining.`
          }>
          <View style={styles.seedRow}>
            {PLANTED_EMOJIS.map((emoji, index) => (
              <SeedSlot
                key={index}
                planted={index < tapCount}
                emoji={emoji}
              />
            ))}
          </View>

          <Text style={[styles.tapHint, allDone && styles.tapHintDone]}>
            {allDone
              ? 'Your garden is planted! 🎉'
              : `tap ${remaining} more to plant!`}
          </Text>
        </TouchableOpacity>
      </View>
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingHorizontal: spacing.xs,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xxl,
  },
  tapZone: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    width: '100%',
  },
  seedRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  seedSlot: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.surfaceLight,
    borderWidth: 1.5,
    borderColor: colors.textMuted,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  seedSlotFilled: {
    borderStyle: 'solid',
    borderColor: colors.grassGreenDark,
    backgroundColor: colors.surfaceElevated,
  },
  emptyDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.textMuted,
    opacity: 0.4,
  },
  seedEmoji: {
    fontSize: 28,
  },
  tapHint: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.grassGreen,
    textAlign: 'center',
  },
  tapHintDone: {
    fontSize: 17,
    color: colors.grassGreenLight,
  },
});
