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
import {colors} from '../../../shared/theme/colors';
import {useTheme} from '../../../shared/theme/ThemeContext';
import {spacing} from '../../../shared/theme/spacing';
import {getSproutlyMoodImage} from '../sproutlyAssets';
import {AccessoryOverlay} from '../../avatar/AccessoryOverlay';
import {Settings} from '../../../db/settingsRepository';
import type {GardenStateData} from '../gardenState';
import {Garden} from '../gardenState';

interface SproutlyCompanionProps {
  gardenState: GardenStateData;
}

const MASCOT_SIZE = 80;

export function SproutlyCompanion({gardenState}: SproutlyCompanionProps) {
  const { theme: tc } = useTheme();
  const bounce = useSharedValue(0);
  const sproutlyName = Settings.getSproutlyName();
  const statusMessage = Garden.getStatusMessage(gardenState);
  const equipped = Settings.getEquippedAccessories();

  // Gentle bounce animation
  useEffect(() => {
    bounce.value = withRepeat(
      withSequence(
        withTiming(-6, {duration: 1200, easing: Easing.inOut(Easing.ease)}),
        withTiming(0, {duration: 1200, easing: Easing.inOut(Easing.ease)}),
      ),
      -1,
      true,
    );
  }, [bounce]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{translateY: bounce.value}],
  }));

  return (
    <View style={styles.container}>
      {/* Speech bubble */}
      <View style={[styles.speechBubble, {backgroundColor: colors.surfaceLight}]}>
        <Text style={[styles.speechText, {color: colors.textSecondary}]}>{statusMessage}</Text>
        <View style={[styles.speechTriangle, {borderTopColor: colors.surfaceLight}]} />
      </View>

      {/* Sproutly mascot + equipped accessories */}
      <Animated.View style={[styles.mascotWrap, animStyle]}>
        <View style={styles.mascotContainer}>
          <Image
            source={getSproutlyMoodImage(gardenState.growthStage, gardenState.gardenHealth)}
            style={styles.mascot}
            resizeMode="contain"
          />
          <AccessoryOverlay
            accessories={equipped}
            mascotSize={MASCOT_SIZE}
            stage={gardenState.growthStage}
          />
        </View>
      </Animated.View>

      <Text style={[styles.nameLabel, {color: colors.grassGreen}]}>{sproutlyName}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  speechBubble: {
    backgroundColor: colors.surfaceLight,
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    maxWidth: '80%',
    marginBottom: spacing.sm,
  },
  speechText: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  speechTriangle: {
    position: 'absolute',
    bottom: -6,
    alignSelf: 'center',
    left: '50%',
    marginLeft: -6,
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: colors.surfaceLight,
  },
  mascotWrap: {
    marginBottom: 4,
  },
  mascotContainer: {
    width: MASCOT_SIZE,
    height: MASCOT_SIZE,
    position: 'relative',
  },
  mascot: {
    width: MASCOT_SIZE,
    height: MASCOT_SIZE,
  },
  nameLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.grassGreen,
    opacity: 0.7,
  },
});
