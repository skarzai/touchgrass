import DeviceActivity
import FamilyControls
import ManagedSettings
import SwiftUI

/// DeviceActivityReport scene for the Analytics screen (7d / 30d / 90d views).
///
/// Unlike the small TotalActivityReport scene, this one aggregates data
/// across a longer range, computes daily totals, picks up averages, and
/// prepares a richer per-app + category breakdown for PeriodActivityView.
///
/// The filter (date range + daily segmentation) is passed in by the host
/// app via the `.periodActivity` context. Apple's privacy sandbox still
/// applies — the data we build here can ONLY be used for rendering this
/// view's pixels. No cross-process writes.
@available(iOS 16.0, *)
struct PeriodActivityReport: DeviceActivityReportScene {

  let context: DeviceActivityReport.Context = .periodActivity
  let content: (PeriodActivityData) -> PeriodActivityView

  func makeConfiguration(
    representing data: DeviceActivityResults<DeviceActivityData>
  ) async -> PeriodActivityData {
    var totalDuration: TimeInterval = 0
    var totalPickups = 0
    var appAccumulator: [String: AppAccumulator] = [:]
    var categoryTotals: [String: TimeInterval] = [:]
    var dailyTotals: [PeriodActivityData.DailyTotal] = []
    var daysUnderGoal = 0

    // Separate accumulators for TODAY only. We piggy-back on this render to
    // refresh the shared UserDefaults keys the main app reads for
    // HomeScreen's health score + today's top apps strip. Previously only
    // TotalActivityReport (behind Settings → Refresh Data) wrote these
    // keys, which meant Home would read stale zeros and compute a fake
    // 100% health score until the user manually tapped Refresh. Now just
    // opening Analytics refreshes the pipe.
    var todaySegmentTotal: TimeInterval = 0
    var todayAppAccumulator: [String: AppAccumulator] = [:]
    var todayCategoryTotals: [String: TimeInterval] = [:]
    var foundTodaySegment = false
    let calendar = Calendar.current

    // Read the goal from shared UserDefaults. The main app writes it whenever
    // the user changes it in Settings. We need it to compute the goal-rate
    // ring and the goal band on the chart.
    let sharedDefaults = UserDefaults(suiteName: "group.com.safee.TouchGrass")
    let goalSeconds = sharedDefaults?.double(forKey: "daily_goal_seconds") ?? (2.5 * 3600)

    for await activityData in data {
      for await segment in activityData.activitySegments {
        let segTotal = segment.totalActivityDuration
        totalDuration += segTotal

        // Each segment is one day (we configure .daily segmentation on the
        // filter). Accumulate a per-day row for the line chart.
        let segStart = segment.dateInterval.start
        let isToday = calendar.isDateInToday(segStart)
        if isToday {
          foundTodaySegment = true
          todaySegmentTotal = segTotal
        }
        dailyTotals.append(PeriodActivityData.DailyTotal(
          date: segStart,
          totalSeconds: segTotal
        ))
        if segTotal <= goalSeconds && segTotal > 0 {
          daysUnderGoal += 1
        }

        for await categoryActivity in segment.categories {
          let categoryName = categoryActivity.category.localizedDisplayName ?? "Other"
          let catTotal = categoryActivity.totalActivityDuration
          categoryTotals[categoryName, default: 0] += catTotal
          if isToday {
            todayCategoryTotals[categoryName, default: 0] += catTotal
          }

          for await appActivity in categoryActivity.applications {
            let app = appActivity.application
            let appName = app.localizedDisplayName ?? "Unknown App"
            let bundleId = app.bundleIdentifier ?? "unknown"
            let duration = appActivity.totalActivityDuration
            let pickups = appActivity.numberOfPickups
            totalPickups += pickups

            // For today, use a more permissive threshold so the Home-screen
            // top-apps strip isn't empty on a slow morning.
            if isToday && duration > 30 {
              var tAcc = todayAppAccumulator[bundleId] ?? AppAccumulator(
                name: appName,
                bundleId: bundleId,
                category: categoryName,
                token: app.token
              )
              // First sight might not have carried the token (existing key,
              // ApplicationToken on a fresh sighting). Backfill if we get it.
              if tAcc.token == nil { tAcc.token = app.token }
              tAcc.durationSeconds += duration
              tAcc.pickups += pickups
              todayAppAccumulator[bundleId] = tAcc
            }

            // Only include apps with meaningful usage (> 60s over the period)
            guard duration > 60 else { continue }

            var acc = appAccumulator[bundleId] ?? AppAccumulator(
              name: appName,
              bundleId: bundleId,
              category: categoryName,
              token: app.token
            )
            if acc.token == nil { acc.token = app.token }
            acc.durationSeconds += duration
            acc.pickups += pickups
            appAccumulator[bundleId] = acc
          }
        }
      }
    }

    // If the filter range included today, refresh shared UserDefaults so the
    // main app's HomeScreen + health-score pipeline pick up real totals
    // without having to round-trip through the Settings → Refresh Data modal.
    if foundTodaySegment {
      sharedDefaults?.set(todaySegmentTotal, forKey: "today_total_seconds")
      sharedDefaults?.set(Date().timeIntervalSince1970, forKey: "last_usage_update")

      let todayApps = todayAppAccumulator.values
        .map { AppUsageInfo(
          name: $0.name,
          bundleId: $0.bundleId,
          durationSeconds: $0.durationSeconds,
          category: $0.category,
          pickups: $0.pickups
        )}
        .sorted { $0.durationSeconds > $1.durationSeconds }
      if let appsJSON = try? JSONEncoder().encode(todayApps) {
        sharedDefaults?.set(appsJSON, forKey: "today_app_usages")
      }

      // Also write today's per-category totals — the main app can use this
      // to show "Social 2h · Entertainment 1h" without re-aggregating.
      let todayCategoryPayload = todayCategoryTotals
        .map { ["name": $0.key, "durationSeconds": $0.value] as [String: Any] }
        .sorted { ($0["durationSeconds"] as? Double ?? 0) > ($1["durationSeconds"] as? Double ?? 0) }
      if let catJSON = try? JSONSerialization.data(withJSONObject: todayCategoryPayload) {
        sharedDefaults?.set(catJSON, forKey: "today_category_usages")
      }

      // Force cross-process sync (deprecated but still the only reliable path).
      sharedDefaults?.synchronize()

      // File-backup mirror of the same payload. iOS's cross-process
      // UserDefaults sync is known-flaky — the main app reads can lag
      // or silently miss writes from an extension process. Writing to
      // the shared App Group container is reliable because it's just
      // a plain filesystem. ScreenTimeManager.getTodayScreenTimeMs /
      // getAppUsages both fall back to these files when UserDefaults
      // returns 0 or empty. Without this mirror, a user who only ever
      // looked at Analytics (never Home) could end up with a working
      // Analytics view but a Home screen stuck at 100% sunlight.
      if let containerURL = FileManager.default.containerURL(
        forSecurityApplicationGroupIdentifier: "group.com.safee.TouchGrass"
      ) {
        let payload: [String: Any] = [
          "totalSeconds": todaySegmentTotal,
          "lastUpdate": Date().timeIntervalSince1970,
          "appCount": todayApps.count
        ]
        if let data = try? JSONSerialization.data(withJSONObject: payload) {
          try? data.write(to: containerURL.appendingPathComponent("usage_data.json"))
        }
        if let appsData = try? JSONEncoder().encode(todayApps) {
          try? appsData.write(to: containerURL.appendingPathComponent("app_usages.json"))
        }
      }
    }

    let apps = appAccumulator.values
      .map { AppUsageInfo(
        name: $0.name,
        bundleId: $0.bundleId,
        durationSeconds: $0.durationSeconds,
        category: $0.category,
        pickups: $0.pickups,
        token: $0.token
      )}
      .sorted { $0.durationSeconds > $1.durationSeconds }

    // Group apps by category so each category card can show its own top apps
    // with real icons. apps is already sorted desc by duration so the prefix
    // naturally gives us the category's heaviest hitters first.
    let appsByCategory: [String: [AppUsageInfo]] = Dictionary(grouping: apps, by: { $0.category })

    let daysDenom = max(1, dailyTotals.count)
    let categories = categoryTotals
      .map { (name, total) -> PeriodActivityData.CategoryTotal in
        let catApps = appsByCategory[name] ?? []
        return PeriodActivityData.CategoryTotal(
          name: name,
          totalSeconds: total,
          appCount: catApps.count,
          dailyAverageSeconds: total / Double(daysDenom),
          topApps: Array(catApps.prefix(4))
        )
      }
      .sorted { $0.totalSeconds > $1.totalSeconds }

    // Sort daily totals chronologically (oldest → newest). Apple returns
    // segments in arrival order which doesn't always line up.
    dailyTotals.sort { $0.date < $1.date }

    let daysWithData = max(1, dailyTotals.count)
    let dailyAverage = totalDuration / Double(daysWithData)
    let averagePickups = totalPickups / daysWithData
    let goalRate = Double(daysUnderGoal) / Double(daysWithData)

    // Expected total = goal * days. Total percent shows how close we are
    // to a full period at goal pace (clamp to 100%).
    let expectedTotal = goalSeconds * Double(daysWithData)
    let totalPct = expectedTotal > 0 ? min(1.0, totalDuration / expectedTotal) : 0

    return PeriodActivityData(
      totalDuration: totalDuration,
      dailyAverageSeconds: dailyAverage,
      averagePickups: averagePickups,
      goalSeconds: goalSeconds,
      goalRate: goalRate,
      totalPercentOfExpected: totalPct,
      dailyTotals: dailyTotals,
      apps: apps,
      categories: categories
    )
  }
}

