import React, {useEffect, useState, useCallback, useMemo, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  Platform,
  Share,
} from 'react-native';
import {useNavigation, useFocusEffect} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import type {HomeStackParamList} from '../app/navigation/types';
import LinearGradient from 'react-native-linear-gradient';
import {colors} from '../shared/theme/colors';
import {typography} from '../shared/theme/typography';
import {spacing} from '../shared/theme/spacing';
import {BrainAvatar} from '../features/avatar/BrainAvatar';
import {useBrainHealth} from '../features/avatar/useBrainHealth';
import {ProgressRing} from '../shared/components/ProgressRing';
import {TimeDisplay} from '../shared/components/TimeDisplay';
import {StatChip} from '../shared/components/StatChip';

import {formatDuration, progressFraction} from '../shared/utils/time';
import {PlatformUsage, type UsageRecord} from '../native/PlatformUsage';
import {ScreenTimeReportView} from '../native/ScreenTimeReportView';
import {ScreenTimePeriodReportView} from '../native/ScreenTimePeriodReportView';
import {Garden, gardenStorage, GARDEN_STATE_KEY} from '../features/garden/gardenState';
import type {GardenHealth, GrowthStage, GardenStateData} from '../features/garden/gardenState';
import {getSproutlyMoodImage} from '../features/garden/sproutlyAssets';

import {AccessoryOverlay} from '../features/avatar/AccessoryOverlay';
import {EvolutionAnimation} from '../features/avatar/EvolutionAnimation';
import {Settings} from '../db/settingsRepository';
import {useTheme} from '../shared/theme/ThemeContext';
import {TutorialTarget} from '../features/tutorial/TutorialTarget';
import {useTutorial} from '../features/tutorial/TutorialContext';

// ─── Garden health display helpers ──────────────────────────────────────────

const GARDEN_STATE_META: Record<
  GardenHealth,
  {label: string; emoji: string; badgeColor: string}
> = {
  thriving: {label: 'Thriving', emoji: '☀️', badgeColor: '#34D399'},
  healthy: {label: 'Healthy', emoji: '🌿', badgeColor: '#38BDF8'},
  parched: {label: 'Parched', emoji: '🏜️', badgeColor: '#FBBF24'},
  wilting: {label: 'Wilting', emoji: '🥀', badgeColor: '#EF4444'},
};

// ─── Component ───────────────────────────────────────────────────────────────

