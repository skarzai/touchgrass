import Foundation
import React
import ActivityKit

// ActivityAttributes for the Zen focus session Live Activity.
//
// IMPORTANT: This struct's name AND member layout must EXACTLY match the
// copy that ships with the Widget Extension target (see
// `FocusActivityAttributes.swift` in the staging folder). ActivityKit
// matches activities to widgets by ObjC type name — if the names drift,
// `Activity.request(...)` succeeds but the lock-screen view stays blank
// because no widget is registered for the unknown attribute type.
//
// We intentionally store `endsAt` as an absolute Date instead of pushing
// remaining-seconds updates, so the SwiftUI side can use
// `Text(timerInterval:)` and tick the countdown locally on the watchOS
// process — zero JS work, zero update budget burned. We only push a new
// ContentState when the phase actually changes (focus→break, break→focus,
// or final completion).
@available(iOS 16.2, *)
public struct FocusActivityAttributes: ActivityAttributes {
  public typealias FocusActivityState = ContentState

  public struct ContentState: Codable, Hashable {
    public var phase: String          // "focus" | "break" | "done"
    public var phaseStartedAt: Date   // for elapsed display if needed
    public var endsAt: Date           // SwiftUI ticks toward this with Text(timerInterval:)
    public var pomodoroRound: Int     // 1-based current round
    public var totalPomodoroRounds: Int  // 1 for plain focus, N for pomodoro
    public var mode: String           // "focus" | "pomodoro"

    public init(phase: String, phaseStartedAt: Date, endsAt: Date,
                pomodoroRound: Int, totalPomodoroRounds: Int, mode: String) {
      self.phase = phase
      self.phaseStartedAt = phaseStartedAt
      self.endsAt = endsAt
      self.pomodoroRound = pomodoroRound
      self.totalPomodoroRounds = totalPomodoroRounds
      self.mode = mode
    }
  }

  // Static metadata that doesn't change for the life of the activity.
  public var sessionStartedAt: Date

  public init(sessionStartedAt: Date) {
    self.sessionStartedAt = sessionStartedAt
  }
}

// React Native bridge for starting/updating/ending the Live Activity.
//
// JS lifecycle is straightforward:
//   start(...)   — called when the user taps Start in Zen.
//   update(...)  — called when a phase ends and we transition (focus→break)
//                  OR when the user resumes after a break alert.
//   end()        — called when the user ends early or all rounds complete.
//
// All methods are no-ops on iOS < 16.1 (the @available guard ensures this
// compiles on older deployment targets without breaking the build).
@objc(LiveActivityManager)
class LiveActivityManager: NSObject {

  @objc static func requiresMainQueueSetup() -> Bool { false }

  // MARK: - Start

