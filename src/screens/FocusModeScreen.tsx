import React, {useState, useEffect, useRef, useCallback} from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  Linking,
  Dimensions,
  AppState,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, {Circle, Defs, LinearGradient as SvgLinearGradient, Stop} from 'react-native-svg';
import {colors, gradients} from '../shared/theme/colors';
import {useTheme} from '../shared/theme/ThemeContext';
import {typography} from '../shared/theme/typography';
import {spacing} from '../shared/theme/spacing';
import {GradientButton} from '../shared/components/GradientButton';
import notifee from '@notifee/react-native';
import {
  scheduleFocusSessionNotifications,
  cancelFocusSessionNotifications,
} from '../features/notifications/notificationService';
import {getSproutlyZenImage} from '../features/garden/sproutlyAssets';
import {Garden} from '../features/garden/gardenState';
import {GardenGrid} from '../features/garden/gardenGridState';
import {FocusSession} from '../features/focus/focusSessionState';
import {LiveActivity} from '../native/LiveActivity';
import {TutorialTarget} from '../features/tutorial/TutorialTarget';
import {useTutorial} from '../features/tutorial/TutorialContext';
import {TUTORIAL_STEPS} from '../features/tutorial/tutorialSteps';

// ─── Constants ───────────────────────────────────────────────────────────────

const ZEN_DURATIONS = [
  {label: '15m', ms: 15 * 60 * 1000},
  {label: '30m', ms: 30 * 60 * 1000},
  {label: '1h', ms: 60 * 60 * 1000},
  {label: '2h', ms: 2 * 60 * 60 * 1000},
];

const POMODORO_FOCUS_MS = 25 * 60 * 1000;
const POMODORO_BREAK_MS = 5 * 60 * 1000;

