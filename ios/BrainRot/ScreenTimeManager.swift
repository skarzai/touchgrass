import Foundation
import React
import SwiftUI

#if canImport(FamilyControls)
import FamilyControls
#endif

#if canImport(DeviceActivity)
import DeviceActivity
#endif

#if canImport(ManagedSettings)
import ManagedSettings
#endif

/// Native bridge for iOS Screen Time / FamilyControls integration.
/// Handles authorization, activity monitoring setup, and reading shared usage data
/// from the DeviceActivityMonitor extension via App Groups.
@objc(ScreenTimeManager)
class ScreenTimeManager: NSObject {

  // Shared UserDefaults for communicating with extensions
  private let sharedDefaults = UserDefaults(suiteName: "group.com.safee.TouchGrass")

  @objc static func requiresMainQueueSetup() -> Bool {
    return true
  }

  // MARK: - Authorization

  /// Request FamilyControls authorization for individual (self-management) use.
  /// Shows Apple's system permission dialog.
  @objc func requestAuthorization(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    if #available(iOS 16.0, *) {
      #if canImport(FamilyControls)
      Task { @MainActor in
        do {
          try await AuthorizationCenter.shared.requestAuthorization(for: .individual)
          resolve("approved")
        } catch {
          let nsError = error as NSError
          // Pass through the full error details so JS can show them
          let errorInfo = "domain=\(nsError.domain) code=\(nsError.code) desc=\(error.localizedDescription)"
          reject("AUTH_ERROR", errorInfo, error)
        }
      }
      #else
      reject("UNAVAILABLE", "FamilyControls framework not available", nil)
      #endif
    } else {
      reject("UNAVAILABLE", "FamilyControls requires iOS 16.0+", nil)
    }
  }

  /// Revoke FamilyControls authorization and request it again. Useful when
  /// the authorization binding has gone stale — `authorizationStatus`
  /// reports `.approved` but iOS silently refuses to launch the
  /// DeviceActivityReport extension (a known issue after rebuilds with
  /// changed code-sign identities or bundle IDs). Revoking forces iOS to
  /// re-bind the grant to the CURRENT extension binary.
  @objc func reauthorize(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    if #available(iOS 16.0, *) {
      #if canImport(FamilyControls)
      Task { @MainActor in
        // Revoke — ignore errors (returns error if wasn't authorized).
        AuthorizationCenter.shared.revokeAuthorization { _ in
          // Re-request auth on the main actor. Chaining this inside the
          // completion avoids a race where the status check returns the
          // stale "approved" before revoke finishes.
          Task { @MainActor in
            do {
              try await AuthorizationCenter.shared.requestAuthorization(for: .individual)
              // Clear stale diag markers so the next extension fire is
              // clearly attributable to this re-auth.
              self.sharedDefaults?.removeObject(forKey: "make_config_called_at")
              self.sharedDefaults?.removeObject(forKey: "today_total_seconds")
              self.sharedDefaults?.synchronize()
              resolve("approved")
            } catch {
              let nsError = error as NSError
              reject("AUTH_ERROR", "domain=\(nsError.domain) code=\(nsError.code)", error)
            }
          }
        }
      }
      #else
      reject("UNAVAILABLE", "FamilyControls framework not available", nil)
      #endif
    } else {
      reject("UNAVAILABLE", "FamilyControls requires iOS 16.0+", nil)
    }
  }

  /// Check current authorization status without prompting
  @objc func getAuthorizationStatus(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    if #available(iOS 16.0, *) {
      #if canImport(FamilyControls)
      let status = AuthorizationCenter.shared.authorizationStatus
      switch status {
      case .notDetermined:
        resolve("not_determined")
      case .denied:
        resolve("denied")
      case .approved:
        resolve("approved")
      @unknown default:
        resolve("unknown")
      }
      #else
      resolve("unavailable")
      #endif
    } else {
      resolve("unavailable")
    }
  }

  // MARK: - Activity Monitoring

  /// Start monitoring device activity on a daily schedule.
  /// Sets up the DeviceActivityCenter to call our DeviceActivityMonitor extension.
  @objc func startDailyMonitoring(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    if #available(iOS 15.0, *) {
      #if canImport(DeviceActivity)
      let schedule = DeviceActivitySchedule(
        intervalStart: DateComponents(hour: 0, minute: 0, second: 0),
        intervalEnd: DateComponents(hour: 23, minute: 59, second: 59),
        repeats: true
      )

      let center = DeviceActivityCenter()
      do {
        try center.startMonitoring(
          .dailyActivity,
          during: schedule
        )
        // Mark monitoring as active in shared defaults
        sharedDefaults?.set(true, forKey: "monitoring_active")
        sharedDefaults?.set(Date().timeIntervalSince1970, forKey: "monitoring_started_at")
        resolve(true)
      } catch {
        reject("MONITOR_ERROR", "Failed to start monitoring: \(error.localizedDescription)", error)
      }
      #else
      reject("UNAVAILABLE", "DeviceActivity framework not available", nil)
      #endif
    } else {
      reject("UNAVAILABLE", "DeviceActivity requires iOS 15.0+", nil)
    }
  }

  /// Stop all device activity monitoring
  @objc func stopMonitoring(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    if #available(iOS 15.0, *) {
      #if canImport(DeviceActivity)
      let center = DeviceActivityCenter()
      center.stopMonitoring()
      sharedDefaults?.set(false, forKey: "monitoring_active")
      resolve(true)
      #else
      resolve(false)
      #endif
    } else {
      resolve(false)
    }
  }

  /// Check if monitoring is currently active
  @objc func isMonitoringActive(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    let active = sharedDefaults?.bool(forKey: "monitoring_active") ?? false
    resolve(active)
  }

  // MARK: - App Picker & Blocking

  /// Present Apple's FamilyActivityPicker so the user can select apps to block/limit.
  /// Returns the count of selected apps.
  @objc func showAppPicker(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    if #available(iOS 16.0, *) {
      #if canImport(FamilyControls)
      DispatchQueue.main.async {
        guard let rootVC = UIApplication.shared.connectedScenes
          .compactMap({ ($0 as? UIWindowScene)?.keyWindow?.rootViewController })
          .first else {
          reject("NO_VIEW", "Could not find root view controller", nil)
          return
        }

        let pickerModel = AppPickerModel()
        // Load any previously saved selection
        if let data = self.sharedDefaults?.data(forKey: "blocked_apps_selection"),
           let saved = try? JSONDecoder().decode(FamilyActivitySelection.self, from: data) {
          pickerModel.selection = saved
        }

        let pickerView = AppPickerView(model: pickerModel) { selection in
          // Save the selection
          if let encoded = try? JSONEncoder().encode(selection) {
            self.sharedDefaults?.set(encoded, forKey: "blocked_apps_selection")
          }
          let count = selection.applicationTokens.count + selection.categoryTokens.count
          self.sharedDefaults?.set(count, forKey: "blocked_apps_count")
          rootVC.dismiss(animated: true) {
            resolve(["appCount": count])
          }
        }

        let hostingVC = UIHostingController(rootView: pickerView)
        hostingVC.modalPresentationStyle = .pageSheet
        if let sheet = hostingVC.sheetPresentationController {
          sheet.detents = [.large()]
        }
        rootVC.present(hostingVC, animated: true)
      }
      #else
      reject("UNAVAILABLE", "FamilyControls framework not available", nil)
      #endif
    } else {
      reject("UNAVAILABLE", "Requires iOS 16.0+", nil)
    }
  }

  /// Read the current selection's breakdown so JS can decide whether the
  /// user has enough coverage for accurate tracking. A user who only
  /// picked a single app will have appTokens=1, categoryTokens=0 — that's
  /// the "thin selection" case where Home screen's bucket-derived health
  /// signal will cap at that one app's usage and never reflect true
  /// phone-wide screen time. JS uses this to show a re-pick nudge.
  @objc func getSelectedAppCount(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    if #available(iOS 16.0, *) {
      #if canImport(FamilyControls)
      guard let data = sharedDefaults?.data(forKey: "blocked_apps_selection"),
            let selection = try? JSONDecoder().decode(FamilyActivitySelection.self, from: data) else {
        resolve([
          "appTokens": 0,
          "categoryTokens": 0,
          "webDomainTokens": 0,
          "total": 0,
        ])
        return
      }
      resolve([
        "appTokens": selection.applicationTokens.count,
        "categoryTokens": selection.categoryTokens.count,
        "webDomainTokens": selection.webDomainTokens.count,
        "total": selection.applicationTokens.count
                 + selection.categoryTokens.count
                 + selection.webDomainTokens.count,
      ])
      #else
      resolve(["appTokens": 0, "categoryTokens": 0, "webDomainTokens": 0, "total": 0])
      #endif
    } else {
      resolve(["appTokens": 0, "categoryTokens": 0, "webDomainTokens": 0, "total": 0])
    }
  }

  /// Apply shields (blocks) to the currently selected apps using ManagedSettingsStore
  @objc func blockSelectedApps(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    if #available(iOS 16.0, *) {
      #if canImport(ManagedSettings) && canImport(FamilyControls)
      guard let data = sharedDefaults?.data(forKey: "blocked_apps_selection"),
            let selection = try? JSONDecoder().decode(FamilyActivitySelection.self, from: data) else {
        reject("NO_SELECTION", "No apps selected. Use showAppPicker first.", nil)
        return
      }

      let store = ManagedSettingsStore()
      store.shield.applications = selection.applicationTokens.isEmpty ? nil : selection.applicationTokens
      store.shield.applicationCategories = selection.categoryTokens.isEmpty
        ? nil
        : ShieldSettings.ActivityCategoryPolicy.specific(selection.categoryTokens)

      let count = selection.applicationTokens.count + selection.categoryTokens.count
      sharedDefaults?.set(true, forKey: "blocking_active")
      resolve(["blocked": true, "count": count])
      #else
      reject("UNAVAILABLE", "ManagedSettings framework not available", nil)
      #endif
    } else {
      reject("UNAVAILABLE", "Requires iOS 16.0+", nil)
    }
  }

  /// Remove all shields (unblock all apps)
  @objc func unblockAllApps(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    if #available(iOS 16.0, *) {
      #if canImport(ManagedSettings)
      let store = ManagedSettingsStore()
      store.shield.applications = nil
      store.shield.applicationCategories = nil
      sharedDefaults?.set(false, forKey: "blocking_active")
      resolve(true)
      #else
      resolve(false)
      #endif
    } else {
      resolve(false)
    }
  }

  /// Get the count of currently selected blocked apps
  @objc func getBlockedAppsCount(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    let count = sharedDefaults?.integer(forKey: "blocked_apps_count") ?? 0
    let active = sharedDefaults?.bool(forKey: "blocking_active") ?? false
    resolve(["count": count, "active": active])
  }

  // MARK: - Usage-Based Time Limits

  /// Start monitoring with a daily usage threshold. Apps are NOT blocked immediately —
  /// the DeviceActivityMonitor extension will apply shields only when usage exceeds the limit.
  @objc func startTimeLimitMonitoring(
    _ limitMinutes: NSNumber,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    if #available(iOS 16.0, *) {
      #if canImport(DeviceActivity) && canImport(FamilyControls)
      guard let data = sharedDefaults?.data(forKey: "blocked_apps_selection"),
            let selection = try? JSONDecoder().decode(FamilyActivitySelection.self, from: data) else {
        reject("NO_SELECTION", "No apps selected. Use showAppPicker first.", nil)
        return
      }

      let mins = limitMinutes.intValue
      sharedDefaults?.set(mins, forKey: "time_limit_minutes")

      // Daily schedule: midnight to 11:59 PM, repeating
      let schedule = DeviceActivitySchedule(
        intervalStart: DateComponents(hour: 0, minute: 0, second: 0),
        intervalEnd: DateComponents(hour: 23, minute: 59, second: 59),
        repeats: true
      )

      // Threshold event — fires when cumulative usage of selected apps hits the limit
      let threshold = DateComponents(hour: mins / 60, minute: mins % 60)
      let event = DeviceActivityEvent(
        applications: selection.applicationTokens,
        categories: selection.categoryTokens,
        threshold: threshold
      )

      let center = DeviceActivityCenter()
      do {
        // This replaces any existing monitoring on .dailyActivity
        try center.startMonitoring(
          .dailyActivity,
          during: schedule,
          events: [DeviceActivityEvent.Name("touchgrass_time_limit"): event]
        )
        sharedDefaults?.set(true, forKey: "monitoring_active")
        sharedDefaults?.set(false, forKey: "limit_exceeded")
        sharedDefaults?.set(false, forKey: "blocking_active")
        resolve(["monitoring": true, "limitMinutes": mins])
      } catch {
        reject("MONITOR_ERROR", "Failed to start monitoring: \(error.localizedDescription)", error)
      }
      #else
      reject("UNAVAILABLE", "DeviceActivity framework not available", nil)
      #endif
    } else {
      reject("UNAVAILABLE", "Requires iOS 16.0+", nil)
    }
  }

  /// Get the current time limit configuration and enforcement status
  @objc func getTimeLimitStatus(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    let limitMinutes = sharedDefaults?.integer(forKey: "time_limit_minutes") ?? 0
    let appCount = sharedDefaults?.integer(forKey: "blocked_apps_count") ?? 0
    let monitoring = sharedDefaults?.bool(forKey: "monitoring_active") ?? false
    let exceeded = sharedDefaults?.bool(forKey: "limit_exceeded") ?? false
    let blocking = sharedDefaults?.bool(forKey: "blocking_active") ?? false

    resolve([
      "limitMinutes": limitMinutes,
      "appCount": appCount,
      "monitoring": monitoring,
      "exceeded": exceeded,
      "blocking": blocking
    ])
  }

  /// Remove the time limit, stop monitoring, and unblock everything
  @objc func clearTimeLimit(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    if #available(iOS 15.0, *) {
      #if canImport(DeviceActivity) && canImport(ManagedSettings)
      let center = DeviceActivityCenter()
      center.stopMonitoring()

      let store = ManagedSettingsStore()
      store.shield.applications = nil
      store.shield.applicationCategories = nil

      sharedDefaults?.set(false, forKey: "monitoring_active")
      sharedDefaults?.set(false, forKey: "blocking_active")
      sharedDefaults?.set(false, forKey: "limit_exceeded")
      sharedDefaults?.set(0, forKey: "time_limit_minutes")
      sharedDefaults?.set(0, forKey: "blocked_apps_count")
      sharedDefaults?.removeObject(forKey: "blocked_apps_selection")
      resolve(true)
      #else
      resolve(false)
      #endif
    } else {
      resolve(false)
    }
  }

  // MARK: - Read Usage Data (from shared App Group storage)

  /// Get today's total screen time in milliseconds.
  /// Data is written by the DeviceActivityReport extension into shared UserDefaults.
  /// Falls back to file-based storage if UserDefaults cross-process sync fails.
  @objc func getTodayScreenTimeMs(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    // Fix B: try the shared-container FILE first — file I/O in an app group
    // is more reliable on iOS 26 than cross-process UserDefaults sync.
    // UserDefaults is kept as a fallback in case the extension only wrote
    // to UserDefaults on this render (or the file failed silently).
    var totalSeconds: Double = 0
    var readSource = "none"

    if let containerURL = FileManager.default.containerURL(
      forSecurityApplicationGroupIdentifier: "group.com.safee.TouchGrass"
    ) {
      let dataURL = containerURL.appendingPathComponent("usage_data.json")
      if let fileData = try? Data(contentsOf: dataURL),
         let json = try? JSONSerialization.jsonObject(with: fileData) as? [String: Any],
         let fileTotal = json["totalSeconds"] as? Double,
         fileTotal > 0 {
        totalSeconds = fileTotal
        readSource = "file"
      }
    }

    if totalSeconds == 0 {
      sharedDefaults?.synchronize()
      let udTotal = sharedDefaults?.double(forKey: "today_total_seconds") ?? 0
      if udTotal > 0 {
        totalSeconds = udTotal
        readSource = "userdefaults"
      }
    }

    // Record which path produced the number so diagnostics can show which
    // fix (file / UserDefaults / neither) actually worked on this read.
    sharedDefaults?.set(readSource, forKey: "last_read_source")
    sharedDefaults?.set(Date().timeIntervalSince1970, forKey: "last_read_at")
    sharedDefaults?.synchronize()

    resolve(Int(totalSeconds * 1000))
  }

  /// Get per-app usage data for today.
  /// Returns array of {name, bundleId, durationMs, category} objects.
  /// Falls back to file-based storage if UserDefaults returns nothing.
  @objc func getAppUsages(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    sharedDefaults?.synchronize()
    var usages: [AppUsageData] = []

    if let data = sharedDefaults?.data(forKey: "today_app_usages"),
       let decoded = try? JSONDecoder().decode([AppUsageData].self, from: data) {
      usages = decoded
    }

    // Fallback: read from shared container file
    if usages.isEmpty,
       let containerURL = FileManager.default.containerURL(
         forSecurityApplicationGroupIdentifier: "group.com.safee.TouchGrass"
       ) {
      let appsURL = containerURL.appendingPathComponent("app_usages.json")
      if let fileData = try? Data(contentsOf: appsURL),
         let decoded = try? JSONDecoder().decode([AppUsageData].self, from: fileData) {
        usages = decoded
      }
    }

    let result: [[String: Any]] = usages.map { usage in
      return [
        "name": usage.name,
        "bundleId": usage.bundleId,
        "durationMs": Int(usage.durationSeconds * 1000),
        "category": usage.category,
        "pickups": usage.pickups
      ]
    }
    resolve(result)
  }

  /// Get the timestamp of when usage data was last updated by the extension
  @objc func getLastUpdateTimestamp(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    sharedDefaults?.synchronize()
    var timestamp = sharedDefaults?.double(forKey: "last_usage_update") ?? 0

    if timestamp == 0,
       let containerURL = FileManager.default.containerURL(
         forSecurityApplicationGroupIdentifier: "group.com.safee.TouchGrass"
       ) {
      let dataURL = containerURL.appendingPathComponent("usage_data.json")
      if let fileData = try? Data(contentsOf: dataURL),
         let json = try? JSONSerialization.jsonObject(with: fileData) as? [String: Any],
         let fileTime = json["lastUpdate"] as? Double {
        timestamp = fileTime
      }
    }
    resolve(timestamp)
  }

  /// Force a refresh of the report data by triggering the DeviceActivityReport context
  @objc func refreshUsageData(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    // The DeviceActivityReport extension updates data when its SwiftUI view renders.
    // We mark a refresh request so the next view render knows to update.
    sharedDefaults?.set(Date().timeIntervalSince1970, forKey: "refresh_requested_at")
    resolve(true)
  }

  /// Present a full-screen modal containing the DeviceActivityReport SwiftUI
  /// view. This is the MOST RELIABLE way to trigger the
  /// DeviceActivityReportExtension — Apple's API only fires the extension's
  /// makeConfiguration() when the view renders at real size on-screen. The
  /// hidden-view trick we use at the root of the app doesn't always fire.
  /// After ~3 seconds (enough for the extension to populate data), we
  /// auto-dismiss the modal and resolve with the latest total.
  @objc func presentUsageReport(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    if #available(iOS 16.0, *) {
      #if canImport(DeviceActivity) && canImport(FamilyControls)
      DispatchQueue.main.async {
        guard let rootVC = UIApplication.shared.connectedScenes
          .compactMap({ ($0 as? UIWindowScene)?.keyWindow?.rootViewController })
          .first else {
          reject("NO_VIEW", "Could not find root view controller", nil)
          return
        }

        // Clear stale diagnostic keys so we can tell whether the extension
        // actually fires during THIS modal session (vs. reading stale
        // values from a prior install).
        self.sharedDefaults?.removeObject(forKey: "make_config_called_at")
        self.sharedDefaults?.removeObject(forKey: "last_usage_update")

        // Build a filter covering today. For .individual authorization
        // (self-monitoring) we keep the filter minimal — extra users/
        // devices constraints can cause Apple to return empty data on
        // some device configurations. Default users is .all implicitly.
        let cal = Calendar.current
        let start = cal.startOfDay(for: Date())
        let end = Date()
        let filter = DeviceActivityFilter(
          segment: .daily(during: DateInterval(start: start, end: end))
        )

        // Wrap in a presentable SwiftUI view with a close button
        let reportView = UsageReportModal(filter: filter) {
          rootVC.presentedViewController?.dismiss(animated: true) {
            let total = self.sharedDefaults?.double(forKey: "today_total_seconds") ?? 0
            let lastUpdate = self.sharedDefaults?.double(forKey: "last_usage_update") ?? 0
            resolve([
              "todayTotalSeconds": total,
              "lastUsageUpdate": lastUpdate,
            ])
          }
        }

        let hostingVC = UIHostingController(rootView: reportView)
        hostingVC.modalPresentationStyle = .pageSheet
        if let sheet = hostingVC.sheetPresentationController {
          sheet.detents = [.large()]
        }
        rootVC.present(hostingVC, animated: true)
      }
      #else
      reject("UNAVAILABLE", "DeviceActivity framework not available", nil)
      #endif
    } else {
      reject("UNAVAILABLE", "Requires iOS 16.0+", nil)
    }
  }

  /// Write the user's daily screen-time goal into shared UserDefaults so the
  /// DeviceActivityReport extension can read it when rendering the chart's
  /// goal band and the "under goal" ring. Main-app → shared-UserDefaults
  /// writes DO work (the sandbox block is only on writes from the Report
  /// extension process). Call this whenever the goal changes in Settings.
  @objc func setDailyGoalSeconds(
    _ seconds: NSNumber,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    sharedDefaults?.set(seconds.doubleValue, forKey: "daily_goal_seconds")
    sharedDefaults?.synchronize()
    resolve(true)
  }

  // MARK: - Health Monitoring (Monitor-based health signal)
  //
  // Monitor-extension-driven replacement for pulling a precise screen-time
  // number out of the DeviceActivityReport extension. We set up threshold
  // events at fractions of the goal (25%, 50%, 75%, 100%, 125%, 150%, 200%).
  // iOS fires `eventDidReachThreshold` in the Monitor extension as each is
  // crossed. The Monitor writes the highest bucket index to shared
  // UserDefaults. JS reads that bucket and computes sun% from it. Coarser
  // than exact seconds but it's the right signal ("how over/under goal am
  // I, roughly") and rides on the Monitor extension's scheduler which is
  // reliable — no view-render dance.
  //
  // Requires: user has selected apps via showAppPicker. Those apps/categories
  // define what "counts as brain rot". If empty, bucket stays at 0.

  @objc func startHealthMonitoring(
    _ goalSeconds: NSNumber,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    if #available(iOS 16.0, *) {
      #if canImport(DeviceActivity) && canImport(FamilyControls)
      guard let data = sharedDefaults?.data(forKey: "blocked_apps_selection"),
            let selection = try? JSONDecoder().decode(FamilyActivitySelection.self, from: data) else {
        reject("NO_SELECTION", "No apps selected. Pick apps first.", nil)
        return
      }

      let goalSec = max(60, goalSeconds.intValue)
      sharedDefaults?.set(goalSec, forKey: "daily_goal_seconds")

      // Seven bucket thresholds — index corresponds to "how many goals deep".
      let fractions: [Double] = [0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 2.0]
      var events: [DeviceActivityEvent.Name: DeviceActivityEvent] = [:]

      for (idx, frac) in fractions.enumerated() {
        let thresholdSec = max(60, Int(Double(goalSec) * frac))
        let hrs = thresholdSec / 3600
        let mins = (thresholdSec % 3600) / 60
        let secs = thresholdSec % 60

        let name = DeviceActivityEvent.Name("health_bucket_\(idx + 1)")
        let thresholdComps = DateComponents(hour: hrs, minute: mins, second: secs)
        // `includesPastActivity: true` is only available in iOS 17.4+. Without
        // it, an event only counts usage accumulated AFTER startMonitoring was
        // called within the current interval — so arming mid-day would miss
        // earlier usage and thresholds would fire late. With it, iOS retroactively
        // checks against today's total. Fall back gracefully on older iOS.
        if #available(iOS 17.4, *) {
          events[name] = DeviceActivityEvent(
            applications: selection.applicationTokens,
            categories: selection.categoryTokens,
            threshold: thresholdComps,
            includesPastActivity: true
          )
        } else {
          events[name] = DeviceActivityEvent(
            applications: selection.applicationTokens,
            categories: selection.categoryTokens,
            threshold: thresholdComps
          )
        }
      }

      // Daily schedule: midnight → 23:59:59, repeating. Events reset each day.
      let schedule = DeviceActivitySchedule(
        intervalStart: DateComponents(hour: 0, minute: 0, second: 0),
        intervalEnd: DateComponents(hour: 23, minute: 59, second: 59),
        repeats: true
      )

      let center = DeviceActivityCenter()
      // Only stop our own name — do NOT stop .dailyActivity (that's the
      // time-limit shield flow, owned by startTimeLimitMonitoring).
      center.stopMonitoring([.healthMonitoring])

      // Reset bucket before re-arming so yesterday's trailing high-water
      // mark doesn't bleed into today.
      sharedDefaults?.set(0, forKey: "health_bucket")
      sharedDefaults?.set(Date().timeIntervalSince1970, forKey: "health_monitoring_started_at")
      sharedDefaults?.synchronize()

      do {
        try center.startMonitoring(.healthMonitoring, during: schedule, events: events)
        sharedDefaults?.set(true, forKey: "monitoring_active")
        resolve(["monitoring": true, "goalSeconds": goalSec, "buckets": fractions.count])
      } catch {
        reject("MONITOR_ERROR", "Failed to start health monitoring: \(error.localizedDescription)", error)
      }
      #else
      reject("UNAVAILABLE", "DeviceActivity framework not available", nil)
      #endif
    } else {
      reject("UNAVAILABLE", "Requires iOS 16.0+", nil)
    }
  }

  /// Read the current health signal: which bucket (0-7), when the most
  /// recent threshold fired, and goal config so JS can compute sun%.
  @objc func getHealthSignal(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    sharedDefaults?.synchronize()
    let bucket = sharedDefaults?.integer(forKey: "health_bucket") ?? 0
    let lastThreshold = sharedDefaults?.double(forKey: "last_health_threshold_at") ?? 0
    let goal = sharedDefaults?.integer(forKey: "daily_goal_seconds") ?? 9000
    let active = sharedDefaults?.bool(forKey: "monitoring_active") ?? false
    resolve([
      "bucket": bucket,
      "lastThresholdAt": lastThreshold,
      "goalSeconds": goal,
      "monitoringActive": active,
      "totalBuckets": 7
    ])
  }

  /// Diagnostic: returns all relevant shared state so the UI can show a
  /// debug panel. Useful for figuring out whether the extension is firing.
  /// Cross-checks UserDefaults writes against file-based writes to isolate
  /// whether the extension has the app-group entitlement at runtime.
  @objc func getDebugState(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    // Force re-read: other processes (our extensions) may have written
    // since this process last read the backing file.
    sharedDefaults?.synchronize()

    let reportViewCreatedAt = sharedDefaults?.double(forKey: "report_view_created_at") ?? 0
    let reportViewAttachedAt = sharedDefaults?.double(forKey: "report_view_attached_at") ?? 0
    let periodReportViewCreatedAt = sharedDefaults?.double(forKey: "period_report_view_created_at") ?? 0
    let periodReportViewAttachedAt = sharedDefaults?.double(forKey: "period_report_view_attached_at") ?? 0
    let makeConfigCalledAt = sharedDefaults?.double(forKey: "make_config_called_at") ?? 0
    // Deeper instrumentation: did the extension PROCESS even start?
    // (ext_process_started_at is written inside the @main struct's init()
    // — if this is 0, iOS isn't launching the extension binary at all,
    // which is a stale FamilyControls binding / signing / provisioning
    // problem. If it IS non-zero but makeConfigCalledAt is 0, iOS loaded
    // the binary but didn't ask it for data.)
    let extProcessStartedAt = sharedDefaults?.double(forKey: "ext_process_started_at") ?? 0
    let lastUsageUpdate = sharedDefaults?.double(forKey: "last_usage_update") ?? 0
    let todayTotalSeconds = sharedDefaults?.double(forKey: "today_total_seconds") ?? 0
    let monitoringActive = sharedDefaults?.bool(forKey: "monitoring_active") ?? false
    let blockedAppsCount = sharedDefaults?.integer(forKey: "blocked_apps_count") ?? 0
    // Fix A/B instrumentation
    let makeconfigProofStatus = sharedDefaults?.string(forKey: "makeconfig_proof_status") ?? ""
    let lastReadSource = sharedDefaults?.string(forKey: "last_read_source") ?? ""
    let lastReadAt = sharedDefaults?.double(forKey: "last_read_at") ?? 0

    // Cross-check: does the main app itself have container access?
    // And did the extension actually write the marker file?
    var mainHasContainer = false
    var extensionFileExists = false
    var extensionFileContent = ""
    var fileBackupTotalSeconds: Double = 0
    var fileBackupLastUpdate: Double = 0
    var proofFileExists = false

    if let containerURL = FileManager.default.containerURL(
      forSecurityApplicationGroupIdentifier: "group.com.safee.TouchGrass"
    ) {
      mainHasContainer = true

      // Check BOTH markers — one written from makeConfiguration, one from view.onAppear
      let mcURL = containerURL.appendingPathComponent("extension_marker.txt")
      let viewURL = containerURL.appendingPathComponent("view_marker.txt")
      if let content = try? String(contentsOf: mcURL, encoding: .utf8) {
        extensionFileExists = true
        extensionFileContent = "mc: " + content
      }
      if let content = try? String(contentsOf: viewURL, encoding: .utf8) {
        extensionFileExists = true
        extensionFileContent += (extensionFileContent.isEmpty ? "" : " | ") + "view: " + content
      }

      // Proof marker: existence proves extension has container access at runtime
      let proofURL = containerURL.appendingPathComponent("makeconfig_proof.txt")
      if FileManager.default.fileExists(atPath: proofURL.path) {
        proofFileExists = true
      }

      let dataURL = containerURL.appendingPathComponent("usage_data.json")
      if let fileData = try? Data(contentsOf: dataURL),
         let json = try? JSONSerialization.jsonObject(with: fileData) as? [String: Any] {
        fileBackupTotalSeconds = json["totalSeconds"] as? Double ?? 0
        fileBackupLastUpdate = json["lastUpdate"] as? Double ?? 0
      }
    }

    var authStatus = "unavailable"
    if #available(iOS 16.0, *) {
      #if canImport(FamilyControls)
      switch AuthorizationCenter.shared.authorizationStatus {
      case .notDetermined: authStatus = "not_determined"
      case .denied: authStatus = "denied"
      case .approved: authStatus = "approved"
      @unknown default: authStatus = "unknown"
      }
      #endif
    }

    resolve([
      "reportViewCreatedAt": reportViewCreatedAt,
      "reportViewAttachedAt": reportViewAttachedAt,
      "periodReportViewCreatedAt": periodReportViewCreatedAt,
      "periodReportViewAttachedAt": periodReportViewAttachedAt,
      "extProcessStartedAt": extProcessStartedAt,
      "makeConfigCalledAt": makeConfigCalledAt,
      "lastUsageUpdate": lastUsageUpdate,
      "todayTotalSeconds": todayTotalSeconds,
      "monitoringActive": monitoringActive,
      "blockedAppsCount": blockedAppsCount,
      "authStatus": authStatus,
      "appGroup": "group.com.safee.TouchGrass",
      "mainHasContainer": mainHasContainer,
      "extensionFileExists": extensionFileExists,
      "extensionFileContent": extensionFileContent,
      "fileBackupTotalSeconds": fileBackupTotalSeconds,
      "fileBackupLastUpdate": fileBackupLastUpdate,
      "makeconfigProofStatus": makeconfigProofStatus,
      "proofFileExists": proofFileExists,
      "lastReadSource": lastReadSource,
      "lastReadAt": lastReadAt
    ])
  }
}

