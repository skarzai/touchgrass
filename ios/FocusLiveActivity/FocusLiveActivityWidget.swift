// SwiftUI rendering for the Zen Live Activity.
//
// Two surfaces:
//   1. Lock screen banner (the big "tile" that drops in when phone is
//      locked or pulled out of pocket).
//   2. Dynamic Island (compact, expanded, minimal) on iPhone 14 Pro+.
//
// We use `Text(timerInterval:countsDown:)` so the countdown ticks LOCALLY
// in the widget process — no JS roundtrip, no ActivityKit update budget
// burned per second. We only push a state update when the phase
// transitions (focus→break, etc.).

import SwiftUI
import WidgetKit
import ActivityKit

@available(iOS 16.2, *)
struct FocusLiveActivityWidget: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: FocusActivityAttributes.self) { context in
      LockScreenView(state: context.state)
        .activityBackgroundTint(Color.black.opacity(0.85))
        .activitySystemActionForegroundColor(Color.white)
    } dynamicIsland: { context in
      DynamicIsland {
        // Expanded (long-press / when frontmost)
        DynamicIslandExpandedRegion(.leading) {
          PhaseEmoji(phase: context.state.phase)
            .font(.title2)
        }
        DynamicIslandExpandedRegion(.trailing) {
          // Self-ticking countdown; no JS work needed.
          Text(timerInterval: Date()...context.state.endsAt, countsDown: true)
            .monospacedDigit()
            .font(.title2.weight(.bold))
            .foregroundColor(tintFor(phase: context.state.phase))
            .frame(maxWidth: 80)
        }
        DynamicIslandExpandedRegion(.center) {
          VStack(alignment: .leading, spacing: 2) {
            Text(headlineFor(state: context.state))
              .font(.subheadline.weight(.semibold))
            if context.state.mode == "pomodoro" {
              Text("Round \(context.state.pomodoroRound)/\(context.state.totalPomodoroRounds)")
                .font(.caption)
                .foregroundColor(.secondary)
            }
          }
        }
        DynamicIslandExpandedRegion(.bottom) {
          Text("TouchGrass — keep going 🌱")
            .font(.caption2)
            .foregroundColor(.secondary)
        }
      } compactLeading: {
        PhaseEmoji(phase: context.state.phase)
      } compactTrailing: {
        Text(timerInterval: Date()...context.state.endsAt, countsDown: true)
          .monospacedDigit()
          .frame(maxWidth: 50)
          .foregroundColor(tintFor(phase: context.state.phase))
      } minimal: {
        PhaseEmoji(phase: context.state.phase)
      }
    }
  }
}

// MARK: - Lock screen tile

@available(iOS 16.2, *)
struct LockScreenView: View {
  let state: FocusActivityAttributes.ContentState

  var body: some View {
    HStack(spacing: 16) {
      // Phase glyph
      ZStack {
        Circle()
          .fill(tintFor(phase: state.phase).opacity(0.18))
          .frame(width: 56, height: 56)
        Text(emojiFor(phase: state.phase))
          .font(.system(size: 30))
      }

      VStack(alignment: .leading, spacing: 4) {
        Text(headlineFor(state: state))
          .font(.headline)
          .foregroundColor(.white)
        if state.mode == "pomodoro" {
          Text("Round \(state.pomodoroRound) of \(state.totalPomodoroRounds)")
            .font(.caption)
            .foregroundColor(.white.opacity(0.7))
        } else {
          Text("Stay locked in 🌱")
            .font(.caption)
            .foregroundColor(.white.opacity(0.7))
        }
      }

      Spacer()

      // Countdown — ticks locally, no JS push needed.
      Text(timerInterval: Date()...state.endsAt, countsDown: true)
        .monospacedDigit()
        .font(.system(size: 28, weight: .bold, design: .rounded))
        .foregroundColor(tintFor(phase: state.phase))
        .frame(minWidth: 90, alignment: .trailing)
    }
    .padding(.horizontal, 16)
    .padding(.vertical, 14)
  }
}

// MARK: - Helpers

@available(iOS 16.2, *)
struct PhaseEmoji: View {
  let phase: String
  var body: some View {
    Text(emojiFor(phase: phase))
  }
}

@available(iOS 16.2, *)
func emojiFor(phase: String) -> String {
  switch phase {
  case "break": return "☕️"
  case "done":  return "✅"
  default:      return "🌱"
  }
}

@available(iOS 16.2, *)
func tintFor(phase: String) -> Color {
  switch phase {
  case "break": return Color(red: 1.0, green: 0.78, blue: 0.36) // amber
  case "done":  return Color.gray
  default:      return Color(red: 0.35, green: 0.94, blue: 0.70) // grass green
  }
}

@available(iOS 16.2, *)
func headlineFor(state: FocusActivityAttributes.ContentState) -> String {
  switch state.phase {
  case "break": return "Break time"
  case "done":  return "Session complete"
  default:      return state.mode == "pomodoro" ? "Pomodoro focus" : "Zen focus"
  }
}
