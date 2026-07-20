import React, {useEffect} from 'react';
import {View, Text, Image, StyleSheet} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import {colors} from '../../shared/theme/colors';
import {typography} from '../../shared/theme/typography';
import type {BrainState} from '../../db/models';
import {Settings} from '../../db/settingsRepository';
import {AccessoryOverlay} from './AccessoryOverlay';
import {Garden} from '../../features/garden/gardenState';
import {getSproutlyMoodImage} from '../../features/garden/sproutlyAssets';

interface BrainAvatarProps {
  healthScore: number;
  brainState: BrainState;
  size?: number;
  /** Optional override for equipped accessories (used by customize screen for live preview) */
  equippedAccessories?: Record<string, string | null>;
}

const STATE_CONFIG: Record<
  BrainState,
  {color: string; label: string; tagline: string}
> = {
  healthy: {
    color: colors.brainHealthy,
    label: 'Thriving',
    tagline: 'Your brain is loving the fresh air!',
  },
  okay: {
    color: colors.brainOkay,
    label: 'Not Bad',
    tagline: 'Keep it up, almost there!',
  },
  degraded: {
    color: colors.brainDegraded,
    label: 'Slipping',
    tagline: 'Maybe go touch some grass...',
  },
  rotted: {
    color: colors.brainRotted,
    label: 'Cooked',
    tagline: 'Your brain is fully cooked.',
  },
};

export function BrainAvatar({healthScore, brainState, size = 220, equippedAccessories}: BrainAvatarProps) {
  const config = STATE_CONFIG[brainState];
  const scorePercent = Math.round(healthScore * 100);

  // Load current growth stage + mood so the avatar matches HomeScreen/Garden
  const gardenState = Garden.getState();
  const currentStage = gardenState.growthStage;
  const mascotImage = getSproutlyMoodImage(currentStage, gardenState.gardenHealth);

  // Load equipped accessories (from props or settings)
  const equipped = equippedAccessories ?? Settings.getEquippedAccessories();

  const ring1Opacity = useSharedValue(0.3);
  const ring2Opacity = useSharedValue(0.1);
  const ring1Scale = useSharedValue(1);
  const ring2Scale = useSharedValue(1);
  const mascotBob = useSharedValue(0);
  const mascotBreath = useSharedValue(1);

  useEffect(() => {
    ring1Opacity.value = withRepeat(
      withSequence(
        withTiming(0.6, {duration: 2000, easing: Easing.inOut(Easing.ease)}),
        withTiming(0.2, {duration: 2000, easing: Easing.inOut(Easing.ease)}),
      ),
      -1,
      true,
    );
    ring1Scale.value = withRepeat(
      withSequence(
        withTiming(1.08, {duration: 2000, easing: Easing.inOut(Easing.ease)}),
        withTiming(1.0, {duration: 2000, easing: Easing.inOut(Easing.ease)}),
      ),
      -1,
      true,
    );
    ring2Opacity.value = withRepeat(
      withSequence(
        withTiming(0.4, {duration: 1500, easing: Easing.inOut(Easing.ease)}),
        withTiming(0.1, {duration: 1500, easing: Easing.inOut(Easing.ease)}),
      ),
      -1,
      true,
    );
    ring2Scale.value = withRepeat(
      withSequence(
        withTiming(1.05, {duration: 1500, easing: Easing.inOut(Easing.ease)}),
        withTiming(1.0, {duration: 1500, easing: Easing.inOut(Easing.ease)}),
      ),
      -1,
      true,
    );
    // Mascot bobbing
    mascotBob.value = withRepeat(
      withSequence(
        withTiming(-3, {duration: 1500, easing: Easing.inOut(Easing.ease)}),
        withTiming(3, {duration: 1500, easing: Easing.inOut(Easing.ease)}),
      ),
      -1,
      true,
    );
    // Mascot breathing
    mascotBreath.value = withRepeat(
      withSequence(
        withTiming(1.03, {duration: 2000, easing: Easing.inOut(Easing.ease)}),
        withTiming(0.97, {duration: 2000, easing: Easing.inOut(Easing.ease)}),
      ),
      -1,
      true,
    );
  }, [ring1Opacity, ring1Scale, ring2Opacity, ring2Scale, mascotBob, mascotBreath]);

  const ring1Style = useAnimatedStyle(() => ({
    opacity: ring1Opacity.value,
    transform: [{scale: ring1Scale.value}],
  }));
  const ring2Style = useAnimatedStyle(() => ({
    opacity: ring2Opacity.value,
    transform: [{scale: ring2Scale.value}],
  }));
  const mascotAnimStyle = useAnimatedStyle(() => ({
    transform: [
      {translateY: mascotBob.value},
      {scale: mascotBreath.value},
    ],
  }));

  const ringSize = size * 0.95;
  const ring2Size = size * 0.8;
  const mascotSize = size * 0.75;

  return (
    <View style={[styles.container, {width: size + 40}]} pointerEvents="box-none">
      <View style={{width: size, height: size, alignItems: 'center', justifyContent: 'center'}} pointerEvents="none">
        <Animated.View
          style={[
            styles.ring,
            ring1Style,
            {
              width: ringSize,
              height: ringSize,
              borderRadius: ringSize / 2,
              borderColor: `${config.color}90`,
              backgroundColor: `${config.color}10`,
            },
          ]}
        />
        <Animated.View
          style={[
            styles.ring,
            ring2Style,
            {
              width: ring2Size,
              height: ring2Size,
              borderRadius: ring2Size / 2,
              borderColor: `${config.color}70`,
              backgroundColor: `${config.color}18`,
            },
          ]}
        />

        {/* Mascot + accessories move together */}
        <Animated.View style={[{width: mascotSize, height: mascotSize, position: 'relative'}, mascotAnimStyle]}>
          {/* Original PNG mascot as base layer */}
          <Image
            source={mascotImage}
            style={{width: mascotSize, height: mascotSize}}
            resizeMode="contain"
          />

          {/* SVG accessories layered on top, positioned to fit the mascot */}
          <AccessoryOverlay
            accessories={equipped}
            mascotSize={mascotSize}
            stage={currentStage}
          />
        </Animated.View>
      </View>

      <Text style={[styles.score, {color: config.color, fontSize: size * 0.11}]}>
        {scorePercent}%
      </Text>
      <View style={styles.labelContainer}>
        <Text style={[styles.label, {color: config.color}]}>{config.label}</Text>
        <Text style={styles.tagline}>{config.tagline}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  ring: {
    position: 'absolute',
    borderWidth: 1.5,
  },
  score: {
    fontWeight: '800',
    marginTop: 2,
  },
  labelContainer: {
    alignItems: 'center',
    marginTop: 4,
  },
  label: {
    ...typography.label,
    fontWeight: '700',
    fontSize: 16,
  },
  tagline: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
    paddingBottom: 8,
  },
});
