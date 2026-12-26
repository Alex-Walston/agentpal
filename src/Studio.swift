// The customizer window: pick an animal, change its colours, markings and extras, or make a new one.
import AppKit
import WebKit

final class Studio: NSObject, NSWindowDelegate, WKNavigationDelegate, WKScriptMessageHandler {
  private let pet: Pet
  private(set) var window: NSWindow?, web: WKWebView?
  init(pet: Pet) { self.pet = pet }

  func show(activate: Bool = true) {
    if window == nil { make() }
    if activate { Self.menus(); NSApp.activate(ignoringOtherApps: true); window?.makeKeyAndOrderFront(nil) } else { window?.orderFrontRegardless() }
  }
  private func make() {
    let c = WKWebViewConfiguration(); c.websiteDataStore = .nonPersistent(); c.userContentController.add(self, name: "studio")
    let r = NSRect(x: 0, y: 0, width: 780, height: 744), v = WKWebView(frame: r, configuration: c); v.navigationDelegate = self; v.setValue(false, forKey: "drawsBackground")
    let w = NSWindow(contentRect: r, styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
    w.title = "Customize"; w.isReleasedWhenClosed = false; w.contentMinSize = NSSize(width: 680, height: 480); w.contentView = v; w.delegate = self; w.center()
    v.loadFileURL(Bundle.main.url(forResource: "studio", withExtension: "html", subdirectory: "web")!, allowingReadAccessTo: Bundle.main.resourceURL!)
    window = w; web = v
  }
  func webView(_ w: WKWebView, didFinish n: WKNavigation!) { w.evaluateJavaScript("begin(\(pet.json(["looks": pet.looks, "coat": pet.coat] as [String: Any])))", completionHandler: nil) }
  func webViewWebContentProcessDidTerminate(_ w: WKWebView) { w.reload() }
  func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) {
    guard let b = m.body as? [String: Any], let l = b["looks"] as? [[String: Any]], let c = b["coat"] as? String else { return }
    pet.customized(l, coat: c)
  }
  func windowWillClose(_ n: Notification) {
    web?.configuration.userContentController.removeScriptMessageHandler(forName: "studio"); window?.contentView = nil; web = nil; window = nil
  }
  /// Without these, copy, paste and Command-W would not work in the window.
  private static func menus() {
    guard NSApp.mainMenu == nil else { return }
    let bar = NSMenu()
    func menu(_ t: String, _ list: [(String, Selector, String)]) { let i = NSMenuItem(), m = NSMenu(title: t); for (n, s, k) in list { m.addItem(withTitle: n, action: s, keyEquivalent: k) }; i.submenu = m; bar.addItem(i) }
    menu("AgentPal", [("Quit AgentPal", #selector(NSApplication.terminate(_:)), "q")])
    menu("File", [("Close", #selector(NSWindow.performClose(_:)), "w")])
    menu("Edit", [("Undo", Selector(("undo:")), "z"), ("Redo", Selector(("redo:")), "Z"), ("Cut", #selector(NSText.cut(_:)), "x"), ("Copy", #selector(NSText.copy(_:)), "c"), ("Paste", #selector(NSText.paste(_:)), "v"), ("Select All", #selector(NSText.selectAll(_:)), "a")])
    NSApp.mainMenu = bar
  }
}