  @objc(startFocusActivity:resolver:rejecter:)
  func startFocusActivity(_ params: NSDictionary,
                          resolver resolve: @escaping RCTPromiseResolveBlock,
                          rejecter reject: @escaping RCTPromiseRejectBlock) {
    if #available(iOS 16.2, *) {
      // Bail cleanly if Live Activities aren't enabled at the system level
      // (user toggled them off in Settings → TouchGrass). JS can ignore
      // this — the in-app timer keeps working regardless.
      guard ActivityAuthorizationInfo().areActivitiesEnabled else {
        resolve(["started": false, "reason": "disabled"])
        return
      }

      // If an activity is somehow still running from a previous session
      // (app killed mid-session, etc.), end it before starting a new one
      // so we don't accumulate stale activities on the lock screen.
      Task { await endAllActivities() }

      let phase = params["phase"] as? String ?? "focus"
      let mode = params["mode"] as? String ?? "focus"
      let endsAtMs = params["endsAtMs"] as? Double ?? 0
      let phaseStartedAtMs = params["phaseStartedAtMs"] as? Double ?? Date().timeIntervalSince1970 * 1000
      let pomodoroRound = params["pomodoroRound"] as? Int ?? 1
      let totalPomodoroRounds = params["totalPomodoroRounds"] as? Int ?? 1

      let endsAt = Date(timeIntervalSince1970: endsAtMs / 1000)
      let phaseStartedAt = Date(timeIntervalSince1970: phaseStartedAtMs / 1000)

      let attributes = FocusActivityAttributes(sessionStartedAt: phaseStartedAt)
      let state = FocusActivityAttributes.ContentState(
        phase: phase,
        phaseStartedAt: phaseStartedAt,
        endsAt: endsAt,
        pomodoroRound: pomodoroRound,
        totalPomodoroRounds: totalPomodoroRounds,
        mode: mode
      )

      do {
        let content = ActivityContent(state: state, staleDate: endsAt.addingTimeInterval(60 * 5))
        let activity = try Activity.request(
          attributes: attributes,
          content: content,
          pushType: nil  // local-only; we drive updates from in-process
        )
        resolve(["started": true, "id": activity.id])
      } catch {
        reject("LIVE_ACTIVITY_START_FAILED", error.localizedDescription, error)
      }
    } else {
      resolve(["started": false, "reason": "unsupported"])
    }
  }

  // MARK: - Update

  @objc(updateFocusActivity:resolver:rejecter:)
  func updateFocusActivity(_ params: NSDictionary,
                           resolver resolve: @escaping RCTPromiseResolveBlock,
                           rejecter reject: @escaping RCTPromiseRejectBlock) {
    if #available(iOS 16.2, *) {
      Task {
        guard let activity = Activity<FocusActivityAttributes>.activities.first else {
          resolve(["updated": false, "reason": "no_active"])
          return
        }
        let phase = params["phase"] as? String ?? activity.content.state.phase
        let mode = params["mode"] as? String ?? activity.content.state.mode
        let endsAtMs = params["endsAtMs"] as? Double
          ?? activity.content.state.endsAt.timeIntervalSince1970 * 1000
        let phaseStartedAtMs = params["phaseStartedAtMs"] as? Double
          ?? activity.content.state.phaseStartedAt.timeIntervalSince1970 * 1000
        let pomodoroRound = params["pomodoroRound"] as? Int ?? activity.content.state.pomodoroRound
        let totalPomodoroRounds = params["totalPomodoroRounds"] as? Int
          ?? activity.content.state.totalPomodoroRounds

        let endsAt = Date(timeIntervalSince1970: endsAtMs / 1000)
        let phaseStartedAt = Date(timeIntervalSince1970: phaseStartedAtMs / 1000)

        let newState = FocusActivityAttributes.ContentState(
          phase: phase,
          phaseStartedAt: phaseStartedAt,
          endsAt: endsAt,
          pomodoroRound: pomodoroRound,
          totalPomodoroRounds: totalPomodoroRounds,
          mode: mode
        )
        let content = ActivityContent(state: newState, staleDate: endsAt.addingTimeInterval(60 * 5))
        await activity.update(content)
        resolve(["updated": true])
      }
    } else {
      resolve(["updated": false, "reason": "unsupported"])
    }
  }

  // MARK: - End

  @objc(endFocusActivity:rejecter:)
  func endFocusActivity(_ resolve: @escaping RCTPromiseResolveBlock,
                        rejecter reject: @escaping RCTPromiseRejectBlock) {
    if #available(iOS 16.2, *) {
      Task {
        await endAllActivities()
        resolve(["ended": true])
      }
    } else {
      resolve(["ended": false, "reason": "unsupported"])
    }
  }

  // MARK: - Helpers

  @available(iOS 16.2, *)
  private func endAllActivities() async {
    for activity in Activity<FocusActivityAttributes>.activities {
      // .immediate dismissal removes the activity from the lock screen
      // right away — we don't want a "session over" pill lingering for
      // the default 4-hour grace window.
      await activity.end(nil, dismissalPolicy: .immediate)
    }
  }

  // MARK: - Status

  @objc(areActivitiesEnabled:rejecter:)
  func areActivitiesEnabled(_ resolve: @escaping RCTPromiseResolveBlock,
                            rejecter reject: @escaping RCTPromiseRejectBlock) {
    if #available(iOS 16.2, *) {
      resolve(ActivityAuthorizationInfo().areActivitiesEnabled)
    } else {
      resolve(false)
    }
  }
}
