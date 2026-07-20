import React from 'react';
import {View, StyleSheet, ViewStyle} from 'react-native';
import {colors} from '../theme/colors';
import {useTheme} from '../theme/ThemeContext';
import {borderRadius, spacing} from '../theme/spacing';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
}

export function Card({children, style}: CardProps) {
  useTheme(); // trigger re-render on theme change
  return <View style={[styles.card, {backgroundColor: colors.card, borderColor: colors.border}, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    // colors.card = '#122620', colors.border = '#1A3A30'
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
