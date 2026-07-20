import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {colors} from '../../../shared/theme/colors';
import {useTheme} from '../../../shared/theme/ThemeContext';
import {spacing} from '../../../shared/theme/spacing';
import type {GardenGridState} from '../gardenGridState';
import {GardenGrid} from '../gardenGridState';
import {rarityColor, type PlantSpecies} from '../plantSpecies';

interface SeedPickerModalProps {
  visible: boolean;
  gridState: GardenGridState;
  onSelectSeed: (speciesId: string) => void;
  onClose: () => void;
}

export function SeedPickerModal({visible, gridState, onSelectSeed, onClose}: SeedPickerModalProps) {
  const { theme: tc } = useTheme();
  const seedList = GardenGrid.getSeedList(gridState);
  const totalSeeds = GardenGrid.getTotalSeeds(gridState);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, {backgroundColor: colors.surface}]}>
          {/* Handle bar */}
          <View style={[styles.handleBar, {backgroundColor: colors.textMuted}]} />

          <Text style={[styles.title, {color: colors.textPrimary}]}>Choose a Seed</Text>
          <Text style={[styles.subtitle, {color: colors.textMuted}]}>
            {totalSeeds} seed{totalSeeds !== 1 ? 's' : ''} in your inventory
          </Text>

          {seedList.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>🌰</Text>
              <Text style={styles.emptyText}>No seeds yet!</Text>
              <Text style={styles.emptyHint}>
                Complete focus sessions to earn seeds
              </Text>
            </View>
          ) : (
            <ScrollView
              style={styles.seedList}
              showsVerticalScrollIndicator={false}>
              {seedList.map(({species, count}) => (
                <SeedRow
                  key={species.id}
                  species={species}
                  count={count}
                  onSelect={() => onSelectSeed(species.id)}
                />
              ))}
            </ScrollView>
          )}

          <TouchableOpacity style={[styles.closeButton, {backgroundColor: colors.surfaceLight}]} onPress={onClose}>
            <Text style={[styles.closeButtonText, {color: colors.textSecondary}]}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

function SeedRow({
  species,
  count,
  onSelect,
}: {
  species: PlantSpecies;
  count: number;
  onSelect: () => void;
}) {
  const rColor = rarityColor(species.rarity);
  const matureEmoji = species.emoji.mature;

  return (
    <TouchableOpacity
      style={styles.seedRow}
      activeOpacity={0.7}
      onPress={() => {
        ReactNativeHapticFeedback.trigger('impactLight', {
          enableVibrateFallback: true,
          ignoreAndroidSystemSettings: false,
        });
        onSelect();
      }}>
      <View style={styles.seedIconWrap}>
        <Text style={styles.seedIcon}>{matureEmoji}</Text>
      </View>

      <View style={styles.seedInfo}>
        <Text style={styles.seedName}>{species.name}</Text>
        <View style={styles.seedMeta}>
          <View style={[styles.rarityBadge, {backgroundColor: `${rColor}20`}]}>
            <Text style={[styles.rarityText, {color: rColor}]}>
              {species.rarity}
            </Text>
          </View>
          <Text style={styles.seedDays}>{species.growthDays}d to grow</Text>
        </View>
      </View>

      <View style={styles.seedCountWrap}>
        <Text style={styles.seedCount}>x{count}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    maxHeight: '70%',
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.textMuted,
    alignSelf: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: spacing.md,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emptyEmoji: {
    fontSize: 40,
    marginBottom: spacing.sm,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 4,
  },
  emptyHint: {
    fontSize: 13,
    color: colors.textMuted,
  },
  seedList: {
    maxHeight: 300,
  },
  seedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceLight,
    borderRadius: 14,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  seedIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  seedIcon: {
    fontSize: 24,
  },
  seedInfo: {
    flex: 1,
  },
  seedName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 3,
  },
  seedMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  rarityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  rarityText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  seedDays: {
    fontSize: 11,
    color: colors.textMuted,
  },
  seedCountWrap: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginLeft: spacing.sm,
  },
  seedCount: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.grassGreen,
  },
  closeButton: {
    marginTop: spacing.md,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: colors.surfaceLight,
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textSecondary,
  },
});
