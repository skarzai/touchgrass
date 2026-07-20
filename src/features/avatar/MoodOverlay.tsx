import React, {useEffect} from 'react';
import {View, StyleSheet, Text} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import type {SproutlyMood} from './IdleAnimation';

interface MoodOverlayProps {
  mood: SproutlyMood;
  size: number;
}

// ── Thriving: gentle sparkle particles orbit around mascot ──────────────────

function ThrivingSparkles({size}: {size: number}) {
  const sparkles = [
    {delay: 0, angle: 30, dist: 0.48},
    {delay: 600, angle: 120, dist: 0.52},
    {delay: 1200, angle: 220, dist: 0.45},
    {delay: 400, angle: 310, dist: 0.50},
  ];

  return (
    <>
      {sparkles.map((s, i) => (
        <SparkleOrb key={i} size={size} delay={s.delay} angle={s.angle} dist={s.dist} />
      ))}
    </>
  );
}

function SparkleOrb({size, delay, angle, dist}: {size: number; delay: number; angle: number; dist: number}) {
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.3);

  useEffect(() => {
    opacity.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1, {duration: 800, easing: Easing.inOut(Easing.ease)}),
          withTiming(0, {duration: 800, easing: Easing.inOut(Easing.ease)}),
        ),
        -1,
        false,
      ),
    );
    scale.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1, {duration: 800, easing: Easing.out(Easing.ease)}),
          withTiming(0.3, {duration: 800, easing: Easing.in(Easing.ease)}),
        ),
        -1,
        false,
      ),
    );
  }, []);

  const rad = (angle * Math.PI) / 180;
  const x = Math.cos(rad) * size * dist;
  const y = Math.sin(rad) * size * dist;

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{scale: scale.value}],
  }));

  return (
    <Animated.Text
      style={[
        styles.sparkleOrb,
        {left: size / 2 + x - 6, top: size / 2 + y - 6},
        style,
      ]}>
      {'✨'}
    </Animated.Text>
  );
}

// ── Parched: sweat drop bounces on the side ─────────────────────────────────

function ParchedSweat({size}: {size: number}) {
  const translateY = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    translateY.value = withRepeat(
      withSequence(
        withTiming(-4, {duration: 600, easing: Easing.out(Easing.ease)}),
        withTiming(8, {duration: 800, easing: Easing.in(Easing.quad)}),
      ),
      -1,
      false,
    );
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.9, {duration: 400}),
        withDelay(600, withTiming(0, {duration: 400})),
      ),
      -1,
      false,
    );
  }, []);

  const style = useAnimatedStyle(() => ({
    transform: [{translateY: translateY.value}],
    opacity: opacity.value,
  }));

  return (
    <Animated.Text
      style={[
        styles.moodEmoji,
        {right: size * 0.05, top: size * 0.12, fontSize: 16},
        style,
      ]}>
      {'💧'}
    </Animated.Text>
  );
}

// ── Wilting: dark cloud above + falling rain drops ──────────────────────────

function WiltingCloud({size}: {size: number}) {
  const cloudOpacity = useSharedValue(0);
  const cloudY = useSharedValue(-5);

  useEffect(() => {
    cloudOpacity.value = withTiming(0.8, {duration: 600});
    cloudY.value = withRepeat(
      withSequence(
        withTiming(-3, {duration: 2000, easing: Easing.inOut(Easing.ease)}),
        withTiming(0, {duration: 2000, easing: Easing.inOut(Easing.ease)}),
      ),
      -1,
      true,
    );
  }, []);

  const cloudStyle = useAnimatedStyle(() => ({
    opacity: cloudOpacity.value,
    transform: [{translateY: cloudY.value}],
  }));

  return (
    <>
      <Animated.Text
        style={[
          styles.cloudEmoji,
          {left: size / 2 - 14, top: -8},
          cloudStyle,
        ]}>
        {'🌧️'}
      </Animated.Text>
      <RainDrop size={size} delay={0} offsetX={-12} />
      <RainDrop size={size} delay={400} offsetX={4} />
      <RainDrop size={size} delay={800} offsetX={12} />
    </>
  );
}

function RainDrop({size, delay, offsetX}: {size: number; delay: number; offsetX: number}) {
  const translateY = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    translateY.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(0, {duration: 0}),
          withTiming(size * 0.35, {duration: 700, easing: Easing.in(Easing.quad)}),
        ),
        -1,
        false,
      ),
    );
    opacity.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(0.6, {duration: 100}),
          withDelay(400, withTiming(0, {duration: 200})),
        ),
        -1,
        false,
      ),
    );
  }, []);

  const style = useAnimatedStyle(() => ({
    transform: [{translateY: translateY.value}],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.raindrop,
        {left: size / 2 + offsetX, top: 16},
        style,
      ]}
    />
  );
}

// ── Main MoodOverlay ────────────────────────────────────────────────────────

export function MoodOverlay({mood, size}: MoodOverlayProps) {
  if (mood === 'healthy') return null; // clean default — no overlay

  return (
    <View style={[styles.overlay, {width: size * 1.3, height: size * 1.3}]} pointerEvents="none">
      {mood === 'thriving' && <ThrivingSparkles size={size} />}
      {mood === 'parched' && <ParchedSweat size={size} />}
      {mood === 'wilting' && <WiltingCloud size={size} />}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    alignSelf: 'center',
  },
  sparkleOrb: {
    position: 'absolute',
    fontSize: 12,
  },
  moodEmoji: {
    position: 'absolute',
  },
  cloudEmoji: {
    position: 'absolute',
    fontSize: 24,
  },
  raindrop: {
    position: 'absolute',
    width: 3,
    height: 8,
    borderRadius: 2,
    backgroundColor: 'rgba(96, 165, 250, 0.5)',
  },
});
