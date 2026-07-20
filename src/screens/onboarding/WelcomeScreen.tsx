import React from 'react';
import {View, Text, Image, StyleSheet} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {OnboardingStackParamList} from '../../app/navigation/types';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {OnboardingLayout} from './OnboardingLayout';
import {colors} from '../../shared/theme/colors';
import {spacing} from '../../shared/theme/spacing';
import {Settings} from '../../db/settingsRepository';

const mascotImage = require('../../../assets/sproutly-sprout-default.png');

type Nav = NativeStackNavigationProp<OnboardingStackParamList, 'Welcome'>;

export function WelcomeScreen() {
  const navigation = useNavigation<Nav>();

  function handleContinue() {
    ReactNativeHapticFeedback.trigger('impactMedium', {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });
    navigation.navigate('PlantSeeds');
  }

  return (
    <OnboardingLayout
      step={1}
      onContinue={handleContinue}
      continueLabel="Let's plant!"
      showProgress={false}>
      <View style={styles.container}>
        <View style={styles.mascotContainer}>
          <Image
            source={mascotImage}
            style={styles.mascot}
            resizeMode="contain"
          />
        </View>

        <Text style={styles.title}>Your Digital Garden Awaits</Text>

        <Text style={styles.subtitle}>
          {'Less screen time. More life.\nWatch your garden grow.'}
        </Text>

        <Text style={styles.plants}>{'🌱 🌿 🌻 🌳'}</Text>
      </View>
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingHorizontal: spacing.md,
  },
  mascotContainer: {
    marginBottom: spacing.xl,
    alignItems: 'center',
  },
  mascot: {
    width: 200,
    height: 200,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  subtitle: {
    fontSize: 17,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 26,
    marginBottom: spacing.lg,
  },
  plants: {
    fontSize: 28,
    letterSpacing: 4,
    textAlign: 'center',
  },
});
