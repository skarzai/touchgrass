import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {BottomTabScreenProps} from '@react-navigation/bottom-tabs';

export type RootStackParamList = {
  Onboarding: undefined;
  MainApp: undefined;
};

export type OnboardingStackParamList = {
  Welcome: undefined;
  PlantSeeds: undefined;
  WhatsWilting: undefined;
  SoilCheck: undefined;
  GardenForecast: undefined;
  TheDrought: undefined;
  GardenPlot: undefined;
  RainIsComing: undefined;
  HowWeGrow: undefined;
  ConnectScreenTime: undefined;
  FreshStart: undefined;
  PlantFirstSeed: undefined;
  NameSproutly: undefined;
  GardenPlanted: undefined;
};

export type HomeStackParamList = {
  Home: undefined;
  UsageDetail: undefined;
  CustomizeAvatar: undefined;
  Garden: undefined;
  ScreenTimeAnalytics: undefined;
};

export type TabParamList = {
  HomeTab: undefined;
  GardenTab: undefined;
  LimitsTab: undefined;
  FocusTab: undefined;
  SettingsTab: undefined;
};

export type RootStackScreenProps<T extends keyof RootStackParamList> =
  NativeStackScreenProps<RootStackParamList, T>;

export type OnboardingScreenProps<T extends keyof OnboardingStackParamList> =
  NativeStackScreenProps<OnboardingStackParamList, T>;

export type HomeStackScreenProps<T extends keyof HomeStackParamList> =
  NativeStackScreenProps<HomeStackParamList, T>;

export type TabScreenProps<T extends keyof TabParamList> =
  BottomTabScreenProps<TabParamList, T>;
