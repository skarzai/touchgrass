import React from 'react';
import {
  Platform,
  UIManager,
  requireNativeComponent,
  type ViewProps,
} from 'react-native';
import {useTheme} from '../shared/theme/ThemeContext';

/**
 * Renders Apple's DeviceActivityReport view inline in our UI. The view
 * lives in the iOS Report extension's sandbox and Apple composites its
 * rendered pixels into our app — we get a live widget showing real
 * Screen Time data (today's total, per-app breakdown, etc.) rendered at
 * full fidelity by Apple.
 *
 * IMPORTANT sizing rules:
 *   - Must be rendered at a REAL size (at least ~80pt tall). iOS culls
 *     tiny / offscreen / opacity-0 views and the extension never fires.
 *   - Height should generally be explicit (via style), since the
 *     underlying DeviceActivityReport doesn't advertise an intrinsic size.
 *
 * NOTE: Because of Apple's privacy sandbox, the raw numbers that Apple
 * draws into this view are NOT accessible to JS. If you need the raw
 * total for logic (e.g. garden health), use either the own-app
 * UsageTracker data or DeviceActivityMonitor threshold events — the
 * Report extension is strictly read-only for cross-process storage.
 */

const COMPONENT_NAME = 'ScreenTimeReportView';

// Check availability at module load — on Android, or if the native
// module is missing for any reason, fall through to a no-op.
const isAvailable =
  Platform.OS === 'ios' &&
  UIManager.getViewManagerConfig?.(COMPONENT_NAME) != null;

interface NativeProps extends ViewProps {
  /**
   * Theme hint so SwiftUI .primary / .secondary semantic colors resolve
   * against the host card's background instead of the iOS system
   * appearance. Without this, a light JS theme over a SwiftUI tree using
   * system-default (often dark) colors gets white-on-white text.
   */
  isDark: boolean;
}

const NativeScreenTimeReportView = isAvailable
  ? requireNativeComponent<NativeProps>(COMPONENT_NAME)
  : null;

export function ScreenTimeReportView(props: ViewProps) {
  const {theme} = useTheme();
  if (!NativeScreenTimeReportView) return null;
  return <NativeScreenTimeReportView isDark={theme.isDark} {...props} />;
}
