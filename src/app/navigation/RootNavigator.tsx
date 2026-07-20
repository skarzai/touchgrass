import React, {useState, useCallback, useEffect} from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {TabNavigator} from './TabNavigator';
import {OnboardingNavigator} from './OnboardingNavigator';
import {Settings} from '../../db/settingsRepository';
import {ThemeProvider, useTheme} from '../../shared/theme/ThemeContext';
import {TutorialProvider, useTutorial} from '../../features/tutorial/TutorialContext';
import {TutorialOverlay} from '../../features/tutorial/TutorialOverlay';
import type {RootStackParamList} from './types';

const RootStack = createNativeStackNavigator<RootStackParamList>();

export const OnboardingContext = React.createContext<{
  completeOnboarding: () => void;
}>({completeOnboarding: () => {}});

function NavigationRoot({onReady}: {onReady?: () => void}) {
  const {theme, themeVersion} = useTheme();
  const c = theme.colors;
  const {startTutorial, navigationRef} = useTutorial();

  const [onboardingDone, setOnboardingDone] = useState(
    Settings.isOnboardingComplete(),
  );

  const [pendingTutorial, setPendingTutorial] = useState(false);

  const completeOnboarding = useCallback(() => {
    Settings.setOnboardingComplete(true);
    setOnboardingDone(true);
    if (!Settings.isTutorialCompleted()) {
      setPendingTutorial(true);
    }
  }, []);

  // Start tutorial once the main app navigator is mounted and ready
  useEffect(() => {
    if (!pendingTutorial && !(onboardingDone && !Settings.isTutorialCompleted())) {
      return;
    }
    // Wait for navigation to be fully ready before starting tutorial
    const timer = setTimeout(() => {
      if (navigationRef.current?.isReady()) {
        startTutorial();
        setPendingTutorial(false);
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, [pendingTutorial, onboardingDone, startTutorial, navigationRef]);

  return (
    <OnboardingContext.Provider value={{completeOnboarding}}>
      <NavigationContainer
        ref={navigationRef}
        key={`nav-${themeVersion}`}
        onReady={onReady}
        theme={{
          dark: theme.isDark,
          colors: {
            primary: c.grassGreen,
            background: c.background,
            card: c.surface,
            text: c.textPrimary,
            border: c.border,
            notification: c.error,
          },
          fonts: {
            regular: {fontFamily: 'System', fontWeight: '400'},
            medium: {fontFamily: 'System', fontWeight: '500'},
            bold: {fontFamily: 'System', fontWeight: '700'},
            heavy: {fontFamily: 'System', fontWeight: '800'},
          },
        }}>
        <RootStack.Navigator screenOptions={{headerShown: false, animation: 'fade'}}>
          {!onboardingDone ? (
            <RootStack.Screen name="Onboarding" component={OnboardingNavigator} />
          ) : (
            <RootStack.Screen name="MainApp" component={TabNavigator} />
          )}
        </RootStack.Navigator>
      </NavigationContainer>
      <TutorialOverlay />
    </OnboardingContext.Provider>
  );
}

export function RootNavigator({onReady}: {onReady?: () => void} = {}) {
  return (
    <ThemeProvider>
      <TutorialProvider>
        <NavigationRoot onReady={onReady} />
      </TutorialProvider>
    </ThemeProvider>
  );
}
