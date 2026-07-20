import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {colors} from '../shared/theme/colors';
import {useTheme} from '../shared/theme/ThemeContext';
import {spacing} from '../shared/theme/spacing';
import {upsertUsage} from '../db/usageRepository';
import {todayISO} from '../shared/utils/time';
import {Settings} from '../db/settingsRepository';

const HOUR_OPTIONS = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const MINUTE_OPTIONS = [0, 15, 30, 45];

const QUICK_PRESETS = [
  {label: '30m', hours: 0, minutes: 30, emoji: '🌱'},
  {label: '1h', hours: 1, minutes: 0, emoji: '🌿'},
  {label: '2h', hours: 2, minutes: 0, emoji: '🌻'},
  {label: '3h', hours: 3, minutes: 0, emoji: '🥀'},
  {label: '4h+', hours: 4, minutes: 0, emoji: '🏜️'},
  {label: '6h+', hours: 6, minutes: 0, emoji: '☠️'},
];

const TOP_APPS = [
  {id: 'instagram', name: 'Instagram', category: 'Social Media', emoji: '📸'},
  {id: 'tiktok', name: 'TikTok', category: 'Social Media', emoji: '🎵'},
  {id: 'youtube', name: 'YouTube', category: 'Entertainment', emoji: '▶️'},
  {id: 'twitter', name: 'X (Twitter)', category: 'Social Media', emoji: '🐦'},
  {id: 'snapchat', name: 'Snapchat', category: 'Social Media', emoji: '👻'},
  {id: 'reddit', name: 'Reddit', category: 'Social Media', emoji: '🤖'},
  {id: 'safari', name: 'Safari', category: 'Web Browsing', emoji: '🧭'},
  {id: 'messages', name: 'Messages', category: 'Messaging', emoji: '💬'},
  {id: 'netflix', name: 'Netflix', category: 'Entertainment', emoji: '🎬'},
  {id: 'games', name: 'Games', category: 'Games', emoji: '🎮'},
];

