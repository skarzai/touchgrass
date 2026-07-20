import React, {useState} from 'react';
import {View, Text, TouchableOpacity, StyleSheet} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {OnboardingStackParamList} from '../../app/navigation/types';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {OnboardingLayout} from './OnboardingLayout';
import {colors} from '../../shared/theme/colors';
import {spacing} from '../../shared/theme/spacing';
import {Settings} from '../../db/settingsRepository';

type Nav = NativeStackNavigationProp<OnboardingStackParamList, 'PlantSeeds'>;

interface SeedOption {
  emoji: string;
  label: string;
  value: string;
}

const SEED_OPTIONS: SeedOption[] = [
  {emoji: '🌸', label: 'Better sleep', value: 'sleep'},
  {emoji: '🌻', label: 'Deeper focus', value: 'focus'},
  {emoji: '🌿', label: 'Real connections', value: 'connections'},
  {emoji: '🌲', label: 'Less anxiety', value: 'anxiety'},
  {emoji: '🍀', label: 'More productivity', value: 'productivity'},
  {emoji: '🌾', label: 'Just exploring', value: 'exploring'},
];

export function PlantSeedsScreen() {
  const navigation = useNavigation<Nav>();
  const [selected, setSelected] = useState<string[]>([]);

  function toggleSeed(value: string) {
    ReactNativeHapticFeedback.trigger('selection', {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });
    setSelected(prev =>
      prev.includes(value) ? prev.filter(v => v !== value) : [...prev, value],
    );
  }

  function handleContinue() {
    ReactNativeHapticFeedback.trigger('impactMedium', {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });
    Settings.setOnboardingGoals(selected);
    navigation.navigate('WhatsWilting');
  }

  return (
    <OnboardingLayout
      step={2}
      onContinue={handleContinue}
      continueDisabled={selected.length === 0}>
      <View style={styles.container}>
        <Text style={styles.title}>What do you want to grow?</Text>
        <Text style={styles.subtitle}>
          Pick the seeds that matter most to you
        </Text>

        <View style={styles.grid}>
          {SEED_OPTIONS.map(option => {
            const isSelected = selected.includes(option.value);
            return (
              <TouchableOpacity
                key={option.value}
                style={[styles.card, isSelected && styles.cardSelected]}
                onPress={() => toggleSeed(option.value)}
                activeOpacity={0.75}>
                <Text style={styles.cardEmoji}>{option.emoji}</Text>
                <Text
                  style={[
                    styles.cardLabel,
                    isSelected && styles.cardLabelSelected,
                  ]}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: spacing.lg,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
    lineHeight: 22,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  card: {
    width: '47%',
    backgroundColor: colors.surfaceLight,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'transparent',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    gap: spacing.xs,
  },
  cardSelected: {
    borderColor: colors.grassGreen,
    backgroundColor: colors.surfaceElevated,
  },
  cardEmoji: {
    fontSize: 32,
  },
  cardLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
    textAlign: 'center',
  },
  cardLabelSelected: {
    color: colors.grassGreenLight,
  },
});
