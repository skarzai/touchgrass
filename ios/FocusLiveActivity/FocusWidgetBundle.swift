// Entry point for the Widget Extension target. The @main attribute is
// what tells iOS which Widget(s) this extension exposes — without a
// WidgetBundle here, the extension target builds but registers nothing,
// and Activity.request() in the main app will fail to find a matching
// widget for FocusActivityAttributes.

import SwiftUI
import WidgetKit

@main
struct FocusWidgetBundle: WidgetBundle {
  @WidgetBundleBuilder
  var body: some Widget {
    if #available(iOS 16.2, *) {
      FocusLiveActivityWidget()
    }
  }
}
