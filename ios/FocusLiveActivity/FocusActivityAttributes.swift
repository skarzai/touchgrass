// MUST be byte-identical to the copy in the main app's
// LiveActivityManager.swift. ActivityKit matches activities to widgets by
// the ObjC type name of the ActivityAttributes struct, so renaming or
// re-namespacing this in only one place will silently break the
// lock-screen rendering (Activity.request succeeds, but iOS finds no
// matching Widget for the type and shows a blank pill).
//
// Both files declare the SAME public type. Compile-wise we're fine
// because each target gets its own module — they don't collide.

import Foundation
import ActivityKit

@available(iOS 16.2, *)
public struct FocusActivityAttributes: ActivityAttributes {
  public typealias FocusActivityState = ContentState

  public struct ContentState: Codable, Hashable {
    public var phase: String
    public var phaseStartedAt: Date
    public var endsAt: Date
    public var pomodoroRound: Int
    public var totalPomodoroRounds: Int
    public var mode: String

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

  public var sessionStartedAt: Date

  public init(sessionStartedAt: Date) {
    self.sessionStartedAt = sessionStartedAt
  }
}
