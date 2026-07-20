import React, {useEffect, useState} from 'react';
import {View, Text, StyleSheet, ScrollView, TouchableOpacity} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {colors, categoryColors} from '../shared/theme/colors';
import {useTheme} from '../shared/theme/ThemeContext';
import {typography} from '../shared/theme/typography';
import {spacing} from '../shared/theme/spacing';
import {GradientCard} from '../shared/components/GradientCard';
import {AppIconCircle} from '../shared/components/AppIconCircle';
import {formatDuration} from '../shared/utils/time';
import {PlatformUsage, type UsageRecord} from '../native/PlatformUsage';

type ViewMode = 'day' | 'week';

export function UsageDetailScreen() {
  const {theme} = useTheme();
  const [viewMode, setViewMode] = useState<ViewMode>('day');
  const [apps, setApps] = useState<UsageRecord[]>([]);
  const [totalMs, setTotalMs] = useState(0);

  useEffect(() => {
    PlatformUsage.getTodayUsage().then(records => {
      setApps(records);
      setTotalMs(records.reduce((sum, r) => sum + r.usageMs, 0));
    });
  }, [viewMode]);

  // Group by category
  const categories = apps.reduce<Record<string, number>>((acc, app) => {
    acc[app.category] = (acc[app.category] || 0) + app.usageMs;
    return acc;
  }, {});

  return (
    <ScrollView
      style={[styles.container, {backgroundColor: colors.background}]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}>

      {/* Day/Week toggle — pill container with grassGreen active bg */}
      <View style={[styles.toggleRow, {backgroundColor: colors.surface}]}>
        <TouchableOpacity
          style={[styles.toggle, viewMode === 'day' && styles.toggleActive]}
          onPress={() => setViewMode('day')}
          activeOpacity={0.8}>
          {viewMode === 'day' ? (
            <LinearGradient
              colors={[colors.grassGreen, colors.grassGreenDark]}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 0}}
              style={styles.toggleGradient}>
              <Text style={[styles.toggleText, styles.toggleTextActive, {color: colors.textPrimary}]}>
                Day
              </Text>
            </LinearGradient>
          ) : (
            <View style={styles.toggleInner}>
              <Text style={[styles.toggleText, {color: colors.textMuted}]}>Day</Text>
            </View>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggle, viewMode === 'week' && styles.toggleActive]}
          onPress={() => setViewMode('week')}
          activeOpacity={0.8}>
          {viewMode === 'week' ? (
            <LinearGradient
              colors={[colors.grassGreen, colors.grassGreenDark]}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 0}}
              style={styles.toggleGradient}>
              <Text style={[styles.toggleText, styles.toggleTextActive, {color: colors.textPrimary}]}>
                Week
              </Text>
            </LinearGradient>
          ) : (
            <View style={styles.toggleInner}>
              <Text style={[styles.toggleText, {color: colors.textMuted}]}>Week</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Total */}
      <Text style={[styles.totalLabel, {color: colors.textSecondary}]}>Total Screen Time</Text>
      <Text style={[styles.totalTime, {color: colors.textPrimary}]}>{formatDuration(totalMs)}</Text>

      {/* Categories with LinearGradient bars */}
      <GradientCard style={styles.section}>
        <Text style={[styles.sectionTitle, {color: colors.textPrimary}]}>By Category</Text>
        {Object.entries(categories)
          .sort(([, a], [, b]) => b - a)
          .map(([cat, ms]) => {
            const catColors: [string, string] =
              categoryColors[cat] ?? categoryColors.Other;
            const pct = totalMs > 0 ? Math.min((ms / totalMs) * 100, 100) : 0;
            return (
              <View key={cat} style={styles.catRow}>
                <Text style={[styles.catName, {color: colors.textSecondary}]}>{cat}</Text>
                <View style={[styles.catBarContainer, {backgroundColor: colors.surfaceLight}]}>
                  <LinearGradient
                    colors={catColors}
                    start={{x: 0, y: 0}}
                    end={{x: 1, y: 0}}
                    style={[styles.catBar, {width: `${pct}%`}]}
                  />
                </View>
                <Text style={[styles.catTime, {color: colors.textMuted}]}>{formatDuration(ms)}</Text>
              </View>
            );
          })}
      </GradientCard>

      {/* App List with AppIconCircle */}
      <GradientCard style={styles.section}>
        <Text style={[styles.sectionTitle, {color: colors.textPrimary}]}>All Apps</Text>
        {apps.map((app, index) => (
          <View
            key={app.appId}
            style={[
              styles.appRow,
              {borderBottomColor: colors.border},
              index === apps.length - 1 && styles.appRowLast,
            ]}>
            <View style={styles.appInfo}>
              <AppIconCircle
                appName={app.appName}
                category={app.category}
                size={40}
              />
              <View style={styles.appDetailText}>
                <Text style={[styles.appName, {color: colors.textPrimary}]}>{app.appName}</Text>
                <Text style={[styles.appMeta, {color: colors.textMuted}]}>
                  {app.category} · {app.openCount} opens
                </Text>
              </View>
            </View>
            <Text style={[styles.appTime, {color: colors.textSecondary}]}>{formatDuration(app.usageMs)}</Text>
          </View>
        ))}
      </GradientCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 4,
    marginBottom: spacing.lg,
  },
  toggle: {
    flex: 1,
    borderRadius: 10,
    overflow: 'hidden',
  },
  toggleActive: {},
  toggleGradient: {
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: 10,
  },
  toggleInner: {
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: 10,
  },
  toggleText: {
    ...typography.label,
    color: colors.textMuted,
  },
  toggleTextActive: {
    color: colors.textPrimary,
    fontWeight: '700',
  },
  totalLabel: {
    ...typography.label,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  totalTime: {
    ...typography.stat,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  section: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  catName: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    width: 100,
  },
  catBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: colors.surfaceLight,
    borderRadius: 4,
    marginHorizontal: spacing.sm,
    overflow: 'hidden',
  },
  catBar: {
    height: 8,
    borderRadius: 4,
  },
  catTime: {
    ...typography.caption,
    color: colors.textMuted,
    width: 50,
    textAlign: 'right',
  },
  appRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  appRowLast: {
    borderBottomWidth: 0,
  },
  appInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: spacing.sm,
  },
  appDetailText: {
    flex: 1,
  },
  appName: {
    ...typography.body,
    color: colors.textPrimary,
  },
  appMeta: {
    ...typography.caption,
    color: colors.textMuted,
  },
  appTime: {
    ...typography.label,
    color: colors.textSecondary,
  },
});
