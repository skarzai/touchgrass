import FamilyControls
import ManagedSettings
import SwiftUI

/// Full-screen analytics view rendered by the DeviceActivityReport extension.
/// This is the meat of the Analytics tab — daily chart, ring stats, top apps,
/// and category breakdown, all drawn from Apple's real Screen Time data.
///
/// Lives in the extension sandbox. Main app gets the rendered pixels via
/// DeviceActivityReport composition. Raw numbers are NOT available to JS —
/// this view is the only way the user ever sees them.
@available(iOS 16.0, *)
struct PeriodActivityView: View {
  let report: PeriodActivityData

  // Palette — picked to roughly match the app's peach/green/cream look.
  // Keep these self-contained since the extension bundle can't import the
  // app's theme module.
  private let accentGreen = Color(red: 0.20, green: 0.55, blue: 0.35)
  private let accentRed = Color(red: 0.95, green: 0.44, blue: 0.44)
  private let accentBlue = Color(red: 0.23, green: 0.51, blue: 0.96)
  private let accentPurple = Color(red: 0.65, green: 0.55, blue: 0.98)
  private let accentAmber = Color(red: 0.96, green: 0.62, blue: 0.04)
  private let dividerColor = Color.secondary.opacity(0.15)

  var body: some View {
    ScrollView {
      VStack(alignment: .leading, spacing: 18) {
        headline
        ringsRow
        if !report.dailyTotals.isEmpty {
          chartCard
        }
        if !report.apps.isEmpty {
          topAppsSection
        }
        if !report.categories.isEmpty {
          categoriesSection
        }
      }
      .padding(.horizontal, 16)
      .padding(.vertical, 12)
    }
    .background(Color.clear)
  }

  // MARK: - Sections

  private var headline: some View {
    VStack(alignment: .center, spacing: 4) {
      Text("Daily Average")
        .font(.system(size: 13, weight: .medium))
        .foregroundColor(.secondary)
      Text(formatDuration(report.dailyAverageSeconds))
        .font(.system(size: 44, weight: .ultraLight, design: .rounded))
        .foregroundColor(.primary)
        .tracking(-1)
    }
    .frame(maxWidth: .infinity)
    .padding(.top, 4)
  }

  private var ringsRow: some View {
    HStack(spacing: 24) {
      RingStat(
        value: "\(report.averagePickups)",
        label: "pickups/day",
        percent: min(1.0, Double(report.averagePickups) / 100.0),
        color: accentBlue
      )
      RingStat(
        value: "\(Int(report.goalRate * 100))%",
        label: "under goal",
        percent: report.goalRate,
        color: report.goalRate >= 0.5 ? accentGreen : accentRed,
        textColor: report.goalRate >= 0.5 ? accentGreen : accentRed
      )
      RingStat(
        value: formatDuration(report.totalDuration),
        label: "total",
        percent: report.totalPercentOfExpected,
        color: accentPurple
      )
    }
    .frame(maxWidth: .infinity)
  }

  private var chartCard: some View {
    VStack(alignment: .leading, spacing: 8) {
      DailyChart(
        data: report.dailyTotals,
        goalSeconds: report.goalSeconds,
        lineColor: accentRed,
        goalColor: accentGreen
      )
      .frame(height: 140)

      HStack(spacing: 16) {
        legendDot(color: accentRed, label: "Usage")
        legendDash(color: accentGreen, label: "Goal")
      }
      .frame(maxWidth: .infinity)
    }
    .padding(14)
    .background(
      RoundedRectangle(cornerRadius: 16)
        .fill(Color.primary.opacity(0.04))
    )
  }

  private var topAppsSection: some View {
    VStack(alignment: .leading, spacing: 8) {
      Text("TOP APPS")
        .font(.system(size: 11, weight: .bold))
        .tracking(1.2)
        .foregroundColor(.secondary)
        .padding(.leading, 4)

      let maxApp = report.apps.first?.durationSeconds ?? 1
      ForEach(report.apps.prefix(8), id: \.bundleId) { app in
        AppRow(
          app: app,
          widthFraction: maxApp > 0 ? app.durationSeconds / maxApp : 0,
          color: colorForCategory(app.category)
        )
      }
    }
  }

