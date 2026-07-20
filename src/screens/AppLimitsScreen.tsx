import React, {useState, useEffect, useCallback, useMemo} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Switch,
  Alert,
  Platform,
  NativeModules,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import {colors, gradients} from '../shared/theme/colors';
import {useTheme} from '../shared/theme/ThemeContext';
import {typography} from '../shared/theme/typography';
import {spacing} from '../shared/theme/spacing';
import {GradientButton} from '../shared/components/GradientButton';
import {AppIconCircle} from '../shared/components/AppIconCircle';
import {formatDuration} from '../shared/utils/time';
import {getAllLimits, toggleLimit, deleteLimit} from '../db/limitsRepository';
import {PlatformUsage, type UsageRecord} from '../native/PlatformUsage';
import {ScreenTimePeriodReportView} from '../native/ScreenTimePeriodReportView';
import {Settings} from '../db/settingsRepository';
import type {AppLimit} from '../db/models';
import {TutorialTarget} from '../features/tutorial/TutorialTarget';

const {ScreenTimeManager} = NativeModules;

// ─── Usage progress bar ───────────────────────────────────────────────────────

function UsageBar({limitMs, usedMs}: {limitMs: number; usedMs: number}) {
  const ratio = limitMs > 0 ? usedMs / limitMs : 0;

  let fillColor: string;
  if (ratio > 1) {
    fillColor = '#EF4444';
  } else if (ratio >= 0.85) {
    fillColor = '#FB923C';
  } else if (ratio >= 0.6) {
    fillColor = '#FBBF24';
  } else {
    fillColor = colors.grassGreen;
  }

  const fillPercent = Math.min(ratio * 100, 100);
  const limitLabel =
    limitMs === 0 ? 'Blocked' : formatDuration(limitMs);

  return (
    <View style={usageStyles.wrapper}>
      <View style={usageStyles.labelRow}>
        <Text style={[usageStyles.labelLeft, {color: colors.textMuted}]}>USAGE</Text>
        <Text style={[usageStyles.labelRight, {color: colors.textMuted}]}>
          {limitMs === 0 ? '—' : `${formatDuration(usedMs)} / ${limitLabel}`}
        </Text>
      </View>
      <View style={[usageStyles.track, {backgroundColor: colors.surfaceLight}]}>
        <View
          style={[
            usageStyles.fill,
            {width: `${fillPercent}%` as unknown as number, backgroundColor: fillColor},
          ]}
        />
      </View>
    </View>
  );
}

const usageStyles = StyleSheet.create({
  wrapper: {
    marginTop: 14,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  labelLeft: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  labelRight: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#1D2D27',
    overflow: 'hidden',
  },
  fill: {
    height: 6,
    borderRadius: 3,
  },
});

// ─── Header card ─────────────────────────────────────────────────────────────

function HeaderCard() {
  // Single header card — no more "X ACTIVE PROTECTIONS" count beneath it.
  // That number counted apps in the picker selection, which made it sound
  // like 13 separate per-app shields when really there's only one shared
  // budget covering all of them. The honest framing lives below in the
  // time-limit card.
  return (
    <View>
      <View style={[headerStyles.card, {backgroundColor: colors.surface}]}>
        <Text style={[headerStyles.title, {color: colors.grassGreen}]}>Protect Your Garden</Text>
        <Text style={[headerStyles.subtitle, {color: colors.textSecondary}]}>
          Pick a group of apps and a shared daily budget. The moment your
          combined usage hits the limit, iOS blocks all of them until midnight.
        </Text>
      </View>
    </View>
  );
}

const headerStyles = StyleSheet.create({
  card: {
    backgroundColor: '#0F1F18',
    borderRadius: 16,
    padding: 24,
    marginBottom: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.grassGreen,
    marginBottom: 8,
    lineHeight: 28,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  countLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: colors.textMuted,
    textTransform: 'uppercase',
    marginBottom: 12,
    marginLeft: 2,
  },
});

// ─── Summary card ─────────────────────────────────────────────────────────────

