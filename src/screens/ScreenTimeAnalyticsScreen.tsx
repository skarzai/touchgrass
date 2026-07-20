import React, {useState, useCallback, useMemo} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import {useTheme} from '../shared/theme/ThemeContext';
import {ScreenTimePeriodReportView} from '../native/ScreenTimePeriodReportView';

// ─── Period options ────────────────────────────────────────────────────────
type Period = '1d' | '7d' | '30d' | '90d';
const PERIODS: {key: Period; label: string; days: number}[] = [
  // Today-only view: one daily segment from midnight → now. Useful for
  // confirming in-the-moment what your phone's been doing before the
  // week/month averages smooth it out.
  {key: '1d', label: 'Today', days: 1},
  {key: '7d', label: '1W', days: 7},
  {key: '30d', label: '1M', days: 30},
  {key: '90d', label: '3M', days: 90},
];

// ─── Main Screen ──────────────────────────────────────────────────────────
//
// This screen's job is SMALL: pick a period, then hand Apple's
// DeviceActivityReport extension the date range. The extension renders
// the chart, ring stats, top apps, and category breakdown as pixels —
// our React Native code never sees the raw numbers. That's by design
// (Apple's privacy sandbox) and it's also why this screen used to show
// hardcoded fake data: JS literally can't get the real numbers out.
//
// Every chart and list below this comment is Apple-drawn, via the
// PeriodActivityReport scene in DeviceActivityReportExtension.

export function ScreenTimeAnalyticsScreen() {
  const {theme} = useTheme();
  const tc = theme.colors;
  const [period, setPeriod] = useState<Period>('7d');
  const [refreshBump, setRefreshBump] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const periodConfig = PERIODS.find(p => p.key === period)!;

  // End "now"; start = N days ago at midnight. The DeviceActivityReport
  // filter uses `.daily` segmentation — that gives Apple one segment per
  // day, which the extension turns into the chart's per-day datapoints.
  const {startDate, endDate} = useMemo(() => {
    const end = new Date();
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (periodConfig.days - 1));
    return {startDate: start, endDate: end};
    // refreshBump intentionally re-keys the memo so pull-to-refresh
    // rebuilds the filter and forces the extension to re-fetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periodConfig.days, refreshBump]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setRefreshBump(b => b + 1);
    // Give the native view ~1s to re-fire the extension before we
    // hide the spinner. The extension composites its own view; we don't
    // get a completion callback.
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  return (
    <ScrollView
      style={[s.container, {backgroundColor: tc.background}]}
      contentContainerStyle={s.content}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={tc.grassGreen}
        />
      }>
      {/* ── Period Toggle ─────────────────────────────────────────── */}
      <View style={s.periodRow}>
        <View style={[s.periodBg, {backgroundColor: tc.surface}]}>
          {PERIODS.map(p => (
            <TouchableOpacity
              key={p.key}
              style={[
                s.periodTab,
                period === p.key && {backgroundColor: tc.grassGreen},
              ]}
              onPress={() => setPeriod(p.key)}>
              <Text
                style={[
                  s.periodText,
                  {color: tc.textMuted},
                  period === p.key && {color: '#000', fontWeight: '700'},
                ]}>
                {p.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* ── Inline Apple DeviceActivityReport ─────────────────────── */}
      {/*
        Everything below (headline, rings, chart, top apps, categories)
        is rendered by the extension process using REAL Screen Time data.
        Height is intentionally tall — iOS culls small/offscreen views
        and the extension never fires when that happens.
      */}
      <ScreenTimePeriodReportView
        startDate={startDate}
        endDate={endDate}
        style={s.reportView}
      />

      {/* ── Footer note ───────────────────────────────────────────── */}
      <Text style={[s.footerNote, {color: tc.textMuted}]}>
        Data drawn directly from iOS Screen Time. Pull down to refresh.
      </Text>

      <View style={{height: 40}} />
    </ScrollView>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  container: {flex: 1},
  content: {paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40},

  // Period toggle
  periodRow: {alignItems: 'center', marginBottom: 16},
  periodBg: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
    gap: 2,
  },
  periodTab: {paddingVertical: 7, paddingHorizontal: 14, borderRadius: 8},
  periodText: {fontSize: 13, fontWeight: '600'},

  // Report view — big because iOS culls tiny views
  reportView: {
    width: '100%',
    height: 820,
  },

  footerNote: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 12,
    opacity: 0.7,
  },
});
