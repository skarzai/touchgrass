import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
} from 'react';
import {Settings} from '../../db/settingsRepository';
import {TUTORIAL_STEPS} from './tutorialSteps';
import type {NavigationContainerRef} from '@react-navigation/native';

export interface TargetRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface TutorialContextValue {
  isTutorialActive: boolean;
  currentStep: number;
  totalSteps: number;
  nextStep: () => void;
  skipTutorial: () => void;
  startTutorial: () => void;
  navigationRef: React.RefObject<NavigationContainerRef<any> | null>;
  // Target registry — UI elements register themselves here so the
  // overlay can spotlight their real measured rect instead of
  // hand-picked percentages.
  targets: Record<string, TargetRect>;
  registerTarget: (id: string, rect: TargetRect) => void;
  unregisterTarget: (id: string) => void;
}

const TutorialContext = createContext<TutorialContextValue>({
  isTutorialActive: false,
  currentStep: 0,
  totalSteps: TUTORIAL_STEPS.length,
  nextStep: () => {},
  skipTutorial: () => {},
  startTutorial: () => {},
  navigationRef: {current: null},
  targets: {},
  registerTarget: () => {},
  unregisterTarget: () => {},
});

export function useTutorial() {
  return useContext(TutorialContext);
}

export function TutorialProvider({children}: {children: React.ReactNode}) {
  const [isActive, setIsActive] = useState(false);
  const [step, setStep] = useState(0);
  const [targets, setTargets] = useState<Record<string, TargetRect>>({});
  const navigationRef = useRef<NavigationContainerRef<any> | null>(null);

  const navigateToTab = useCallback(
    (tabName: string) => {
      const nav = navigationRef.current;
      if (!nav) return;
      try {
        nav.navigate(tabName as never);
      } catch {}
    },
    [],
  );

  const completeTutorial = useCallback(() => {
    setIsActive(false);
    setStep(0);
    Settings.setTutorialCompleted(true);
  }, []);

  // Find the next step whose target is actually mounted. Steps with a
  // `target` reference a UI element that might be conditionally rendered
  // (e.g. the streak pill only mounts when streakDays > 0) — we skip
  // those rather than spotlighting a ghost element. `tabIndex` steps
  // don't depend on the registry, so they always pass.
  //
  // CRITICAL: steps with a `targetTab` are NOT skipped here — their
  // targets live on a different tab and won't be in the registry until
  // we navigate there. `nextStep` triggers the navigation and trusts the
  // target will register on mount. Without this carve-out, pressing Next
  // on the "Tap My Garden" step skipped past the entire Garden/Protect/
  // Zen tours because none of those targets were mounted yet.
  const findNextValidStep = useCallback(
    (from: number, currentTargets: Record<string, TargetRect>): number => {
      for (let i = from; i < TUTORIAL_STEPS.length; i++) {
        const s = TUTORIAL_STEPS[i];
        if (s.target && !s.targetTab && !currentTargets[s.target]) continue;
        return i;
      }
      return TUTORIAL_STEPS.length;
    },
    [],
  );

  const nextStep = useCallback(() => {
    const next = findNextValidStep(step + 1, targets);
    if (next >= TUTORIAL_STEPS.length) {
      completeTutorial();
      return;
    }
    const nextStepData = TUTORIAL_STEPS[next];
    // Tab-cross steps: navigate FIRST, then advance the step index after
    // a short delay so the target tab has time to mount, lay out, and
    // register its TutorialTarget rect before the overlay tries to
    // spotlight it. Without this delay the overlay saw the new step
    // with no rect, went transparent, and the safety-net timer (3.5s)
    // cascaded through the rest of the cross-tab steps because none
    // of them could resolve in time. The current tooltip stays visible
    // during the tab transition — that also makes the hand-off feel
    // intentional rather than a jump-cut.
    if (nextStepData.targetTab) {
      navigateToTab(nextStepData.targetTab);
      setTimeout(() => setStep(next), 450);
      return;
    }
    setStep(next);
  }, [step, targets, completeTutorial, navigateToTab, findNextValidStep]);

  const skipTutorial = useCallback(() => {
    completeTutorial();
  }, [completeTutorial]);

  const startTutorial = useCallback(() => {
    // If step 0's target isn't mounted yet (fresh mount, TutorialTargets
    // measure with an 80ms delay), still start at 0 — the overlay waits
    // for the rect to register. Only skip if we KNOW a step's target
    // can't exist (i.e. already populated registry confirms it's missing).
    const startAt = 0;
    setStep(startAt);
    setIsActive(true);
    const firstStep = TUTORIAL_STEPS[startAt];
    if (firstStep.targetTab) {
      setTimeout(() => navigateToTab(firstStep.targetTab!), 300);
    }
  }, [navigateToTab]);

  const registerTarget = useCallback((id: string, rect: TargetRect) => {
    setTargets(prev => {
      const existing = prev[id];
      if (
        existing &&
        existing.x === rect.x &&
        existing.y === rect.y &&
        existing.width === rect.width &&
        existing.height === rect.height
      ) {
        return prev; // no change — skip re-render
      }
      return {...prev, [id]: rect};
    });
  }, []);

  const unregisterTarget = useCallback((id: string) => {
    setTargets(prev => {
      if (!(id in prev)) return prev;
      const next = {...prev};
      delete next[id];
      return next;
    });
  }, []);

  return (
    <TutorialContext.Provider
      value={{
        isTutorialActive: isActive,
        currentStep: step,
        totalSteps: TUTORIAL_STEPS.length,
        nextStep,
        skipTutorial,
        startTutorial,
        navigationRef,
        targets,
        registerTarget,
        unregisterTarget,
      }}>
      {children}
    </TutorialContext.Provider>
  );
}
