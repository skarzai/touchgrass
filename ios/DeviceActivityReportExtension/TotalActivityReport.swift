import DeviceActivity
import FamilyControls
import ManagedSettings
import SwiftUI

/// DeviceActivityReport scene that processes real per-app usage data.
/// This runs in a sandboxed extension process where Apple populates the actual
/// screen time data. We extract it and write to shared UserDefaults so the
/// main React Native app can read it.
@available(iOS 16.0, *)
struct TotalActivityReport: DeviceActivityReportScene {

  let context: DeviceActivityReport.Context = .totalActivity
  let content: (ActivityReport) -> TotalActivityView

  func makeConfiguration(
    representing data: DeviceActivityResults<DeviceActivityData>
  ) async -> ActivityReport {
    // Diagnostic: write timestamps via BOTH UserDefaults AND a file in the
    // shared container. If the file shows up but UserDefaults doesn't, iOS
    // is not syncing UserDefaults cross-process (we need .synchronize()).
    // If neither shows up, the extension process doesn't actually have the
    // app-group entitlement at runtime even though it's in the bundle.
    let appGroup = "group.com.safee.TouchGrass"
    let now = Date().timeIntervalSince1970

    let diagDefaults = UserDefaults(suiteName: appGroup)
    diagDefaults?.set(now, forKey: "make_config_called_at")
    diagDefaults?.synchronize()

    // Proof marker: written with a do/catch (not try?) so we know if the
    // write ITSELF failed. If containerURL is non-nil but write throws,
    // we capture the error string. If containerURL is nil, we set a
    // specific flag. This is the ground truth about whether the extension
    // has filesystem access to the app group at runtime.
    let containerURL = FileManager.default.containerURL(
      forSecurityApplicationGroupIdentifier: appGroup
    )
    if containerURL == nil {
      diagDefaults?.set("container_url_nil", forKey: "makeconfig_proof_status")
    } else if let containerURL = containerURL {
      let proofURL = containerURL.appendingPathComponent("makeconfig_proof.txt")
      do {
        try "makeConfig entered at \(now)".write(to: proofURL, atomically: true, encoding: .utf8)
        diagDefaults?.set("file_write_ok", forKey: "makeconfig_proof_status")
      } catch {
        diagDefaults?.set("file_write_failed: \(error)", forKey: "makeconfig_proof_status")
      }
    }
    diagDefaults?.synchronize()

    // File-based cross-check: writes to shared container directory.
    // `containerURL(forSecurityApplicationGroupIdentifier:)` returns nil
    // if the entitlement isn't actually granted at runtime.
    if let containerURL = containerURL {
      let markerURL = containerURL.appendingPathComponent("extension_marker.txt")
      let markerText = "makeConfig called at \(now)\nbundle: \(Bundle.main.bundleIdentifier ?? "unknown")"
      try? markerText.write(to: markerURL, atomically: true, encoding: .utf8)
    }

    var totalDuration: TimeInterval = 0
    var appUsages: [AppUsageInfo] = []

    // Iterate through the activity data Apple provides
    for await activityData in data {
      for await segment in activityData.activitySegments {
        totalDuration += segment.totalActivityDuration

        for await categoryActivity in segment.categories {
          let categoryName = categoryActivity.category.localizedDisplayName ?? "Other"

          for await appActivity in categoryActivity.applications {
            let app = appActivity.application
            let appName = app.localizedDisplayName ?? "Unknown App"
            let bundleId = app.bundleIdentifier ?? "unknown"
            let duration = appActivity.totalActivityDuration
            let pickups = appActivity.numberOfPickups

            // Only include apps with meaningful usage (> 30 seconds)
            if duration > 30 {
              appUsages.append(AppUsageInfo(
                name: appName,
                bundleId: bundleId,
                durationSeconds: duration,
                category: categoryName,
                pickups: pickups,
                token: app.token
              ))
            }
          }
        }
      }
    }

    // Sort by duration descending
    appUsages.sort { $0.durationSeconds > $1.durationSeconds }

    // Write to shared UserDefaults for the main app to read
    let defaults = UserDefaults(suiteName: appGroup)
    defaults?.set(totalDuration, forKey: "today_total_seconds")
    defaults?.set(Date().timeIntervalSince1970, forKey: "last_usage_update")

    // Encode per-app data as JSON
    if let jsonData = try? JSONEncoder().encode(appUsages) {
      defaults?.set(jsonData, forKey: "today_app_usages")
    }

    // Force the writes to disk immediately (deprecated but still works and
    // is the only reliable way to get cross-process visibility without a
    // round-trip through app suspend/resume).
    defaults?.synchronize()

    // Also write the real data to the shared container as a backup path
    // the main app can fall back to if UserDefaults sync is broken.
    if let containerURL = FileManager.default.containerURL(
      forSecurityApplicationGroupIdentifier: appGroup
    ) {
      let payload: [String: Any] = [
        "totalSeconds": totalDuration,
        "lastUpdate": Date().timeIntervalSince1970,
        "appCount": appUsages.count
      ]
      if let data = try? JSONSerialization.data(withJSONObject: payload) {
        let dataURL = containerURL.appendingPathComponent("usage_data.json")
        try? data.write(to: dataURL)
      }
      if let appsData = try? JSONEncoder().encode(appUsages) {
        let appsURL = containerURL.appendingPathComponent("app_usages.json")
        try? appsData.write(to: appsURL)
      }
    }

    return ActivityReport(
      totalDuration: totalDuration,
      apps: appUsages
    )
  }
}

// MARK: - Data Models

struct ActivityReport {
  let totalDuration: TimeInterval
  let apps: [AppUsageInfo]
}

struct AppUsageInfo: Codable, Identifiable {
  var id: String { bundleId }
  let name: String
  let bundleId: String
  let durationSeconds: Double
  let category: String
  let pickups: Int
  // ApplicationToken is the privacy-preserving handle FamilyControls gives us
  // for an app. It's the ONLY way to render a real app icon from inside the
  // extension — we can't load icons by bundle ID. Not part of the JSON payload
  // written to shared UserDefaults (the RN side doesn't need it and it's not
  // decodable cross-sandbox anyway), hence the explicit CodingKeys.
  var token: ApplicationToken? = nil

  enum CodingKeys: String, CodingKey {
    case name, bundleId, durationSeconds, category, pickups
  }
}

// MARK: - Report Context Extension

@available(iOS 16.0, *)
extension DeviceActivityReport.Context {
  static let totalActivity = DeviceActivityReport.Context("Total Activity")
}
