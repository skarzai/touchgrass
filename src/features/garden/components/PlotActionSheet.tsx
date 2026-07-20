import React from 'react';
import {View, Text, StyleSheet, Modal, TouchableOpacity} from 'react-native';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {colors} from '../../../shared/theme/colors';
import {useTheme} from '../../../shared/theme/ThemeContext';
import {spacing} from '../../../shared/theme/spacing';
import type {PlotState} from '../gardenGridState';
import {getSpeciesById, rarityColor} from '../plantSpecies';

interface PlotActionSheetProps {
  visible: boolean;
  plot: PlotState | null;
  onWater: () => void;
  onHarvest: () => void;
  onRemoveDead: () => void;
  onUnlock: () => void;
  onClose: () => void;
}

export function PlotActionSheet({
  visible,
  plot,
  onWater,
  onHarvest,
  onRemoveDead,
  onUnlock,
  onClose,
}: PlotActionSheetProps) {
  const { theme: tc } = useTheme();
  if (!plot) return null;

  const species = plot.plant ? getSpeciesById(plot.plant.speciesId) : null;
  const rColor = species ? rarityColor(species.rarity) : colors.textMuted;

  const triggerAction = (action: () => void) => {
    ReactNativeHapticFeedback.trigger('impactMedium', {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });
    action();
  };

  // ── Locked plot ──────────────────────────────────────────────────
  if (plot.locked) {
    return (
      <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose}>
          <View style={[styles.sheet, {backgroundColor: colors.surface}]}>
            <Text style={styles.sheetEmoji}>🔒</Text>
            <Text style={[styles.sheetTitle, {color: colors.textPrimary}]}>Locked Plot</Text>
            <Text style={[styles.sheetDesc, {color: colors.textMuted}]}>
              Spend leaves to unlock this plot!
            </Text>
            <ActionButton
              label="Unlock (50 🍃)"
              emoji="🔓"
              color={colors.grassGreen}
              onPress={() => triggerAction(onUnlock)}
            />
            <ActionButton
              label="Close"
              emoji=""
              color={colors.textMuted}
              onPress={onClose}
              subtle
            />
          </View>
        </TouchableOpacity>
      </Modal>
    );
  }

  // ── Plot with plant ──────────────────────────────────────────────
  if (plot.plant && species) {
    const stage = plot.plant.stage;
    const isWatered = plot.plant.wateredToday;
    const progress = Math.round((plot.plant.growthPoints / species.growthDays) * 100);

    return (
      <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose}>
          <View style={[styles.sheet, {backgroundColor: colors.surface}]}>
            <Text style={styles.sheetEmoji}>
              {species.emoji[stage] || '🌱'}
            </Text>
            <Text style={[styles.sheetTitle, {color: colors.textPrimary}]}>{species.name}</Text>
            <View style={[styles.rarityBadge, {backgroundColor: `${rColor}20`}]}>
              <Text style={[styles.rarityText, {color: rColor}]}>
                {species.rarity}
              </Text>
            </View>

            {/* Status info */}
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Stage:</Text>
              <Text style={styles.infoValue}>{stage}</Text>
            </View>
            {stage !== 'dead' && stage !== 'mature' && stage !== 'wilting' && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Growth:</Text>
                <Text style={styles.infoValue}>{Math.min(100, progress)}%</Text>
              </View>
            )}
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Watered:</Text>
              <Text style={styles.infoValue}>{isWatered ? '💧 Yes' : '❌ No'}</Text>
            </View>

            {/* Actions based on state */}
            {(stage === 'seed' || stage === 'sprout' || stage === 'growing') && !isWatered && (
              <ActionButton
                label="Water This Plant"
                emoji="💧"
                color={colors.skyBlue}
                onPress={() => triggerAction(onWater)}
              />
            )}
            {(stage === 'mature' || stage === 'wilting') && (
              <ActionButton
                label="Harvest!"
                emoji="🌾"
                color={colors.sunYellow}
                onPress={() => triggerAction(onHarvest)}
              />
            )}
            {stage === 'dead' && (
              <ActionButton
                label="Remove Dead Plant"
                emoji="🗑️"
                color={colors.error}
                onPress={() => triggerAction(onRemoveDead)}
              />
            )}
            <ActionButton
              label="Close"
              emoji=""
              color={colors.textMuted}
              onPress={onClose}
              subtle
            />
          </View>
        </TouchableOpacity>
      </Modal>
    );
  }

  // ── Empty plot (shouldn't normally show, handled by seed picker) ─
  return null;
}

function ActionButton({
  label,
  emoji,
  color,
  onPress,
  subtle = false,
}: {
  label: string;
  emoji: string;
  color: string;
  onPress: () => void;
  subtle?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[
        styles.actionButton,
        subtle ? styles.actionButtonSubtle : {backgroundColor: `${color}18`},
      ]}
      activeOpacity={0.7}
      onPress={onPress}>
      {emoji ? <Text style={styles.actionEmoji}>{emoji}</Text> : null}
      <Text style={[styles.actionLabel, {color: subtle ? colors.textMuted : color}]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: `${colors.background}DD`,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: spacing.lg,
    width: '100%',
    maxWidth: 320,
    alignItems: 'center',
  },
  sheetEmoji: {
    fontSize: 48,
    marginBottom: spacing.sm,
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  sheetDesc: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  rarityBadge: {
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 10,
    marginBottom: spacing.md,
  },
  rarityText: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingVertical: 6,
    paddingHorizontal: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoLabel: {
    fontSize: 13,
    color: colors.textMuted,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  actionButtonSubtle: {
    backgroundColor: 'transparent',
  },
  actionEmoji: {
    fontSize: 18,
  },
  actionLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
});