  private var categoriesSection: some View {
    VStack(alignment: .leading, spacing: 10) {
      Text("CATEGORIES")
        .font(.system(size: 11, weight: .bold))
        .tracking(1.2)
        .foregroundColor(.secondary)
        .padding(.leading, 4)

      ForEach(report.categories, id: \.name) { cat in
        CategoryDetailCard(
          category: cat,
          percentOfTotal: report.totalDuration > 0 ? cat.totalSeconds / report.totalDuration : 0,
          color: colorForCategory(cat.name),
          emoji: emojiForCategory(cat.name)
        )
      }
    }
  }

  // MARK: - Helpers

  private func legendDot(color: Color, label: String) -> some View {
    HStack(spacing: 4) {
      Circle().fill(color).frame(width: 6, height: 6)
      Text(label).font(.system(size: 10)).foregroundColor(.secondary)
    }
  }

  private func legendDash(color: Color, label: String) -> some View {
    HStack(spacing: 4) {
      Rectangle().fill(color).frame(width: 12, height: 2)
      Text(label).font(.system(size: 10)).foregroundColor(.secondary)
    }
  }

  private func colorForCategory(_ category: String) -> Color {
    switch category {
    case "Social": return Color(red: 0.93, green: 0.28, blue: 0.60)
    case "Entertainment": return accentPurple
    case "Communication": return accentBlue
    case "Productivity": return accentGreen
    case "Education": return accentAmber
    case "Games": return accentRed
    case "Health": return Color(red: 0.20, green: 0.83, blue: 0.60)
    case "Finance": return Color(red: 0.02, green: 0.71, blue: 0.83)
    case "Shopping": return Color(red: 0.98, green: 0.45, blue: 0.09)
    default: return Color.gray
    }
  }

  private func emojiForCategory(_ category: String) -> String {
    switch category {
    case "Social": return "\u{1F4AC}"
    case "Entertainment": return "\u{1F3AC}"
    case "Communication": return "\u{1F4F1}"
    case "Productivity": return "\u{26A1}"
    case "Education": return "\u{1F4DA}"
    case "Games": return "\u{1F3AE}"
    case "Health": return "\u{1F49A}"
    case "Finance": return "\u{1F4B0}"
    case "Shopping": return "\u{1F6CD}"
    default: return "\u{1F4E6}"
    }
  }

  private func formatDuration(_ seconds: TimeInterval) -> String {
    let hours = Int(seconds) / 3600
    let minutes = (Int(seconds) % 3600) / 60
    if hours > 0 { return "\(hours)h \(minutes)m" }
    return "\(minutes)m"
  }
}

// MARK: - Ring Stat

@available(iOS 16.0, *)
private struct RingStat: View {
  let value: String
  let label: String
  let percent: Double
  let color: Color
  var textColor: Color? = nil

  var body: some View {
    VStack(spacing: 6) {
      ZStack {
        Circle()
          .stroke(Color.secondary.opacity(0.15), lineWidth: 4)
        Circle()
          .trim(from: 0, to: max(0, min(1, percent)))
          .stroke(color, style: StrokeStyle(lineWidth: 4, lineCap: .round))
          .rotationEffect(.degrees(-90))
        Text(value)
          .font(.system(size: 12, weight: .bold))
          .foregroundColor(textColor ?? .primary)
          .minimumScaleFactor(0.6)
          .lineLimit(1)
          .padding(.horizontal, 4)
      }
      .frame(width: 60, height: 60)
      Text(label)
        .font(.system(size: 10, weight: .medium))
        .foregroundColor(.secondary)
    }
  }
}

// MARK: - Daily Chart

@available(iOS 16.0, *)
private struct DailyChart: View {
  let data: [PeriodActivityData.DailyTotal]
  let goalSeconds: Double
  let lineColor: Color
  let goalColor: Color

