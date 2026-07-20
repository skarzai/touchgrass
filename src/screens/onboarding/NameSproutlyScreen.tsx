import React, {useState, useRef, useEffect} from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Image,
  Keyboard,
  TouchableWithoutFeedback,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {OnboardingStackParamList} from '../../app/navigation/types';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
  withRepeat,
  Easing,
} from 'react-native-reanimated';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {OnboardingLayout} from './OnboardingLayout';
import {colors} from '../../shared/theme/colors';
import {spacing} from '../../shared/theme/spacing';
import {Settings} from '../../db/settingsRepository';

type Nav = NativeStackNavigationProp<OnboardingStackParamList, 'NameSproutly'>;

const mascotImage = require('../../../assets/sproutly-seed-default.png');

const SUGGESTED_NAMES = [
  'Sproutly', 'Beano', 'Limey', 'Bud', 'Pip',
  'Kiwi', 'Zen', 'Sage', 'Clover', 'Matcha',
];

export function NameSproutlyScreen() {
  const navigation = useNavigation<Nav>();
  const [name, setName] = useState('');
  const inputRef = useRef<TextInput>(null);

  // Gentle bounce animation for the mascot
  const bounce = useSharedValue(0);
  useEffect(() => {
    bounce.value = withRepeat(
      withSequence(
        withTiming(-6, {duration: 1200, easing: Easing.inOut(Easing.ease)}),
        withTiming(0, {duration: 1200, easing: Easing.inOut(Easing.ease)}),
      ),
      -1,
      true,
    );
  }, [bounce]);

  const mascotStyle = useAnimatedStyle(() => ({
    transform: [{translateY: bounce.value}],
  }));

  const handleContinue = () => {
    const finalName = name.trim() || 'Sproutly';
    Settings.setSproutlyName(finalName);
    ReactNativeHapticFeedback.trigger('impactMedium');
    navigation.navigate('GardenPlanted');
  };

  const handleSuggestion = (suggested: string) => {
    setName(suggested);
    ReactNativeHapticFeedback.trigger('selection');
    Keyboard.dismiss();
  };

  return (
    <OnboardingLayout
      step={10.5}
      onContinue={handleContinue}
      continueLabel={name.trim() ? `Nice to meet you, ${name.trim()}!` : 'Continue'}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={styles.container}>
          <Animated.View style={[styles.mascotContainer, mascotStyle]}>
            <Image
              source={mascotImage}
              style={styles.mascot}
              resizeMode="contain"
            />
          </Animated.View>

          <Text style={styles.title}>Meet your Sproutly!</Text>
          <Text style={styles.subtitle}>
            This little one will grow with you on your journey.{'\n'}
            What would you like to name them?
          </Text>

          <View style={styles.inputContainer}>
            <TextInput
              ref={inputRef}
              style={styles.input}
              placeholder="Enter a name..."
              placeholderTextColor="rgba(255,255,255,0.25)"
              value={name}
              onChangeText={setName}
              maxLength={16}
              autoCapitalize="words"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={Keyboard.dismiss}
            />
          </View>

          <Text style={styles.orText}>or pick one</Text>

          <View style={styles.suggestionsWrap}>
            {SUGGESTED_NAMES.map(s => (
              <Text
                key={s}
                style={[
                  styles.suggestion,
                  name === s && styles.suggestionActive,
                ]}
                onPress={() => handleSuggestion(s)}>
                {s}
              </Text>
            ))}
          </View>
        </View>
      </TouchableWithoutFeedback>
    </OnboardingLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingHorizontal: spacing.md,
  },
  mascotContainer: {
    marginBottom: spacing.lg,
  },
  mascot: {
    width: 150,
    height: 150,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.grassGreen,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  inputContainer: {
    width: '100%',
    marginBottom: spacing.md,
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(90, 240, 179, 0.25)',
    paddingVertical: 16,
    paddingHorizontal: 20,
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  orText: {
    fontSize: 13,
    color: colors.textMuted,
    marginBottom: spacing.sm,
  },
  suggestionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  suggestion: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
    overflow: 'hidden',
  },
  suggestionActive: {
    backgroundColor: 'rgba(90, 240, 179, 0.15)',
    color: colors.grassGreen,
    borderWidth: 1,
    borderColor: 'rgba(90, 240, 179, 0.3)',
  },
});
