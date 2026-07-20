import React from 'react';
import {View, Text, StyleSheet, SafeAreaView} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {colors} from '../../shared/theme/colors';
import {spacing} from '../../shared/theme/spacing';
import {GradientButton} from '../../shared/components/GradientButton';

const TOTAL_STEPS = 11;

interface OnboardingLayoutProps {
  step: number;
  children: React.ReactNode;
  onContinue?: () => void;
  continueLabel?: string;
  continueDisabled?: boolean;
  showButton?: boolean;
  showProgress?: boolean;
}

export function OnboardingLayout({
  step,
  children,
  onContinue,
  continueLabel = 'Continue',
  continueDisabled = false,
  showButton = true,
  showProgress = true,
}: OnboardingLayoutProps) {
  const progress = step / TOTAL_STEPS;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        {showProgress && (
          <View style={styles.progressContainer}>
            <View style={styles.progressTrack}>
              <LinearGradient
                colors={[colors.grassGreen, colors.grassGreenLight]}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 0}}
                style={[styles.progressFill, {width: `${progress * 100}%`}]}
              />
            </View>
          </View>
        )}

        <View style={styles.content}>{children}</View>

        {showButton && onContinue && (
          <View style={styles.buttonContainer}>
            <GradientButton
              title={continueLabel}
              onPress={onContinue}
              disabled={continueDisabled}
              style={styles.button}
            />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },
  progressContainer: {
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  progressTrack: {
    height: 6,
    backgroundColor: colors.surfaceLight,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    borderRadius: 3,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  buttonContainer: {
    paddingBottom: spacing.lg,
  },
  button: {
    width: '100%',
  },
});
