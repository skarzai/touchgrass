import React, {useEffect} from 'react';
import {StyleSheet, View} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import {colors} from '../../shared/theme/colors';

const PARTICLE_COUNT = 12;
const COLORS = ['#FFD700', '#5AF0B3', '#FFFFFF', '#FFA500', '#34D399', '#FFE066'];

interface SparkleEffectProps {
  trigger: number; // increment to fire the effect
  size?: number;
}

function Particle({index, trigger, containerSize}: {index: number; trigger: number; containerSize: number}) {
  const angle = (index / PARTICLE_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
  const distance = 50 + Math.random() * 40;
  const particleSize = 4 + Math.random() * 6;
  const color = COLORS[index % COLORS.length];
  const delay = Math.random() * 150;

  const progress = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (trigger > 0) {
      progress.value = 0;
      opacity.value = 1;
      progress.value = withDelay(delay, withTiming(1, {duration: 700, easing: Easing.out(Easing.cubic)}));
      opacity.value = withDelay(delay + 400, withTiming(0, {duration: 300}));
    }
  }, [trigger]);

  const animatedStyle = useAnimatedStyle(() => {
    const tx = Math.cos(angle) * distance * progress.value;
    const ty = Math.sin(angle) * distance * progress.value;
    const scale = 1 - progress.value * 0.5;
    return {
      opacity: opacity.value,
      transform: [{translateX: tx}, {translateY: ty}, {scale}],
    };
  });

  const center = containerSize / 2 - particleSize / 2;

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: center,
          top: center,
          width: particleSize,
          height: particleSize,
          borderRadius: particleSize / 2,
          backgroundColor: color,
        },
        animatedStyle,
      ]}
    />
  );
}

export function SparkleEffect({trigger, size = 200}: SparkleEffectProps) {
  return (
    <View style={[styles.container, {width: size, height: size}]} pointerEvents="none">
      {Array.from({length: PARTICLE_COUNT}).map((_, i) => (
        <Particle key={i} index={i} trigger={trigger} containerSize={size} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    alignSelf: 'center',
  },
});
