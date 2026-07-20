import React, {useState, useMemo, useEffect, useCallback, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  Alert,
  Platform,
  ActivityIndicator,
} from 'react-native';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {colors, gradients} from '../shared/theme/colors';
import {typography} from '../shared/theme/typography';
import {spacing, borderRadius} from '../shared/theme/spacing';
import {GradientButton} from '../shared/components/GradientButton';
import {Settings, settingsStorage} from '../db/settingsRepository';
import {clearAllTables} from '../db/database';
import {formatDuration} from '../shared/utils/time';
import {
  cancelAllScheduledNotifications,
  scheduleMotivationalNudges,
} from '../features/notifications/notificationService';
import {Garden} from '../features/garden/gardenState';
import {useTheme} from '../shared/theme/ThemeContext';
import {ALL_THEMES} from '../shared/theme/themes';
import {NativeModules} from 'react-native';
import {PlatformUsage, type AuthStatus} from '../native/PlatformUsage';
import {ScreenTimeReportView} from '../native/ScreenTimeReportView';
import {TutorialTarget} from '../features/tutorial/TutorialTarget';
import {useTutorial} from '../features/tutorial/TutorialContext';
import {TUTORIAL_STEPS} from '../features/tutorial/tutorialSteps';

function fmtTimestamp(seconds: number): string {
  if (!seconds || seconds <= 0) return 'never';
  const d = new Date(seconds * 1000);
  const now = Date.now();
  const ageMs = now - d.getTime();
  if (ageMs < 60_000) return `${Math.round(ageMs / 1000)}s ago`;
  if (ageMs < 3_600_000) return `${Math.round(ageMs / 60_000)}m ago`;
  return `${Math.round(ageMs / 3_600_000)}h ago`;
}

