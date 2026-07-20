import React from 'react';
import {
  Platform,
  UIManager,
  requireNativeComponent,
  type ViewProps,
} from 'react-native';
import {useTheme} from '../shared/theme/ThemeContext';

/**
 * Inline DeviceActivityReport view for the Analytics screen. Unlike
 * <ScreenTimeReportView/> (which is hardcoded to "today"), this component
 * takes a date range and rebuilds the underlying native report whenever it
 * changes — letting us toggle between 7d / 30d / 90d views without
 * remounting.
 *
 * Sizing rules (same as the today view):
 *   - Must render at a REAL size. iOS culls tiny/offscreen/opacity-0 views
 *     and the extension never fires.
 *   - Height should be explicit — DeviceActivityReport doesn't advertise
 *     an intrinsic size. Aim for ~600pt+ so the chart / app list all fit.
 *
 * NOTE: Apple's privacy sandbox means we can't read the raw numbers Apple
 * draws into this view. The view IS the data — the user sees real totals,
 * per-app, categories, etc., and JS can't reconstruct them for any other
 * purpose. If you need a programmatic signal (e.g. for the health score),
 * use DeviceActivityMonitor threshold events.
 */

const COMPONENT_NAME = 'ScreenTimePeriodReportView';

const isAvailable =
  Platform.OS === 'ios' &&
  UIManager.getViewManagerConfig?.(COMPONENT_NAME) != null;

interface NativeProps extends ViewProps {
  /** Unix epoch in seconds — inclusive start of the period. */
  startEpochSeconds: number;
  /** Unix epoch in seconds — exclusive end (usually "now"). */
  endEpochSeconds: number;
  /**
   * Theme hint so SwiftUI .primary / .secondary semantic colors resolve
   * against the host card's background instead of the iOS system
   * appearance. Without this, a light JS theme over a SwiftUI tree using
   * system-default (often dark) colors gets white-on-white text.
   */
  isDark: boolean;
}

const NativePeriodView = isAvailable
  ? requireNativeComponent<NativeProps>(COMPONENT_NAME)
  : null;

interface Props extends ViewProps {
  /** Start of the period. Anything the Date() constructor accepts works. */
  startDate: Date | number;
  /** End of the period. Default: now. */
  endDate?: Date | number;
}

export function ScreenTimePeriodReportView({
  startDate,
  endDate,
  ...viewProps
}: Props) {
  const {theme} = useTheme();
  if (!NativePeriodView) return null;
  const startMs = startDate instanceof Date ? startDate.getTime() : startDate;
  const endMs =
    endDate instanceof Date
      ? endDate.getTime()
      : endDate ?? Date.now();
  return (
    <NativePeriodView
      startEpochSeconds={Math.floor(startMs / 1000)}
      endEpochSeconds={Math.floor(endMs / 1000)}
      isDark={theme.isDark}
      {...viewProps}
    />
  );
}