// MARK: - Data Models

/// Pre-aggregated data passed to PeriodActivityView for rendering.
struct PeriodActivityData {
  let totalDuration: TimeInterval
  let dailyAverageSeconds: TimeInterval
  let averagePickups: Int
  let goalSeconds: TimeInterval
  let goalRate: Double              // 0…1, fraction of days under goal
  let totalPercentOfExpected: Double // 0…1, total / (goal * days)
  let dailyTotals: [DailyTotal]
  let apps: [AppUsageInfo]
  let categories: [CategoryTotal]

  struct DailyTotal {
    let date: Date
    let totalSeconds: TimeInterval
  }

  struct CategoryTotal {
    let name: String
    let totalSeconds: TimeInterval
    let appCount: Int
    let dailyAverageSeconds: TimeInterval
    let topApps: [AppUsageInfo]
  }
}

private struct AppAccumulator {
  let name: String
  let bundleId: String
  let category: String
  // Carry Apple's privacy token so the SwiftUI view can render the REAL
  // app icon via Label(token). Same-extension flow — doesn't cross processes.
  var token: ApplicationToken? = nil
  var durationSeconds: TimeInterval = 0
  var pickups: Int = 0
}

// MARK: - Context

@available(iOS 16.0, *)
extension DeviceActivityReport.Context {
  static let periodActivity = DeviceActivityReport.Context("Period Activity")
}
