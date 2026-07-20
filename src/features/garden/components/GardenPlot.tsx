import React, {useEffect, useRef} from 'react';
import {View, Text, StyleSheet} from 'react-native';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
  withRepeat,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import {colors} from '../../../shared/theme/colors';
import {useTheme} from '../../../shared/theme/ThemeContext';
import type {PlotState} from '../gardenGridState';
import {getSpeciesById, type PlotGrowthStage} from '../plantSpecies';
import {IsoTile, type TileType} from '../isometric/IsoTile';
import {IsoPlantSprite} from '../isometric/IsoPlantSprite';

// Stage order for detecting upgrades
const STAGE_ORDER: PlotGrowthStage[] = ['seed', 'sprout', 'growing', 'mature'];

interface IsometricPlotProps {
  plot: PlotState;
  tileWidth: number;
  tileHeight: number;
  tileType: TileType;
}

export function IsometricPlot({plot, tileWidth, tileHeight, tileType}: IsometricPlotProps) {
  const { theme: tc } = useTheme();
  const scale = useSharedValue(1);
  const bounce = useSharedValue(0);
  const glowOpacity = useSharedValue(0);
  const evolveScale = useSharedValue(1);

  // Track previous stage for evolution detection
  const prevStageRef = useRef<PlotGrowthStage | null>(plot.plant?.stage ?? null);

  // ── Detect stage-up and play evolution animation ──────────────────
  useEffect(() => {
    const currentStage = plot.plant?.stage ?? null;
    const prevStage = prevStageRef.current;

    if (
      currentStage &&
      prevStage &&
      currentStage !== prevStage &&
      STAGE_ORDER.indexOf(currentStage) > STAGE_ORDER.indexOf(prevStage)
    ) {
      ReactNativeHapticFeedback.trigger('notificationSuccess', {
        enableVibrateFallback: true,
        ignoreAndroidSystemSettings: false,
      });

      // Pop-in scale
      evolveScale.value = 0.3;
      evolveScale.value = withSequence(
        withTiming(0.3, {duration: 50}),
        withSpring(1.35, {damping: 6, stiffness: 300}),
        withSpring(1.0, {damping: 8, stiffness: 200}),
      );

      // Glow pulse
      glowOpacity.value = 0;
      glowOpacity.value = withSequence(
        withTiming(0.8, {duration: 200}),
        withTiming(0, {duration: 600, easing: Easing.out(Easing.ease)}),
      );
    }

    prevStageRef.current = currentStage;
  }, [plot.plant?.stage]); // eslint-disable-line react-hooks/exhaustive-deps

  // Gentle sway for growing/mature plants
  useEffect(() => {
    if (plot.plant && (plot.plant.stage === 'growing' || plot.plant.stage === 'mature')) {
      bounce.value = withRepeat(
        withSequence(
          withTiming(3, {duration: 2000, easing: Easing.inOut(Easing.ease)}),
          withTiming(-3, {duration: 2000, easing: Easing.inOut(Easing.ease)}),
        ),
        -1,
        true,
      );
    } else {
      bounce.value = withTiming(0, {duration: 300});
    }
  }, [plot.plant?.stage, bounce]);

  const plantAnimStyle = useAnimatedStyle(() => ({
    transform: [
      {scale: scale.value * evolveScale.value},
      {rotate: `${bounce.value}deg`},
    ],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
    transform: [{scale: 1.0 + glowOpacity.value * 0.3}],
  }));

  // Press animation is triggered externally via the grid's touch handler

  const species = plot.plant ? getSpeciesById(plot.plant.speciesId) : null;
  const isMature = plot.plant?.stage === 'mature';
  const isWilting = plot.plant?.stage === 'wilting';
  const isDead = plot.plant?.stage === 'dead';
  const spriteHeight = tileHeight * 1.5;

  // Push sprites down so they sit ON the tile face center, not at the top edge.
  // Negative margin creates overlap between sprite area and tile below it.
  const spriteOverlap = Math.round(tileHeight * 0.45);

  return (
    <View style={{alignItems: 'center'}}>

      {/* Plant sprite — pushed down onto tile face */}
      {plot.plant && !plot.locked && (
        <View style={{height: spriteHeight, justifyContent: 'flex-end', alignItems: 'center', marginBottom: -spriteOverlap, zIndex: 2}}>
          {/* Glow behind plant on evolution */}
          <Animated.View
            style={[
              styles.glow,
              glowStyle,
              {
                width: tileWidth * 0.6,
                height: tileWidth * 0.6,
                borderRadius: tileWidth * 0.3,
                backgroundColor: isMature ? `${colors.sunYellow}80` : `${colors.grassGreen}80`,
              },
            ]}
            pointerEvents="none"
          />
          <Animated.View style={plantAnimStyle}>
            <IsoPlantSprite
              speciesId={plot.plant.speciesId}
              stage={plot.plant.stage}
              tileWidth={tileWidth}
            />
          </Animated.View>
        </View>
      )}

      {/* Empty plot "+" — also shifted onto tile */}
      {!plot.plant && !plot.locked && (
        <View style={{height: spriteHeight, justifyContent: 'flex-end', alignItems: 'center', marginBottom: -spriteOverlap, zIndex: 2}}>
          <Text style={styles.plusIcon}>+</Text>
        </View>
      )}

      {/* Locked icon — shifted onto tile */}
      {plot.locked && (
        <View style={{height: spriteHeight, justifyContent: 'flex-end', alignItems: 'center', marginBottom: -spriteOverlap, zIndex: 2}}>
          <Text style={styles.lockIcon}>🔒</Text>
        </View>
      )}

      {/* The isometric terrain tile */}
      <IsoTile tileWidth={tileWidth} tileHeight={tileHeight} type={tileType} />

      {/* Harvest badge — small gold dot */}
      {isMature && (
        <View style={[styles.harvestBadge, {top: spriteHeight - 4, right: tileWidth * 0.1}]}>
          <Text style={styles.harvestBadgeText}>!</Text>
        </View>
      )}

      {/* Progress bar below tile */}
      {plot.plant && !isMature && !isWilting && !isDead && species && (
        <View style={[styles.progressBar, {width: tileWidth * 0.6}]}>
          <View
            style={[
              styles.progressFill,
              {width: `${Math.min(100, (plot.plant.growthPoints / species.growthDays) * 100)}%`},
            ]}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  glow: {
    position: 'absolute',
    alignSelf: 'center',
  },
  lockIcon: {
    fontSize: 14,
    opacity: 0.35,
    marginBottom: 4,
  },
  plusIcon: {
    fontSize: 16,
    color: `${colors.grassGreen}66`,
    fontWeight: '300',
    marginBottom: 4,
  },
  harvestBadge: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.sunYellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  harvestBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    color: colors.background,
  },
  progressBar: {
    height: 3,
    backgroundColor: colors.border,
    borderRadius: 2,
    overflow: 'hidden',
    marginTop: 2,
  },
  progressFill: {
    height: 3,
    backgroundColor: colors.grassGreen,
    borderRadius: 2,
  },
});
