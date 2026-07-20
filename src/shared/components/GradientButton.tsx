import React from 'react';
import {Pressable, StyleProp, StyleSheet, Text, View, ViewStyle} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {colors, gradients} from '../theme/colors';
import {useTheme} from '../theme/ThemeContext';

type Variant = 'primary' | 'danger' | 'blue';

interface GradientButtonProps {
  title: string;
  onPress: () => void;
  variant?: Variant;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}

const variantGradients: Record<Variant, string[]> = {
  primary: [...gradients.buttonPrimary],
  danger: [...gradients.buttonDanger],
  blue: [...gradients.buttonBlue],
};

export const GradientButton: React.FC<GradientButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  style,
  disabled = false,
}) => {
  useTheme(); // trigger re-render on theme change
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{scale: scale.value}],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.95, {damping: 15, stiffness: 300});
  };

  const handlePressOut = () => {
    scale.value = withSpring(1.0, {damping: 15, stiffness: 300});
  };

  const handlePress = () => {
    ReactNativeHapticFeedback.trigger('impactLight');
    onPress();
  };

  return (
    <Animated.View style={[animatedStyle, style, disabled && styles.disabled]}>
      <Pressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled}>
        <View style={styles.buttonContainer}>
          <LinearGradient
            colors={[...(gradients[`button${variant.charAt(0).toUpperCase() + variant.slice(1)}` as keyof typeof gradients] || gradients.buttonPrimary)]}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 0}}
            style={StyleSheet.absoluteFill}
          />
          <Text style={[styles.label, {color: colors.textPrimary}]}>{title}</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  buttonContainer: {
    borderRadius: 28,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    overflow: 'hidden',
  },
  label: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
    textAlign: 'center',
    paddingVertical: 16,
  },
  disabled: {
    opacity: 0.5,
  },
});
