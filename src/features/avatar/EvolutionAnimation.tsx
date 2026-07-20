import React, {useEffect, useRef, useState} from 'react';
import {View, StyleSheet, ImageSourcePropType} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  withSequence,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import {SparkleEffect} from './SparkleEffect';
import {IdleAnimation} from './IdleAnimation';
import type {SproutlyMood} from './IdleAnimation';
import {MoodOverlay} from './MoodOverlay';
import {colors} from '../../shared/theme/colors';

/** Scale factor per growth stage — seed is smaller, tree is bigger. */
const STAGE_SCALE: Record<string, number> = {
  seed: 0.7,
  sprout: 0.85,
  sapling: 0.95,
  bloom: 1.05,
  tree: 1.15,
};

interface EvolutionAnimationProps {
  stage: string;
  imageSource: ImageSourcePropType;
  size?: number;
  mood?: SproutlyMood;
  children?: React.ReactNode; // AccessoryOverlay
}

export function EvolutionAnimation({
  stage,
  imageSource,
  size = 160,
  mood = 'healthy',
  children,
}: EvolutionAnimationProps) {
  const stageScale = STAGE_SCALE[stage] ?? 1.0;
  const scaledSize = Math.round(size * stageScale);
  const prevStage = useRef(stage);
  const [isEvolving, setIsEvolving] = useState(false);
  const [sparkleTrigger, setSparkleTrigger] = useState(0);
  const [showCelebration, setShowCelebration] = useState(false);
  const [displaySource, setDisplaySource] = useState(imageSource);

  // Animation values
  const glowScale = useSharedValue(0);
  const glowOpacity = useSharedValue(0);
  const mascotScale = useSharedValue(1);
  const mascotOpacity = useSharedValue(1);
  const celebrationOpacity = useSharedValue(0);
  const celebrationTranslateY = useSharedValue(10);

  const triggerEvolution = () => {
    setIsEvolving(true);

    // 1. Glow expands
    glowScale.value = 0.5;
    glowOpacity.value = 0;
    glowScale.value = withTiming(1.4, {duration: 600, easing: Easing.out(Easing.cubic)});
    glowOpacity.value = withSequence(
      withTiming(0.8, {duration: 300}),
      withDelay(300, withTiming(0, {duration: 400})),
    );

    // 2. Sparkles burst
    setSparkleTrigger(prev => prev + 1);

    // 3. Old mascot shrinks
    mascotScale.value = withTiming(0.7, {duration: 300, easing: Easing.in(Easing.cubic)});
    mascotOpacity.value = withTiming(0, {duration: 300});

    // 4. Swap image and bounce in new mascot
    setTimeout(() => {
      setDisplaySource(imageSource);

      mascotOpacity.value = withTiming(1, {duration: 200});
      mascotScale.value = withSpring(1.0, {
        damping: 8,
        stiffness: 120,
        mass: 0.8,
        overshootClamping: false,
      });

      // 5. Show celebration text
      setShowCelebration(true);
      celebrationOpacity.value = withSequence(
        withTiming(1, {duration: 300}),
        withDelay(1200, withTiming(0, {duration: 400})),
      );
      celebrationTranslateY.value = 10;
      celebrationTranslateY.value = withSpring(-5, {damping: 12, stiffness: 100});

      setTimeout(() => {
        setShowCelebration(false);
        setIsEvolving(false);
      }, 2000);
    }, 350);
  };

  useEffect(() => {
    if (prevStage.current !== stage) {
      triggerEvolution();
      prevStage.current = stage;
    } else {
      // No evolution, just update the image
      setDisplaySource(imageSource);
    }
  }, [stage, imageSource]);

  const glowStyle = useAnimatedStyle(() => ({
    transform: [{scale: glowScale.value}],
    opacity: glowOpacity.value,
  }));

  const mascotStyle = useAnimatedStyle(() => ({
    transform: [{scale: mascotScale.value}],
    opacity: mascotOpacity.value,
  }));

  const celebrationStyle = useAnimatedStyle(() => ({
    opacity: celebrationOpacity.value,
    transform: [{translateY: celebrationTranslateY.value}],
  }));

  return (
    <View style={[styles.container, {width: size, height: size + 40}]}>
      {/* Celebration text above */}
      {showCelebration && (
        <Animated.Text
          style={[
            styles.celebration,
            {color: colors.grassGreen},
            celebrationStyle,
          ]}>
          Sproutly evolved!
        </Animated.Text>
      )}

      {/* Glow circle */}
      <Animated.View
        style={[
          styles.glow,
          {
            width: size * 1.3,
            height: size * 1.3,
            borderRadius: size * 0.65,
            backgroundColor: colors.grassGreen,
          },
          glowStyle,
        ]}
        pointerEvents="none"
      />

      {/* Sparkle particles */}
      <SparkleEffect trigger={sparkleTrigger} size={size * 1.2} />

      {/* Mood-reactive overlay (sparkles, rain, sweat) */}
      <MoodOverlay mood={isEvolving ? 'healthy' : mood} size={scaledSize} />

      {/* Mascot with mood-responsive idle animation */}
      <IdleAnimation enabled={!isEvolving} mood={mood}>
        <View style={{width: scaledSize, height: scaledSize, position: 'relative'}}>
          <Animated.Image
            source={displaySource}
            style={[
              {width: scaledSize, height: scaledSize},
              mascotStyle,
            ]}
            resizeMode="contain"
          />
          {children}
        </View>
      </IdleAnimation>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  glow: {
    position: 'absolute',
    alignSelf: 'center',
    opacity: 0,
  },
  celebration: {
    position: 'absolute',
    top: -10,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 0.5,
    zIndex: 10,
  },
});
