import React, {useCallback} from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {OnboardingStackParamList} from '../../app/navigation/types';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {OnboardingLayout} from './OnboardingLayout';
import {colors} from '../../shared/theme/colors';
import {spacing} from '../../shared/theme/spacing';

type Nav = NativeStackNavigationProp<OnboardingStackParamList, 'HowWeGrow'>;

interface PrincipleCard {
  emoji: string;
  title: string;
  body: string;
}

const PRINCIPLES: PrincipleCard[] = [
  {
    emoji: '🌱',
    title: 'Awareness, not punishment',
    body: 'See your real screen time clearly. No shaming, no guilt — just honest awareness of where your time goes.',
  },
  {
    emoji: '🌻',
    title: 'Your garden reflects you',
    body: 'Your digital garden grows when you\'re present and wilts when you scroll. Watch it thrive as you build better habits.',
  },
  {
    emoji: '🌳',
    title: 'Small steps, real growth',
    body: 'We set your first goal at half your current screen time. Sustainable change beats cold turkey every time.',
  },
];

export function HowWeGrowScreen() {
  const navigation = useNavigation<Nav>();

  const handleContinue = useCallback(() => {
    ReactNativeHapticFeedback.trigger('impactMedium', {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });
    navigation.navigate('ConnectScreenTime');
  }, [navigation]);

  return (
    <OnboardingLayout
      step={9}
      onContinue={handleContinue}
      continueLabel="One last thing">
      <View style={styles.container}>
        <Text style={styles.title}>How TouchGrass grows your garden</Text>

        {PRINCIPLES.map((card, index) => (
          <View key={index} style={styles.card}>
            <Text style={styles.cardHeading}>
              {card.emoji}{'  '}{card.title}
            </Text>
            <Text style={styles.cardBody}>{card.body}</Text>
          </View>
        ))}
      </View>
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.xs,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: colors.textPrimary,
    marginBottom: spacing.xl,
    lineHeight: 34,
  },
  card: {
    backgroundColor: colors.surfaceLight,
    borderRadius: 16,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  cardHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  cardBody: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
    marginTop: 4,
  },
});