// MARK: - Shared Data Models

/// Codable struct for per-app usage data, shared between main app and extensions
struct AppUsageData: Codable {
  let name: String
  let bundleId: String
  let durationSeconds: Double
  let category: String
  let pickups: Int
}

// MARK: - DeviceActivity Extensions

#if canImport(DeviceActivity)
@available(iOS 15.0, *)
extension DeviceActivityName {
  // Used by startTimeLimitMonitoring (legacy hard-cap shield flow).
  static let dailyActivity = DeviceActivityName("touchgrass_daily")
  // Used by startHealthMonitoring. Separate name so health-bucket events
  // and time-limit events coexist — startMonitoring(name:) replaces all
  // events under the same name, so sharing would make the two features
  // stomp each other.
  static let healthMonitoring = DeviceActivityName("touchgrass_health")
}
#endif

// MARK: - SwiftUI App Picker

#if canImport(FamilyControls)
@available(iOS 16.0, *)
class AppPickerModel: ObservableObject {
  @Published var selection = FamilyActivitySelection()
}

@available(iOS 16.0, *)
struct AppPickerView: View {
  @ObservedObject var model: AppPickerModel
  var onDone: (FamilyActivitySelection) -> Void

  var body: some View {
    NavigationView {
      VStack(spacing: 0) {
        // Prominent guidance banner — Apple's FamilyActivityPicker has
        // a headerText parameter on iOS 17.4+ but it's small and easy
        // to miss. We show our own banner above the picker so users
        // understand that tapping a CATEGORY tile (vs. drilling into
        // it and picking one app) is the fast path to full-phone
        // tracking. Without this, users pick "Instagram" and nothing
        // else, which caps the Monitor-bucket signal at that one app's
        // usage — health score stays high even when the phone is at
        // 9h+ of total screen time.
        VStack(alignment: .leading, spacing: 6) {
          Text("Tap every category tile")
            .font(.system(size: 15, weight: .semibold))
            .foregroundColor(.primary)
          Text("For accurate tracking, select every category (Social, Games, Entertainment, …). Tapping a category tile includes ALL apps in that category — no need to drill in.")
            .font(.system(size: 13))
            .foregroundColor(.secondary)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(.horizontal, 16)
        .padding(.vertical, 12)
        .background(Color(UIColor.secondarySystemBackground))

        FamilyActivityPicker(selection: $model.selection)
      }
      .navigationTitle("Track Your Apps")
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .navigationBarTrailing) {
          Button("Done") {
            onDone(model.selection)
          }
          .fontWeight(.semibold)
        }
        ToolbarItem(placement: .navigationBarLeading) {
          Button("Cancel") {
            // Dismiss without saving — find the root VC
            if let scene = UIApplication.shared.connectedScenes.first as? UIWindowScene,
               let root = scene.keyWindow?.rootViewController {
              root.dismiss(animated: true)
            }
          }
        }
      }
    }
  }
}
#endif