export function LogScreenTimeScreen() {
  const {theme} = useTheme();
  const tc = theme.colors;
  const navigation = useNavigation();
  const [selectedHours, setSelectedHours] = useState(2);
  const [selectedMinutes, setSelectedMinutes] = useState(0);
  const [selectedApps, setSelectedApps] = useState<Record<string, number>>({});
  const [step, setStep] = useState<'total' | 'apps'>('total');

  const goalMs = Settings.getDailyGoalMs();
  const goalHours = Math.floor(goalMs / 3600000);
  const totalMs = (selectedHours * 60 + selectedMinutes) * 60 * 1000;
  const isOverGoal = totalMs > goalMs;

  const toggleApp = (appId: string) => {
    setSelectedApps(prev => {
      const copy = {...prev};
      if (copy[appId]) {
        delete copy[appId];
      } else {
        // Default to even split of remaining time
        copy[appId] = 0;
      }
      return copy;
    });
  };

  const handleSave = () => {
    const today = todayISO();
    const selectedAppIds = Object.keys(selectedApps);

    if (selectedAppIds.length === 0) {
      // Save as a single "Total" entry
      upsertUsage({
        date: today,
        app_id: 'total_manual',
        app_name: 'Phone Usage',
        category: 'Other',
        usage_ms: totalMs,
        open_count: 1,
      });
    } else {
      // Distribute time across selected apps
      const perAppMs = Math.floor(totalMs / selectedAppIds.length);
      selectedAppIds.forEach(appId => {
        const app = TOP_APPS.find(a => a.id === appId);
        if (app) {
          upsertUsage({
            date: today,
            app_id: app.id,
            app_name: app.name,
            category: app.category,
            usage_ms: perAppMs,
            open_count: Math.ceil(Math.random() * 15) + 3,
          });
        }
      });
    }

    Alert.alert(
      '🌱 Logged!',
      `${selectedHours}h ${selectedMinutes}m recorded for today.${
        isOverGoal ? '\n\nThat\'s over your goal — your garden needs some TLC!' : '\n\nGreat job keeping it under control!'
      }`,
      [{text: 'Got it', onPress: () => navigation.goBack()}],
    );
  };

  return (
    <ScrollView
      style={[styles.container, {backgroundColor: tc.background}]}
      contentContainerStyle={styles.content}>
      {step === 'total' ? (
        <>
          {/* Header */}
          <Text style={[styles.title, {color: tc.textPrimary}]}>
            Log Today's Screen Time
          </Text>
          <Text style={[styles.subtitle, {color: tc.textSecondary}]}>
            Check your iPhone's Settings → Screen Time → See All Activity to find your daily total.
          </Text>

          {/* How-to card */}
          <View style={[styles.howToCard, {backgroundColor: tc.surface, borderColor: tc.border}]}>
            <Text style={[styles.howToTitle, {color: tc.textPrimary}]}>📱 How to check</Text>
            <Text style={[styles.howToStep, {color: tc.textSecondary}]}>1. Open iPhone Settings</Text>
            <Text style={[styles.howToStep, {color: tc.textSecondary}]}>2. Tap "Screen Time"</Text>
            <Text style={[styles.howToStep, {color: tc.textSecondary}]}>3. Tap "See All Activity"</Text>
            <Text style={[styles.howToStep, {color: tc.textSecondary}]}>4. Note your total for today</Text>
          </View>

          {/* Quick presets */}
          <Text style={[styles.sectionLabel, {color: tc.textMuted}]}>QUICK SELECT</Text>
          <View style={styles.presetRow}>
            {QUICK_PRESETS.map(preset => {
              const isSelected =
                selectedHours === preset.hours && selectedMinutes === preset.minutes;
              return (
                <TouchableOpacity
                  key={preset.label}
                  style={[
                    styles.presetChip,
                    {
                      backgroundColor: isSelected ? tc.grassGreen + '20' : tc.surface,
                      borderColor: isSelected ? tc.grassGreen : tc.border,
                    },
                  ]}
                  onPress={() => {
                    setSelectedHours(preset.hours);
                    setSelectedMinutes(preset.minutes);
                  }}>
                  <Text style={styles.presetEmoji}>{preset.emoji}</Text>
                  <Text
                    style={[
                      styles.presetLabel,
                      {color: isSelected ? tc.grassGreen : tc.textPrimary},
                    ]}>
                    {preset.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Custom time picker */}
          <Text style={[styles.sectionLabel, {color: tc.textMuted}]}>OR SET EXACTLY</Text>

          {/* Hours */}
          <Text style={[styles.pickerLabel, {color: tc.textSecondary}]}>Hours</Text>
          <View style={styles.pickerRow}>
            {HOUR_OPTIONS.map(h => {
              const isSelected = selectedHours === h;
              return (
                <TouchableOpacity
                  key={`h-${h}`}
                  style={[
                    styles.pickerChip,
                    {
                      backgroundColor: isSelected ? tc.grassGreen : tc.surface,
                      borderColor: isSelected ? tc.grassGreen : tc.border,
                    },
                  ]}
                  onPress={() => setSelectedHours(h)}>
                  <Text
                    style={[
                      styles.pickerText,
                      {color: isSelected ? '#000' : tc.textPrimary},
                    ]}>
                    {h}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Minutes */}
          <Text style={[styles.pickerLabel, {color: tc.textSecondary}]}>Minutes</Text>
          <View style={styles.pickerRow}>
            {MINUTE_OPTIONS.map(m => {
              const isSelected = selectedMinutes === m;
              return (
                <TouchableOpacity
                  key={`m-${m}`}
                  style={[
                    styles.pickerChip,
                    {
                      backgroundColor: isSelected ? tc.grassGreen : tc.surface,
                      borderColor: isSelected ? tc.grassGreen : tc.border,
                    },
                  ]}
                  onPress={() => setSelectedMinutes(m)}>
                  <Text
                    style={[
                      styles.pickerText,
                      {color: isSelected ? '#000' : tc.textPrimary},
                    ]}>
                    {m}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Summary */}
          <View style={[styles.summaryCard, {backgroundColor: tc.surface, borderColor: tc.border}]}>
            <Text style={[styles.summaryLabel, {color: tc.textSecondary}]}>
              Today's screen time
            </Text>
            <Text
              style={[
                styles.summaryValue,
                {color: isOverGoal ? tc.error : tc.grassGreen},
              ]}>
              {selectedHours}h {selectedMinutes}m
            </Text>
            <Text style={[styles.summaryGoal, {color: tc.textMuted}]}>
              Goal: {goalHours}h / day {isOverGoal ? '⚠️ Over goal' : '✅ Under goal'}
            </Text>
          </View>

          {/* Next button */}
          <TouchableOpacity
            style={[styles.primaryBtn, {backgroundColor: tc.grassGreen}]}
            onPress={() => setStep('apps')}>
            <Text style={styles.primaryBtnText}>Next: Which Apps?</Text>
          </TouchableOpacity>
        </>
      ) : (
        <>
          {/* Apps step */}
          <Text style={[styles.title, {color: tc.textPrimary}]}>
            Where did the time go?
          </Text>
          <Text style={[styles.subtitle, {color: tc.textSecondary}]}>
            Select the apps you used most today. We'll split your {selectedHours}h {selectedMinutes}m across them.
          </Text>

          {/* App grid */}
          <View style={styles.appGrid}>
            {TOP_APPS.map(app => {
              const isSelected = selectedApps[app.id] !== undefined;
              return (
                <TouchableOpacity
                  key={app.id}
                  style={[
                    styles.appChip,
                    {
                      backgroundColor: isSelected ? tc.grassGreen + '20' : tc.surface,
                      borderColor: isSelected ? tc.grassGreen : tc.border,
                    },
                  ]}
                  onPress={() => toggleApp(app.id)}>
                  <Text style={styles.appEmoji}>{app.emoji}</Text>
                  <Text
                    style={[
                      styles.appName,
                      {color: isSelected ? tc.grassGreen : tc.textPrimary},
                    ]}>
                    {app.name}
                  </Text>
                  {isSelected && (
                    <Text style={[styles.appCheck, {color: tc.grassGreen}]}>✓</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[styles.skipHint, {color: tc.textMuted}]}>
            Skip this step to log total time only
          </Text>

          {/* Action buttons */}
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[styles.secondaryBtn, {borderColor: tc.border}]}
              onPress={() => setStep('total')}>
              <Text style={[styles.secondaryBtnText, {color: tc.textSecondary}]}>Back</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.primaryBtn, {backgroundColor: tc.grassGreen, flex: 1}]}
              onPress={handleSave}>
              <Text style={styles.primaryBtnText}>Save & Grow 🌱</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20,
  },
  howToCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    marginBottom: 24,
  },
  howToTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 10,
  },
  howToStep: {
    fontSize: 13,
    lineHeight: 22,
    paddingLeft: 4,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 10,
    marginTop: 4,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 24,
  },
  presetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  presetEmoji: {
    fontSize: 16,
  },
  presetLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
  pickerLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  pickerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  pickerChip: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerText: {
    fontSize: 15,
    fontWeight: '700',
  },
  summaryCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  summaryLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  summaryValue: {
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -1,
  },
  summaryGoal: {
    fontSize: 13,
    marginTop: 6,
  },
  appGrid: {
    gap: 10,
    marginBottom: 16,
  },
  appChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  appEmoji: {
    fontSize: 22,
  },
  appName: {
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
  },
  appCheck: {
    fontSize: 18,
    fontWeight: '800',
  },
  skipHint: {
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 20,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
  },
  primaryBtn: {
    borderRadius: 24,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '800',
  },
  secondaryBtn: {
    borderRadius: 24,
    borderWidth: 1.5,
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  secondaryBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