export function SettingsScreen() {
  const {theme, switchTheme, themeVersion} = useTheme();
  const c = theme.colors;

  // Ref for tutorial auto-scroll — Daily Goal and Replay Onboarding
  // are far down the page and need to be scrolled into view when
  // their tutorial steps activate.
  const scrollRef = useRef<ScrollView>(null);

  // Screen-level tutorial auto-scroll. See FocusModeScreen for the
  // rationale — measureLayout's callback fired unreliably mid-
  // transition, so we drive scroll targets by tutorial step name.
  const {isTutorialActive, currentStep} = useTutorial();
  useEffect(() => {
    if (!isTutorialActive) return;
    const step = TUTORIAL_STEPS[currentStep];
    if (!step?.target) return;
    const scroll = scrollRef.current;
    if (!scroll) return;
    const t = setTimeout(() => {
      if (step.target === 'maintain_theme') {
        scroll.scrollTo({y: 0, animated: true});
      } else if (step.target === 'maintain_goal') {
        // Past theme picker + watering schedule toggles
        scroll.scrollTo({y: 650, animated: true});
      } else if (step.target === 'maintain_replay') {
        scroll.scrollToEnd({animated: true});
      }
    }, 150);
    return () => clearTimeout(t);
  }, [isTutorialActive, currentStep]);

  const [goalMs, setGoalMs] = useState(Settings.getDailyGoalMs());
  const [limitWarning, setLimitWarning] = useState(Settings.isLimitWarningEnabled());
  const [dailyReport, setDailyReport] = useState(Settings.isDailyReportEnabled());

  // Screen Time state
  const [screenTimeStatus, setScreenTimeStatus] = useState<AuthStatus>('unknown');
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [screenTimeLoading, setScreenTimeLoading] = useState(false);
  const [todayMs, setTodayMs] = useState(0);

  const refreshScreenTimeStatus = useCallback(async () => {
    if (Platform.OS !== 'ios') return;

    try {
      const status = await PlatformUsage.getScreenTimeAuthStatus();
      setScreenTimeStatus(status);
      if (status === 'approved') {
        const monitoring = await PlatformUsage.isMonitoringActive();
        setIsMonitoring(monitoring);
        const ms = await PlatformUsage.getTodayTotalMs();
        setTodayMs(ms);
      }
    } catch {
      setScreenTimeStatus('unavailable');
    }
  }, []);

  useEffect(() => {
    refreshScreenTimeStatus();
  }, [refreshScreenTimeStatus]);

  const handleConnectScreenTime = async () => {
    setScreenTimeLoading(true);
    ReactNativeHapticFeedback.trigger('impactMedium');

    if (!NativeModules.ScreenTimeManager) {
      Alert.alert(
        'Not Available',
        'Screen Time features are not available. Please reinstall the app.',
      );
      setScreenTimeLoading(false);
      return;
    }

    try {
      const result = await PlatformUsage.requestScreenTimeAuth();
      setScreenTimeStatus(result);
      if (result === 'approved') {
        ReactNativeHapticFeedback.trigger('notificationSuccess');
        const started = await PlatformUsage.startMonitoring();
        setIsMonitoring(started);
        Alert.alert(
          'Screen Time Connected!',
          'TouchGrass can now track your real app usage. Your garden health will reflect actual screen time.',
        );
      } else if (result === 'denied') {
        Alert.alert(
          'Permission Denied',
          'Screen Time access was denied. You can enable it later in Settings > Screen Time > TouchGrass.',
        );
      }
    } catch (error: any) {
      Alert.alert(
        'Screen Time Error',
        error?.message || 'Failed to connect Screen Time. Please try again.',
      );
    } finally {
      setScreenTimeLoading(false);
    }
  };

  const handleToggleMonitoring = async () => {
    setScreenTimeLoading(true);
    ReactNativeHapticFeedback.trigger('impactLight');
    try {
      if (isMonitoring) {
        await PlatformUsage.stopMonitoring();
        setIsMonitoring(false);
      } else {
        const started = await PlatformUsage.startMonitoring();
        setIsMonitoring(started);
      }
    } catch {
      // silently fail
    } finally {
      setScreenTimeLoading(false);
    }
  };

  // Reminders toggles
  const [usageWarnings, setUsageWarnings] = useState(
    Settings.isUsageWarningsEnabled(),
  );
  const [periodicCheckIns, setPeriodicCheckIns] = useState(
    Settings.isPeriodicCheckInsEnabled(),
  );
  const [dailyNudges, setDailyNudges] = useState(
    Settings.isDailyNudgesEnabled(),
  );

  const GOAL_OPTIONS = [
    {label: '1h', ms: 3600000},
    {label: '1.5h', ms: 5400000},
    {label: '2h', ms: 7200000},
    {label: '3h', ms: 10800000},
    {label: '4h', ms: 14400000},
  ];

  const handleGoalChange = (ms: number) => {
    setGoalMs(ms);
    Settings.setDailyGoalMs(ms);
  };

  // Dynamic styles that update with theme
  const ds = useMemo(() => createDynamicStyles(c), [themeVersion]);

  return (
    <ScrollView
      ref={scrollRef}
      style={[styles.container, {backgroundColor: c.background}]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}>

      {/* Screen Header */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, {color: c.textPrimary}]}>
          Garden Maintenance
        </Text>
        <Text style={[styles.headerSubtitle, {color: c.textSecondary}]}>
          Calibrate your ecosystem's growth and infrastructure.
        </Text>
      </View>

      {/* ── Theme Picker ───────────────────────────────────────────────── */}
      <View style={styles.sectionBlock}>
        <Text style={[styles.sectionLabel, {color: c.textMuted}]}>
          GARDEN AESTHETICS 🎨
        </Text>
        <TutorialTarget
          tutorialId="maintain_theme"
          scrollRef={scrollRef}
          style={[styles.card, {backgroundColor: c.surface}]}>
          <Text style={[styles.themePickerLabel, {color: c.textSecondary}]}>
            Choose your vibe
          </Text>
          <View style={styles.themeGrid}>
            {ALL_THEMES.map(t => {
              const isActive = t.id === theme.id;
              return (
                <TouchableOpacity
                  key={t.id}
                  style={[
                    styles.themeSwatch,
                    {
                      backgroundColor: t.preview.surface,
                      borderColor: isActive ? t.preview.accent : 'transparent',
                    },
                  ]}
                  activeOpacity={0.7}
                  onPress={() => {
                    if (t.id === theme.id) return;
                    ReactNativeHapticFeedback.trigger('impactMedium', {
                      enableVibrateFallback: true,
                      ignoreAndroidSystemSettings: false,
                    });
                    switchTheme(t.id);
                  }}>
                  {/* Mini preview */}
                  <View style={[styles.swatchPreview, {backgroundColor: t.preview.bg}]}>
                    <View style={[styles.swatchDot, {backgroundColor: t.preview.accent}]} />
                    <View style={[styles.swatchLine, {backgroundColor: t.preview.accent, opacity: 0.4}]} />
                    <View style={[styles.swatchLine, styles.swatchLineShort, {backgroundColor: t.preview.accent, opacity: 0.2}]} />
                  </View>
                  <Text style={styles.swatchEmoji}>{t.emoji}</Text>
                  <Text
                    style={[
                      styles.swatchName,
                      {color: isActive ? t.preview.accent : (t.isDark ? '#A0A0A0' : '#606060')},
                    ]}
                    numberOfLines={1}>
                    {t.name}
                  </Text>
                  {isActive && (
                    <View style={[styles.swatchCheck, {backgroundColor: t.preview.accent}]}>
                      <Text style={styles.swatchCheckText}>✓</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
          <Text style={[styles.themeHint, {color: c.textMuted}]}>
            {theme.isDark ? '🌙 Dark theme' : '☀️ Light theme'} active
          </Text>
        </TutorialTarget>
      </View>

      {/* Watering Schedule */}
      <View style={styles.sectionBlock}>
        <Text style={[styles.sectionLabel, {color: c.textMuted}]}>
          WATERING SCHEDULE 💧
        </Text>
        <View style={[styles.card, {backgroundColor: c.surface}]}>

          {/* Limit Warnings */}
          <View style={styles.toggleRow}>
            <View style={styles.toggleLabelGroup}>
              <Text style={[styles.toggleLabel, {color: c.textPrimary}]}>Limit Warnings</Text>
              <Text style={[styles.toggleDesc, {color: c.textMuted}]}>Alert when apps approach their limit</Text>
            </View>
            <Switch
              value={limitWarning}
              onValueChange={v => {
                setLimitWarning(v);
                Settings.setLimitWarningEnabled(v);
              }}
              trackColor={{false: c.surfaceLight, true: c.grassGreen}}
              thumbColor="#FFFFFF"
            />
          </View>

          {/* Daily Reports */}
          <View style={styles.toggleRow}>
            <View style={styles.toggleLabelGroup}>
              <Text style={[styles.toggleLabel, {color: c.textPrimary}]}>Daily Reports</Text>
              <Text style={[styles.toggleDesc, {color: c.textMuted}]}>Evening summary of your garden's health</Text>
            </View>
            <Switch
              value={dailyReport}
              onValueChange={v => {
                setDailyReport(v);
                Settings.setDailyReportEnabled(v);
              }}
              trackColor={{false: c.surfaceLight, true: c.grassGreen}}
              thumbColor="#FFFFFF"
            />
          </View>

          {/* Usage Warnings */}
          <View style={styles.toggleRow}>
            <View style={styles.toggleLabelGroup}>
              <Text style={[styles.toggleLabel, {color: c.textPrimary}]}>Usage Warnings</Text>
              <Text style={[styles.toggleDesc, {color: c.textMuted}]}>Nudge when screen time is climbing</Text>
            </View>
            <Switch
              value={usageWarnings}
              onValueChange={v => {
                setUsageWarnings(v);
                Settings.setUsageWarningsEnabled(v);
              }}
              trackColor={{false: c.surfaceLight, true: c.grassGreen}}
              thumbColor="#FFFFFF"
            />
          </View>

          {/* Periodic Check-ins */}
          <View style={styles.toggleRow}>
            <View style={styles.toggleLabelGroup}>
              <Text style={[styles.toggleLabel, {color: c.textPrimary}]}>Periodic Check-ins</Text>
              <Text style={[styles.toggleDesc, {color: c.textMuted}]}>Regular garden health updates</Text>
            </View>
            <Switch
              value={periodicCheckIns}
              onValueChange={v => {
                setPeriodicCheckIns(v);
                Settings.setPeriodicCheckInsEnabled(v);
              }}
              trackColor={{false: c.surfaceLight, true: c.grassGreen}}
              thumbColor="#FFFFFF"
            />
          </View>

          {/* Daily Nudges */}
          <View style={[styles.toggleRow, styles.toggleRowLast]}>
            <View style={styles.toggleLabelGroup}>
              <Text style={[styles.toggleLabel, {color: c.textPrimary}]}>Daily Nudges</Text>
              <Text style={[styles.toggleDesc, {color: c.textMuted}]}>Morning, afternoon & evening reminders</Text>
            </View>
            <Switch
              value={dailyNudges}
              onValueChange={v => {
                setDailyNudges(v);
                Settings.setDailyNudgesEnabled(v);
                if (v) {
                  scheduleMotivationalNudges(0);
                } else {
                  cancelAllScheduledNotifications();
                }
              }}
              trackColor={{false: c.surfaceLight, true: c.grassGreen}}
              thumbColor="#FFFFFF"
            />
          </View>

        </View>
      </View>

      {/* Garden Plot */}
      <View style={styles.sectionBlock}>
        <Text style={[styles.sectionLabel, {color: c.textMuted}]}>
          GARDEN PLOT 🌱
        </Text>
        <TutorialTarget
          tutorialId="maintain_goal"
          scrollRef={scrollRef}
          style={[styles.card, {backgroundColor: c.surface}]}>
          <Text style={[styles.currentGoal, {color: c.textSecondary}]}>
            Current: {formatDuration(goalMs)}
          </Text>
          <View style={styles.pillRow}>
            {GOAL_OPTIONS.map(opt => {
              const isActive = goalMs === opt.ms;
              return (
                <TouchableOpacity
                  key={opt.ms}
                  activeOpacity={0.75}
                  onPress={() => handleGoalChange(opt.ms)}
                  style={[
                    styles.pill,
                    isActive
                      ? {backgroundColor: c.grassGreen, shadowColor: c.grassGreen}
                      : {backgroundColor: c.surfaceLight},
                  ]}>
                  <Text style={[
                    styles.pillText,
                    {color: isActive ? '#FFFFFF' : c.textSecondary},
                  ]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </TutorialTarget>
      </View>

      {/* Screen Time Connection (iOS only) */}
      {Platform.OS === 'ios' && (
        <View style={styles.sectionBlock}>
          <Text style={[styles.sectionLabel, {color: c.textMuted}]}>
            SCREEN TIME 📱
          </Text>
          <View style={[styles.card, {backgroundColor: c.surface}]}>

            {/* Status indicator */}
            <View style={styles.screenTimeStatusRow}>
              <View style={[
                styles.statusDot,
                {backgroundColor:
                  screenTimeStatus === 'approved' ? c.grassGreen
                  : screenTimeStatus === 'denied' ? '#EF4444'
                  : screenTimeStatus === 'unavailable' ? c.textMuted
                  : c.sunYellow},
              ]} />
              <Text style={[styles.screenTimeStatusText, {color: c.textSecondary}]}>
                {screenTimeStatus === 'approved'
                  ? 'Connected — tracking real app usage'
                  : screenTimeStatus === 'denied'
                  ? 'Denied — tap to retry'
                  : screenTimeStatus === 'unavailable'
                  ? 'Not available on this device'
                  : screenTimeStatus === 'not_determined'
                  ? 'Not connected yet'
                  : 'Ready to connect'}
              </Text>
            </View>

            {/* Connect / Status actions */}
            {screenTimeStatus !== 'approved' ? (
              <TouchableOpacity
                style={[styles.connectButton, {backgroundColor: c.grassGreen}]}
                onPress={handleConnectScreenTime}
                activeOpacity={0.7}
                disabled={screenTimeLoading}>
                {screenTimeLoading ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.connectButtonText}>
                    Connect Screen Time
                  </Text>
                )}
              </TouchableOpacity>
            ) : (
              <>
                {/* Monitoring toggle */}
                <View style={[styles.toggleRow, {marginTop: spacing.sm}]}>
                  <View style={styles.toggleLabelGroup}>
                    <Text style={[styles.toggleLabel, {color: c.textPrimary}]}>Activity Monitoring</Text>
                    <Text style={[styles.toggleDesc, {color: c.textMuted}]}>
                      {isMonitoring ? 'Tracking daily usage' : 'Paused'}
                    </Text>
                  </View>
                  <Switch
                    value={isMonitoring}
                    onValueChange={handleToggleMonitoring}
                    trackColor={{false: c.surfaceLight, true: c.grassGreen}}
                    thumbColor="#FFFFFF"
                    disabled={screenTimeLoading}
                  />
                </View>

                {/* Real Screen Time inline widget.
                    Apple's DeviceActivityReport extension renders the real
                    per-day total and app count directly into this native
                    view. Because of the extension sandbox, we can't read
                    the underlying numbers from JS — but the user sees
                    their actual phone usage rendered at full fidelity. */}
                <View style={[styles.realUsageRow, {borderTopColor: c.surfaceLight, flexDirection: 'column', alignItems: 'stretch'}]}>
                  <Text style={[styles.realUsageLabel, {color: c.textMuted, marginBottom: 8}]}>Today's real screen time</Text>
                  <ScreenTimeReportView style={{height: 100, width: '100%'}} />
                </View>

                {/* Refresh button — also triggers the DeviceActivityReport
                    modal under the hood, which is what actually forces
                    iOS to populate real Screen Time data into our shared
                    store. User doesn't need to see any extra UI. */}
                <TouchableOpacity
                  style={[styles.refreshButton, {borderColor: c.grassGreen + '40'}]}
                  onPress={async () => {
                    ReactNativeHapticFeedback.trigger('impactLight');
                    // presentUsageReport shows Apple's report view briefly,
                    // which is the only reliable way to fire the extension.
                    // Falls back silently to the lightweight refresh if the
                    // native method isn't available.
                    await PlatformUsage.presentUsageReport();
                    await PlatformUsage.refreshUsageData();
                    await refreshScreenTimeStatus();
                  }}
                  activeOpacity={0.7}>
                  <Text style={[styles.refreshButtonText, {color: c.grassGreen}]}>Refresh Data</Text>
                </TouchableOpacity>

                {/* Force-reconnect: revoke + re-request FamilyControls auth.
                    iOS can get into a state where authorizationStatus reports
                    "approved" but the extension binding is stale — it silently
                    refuses to launch the DeviceActivityReport extension even
                    though everything looks authorized. A full revoke/re-auth
                    round-trip is the only way to re-bind it. We show this as
                    a separate button because it re-prompts the user for
                    Screen Time permission, which is jarring if unexpected. */}
                <TouchableOpacity
                  style={[styles.refreshButton, {borderColor: c.grassGreen + '40', marginTop: 8}]}
                  onPress={async () => {
                    ReactNativeHapticFeedback.trigger('impactLight');
                    Alert.alert(
                      'Force Reconnect',
                      'This will revoke and re-request Screen Time permission. iOS will prompt you to allow it again. Continue?',
                      [
                        {text: 'Cancel', style: 'cancel'},
                        {
                          text: 'Reconnect',
                          onPress: async () => {
                            try {
                              const status = await PlatformUsage.reauthorizeScreenTime();
                              if (status === 'approved') {
                                await PlatformUsage.startMonitoring();
                                // Open the usage report so iOS is forced to
                                // try launching the freshly-rebound extension.
                                await PlatformUsage.presentUsageReport();
                                await refreshScreenTimeStatus();
                                Alert.alert('Reconnected', 'Screen Time re-authorized. Wait a few seconds then open Diagnostics.');
                              } else {
                                Alert.alert('Reconnect failed', `Status: ${status}`);
                              }
                            } catch (e: any) {
                              Alert.alert('Reconnect error', e?.message ?? 'Unknown error');
                            }
                          },
                        },
                      ],
                    );
                  }}
                  activeOpacity={0.7}>
                  <Text style={[styles.refreshButtonText, {color: c.grassGreen}]}>Force Reconnect Screen Time</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.refreshButton, {borderColor: c.grassGreen + '40', marginTop: 8}]}
                  onPress={async () => {
                    ReactNativeHapticFeedback.trigger('impactLight');
                    // Fetch both in parallel — getHealthSignal is the Monitor-
                    // based sun% signal, getDebugState is the Report-extension
                    // diagnostics. They're independent code paths.
                    const [debug, signal] = await Promise.all([
                      PlatformUsage.getDebugState(),
                      PlatformUsage.getHealthSignal(),
                    ]);
                    if (!debug) {
                      Alert.alert('Diagnostics', 'Native module not available.');
                      return;
                    }
                    const fmtAgo = (ts: number) => {
                      if (!ts) return 'never';
                      const secs = Math.floor(Date.now() / 1000 - ts);
                      if (secs < 60) return `${secs}s ago`;
                      const m = Math.floor(secs / 60);
                      if (m < 60) return `${m}m ago`;
                      return `${Math.floor(m / 60)}h ${m % 60}m ago`;
                    };
                    // Pre-compute Monitor-side lines so we can splice them
                    // into the alert between extension state and auth.
                    const signalLines: string[] = [];
                    if (signal) {
                      const fractions = [0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 2.0];
                      const idx = signal.bucket > 0
                        ? Math.min(signal.bucket - 1, fractions.length - 1)
                        : -1;
                      const pctLabel = idx >= 0
                        ? `≥${Math.round(fractions[idx] * 100)}% of goal`
                        : '0 (no threshold crossed yet)';
                      signalLines.push(
                        `Health bucket: ${signal.bucket}/${signal.totalBuckets} (${pctLabel})`,
                        `Last threshold: ${fmtAgo(signal.lastThresholdAt)}`,
                        `Monitor active: ${signal.monitoringActive}`,
                        `Monitor goal: ${signal.goalSeconds}s`,
                      );
                    }
                    Alert.alert(
                      'Diagnostics',
                      [
                        ...signalLines,
                        ...(signalLines.length ? ['—'] : []),
                        `Auth: ${debug.authStatus}`,
                        `Today total (UD): ${Math.round(debug.todayTotalSeconds)}s`,
                        `Today total (file): ${Math.round(debug.fileBackupTotalSeconds)}s`,
                        // View-attachment markers: these tell us whether the
                        // native DeviceActivityReport UIView was ever mounted
                        // into a parent VC. If "never", the extension can't
                        // possibly fire (iOS only launches it when the view
                        // renders). If recent but makeConfig is still never,
                        // the problem is with the extension itself, not RN.
                        //
                        // "created" = the view manager instantiated the UIView;
                        // "attached" = the view actually ended up inside a VC.
                        // created-but-not-attached is the classic RN culling
                        // bug. attached-but-no-makeConfig is an iOS / entitlement
                        // problem.
                        `Today view attached: ${fmtAgo(debug.reportViewAttachedAt)}`,
                        `Period view created: ${fmtAgo(debug.periodReportViewCreatedAt)}`,
                        `Period view attached: ${fmtAgo(debug.periodReportViewAttachedAt)}`,
                        // Extension-side markers: written from INSIDE the
                        // extension process. If "ext process started" is
                        // "never", iOS is refusing to launch the extension
                        // binary at all — a stale FamilyControls binding,
                        // provisioning issue, or signing mismatch. If it
                        // IS started but makeConfig is "never", iOS loaded
                        // the binary but never asked it for data (the
                        // report view isn't being rendered at a size /
                        // context that triggers a data request).
                        `Ext process started: ${fmtAgo(debug.extProcessStartedAt)}`,
                        `Ext makeConfig (UD): ${fmtAgo(debug.makeConfigCalledAt)}`,
                        `Ext wrote data (file): ${fmtAgo(debug.fileBackupLastUpdate)}`,
                        // Fix A/B instrumentation
                        `Proof marker: ${debug.proofFileExists ? 'YES' : 'no'}`,
                        debug.makeconfigProofStatus
                          ? `Proof status: ${debug.makeconfigProofStatus.slice(0, 40)}`
                          : '',
                        `Last read (${fmtAgo(debug.lastReadAt)}): ${debug.lastReadSource || '—'}`,
                        `Main has container: ${debug.mainHasContainer}`,
                        `Ext wrote file: ${debug.extensionFileExists}`,
                        debug.extensionFileContent
                          ? `File: ${debug.extensionFileContent.slice(0, 80)}`
                          : '',
                        `Monitoring: ${debug.monitoringActive}`,
                        `Blocked apps: ${debug.blockedAppsCount}`,
                        `Group: ${debug.appGroup}`,
                      ]
                        .filter(Boolean)
                        .join('\n'),
                    );
                  }}
                  activeOpacity={0.7}>
                  <Text style={[styles.refreshButtonText, {color: c.grassGreen}]}>Show Diagnostics</Text>
                </TouchableOpacity>
              </>
            )}

            <Text style={[styles.screenTimeHint, {color: c.textMuted}]}>
              {screenTimeStatus === 'approved'
                ? 'Real per-app data powers your garden health score.'
                : 'Connect to track real usage across all your apps. Data stays on-device.'}
            </Text>
          </View>
        </View>
      )}

      {/* Garden Tools */}
      <View style={styles.sectionBlock}>
        <Text style={[styles.sectionLabel, {color: c.textMuted}]}>
          GARDEN TOOLS 🛠️
        </Text>
        <View style={[styles.card, {backgroundColor: c.surface}]}>
          <TutorialTarget
            tutorialId="maintain_replay"
            scrollRef={scrollRef}
            style={styles.toolButton}>
            <GradientButton
              title="Replay Onboarding"
              onPress={() => {
                Alert.alert(
                  'Replay Onboarding',
                  'This will reset onboarding. Close and reopen the app to see it.',
                  [
                    {text: 'Cancel', style: 'cancel'},
                    {
                      text: 'Reset',
                      style: 'destructive',
                      onPress: () => {
                        Settings.setOnboardingComplete(false);
                        Settings.setTutorialCompleted(false);
                        Alert.alert('Done', 'Close and reopen the app to see onboarding.');
                      },
                    },
                  ],
                );
              }}
              variant="blue"
            />
          </TutorialTarget>
          <GradientButton
            title="Clear All Data"
            onPress={() => {
              Alert.alert(
                'Clear All Data',
                'This will reset your garden back to a seed and clear all settings. Are you sure?',
                [
                  {text: 'Cancel', style: 'cancel'},
                  {
                    text: 'Clear',
                    style: 'destructive',
                    onPress: () => {
                      clearAllTables();
                      settingsStorage.clearAll();
                      Garden.reset();
                      Alert.alert('Done', 'All data cleared. Close and reopen the app.');
                    },
                  },
                ],
              );
            }}
            variant="danger"
            style={styles.toolButtonLast}
          />
        </View>
      </View>

      {/* Footer / About */}
      <View style={styles.footer}>
        <Text style={[styles.footerBrand, {color: c.textMuted}]}>🌿 TouchGrass</Text>
        <Text style={[styles.footerVersion, {color: c.textMuted}]}>Version 1.0.0</Text>
        <Text style={[styles.footerDesc, {color: c.textMuted}]}>
          Free, privacy-first screen time management.
        </Text>
      </View>

    </ScrollView>
  );
}

// Helper for dynamic styles (not used yet but reserved for future)
function createDynamicStyles(c: typeof ALL_THEMES[0]['colors']) {
  return {};
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
  },

  // Screen header
  header: {
    marginBottom: spacing.lg,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 6,
  },
  headerSubtitle: {
    fontSize: 14,
    lineHeight: 20,
  },

  // Section structure
  sectionBlock: {
    marginBottom: spacing.lg,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
    paddingHorizontal: 4,
  },
  card: {
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },

  // Theme picker
  themePickerLabel: {
    fontSize: 13,
    marginBottom: spacing.md,
  },
  themeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  themeSwatch: {
    width: '30%',
    flexGrow: 1,
    flexBasis: '28%',
    borderRadius: 16,
    borderWidth: 2.5,
    padding: spacing.sm,
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  swatchPreview: {
    width: '100%',
    height: 44,
    borderRadius: 10,
    padding: 8,
    marginBottom: 6,
    justifyContent: 'center',
  },
  swatchDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginBottom: 4,
  },
  swatchLine: {
    width: '70%',
    height: 3,
    borderRadius: 2,
    marginBottom: 3,
  },
  swatchLineShort: {
    width: '45%',
  },
  swatchEmoji: {
    fontSize: 18,
    marginBottom: 2,
  },
  swatchName: {
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  swatchCheck: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchCheckText: {
    color: '#FFF',
    fontSize: 9,
    fontWeight: '900',
  },
  themeHint: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 4,
  },

  // Toggle rows
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  toggleRowLast: {
    marginBottom: spacing.xs,
  },
  toggleLabelGroup: {
    flex: 1,
    marginRight: spacing.md,
  },
  toggleLabel: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  toggleDesc: {
    fontSize: 12,
    lineHeight: 17,
  },

  // Garden Plot — goal pills
  currentGoal: {
    fontSize: 13,
    marginBottom: spacing.md,
  },
  pillRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
    marginBottom: spacing.xs,
  },
  pill: {
    borderRadius: 9999,
    paddingVertical: 8,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.45,
    shadowRadius: 8,
    elevation: 4,
  },
  pillText: {
    fontSize: 14,
    fontWeight: '600',
  },

  // Screen Time section
  screenTimeStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  screenTimeStatusText: {
    fontSize: 13,
    fontWeight: '500',
  },
  connectButton: {
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
    minHeight: 48,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  connectButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  realUsageRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: spacing.sm,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  realUsageLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  realUsageValue: {
    fontSize: 15,
    fontWeight: '700',
  },
  refreshButton: {
    borderRadius: 12,
    borderWidth: 1.5,
    paddingVertical: 10,
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  refreshButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },
  screenTimeHint: {
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },

  // Garden Tools — buttons
  toolButton: {
    marginBottom: spacing.sm,
  },
  toolButtonLast: {
    marginBottom: spacing.xs,
  },

  // Footer
  footer: {
    alignItems: 'center',
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  footerBrand: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 3,
  },
  footerVersion: {
    fontSize: 12,
    marginBottom: 6,
  },
  footerDesc: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
});
