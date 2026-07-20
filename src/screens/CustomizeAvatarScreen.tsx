import React, {useState, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import {colors} from '../shared/theme/colors';
import {useTheme} from '../shared/theme/ThemeContext';
import {typography} from '../shared/theme/typography';
import {spacing} from '../shared/theme/spacing';
import {BrainAvatar} from '../features/avatar/BrainAvatar';
import {useBrainHealth} from '../features/avatar/useBrainHealth';
import {GradientCard} from '../shared/components/GradientCard';
import {Settings} from '../db/settingsRepository';
import {
  ACCESSORIES,
  SLOT_LABELS,
  getAccessoriesBySlot,
  getUnlockLabel,
  type AccessorySlot,
  type Accessory,
  type UnlockCondition,
} from '../features/avatar/accessories';
import {Garden} from '../features/garden/gardenState';
import {AccessoryPreview} from '../features/avatar/AccessoryPreview';
import {ACCESSORIES_SVG} from '../features/avatar/AccessoryOverlay';

const SLOTS: AccessorySlot[] = ['hat', 'face', 'neck', 'effect'];

function isUnlocked(unlock: UnlockCondition): boolean {
  switch (unlock.type) {
    case 'free':
      return true;
    case 'streak':
      return Garden.getState().streakDays >= unlock.days;
    case 'focusSessions':
      return Settings.getFocusSessionsCompleted() >= unlock.count;
    case 'examSessions':
      return Settings.getExamSessionsCompleted() >= unlock.count;
    case 'pro':
      return Settings.isPro();
    default:
      return false;
  }
}

export function CustomizeAvatarScreen() {
  useTheme();
  const {healthScore, brainState} = useBrainHealth();
  const [equipped, setEquipped] = useState(Settings.getEquippedAccessories());
  const [activeSlot, setActiveSlot] = useState<AccessorySlot>('hat');

  const handleEquip = useCallback(
    (accessory: Accessory) => {
      if (!isUnlocked(accessory.unlock)) {
        const label = getUnlockLabel(accessory.unlock);
        Alert.alert(
          '🔒 Locked',
          `Unlock this by earning: ${label}`,
          [{text: 'Got it'}],
        );
        return;
      }

      // Toggle: if already equipped, unequip
      const newId =
        equipped[accessory.slot] === accessory.id ? null : accessory.id;
      Settings.setEquippedAccessory(accessory.slot, newId);
      setEquipped(Settings.getEquippedAccessories());
    },
    [equipped],
  );

  const slotAccessories = getAccessoriesBySlot(activeSlot);

  return (
    <ScrollView
      style={[styles.container, {backgroundColor: colors.background}]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}>
      {/* Live preview */}
      <View style={styles.previewSection}>
        <BrainAvatar
          healthScore={healthScore}
          brainState={brainState}
          size={180}
          equippedAccessories={equipped}
        />
        <Text style={[styles.previewLabel, {color: colors.textMuted}]}>Tap items below to try them on</Text>
      </View>

      {/* Slot tabs */}
      <View style={styles.slotTabs}>
        {SLOTS.map(slot => {
          const info = SLOT_LABELS[slot];
          const isActive = activeSlot === slot;
          return (
            <TouchableOpacity
              key={slot}
              style={[styles.slotTab, {backgroundColor: colors.surface, borderColor: colors.border}, isActive && styles.slotTabActive, isActive && {backgroundColor: colors.surfaceLight, borderColor: colors.grassGreen}]}
              onPress={() => setActiveSlot(slot)}>
              <Text style={styles.slotTabEmoji}>{info.emoji}</Text>
              <Text
                style={[
                  styles.slotTabLabel,
                  {color: colors.textMuted},
                  isActive && styles.slotTabLabelActive,
                  isActive && {color: colors.grassGreen},
                ]}>
                {info.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Accessory grid */}
      <GradientCard style={styles.gridCard}>
        {/* "None" option to clear slot */}
        <View style={styles.grid}>
          <TouchableOpacity
            style={[
              styles.accessoryCell,
              {backgroundColor: colors.surface, borderColor: colors.border},
              !equipped[activeSlot] && styles.accessoryCellEquipped,
            ]}
            onPress={() => {
              Settings.setEquippedAccessory(activeSlot, null);
              setEquipped(Settings.getEquippedAccessories());
            }}>
            <Text style={styles.accessoryEmoji}>❌</Text>
            <Text style={[styles.accessoryName, {color: colors.textPrimary}]}>None</Text>
          </TouchableOpacity>

          {slotAccessories.map(acc => {
            const unlocked = isUnlocked(acc.unlock);
            const isEquipped = equipped[acc.slot] === acc.id;

            return (
              <TouchableOpacity
                key={acc.id}
                style={[
                  styles.accessoryCell,
                  {backgroundColor: colors.surface, borderColor: colors.border},
                  isEquipped && styles.accessoryCellEquipped,
                  !unlocked && styles.accessoryCellLocked,
                ]}
                onPress={() => handleEquip(acc)}
                activeOpacity={0.7}>
                {unlocked && ACCESSORIES_SVG[acc.id] ? (
                  <AccessoryPreview accessoryId={acc.id} size={44} />
                ) : (
                  <Text style={styles.accessoryEmoji}>
                    {unlocked ? acc.emoji : '🔒'}
                  </Text>
                )}
                <Text
                  style={[
                    styles.accessoryName,
                    {color: colors.textPrimary},
                    !unlocked && styles.accessoryNameLocked,
                    !unlocked && {color: colors.textMuted},
                  ]}
                  numberOfLines={1}>
                  {acc.name}
                </Text>
                {!unlocked && (
                  <Text style={styles.unlockHint} numberOfLines={1}>
                    {getUnlockLabel(acc.unlock)}
                  </Text>
                )}
                {isEquipped && (
                  <View style={[styles.equippedBadge, {backgroundColor: colors.grassGreen}]}>
                    <Text style={styles.equippedBadgeText}>✓</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </GradientCard>

      {/* Currently equipped summary */}
      <GradientCard style={styles.summaryCard}>
        <Text style={[styles.summaryTitle, {color: colors.textPrimary}]}>Currently Wearing</Text>
        <View style={styles.summaryRow}>
          {SLOTS.map(slot => {
            const accId = equipped[slot];
            const acc = accId
              ? ACCESSORIES.find(a => a.id === accId)
              : null;
            return (
              <View key={slot} style={styles.summaryItem}>
                <Text style={styles.summaryEmoji}>
                  {acc ? acc.emoji : '—'}
                </Text>
                <Text style={[styles.summarySlot, {color: colors.textMuted}]}>
                  {SLOT_LABELS[slot].label}
                </Text>
              </View>
            );
          })}
        </View>
      </GradientCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },

  // Preview
  previewSection: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  previewLabel: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.sm,
  },

  // Slot tabs
  slotTabs: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  slotTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  slotTabActive: {
    backgroundColor: colors.surfaceLight,
    borderColor: colors.grassGreen,
  },
  slotTabEmoji: {
    fontSize: 20,
    marginBottom: 2,
  },
  slotTabLabel: {
    ...typography.caption,
    color: colors.textMuted,
    fontWeight: '600',
  },
  slotTabLabelActive: {
    color: colors.grassGreen,
  },

  // Accessory grid
  gridCard: {
    marginBottom: spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  accessoryCell: {
    width: '30%',
    flexGrow: 1,
    flexBasis: '28%',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    position: 'relative',
  },
  accessoryCellEquipped: {
    borderColor: colors.grassGreen,
    backgroundColor: `${colors.grassGreen}15`,
  },
  accessoryCellLocked: {
    opacity: 0.55,
  },
  accessoryEmoji: {
    fontSize: 32,
    marginBottom: 4,
  },
  accessoryName: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '600',
    textAlign: 'center',
  },
  accessoryNameLocked: {
    color: colors.textMuted,
  },
  unlockHint: {
    fontSize: 9,
    color: colors.sunYellow,
    textAlign: 'center',
    marginTop: 2,
  },
  equippedBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.grassGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  equippedBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
  },

  // Summary
  summaryCard: {
    marginBottom: spacing.md,
  },
  summaryTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  summaryItem: {
    alignItems: 'center',
    gap: 4,
  },
  summaryEmoji: {
    fontSize: 28,
  },
  summarySlot: {
    ...typography.caption,
    color: colors.textMuted,
  },
});
