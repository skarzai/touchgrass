import React from 'react';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {Text, Image, View} from 'react-native';
import Svg, {Path, Circle, Rect, G} from 'react-native-svg';
import {useTheme} from '../../shared/theme/ThemeContext';
import {HomeScreen} from '../../screens/HomeScreen';
import {UsageDetailScreen} from '../../screens/UsageDetailScreen';
import {CustomizeAvatarScreen} from '../../screens/CustomizeAvatarScreen';
import {AppLimitsScreen} from '../../screens/AppLimitsScreen';
import {FocusModeScreen} from '../../screens/FocusModeScreen';
import {SettingsScreen} from '../../screens/SettingsScreen';
import {GardenScreen} from '../../screens/GardenScreen';
import {ScreenTimeAnalyticsScreen} from '../../screens/ScreenTimeAnalyticsScreen';
import type {HomeStackParamList, TabParamList} from './types';

const HomeStack = createNativeStackNavigator<HomeStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

function HomeStackNavigator() {
  const {theme} = useTheme();
  const c = theme.colors;

  return (
    <HomeStack.Navigator
      screenOptions={{
        headerStyle: {backgroundColor: c.background},
        headerTintColor: c.textPrimary,
        headerShadowVisible: false,
      }}>
      <HomeStack.Screen
        name="Home"
        component={HomeScreen}
        options={{headerShown: false}}
      />
      <HomeStack.Screen
        name="UsageDetail"
        component={UsageDetailScreen}
        options={{title: 'Usage Details'}}
      />
      <HomeStack.Screen
        name="CustomizeAvatar"
        component={CustomizeAvatarScreen}
        options={{title: 'Customize Avatar'}}
      />
      <HomeStack.Screen
        name="Garden"
        component={GardenScreen}
        options={{title: 'My Garden'}}
      />
      <HomeStack.Screen
        name="ScreenTimeAnalytics"
        component={ScreenTimeAnalyticsScreen}
        options={{title: 'Screen Time Analytics'}}
      />
    </HomeStack.Navigator>
  );
}

// ─── Custom SVG Tab Icons ───────────────────────────────────────────────────

function HomeIcon({color, size}: {color: string; size: number}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Roof */}
      <Path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-7H9v7H4a1 1 0 01-1-1v-9z"
        fill={color} opacity={0.22} stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
      {/* Door */}
      <Rect x="10" y="14" width="4" height="7" fill={color} opacity={0.55} />
      {/* Small leaf growing from roof peak */}
      <Path d="M12 4c1-1.5 3-1.5 3 0 0 1.5-1.5 2-3 2z" fill={color} />
    </Svg>
  );
}

function GardenIcon({color, size}: {color: string; size: number}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Pot */}
      <Rect x="7" y="15" width="10" height="7" rx="2" fill={color} opacity={0.25} stroke={color} strokeWidth={1.8} />
      <Path d="M6 15h12" stroke={color} strokeWidth={2} strokeLinecap="round" />
      {/* Stem */}
      <Path d="M12 15V9" stroke={color} strokeWidth={2} strokeLinecap="round" />
      {/* Right leaf — big and lush */}
      <Path d="M12 9c0-3 3-6 7-7 0 4.5-3 7.5-7 7z" fill={color} />
      {/* Left leaf — slightly smaller */}
      <Path d="M12 11.5c0-2.5-2.5-5-5.5-5.5 0 3.5 2 5.5 5.5 5.5z" fill={color} opacity={0.7} />
      {/* Tiny highlight on pot */}
      <Rect x="9" y="17" width="2" height="3" rx="1" fill={color} opacity={0.15} />
    </Svg>
  );
}

function ProtectIcon({color, size}: {color: string; size: number}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Lock body */}
      <Rect x="5" y="11" width="14" height="10" rx="2.5" fill={color} opacity={0.2} stroke={color} strokeWidth={1.8} />
      {/* Shackle */}
      <Path d="M8 11V7.5a4 4 0 018 0V11" stroke={color} strokeWidth={2} strokeLinecap="round" />
      {/* Keyhole circle */}
      <Circle cx={12} cy={15.5} r={2} fill={color} />
      {/* Keyhole slot */}
      <Rect x="11.25" y="16.5" width="1.5" height="2.5" rx="0.75" fill={color} opacity={0.6} />
    </Svg>
  );
}

function ZenIcon({color, size}: {color: string; size: number}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Moon crescent — bold and filled */}
      <Path
        d="M21 12.79A9 9 0 1111.21 3a7 7 0 009.79 9.79z"
        fill={color}
        opacity={0.25}
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      {/* Stars */}
      <Circle cx={17} cy={6} r={1.2} fill={color} />
      <Circle cx={20} cy={10} r={0.8} fill={color} opacity={0.7} />
      <Circle cx={15} cy={3.5} r={0.6} fill={color} opacity={0.5} />
    </Svg>
  );
}

function MaintainIcon({color, size}: {color: string; size: number}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Gear */}
      <Path
        d="M12 15a3 3 0 100-6 3 3 0 000 6z"
        stroke={color}
        strokeWidth={1.8}
      />
      <Path
        d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c.26.6.77 1.02 1.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

// ─── Tab Navigator ──────────────────────────────────────────────────────────

export function TabNavigator() {
  const {theme} = useTheme();
  const c = theme.colors;

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarStyle: {
          backgroundColor: c.surface,
          borderTopColor: c.border,
          borderTopWidth: 1,
          height: 85,
          paddingBottom: 20,
          paddingTop: 8,
        },
        tabBarActiveTintColor: c.grassGreen,
        tabBarInactiveTintColor: c.textMuted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 2,
        },
        headerShown: false,
      }}>
      <Tab.Screen
        name="HomeTab"
        component={HomeStackNavigator}
        options={{
          title: 'Home',
          tabBarIcon: ({color}) => <HomeIcon color={color} size={24} />,
        }}
      />
      <Tab.Screen
        name="GardenTab"
        component={GardenScreen}
        options={{
          title: 'My Garden',
          tabBarIcon: ({color}) => <GardenIcon color={color} size={24} />,
          headerShown: true,
          headerTitle: 'My Garden',
          headerStyle: {backgroundColor: c.background},
          headerTintColor: c.textPrimary,
          headerShadowVisible: false,
        }}
      />
      <Tab.Screen
        name="LimitsTab"
        component={AppLimitsScreen}
        options={{
          title: 'Protect',
          tabBarIcon: ({color}) => <ProtectIcon color={color} size={24} />,
          headerShown: true,
          headerTitle: 'Pest Control',
          headerStyle: {backgroundColor: c.background},
          headerTintColor: c.textPrimary,
          headerShadowVisible: false,
        }}
      />
      <Tab.Screen
        name="FocusTab"
        component={FocusModeScreen}
        options={{
          title: 'Zen',
          tabBarIcon: ({color}) => <ZenIcon color={color} size={24} />,
          headerShown: true,
          headerTitle: 'Zen Sanctuary',
          headerStyle: {backgroundColor: c.background},
          headerTintColor: c.textPrimary,
          headerShadowVisible: false,
        }}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsScreen}
        options={{
          title: 'Maintain',
          tabBarIcon: ({color}) => <MaintainIcon color={color} size={24} />,
          headerShown: true,
          headerTitle: 'Garden Maintenance',
          headerStyle: {backgroundColor: c.background},
          headerTintColor: c.textPrimary,
          headerShadowVisible: false,
        }}
      />
    </Tab.Navigator>
  );
}