export function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const insets = useSafeAreaInsets();
  // Scroll ref for tutorial auto-scroll (daily_stats and garden_vitals
  // live below the mascot and need to be brought on-screen).
  const scrollRef = useRef<ScrollView>(null);
  const {theme} = useTheme();
  const tc = theme.colors;
  const {healthScore, todayUsageMs, goalMs, streakDays, isLoaded: healthLoaded, refresh: refreshHealth} =
    useBrainHealth();
  // Pickup count for the metric triple. We attempt a JS read of per-app
  // records so we can sum real openCount values, but on devices where the
  // Report extension writes never land this comes back empty and we fall
  // back to showing "—" for pickups. The visual top-apps list is now
  // rendered natively by Apple's PeriodReportView below, so we no longer
  // need per-app records to populate a JS list.
  const [allApps, setAllApps] = useState<UsageRecord[]>([]);
  const totalPickups = allApps.reduce((sum, a) => sum + (a.openCount || 0), 0);
  const [showScoreInfo, setShowScoreInfo] = useState(false);
  const [evolutionReady, setEvolutionReady] = useState(false);
  const [evolving, setEvolving] = useState(false);
  // Hide the Evolve button while the tutorial is running. The tutorial
  // layout was authored without the evolve pill in place — when it
  // appears between the mascot and the action row, the customize_sproutly
  // tooltip ends up overlapping it and the orange glow distracts from
  // whatever step is being highlighted. Re-shown the moment the tutorial
  // finishes or is skipped.
  const {isTutorialActive} = useTutorial();
  const [equippedAccessories, setEquippedAccessories] = useState(Settings.getEquippedAccessories());
  // Keep garden in React state so it re-renders as vitals change. Previously
  // this was a synchronous `Garden.getState()` read — but Garden.updateFromUsage
  // is the thing that pushes the latest healthScore into sunlight, and it was
  // ONLY being called from GardenScreen. So opening Home with high screen time
  // left sunlight frozen at its last-saved value.
  const [gardenState, setGardenState] = useState<GardenStateData>(Garden.getState());
  // Bump on each focus to force <ScreenTimeReportView> to re-mount. Apple's
  // DeviceActivityReport extension only fires `makeConfiguration()` when the
  // hosting view is (re)rendered — if the same instance stays mounted
  // across tab switches it won't re-fire, and shared UserDefaults stays
  // stale. Re-mounting on focus is what guarantees fresh
  // `today_total_seconds` writes that refreshHealth() below will then read.
  const [reportKey, setReportKey] = useState(0);

  // Track Screen Time auth so we can warn the user if it gets revoked from
  // iOS Settings after onboarding. When auth is gone, the health % stops
  // reflecting reality (extension can't read per-app data, so totals are
  // frozen / wrong) and silently showing a stale "96%" misleads the user.
  // We refresh this on focus so flipping out of TouchGrass into Settings →
  // Screen Time → revoke and back triggers the banner immediately.
  const [authStatus, setAuthStatus] = useState<'approved' | 'denied' | 'not_determined' | 'unavailable' | 'unknown'>(
    'unknown',
  );

  // Today's window (midnight → now) for the per-app PeriodReportView below.
  // Recomputed every time `reportKey` bumps (on focus) so the "Top Garden
  // Pests" breakdown reflects the current moment, not a stale range from
  // when Home first mounted hours ago. The native Period extension is
  // what actually renders the per-app rows — we can't read those numbers
  // into JS (extension sandbox), so we hand them straight to Apple's UI.
  const {todayStart, todayEnd} = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return {todayStart: start, todayEnd: new Date()};
  }, [reportKey]);

  // Re-read accessories + garden state whenever screen comes into focus, and
  // re-pull real Screen Time from native. The DeviceActivityReport extensions
  // on other screens (notably Analytics' PeriodActivityReport) write fresh
  // totals into shared UserDefaults as a side effect of rendering; calling
  // refreshHealth here makes Home pick that up the instant you tab back.
  useFocusEffect(
    useCallback(() => {
      setEquippedAccessories(Settings.getEquippedAccessories());
      setEvolutionReady(Garden.isEvolutionReady());
      setGardenState(Garden.getState());
      // Re-pull Screen Time auth so the disconnected banner appears the
      // moment the user comes back from iOS Settings after revoking.
      if (Platform.OS === 'ios') {
        PlatformUsage.getScreenTimeAuthStatus()
          .then(s => setAuthStatus(s))
          .catch(() => setAuthStatus('unknown'));
      }
      // Re-mount the Apple Screen Time report view so the extension
      // re-fires and writes a fresh `today_total_seconds` — otherwise
      // refreshHealth() below would happily read a stale value.
      setReportKey(k => k + 1);
      refreshHealth();

      // Aggressive polling for the first 30s of focus. The native
      // DeviceActivityReport extension renders its OWN values
      // immediately (chart shows 35m), but the cross-process write to
      // shared UserDefaults that useBrainHealth reads can lag 5-15s
      // behind that render. Without this loop, todayUsageMs stays at 0
      // — and the Reality Check card shows "Waiting on today's screen
      // time…" while the chart right above it clearly has data. The
      // 2.5s/6s/12s timeouts above sometimes miss the write window;
      // a continuous 2s poll for 30s fills the gap.
      const pollInterval = setInterval(() => {
        refreshHealth();
      }, 2000);
      const stopPoll = setTimeout(() => clearInterval(pollInterval), 30000);
      // iOS takes 1-2s to launch the Report extension in its sandboxed
      // process and propagate the UserDefaults write cross-process. Fire
      // additional refreshes at 2.5s / 6s / 12s after focus so the health %
      // reflects the FRESH extension write, not the stale value that was
      // sitting in shared storage when the screen first focused. Without
      // this second call, users see a "96% → 53%" jump that corresponds
      // to us reading the old snapshot, then catching the real value on
      // the 30-second interval tick much later.
      // Stack multiple refreshes because the extension's write latency
      // varies wildly (~1-12s on iOS 26). useBrainHealth is now monotonic,
      // so each refresh can only push todayUsageMs UP — no harm in
      // over-polling during this window.
      const d1 = setTimeout(() => refreshHealth(), 2500);
      const d2 = setTimeout(() => refreshHealth(), 6000);
      const d3 = setTimeout(() => refreshHealth(), 12000);
      return () => {
        clearTimeout(d1);
        clearTimeout(d2);
        clearTimeout(d3);
        clearInterval(pollInterval);
        clearTimeout(stopPoll);
      };
    }, [refreshHealth]),
  );

  // Whenever the real health score or streak changes, push it through the
  // garden vitals pipeline so sunlight mirrors the live healthScore and
  // gardenHealth reclassifies (thriving / healthy / parched / wilting).
  // Gated on healthLoaded so we don't briefly flip the garden to
  // "thriving" (100%) during the cold-start placeholder period — that
  // would push the mascot through a fake mood cycle on every launch.
  useEffect(() => {
    if (!healthLoaded) return;
    const updated = Garden.updateFromUsage(healthScore, streakDays);
    setGardenState(updated);
  }, [healthScore, streakDays, healthLoaded]);

  // Subscribe to MMKV writes on garden.state so any change made from
  // GardenScreen (water, plant, harvest, market) reflects on Home
  // immediately — no tab-focus dance required. Without this, watering
  // in Garden then quickly tabbing back to Home could show stale vitals
  // because useFocusEffect can race with React Navigation's transition.
  useEffect(() => {
    const sub = gardenStorage.addOnValueChangedListener(key => {
      if (key === GARDEN_STATE_KEY) {
        setGardenState(Garden.getState());
        setEvolutionReady(Garden.isEvolutionReady());
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    // Pull per-app records to sum real pickup counts for the metric triple.
    // On devices where the Report extension writes never land this returns
    // an empty list and the triple shows "—" for pickups — better than
    // fabricating a sessionCount from TouchGrass's own app-foreground
    // events, which is what we used to do.
    PlatformUsage.getTodayUsage().then(records => {
      setAllApps(records);
    });
  }, [todayUsageMs]);

  const progress = progressFraction(todayUsageMs, goalMs);

  // Lifetime cost calculation — derived strictly from TODAY's real screen
  // time. Previously this used `todayUsageMs || goalMs`, so on a freshly
  // launched app the card silently used the user's GOAL as their projected
  // daily rate ("at your current pace you'll spend X years on your phone!"
  // — but X was actually the best-case scenario, not a trajectory). Now we
  // use real data only and the card renders an empty state when there's
  // nothing to project yet.
  const dailyHours = todayUsageMs / 3600000;
  const yearsAhead = 50;
  const totalLifetimeHours = dailyHours * 365 * yearsAhead;
  const totalLifetimeDays = Math.round(totalLifetimeHours / 24);
  const totalLifetimeWeeks = Math.round(totalLifetimeDays / 7);
  const totalLifetimeYears = (totalLifetimeHours / 8760).toFixed(1);
  const lifetimeDays = totalLifetimeDays.toLocaleString();
  const lifetimeWeeks = totalLifetimeWeeks.toLocaleString();
  const lifetimeYears = totalLifetimeYears;
  const lifetimeDaysShort = totalLifetimeDays >= 1000
    ? `${(totalLifetimeDays / 1000).toFixed(1)}K`
    : `${totalLifetimeDays}`;

  // "You could instead" — previously hardcoded (2,400 books / 100 countries /
  // 6 instruments) regardless of the projection, so the same counts showed
  // whether you'd doom-scrolled 30 minutes or 8 hours. Now derived from real
  // totalLifetimeHours so the numbers actually reflect the opportunity cost.
  // Heuristics: avg book = 6h of reading, ~72h to do a country properly,
  // ~10,000h for instrument mastery (Ericsson). Floor at 0 and format.
  const altBooks = Math.floor(totalLifetimeHours / 6);
  const altCountries = Math.floor(totalLifetimeHours / 72);
  const altInstruments = Math.floor(totalLifetimeHours / 10000);
  const fmtCount = (n: number) =>
    n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}K` : `${n.toLocaleString()}`;

  const hasUsageToday = todayUsageMs > 0;

  // Garden state (held in React state above — see useState + useEffect)
  const {gardenHealth, waterLevel, sunlight} = gardenState;
  const currentStage = gardenState.growthStage;
  const STAGE_SCALE: Record<string, number> = {seed: 0.7, sprout: 0.85, sapling: 0.95, bloom: 1.05, tree: 1.15};
  const mascotScaledSize = Math.round(160 * (STAGE_SCALE[currentStage] ?? 1.0));
  const gardenMeta = GARDEN_STATE_META[gardenHealth];
  const healthPercent = Math.round(healthScore * 100);

  // Check if evolution is available
  useEffect(() => {
    setEvolutionReady(Garden.isEvolutionReady());
  }, [gardenState.totalDaysGrown, gardenState.growthStage]);

  const evolutionInfo = Garden.getEvolutionInfo();

  const handleEvolve = useCallback(() => {
    if (evolving) return;
    setEvolving(true);
    const newState = Garden.evolve();
    if (newState) {
      setGardenState(newState);
      // Short delay to let the evolution animation play
      setTimeout(() => {
        setEvolving(false);
        setEvolutionReady(Garden.isEvolutionReady());
      }, 2000);
    } else {
      setEvolving(false);
    }
  }, [evolving]);

  const handleShare = useCallback(() => {
    const stageLabel = currentStage.charAt(0).toUpperCase() + currentStage.slice(1);
    const streakLine = streakDays > 0 ? `🔥 ${streakDays} day streak!\n` : '';
    const message = `My Sproutly is a ${gardenMeta.emoji} ${stageLabel} at ${healthPercent}% health 🌱\n${streakLine}\nTracking my screen time with TouchGrass — grow a garden by putting your phone down.\n\nhttps://touchgrass.app`;
    Share.share({message}).catch(() => {});
  }, [currentStage, streakDays, healthPercent, gardenMeta.emoji]);

  return (
    <>
    <ScrollView
      ref={scrollRef}
      style={[styles.container, {backgroundColor: tc.background}]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}>

      {/* ── Hero Section ──────────────────────────────────────────────────── */}
      <View style={[styles.heroSection, {backgroundColor: tc.background, paddingTop: insets.top + spacing.lg}]}>
        {/* Ambient radial glow behind hero */}
        <View style={[styles.heroGlow, {shadowColor: tc.grassGreen}]} />

        {/* Streak pill — top-left corner, small and glanceable. Rendered
            even on day 1 (streakDays === 0) so the tutorial's `streak`
            step has a real target rect to spotlight; on day 1 it shows
            "0" in a muted style — the tooltip copy ("Hit 7+ days to
            earn a 15% multiplier") gives the user a clear goal to chase.
            Without this, the tutorial sat on a transparent step until
            the 3.5s safety net auto-advanced past it. */}
        <TutorialTarget
          tutorialId="streak"
          scrollRef={scrollRef}
          style={[
            styles.streakPill,
            {
              top: insets.top + 8,
              backgroundColor:
                streakDays > 0 ? `${tc.sunYellow}18` : `${tc.textMuted}15`,
              borderColor:
                streakDays > 0 ? `${tc.sunYellow}55` : `${tc.textMuted}30`,
            },
          ]}>
          <Text
            style={[
              styles.streakPillEmoji,
              streakDays === 0 && {opacity: 0.5},
            ]}>
            🔥
          </Text>
          <Text
            style={[
              styles.streakPillValue,
              {color: streakDays > 0 ? tc.sunYellow : tc.textMuted},
            ]}>
            {streakDays}
          </Text>
        </TutorialTarget>

        {/* Screen Time disconnected banner. Only renders on iOS when the
            user has explicitly denied (or never granted) Screen Time auth
            after onboarding — without it, todayUsageMs stays at 0 and the
            health % silently fails to track reality. We surface the
            problem here and route the user to Maintain (where the
            full-fat reconnect flow lives). `unknown` state stays hidden
            so we don't flash this on cold launch before the auth check
            resolves. */}
        {Platform.OS === 'ios' &&
          (authStatus === 'denied' || authStatus === 'not_determined') && (
            <TouchableOpacity
              style={[
                styles.authBanner,
                {
                  backgroundColor: '#EF444418',
                  borderColor: '#EF444455',
                },
              ]}
              activeOpacity={0.7}
              onPress={() => {
                navigation.getParent()?.navigate('SettingsTab' as never);
              }}>
              <Text style={styles.authBannerEmoji}>⚠️</Text>
              <Text style={[styles.authBannerText, {color: tc.textPrimary}]}>
                Screen Time disconnected — health % is paused.
                <Text style={{color: '#EF4444', fontWeight: '700'}}> Reconnect</Text>
              </Text>
            </TouchableOpacity>
          )}

        <Text style={[styles.heroTagline, {color: tc.textSecondary}]}>
          Your garden is{' '}
          <Text style={[styles.heroTaglineAccent, {color: gardenMeta.badgeColor}]}>
            {gardenHealth}
          </Text>{' '}
          today!
        </Text>

        <TutorialTarget tutorialId="health_score" scrollRef={scrollRef} style={styles.scoreRow}>
          <View style={styles.scoreBalancer} />
          {/* Hide the percentage until useBrainHealth has done its first real
              read. Otherwise we'd flash a stale cached "96%" on cold launch
              (pulled from the brain_health row saved at the end of a
              previous session) and then jump to the fresh-extension value
              2-3 seconds later. The ellipsis is much less jarring than
              watching a wrong big number correct itself. */}
          <Text style={[styles.heroScore, {color: tc.grassGreen, shadowColor: tc.grassGreen}]}>
            {healthLoaded ? `${healthPercent}%` : '…'}
          </Text>
          <TouchableOpacity
            style={styles.scoreInfoBtn}
            onPress={() => setShowScoreInfo(true)}
            activeOpacity={0.7}
            hitSlop={{top: 12, bottom: 12, left: 12, right: 12}}>
            <Text style={styles.scoreInfoBtnText}>?</Text>
          </TouchableOpacity>
        </TutorialTarget>

        {/* Mascot + equipped accessories with evolution animation */}
        <TutorialTarget tutorialId="mascot" scrollRef={scrollRef} style={styles.mascotWrap}>
          <EvolutionAnimation
            stage={currentStage}
            imageSource={getSproutlyMoodImage(currentStage, gardenHealth)}
            size={160}
            mood={gardenHealth}>
            <AccessoryOverlay
              accessories={equippedAccessories}
              mascotSize={mascotScaledSize}
              stage={currentStage}
            />
          </EvolutionAnimation>
        </TutorialTarget>

        {/* Evolve button — only shows when prerequisites are met (and the
            tutorial isn't running, so its orange glow doesn't fight the
            spotlight). */}
        {evolutionReady && evolutionInfo && !evolving && !isTutorialActive && (
          <TouchableOpacity
            style={[styles.evolveButton, {shadowColor: tc.sunYellow}]}
            onPress={handleEvolve}
            activeOpacity={0.8}>
            <LinearGradient
              colors={['#FBBF24', '#F59E0B', '#D97706']}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 1}}
              style={styles.evolveGradient}>
              <Text
                style={[styles.evolveButtonText, {color: '#FFFFFF'}]}
                numberOfLines={1}
                ellipsizeMode="clip"
                allowFontScaling={false}>
                {`Evolve to ${evolutionInfo.nextLabel}  ${evolutionInfo.nextEmoji}`}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        )}

        {/* Action buttons — horizontal pill row */}
        <View style={styles.actionRow}>
          <TutorialTarget tutorialId="customize_sproutly" scrollRef={scrollRef}>
            <TouchableOpacity
              style={[styles.customizeButton, {backgroundColor: tc.surface, borderColor: tc.grassGreen, shadowColor: tc.grassGreen}]}
              onPress={() => navigation.navigate('CustomizeAvatar')}
              activeOpacity={0.7}>
              <Text style={[styles.customizeButtonText, {color: tc.grassGreen}]}>✨ Customize</Text>
            </TouchableOpacity>
          </TutorialTarget>
          <TouchableOpacity
            style={[styles.gardenButton, {backgroundColor: tc.surface, borderColor: tc.skyBlue, shadowColor: tc.skyBlue}]}
            onPress={handleShare}
            activeOpacity={0.7}>
            <Text style={[styles.gardenButtonText, {color: tc.skyBlue}]}>↗  Share</Text>
          </TouchableOpacity>
        </View>

        {/* Watermark — small and subtle, shows up in screenshots */}
        <Text style={[styles.watermark, {color: tc.textMuted}]}>🌱 touchgrass.app</Text>
      </View>

      {/* ── Log Screen Time Button ──────────────────────────────────────── */}
      <TouchableOpacity
        style={[styles.logTimeButton, {backgroundColor: tc.grassGreen + '15', borderColor: tc.grassGreen + '40'}]}
        onPress={() => navigation.navigate('ScreenTimeAnalytics')}
        activeOpacity={0.7}>
        <Text style={[styles.logTimeText, {color: tc.grassGreen}]}>📊 Screen Time Analytics</Text>
      </TouchableOpacity>


      {/* ── Minimal Metric Stack ─────────────────────────────────────────── */}
      <View style={[styles.metricStack, {backgroundColor: tc.background}]}>
        <TutorialTarget tutorialId="daily_stats" scrollRef={scrollRef}>
          {/* Big screen time — rendered by Apple's DeviceActivityReport
              extension inline. We can't read the underlying number from
              JS (extension sandbox), but Apple draws it here at full
              fidelity. The user sees the real "Xh Ym today" and app
              count, pulled straight from iOS Screen Time. */}
          <Text style={[styles.metricLabel, {color: tc.textMuted}]}>Today's Screen Time</Text>
          <ScreenTimeReportView key={reportKey} style={{height: 80, width: '100%'}} />

          <View style={[styles.metricDivider, {backgroundColor: tc.border}]} />

          {/* Quick stats row — goal + health. We previously had a third
              cell for pickups, but it pulled from PlatformUsage.getTodayUsage()
              while the chart card below pulls pickups directly from Apple's
              native extension — and the two paths get out of sync (chart
              shows "8 pickups", top row shows "—"). The chart's ring is
              already the canonical pickup display, so we drop the
              duplicate from the top row. */}
          <View style={styles.metricTriple}>
            <View style={styles.metricTripleItem}>
              <Text style={[styles.metricTripleValue, {color: tc.textPrimary}]}>{formatDuration(goalMs)}</Text>
              <Text style={[styles.metricTripleLabel, {color: tc.textMuted}]}>goal</Text>
            </View>
            <View style={styles.metricTripleItem}>
              <Text style={[styles.metricTripleValue, {color: tc.textPrimary}]}>
                {healthLoaded ? `${healthPercent}%` : '—'}
              </Text>
              <Text style={[styles.metricTripleLabel, {color: tc.textMuted}]}>health</Text>
            </View>
          </View>
        </TutorialTarget>

        <View style={[styles.metricDivider, {backgroundColor: tc.border}]} />

        {/* Garden vitals — clean text */}
        <TutorialTarget tutorialId="garden_vitals" scrollRef={scrollRef} style={styles.metricVitals}>
          <Text style={[styles.metricVitalText, {color: tc.textMuted}]}>
            💧 {Math.round(waterLevel * 100)}%
          </Text>
          <Text style={[styles.metricVitalText, {color: tc.textMuted}]}>
            ☀️ {Math.round(sunlight * 100)}%
          </Text>
        </TutorialTarget>
      </View>

      {/* ── Top Garden Pests ──────────────────────────────────────────────── */}
      {/* Apple's DeviceActivityReport extension renders the per-app breakdown
          for today's window. We previously tried to read per-app records
          from shared UserDefaults into JS (PlatformUsage.getTodayUsage) and
          render our own chips, but on this device iOS never reliably
          launches the Period extension process on demand — so the list was
          permanently empty and we showed "No apps tracked yet today."
          The Analytics screen proves the extension DOES render real pixels
          at ~800pt+ heights. Giving it 420pt here on Home is enough for
          iOS's compositor to keep it un-culled and fire makeConfiguration,
          at which point Apple draws the actual top-app list for us. */}
      <View style={styles.appsSection}>
        <View style={styles.appsHeader}>
          <Text style={[styles.appsHeaderLabel, {color: tc.textMuted}]}>Top Garden Pests</Text>
          <TouchableOpacity onPress={() => navigation.navigate('ScreenTimeAnalytics')}>
            <Text style={[styles.seeAll, {color: tc.grassGreen}]}>See all &#8594;</Text>
          </TouchableOpacity>
        </View>
        <View style={[styles.pestReportWrap, {backgroundColor: tc.surface, borderColor: 'rgba(255,255,255,0.04)'}]}>
          <ScreenTimePeriodReportView
            key={`pests-${reportKey}`}
            startDate={todayStart}
            endDate={todayEnd}
            style={styles.pestReportView}
          />
        </View>
      </View>

      {/* ── Reality Check Card ────────────────────────────────────────────── */}
      <View style={[styles.realityCard, {backgroundColor: tc.surface, borderColor: `${tc.grassGreen}14`}]}>
        {hasUsageToday ? (
          <>
            {/* Honest label — this projection is today's pace, not a
                multi-day average. Previously read "At your current pace"
                which implied a trend we don't actually compute. */}
            <Text style={[styles.realityLabel, {color: tc.textMuted}]}>At today&rsquo;s pace...</Text>

            <View style={styles.realityHeadline}>
              <Text style={[styles.realityBigNum, {color: tc.textPrimary}]}>{lifetimeYears}</Text>
              <Text style={[styles.realityBigUnit, {color: tc.textMuted}]}>years on your phone</Text>
            </View>
            <Text style={[styles.realityHeadlineSub, {color: tc.textMuted}]}>out of {yearsAhead} years remaining</Text>

            {/* Progress bar */}
            <View style={styles.realityBarTrack}>
              <LinearGradient
                colors={['#FBBF24', '#EF4444']}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 0}}
                style={[styles.realityBarFill, {width: `${Math.min(100, (parseFloat(lifetimeYears) / yearsAhead) * 100)}%`}]}
              />
            </View>
            <View style={styles.realityBarLabels}>
              <Text style={styles.realityBarLabelText}>0 yrs</Text>
              <Text style={[styles.realityBarLabelText, {color: '#FBBF24'}]}>{lifetimeYears} yrs on phone</Text>
              <Text style={styles.realityBarLabelText}>{yearsAhead} yrs</Text>
            </View>

            {/* You could instead — counts now scale with real projected hours
                (avg book ~6h, ~72h/country, ~10,000h for instrument mastery)
                so they actually reflect the trade-off. Hide rows that round
                to zero so a low-usage day doesn't show "Read 0 books". */}
            <Text style={[styles.realityInsteadTitle, {color: tc.grassGreen}]}>You could instead</Text>

            {altBooks > 0 && (
              <View style={styles.realityInsteadRow}>
                <View style={[styles.realityInsteadIcon, {backgroundColor: `${tc.grassGreen}14`}]}>
                  <Text style={styles.realityInsteadEmoji}>&#128218;</Text>
                </View>
                <Text style={[styles.realityInsteadText, {color: tc.textSecondary}]}>
                  Read <Text style={[styles.realityInsteadBold, {color: tc.textPrimary}]}>{fmtCount(altBooks)} books</Text>
                </Text>
              </View>
            )}
            {altCountries > 0 && (
              <View style={styles.realityInsteadRow}>
                <View style={[styles.realityInsteadIcon, {backgroundColor: `${tc.grassGreen}14`}]}>
                  <Text style={styles.realityInsteadEmoji}>&#127757;</Text>
                </View>
                <Text style={[styles.realityInsteadText, {color: tc.textSecondary}]}>
                  Travel to <Text style={[styles.realityInsteadBold, {color: tc.textPrimary}]}>{fmtCount(altCountries)} countries</Text>
                </Text>
              </View>
            )}
            {altInstruments > 0 && (
              <View style={styles.realityInsteadRow}>
                <View style={[styles.realityInsteadIcon, {backgroundColor: `${tc.grassGreen}14`}]}>
                  <Text style={styles.realityInsteadEmoji}>&#127911;</Text>
                </View>
                <Text style={[styles.realityInsteadText, {color: tc.textSecondary}]}>
                  Master <Text style={[styles.realityInsteadBold, {color: tc.textPrimary}]}>{fmtCount(altInstruments)} instruments</Text>
                </Text>
              </View>
            )}
          </>
        ) : (
          // Empty state — the projection is only meaningful with real today
          // data. Before we had this, the card silently substituted goalMs
          // for todayUsageMs, showing a trajectory that was actually just
          // "if you hit goal every day" — confusing at best, dishonest at
          // worst.
          <>
            <Text style={[styles.realityLabel, {color: tc.textMuted}]}>Reality Check</Text>
            <Text style={[styles.realityBigUnit, {color: tc.textMuted, marginTop: 6}]}>
              Calculating today&rsquo;s pace…
            </Text>
            <Text style={[styles.realityHeadlineSub, {color: tc.textMuted, marginTop: 4}]}>
              Pulling fresh Screen Time data from iOS — this usually takes a few seconds.
            </Text>
          </>
        )}
      </View>

    </ScrollView>

      {/* Score Info Modal */}
      <Modal
        visible={showScoreInfo}
        transparent
        animationType="fade"
        onRequestClose={() => setShowScoreInfo(false)}>
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowScoreInfo(false)}>
          <View style={[styles.modalCard, {backgroundColor: tc.surface, borderColor: `${tc.grassGreen}25`}]}>
            <Text style={[styles.modalTitle, {color: tc.textPrimary}]}>Your Health Score</Text>
            <Text style={[styles.modalSubtitle, {color: tc.textSecondary}]}>
              Think of it like a Whoop recovery score — but for your screen time.
            </Text>

            <View style={styles.modalSection}>
              <Text style={[styles.modalSectionTitle, {color: tc.textPrimary}]}>📱 Screen Time vs Goal</Text>
              <Text style={[styles.modalSectionDesc, {color: tc.textSecondary}]}>
                This is the biggest factor. At zero screen time you're at 100%. Hit your daily goal and you're around 50%. Go past 2x your goal and you'll drop to 0%.
              </Text>
            </View>

            <View style={styles.modalSection}>
              <Text style={[styles.modalSectionTitle, {color: tc.textPrimary}]}>🔥 Streak Bonus</Text>
              <Text style={[styles.modalSectionDesc, {color: tc.textSecondary}]}>
                Consistency is rewarded. A 1-3 day streak gives you a 5% boost. 4-6 days gets 10%. Hit 7+ days and you earn a 15% multiplier on your score.
              </Text>
            </View>

            <View style={styles.modalSection}>
              <Text style={[styles.modalSectionTitle, {color: tc.textPrimary}]}>🌱 How It Connects</Text>
              <Text style={[styles.modalSectionDesc, {color: tc.textSecondary}]}>
                Your health score directly powers your garden's sunlight. The higher your score, the more your plant thrives. Keep it above 50% daily to maintain your streak.
              </Text>
            </View>

            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={() => setShowScoreInfo(false)}>
              <Text style={styles.modalCloseBtnText}>Got it</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const BACKGROUND = '#071610';
