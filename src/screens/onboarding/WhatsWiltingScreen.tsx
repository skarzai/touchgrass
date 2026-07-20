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

type Nav = NativeStackNavigationProp<OnboardingStackParamList, 'WhatsWilting'>;

interface WiltOption {
  emoji: string;
  label: string;
  value: string;
}

const WILT_OPTIONS: WiltOption[] = [
  {
    emoji: '🥀',
    label: 'I procrastinate instead of doing what matters',
    value: 'procrastinate',
  },
  {
    emoji: '🍂',
    label: 'My sleep schedule is a mess',
    value: 'sleep',
  },
  {
    emoji: '🪹',
    label: 'I feel drained after scrolling',
    value: 'drained',
  },
  {
    emoji: '🍃',
    label: "I'm missing real moments",
    value: 'moments',
  },
  {
    emoji: '🌫️',
    label: 'My focus has gotten worse',
    value: 'focus',
  },
];

export function WhatsWiltingScreen() {
  const navigation = useNavigation<Nav>();
  const [selected, setSelected] = useState<string[]>([]);

  function toggleOption(value: string) {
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
    Settings.setOnboardingEffects(selected);
    navigation.navigate('SoilCheck');
  }

  return (
    <OnboardingLayout
      step={3}
      onContinue={handleContinue}
      continueDisabled={selected.length === 0}>
      <View style={styles.container}>
        <Text style={styles.title}>What's been wilting?</Text>
        <Text style={styles.subtitle}>
          No judgment — just honest gardening
        </Text>

        <View style={styles.list}>
          {WILT_OPTIONS.map(option => {
            const isSelected = selected.includes(option.value);
            return (
              <TouchableOpacity
                key={option.value}
                style={[styles.card, isSelected && styles.cardSelected]}
                onPress={() => toggleOption(option.value)}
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
  list: {
    gap: spacing.sm,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceLight,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'transparent',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  cardSelected: {
    borderColor: colors.grassGreen,
    backgroundColor: colors.surfaceElevated,
  },
  cardEmoji: {
    fontSize: 26,
  },
  cardLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: colors.textSecondary,
    lineHeight: 21,
  },
  cardLabelSelected: {
    color: colors.textPrimary,
  },
});