const RING_DIAMETER = 280;
const RING_STROKE = 8;
const RING_RADIUS = (RING_DIAMETER - RING_STROKE * 2) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const {width: SCREEN_WIDTH} = Dimensions.get('window');

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatIdleTime(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

type SessionMode = 'focus' | 'pomodoro';
type PomodoroPhase = 'focus' | 'break';

// ─── Component ───────────────────────────────────────────────────────────────

export function FocusModeScreen() {
  const {theme} = useTheme();
  const tc = theme.colors;
  const gardenState = Garden.getState();
  // Ref to the idle ScrollView so the tutorial can auto-scroll the
  // mode picker and Start button into view when those steps activate —
  // they sit below the timer ring and are off-screen on first render.
  const idleScrollRef = useRef<ScrollView>(null);

  // Drive tutorial auto-scroll from the screen level. TutorialTarget's
  // measureLayout-based scroll didn't fire reliably (the callback seems
  // to no-op mid-transition), so we hardcode known scroll positions for
  // each zen step. scrollToEnd is used for zen_start since the Start
  // button sits at the bottom of the content.
  const {isTutorialActive, currentStep} = useTutorial();
  useEffect(() => {
    if (!isTutorialActive) return;
    const step = TUTORIAL_STEPS[currentStep];
    if (!step?.target) return;
    const scroll = idleScrollRef.current;
    if (!scroll) return;
    // Delay so the step change has committed and the tab transition
    // (if any) has settled before we animate the scroll.
    const t = setTimeout(() => {
      if (step.target === 'zen_duration') {
        scroll.scrollTo({y: 0, animated: true});
      } else if (step.target === 'zen_modes') {
        // ~timer ring (280pt) + hero (~280pt) - headroom
        scroll.scrollTo({y: 420, animated: true});
      } else if (step.target === 'zen_start') {
        scroll.scrollToEnd({animated: true});
      }
    }, 150);
    return () => clearTimeout(t);
  }, [isTutorialActive, currentStep]);

  // Session state — restored from MMKV on mount
  const [isActive, setIsActive] = useState(false);
  const [sessionMode, setSessionMode] = useState<SessionMode>('focus');
  const [remainingMs, setRemainingMs] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Pomodoro state
  const [pomodoroPhase, setPomodoroPhase] = useState<PomodoroPhase>('focus');
  const [pomodoroRound, setPomodoroRound] = useState(1);
  const [totalPomodoroRounds, setTotalPomodoroRounds] = useState(4);

  // Selected quick duration
  const [selectedDurationMs, setSelectedDurationMs] = useState(30 * 60 * 1000);
  const [isCustomDuration, setIsCustomDuration] = useState(false);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customMinutesText, setCustomMinutesText] = useState('');
  // Focus mode picker — 'solo' | 'pomodoro' | 'deepwork'
  const [focusMode, setFocusMode] = useState<'solo' | 'pomodoro' | 'deepwork'>('solo');

  // Track total duration for the progress ring
  const totalDurationRef = useRef<number>(0);

  // ─── Restore session from MMKV on mount ───────────────────────────────────

  const syncFromPersisted = useCallback(() => {
    const {session, justCompleted} = FocusSession.checkCompletion();
    if (!session.isActive) {
      setIsActive(false);
      return;
    }

    // Restore UI state from persisted session
    setSessionMode(session.mode);
    setPomodoroPhase(session.phase);
    setPomodoroRound(session.pomodoroRound);
    setTotalPomodoroRounds(session.totalPomodoroRounds);
    setSelectedDurationMs(session.focusDurationMs);
    totalDurationRef.current = session.totalDurationMs;

    if (justCompleted) {
      // Phase ended while phone was locked — handle transition
      handlePhaseComplete(session);
    } else {
      // Still running — update remaining time
      setRemainingMs(FocusSession.remainingMs(session));
      setIsActive(true);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Restore on mount
  useEffect(() => {
    syncFromPersisted();
  }, [syncFromPersisted]);

  // ─── AppState listener: resume/complete when returning from background ────

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        syncFromPersisted();
      }
    });
    return () => sub.remove();
  }, [syncFromPersisted]);

  // ─── Timer tick (only updates UI — completion check uses Date.now()) ──────

  useEffect(() => {
    if (!isActive) return;

    intervalRef.current = setInterval(() => {
      const session = FocusSession.get();
      if (!session.isActive) {
        setIsActive(false);
        if (intervalRef.current) clearInterval(intervalRef.current);
        return;
      }

      const remaining = FocusSession.remainingMs(session);
      if (remaining <= 0) {
        if (intervalRef.current) clearInterval(intervalRef.current);
        // Phase completed while app was open — re-read from MMKV to avoid
        // double-count if checkCompletion() already incremented
        const fresh = FocusSession.get();
        if (fresh.phase === 'focus' && fresh.completedSessions === session.completedSessions) {
          fresh.completedSessions += 1;
          FocusSession.save(fresh);
        }
        handlePhaseComplete(fresh);
      } else {
        setRemainingMs(remaining);
      }
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isActive]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Phase completion handler ─────────────────────────────────────────────

  const handlePhaseComplete = (session: ReturnType<typeof FocusSession.get>) => {
    const breakMinLabel = Math.round(POMODORO_BREAK_MS / 60000);

    if (session.phase === 'focus') {
      if (session.mode === 'focus' || session.pomodoroRound >= session.totalPomodoroRounds) {
        // All done — capture endsAt before end() wipes it so we can attribute
        // the count to the day the phase actually ENDED (not the day the
        // user opened the app to acknowledge).
        const endedAt = session.endsAt;
        const completed = FocusSession.end();
        FocusSession.addCompleted(completed, endedAt);
        const leavesEarned = completed * 5;
        GardenGrid.awardLeaves(leavesEarned);
        setIsActive(false);
        setRemainingMs(0);
        notifee.cancelNotification('focus-session-active');
        LiveActivity.end();

        const totalMin = completed * Math.round(session.focusDurationMs / 60000);
        Alert.alert(
          `Session Complete! +${leavesEarned} 🍃`,
          completed > 1
            ? `You crushed ${completed} rounds of focus!\nThat's ${totalMin} minutes off your phone. +${leavesEarned} leaves earned!`
            : `Great job staying focused! ${totalMin} minutes of deep focus. +${leavesEarned} leaves for your garden!`,
        );
      } else {
        // Pomodoro: focus done → break
        Alert.alert(
          'Break Time!',
          `Round ${session.pomodoroRound} done! Take a ${breakMinLabel}-minute break.\nStretch, hydrate, look away from your screen.`,
          [
            {
              text: 'Start Break',
              onPress: () => {
                const updated = FocusSession.advancePomodoro(session, POMODORO_BREAK_MS);
                setPomodoroPhase('break');
                totalDurationRef.current = POMODORO_BREAK_MS;
                setRemainingMs(POMODORO_BREAK_MS);
                setIsActive(true);
                // Update Live Activity to break phase — countdown ticks
                // locally toward the new endsAt, no further JS needed
                // until next phase boundary.
                LiveActivity.update({
                  phase: 'break',
                  mode: updated.mode,
                  endsAtMs: updated.endsAt,
                  phaseStartedAtMs: Date.now(),
                  pomodoroRound: updated.pomodoroRound,
                  totalPomodoroRounds: updated.totalPomodoroRounds,
                });
              },
            },
          ],
        );
        // Pause active state until user taps
        setIsActive(false);
      }
    } else {
      // Break done → next focus round
      if (session.pomodoroRound >= session.totalPomodoroRounds) {
        // Final break done — session over
        const endedAt = session.endsAt;
        const completed = FocusSession.end();
        FocusSession.addCompleted(completed, endedAt);
        const leavesEarned = completed * 5;
        GardenGrid.awardLeaves(leavesEarned);
        setIsActive(false);
        setRemainingMs(0);
        LiveActivity.end();
        const totalMin = completed * Math.round(session.focusDurationMs / 60000);
        Alert.alert(
          `All Rounds Complete! +${leavesEarned} 🍃`,
          `You crushed ${completed} rounds of focus!\nThat's ${totalMin} minutes off your phone. +${leavesEarned} leaves earned!`,
        );
      } else {
        Alert.alert(
          'Break Over!',
          `Time to lock back in. Round ${session.pomodoroRound + 1} of ${session.totalPomodoroRounds}.\nPut your phone down and focus!`,
          [
            {
              text: 'Start Focus',
              onPress: () => {
                const updated = FocusSession.advancePomodoro(session, POMODORO_BREAK_MS);
                setPomodoroRound(updated.pomodoroRound);
                setPomodoroPhase('focus');
                totalDurationRef.current = updated.focusDurationMs;
                setRemainingMs(updated.focusDurationMs);
                setIsActive(true);
                LiveActivity.update({
                  phase: 'focus',
                  mode: updated.mode,
                  endsAtMs: updated.endsAt,
                  phaseStartedAtMs: Date.now(),
                  pomodoroRound: updated.pomodoroRound,
                  totalPomodoroRounds: updated.totalPomodoroRounds,
                });
              },
            },
          ],
        );
        setIsActive(false);
      }
    }
  };

  // ─── Start / End session ──────────────────────────────────────────────────

  const promptDNDThenStart = (onConfirm: () => void) => {
    Alert.alert(
      'Turn on Do Not Disturb?',
      'For the best focus, enable Do Not Disturb and put your phone down. The timer keeps running even when your phone is locked!',
      [
        {
          text: 'Open Settings',
          onPress: () => {
            Linking.openURL('App-Prefs:root=FOCUS');
            setTimeout(onConfirm, 1000);
          },
        },
        {
          text: 'Skip, just start',
          style: 'cancel',
          onPress: onConfirm,
        },
      ],
    );
  };

  const startFocusSession = () => {
    promptDNDThenStart(() => {
      const session = FocusSession.start({
        mode: 'focus',
        durationMs: selectedDurationMs,
        pomodoroRounds: 1,
      });

      setSessionMode('focus');
      setPomodoroPhase('focus');
      setPomodoroRound(1);
      setTotalPomodoroRounds(1);
      totalDurationRef.current = selectedDurationMs;
      setRemainingMs(selectedDurationMs);
      setIsActive(true);

      // Lock-screen Live Activity (iOS 16.1+). Failures are silent —
      // the in-app timer keeps working without it.
      LiveActivity.start({
        mode: 'focus',
        phase: 'focus',
        endsAtMs: session.endsAt,
        phaseStartedAtMs: session.startedAt,
        pomodoroRound: 1,
        totalPomodoroRounds: 1,
      });

      // Post immediate "running" notification so it shows on lock screen
      notifee.displayNotification({
        id: 'focus-session-active',
        title: '🧘 Focus Session Active',
        body: `${Math.round(selectedDurationMs / 60000)} minutes of deep focus. Put your phone down!`,
        android: {
          channelId: 'touchgrass-alerts',
          ongoing: true,
          pressAction: {id: 'default'},
        },
      });

      scheduleFocusSessionNotifications(selectedDurationMs, 0, 1);
    });
  };

  const startPomodoroSession = () => {
    promptDNDThenStart(() => {
      const session = FocusSession.start({
        mode: 'pomodoro',
        durationMs: selectedDurationMs,
        pomodoroRounds: totalPomodoroRounds,
      });

      setSessionMode('pomodoro');
      setPomodoroPhase('focus');
      setPomodoroRound(1);
      totalDurationRef.current = selectedDurationMs;
      setRemainingMs(selectedDurationMs);
      setIsActive(true);

      // Lock-screen Live Activity (iOS 16.1+). Failures are silent.
      LiveActivity.start({
        mode: 'pomodoro',
        phase: 'focus',
        endsAtMs: session.endsAt,
        phaseStartedAtMs: session.startedAt,
        pomodoroRound: 1,
        totalPomodoroRounds: totalPomodoroRounds,
      });

      // Post immediate "running" notification so it shows on lock screen
      notifee.displayNotification({
        id: 'focus-session-active',
        title: '🍅 Pomodoro Active',
        body: `Round 1/${totalPomodoroRounds} — ${Math.round(selectedDurationMs / 60000)} min focus. Put your phone down!`,
        android: {
          channelId: 'touchgrass-alerts',
          ongoing: true,
          pressAction: {id: 'default'},
        },
      });

      scheduleFocusSessionNotifications(
        selectedDurationMs,
        POMODORO_BREAK_MS,
        totalPomodoroRounds,
      );
    });
  };

  const endSession = () => {
    Alert.alert('End Session', 'Are you sure you want to end early?', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'End Session',
        style: 'destructive',
        onPress: () => {
          const completed = FocusSession.end();
          if (completed > 0) {
            FocusSession.addCompleted(completed);
            GardenGrid.awardLeaves(completed * 5);
          }
          setIsActive(false);
          setRemainingMs(0);
          setPomodoroRound(1);
          setPomodoroPhase('focus');
          if (intervalRef.current) clearInterval(intervalRef.current);
          cancelFocusSessionNotifications();
          notifee.cancelNotification('focus-session-active');
          LiveActivity.end();
        },
      },
    ]);
  };

  // ─── Active session view ──────────────────────────────────────────────────

  if (isActive) {
    const isPomo = sessionMode === 'pomodoro';
    const isBreakPhase = pomodoroPhase === 'break';
    const phaseColor = isBreakPhase ? colors.sunYellow : colors.grassGreen;

    const progress =
      totalDurationRef.current > 0
        ? remainingMs / totalDurationRef.current
        : 0;
    const strokeDashoffset = RING_CIRCUMFERENCE * (1 - progress);

    return (
      <View style={[styles.activeScreen, {backgroundColor: colors.background}]}>
        {/* Progress ring + timer */}
        <View style={styles.ringWrapper}>
          <Svg
            width={RING_DIAMETER}
            height={RING_DIAMETER}
            style={styles.ringSvg}>
            {/* Outer glow ring */}
            <Circle
              cx={RING_DIAMETER / 2}
              cy={RING_DIAMETER / 2}
              r={RING_RADIUS + 6}
              stroke={`${phaseColor}10`}
              strokeWidth={4}
              fill="none"
            />
            {/* Track */}
            <Circle
              cx={RING_DIAMETER / 2}
              cy={RING_DIAMETER / 2}
              r={RING_RADIUS}
              stroke="rgba(52,211,153,0.08)"
              strokeWidth={RING_STROKE}
              fill="none"
            />
            {/* Progress */}
            <Circle
              cx={RING_DIAMETER / 2}
              cy={RING_DIAMETER / 2}
              r={RING_RADIUS}
              stroke={phaseColor}
              strokeWidth={RING_STROKE}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${RING_CIRCUMFERENCE}`}
              strokeDashoffset={strokeDashoffset}
              rotation="-90"
              origin={`${RING_DIAMETER / 2}, ${RING_DIAMETER / 2}`}
            />
          </Svg>

          <View style={styles.ringInner}>
            <Text style={[styles.activeTimer, {color: colors.textPrimary}]}>
              {formatCountdown(remainingMs)}
            </Text>
            <Text style={[styles.activeTimerLabel, {color: colors.textMuted}]}>REMAINING</Text>
          </View>
        </View>

        {/* Phase indicator */}
        <View style={styles.phaseRow}>
          <View style={[styles.phasePill, {borderColor: `${phaseColor}40`}]}>
            <View style={[styles.phaseDot, {backgroundColor: phaseColor}]} />
            <Text style={[styles.phaseText, {color: phaseColor}]}>
              {isBreakPhase ? 'Break' : 'Focus'}
            </Text>
          </View>
          {isPomo && (
            <Text style={[styles.phaseRoundText, {color: colors.textMuted}]}>
              Round {pomodoroRound}/{totalPomodoroRounds}
            </Text>
          )}
        </View>

        {/* Put your phone down prompt */}
        {!isBreakPhase && (
          <Text style={[styles.putDownText, {color: colors.textMuted}]}>
            Put your phone down. The timer keeps running!
          </Text>
        )}

        {/* Pomodoro dots */}
        {isPomo && (
          <View style={styles.activeDots}>
            {Array.from({length: totalPomodoroRounds}).map((_, i) => (
              <View
                key={i}
                style={[
                  styles.activeDot,
                  i < pomodoroRound - (pomodoroPhase === 'focus' ? 1 : 0)
                    ? styles.activeDotDone
                    : i === pomodoroRound - 1
                    ? styles.activeDotCurrent
                    : styles.activeDotPending,
                ]}
              />
            ))}
          </View>
        )}

        <View style={styles.activeSpacer} />

        {/* Skip break */}
        {isPomo && isBreakPhase && (
          <TouchableOpacity
            style={styles.skipBreakButton}
            onPress={() => {
              if (pomodoroRound >= totalPomodoroRounds) {
                // Final break — end session properly and award leaves
                const completed = FocusSession.end();
                if (completed > 0) {
                  FocusSession.addCompleted(completed);
                  GardenGrid.awardLeaves(completed * 5);
                }
                setIsActive(false);
                setRemainingMs(0);
                setPomodoroRound(1);
                setPomodoroPhase('focus');
                if (intervalRef.current) clearInterval(intervalRef.current);
                cancelFocusSessionNotifications();
                notifee.cancelNotification('focus-session-active');
                LiveActivity.end();
              } else {
                const session = FocusSession.get();
                const updated = FocusSession.advancePomodoro(session, POMODORO_BREAK_MS);
                setPomodoroRound(updated.pomodoroRound);
                setPomodoroPhase('focus');
                totalDurationRef.current = updated.focusDurationMs;
                setRemainingMs(updated.focusDurationMs);
                setIsActive(true);
                LiveActivity.update({
                  phase: 'focus',
                  mode: updated.mode,
                  endsAtMs: updated.endsAt,
                  phaseStartedAtMs: Date.now(),
                  pomodoroRound: updated.pomodoroRound,
                  totalPomodoroRounds: updated.totalPomodoroRounds,
                });
              }
            }}
            activeOpacity={0.7}>
            <Text style={[styles.skipBreakText, {color: colors.textMuted}]}>Skip Break</Text>
          </TouchableOpacity>
        )}

        <GradientButton
          title="End Session"
          onPress={endSession}
          variant="danger"
          style={styles.endSessionButton}
        />
      </View>
    );
  }

  // ─── Idle view ────────────────────────────────────────────────────────────

  return (
    <ScrollView
      ref={idleScrollRef}
      style={[styles.idleScroll, {backgroundColor: colors.background}]}
      contentContainerStyle={styles.idleContent}
      showsVerticalScrollIndicator={false}>
      {/* Hero: title first, smaller mascot below (Option E layout) */}
      <View style={styles.hero}>
        <Text style={[styles.heroEyebrow, {color: colors.textMuted}]}>ZEN SANCTUARY</Text>
        <Text style={[styles.heroTitle, {color: colors.textPrimary}]}>Enter Deep Focus</Text>
        <View style={styles.heroMascotWrap}>
          <View style={styles.heroGlow} />
          <Image
            source={getSproutlyZenImage(gardenState.growthStage)}
            style={styles.heroMascot}
            resizeMode="contain"
          />
        </View>
      </View>

      {/* Central timer ring — Option E gradient stroke (green → blue → purple) */}
      <View style={styles.idleRingSection}>
        <View style={styles.ringWrapper}>
          <Svg
            width={RING_DIAMETER}
            height={RING_DIAMETER}
            style={styles.ringSvg}>
            <Defs>
              <SvgLinearGradient id="zenRingGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                {/* Sage minimal — muted earth tones, monochromatic.
                    Keeps the focus ring quiet so it reads as
                    background environment rather than competing with
                    the timer text in the center. */}
                <Stop offset="0%" stopColor="#86846E" />
                <Stop offset="50%" stopColor="#B5BCA1" />
                <Stop offset="100%" stopColor="#E8E0CC" />
              </SvgLinearGradient>
            </Defs>
            {/* Outer subtle glow ring */}
            <Circle
              cx={RING_DIAMETER / 2}
              cy={RING_DIAMETER / 2}
              r={RING_RADIUS + 8}
              stroke="rgba(90,240,179,0.05)"
              strokeWidth={3}
              fill="none"
            />
            {/* Gradient progress ring */}
            <Circle
              cx={RING_DIAMETER / 2}
              cy={RING_DIAMETER / 2}
              r={RING_RADIUS}
              stroke="url(#zenRingGradient)"
              strokeWidth={RING_STROKE}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${RING_CIRCUMFERENCE}`}
              strokeDashoffset={0}
              rotation="-90"
              origin={`${RING_DIAMETER / 2}, ${RING_DIAMETER / 2}`}
            />
          </Svg>

          <View style={styles.ringInner}>
            <Text style={[styles.idleTimerText, {color: colors.textPrimary}]}>
              {formatIdleTime(selectedDurationMs)}
            </Text>
            <Text style={[styles.idleTimerLabel, {color: colors.textMuted}]}>REMAINING</Text>
          </View>
        </View>
      </View>

      {/* Duration picker */}
      <Text style={[styles.sectionEyebrow, {color: colors.textMuted}]}>SET DURATION</Text>
      <TutorialTarget
        tutorialId="zen_duration"
        scrollRef={idleScrollRef}
        style={styles.durationRow}>
        {ZEN_DURATIONS.map(d => {
          const selected = !isCustomDuration && selectedDurationMs === d.ms;
          return (
            <TouchableOpacity
              key={d.ms}
              style={[
                styles.durationCard,
                selected
                  ? styles.durationCardSelected
                  : styles.durationCardIdle,
                {backgroundColor: selected ? colors.border : colors.surface},
              ]}
              activeOpacity={0.75}
              onPress={() => {
                setSelectedDurationMs(d.ms);
                setIsCustomDuration(false);
              }}>
              <Text
                style={[
                  styles.durationCardLabel,
                  selected
                    ? styles.durationCardLabelSelected
                    : styles.durationCardLabelIdle,
                  {color: selected ? colors.grassGreen : colors.textSecondary},
                ]}>
                {d.label}
              </Text>
              <View
                style={[
                  styles.durationDot,
                  selected
                    ? styles.durationDotSelected
                    : styles.durationDotIdle,
                  selected && {backgroundColor: colors.grassGreen},
                ]}
              />
            </TouchableOpacity>
          );
        })}

        {/* Custom duration card — same row as presets */}
        <TouchableOpacity
          style={[
            styles.durationCard,
            isCustomDuration
              ? styles.durationCardSelected
              : styles.durationCardIdle,
            {backgroundColor: isCustomDuration ? colors.border : colors.surface},
          ]}
          activeOpacity={0.75}
          onPress={() => {
            setCustomMinutesText(
              isCustomDuration
                ? String(Math.round(selectedDurationMs / 60000))
                : '',
            );
            setShowCustomModal(true);
          }}>
          <Text
            style={[
              styles.durationCardLabel,
              isCustomDuration
                ? styles.durationCardLabelSelected
                : styles.durationCardLabelIdle,
              {color: isCustomDuration ? colors.grassGreen : colors.textSecondary},
            ]}>
            {isCustomDuration
              ? `${Math.round(selectedDurationMs / 60000)}m`
              : '✏️'}
          </Text>
          <View
            style={[
              styles.durationDot,
              isCustomDuration
                ? styles.durationDotSelected
                : styles.durationDotIdle,
              isCustomDuration && {backgroundColor: colors.grassGreen},
            ]}
          />
        </TouchableOpacity>
      </TutorialTarget>

      {/* Custom duration modal */}
      <Modal
        visible={showCustomModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCustomModal(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setShowCustomModal(false)}>
            <TouchableOpacity
              activeOpacity={1}
              style={[styles.modalCard, {backgroundColor: colors.surface, borderColor: colors.border}]}
              onPress={() => {}}>
              <Text style={[styles.modalTitle, {color: colors.textPrimary}]}>Custom Duration</Text>
              <Text style={[styles.modalSubtitle, {color: colors.textMuted}]}>
                Enter focus time in minutes
              </Text>

              <View style={styles.modalInputRow}>
                <TextInput
                  style={[styles.modalInput, {backgroundColor: colors.background, borderColor: colors.border, color: colors.grassGreen}]}
                  value={customMinutesText}
                  onChangeText={setCustomMinutesText}
                  keyboardType="number-pad"
                  placeholder="45"
                  placeholderTextColor="rgba(255,255,255,0.2)"
                  autoFocus
                  maxLength={3}
                  selectTextOnFocus
                />
                <Text style={[styles.modalInputUnit, {color: colors.textMuted}]}>min</Text>
              </View>

              {/* Quick suggestions */}
              <View style={styles.modalSuggestions}>
                {[5, 10, 20, 45, 90].map(m => (
                  <TouchableOpacity
                    key={m}
                    style={[styles.modalSuggestionPill, {backgroundColor: colors.border}]}
                    onPress={() => setCustomMinutesText(String(m))}>
                    <Text style={[styles.modalSuggestionText, {color: colors.textSecondary}]}>{m}m</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalCancelButton, {backgroundColor: colors.border}]}
                  onPress={() => setShowCustomModal(false)}>
                  <Text style={[styles.modalCancelText, {color: colors.textSecondary}]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalConfirmButton, {backgroundColor: colors.grassGreen}]}
                  onPress={() => {
                    const mins = parseInt(customMinutesText, 10);
                    if (!mins || mins < 1) {
                      Alert.alert(
                        'Invalid',
                        'Enter at least 1 minute.',
                      );
                      return;
                    }
                    if (mins > 480) {
                      Alert.alert(
                        'Too Long',
                        'Maximum is 8 hours (480 minutes).',
                      );
                      return;
                    }
                    setSelectedDurationMs(mins * 60 * 1000);
                    setIsCustomDuration(true);
                    setShowCustomModal(false);
                  }}>
                  <Text style={[styles.modalConfirmText, {color: colors.background}]}>Set Duration</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── Mode Cards ─────────────────────────────────────────────────── */}
      <Text style={[styles.sectionEyebrow, {color: colors.textMuted, marginTop: 8}]}>
        CHOOSE YOUR MODE
      </Text>
      <TutorialTarget
        tutorialId="zen_modes"
        scrollRef={idleScrollRef}
        style={styles.modeRow}>
        {(
          [
            {id: 'solo', icon: '🧘', name: 'Solo', sub: 'Simple timer'},
            {id: 'pomodoro', icon: '🍅', name: 'Pomodoro', sub: `${totalPomodoroRounds} × ${Math.round(selectedDurationMs / 60000)}m`},
            {id: 'deepwork', icon: '🧠', name: 'Deep Work', sub: '90m blocks'},
          ] as const
        ).map(m => {
          const active = focusMode === m.id;
          return (
            <TouchableOpacity
              key={m.id}
              activeOpacity={0.75}
              onPress={() => {
                setFocusMode(m.id);
                if (m.id === 'deepwork') {
                  // Auto-select 90m for Deep Work
                  setSelectedDurationMs(90 * 60 * 1000);
                  setIsCustomDuration(true);
                }
              }}
              style={[
                styles.modeCard,
                {
                  backgroundColor: active ? 'rgba(52,211,153,0.08)' : colors.surface,
                  borderColor: active ? colors.grassGreen : colors.border,
                },
              ]}>
              <Text style={styles.modeIcon}>{m.icon}</Text>
              <Text
                style={[
                  styles.modeName,
                  {color: active ? colors.grassGreen : colors.textPrimary},
                ]}>
                {m.name}
              </Text>
              <Text style={[styles.modeSub, {color: colors.textMuted}]}>{m.sub}</Text>
            </TouchableOpacity>
          );
        })}
      </TutorialTarget>

      {/* ── Pomodoro round selector — only shown when Pomodoro mode is active */}
      {focusMode === 'pomodoro' && (
        <View style={styles.pomodoroRoundsInline}>
          <Text style={[styles.pomodoroRoundsLabel, {color: colors.textMuted}]}>
            ROUNDS
          </Text>
          <View style={styles.roundRow}>
            {[1, 2, 3, 4, 5, 6].map(n => {
              const active = totalPomodoroRounds === n;
              return (
                <TouchableOpacity
                  key={n}
                  onPress={() => setTotalPomodoroRounds(n)}
                  style={[
                    styles.roundPill,
                    active ? styles.roundPillActive : styles.roundPillIdle,
                    active && {backgroundColor: colors.grassGreen},
                  ]}
                  activeOpacity={0.75}>
                  <Text
                    style={[
                      styles.roundPillText,
                      active
                        ? styles.roundPillTextActive
                        : styles.roundPillTextIdle,
                      {color: active ? colors.background : colors.textSecondary},
                    ]}>
                    {n}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {/* ── Contextual start button — text + action depend on selected mode */}
      <TutorialTarget
        tutorialId="zen_start"
        scrollRef={idleScrollRef}
        style={styles.startButtonWrapper}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={focusMode === 'pomodoro' ? startPomodoroSession : startFocusSession}>
          <View style={styles.startButtonInner}>
            <LinearGradient
              colors={[colors.grassGreen, gradients.primary?.[1] ?? '#7BD0FF']}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 1}}
              style={StyleSheet.absoluteFill}
            />
            <Text style={[styles.startButtonText, {color: colors.background}]}>
              {focusMode === 'pomodoro'
                ? `Start Pomodoro · ${totalPomodoroRounds} × ${Math.round(selectedDurationMs / 60000)}m`
                : focusMode === 'deepwork'
                ? `Start Deep Work · ${Math.round(selectedDurationMs / 60000)}m`
                : `Start ${Math.round(selectedDurationMs / 60000)}-minute Focus`}
            </Text>
          </View>
        </TouchableOpacity>
      </TutorialTarget>

      {/* Minimal footer — DND status + today's focused time */}
      <View style={styles.zenFooter}>
        <Text style={[styles.zenFooterText, {color: colors.textMuted}]}>
          🔕 DND <Text style={{color: colors.grassGreen, fontWeight: '600'}}>Ready</Text>
        </Text>
      </View>
    </ScrollView>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  // ── Active screen ────────────────────────────────────────────────────────
  activeScreen: {
    flex: 1,
    backgroundColor: '#071610',
    alignItems: 'center',
    paddingTop: 80,
    paddingBottom: 48,
    paddingHorizontal: 24,
  },
  ringWrapper: {
    width: RING_DIAMETER,
    height: RING_DIAMETER,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringSvg: {
    position: 'absolute',
  },
  ringInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTimer: {
    fontSize: 72,
    fontWeight: '100',
    color: colors.textPrimary,
    letterSpacing: -3,
    lineHeight: 76,
  },
  activeTimerLabel: {
    fontSize: 9,
    fontWeight: '300',
    color: '#A78BFA',
    letterSpacing: 4,
    marginTop: 10,
    opacity: 0.6,
  },
  phaseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 28,
    marginBottom: 20,
  },
  phasePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    backgroundColor: 'rgba(52,211,153,0.05)',
  },
  phaseDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  phaseText: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  phaseRoundText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textMuted,
    letterSpacing: 0.5,
  },
  activeDots: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  activeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  activeDotDone: {
    backgroundColor: colors.grassGreen,
  },
  activeDotCurrent: {
    backgroundColor: colors.sunYellow,
  },
  activeDotPending: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  putDownText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 12,
    letterSpacing: 0.3,
    opacity: 0.7,
  },
  activeSpacer: {
    flex: 1,
  },
  skipBreakButton: {
    marginBottom: 16,
    paddingVertical: 10,
    paddingHorizontal: 24,
  },
  skipBreakText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMuted,
    letterSpacing: 0.5,
  },
  endSessionButton: {
    width: '100%',
  },

  // ── Idle scroll ──────────────────────────────────────────────────────────
  idleScroll: {
    flex: 1,
    backgroundColor: '#071610',
  },
  idleContent: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 80,
  },

  // Hero (Option E — title first, smaller mascot below)
  hero: {
    alignItems: 'center',
    marginBottom: 24,
  },
  heroEyebrow: {
    fontSize: 10,
    fontWeight: '300',
    color: '#A78BFA',
    letterSpacing: 6,
    marginBottom: 10,
    textTransform: 'uppercase',
    opacity: 0.7,
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: '200',
    color: colors.textPrimary,
    letterSpacing: -0.5,
    marginBottom: 18,
  },
  heroMascotWrap: {
    width: 140,
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  heroGlow: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(90,240,179,0.08)',
  },
  heroMascot: {
    width: 140,
    height: 140,
  },

  // Idle timer ring
  idleRingSection: {
    alignItems: 'center',
    marginBottom: 36,
  },
  idleTimerText: {
    fontSize: 72,
    fontWeight: '100',
    color: colors.textPrimary,
    letterSpacing: -3,
    lineHeight: 76,
  },
  idleTimerLabel: {
    fontSize: 9,
    fontWeight: '300',
    color: '#A78BFA',
    letterSpacing: 4,
    marginTop: 10,
    textTransform: 'uppercase',
    opacity: 0.6,
  },

  // Duration picker
  sectionEyebrow: {
    fontSize: 9,
    fontWeight: '300',
    color: '#A78BFA',
    letterSpacing: 5,
    textAlign: 'center',
    marginBottom: 14,
    textTransform: 'uppercase',
    opacity: 0.6,
  },

  // ── Mode picker (Option D) ───────────────────────────────────────────────
  modeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 18,
  },
  modeCard: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  modeIcon: {
    fontSize: 22,
    marginBottom: 6,
  },
  modeName: {
    fontSize: 12,
    fontWeight: '700',
  },
  modeSub: {
    fontSize: 10,
    marginTop: 2,
    textAlign: 'center',
  },
  pomodoroRoundsInline: {
    marginBottom: 16,
  },
  pomodoroRoundsLabel: {
    fontSize: 9,
    fontWeight: '300',
    letterSpacing: 4,
    textAlign: 'center',
    marginBottom: 10,
    textTransform: 'uppercase',
    opacity: 0.6,
  },
  zenFooter: {
    alignItems: 'center',
    paddingTop: 18,
  },
  zenFooterText: {
    fontSize: 11,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
  durationRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  durationCard: {
    flex: 1,
    aspectRatio: 3 / 4,
    backgroundColor: '#0F1F18',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  durationCardSelected: {
    backgroundColor: '#1D2D27',
    borderWidth: 1,
    borderColor: 'rgba(90,240,179,0.4)',
    shadowColor: '#5AF0B3',
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.2,
    shadowRadius: 15,
    elevation: 6,
  },
  durationCardIdle: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  durationCardLabel: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  durationCardLabelSelected: {
    color: '#5AF0B3',
  },
  durationCardLabelIdle: {
    color: colors.textSecondary,
  },
  durationDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  durationDotSelected: {
    backgroundColor: '#5AF0B3',
    shadowColor: '#5AF0B3',
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.8,
    shadowRadius: 4,
  },
  durationDotIdle: {
    backgroundColor: 'rgba(255,255,255,0.12)',
  },

  // Custom duration modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    width: SCREEN_WIDTH - 48,
    backgroundColor: '#13231C',
    borderRadius: 24,
    padding: 28,
    borderWidth: 1,
    borderColor: 'rgba(90,240,179,0.15)',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.4)',
    textAlign: 'center',
    marginBottom: 24,
  },
  modalInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 20,
  },
  modalInput: {
    width: 120,
    height: 64,
    backgroundColor: '#0A1A14',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(90,240,179,0.3)',
    fontSize: 36,
    fontWeight: '800',
    color: '#5AF0B3',
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  modalInputUnit: {
    fontSize: 18,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.4)',
  },
  modalSuggestions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 28,
  },
  modalSuggestionPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  modalSuggestionText: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.5)',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.5)',
  },
  modalConfirmButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#5AF0B3',
    alignItems: 'center',
  },
  modalConfirmText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#071610',
  },

  // Pomodoro card
  pomodoroCard: {
    backgroundColor: '#0F1F18',
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
  },
  pomodoroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  pomodoroTitleGroup: {
    flex: 1,
  },
  pomodoroCardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  pomodoroCardSub: {
    fontSize: 13,
    fontWeight: '400',
    color: colors.textMuted,
  },
  roundBadge: {
    backgroundColor: '#283831',
    borderRadius: 9999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  roundBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  roundRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 24,
  },
  roundPill: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundPillActive: {
    backgroundColor: colors.grassGreen,
    shadowColor: colors.grassGreen,
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4,
  },
  roundPillIdle: {
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  roundPillText: {
    fontSize: 14,
    fontWeight: '700',
  },
  roundPillTextActive: {
    color: '#071610',
  },
  roundPillTextIdle: {
    color: colors.textSecondary,
  },

  // Start button (gradient)
  startButtonWrapper: {
    borderRadius: 16,
    overflow: 'visible',
    marginBottom: 24,
    shadowColor: '#5AF0B3',
    shadowOffset: {width: 0, height: 10},
    shadowOpacity: 0.3,
    shadowRadius: 30,
    elevation: 8,
  },
  startButtonInner: {
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    overflow: 'hidden',
  },
  startButtonText: {
    fontSize: 17,
    fontWeight: '800',
    color: '#071610',
    letterSpacing: 0.3,
    zIndex: 1,
  },

  // Pomodoro start button
  pomodoroStartWrapper: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  pomodoroStartButton: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: 'rgba(90,240,179,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(90,240,179,0.3)',
  },
  pomodoroStartText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#5AF0B3',
    letterSpacing: 0.3,
  },

  // Bottom status cards
  statusRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statusCard: {
    flex: 1,
    backgroundColor: '#13231C',
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statusTextWrap: {
    flex: 1,
    flexShrink: 1,
  },
  statusIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1D2D27',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusIconCircleActive: {
    backgroundColor: 'rgba(90,240,179,0.15)',
  },
  statusIcon: {
    fontSize: 16,
  },
  statusLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textMuted,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  statusValue: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  statusValueActive: {
    color: '#5AF0B3',
  },
});
