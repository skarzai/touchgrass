import DeviceActivity
import Foundation
import SwiftUI

/// Entry point for the DeviceActivityReport extension.
/// Registers our TotalActivityReport scene so iOS knows how to render it.
/// Named "ReportExtensionApp" to avoid collision with the DeviceActivity framework type.
@available(iOS 16.0, *)
@main
struct ReportExtensionApp: DeviceActivityReportExtension {
  init() {
    // Diagnostic: prove iOS actually launches the extension PROCESS at all.
    // If this marker never updates even though the DeviceActivityReport
    // view is rendered in the host app, iOS is silently refusing to spin
    // the extension up — usually a stale FamilyControls auth binding or
    // a provisioning mismatch the device cached.
    let appGroup = "group.com.safee.TouchGrass"
    let defaults = UserDefaults(suiteName: appGroup)
    defaults?.set(Date().timeIntervalSince1970, forKey: "ext_process_started_at")
    defaults?.synchronize()
    if let containerURL = FileManager.default.containerURL(
      forSecurityApplicationGroupIdentifier: appGroup
    ) {
      let markerURL = containerURL.appendingPathComponent("ext_process_marker.txt")
      let markerText = "extension process init at \(Date().timeIntervalSince1970)"
      try? markerText.write(to: markerURL, atomically: true, encoding: .utf8)
    }
  }

  var body: some DeviceActivityReportScene {
    // Small widget-style view used on Home + Settings ("today's total + N apps").
    TotalActivityReport { report in
      TotalActivityView(report: report)
    }
    // Full analytics view used on the Analytics screen (chart + apps + categories).
    // Main app selects this by passing `.periodActivity` as the report context.
    PeriodActivityReport { data in
      PeriodActivityView(report: data)
    }
  }
}
