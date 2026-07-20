import React, {useState} from 'react';
import {View, Text, StyleSheet, TouchableOpacity} from 'react-native';
import {colors} from '../../../shared/theme/colors';
import {useTheme} from '../../../shared/theme/ThemeContext';
import {spacing} from '../../../shared/theme/spacing';
import type {GardenStateData, GardenHealth} from '../gardenState';
import {Garden} from '../gardenState';

interface GardenVitalsPanelProps {
  gardenState: GardenStateData;
}

function healthColor(health: GardenHealth): string {
  switch (health) {
    case 'thriving': return colors.grassGreen;
    case 'healthy': return colors.grassGreenLight;
    case 'parched': return colors.sunYellow;
    case 'wilting': return colors.error;
  }
}

function healthEmoji(health: GardenHealth): string {
  switch (health) {
    case 'thriving': return '☀️';
    case 'healthy': return '🌤️';
    case 'parched': return '🌧️';
    case 'wilting': return '🥀';
  }
}

export function GardenVitalsPanel({gardenState}: GardenVitalsPanelProps) {
  const { theme: tc } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const canGrow = Garden.canGrowToday(gardenState);
  const allThriving = gardenState.waterLevel >= 0.7
    && gardenState.sunlight >= 0.7;

  const hColor = healthColor(gardenState.gardenHealth);
  const hEmoji = healthEmoji(gardenState.gardenHealth);

  return (
    <View style={[styles.container, {backgroundColor: colors.surfaceLight}]}>
      {/* Compact vitals bar */}
      <TouchableOpacity
        style={styles.compactBar}
        activeOpacity={0.7}
        onPress={() => setExpanded(!expanded)}>
        {/* Health status */}
        <View style={styles.healthBadge}>
          <Text style={styles.healthEmoji}>{hEmoji}</Text>
          <Text style={[styles.healthLabel, {color: hColor}]}>
            {gardenState.gardenHealth.charAt(0).toUpperCase() + gardenState.gardenHealth.slice(1)}
          </Text>
        </View>

        {/* Mini vital bars */}
        <View style={styles.miniVitals}>
          <MiniBar emoji="💧" value={gardenState.waterLevel} color={colors.skyBlue} min={0.3} />
          <MiniBar emoji="☀️" value={gardenState.sunlight} color={colors.sunYellow} min={0.4} />
        </View>

        {/* Growth indicator */}
        <View style={[styles.growthDot, {backgroundColor: canGrow ? (allThriving ? colors.sunYellow : colors.grassGreen) : colors.error}]}>
          <Text style={styles.growthDotText}>
            {canGrow ? (allThriving ? '1.5x' : '1x') : '0'}
          </Text>
        </View>

        {/* Expand arrow */}
        <Text style={[styles.expandArrow, {color: colors.textMuted}]}>{expanded ? '▲' : '▼'}</Text>
      </TouchableOpacity>

      {/* Expanded detail */}
      {expanded && (
        <View style={styles.expandedSection}>
          <VitalRow
            label="Water Level"
            emoji="💧"
            value={gardenState.waterLevel}
            color={gardenState.waterLevel >= 0.3 ? colors.skyBlue : colors.error}
            hint="Tap 'Water All' daily"
          />
          <VitalRow
            label="Sunlight"
            emoji="☀️"
            value={gardenState.sunlight}
            color={gardenState.sunlight >= 0.4 ? colors.sunYellow : colors.error}
            hint="Less screen time = more sun"
          />
          {/* Growth status */}
          <View style={[
            styles.growthBanner,
            canGrow
              ? (allThriving ? styles.growthBannerBonus : styles.growthBannerGrowing)
              : styles.growthBannerStalled,
          ]}>
            <Text style={styles.growthBannerEmoji}>
              {canGrow ? (allThriving ? '🚀' : '📈') : '⏸️'}
            </Text>
            <Text style={styles.growthBannerText}>
              {canGrow
                ? (allThriving
                    ? 'All vitals thriving! 1.5x growth today'
                    : 'All vitals healthy. Plants growing today')
                : 'A vital is too low. Plants stalled!'}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

function MiniBar({
  emoji,
  value,
  color,
  min,
}: {
  emoji: string;
  value: number;
  color: string;
  min: number;
}) {
  const isLow = value < min;
  return (
    <View style={styles.miniBarWrap}>
      <Text style={styles.miniBarEmoji}>{emoji}</Text>
      <View style={styles.miniBarTrack}>
        <View
          style={[
            styles.miniBarFill,
            {
              width: `${Math.max(5, value * 100)}%`,
              backgroundColor: isLow ? colors.error : color,
            },
          ]}
        />
      </View>
    </View>
  );
}

function VitalRow({
  label,
  emoji,
  value,
  color,
  hint,
}: {
  label: string;
  emoji: string;
  value: number;
  color: string;
  hint: string;
}) {
  return (
    <View style={styles.vitalRow}>
      <Text style={styles.vitalEmoji}>{emoji}</Text>
      <View style={styles.vitalContent}>
        <View style={styles.vitalLabelRow}>
          <Text style={styles.vitalLabel}>{label}</Text>
          <Text style={[styles.vitalPercent, {color}]}>{Math.round(value * 100)}%</Text>
        </View>
        <View style={styles.vitalTrack}>
          <View style={[styles.vitalFill, {width: `${Math.max(2, value * 100)}%`, backgroundColor: color}]} />
        </View>
        <Text style={styles.vitalHint}>{hint}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    backgroundColor: colors.surfaceLight,
    borderRadius: 16,
    overflow: 'hidden',
  },
  compactBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  healthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  healthEmoji: {
    fontSize: 14,
  },
  healthLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  miniVitals: {
    flex: 1,
    gap: 3,
  },
  miniBarWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  miniBarEmoji: {
    fontSize: 9,
  },
  miniBarTrack: {
    flex: 1,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  miniBarFill: {
    height: 4,
    borderRadius: 2,
  },
  growthDot: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  growthDotText: {
    fontSize: 10,
    fontWeight: '900',
    color: colors.background,
  },
  expandArrow: {
    fontSize: 10,
    color: colors.textMuted,
  },

  // Expanded section
  expandedSection: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  vitalRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  vitalEmoji: {
    fontSize: 18,
    marginTop: 2,
  },
  vitalContent: {
    flex: 1,
  },
  vitalLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  vitalLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  vitalPercent: {
    fontSize: 13,
    fontWeight: '800',
  },
  vitalTrack: {
    height: 6,
    backgroundColor: colors.border,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 3,
  },
  vitalFill: {
    height: 6,
    borderRadius: 3,
  },
  vitalHint: {
    fontSize: 10,
    color: colors.textMuted,
  },

  // Growth banner
  growthBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: 10,
    marginTop: spacing.xs,
  },
  growthBannerGrowing: {
    backgroundColor: `${colors.grassGreen}1A`,
  },
  growthBannerBonus: {
    backgroundColor: `${colors.sunYellow}1A`,
  },
  growthBannerStalled: {
    backgroundColor: `${colors.error}14`,
  },
  growthBannerEmoji: {
    fontSize: 18,
  },
  growthBannerText: {
    flex: 1,
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 17,
  },
});
