import DeviceActivity
import ManagedSettings
import FamilyControls
import Foundation

/// Extension that runs as a separate process to monitor device activity.
/// Called by iOS when monitoring intervals start/end and when usage thresholds are hit.
/// Communicates with the main app via shared App Group UserDefaults.
///
/// IMPORTANT: This extension has a 6 MB memory limit. Keep it lean.
/// No Core Data, no heavy frameworks, no network calls.
class DeviceActivityMonitorExtension: DeviceActivityMonitor {

  private let sharedDefaults = UserDefaults(suiteName: "group.com.safee.TouchGrass")

  // MARK: - Interval Callbacks

  /// Called when a daily monitoring interval begins (midnight).
  /// Clears yesterday's shields so apps are usable again until the limit is hit.
  override func intervalDidStart(for activity: DeviceActivityName) {
    super.intervalDidStart(for: activity)

    // New day — lift any blocks from yesterday
    let store = ManagedSettingsStore()
    store.shield.applications = nil
    store.shield.applicationCategories = nil

    // Reset flags
    sharedDefaults?.set(false, forKey: "blocking_active")
    sharedDefaults?.set(false, forKey: "limit_exceeded")
    // Health-bucket resets to 0 so today starts fresh. Without this, yesterday's
    // crossed thresholds would keep sun% pinned low until the user happened
    // to cross a higher bucket today.
    sharedDefaults?.set(0, forKey: "health_bucket")

    // DO NOT zero today_total_seconds here — the DeviceActivityReport
    // extension owns that key and repopulates it from Apple's usage data
    // every render. Zeroing it races the Report extension and causes the
    // app to show 0 until the next Report render. We only track when
    // this interval boundary occurred.
    sharedDefaults?.set(Date().timeIntervalSince1970, forKey: "interval_started_at")
  }

  /// Called when a daily monitoring interval ends (11:59 PM)
  override func intervalDidEnd(for activity: DeviceActivityName) {
    super.intervalDidEnd(for: activity)

    // Archive today's data before reset
    let totalSeconds = sharedDefaults?.double(forKey: "today_total_seconds") ?? 0
    let dateKey = formattedDate(Date())
    sharedDefaults?.set(totalSeconds, forKey: "archive_\(dateKey)_seconds")

    if let appData = sharedDefaults?.data(forKey: "today_app_usages") {
      sharedDefaults?.set(appData, forKey: "archive_\(dateKey)_apps")
    }
  }

  // MARK: - Threshold Callbacks

  /// Called when a usage event reaches its configured threshold.
  /// Two categories of events land here:
  ///  - `touchgrass_time_limit`: the legacy "block at hard cap" event. Triggers
  ///    the shield on the user's selected apps.
  ///  - `health_bucket_N`: a health-signal tier. We just record the bucket
  ///    index — the main app reads it to compute sun%.
  @available(iOSApplicationExtension 16.0, *)
  override func eventDidReachThreshold(
    _ event: DeviceActivityEvent.Name,
    activity: DeviceActivityName
  ) {
    super.eventDidReachThreshold(event, activity: activity)

    let eventName = event.rawValue

    // Health-bucket event: record the bucket index so the main app can
    // compute sun%. Name shape: "health_bucket_N" (1-based index).
    if eventName.hasPrefix("health_bucket_") {
      let suffix = String(eventName.dropFirst("health_bucket_".count))
      if let bucket = Int(suffix) {
        // Only upgrade the bucket — never downgrade within a day. iOS may
        // fire events out-of-order on rare occasions; we always want the
        // high-water mark for the day.
        let current = sharedDefaults?.integer(forKey: "health_bucket") ?? 0
        if bucket > current {
          sharedDefaults?.set(bucket, forKey: "health_bucket")
        }
        sharedDefaults?.set(Date().timeIntervalSince1970, forKey: "last_health_threshold_at")
        sharedDefaults?.set(Date().timeIntervalSince1970, forKey: "threshold_time_\(eventName)")
      }
      return
    }

    // Legacy hard-cap event: shield the apps.
    if let data = sharedDefaults?.data(forKey: "blocked_apps_selection"),
       let selection = try? JSONDecoder().decode(FamilyActivitySelection.self, from: data) {
      let store = ManagedSettingsStore()
      store.shield.applications = selection.applicationTokens.isEmpty ? nil : selection.applicationTokens
      if !selection.categoryTokens.isEmpty {
        store.shield.applicationCategories = .specific(selection.categoryTokens)
      }
    }

    sharedDefaults?.set(true, forKey: "blocking_active")
    sharedDefaults?.set(true, forKey: "limit_exceeded")
    sharedDefaults?.set(Date().timeIntervalSince1970, forKey: "threshold_time_\(eventName)")
  }

  /// Called shortly before a threshold will be reached (warning)
  override func eventWillReachThresholdWarning(
    _ event: DeviceActivityEvent.Name,
    activity: DeviceActivityName
  ) {
    super.eventWillReachThresholdWarning(event, activity: activity)

    sharedDefaults?.set(true, forKey: "threshold_warning_\(event.rawValue)")
  }

  // MARK: - Helpers

  private func formattedDate(_ date: Date) -> String {
    let formatter = DateFormatter()
    formatter.dateFormat = "yyyy-MM-dd"
    return formatter.string(from: date)
  }
}
