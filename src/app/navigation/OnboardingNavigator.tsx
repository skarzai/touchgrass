import React from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import type {OnboardingStackParamList} from './types';
import {colors} from '../../shared/theme/colors';

import {WelcomeScreen} from '../../screens/onboarding/WelcomeScreen';
import {PlantSeedsScreen} from '../../screens/onboarding/PlantSeedsScreen';
import {WhatsWiltingScreen} from '../../screens/onboarding/WhatsWiltingScreen';
import {SoilCheckScreen} from '../../screens/onboarding/SoilCheckScreen';
import {GardenForecastScreen} from '../../screens/onboarding/GardenForecastScreen';
import {TheDroughtScreen} from '../../screens/onboarding/TheDroughtScreen';
import {GardenPlotScreen} from '../../screens/onboarding/GardenPlotScreen';
import {RainIsComingScreen} from '../../screens/onboarding/RainIsComingScreen';
import {HowWeGrowScreen} from '../../screens/onboarding/HowWeGrowScreen';
import {ConnectScreenTimeScreen} from '../../screens/onboarding/ConnectScreenTimeScreen';
import {FreshStartScreen} from '../../screens/onboarding/FreshStartScreen';
import {PlantFirstSeedScreen} from '../../screens/onboarding/PlantFirstSeedScreen';
import {NameSproutlyScreen} from '../../screens/onboarding/NameSproutlyScreen';
import {GardenPlantedScreen} from '../../screens/onboarding/GardenPlantedScreen';

const Stack = createNativeStackNavigator<OnboardingStackParamList>();

export function OnboardingNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: {backgroundColor: colors.background},
      }}>
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="PlantSeeds" component={PlantSeedsScreen} />
      <Stack.Screen name="WhatsWilting" component={WhatsWiltingScreen} />
      <Stack.Screen name="SoilCheck" component={SoilCheckScreen} />
      <Stack.Screen name="GardenForecast" component={GardenForecastScreen} options={{gestureEnabled: false}} />
      <Stack.Screen name="TheDrought" component={TheDroughtScreen} />
      <Stack.Screen name="GardenPlot" component={GardenPlotScreen} />
      <Stack.Screen name="RainIsComing" component={RainIsComingScreen} />
      <Stack.Screen name="HowWeGrow" component={HowWeGrowScreen} />
      <Stack.Screen name="ConnectScreenTime" component={ConnectScreenTimeScreen} />
      <Stack.Screen name="FreshStart" component={FreshStartScreen} options={{gestureEnabled: false}} />
      <Stack.Screen name="PlantFirstSeed" component={PlantFirstSeedScreen} />
      <Stack.Screen name="NameSproutly" component={NameSproutlyScreen} />
      <Stack.Screen name="GardenPlanted" component={GardenPlantedScreen} />
    </Stack.Navigator>
  );
}
