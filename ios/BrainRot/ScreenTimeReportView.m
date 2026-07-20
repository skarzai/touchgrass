#import <React/RCTViewManager.h>

// Bridges the Swift ScreenTimeReportViewManager into React Native's view
// manager registry. React Native will look for a component named
// "ScreenTimeReportView" (ViewManager class name minus the "Manager" suffix)
// when JS calls requireNativeComponent('ScreenTimeReportView').
@interface RCT_EXTERN_MODULE(ScreenTimeReportViewManager, RCTViewManager)
// Match the host app's theme so SwiftUI .primary / .secondary colors
// resolve correctly. Without this, a light JS theme over a SwiftUI tree
// using system-default (often dark) colors produces white-on-white text.
RCT_EXPORT_VIEW_PROPERTY(isDark, NSNumber)
@end