  var body: some View {
    GeometryReader { geo in
      let width = geo.size.width
      let height = geo.size.height
      let padTop: CGFloat = 8
      let padBottom: CGFloat = 20
      let padLeft: CGFloat = 32  // gutter for "Xh" Y-axis labels
      let graphH = height - padTop - padBottom
      let chartW = width - padLeft

      let values = data.map { $0.totalSeconds / 3600 }
      let goalHours = goalSeconds / 3600
      let maxVal = max(values.max() ?? 1, goalHours) * 1.15
      let safeMax = maxVal > 0 ? maxVal : 1

      let toY: (Double) -> CGFloat = { v in padTop + graphH * CGFloat(1 - v / safeMax) }
      let toX: (Int) -> CGFloat = { i in
        data.count <= 1
          ? padLeft + chartW / 2
          : padLeft + CGFloat(i) / CGFloat(data.count - 1) * chartW
      }
      let goalY = toY(goalHours)
      let baseline = padTop + graphH

      // Y-axis tick values — adaptive step so we get ~5 labels at any range.
      // Computed via a single map call (no while-loop) because we're inside
      // a ViewBuilder closure which doesn't accept control-flow statements.
      let tickStep: Double = safeMax <= 6 ? 1 : (safeMax <= 12 ? 2 : 4)
      let tickCount = max(0, Int((maxVal / tickStep).rounded(.down)))
      let ticks: [Double] = tickCount > 0
        ? (1...tickCount).map { Double($0) * tickStep }
        : []

      ZStack {
        // Hour gridlines (dashed, faint) + Y-axis labels. Drawn first so
        // everything else paints on top. Labels live in the left padLeft
        // gutter so they don't overlap chart content.
        ForEach(ticks, id: \.self) { tick in
          let y = toY(tick)
          Path { p in
            p.move(to: CGPoint(x: padLeft, y: y))
            p.addLine(to: CGPoint(x: width, y: y))
          }
          .stroke(
            Color.secondary.opacity(0.15),
            style: StrokeStyle(lineWidth: 1, dash: [3, 3])
          )
          Text("\(Int(tick))h")
            .font(.system(size: 9))
            .foregroundColor(.secondary)
            .position(x: padLeft / 2 + 4, y: y)
        }

        // Goal band
        Rectangle()
          .fill(goalColor.opacity(0.06))
          .frame(width: chartW, height: max(0, baseline - goalY))
          .position(x: padLeft + chartW / 2, y: goalY + (baseline - goalY) / 2)

        // Goal line
        Path { p in
          p.move(to: CGPoint(x: padLeft, y: goalY))
          p.addLine(to: CGPoint(x: width, y: goalY))
        }
        .stroke(
          goalColor.opacity(0.4),
          style: StrokeStyle(lineWidth: 1.5, lineCap: .round, dash: [5, 4])
        )

        // Line + points
        if data.count >= 2 {
          Path { p in
            let points = (0..<data.count).map { i in
              CGPoint(x: toX(i), y: toY(values[i]))
            }
            p.move(to: points[0])
            for i in 1..<points.count {
              let prev = points[i - 1]
              let curr = points[i]
              let cp1 = CGPoint(x: prev.x + (curr.x - prev.x) * 0.4, y: prev.y)
              let cp2 = CGPoint(x: curr.x - (curr.x - prev.x) * 0.4, y: curr.y)
              p.addCurve(to: curr, control1: cp1, control2: cp2)
            }
          }
          .stroke(lineColor, style: StrokeStyle(lineWidth: 2.5, lineCap: .round))
        }

        // Single-day case: render today's usage as a horizontal line
        // parallel to the dashed goal line. Two horizontal lines side by
        // side make "I'm above/below goal" visually obvious without any
        // bar or dot — just goal vs actual at a glance. Color flips to
        // red when over goal so the comparison reads immediately.
        if data.count == 1 {
          let val = values[0]
          let valY = toY(val)
          let overGoal = val > goalHours
          let actualColor = overGoal
            ? Color(red: 0.95, green: 0.45, blue: 0.45)
            : lineColor

          Path { p in
            p.move(to: CGPoint(x: padLeft, y: valY))
            p.addLine(to: CGPoint(x: width, y: valY))
          }
          .stroke(
            actualColor,
            style: StrokeStyle(lineWidth: 2.5, lineCap: .round)
          )
        }

        // Dots — only render when we have multiple data points (line chart).
        // For the single-day case the bar above is the data viz; a dot on
        // top of it adds clutter without adding info.
        if data.count >= 2 {
          ForEach(0..<data.count, id: \.self) { i in
            Circle()
              .fill(lineColor)
              .frame(width: 7, height: 7)
              .overlay(Circle().stroke(Color.primary.opacity(0.05), lineWidth: 2))
              .position(x: toX(i), y: toY(values[i]))
          }
        }

        // X-axis labels — first, middle, last (keeps it readable across 7/30/90d)
        ForEach(xLabelIndices(), id: \.self) { i in
          Text(shortLabel(for: data[i].date))
            .font(.system(size: 9))
            .foregroundColor(.secondary)
            .position(x: toX(i), y: baseline + 10)
        }
      }
    }
  }

