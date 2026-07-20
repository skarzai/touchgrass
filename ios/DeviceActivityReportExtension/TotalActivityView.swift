import SwiftUI

/// SwiftUI view rendered by the DeviceActivityReport extension.
/// Runs inside the extension process. Apple composites this view's
/// rendered pixels into the host app's UI — this is our PRIMARY way of
/// surfacing real Screen Time data, since the extension sandbox forbids
/// writing to any cross-process storage.
@available(iOS 16.0, *)
struct TotalActivityView: View {
  let report: ActivityReport

  var body: some View {
    VStack(spacing: 4) {
      if report.totalDuration > 0 {
        HStack(alignment: .firstTextBaseline, spacing: 6) {
          Text(formatDuration(report.totalDuration))
            .font(.system(size: 28, weight: .bold, design: .rounded))
            .foregroundColor(Color(red: 0.2, green: 0.55, blue: 0.35))

          Text("today")
            .font(.system(size: 14, weight: .medium))
            .foregroundColor(.secondary)
        }

        Text("\(report.apps.count) apps tracked")
          .font(.system(size: 12, weight: .medium))
          .foregroundColor(.secondary)
      } else {
        ProgressView()
          .scaleEffect(0.8)
        Text("Loading Screen Time…")
          .font(.system(size: 12))
          .foregroundColor(.secondary)
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity)
  }

  private func formatDuration(_ seconds: TimeInterval) -> String {
    let hours = Int(seconds) / 3600
    let minutes = (Int(seconds) % 3600) / 60
    if hours > 0 {
      return "\(hours)h \(minutes)m"
    }
    return "\(minutes)m"
  }
}
