import Foundation
import UIKit
import React

@objc(UsageTracker)
class UsageTracker: NSObject {

  private let defaults = UserDefaults(suiteName: "com.touchgrass.usagetracker")!
  private let dateFormatter: DateFormatter = {
    let df = DateFormatter()
    df.dateFormat = "yyyy-MM-dd"
    return df
  }()

  private var sessionStartTime: Date?

  override init() {
    super.init()

    // Start tracking this session
    sessionStartTime = Date()
    incrementSessionCount()

    // Listen for app lifecycle
    NotificationCenter.default.addObserver(
      self,
      selector: #selector(appDidBecomeActive),
      name: UIApplication.didBecomeActiveNotification,
      object: nil
    )
    NotificationCenter.default.addObserver(
      self,
      selector: #selector(appWillResignActive),
      name: UIApplication.willResignActiveNotification,
      object: nil
    )
  }

  deinit {
    NotificationCenter.default.removeObserver(self)
  }

  @objc static func requiresMainQueueSetup() -> Bool {
    return true
  }

  // MARK: - Lifecycle handlers

  @objc private func appDidBecomeActive() {
    sessionStartTime = Date()
    incrementSessionCount()
  }

  @objc private func appWillResignActive() {
    guard let start = sessionStartTime else { return }
    let elapsed = Date().timeIntervalSince(start)
    addUsageMs(Int(elapsed * 1000))
    sessionStartTime = nil
  }

  // MARK: - Storage helpers

  private func todayKey() -> String {
    return dateFormatter.string(from: Date())
  }

  private func usageKey(for date: String) -> String {
    return "usage_ms_\(date)"
  }

  private func sessionCountKey(for date: String) -> String {
    return "session_count_\(date)"
  }

  private func addUsageMs(_ ms: Int) {
    let key = usageKey(for: todayKey())
    let current = defaults.integer(forKey: key)
    defaults.set(current + ms, forKey: key)
  }

  private func incrementSessionCount() {
    let key = sessionCountKey(for: todayKey())
    let current = defaults.integer(forKey: key)
    defaults.set(current + 1, forKey: key)
  }

  // MARK: - React Native exports

  @objc func getTodayUsageMs(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    let key = usageKey(for: todayKey())
    var total = defaults.integer(forKey: key)

    // Add current ongoing session
    if let start = sessionStartTime {
      total += Int(Date().timeIntervalSince(start) * 1000)
    }

    resolve(total)
  }

  @objc func getSessionCount(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    let key = sessionCountKey(for: todayKey())
    resolve(defaults.integer(forKey: key))
  }

  @objc func getCurrentSessionMs(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    if let start = sessionStartTime {
      resolve(Int(Date().timeIntervalSince(start) * 1000))
    } else {
      resolve(0)
    }
  }

  @objc func getWeeklyUsage(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    var result: [[String: Any]] = []
    let calendar = Calendar.current

    for i in 0..<7 {
      guard let date = calendar.date(byAdding: .day, value: -i, to: Date()) else { continue }
      let dateStr = dateFormatter.string(from: date)
      let key = usageKey(for: dateStr)
      var usageMs = defaults.integer(forKey: key)

      // Add ongoing session for today
      if i == 0, let start = sessionStartTime {
        usageMs += Int(Date().timeIntervalSince(start) * 1000)
      }

      result.append([
        "date": dateStr,
        "usageMs": usageMs
      ])
    }

    resolve(result)
  }
}
