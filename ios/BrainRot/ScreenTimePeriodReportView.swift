import UIKit
import SwiftUI
import React

#if canImport(DeviceActivity)
import DeviceActivity
#endif

#if canImport(FamilyControls)
import FamilyControls
#endif

// The `.periodActivity` context is originally declared on
// `DeviceActivityReport.Context` inside the DeviceActivityReportExtension
// target. This file lives in the main app target, which doesn't see that
// extension's symbols, so we re-declare the exact same context name here.
// As long as the string identifier matches ("Period Activity"), the main
// app's `DeviceActivityReport(.periodActivity, filter:)` will resolve to
// the extension's scene at render time.
#if canImport(DeviceActivity)
@available(iOS 16.0, *)
extension DeviceActivityReport.Context {
  static let periodActivity = DeviceActivityReport.Context("Period Activity")
}
#endif

/// UIView that hosts the period-aware DeviceActivityReport view.
///
/// Unlike `ScreenTimeReportView` (which is locked to "today"), this view
/// accepts `startDate` / `endDate` props from React Native and rebuilds
/// the underlying DeviceActivityReport whenever they change. That lets
/// the Analytics screen toggle between 7d / 30d / 90d views without
/// tearing down the native view each time.
///
/// IMPORTANT: Must still be rendered at a real size (we use ~600pt tall
/// on the Analytics screen). Tiny / offscreen / opacity-0 instances get
/// culled by iOS's compositor and the extension never fires.
@available(iOS 16.0, *)
class ScreenTimePeriodReportView: UIView {
  private var hostingController: UIHostingController<AnyView>?
  private var didAttachToParent = false

  // Props from React Native. Default to the last 7 days.
  private var startEpoch: TimeInterval = Date().timeIntervalSince1970 - 7 * 24 * 3600
  private var endEpoch: TimeInterval = Date().timeIntervalSince1970
  // Defaults to dark — matches the app's original theme. Light themes
  // override via the `isDark` prop so SwiftUI semantic colors resolve
  // against the right background.
  private var isDarkMode: Bool = true

  // Exposed to RCT_EXPORT_VIEW_PROPERTY in the ObjC bridge. When either
  // setter is hit we tear down the SwiftUI hosting controller and build
  // a fresh one with the new filter — DeviceActivityReport's filter is
  // `let` and can't be mutated in place.
  @objc var startEpochSeconds: NSNumber? {
    didSet {
      if let v = startEpochSeconds?.doubleValue, v > 0, v != startEpoch {
        startEpoch = v
        rebuildReportView()
      }
    }
  }

  @objc var endEpochSeconds: NSNumber? {
    didSet {
      if let v = endEpochSeconds?.doubleValue, v > 0, v != endEpoch {
        endEpoch = v
        rebuildReportView()
      }
    }
  }

  @objc var isDark: NSNumber? {
    didSet {
      let dark = isDark?.boolValue ?? true
      if dark != isDarkMode {
        isDarkMode = dark
        // Apply to the live hosting view if there is one — no rebuild
        // needed; SwiftUI re-resolves semantic colors when the trait
        // collection changes.
        hostingController?.overrideUserInterfaceStyle = dark ? .dark : .light
      }
    }
  }

  override init(frame: CGRect) {
    super.init(frame: frame)
    rebuildReportView()
  }

  required init?(coder: NSCoder) {
    super.init(coder: coder)
    rebuildReportView()
  }

