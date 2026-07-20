import React, {useCallback, useEffect, useRef} from 'react';
import {
  View,
  findNodeHandle,
  type ScrollView,
  type ViewProps,
} from 'react-native';
import {useTutorial} from './TutorialContext';
import {TUTORIAL_STEPS} from './tutorialSteps';

interface Props extends ViewProps {
  /** Unique id that matches the `target` field on a TutorialStep */
  tutorialId: string;
  /**
   * Optional ref to an ancestor ScrollView. When this target becomes the
   * current tutorial step, we measure our Y inside that ScrollView and
   * scroll to bring ourselves on-screen. Screens with long vertical
   * content (FocusModeScreen, SettingsScreen, etc.) pass this so the
   * overlay never spotlights an element that's scrolled off the bottom.
   */
  scrollRef?: React.RefObject<ScrollView | null>;
  children: React.ReactNode;
}

/**
 * Wraps a UI element and registers its measured window rect with the
 * tutorial registry, so the overlay can spotlight it exactly. This
 * replaces the old percentage-based spotlight system, which drifted
 * across screen sizes because the underlying UI uses fixed-point
 * sizing (16pt padding, fixed button widths, etc.) while percentages
 * assume uniform scaling.
 */
export function TutorialTarget({
  tutorialId,
  scrollRef,
  children,
  style,
  onLayout,
  ...rest
}: Props) {
  const {
    registerTarget,
    unregisterTarget,
    isTutorialActive,
    currentStep,
  } = useTutorial();
  const viewRef = useRef<View>(null);

  const measureAndRegister = useCallback(() => {
    const node = viewRef.current;
    if (!node) return;
    // measureInWindow returns coords relative to the app window, which
    // matches the Modal overlay's coordinate space.
    node.measureInWindow((x, y, width, height) => {
      if (
        !Number.isFinite(x) ||
        !Number.isFinite(y) ||
        !Number.isFinite(width) ||
        !Number.isFinite(height) ||
        width === 0 ||
        height === 0
      ) {
        return;
      }
      registerTarget(tutorialId, {x, y, width, height});
    });
  }, [tutorialId, registerTarget]);

  const handleLayout = useCallback(
    (e: Parameters<NonNullable<ViewProps['onLayout']>>[0]) => {
      measureAndRegister();
      onLayout?.(e);
    },
    [measureAndRegister, onLayout],
  );

  // Re-measure whenever the tutorial activates or the step advances —
  // this catches cases where the element was already laid out before
  // the tutorial started, so onLayout won't fire again.
  useEffect(() => {
    if (!isTutorialActive) return;
    // Slight delay lets any tab-transition layout settle first.
    const t = setTimeout(measureAndRegister, 80);
    return () => clearTimeout(t);
  }, [isTutorialActive, measureAndRegister]);

  // When this target becomes the active tutorial step, scroll it into
  // view inside the provided ScrollView. Without this, elements below
  // the initial fold (modes + Start button on FocusModeScreen, Daily
  // Goal + Replay on SettingsScreen, etc.) get spotlighted off-screen
  // and the user sees only the tooltip with no visible highlight.
  useEffect(() => {
    if (!isTutorialActive || !scrollRef) return;
    const activeStep = TUTORIAL_STEPS[currentStep];
    if (activeStep?.target !== tutorialId) return;
    // Small delay so the step-change re-render has committed and any
    // newly-mounted ancestors have laid out.
    const t = setTimeout(() => {
      const node = viewRef.current;
      const scrollView = scrollRef.current;
      if (!node || !scrollView) return;
      const scrollHandle = findNodeHandle(scrollView);
      if (scrollHandle == null) return;
      node.measureLayout(
        scrollHandle,
        (_x, y) => {
          // Leave 120pt of headroom above the target so the tooltip-
          // above case has room to breathe and the spotlight doesn't
          // flush against the status bar.
          scrollView.scrollTo({y: Math.max(0, y - 120), animated: true});
          // Re-measure in window coords after the scroll finishes so the
          // overlay's spotlight tracks the post-scroll position.
          setTimeout(measureAndRegister, 350);
        },
        () => {},
      );
    }, 120);
    return () => clearTimeout(t);
  }, [
    isTutorialActive,
    currentStep,
    tutorialId,
    scrollRef,
    measureAndRegister,
  ]);

  useEffect(() => {
    return () => unregisterTarget(tutorialId);
  }, [tutorialId, unregisterTarget]);

  return (
    <View ref={viewRef} style={style} onLayout={handleLayout} {...rest}>
      {children}
    </View>
  );
}