// MARK: - Usage Report Modal
//
// Full-screen modal that hosts a DeviceActivityReport SwiftUI view.
// Rendering it at real on-screen size is what actually triggers the
// DeviceActivityReportExtension to fire and populate shared UserDefaults.
// A small delay after present() is applied to give iOS time to spin the
// extension up; then the user taps "Done" to dismiss (or waits for auto-dismiss).

#if canImport(DeviceActivity) && canImport(FamilyControls)
@available(iOS 16.0, *)
struct UsageReportModal: View {
  let filter: DeviceActivityFilter
  let onDone: () -> Void

  @State private var secondsRemaining: Int = 10
  @State private var hasFinished: Bool = false

  var body: some View {
    NavigationView {
      VStack(spacing: 12) {
        Text("Fetching your Screen Time data…")
          .font(.headline)
          .padding(.top, 8)

        // The actual DeviceActivityReport view. Rendering it here
        // triggers the extension's makeConfiguration() which writes
        // today_total_seconds and today_app_usages to shared UserDefaults.
        // We give it a generous frame so iOS is forced to actually
        // render it (tiny/zero-size views get culled and the extension
        // never fires).
        DeviceActivityReport(.totalActivity, filter: filter)
          .frame(maxWidth: .infinity, maxHeight: .infinity)
          .padding(.horizontal, 16)

        Text("Auto-closes in \(secondsRemaining)s")
          .font(.caption)
          .foregroundColor(.secondary)
          .padding(.bottom, 12)
      }
      .navigationTitle("Screen Time")
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .navigationBarTrailing) {
          Button("Done") { finish() }.fontWeight(.semibold)
        }
      }
      .task {
        // Use async Task.sleep for a reliable countdown — the old
        // Timer.scheduledTimer pattern fires inconsistently in SwiftUI
        // and can cause premature dismissal.
        while secondsRemaining > 0 && !hasFinished {
          try? await Task.sleep(nanoseconds: 1_000_000_000)
          if !hasFinished {
            secondsRemaining -= 1
          }
        }
        if !hasFinished {
          finish()
        }
      }
    }
  }

  private func finish() {
    guard !hasFinished else { return }
    hasFinished = true
    onDone()
  }
}
#endif
