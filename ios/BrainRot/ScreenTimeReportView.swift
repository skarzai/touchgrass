import UIKit
import SwiftUI
import React

#if canImport(DeviceActivity)
import DeviceActivity
#endif

#if canImport(FamilyControls)
import FamilyControls
#endif

// The `.totalActivity` context is originally declared on
// `DeviceActivityReport.Context` inside the DeviceActivityReportExtension
// target. This Swift file lives in the main app target, which doesn't see
// that extension's symbols, so we re-declare the exact same context name
// here. As long as the string identifier matches ("Total Activity"), the
// main app's `DeviceActivityReport(.totalActivity, filter:)` will resolve
// to the extension's scene at render time.
#if canImport(DeviceActivity)
@available(iOS 16.0, *)
extension DeviceActivityReport.Context {
  static let totalActivity = DeviceActivityReport.Context("Total Activity")
}
#endif

/// UIView that hosts a SwiftUI DeviceActivityReport.
///
/// This view is the PRIMARY way the app displays real Screen Time data.
/// Apple's DeviceActivityReport extension renders pixels (not raw data)
/// into this view — the extension's sandbox forbids cross-process writes,
/// so we can't extract the underlying numbers to JS. Instead we show
/// Apple's view inline in our UI and let the user see the real data.
///
/// IMPORTANT: The view must be rendered at a REAL size (min ~80pt tall)
/// and placed in an actual VC hierarchy. Tiny / offscreen / opacity-0
/// variants get culled by iOS's compositor and the extension never fires.
@available(iOS 16.0, *)
class ScreenTimeReportView: UIView {
  private var hostingController: UIHostingController<AnyView>?
  private var didAttachToParent = false
  // Defaults to dark — matches the original app theme. Light themes
  // override via the `isDark` prop so SwiftUI semantic colors resolve
  // against the right background.
  private var isDarkMode: Bool = true

  @objc var isDark: NSNumber? {
    didSet {
      let dark = isDark?.boolValue ?? true
      if dark != isDarkMode {
        isDarkMode = dark
        hostingController?.overrideUserInterfaceStyle = dark ? .dark : .light
      }
    }
  }

  override init(frame: CGRect) {
    super.init(frame: frame)
    setupReportView()
  }

  required init?(coder: NSCoder) {
    super.init(coder: coder)
    setupReportView()
  }

  private func setupReportView() {
    #if canImport(DeviceActivity) && canImport(FamilyControls)
    // Build a filter that covers today. Keep it MINIMAL — adding users/
    // devices constraints can cause Apple to return empty data on some
    // device configurations. Default users is .all implicitly.
    let cal = Calendar.current
    let start = cal.startOfDay(for: Date())
    let end = Date()

    let filter = DeviceActivityFilter(
      segment: .daily(during: DateInterval(start: start, end: end))
    )

    let reportView = DeviceActivityReport(.totalActivity, filter: filter)
    let hosting = UIHostingController(rootView: AnyView(reportView))
    hosting.view.backgroundColor = .clear
    hosting.view.isUserInteractionEnabled = false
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
    #endif
  }

  /// Walk up the responder chain to find the nearest UIViewController.
  /// We need it so we can properly parent our UIHostingController —
  /// UIHostingController without a parent VC has broken SwiftUI lifecycle,
  /// which in turn breaks DeviceActivityReport extension spin-up.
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

  /// didMoveToWindow fires after the view is inserted into a window's
  /// hierarchy. At that point we can find our parent VC and attach the
  /// hosting controller properly.
  override func didMoveToWindow() {
    super.didMoveToWindow()

    // Only attach once. Detaching/reattaching on each window change
    // would reset SwiftUI state and confuse the extension.
    guard !didAttachToParent, window != nil, let hosting = hostingController else {
      return
    }

    guard let parentVC = findParentViewController() else {
      // No VC ancestor yet — RN sometimes attaches the view to the
      // window before it's inside a VC hierarchy. Try again on the
      // next layout pass.
      DispatchQueue.main.async { [weak self] in
        self?.didMoveToWindow()
      }
      return
    }

    parentVC.addChild(hosting)
    hosting.didMove(toParent: parentVC)
    didAttachToParent = true

    let defaults = UserDefaults(suiteName: "group.com.safee.TouchGrass")
    defaults?.set(Date().timeIntervalSince1970, forKey: "report_view_attached_at")
  }

  /// Clean up the parent-VC relationship when we're removed from the
  /// hierarchy, to avoid leaking the hosting controller onto whoever
  /// was parenting it.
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

@objc(ScreenTimeReportViewManager)
class ScreenTimeReportViewManager: RCTViewManager {
  override func view() -> UIView! {
    if #available(iOS 16.0, *) {
      return ScreenTimeReportView()
    }
    return UIView()
  }

  override static func requiresMainQueueSetup() -> Bool {
    return true
  }
}
