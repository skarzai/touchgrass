import React, {useMemo} from 'react';
import {View, Text, StyleSheet, ScrollView} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {OnboardingStackParamList} from '../../app/navigation/types';
import Animated, {FadeIn} from 'react-native-reanimated';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {OnboardingLayout} from './OnboardingLayout';
import {colors} from '../../shared/theme/colors';
import {spacing} from '../../shared/theme/spacing';
import {Settings} from '../../db/settingsRepository';

type Nav = NativeStackNavigationProp<OnboardingStackParamList, 'GardenPlot'>;

const TOTAL_SQUARES = 80;
const COLUMNS = 10;
const SQUARE_SIZE = 24;
const SQUARE_GAP = 3;
const SQUARE_RADIUS = 4;
const DIRT_BROWN = '#8B4513';

function parseAgeToNumber(age: string): number {
  switch (age) {
    case 'under-18':
      return 16;
    case '18-24':
      return 21;
    case '25-34':
      return 30;
    case '35-44':
      return 40;
    case '45+':
      return 50;
    default:
      return 21;
  }
}

type SquareType = 'lived' | 'phone' | 'remaining';

export function GardenPlotScreen() {
  const navigation = useNavigation<Nav>();

  const ageString = Settings.getOnboardingAge();
  const screenTimeHours = Settings.getOnboardingScreenTime();

  const ageNumber = parseAgeToNumber(ageString);
  const remainingYears = TOTAL_SQUARES - ageNumber;
  const phoneYears = Math.ceil((screenTimeHours / 24) * remainingYears);

  const squares = useMemo<SquareType[]>(() => {
    const result: SquareType[] = [];
    for (let i = 0; i < TOTAL_SQUARES; i++) {
      if (i < ageNumber) {
        result.push('lived');
      } else if (i < ageNumber + phoneYears) {
        result.push('phone');
      } else {
        result.push('remaining');
      }
    }
    return result;
  }, [ageNumber, phoneYears]);

  function squareColor(type: SquareType): string {
    switch (type) {
      case 'lived':
        return colors.grassGreen;
      case 'phone':
        return DIRT_BROWN;
      case 'remaining':
        return colors.surfaceElevated;
    }
  }

  function handleContinue() {
    ReactNativeHapticFeedback.trigger('impactMedium', {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });
    navigation.navigate('RainIsComing');
  }

  return (
    <OnboardingLayout
      step={7}
      onContinue={handleContinue}
      continueLabel="There's still time"
      showProgress>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>This is your garden</Text>
        <Text style={styles.subtitle}>Each square is one year of your life</Text>

        <View style={styles.gridWrapper}>
          <View style={styles.grid}>
            {squares.map((type, index) => (
              <Animated.View
                key={index}
                entering={FadeIn.duration(200).delay(index * 25)}
                style={[
                  styles.square,
                  {backgroundColor: squareColor(type)},
                ]}
              />
            ))}
          </View>
        </View>

        <View style={styles.legend}>
          <LegendRow color={colors.grassGreen} label="Years you've tended" emoji="🌿" />
          <LegendRow color={DIRT_BROWN} label="Years lost to screens" emoji="🏜️" />
          <LegendRow
            color={colors.surfaceElevated}
            label="Years still to plant"
            emoji="🌱"
          />
        </View>
      </ScrollView>
    </OnboardingLayout>
  );
}

interface LegendRowProps {
  color: string;
  label: string;
  emoji: string;
}

function LegendRow({color, label, emoji}: LegendRowProps) {
  return (
    <View style={legendStyles.row}>
      <View style={[legendStyles.swatch, {backgroundColor: color}]} />
      <Text style={legendStyles.label}>
        {emoji}{'  '}{label}
      </Text>
    </View>
  );
}

const legendStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  swatch: {
    width: 16,
    height: 16,
    borderRadius: SQUARE_RADIUS,
    marginRight: spacing.sm,
  },
  label: {
    fontSize: 14,
    color: colors.textSecondary,
  },
});

const styles = StyleSheet.create({
  scrollContent: {
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.lg,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  gridWrapper: {
    marginBottom: spacing.xl,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: COLUMNS * SQUARE_SIZE + (COLUMNS - 1) * SQUARE_GAP,
    gap: SQUARE_GAP,
  },
  square: {
    width: SQUARE_SIZE,
    height: SQUARE_SIZE,
    borderRadius: SQUARE_RADIUS,
  },
  legend: {
    alignSelf: 'flex-start',
    paddingLeft: spacing.sm,
  },
});
