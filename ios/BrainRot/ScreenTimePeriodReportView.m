#import <React/RCTViewManager.h>

// Bridges the Swift ScreenTimePeriodReportViewManager into React Native's
// view manager registry. RN looks for a component named
// "ScreenTimePeriodReportView" (ViewManager class name minus the "Manager"
// suffix) when JS calls requireNativeComponent('ScreenTimePeriodReportView').
//
// Exposes startEpochSeconds / endEpochSeconds props so the Analytics screen
// can swap between 7d / 30d / 90d views by changing the date range.
@interface RCT_EXTERN_MODULE(ScreenTimePeriodReportViewManager, RCTViewManager)

RCT_EXPORT_VIEW_PROPERTY(startEpochSeconds, NSNumber)
RCT_EXPORT_VIEW_PROPERTY(endEpochSeconds, NSNumber)
// Match the host app's theme so SwiftUI .primary / .secondary colors
// resolve correctly. Without this, a light JS theme over a SwiftUI tree
// using system-default (often dark) colors produces white-on-white text.
RCT_EXPORT_VIEW_PROPERTY(isDark, NSNumber)

@end