  private func rebuildReportView() {
    #if canImport(DeviceActivity) && canImport(FamilyControls)
    // Diagnostic breadcrumb — written even before we have a parent VC so
    // we can tell whether RN has at least instantiated the view manager.
    // Paired with `period_report_view_attached_at` (set in didMoveToWindow),
    // this distinguishes "RN never mounted the component" from "mounted
    // but iOS never parented it".
    let defaults = UserDefaults(suiteName: "group.com.safee.TouchGrass")
    defaults?.set(Date().timeIntervalSince1970, forKey: "period_report_view_created_at")
    defaults?.synchronize()

    // Tear down the old hosting controller (if any) before building a new one.
    if let old = hostingController {
      old.willMove(toParent: nil)
      old.view.removeFromSuperview()
      old.removeFromParent()
      hostingController = nil
      didAttachToParent = false
    }

    let start = Date(timeIntervalSince1970: startEpoch)
    let end = Date(timeIntervalSince1970: endEpoch)

    // `.daily` segmentation gives us one `DeviceActivitySegment` per day —
    // exactly what PeriodActivityReport.makeConfiguration expects for
    // building its per-day chart data.
    let filter = DeviceActivityFilter(
      segment: .daily(during: DateInterval(start: start, end: end))
    )

    let reportView = DeviceActivityReport(.periodActivity, filter: filter)
    let hosting = UIHostingController(rootView: AnyView(reportView))
    hosting.view.backgroundColor = .clear
    hosting.view.isUserInteractionEnabled = true
    // Apply current theme so SwiftUI .primary / .secondary resolve
    // against the host card's background, not the iOS system default.
    hosting.overrideUserInterfaceStyle = isDarkMode ? .dark : .light
    hostingController = hosting

    addSubview(hosting.view)
    hosting.view.translatesAutoresizingMaskIntoConstraints = false
    NSLayoutConstraint.activate([
      hosting.view.topAnchor.constraint(equalTo: topAnchor),
      hosting.view.leadingAnchor.constraint(equalTo: leadingAnchor),
      hosting.view.trailingAnchor.constraint(equalTo: trailingAnchor),
      hosting.view.bottomAnchor.constraint(equalTo: bottomAnchor),
    ])

    // If we're already in a window hierarchy, re-parent right away.
    if window != nil {
      didMoveToWindow()
    }
    #endif
  }

  private func findParentViewController() -> UIViewController? {
    var responder: UIResponder? = self.next
    while let r = responder {
      if let vc = r as? UIViewController {
        return vc
      }
      responder = r.next
    }
    return nil
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    guard !didAttachToParent, window != nil, let hosting = hostingController else {
      return
    }
    guard let parentVC = findParentViewController() else {
      DispatchQueue.main.async { [weak self] in
        self?.didMoveToWindow()
      }
      return
    }
    parentVC.addChild(hosting)
    hosting.didMove(toParent: parentVC)
    didAttachToParent = true

    // Diagnostic breadcrumbs — lets the Settings → Show Diagnostics panel
    // prove that the Analytics screen's inline DeviceActivityReport view
    // actually got mounted into a VC. If this key is still 0 after a user
    // opens the Analytics tab, the extension can't possibly fire because
    // iOS never got a chance to ask it to render.
    let defaults = UserDefaults(suiteName: "group.com.safee.TouchGrass")
    defaults?.set(Date().timeIntervalSince1970, forKey: "period_report_view_attached_at")
    defaults?.synchronize()
    if let containerURL = FileManager.default.containerURL(
      forSecurityApplicationGroupIdentifier: "group.com.safee.TouchGrass"
    ) {
      let markerText = "period view attached at \(Date().timeIntervalSince1970)\nframe: \(bounds.size)"
      let markerURL = containerURL.appendingPathComponent("period_view_marker.txt")
      try? markerText.write(to: markerURL, atomically: true, encoding: .utf8)
    }
  }

  override func willMove(toWindow newWindow: UIWindow?) {
    super.willMove(toWindow: newWindow)
    if newWindow == nil, didAttachToParent, let hosting = hostingController {
      hosting.willMove(toParent: nil)
      hosting.removeFromParent()
      didAttachToParent = false
    }
  }
}

// MARK: - React Native View Manager

@objc(ScreenTimePeriodReportViewManager)
class ScreenTimePeriodReportViewManager: RCTViewManager {
  override func view() -> UIView! {
    if #available(iOS 16.0, *) {
      return ScreenTimePeriodReportView()
    }
    return UIView()
  }

  override static func requiresMainQueueSetup() -> Bool {
    return true
  }
}
