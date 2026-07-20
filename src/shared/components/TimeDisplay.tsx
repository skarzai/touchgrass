import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {colors} from '../theme/colors';
import {useTheme} from '../theme/ThemeContext';
import {typography} from '../theme/typography';
import {formatStatDuration} from '../utils/time';

interface TimeDisplayProps {
  ms: number;
  size?: 'large' | 'medium' | 'small';
}

export function TimeDisplay({ms, size = 'large'}: TimeDisplayProps) {
  useTheme(); // trigger re-render on theme change
  const {hours, minutes} = formatStatDuration(ms);

  const numberStyle =
    size === 'large'
      ? typography.stat
      : size === 'medium'
        ? typography.h1
        : typography.h2;

  return (
    <View style={styles.container}>
      <Text style={[numberStyle, styles.number, {color: colors.textPrimary}]}>
        {hours}h {minutes}m
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  number: {
    color: colors.textPrimary,
  },
});
