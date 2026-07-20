import React, {useContext, useCallback} from 'react';
import {View, Text, Image, StyleSheet} from 'react-native';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {OnboardingLayout} from './OnboardingLayout';
import {OnboardingContext} from '../../app/navigation/RootNavigator';
import {colors} from '../../shared/theme/colors';
import {spacing} from '../../shared/theme/spacing';
import {Settings} from '../../db/settingsRepository';

const mascotImage = require('../../../assets/sproutly-sprout-default.png');

export function GardenPlantedScreen() {
  const {completeOnboarding} = useContext(OnboardingContext);
  const sproutlyName = Settings.getSproutlyName();

  const handleStartGrowing = useCallback(() => {
    ReactNativeHapticFeedback.trigger('notificationSuccess', {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });
    completeOnboarding();
  }, [completeOnboarding]);

  return (
    <OnboardingLayout
      step={11}
      showProgress={false}
      onContinue={handleStartGrowing}
      continueLabel={`Let's grow, ${sproutlyName}!`}>
      <View style={styles.container}>
        <Text style={styles.title}>{sproutlyName}'s garden is ready</Text>

        <Text style={styles.subtitle}>
          {'Your clock starts now \u2014 yesterday doesn\u2019t count.\nEvery minute offline is a drop of rain.'}
        </Text>

        <View style={styles.mascotContainer}>
          <Image
            source={mascotImage}
            style={styles.mascot}
            resizeMode="contain"
          />
        </View>

        <Text style={styles.plants}>{'🌱  🌿  🌻  🌸  🌳'}</Text>
      </View>
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingHorizontal: spacing.md,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: colors.grassGreen,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: spacing.xl,
  },
  mascotContainer: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  mascot: {
    width: 180,
    height: 180,
  },
  plants: {
    fontSize: 28,
    textAlign: 'center',
    letterSpacing: 2,
  },
});
