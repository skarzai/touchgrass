import React, {useEffect, useMemo, useRef} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Modal,
  useWindowDimensions,
} from 'react-native';
import {useTutorial} from './TutorialContext';
import {TUTORIAL_STEPS} from './tutorialSteps';
import {colors} from '../../shared/theme/colors';

const OVERLAY_OPACITY = 0.75;
const TOOLTIP_MAX_WIDTH = 300;
const ARROW_SIZE = 10;
const BORDER_RADIUS = 16;
const DEFAULT_PADDING = 8;
// Matches TabNavigator's tabBarStyle
const TAB_BAR_HEIGHT = 85;
const TAB_BAR_BOTTOM_PADDING = 20;
const TAB_COUNT = 5;

interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function TutorialOverlay() {
  const {
    isTutorialActive,
    currentStep,
    totalSteps,
    nextStep,
    skipTutorial,
    targets,
  } = useTutorial();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;
  const {width: screenW, height: screenH} = useWindowDimensions();

  useEffect(() => {
    if (isTutorialActive) {
      fadeAnim.setValue(0);
      slideAnim.setValue(20);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 350,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isTutorialActive, currentStep, fadeAnim, slideAnim]);

  // Safety net: if the spotlight rect stays unresolved for too long on
  // an active step (e.g. the target element failed to mount), auto-
  // advance rather than trap the user behind a transparent modal.
  // nextStep's own skip-missing-targets logic handles the common case;
  // this guards against any other race condition. 3.5s handles the
  // worst case — a cross-tab navigation where the target tab has never
  // been focused this session (lazy mount + layout + measure delay).
  const stepForTimer = isTutorialActive ? TUTORIAL_STEPS[currentStep] : null;
  const rectForTimer = useMemo(() => {
    if (!stepForTimer) return null;
    if (stepForTimer.target) {
      return targets[stepForTimer.target] ? true : null;
    }
    if (stepForTimer.tabIndex !== undefined) return true;
    return null;
  }, [stepForTimer, targets]);
  useEffect(() => {
    if (!isTutorialActive || !stepForTimer || rectForTimer) return;
    const t = setTimeout(() => {
      nextStep();
    }, 3500);
    return () => clearTimeout(t);
  }, [isTutorialActive, stepForTimer, rectForTimer, nextStep, currentStep]);

  const step = isTutorialActive ? TUTORIAL_STEPS[currentStep] : null;

  // Resolve the spotlight rect from either a registered target (real UI
  // measurement) or a tabIndex (computed from screen dimensions).
  const rect: Rect | null = useMemo(() => {
    if (!step) return null;
    const pad = step.spotlightPadding ?? DEFAULT_PADDING;

    if (step.target) {
      const t = targets[step.target];
      if (!t) return null; // target not yet measured
      return {
        left: t.x - pad,
        top: t.y - pad,
        width: t.width + pad * 2,
        height: t.height + pad * 2,
      };
    }

    if (step.tabIndex !== undefined) {
      const tabW = screenW / TAB_COUNT;
      // Tab bar sits at bottom; icon + label are vertically centered in
      // the (height - bottomPadding) area above the home indicator.
      const tabAreaTop = screenH - TAB_BAR_HEIGHT;
      const iconAreaCenterY =
        tabAreaTop + (TAB_BAR_HEIGHT - TAB_BAR_BOTTOM_PADDING) / 2;
      const centerX = (step.tabIndex + 0.5) * tabW;
      const boxW = Math.min(tabW - 12, 72);
      const boxH = 56;
      return {
        left: centerX - boxW / 2,
        top: iconAreaCenterY - boxH / 2,
        width: boxW,
        height: boxH,
      };
    }

    return null;
  }, [step, targets, screenW, screenH]);

  // Early-return if there's nothing to spotlight yet — keeps the overlay
  // hidden rather than flashing in the wrong position.
  if (!isTutorialActive || !step || !rect) {
    // Still render the Modal so visibility transitions work, but without
    // content when rect is unresolved.
    return (
      <Modal
        visible={isTutorialActive && !!step}
        transparent
        animationType="none"
        statusBarTranslucent>
        <View style={[styles.overlay, {backgroundColor: 'transparent'}]} />
      </Modal>
    );
  }

  const spotLeft = rect.left;
  const spotTop = rect.top;
  const spotW = rect.width;
  const spotH = rect.height;
  const spotRight = spotLeft + spotW;
  const spotBottom = spotTop + spotH;
  const spotCenterX = spotLeft + spotW / 2;

  // Tooltip position
  // Rough tooltip height estimate (title + description + footer + dots).
  // Bumped high enough to cover a 5-line description, which is the worst
  // case in the current TUTORIAL_STEPS list.
  const ESTIMATED_TOOLTIP_HEIGHT = 300;
  // The bottom tab bar lives here — the tooltip must not dip into it or
  // the Next button becomes unreachable.
  const TOP_SAFE = 60; // status bar / dynamic island clearance
  const safeBottom = screenH - TAB_BAR_HEIGHT - 8;
  const wantsBelow = step.tooltipPosition === 'below';
  const spaceBelow = safeBottom - spotBottom - ARROW_SIZE - 8;
  const spaceAbove = spotTop - TOP_SAFE - ARROW_SIZE - 8;
  const belowFits = spaceBelow >= ESTIMATED_TOOLTIP_HEIGHT;
  const aboveFits = spaceAbove >= ESTIMATED_TOOLTIP_HEIGHT;
  // Prefer the author-declared position when it fits. When the preferred
  // side doesn't fit, use the other side if it does. When neither fits,
  // pick whichever side has MORE room — we'll clamp within the safe area
  // below so the Next button stays reachable no matter what.
  let tooltipBelow: boolean;
  if (wantsBelow && belowFits) tooltipBelow = true;
  else if (!wantsBelow && aboveFits) tooltipBelow = false;
  else if (belowFits) tooltipBelow = true;
  else if (aboveFits) tooltipBelow = false;
  else tooltipBelow = spaceBelow > spaceAbove;

  // Clamp the tooltip so it NEVER extends past the tab bar (below) or
  // above the status bar. This is the safety net for cases where the
  // spotlight is off-screen or near the screen edge — without this, the
  // user ends up with a tooltip they can't dismiss.
  let tooltipTop: number | undefined;
  let tooltipBottom: number | undefined;
  if (tooltipBelow) {
    const desired = spotBottom + ARROW_SIZE + 8;
    tooltipTop = Math.max(
      TOP_SAFE,
      Math.min(desired, safeBottom - ESTIMATED_TOOLTIP_HEIGHT),
    );
  } else {
    const desired = screenH - spotTop + ARROW_SIZE + 8;
    tooltipBottom = Math.max(
      screenH - safeBottom,
      Math.min(desired, screenH - TOP_SAFE - ESTIMATED_TOOLTIP_HEIGHT),
    );
  }
  const tooltipLeft = Math.max(
    16,
    Math.min(
      spotCenterX - TOOLTIP_MAX_WIDTH / 2,
      screenW - TOOLTIP_MAX_WIDTH - 16,
    ),
  );

  // Arrow position
  const arrowLeft = spotCenterX - tooltipLeft - ARROW_SIZE;

  return (
    <Modal
      visible={isTutorialActive && !!step}
      transparent
      animationType="none"
      statusBarTranslucent>
      <Animated.View style={[styles.overlay, {opacity: fadeAnim}]}>
        {/* Dim regions around the spotlight (4 rects) */}
        <View
          style={[
            styles.dimRegion,
            {top: 0, left: 0, right: 0, height: Math.max(0, spotTop)},
          ]}
        />
        <View
          style={[
            styles.dimRegion,
            {top: spotBottom, left: 0, right: 0, bottom: 0},
          ]}
        />
        <View
          style={[
            styles.dimRegion,
            {
              top: spotTop,
              left: 0,
              width: Math.max(0, spotLeft),
              height: spotH,
            },
          ]}
        />
        <View
          style={[
            styles.dimRegion,
            {
              top: spotTop,
              right: 0,
              left: spotRight,
              height: spotH,
            },
          ]}
        />

        {/* Spotlight border glow */}
        <View
          style={[
            styles.spotlightBorder,
            {
              left: spotLeft - 4,
              top: spotTop - 4,
              width: spotW + 8,
              height: spotH + 8,
              borderColor: colors.grassGreen + 'B0',
            },
          ]}
        />

        {/* Tooltip bubble */}
        <Animated.View
          style={[
            styles.tooltip,
            {
              left: tooltipLeft,
              maxWidth: TOOLTIP_MAX_WIDTH,
              maxHeight: safeBottom - TOP_SAFE,
              backgroundColor: colors.surface,
              borderColor: colors.border,
              transform: [{translateY: slideAnim}],
            },
            tooltipTop !== undefined
              ? {top: tooltipTop}
              : {bottom: tooltipBottom},
          ]}>
          {tooltipBelow && (
            <View
              style={[
                styles.arrowUp,
                {
                  left: arrowLeft,
                  borderBottomColor: colors.surface,
                },
              ]}
            />
          )}
          {!tooltipBelow && (
            <View
              style={[
                styles.arrowDown,
                {
                  left: arrowLeft,
                  borderTopColor: colors.surface,
                },
              ]}
            />
          )}

          <View style={styles.tooltipHeader}>
            <Text style={styles.tooltipEmoji}>{step.emoji}</Text>
            <Text style={[styles.tooltipTitle, {color: colors.textPrimary}]}>
              {step.title}
            </Text>
          </View>

          <Text style={[styles.tooltipDesc, {color: colors.textSecondary}]}>
            {step.description}
          </Text>

          <View style={styles.tooltipFooter}>
            <Text style={[styles.stepCounter, {color: colors.textMuted}]}>
              {currentStep + 1} of {totalSteps}
            </Text>
            <View style={styles.tooltipButtons}>
              <TouchableOpacity onPress={skipTutorial} style={styles.skipBtn}>
                <Text style={[styles.skipText, {color: colors.textMuted}]}>
                  Skip
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={nextStep}
                style={[styles.nextBtn, {backgroundColor: colors.grassGreen}]}>
                <Text style={styles.nextText}>
                  {currentStep === totalSteps - 1 ? 'Done' : 'Next'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.progressDots}>
            {TUTORIAL_STEPS.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  {
                    backgroundColor:
                      i === currentStep
                        ? colors.grassGreen
                        : i < currentStep
                        ? colors.grassGreen + '60'
                        : colors.textMuted + '40',
                  },
                  i === currentStep && styles.dotActive,
                ]}
              />
            ))}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    elevation: 9999,
  },
  dimRegion: {
    position: 'absolute',
    backgroundColor: 'rgba(0,0,0,' + OVERLAY_OPACITY + ')',
  },
  spotlightBorder: {
    position: 'absolute',
    borderWidth: 1.5,
    borderRadius: 22,
    shadowColor: '#4ADE80',
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0.6,
    shadowRadius: 10,
    elevation: 5,
  },
  tooltip: {
    position: 'absolute',
    borderRadius: BORDER_RADIUS,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 14,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },
  arrowUp: {
    position: 'absolute',
    top: -ARROW_SIZE,
    width: 0,
    height: 0,
    borderLeftWidth: ARROW_SIZE,
    borderRightWidth: ARROW_SIZE,
    borderBottomWidth: ARROW_SIZE,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  arrowDown: {
    position: 'absolute',
    bottom: -ARROW_SIZE,
    width: 0,
    height: 0,
    borderLeftWidth: ARROW_SIZE,
    borderRightWidth: ARROW_SIZE,
    borderTopWidth: ARROW_SIZE,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  tooltipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  tooltipEmoji: {
    fontSize: 22,
  },
  tooltipTitle: {
    fontSize: 17,
    fontWeight: '700',
    flex: 1,
  },
  tooltipDesc: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  tooltipFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stepCounter: {
    fontSize: 12,
    fontWeight: '600',
  },
  tooltipButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  skipBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  skipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  nextBtn: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 20,
  },
  nextText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '700',
  },
  progressDots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    width: 18,
    borderRadius: 4,
  },
});
