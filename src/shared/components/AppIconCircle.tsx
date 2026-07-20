import React from 'react';
import {StyleSheet, Text} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {colors, categoryColors} from '../theme/colors';
import {useTheme} from '../theme/ThemeContext';

interface AppIconCircleProps {
  appName: string;
  category: string;
  size?: number;
}

export const AppIconCircle: React.FC<AppIconCircleProps> = ({
  appName,
  category,
  size = 44,
}) => {
  useTheme(); // trigger re-render on theme change
  const gradientColors: [string, string] =
    categoryColors[category] ?? categoryColors.Other;

  const firstLetter = appName.charAt(0).toUpperCase();

  return (
    <LinearGradient
      colors={gradientColors}
      start={{x: 0, y: 0}}
      end={{x: 1, y: 1}}
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
      ]}>
      <Text
        style={[
          styles.letter,
          {fontSize: size * 0.45},
        ]}>
        {firstLetter}
      </Text>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    color: colors.textPrimary,
    fontWeight: 'bold',
    includeFontPadding: false,
    textAlignVertical: 'center',
    textAlign: 'center',
  },
});