  private func xLabelIndices() -> [Int] {
    let n = data.count
    if n <= 1 { return [0] }
    if n <= 4 { return Array(0..<n) }
    return [0, n / 2, n - 1]
  }

  private func shortLabel(for date: Date) -> String {
    let df = DateFormatter()
    df.dateFormat = "MMM d"
    return df.string(from: date)
  }
}

// MARK: - App Row

@available(iOS 16.0, *)
private struct AppRow: View {
  let app: AppUsageInfo
  let widthFraction: Double
  let color: Color

  var body: some View {
    HStack(spacing: 12) {
      // Use Apple's Label(ApplicationToken) to render the real app icon.
      // This is the ONLY sanctioned way — FamilyControls won't expose bundle
      // IDs/icon assets for arbitrary apps, but it WILL render the icon
      // given the privacy token. Falls back to the per-category emoji tile
      // when the token is missing (some system apps / edge cases).
      AppIconView(token: app.token, fallbackEmoji: emojiForCategory(app.category), color: color)
        .frame(width: 34, height: 34)

      VStack(alignment: .leading, spacing: 4) {
        Text(app.name)
          .font(.system(size: 14, weight: .semibold))
          .foregroundColor(.primary)
          .lineLimit(1)
        ZStack(alignment: .leading) {
          RoundedRectangle(cornerRadius: 2)
            .fill(Color.secondary.opacity(0.1))
            .frame(height: 3)
          GeometryReader { geo in
            RoundedRectangle(cornerRadius: 2)
              .fill(color)
              .frame(width: geo.size.width * max(0, min(1, widthFraction)), height: 3)
          }
          .frame(height: 3)
        }
      }

      VStack(alignment: .trailing, spacing: 2) {
        Text(formatDuration(app.durationSeconds))
          .font(.system(size: 14, weight: .bold))
          .foregroundColor(.primary)
        Text("\(app.pickups) opens")
          .font(.system(size: 10))
          .foregroundColor(.secondary)
      }
    }
    .padding(10)
    .background(
      RoundedRectangle(cornerRadius: 12)
        .fill(Color.primary.opacity(0.04))
    )
  }

  private func emojiForCategory(_ category: String) -> String {
    switch category {
    case "Social": return "\u{1F4AC}"
    case "Entertainment": return "\u{1F3AC}"
    case "Communication": return "\u{1F4F1}"
    case "Productivity": return "\u{26A1}"
    case "Education": return "\u{1F4DA}"
    case "Games": return "\u{1F3AE}"
    case "Health": return "\u{1F49A}"
    case "Finance": return "\u{1F4B0}"
    case "Shopping": return "\u{1F6CD}"
    default: return "\u{1F4E6}"
    }
  }

  private func formatDuration(_ seconds: TimeInterval) -> String {
    let hours = Int(seconds) / 3600
    let minutes = (Int(seconds) % 3600) / 60
    if hours > 0 { return "\(hours)h \(minutes)m" }
    return "\(minutes)m"
  }
}

// MARK: - App Icon View
//
// Wraps Apple's Label(ApplicationToken) with a clipped rounded rect so it
// looks like a home-screen icon tile. The label's Text component is stripped
// via .iconOnly — we show our own Text elsewhere (we already know the name).