function DailyPestSummary({enabledCount}: {enabledCount: number}) {
  return (
    <View style={[summaryStyles.card, {backgroundColor: colors.surface}]}>
      <Text style={[summaryStyles.text, {color: colors.textSecondary}]}>
        You've successfully repelled{' '}
        <Text style={[summaryStyles.highlight, {color: colors.grassGreen}]}>{enabledCount}</Text> potential
        {enabledCount !== 1 ? ' distractions' : ' distraction'} this week.
      </Text>
      <View style={summaryStyles.badge}>
        <Text style={[summaryStyles.badgeText, {color: colors.grassGreen}]}>Protected</Text>
      </View>
    </View>
  );
}

const summaryStyles = StyleSheet.create({
  card: {
    backgroundColor: '#0F1F18',
    borderRadius: 16,
    padding: 20,
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  text: {
    flex: 1,
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  highlight: {
    color: colors.grassGreen,
    fontWeight: '700',
  },
  badge: {
    backgroundColor: 'rgba(52,211,153,0.12)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.grassGreen,
    letterSpacing: 0.5,
  },
});

// ─── Main screen ──────────────────────────────────────────────────────────────

interface TimeLimitStatus {
  limitMinutes: number;
  appCount: number;
  monitoring: boolean;
  exceeded: boolean;
  blocking: boolean;
}

export function AppLimitsScreen() {
  const {theme} = useTheme();
  const tc = theme.colors;
  const [limits, setLimits] = useState<AppLimit[]>([]);
  const [limitStatus, setLimitStatus] = useState<TimeLimitStatus | null>(null);
  const [appUsage, setAppUsage] = useState<Record<string, number>>({});
  // Bumped on every focus so the native PeriodReportView below re-mounts
  // and iOS re-fires makeConfiguration(). Without this the extension never
  // refreshes when the user tabs away and back, and "Today's Usage" goes
  // stale relative to the actual Screen Time data on the device.
  const [reportKey, setReportKey] = useState(0);

  // Today's window (midnight → now). Recomputed each time reportKey bumps
  // so the per-app breakdown below reflects the current moment — otherwise
  // a user who leaves the app in background overnight would see yesterday's
  // data still framed as "today".
  const {todayStart, todayEnd} = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return {todayStart: start, todayEnd: new Date()};
  }, [reportKey]);

  const loadLimits = useCallback(() => {
    setLimits(getAllLimits());
  }, []);

  const loadAppUsage = useCallback(async () => {
    const records = await PlatformUsage.getTodayUsage();
    const map: Record<string, number> = {};
    for (const r of records) {
      map[r.appId] = r.usageMs;
    }
    setAppUsage(map);
  }, []);

  const loadTimeLimitStatus = useCallback(async () => {
    if (Platform.OS === 'ios' && ScreenTimeManager?.getTimeLimitStatus) {
      try {
        const result = await ScreenTimeManager.getTimeLimitStatus();
        setLimitStatus(result);
      } catch {}
    }
  }, []);

  useEffect(() => {
    loadLimits();
    loadTimeLimitStatus();
    loadAppUsage();
  }, [loadLimits, loadTimeLimitStatus, loadAppUsage]);

  // Every time the user returns to Protect, refresh the time-limit status
  // (they may have hit their limit while on another tab) and re-mount the
  // PeriodReportView so iOS renders fresh pixels with the latest usage.
  useFocusEffect(
    useCallback(() => {
      loadTimeLimitStatus();
      setReportKey(k => k + 1);
    }, [loadTimeLimitStatus]),
  );

  // After user picks apps, show time limit options
  const showTimeLimitPicker = (appCount: number) => {
    Alert.alert(
      'Set Daily Limit',
      `How much daily usage before ${appCount} app${appCount !== 1 ? 's get' : ' gets'} blocked?`,
      [
        {text: '15 minutes', onPress: () => applyTimeLimit(15)},
        {text: '30 minutes', onPress: () => applyTimeLimit(30)},
        {text: '1 hour', onPress: () => applyTimeLimit(60)},
        {text: '2 hours', onPress: () => applyTimeLimit(120)},
        {text: 'Cancel', style: 'cancel'},
      ],
    );
  };

  const applyTimeLimit = async (minutes: number) => {
    try {
      await ScreenTimeManager.startTimeLimitMonitoring(minutes);
      loadTimeLimitStatus();
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to set time limit');
    }
  };

  const handleOpenPicker = async () => {
    if (Platform.OS !== 'ios' || !ScreenTimeManager) {
      Alert.alert('Not Available', 'App limits require iOS.');
      return;
    }
    try {
      const result = await ScreenTimeManager.showAppPicker();
      if (result?.appCount > 0) {
        // Apps just got selected — `blocked_apps_selection` is now in the
        // App Group. Arm the Monitor-based health signal immediately so the
        // 7 fractional-goal threshold events fire for these tokens. Without
        // this, sun% stays at 100% until the next app launch (when App.tsx's
        // startup hook re-arms it).
        PlatformUsage.startHealthMonitoring(Settings.getDailyGoalMs());
        showTimeLimitPicker(result.appCount);
      }
    } catch (e: any) {
      if (e?.code !== 'NO_VIEW') {
        Alert.alert('Error', e?.message || 'Failed to open app picker');
      }
    }
  };

  const handleClearLimit = () => {
    Alert.alert(
      'Remove Protection',
      'Remove the time limit and unblock all apps?',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            if (ScreenTimeManager) {
              await ScreenTimeManager.clearTimeLimit();
              loadTimeLimitStatus();
            }
          },
        },
      ],
    );
  };

  const handleToggle = (appId: string, value: boolean) => {
    toggleLimit(appId, value);
    loadLimits();
  };

  const handleDelete = (appId: string, appName: string) => {
    Alert.alert(
      'Remove Limit',
      `Remove the time limit for ${appName}?`,
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            deleteLimit(appId);
            loadLimits();
          },
        },
      ],
    );
  };

  const hasTimeLimit = limitStatus && limitStatus.appCount > 0 && limitStatus.limitMinutes > 0;

  const formatLimitTime = (mins: number) => {
    if (mins >= 60) {
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      return m > 0 ? `${h}h ${m}m` : `${h}h`;
    }
    return `${mins}m`;
  };

  const renderTimeLimitCard = () => {
    if (!hasTimeLimit) return null;
    const {appCount, limitMinutes, exceeded, monitoring} = limitStatus!;
    const statusText = exceeded
      ? 'BLOCKED UNTIL MIDNIGHT'
      : monitoring
      ? 'TRACKING COMBINED USAGE'
      : 'NOT ACTIVE';
    const helperText = exceeded
      ? `You hit your ${formatLimitTime(limitMinutes)} budget. iOS is shielding all ${appCount} apps until midnight resets the day.`
      : monitoring
      ? `iOS is watching your combined time across these ${appCount} apps. Once it hits ${formatLimitTime(limitMinutes)}, all of them shield at once.`
      : 'Tap a button below to re-arm.';

    return (
      <View style={[styles.limitCard, {backgroundColor: colors.surface}]}>
        <View style={styles.limitTopRow}>
          <View style={[styles.blockedIcon, {backgroundColor: exceeded ? 'rgba(239,68,68,0.15)' : 'rgba(52,211,153,0.15)'}]}>
            <Text style={{fontSize: 22}}>{exceeded ? '🚫' : '⏱️'}</Text>
          </View>
          <View style={styles.limitMeta}>
            {/* Shared-budget framing: time is the headline, app count is the
                qualifier. Reads as "30m shared across 13 apps" rather than
                "13 apps · 30m" which sounded like 30m PER app. */}
            <Text style={[styles.appName, {color: colors.textPrimary}]}>
              {formatLimitTime(limitMinutes)} shared budget
            </Text>
            <Text style={[styles.categoryLabel, {color: exceeded ? '#EF4444' : colors.textMuted}]}>
              {appCount} APP{appCount !== 1 ? 'S' : ''} · {statusText}
            </Text>
          </View>
          {exceeded ? (
            <View style={[styles.limitBadge, {backgroundColor: 'rgba(239,68,68,0.1)'}]}>
              <Text style={[styles.limitBadgeText, {color: '#EF4444'}]}>Blocked</Text>
            </View>
          ) : (
            <View style={[styles.limitBadge, {backgroundColor: 'rgba(52,211,153,0.1)'}]}>
              <Text style={[styles.limitBadgeText, {color: colors.grassGreen}]}>Active</Text>
            </View>
          )}
        </View>

        {/* How-it-works helper. Removes the "wait, does each app get 30m?"
            ambiguity by spelling out the actual behavior in one sentence. */}
        <Text style={[styles.helperText, {color: colors.textMuted}]}>
          {helperText}
        </Text>

        <View style={styles.timeLimitActions}>
          <TouchableOpacity
            style={styles.timeLimitBtn}
            onPress={handleOpenPicker}>
            <Text style={[styles.timeLimitBtnText, {color: colors.grassGreen}]}>Edit Apps</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.timeLimitBtn}
            onPress={() => showTimeLimitPicker(appCount)}>
            <Text style={[styles.timeLimitBtnText, {color: colors.grassGreen}]}>Change Budget</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.timeLimitBtn}
            onPress={handleClearLimit}>
            <Text style={[styles.timeLimitBtnText, {color: '#EF4444'}]}>Remove</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderLimit = ({item}: {item: AppLimit}) => (
    <View style={[styles.limitCard, {backgroundColor: colors.surface}]}>
      <View style={styles.limitTopRow}>
        <AppIconCircle
          appName={item.app_name}
          category={item.category}
          size={44}
        />

        <View style={styles.limitMeta}>
          <Text style={[styles.appName, {color: colors.textPrimary}]}>{item.app_name}</Text>
          {item.category ? (
            <Text style={[styles.categoryLabel, {color: colors.textMuted}]}>
              {item.category.toUpperCase()}
            </Text>
          ) : null}
        </View>

        <View style={styles.limitBadge}>
          <Text style={[styles.limitBadgeText, {color: colors.grassGreen}]}>
            {item.daily_limit_ms === 0
              ? 'Blocked'
              : formatDuration(item.daily_limit_ms)}
          </Text>
        </View>

        <Switch
          value={item.is_enabled}
          onValueChange={v => handleToggle(item.app_id, v)}
          trackColor={{false: colors.surfaceLight, true: colors.grassGreen}}
          thumbColor={item.is_enabled ? '#FFFFFF' : colors.textMuted}
        />
      </View>

      <UsageBar limitMs={item.daily_limit_ms} usedMs={appUsage[item.app_id] ?? 0} />

      <TouchableOpacity
        style={styles.removeBtn}
        onPress={() => handleDelete(item.app_id, item.app_name)}
        hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
        <Text style={[styles.removeText, {color: colors.error}]}>Remove</Text>
      </TouchableOpacity>
    </View>
  );

  // "Today's App Usage" — Apple's Screen Time report extension renders
  // the per-app breakdown for today's window. Protect used to show no
  // usage data at all (limitsRepository was empty, so the FlatList was
  // empty, and the time-limit card only said "MONITORING" without any
  // actual numbers). This gives the user the same visibility Analytics
  // provides, right next to the app-limits UI where it's most useful —
  // "how much have I already spent on the apps I'm trying to protect
  // myself from?"
  const renderUsageReport = () => (
    <TutorialTarget tutorialId="protect_usage" style={usageReportStyles.section}>
      <Text style={[usageReportStyles.label, {color: colors.textMuted}]}>
        TODAY&rsquo;S USAGE
      </Text>
      <View style={[usageReportStyles.wrap, {backgroundColor: colors.surface}]}>
        <ScreenTimePeriodReportView
          key={`protect-${reportKey}`}
          startDate={todayStart}
          endDate={todayEnd}
          style={usageReportStyles.view}
        />
      </View>
    </TutorialTarget>
  );

  const ListHeader = (
    <>
      <TutorialTarget tutorialId="protect_header">
        <HeaderCard />
      </TutorialTarget>
      {renderUsageReport()}
      {renderTimeLimitCard()}
    </>
  );

  // Footer is intentionally null. Earlier the screen rendered a per-app
  // usage list (FlatList of `limits`) with a "you've repelled X distractions"
  // summary card below. Both were wired to a sqlite table that nothing in
  // the codebase ever writes to (upsertLimit is defined but never called),
  // so they were always empty and rendered nothing useful. The current
  // model is a single shared budget — no list to summarize.
  const ListFooter = null;

  return (
    <View style={[styles.container, {backgroundColor: colors.background}]}>
      <FlatList
        data={limits}
        keyExtractor={item => item.app_id}
        renderItem={renderLimit}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={ListHeader}
        ListFooterComponent={ListFooter}
        ListEmptyComponent={
          !hasTimeLimit ? (
            <View style={styles.empty}>
              <Text style={styles.emptyEmoji}>⏱️</Text>
              <Text style={[styles.emptyTitle, {color: colors.textPrimary}]}>No protection yet</Text>
              <Text style={[styles.emptyText, {color: colors.textSecondary}]}>
                Pick the apps that pull you in, then set one shared daily budget. iOS shields the whole group the moment your combined usage hits the limit.
              </Text>
              <GradientButton
                title="Pick Apps to Protect"
                onPress={handleOpenPicker}
                variant="primary"
                style={styles.emptyButton}
              />
            </View>
          ) : null
        }
      />

      <TutorialTarget
        tutorialId="protect_fab"
        style={[styles.fabWrapper, {shadowColor: colors.grassGreen}]}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleOpenPicker}>
          <LinearGradient
            colors={[...gradients.buttonPrimary]}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={styles.fab}>
            <Text style={[styles.fabText, {color: colors.textPrimary}]}>+</Text>
          </LinearGradient>
        </TouchableOpacity>
      </TutorialTarget>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#071610',
  },
  list: {
    padding: spacing.md,
    paddingBottom: 100,
  },

  // ── Limit card ───────────────────────────────────────────────────────────
  limitCard: {
    backgroundColor: '#0F1F18',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
  },
  limitTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  limitMeta: {
    flex: 1,
    gap: 3,
  },
  appName: {
    ...typography.body,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  categoryLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
  limitBadge: {
    backgroundColor: 'rgba(52,211,153,0.1)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  limitBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.grassGreen,
    letterSpacing: 0.3,
  },
  removeBtn: {
    marginTop: 14,
    alignSelf: 'flex-end',
  },
  removeText: {
    ...typography.caption,
    color: colors.error,
    fontWeight: '600',
  },
  blockedIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  helperText: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 14,
    color: colors.textMuted,
  },
  timeLimitActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  timeLimitBtn: {
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  timeLimitBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },

  // ── Empty state ──────────────────────────────────────────────────────────
  empty: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    gap: spacing.sm,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: spacing.sm,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.md,
    lineHeight: 20,
    paddingHorizontal: spacing.lg,
  },
  emptyButton: {
    minWidth: 200,
  },

  // ── FAB ─────────────────────────────────────────────────────────────────
  fabWrapper: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    borderRadius: 28,
    shadowColor: '#34D399',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabText: {
    fontSize: 28,
    color: colors.textPrimary,
    fontWeight: '700',
    marginTop: -2,
    lineHeight: 32,
  },
});

// Styles for the "Today's Usage" native report section. Keep these in
// their own stylesheet so the main styles block stays focused on the
// limit-card UI.
const usageReportStyles = StyleSheet.create({
  section: {
    marginBottom: 12,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: colors.textMuted,
    textTransform: 'uppercase',
    marginBottom: 8,
    marginLeft: 2,
  },
  wrap: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  // 420pt matches HomeScreen's PeriodReportView. Below ~350pt iOS culls
  // the view and makeConfiguration never fires, leaving a blank pane.
  view: {
    width: '100%',
    height: 420,
  },
});
