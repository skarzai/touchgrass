import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {colors} from '../theme/colors';

interface StatChipProps {
  icon: string;
  value: string;
  label: string;
  gradientColors: string[];
}

export const StatChip: React.FC<StatChipProps> = ({
  icon,
  value,
  label,
}) => {
  return (
    <View style={[styles.container, {backgroundColor: colors.surface, borderColor: colors.border}]}>
      <Text style={styles.icon}>{icon}</Text>
      <Text style={[styles.value, {color: colors.textPrimary}]}>{value}</Text>
      <Text style={[styles.label, {color: colors.textMuted}]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 8,
  },
  icon: {
    fontSize: 20,
    marginBottom: 4,
  },
  value: {
    fontWeight: 'bold',
    fontSize: 18,
  },
  label: {
    fontSize: 11,
    marginTop: 2,
  },
});
