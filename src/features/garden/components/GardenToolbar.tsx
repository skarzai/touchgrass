import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {colors} from '../../../shared/theme/colors';
import {useTheme} from '../../../shared/theme/ThemeContext';
import {spacing} from '../../../shared/theme/spacing';
import type {GardenGridState} from '../gardenGridState';
import {GardenGrid} from '../gardenGridState';
import {TutorialTarget} from '../../tutorial/TutorialTarget';

interface GardenToolbarProps {
  gridState: GardenGridState;
  onWaterAll: () => void;
  onOpenSeedPicker: () => void;
  onOpenMarket: () => void;
}

export function GardenToolbar({gridState, onWaterAll, onOpenSeedPicker, onOpenMarket}: GardenToolbarProps) {
  const { theme: tc } = useTheme();
  const totalSeeds = GardenGrid.getTotalSeeds(gridState);
  const activePlants = GardenGrid.getActivePlantCount(gridState);
  const emptyPlots = GardenGrid.getEmptyPlotCount(gridState);

  return (
    <View style={styles.toolbar}>
      {/* Stats row */}
      <TutorialTarget tutorialId="garden_stats" style={styles.statsRow}>
        <StatChip emoji="🍃" label="Leaves" value={gridState.leaves ?? 0} color={colors.grassGreen} />
        <StatChip emoji="🌱" label="Active" value={activePlants} color={colors.skyBlue} />
        <StatChip emoji="🌰" label="Seeds" value={totalSeeds} color={colors.sunYellow} />
        <StatChip emoji="🌾" label="Grown" value={gridState.totalPlantsGrown} color={colors.coralOrange} />
      </TutorialTarget>

      {/* Action buttons */}
      <View style={styles.actionsRow}>
        <TutorialTarget tutorialId="water_btn" style={styles.actionButton}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              ReactNativeHapticFeedback.trigger('impactMedium', {
                enableVibrateFallback: true,
                ignoreAndroidSystemSettings: false,
              });
              onWaterAll();
            }}>
            <View style={styles.actionWrap}>
              <LinearGradient
                colors={[colors.skyBlue, colors.skyBlueDark]}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 0}}
                style={styles.actionGradient}>
                <Text style={styles.actionEmoji}>💧</Text>
                <Text style={styles.actionText}>Water All</Text>
              </LinearGradient>
            </View>
          </TouchableOpacity>
        </TutorialTarget>

        <TutorialTarget tutorialId="plant_btn" style={styles.actionButton}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              ReactNativeHapticFeedback.trigger('impactMedium', {
                enableVibrateFallback: true,
                ignoreAndroidSystemSettings: false,
              });
              onOpenSeedPicker();
            }}
            disabled={totalSeeds === 0 || emptyPlots === 0}>
            <View style={styles.actionWrap}>
              <LinearGradient
                colors={
                  totalSeeds > 0 && emptyPlots > 0
                    ? [colors.grassGreen, colors.grassGreenDark]
                    : [colors.surfaceElevated, colors.surfaceLight]
                }
                start={{x: 0, y: 0}}
                end={{x: 1, y: 0}}
                style={styles.actionGradient}>
                <Text style={styles.actionEmoji}>🌱</Text>
                <Text style={[
                  styles.actionText,
                  (totalSeeds === 0 || emptyPlots === 0) && styles.actionTextDisabled,
                ]}>
                  Plant
                </Text>
              </LinearGradient>
            </View>
          </TouchableOpacity>
        </TutorialTarget>

        <TutorialTarget tutorialId="market_btn" style={styles.actionButton}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              ReactNativeHapticFeedback.trigger('impactMedium', {
                enableVibrateFallback: true,
                ignoreAndroidSystemSettings: false,
              });
              onOpenMarket();
            }}>
            <View style={styles.actionWrap}>
              <LinearGradient
                colors={[colors.sunYellow, colors.sunYellowLight]}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 0}}
                style={styles.actionGradient}>
                <Text style={styles.actionEmoji}>🏪</Text>
                <Text style={[styles.actionText, {color: colors.background}]}>Market</Text>
              </LinearGradient>
            </View>
          </TouchableOpacity>
        </TutorialTarget>
      </View>
    </View>
  );
}

function StatChip({
  emoji,
  label,
  value,
  color,
}: {
  emoji: string;
  label: string;
  value: number;
  color: string;
}) {
  return (
    <View style={[styles.statChip, {backgroundColor: colors.surfaceLight}]}>
      <Text style={styles.statEmoji}>{emoji}</Text>
      <Text style={[styles.statValue, {color}]}>{value}</Text>
      <Text style={[styles.statLabel, {color: colors.textMuted}]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  statChip: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: colors.surfaceLight,
    borderRadius: 12,
    paddingVertical: spacing.sm,
    marginHorizontal: 3,
  },
  statEmoji: {
    fontSize: 16,
    marginBottom: 2,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 10,
    color: colors.textMuted,
    fontWeight: '600',
    marginTop: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
  },
  actionWrap: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  actionGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    gap: spacing.sm,
  },
  actionEmoji: {
    fontSize: 16,
    lineHeight: 20,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
    lineHeight: 18,
  },
  actionTextDisabled: {
    opacity: 0.5,
  },
});