@available(iOS 16.0, *)
private struct AppIconView: View {
  let token: ApplicationToken?
  let fallbackEmoji: String
  let color: Color

  var body: some View {
    ZStack {
      RoundedRectangle(cornerRadius: 8)
        .fill(color.opacity(0.15))
      if let token = token {
        Label(token)
          .labelStyle(.iconOnly)
          .scaledToFit()
          .padding(1)
      } else {
        Text(fallbackEmoji)
          .font(.system(size: 16))
      }
    }
    .clipShape(RoundedRectangle(cornerRadius: 8))
  }
}

// MARK: - Category Detail Card
//
// Richer per-category card replacing the flat progress-bar row. Shows:
//   - Category header with color dot, name, and % of total
//   - Stat strip: total, daily average, app count
//   - Proportional bar (category / total)
//   - Top apps WITHIN this category with their real Apple icons

@available(iOS 16.0, *)
private struct CategoryDetailCard: View {
  let category: PeriodActivityData.CategoryTotal
  let percentOfTotal: Double
  let color: Color
  let emoji: String

  var body: some View {
    VStack(alignment: .leading, spacing: 10) {
      // Header row
      HStack(spacing: 8) {
        ZStack {
          RoundedRectangle(cornerRadius: 8)
            .fill(color.opacity(0.18))
            .frame(width: 28, height: 28)
          Text(emoji).font(.system(size: 14))
        }
        Text(category.name)
          .font(.system(size: 14, weight: .bold))
          .foregroundColor(.primary)
        Spacer()
        Text("\(Int(percentOfTotal * 100))%")
          .font(.system(size: 13, weight: .bold))
          .foregroundColor(color)
      }

      // Stat strip
      HStack(spacing: 0) {
        statCell(
          value: formatDuration(category.totalSeconds),
          label: "total"
        )
        Divider().frame(height: 24)
        statCell(
          value: formatDuration(category.dailyAverageSeconds),
          label: "per day"
        )
        Divider().frame(height: 24)
        statCell(
          value: "\(category.appCount)",
          label: category.appCount == 1 ? "app" : "apps"
        )
      }

      // Proportional bar of total period time
      ZStack(alignment: .leading) {
        RoundedRectangle(cornerRadius: 2)
          .fill(Color.secondary.opacity(0.1))
          .frame(height: 3)
        GeometryReader { geo in
          RoundedRectangle(cornerRadius: 2)
            .fill(color)
            .frame(
              width: geo.size.width * max(0, min(1, percentOfTotal)),
              height: 3
            )
        }
        .frame(height: 3)
      }

      // Top apps in this category with real icons
      if !category.topApps.isEmpty {
        VStack(spacing: 6) {
          ForEach(category.topApps, id: \.bundleId) { app in
            HStack(spacing: 8) {
              AppIconView(token: app.token, fallbackEmoji: emoji, color: color)
                .frame(width: 22, height: 22)
              Text(app.name)
                .font(.system(size: 12, weight: .medium))
                .foregroundColor(.primary)
                .lineLimit(1)
              Spacer()
              Text(formatDuration(app.durationSeconds))
                .font(.system(size: 11, weight: .semibold))
                .foregroundColor(.secondary)
            }
          }
        }
        .padding(.top, 2)
      }
    }
    .padding(12)
    .background(
      RoundedRectangle(cornerRadius: 14)
        .fill(Color.primary.opacity(0.04))
    )
  }

  private func statCell(value: String, label: String) -> some View {
    VStack(spacing: 2) {
      Text(value)
        .font(.system(size: 13, weight: .bold))
        .foregroundColor(.primary)
        .lineLimit(1)
        .minimumScaleFactor(0.7)
      Text(label)
        .font(.system(size: 10))
        .foregroundColor(.secondary)
    }
    .frame(maxWidth: .infinity)
  }

  private func formatDuration(_ seconds: TimeInterval) -> String {
    let hours = Int(seconds) / 3600
    let minutes = (Int(seconds) % 3600) / 60
    if hours > 0 { return "\(hours)h \(minutes)m" }
    return "\(minutes)m"
  }
}
