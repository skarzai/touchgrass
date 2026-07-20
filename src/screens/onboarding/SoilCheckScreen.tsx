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

type Nav = NativeStackNavigationProp<OnboardingStackParamList, 'SoilCheck'>;

interface AgeOption {
  label: string;
  value: string;
}

interface HourOption {
  label: string;
  value: number;
}

const AGE_OPTIONS: AgeOption[] = [
  {label: '< 18', value: 'under-18'},
  {label: '18-24', value: '18-24'},
  {label: '25-34', value: '25-34'},
  {label: '35-44', value: '35-44'},
  {label: '45+', value: '45+'},
];

const HOUR_OPTIONS: HourOption[] = [
  {label: '2h', value: 2},
  {label: '3h', value: 3},
  {label: '4h', value: 4},
  {label: '5h', value: 5},
  {label: '6h', value: 6},
  {label: '8h', value: 8},
  {label: '10h+', value: 10},
];

interface DynamicMessage {
  text: string;
  color: string;
}

function getDynamicMessage(hours: number | null): DynamicMessage | null {
  if (hours === null) return null;
  if (hours <= 3) {
    return {text: 'Your garden looks healthy! 🌱', color: colors.grassGreen};
  }
  if (hours <= 5) {
    return {text: 'Your garden could use some rain 🌧️', color: colors.sunYellow};
  }
  if (hours <= 8) {
    return {text: 'Drought conditions detected 🏜️', color: colors.coralOrange};
  }
  return {text: 'Your garden needs emergency care 🚨', color: colors.error};
}

export function SoilCheckScreen() {
  const navigation = useNavigation<Nav>();
  const [selectedAge, setSelectedAge] = useState<string | null>(null);
  const [selectedHours, setSelectedHours] = useState<number | null>(null);

  const dynamicMessage = getDynamicMessage(selectedHours);
  const canContinue = selectedAge !== null && selectedHours !== null;

  function handleAgeSelect(value: string) {
    ReactNativeHapticFeedback.trigger('selection', {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });
    setSelectedAge(value);
  }

  function handleHoursSelect(value: number) {
    ReactNativeHapticFeedback.trigger('selection', {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });
    setSelectedHours(value);
  }

  function handleContinue() {
    if (selectedAge === null || selectedHours === null) return;
    ReactNativeHapticFeedback.trigger('impactMedium', {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });
    Settings.setOnboardingAge(selectedAge);
    Settings.setOnboardingScreenTime(selectedHours);
    Settings.setDailyGoalMs(selectedHours * 0.5 * 3600000);
    navigation.navigate('GardenForecast');
  }

  return (
    <OnboardingLayout
      step={4}
      onContinue={handleContinue}
      continueDisabled={!canContinue}>
      <View style={styles.container}>
        <Text style={styles.title}>Quick garden check</Text>
        <Text style={styles.subtitle}>
          Let's see what we're working with
        </Text>

        {/* Section 1 — Age */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>How old are you?</Text>
          <View style={styles.pillRow}>
            {AGE_OPTIONS.map(option => {
              const isSelected = selectedAge === option.value;
              return (
                <TouchableOpacity
                  key={option.value}
                  style={[styles.pill, isSelected && styles.pillSelected]}
                  onPress={() => handleAgeSelect(option.value)}
                  activeOpacity={0.75}>
                  <Text
                    style={[
                      styles.pillText,
                      isSelected && styles.pillTextSelected,
                    ]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Section 2 — Screen time */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Daily screen time?</Text>

          <View style={styles.hoursDisplay}>
            <Text style={styles.hoursNumber}>
              {selectedHours !== null ? `${selectedHours}h` : '--'}
            </Text>
            <Text style={styles.hoursUnit}>per day</Text>
          </View>

          <View style={styles.pillRow}>
            {HOUR_OPTIONS.map(option => {
              const isSelected = selectedHours === option.value;
              return (
                <TouchableOpacity
                  key={option.value}
                  style={[styles.pill, isSelected && styles.pillSelected]}
                  onPress={() => handleHoursSelect(option.value)}
                  activeOpacity={0.75}>
                  <Text
                    style={[
                      styles.pillText,
                      isSelected && styles.pillTextSelected,
                    ]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {dynamicMessage !== null && (
            <Text style={[styles.dynamicMessage, {color: dynamicMessage.color}]}>
              {dynamicMessage.text}
            </Text>
          )}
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
  section: {
    marginBottom: spacing.xl,
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  pill: {
    backgroundColor: colors.surfaceLight,
    borderRadius: 999,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  pillSelected: {
    backgroundColor: colors.grassGreen,
    borderColor: colors.grassGreen,
  },
  pillText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  pillTextSelected: {
    color: '#FFFFFF',
  },
  hoursDisplay: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  hoursNumber: {
    fontSize: 56,
    fontWeight: '800',
    color: colors.grassGreen,
    lineHeight: 64,
  },
  hoursUnit: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  dynamicMessage: {
    fontSize: 15,
    fontWeight: '600',
    marginTop: spacing.md,
    textAlign: 'center',
  },
});