const SURFACE_1 = '#0F1F18';
const SURFACE_2 = '#13231C';
const SURFACE_3 = '#1D2D27';
const SURFACE_4 = '#283831';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND,
  },
  content: {
    paddingBottom: spacing.xxl,
  },

  // ── Hero ──────────────────────────────────────────────────────────────────
  heroSection: {
    alignItems: 'center',
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.lg,
    backgroundColor: BACKGROUND,
  },
  heroGlow: {
    position: 'absolute',
    top: 0,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'transparent',
    shadowColor: colors.grassGreen,
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.12,
    shadowRadius: 80,
    elevation: 0,
  },
  heroTagline: {
    // Optima — humanist sans with serif undertones. Calm wellness vibe
    // without going full editorial serif. Pairs cleanly with SF on the
    // score below it. The previous SF semibold + bold SF score read as
    // "millennial fitness app" — chunky sans on chunky sans.
    fontFamily: 'Optima',
    fontSize: 22,
    fontWeight: '600',
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xs,
    letterSpacing: 0.3,
  },
  heroTaglineAccent: {
    fontWeight: '700',
  },
  heroScore: {
    // Refined modern: smaller + lighter weight + no glow. The number's
    // job is to be a clean readout — the personality lives in Sproutly,
    // not in the stat. The previous 48pt/700/glow combo read as
    // "fitness app" loud rather than "garden app" calm.
    fontSize: 40,
    fontWeight: '500',
    color: colors.grassGreen,
    textAlign: 'center',
    lineHeight: 46,
    letterSpacing: -1.5,
    marginBottom: spacing.sm,
  },
  mascotWrap: {
    width: 160,
    height: 160,
    position: 'relative',
    marginBottom: spacing.md,
    overflow: 'visible',
  },
  mascotImage: {
    width: 160,
    height: 160,
  },
  streakLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
    marginBottom: spacing.md,
    letterSpacing: 0.3,
  },
  streakPill: {
    position: 'absolute',
    left: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
    borderWidth: 1,
    gap: 3,
    zIndex: 10,
  },
  streakPillEmoji: {
    fontSize: 12,
  },
  streakPillValue: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  authBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: spacing.md,
    maxWidth: '92%',
  },
  authBannerEmoji: {
    fontSize: 16,
  },
  authBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  watermark: {
    fontSize: 9,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: spacing.md,
    opacity: 0.35,
    letterSpacing: 1,
  },
  evolveButton: {
    alignSelf: 'center',
    // Was spacing.sm (~8pt) — the mascot's AccessoryOverlay + sparkle
    // effects extend below the avatar's nominal box and bled over the
    // top of the Evolve pill. 32pt clears the overlay definitively
    // without making the layout feel disconnected.
    marginTop: 32,
    marginBottom: spacing.md,
    borderRadius: 28,
    // Keep the shadow soft — large blur radii with high opacity were
    // bleeding into the pill and washing out the white label.
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
    // Make sure the button paints ON TOP of any sibling decorations
    // (the mascot's heroGlow / accessory layer) — otherwise even with
    // adequate spacing, a higher z-ordered overlay can render above.
    zIndex: 10,
  },
  evolveGradient: {
    // Generous padding so emoji glyphs and bold letterforms have room
    // even at the largest accessibility text sizes. Min height keeps
    // the pill the same regardless of glyph metrics.
    paddingHorizontal: 24,
    paddingVertical: 0,
    minHeight: 48,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  evolveButtonText: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
    textAlign: 'center',
    // Drop a hard lineHeight — let iOS pick a height that fits the
    // glyphs (bold + emojis). Earlier explicit lineHeight values
    // were either clipping the text or rendering it invisibly.
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'center',
  },
  customizeButton: {
    backgroundColor: SURFACE_2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 9999,
    borderWidth: 1.5,
    borderColor: colors.grassGreen,
    shadowColor: colors.grassGreen,
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  customizeButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.grassGreen,
    letterSpacing: 0.3,
  },
  gardenButton: {
    backgroundColor: SURFACE_2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 9999,
    borderWidth: 1.5,
    borderColor: colors.skyBlue,
    shadowColor: colors.skyBlue,
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  gardenButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.skyBlue,
    letterSpacing: 0.3,
  },

  // ── Log Time Button ──────────────────────────────────────────────────────
  logTimeButton: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  logTimeText: {
    fontSize: 14,
    fontWeight: '700',
  },

  // ── Minimal Metric Stack ──────────────────────────────────────────────────
  metricStack: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    paddingVertical: spacing.md,
  },
  metricLabel: {
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
    marginBottom: 2,
  },
  metricBigValue: {
    fontSize: 44,
    fontWeight: '200',
    letterSpacing: -1,
    textAlign: 'center',
  },
  metricDivider: {
    height: 1,
    marginVertical: 16,
    opacity: 0.15,
  },
  metricTriple: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
  },
  metricTripleItem: {
    alignItems: 'center',
  },
  metricTripleValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  metricTripleLabel: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  metricVitals: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
  },
  metricVitalText: {
    fontSize: 14,
    fontWeight: '500',
  },

  // ── Top Apps (Compact Chips) ──────────────────────────────────────────────
  appsSection: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  appsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 14,
  },
  appsHeaderLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  seeAll: {
    fontSize: 12,
    color: colors.grassGreen,
  },
  // Wrap around the native PeriodReportView so the rounded corners + surface
  // border match the rest of the card layout. overflow: 'hidden' is required
  // because Apple's extension paints edge-to-edge inside its bounds.
  pestReportWrap: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  // 420pt is the sweet spot: below ~350pt iOS's compositor culls the view
  // and the extension silently never fires (leaving a blank rectangle).
  // Analytics uses 820 for the full-screen breakdown; we get a solid
  // top-apps list at 420.
  pestReportView: {
    width: '100%',
    height: 420,
  },

  // ── Reality Check Card ────────────────────────────────────────────────────
  realityCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    borderRadius: 20,
    padding: 28,
    paddingHorizontal: 24,
    borderWidth: 1,
  },
  realityLabel: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: 20,
  },
  realityHeadline: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginBottom: 6,
  },
  realityBigNum: {
    fontSize: 52,
    fontWeight: '200',
    lineHeight: 56,
    letterSpacing: -1.5,
  },
  realityBigUnit: {
    fontSize: 16,
    fontWeight: '400',
  },
  realityHeadlineSub: {
    fontSize: 12,
    marginBottom: 24,
    opacity: 0.5,
  },
  realityBarTrack: {
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 4,
    marginBottom: 8,
    overflow: 'hidden',
  },
  realityBarFill: {
    height: 8,
    borderRadius: 4,
  },
  realityBarLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  realityBarLabelText: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.3)',
  },
  realityInsteadTitle: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  realityInsteadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  realityInsteadIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  realityInsteadEmoji: {
    fontSize: 18,
  },
  realityInsteadText: {
    fontSize: 13,
  },
  realityInsteadBold: {
    fontWeight: '600',
  },

  // Score info button
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  scoreBalancer: {
    width: 32,
  },
  scoreInfoBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(90, 240, 179, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
    marginTop: 8,
  },
  scoreInfoBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: 'rgba(90, 240, 179, 0.6)',
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    backgroundColor: '#0F1F18',
    borderRadius: 24,
    padding: spacing.lg,
    width: '100%',
    maxWidth: 360,
    borderWidth: 1,
    borderColor: 'rgba(90, 240, 179, 0.15)',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.5)',
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  modalSection: {
    marginBottom: spacing.md,
  },
  modalSectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  modalSectionDesc: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.55)',
    lineHeight: 19,
  },
  modalCloseBtn: {
    marginTop: spacing.sm,
    backgroundColor: '#2D7A5F',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  modalCloseBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
