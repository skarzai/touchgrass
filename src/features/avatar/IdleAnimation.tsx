import React, {useEffect} from 'react';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from 'react-native-reanimated';

export type SproutlyMood = 'thriving' | 'healthy' | 'parched' | 'wilting';

// Animation configs per mood — higher energy when thriving, sluggish when wilting
const MOOD_CONFIGS: Record<SproutlyMood, {
  bobRange: number;
  bobDuration: number;
  scaleMax: number;
  scaleMin: number;
  scaleDuration: number;
  tilt: number;
}> = {
  thriving: {bobRange: 5, bobDuration: 1200, scaleMax: 1.025, scaleMin: 0.975, scaleDuration: 1600, tilt: 0},
  healthy:  {bobRange: 3, bobDuration: 1500, scaleMax: 1.015, scaleMin: 0.985, scaleDuration: 2000, tilt: 0},
  parched:  {bobRange: 1.5, bobDuration: 2200, scaleMax: 1.008, scaleMin: 0.992, scaleDuration: 2800, tilt: 0},
  wilting:  {bobRange: 1, bobDuration: 3000, scaleMax: 1.003, scaleMin: 0.997, scaleDuration: 3500, tilt: 3},
};

interface IdleAnimationProps {
  children: React.ReactNode;
  enabled?: boolean;
  mood?: SproutlyMood;
}

export function IdleAnimation({children, enabled = true, mood = 'healthy'}: IdleAnimationProps) {
  const translateY = useSharedValue(0);
  const scale = useSharedValue(1);
  const rotate = useSharedValue(0);

  useEffect(() => {
    const cfg = MOOD_CONFIGS[mood];

    if (enabled) {
      // Floating bob — energy reflects mood
      translateY.value = withRepeat(
        withSequence(
          withTiming(-cfg.bobRange, {duration: cfg.bobDuration, easing: Easing.inOut(Easing.ease)}),
          withTiming(cfg.bobRange, {duration: cfg.bobDuration, easing: Easing.inOut(Easing.ease)}),
        ),
        -1,
        true,
      );

      // Breathing scale
      scale.value = withRepeat(
        withSequence(
          withTiming(cfg.scaleMax, {duration: cfg.scaleDuration, easing: Easing.inOut(Easing.ease)}),
          withTiming(cfg.scaleMin, {duration: cfg.scaleDuration, easing: Easing.inOut(Easing.ease)}),
        ),
        -1,
        true,
      );

      // Droopy tilt when wilting
      rotate.value = withTiming(cfg.tilt, {duration: 800, easing: Easing.inOut(Easing.ease)});
    } else {
      translateY.value = withTiming(0, {duration: 300});
      scale.value = withTiming(1, {duration: 300});
      rotate.value = withTiming(0, {duration: 300});
    }
  }, [enabled, mood]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      {translateY: translateY.value},
      {scale: scale.value},
      {rotate: `${rotate.value}deg`},
    ],
  }));

  return <Animated.View style={animatedStyle}>{children}</Animated.View>;
}
