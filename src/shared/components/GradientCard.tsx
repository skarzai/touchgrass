import React from 'react';
import {StyleProp, StyleSheet, View, ViewStyle} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {colors, gradients} from '../theme/colors';

interface GradientCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  gradientColors?: string[];
  glowColor?: string;
}

export const GradientCard: React.FC<GradientCardProps> = ({
  children,
  style,
  gradientColors = [...gradients.cardBorder],
  glowColor,
}) => {
  return (
    <LinearGradient
      colors={gradientColors}
      start={{x: 0, y: 0}}
      end={{x: 1, y: 1}}
      style={[
        styles.gradientWrapper,
        {
          shadowColor: glowColor ?? colors.grassGreen,
          shadowOpacity: 0.08,
          shadowRadius: 12,
          shadowOffset: {width: 0, height: 0},
          elevation: 4,
        },
        style,
      ]}>
      <View style={[styles.inner, {backgroundColor: colors.surface}]}>{children}</View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradientWrapper: {
    padding: 1.5,
    borderRadius: 21.5,
  },
  inner: {
    borderRadius: 20,
    padding: 20,
  },
});
