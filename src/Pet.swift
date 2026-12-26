// The cat's window: small, see-through, always on top, and moved to wherever the cat is.
import AppKit
import WebKit

final class PetPanel: NSPanel {
  override var canBecomeKey: Bool { false }
  override var canBecomeMain: Bool { false }
  override func constrainFrameRect(_ r: NSRect, to s: NSScreen?) -> NSRect { r }   // the cat may stand at the very edge
}
final class HitView: NSView {
  var down: () -> Void = {}, up: () -> Void = {}, menuFor: () -> NSMenu? = { nil }
  override func acceptsFirstMouse(for e: NSEvent?) -> Bool { true }
  override func mouseDown(with e: NSEvent) { e.modifierFlags.contains(.control) ? rightMouseDown(with: e) : down() }
  override func mouseUp(with e: NSEvent) { up() }
  override func rightMouseDown(with e: NSEvent) { if let m = menuFor() { NSMenu.popUpContextMenu(m, with: e, for: self) } }
}

final class Pet: NSObject, WKNavigationDelegate {
  static let size = NSSize(width: 540, height: 520)
  private let store = UserDefaults.standard
  private let panel = PetPanel(contentRect: NSRect(origin: .zero, size: Pet.size), styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
  private let web: WKWebView, hit = HitView(frame: NSRect(origin: .zero, size: Pet.size))
  private var link: CADisplayLink?, ready = false, busy = false, sent = 0.0, last = 0.0, fps = 60.0, pressed = false, screen: [Double] = [], monitors: [Any] = [], scroll = (0.0, 0.0), held = ""
  var open: (String) -> Void = { _ in }, changed: () -> Void = {}, menu: () -> NSMenu? = { nil }

  override init() {
    let c = WKWebViewConfiguration(); c.preferences.inactiveSchedulingPolicy = .none; c.websiteDataStore = .nonPersistent()
    web = WKWebView(frame: NSRect(origin: .zero, size: Pet.size), configuration: c)
    super.init()
    store.register(defaults: ["mode": "agent", "coat": "smoke", "size": "m", "wait": "surprise"])
    panel.isOpaque = false; panel.backgroundColor = .clear; panel.hasShadow = false; panel.level = .statusBar; panel.hidesOnDeactivate = false; panel.isReleasedWhenClosed = false
    panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]; panel.ignoresMouseEvents = true; panel.animationBehavior = .none
    panel.title = "AgentPal"
    web.setValue(false, forKey: "drawsBackground"); web.navigationDelegate = self
    let v = NSView(frame: NSRect(origin: .zero, size: Pet.size)); v.addSubview(web); v.addSubview(hit); panel.contentView = v
    hit.down = { [unowned self] in pressed = true; let p = self.mouse; self.js("press(\(p.x),\(p.y))") }
    hit.up = { [unowned self] in pressed = false; self.web.evaluateJavaScript("release()") { r, _ in self.released(r as? [Any]) } }
    hit.menuFor = { [unowned self] in self.menu() }
  }

  // MARK: choices

  var mode: String { get { store.string(forKey: "mode")! } set { store.set(newValue, forKey: "mode"); setup(["mode": newValue]); watchMouse() } }
  var coat: String { get { store.string(forKey: "coat")! } set { store.set(newValue, forKey: "coat"); setup(["coat": newValue]); changed() } }
  /// The animals you made or changed in the customizer: [{ id, name, kind, fur, eye, ... }]
  private(set) var looks: [[String: Any]] {
    get { (store.string(forKey: "looks")?.data(using: .utf8)).flatMap { try? JSONSerialization.jsonObject(with: $0) as? [[String: Any]] } ?? [] }
    set { store.set(json(newValue), forKey: "looks") }
  }
  /// Our own animals [id, name, kind], and what each kind can do while an agent works [id, name]. Both come from rig.js and zoo.js.
  private var stock: [[String]] = [], secret: [String] = [], tasks: [String: [[String]]] = [:]
  var animals: [(String, String)] {
    let mine = looks.compactMap { l in (l["id"] as? String).map { ($0, l["name"] as? String ?? "") } }
    let all = stock.filter { found || !secret.contains($0[0]) }.map { s in mine.first { $0.0 == s[0] } ?? (s[0], s[1]) } + mine.filter { m in !stock.contains { $0[0] == m.0 } }
    return all.map { ($0.0, $0.1.trimmingCharacters(in: .whitespaces).isEmpty ? "No name" : $0.1) }
  }
  /// Whether you have found the secret animal. Until then the menu leaves it out.
  private var found: Bool { get { store.bool(forKey: "found") } set { store.set(newValue, forKey: "found"); setup(["found": newValue]) } }
  func customized(_ list: [[String: Any]], coat c: String) {
    let new = c != coat; looks = list; store.set(c, forKey: "coat"); setup(["looks": list, "coat": c, "quiet": !new]); changed()
  }
  var wait: String { get { store.string(forKey: "wait")! } set { store.set(newValue, forKey: "wait"); setup(["wait": newValue]) } }
  /// What sort of animal is on screen, and who to tell when that may have changed.
  var kind: String { looks.first { $0["id"] as? String == coat }?["kind"] as? String ?? stock.first { $0[0] == coat }?[2] ?? "cat" }
  /// What the animal on screen can do while an agent works.
  var waits: [(String, String)] { (tasks[kind] ?? []).map { ($0[0], $0[1]) } }
  var sizeName: String { get { store.string(forKey: "size")! } set { store.set(newValue, forKey: "size"); setup(["size": newValue]) } }
  var hidden: Bool { get { store.bool(forKey: "hidden") } set { store.set(newValue, forKey: "hidden"); newValue ? panel.orderOut(nil) : panel.orderFrontRegardless(); link?.isPaused = newValue; last = 0; busy = false; watchMouse() } }
  private var home: [Double] {
    if let h = store.array(forKey: "home") as? [Double], h.count == 2 { return h }
    let b = bounds(NSScreen.screens.first); return [b[2] - 90, b[3] - 8]
  }

  // MARK: running

  func start() { web.loadFileURL(Bundle.main.url(forResource: "pet", withExtension: "html", subdirectory: "web")!, allowingReadAccessTo: Bundle.main.resourceURL!) }
  func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
    ready = true; busy = false; screen = []
    w.evaluateJavaScript("catalog()") { [weak self] r, _ in
      guard let c = r as? [String: Any] else { return }
      guard let self else { return }
      self.stock = c["animals"] as? [[String]] ?? []; self.tasks = c["waits"] as? [String: [[String]]] ?? [:]; self.secret = c["secret"] as? [String] ?? []
      if self.secret.contains(self.coat) { self.found = true }
      self.changed()
    }
    js("tick(0,0,0,\(json(bounds(area(for: home)))))")
    setup(["mode": mode, "looks": looks, "coat": coat, "size": sizeName, "wait": wait, "home": home, "found": found, "quiet": true]); if !held.isEmpty { js(held) }
    if link == nil { link = panel.displayLink(target: self, selector: #selector(frame)); link?.add(to: .main, forMode: .common) }
    hidden = hidden
  }
  func webViewWebContentProcessDidTerminate(_ w: WKWebView) { ready = false; start() }

  private func js(_ s: String) { if ready { web.evaluateJavaScript(s, completionHandler: nil) } }
  func json(_ v: Any) -> String { String(data: try! JSONSerialization.data(withJSONObject: v), encoding: .utf8)! }
  private func setup(_ o: [String: Any]) { js("setup(\(json(o)))") }

  private var ground: Double { Double(NSScreen.screens.first?.frame.maxY ?? 0) }
  private var mouse: (x: Double, y: Double) { let m = NSEvent.mouseLocation; return (m.x, ground - m.y) }
  private func bounds(_ s: NSScreen?) -> [Double] { guard let f = s?.visibleFrame else { return [0, 0, 1440, 900] }; return [f.minX, ground - f.maxY, f.maxX, ground - f.minY] }
  /// The screen that holds a spot, or the nearest one if that screen is gone.
  private func area(for p: [Double]) -> NSScreen? {
    NSScreen.screens.min { a, b in func d(_ s: NSScreen) -> Double { let f = s.frame, y = ground - p[1]; return hypot(max(f.minX - p[0], 0, p[0] - f.maxX), max(f.minY - y, 0, y - f.maxY)) }; return d(a) < d(b) }
  }

  @objc private func frame(_ l: CADisplayLink) {
    let now = l.timestamp
    if busy { if now - sent > 3 { busy = false }; return }
    if last > 0, now - last < 1 / fps - 0.004 { return }
    let dt = last > 0 ? now - last : 1 / 60, p = mouse; last = now; sent = now; busy = true
    let b = bounds(area(for: mode == "cursor" || pressed ? [p.x, p.y] : home)); var s = ""
    if b != screen { screen = b; s = ",\(json(b))" }
    let pull = pressed ? "pull(\(p.x),\(p.y))," : ""
    web.evaluateJavaScript("\(pull)tick(\(dt),\(p.x),\(p.y)\(s))") { [weak self] r, _ in
      guard let self else { return }; self.busy = false
      guard let r = r as? [NSNumber], r.count == 4 else { return }
      let o = NSPoint(x: r[0].doubleValue, y: self.ground - r[1].doubleValue - Pet.size.height)
      if hypot(o.x - self.panel.frame.minX, o.y - self.panel.frame.minY) > 0.2 { self.panel.setFrameOrigin(o) }
      let through = r[2].intValue == 0; if self.panel.ignoresMouseEvents != through { self.panel.ignoresMouseEvents = through }
      let f = r[3].doubleValue; if f != self.fps { self.fps = f; l.preferredFrameRateRange = CAFrameRateRange(minimum: Float(min(f, 10)), maximum: 60, preferred: Float(f)) }
    }
  }
  private func released(_ r: [Any]?) {
    guard let r, let what = r.first as? String else { return }
    if what == "open", let id = r.last as? String { open(id) }
    if what == "found", let id = r.last as? String { store.set(id, forKey: "coat"); found = true; changed() }
    if what == "home", r.count == 3, let x = r[1] as? Double, let y = r[2] as? Double { store.set([x, y], forKey: "home") }
  }

  func show(_ hub: AgentHub) {
    let list = hub.alerts.map { s, a in ["id": s.key, "kind": a.kind.rawValue, "title": a.title, "text": a.text, "from": s.topic.isEmpty ? s.folder : s.topic, "at": a.at.timeIntervalSince1970] as [String: Any] }
    held = "alerts(\(json(list)),\(hub.working),\(hub.alerts.first.map { !$0.1.seen } ?? true))"; js(held)
  }

  /// In cursor mode the cat answers clicks and scrolling. Only the button is looked at, never what you clicked.
  private func watchMouse() {
    monitors.forEach(NSEvent.removeMonitor); monitors = []
    guard mode == "cursor", !hidden else { return }
    for (mask, name) in [(NSEvent.EventTypeMask.leftMouseDown, "left"), (.rightMouseDown, "right"), (.otherMouseDown, "middle")] {
      let click = { [weak self] in guard let self else { return }; let p = self.mouse; self.js("mouse('\(name)',\(p.x),\(p.y))"); self.fps = 60; self.link?.preferredFrameRateRange = CAFrameRateRange(minimum: 10, maximum: 60, preferred: 60) }   // answer at once, even when it was sitting still
      NSEvent.addGlobalMonitorForEvents(matching: mask) { _ in click() }.map { monitors.append($0) }
      NSEvent.addLocalMonitorForEvents(matching: mask) { click(); return $0 }.map { monitors.append($0) }   // and in AgentPal's own windows
    }
    NSEvent.addGlobalMonitorForEvents(matching: .scrollWheel) { [weak self] e in
      guard let self else { return }
      if e.timestamp - self.scroll.0 > 0.4 { self.scroll.1 = 0 }
      self.scroll = (e.timestamp, self.scroll.1 + abs(e.scrollingDeltaY) * (e.hasPreciseScrollingDeltas ? 1 : 12))
      if self.scroll.1 > 1400 { self.scroll.1 = 0; self.js("scrolled()") }
    }.map { monitors.append($0) }
  }
}

/// Draws the app icon with the same cat, so the build needs no picture files.
final class IconMaker: NSObject, WKNavigationDelegate {
  private let web = WKWebView(frame: NSRect(x: 0, y: 0, width: 64, height: 64)), out: String
  init(_ o: String) { out = o; super.init(); web.navigationDelegate = self; web.loadFileURL(Bundle.main.url(forResource: "pet", withExtension: "html", subdirectory: "web")!, allowingReadAccessTo: Bundle.main.resourceURL!) }
  func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
    w.evaluateJavaScript("icon(1024,'ink')") { r, e in
      guard let s = r as? String, let d = Data(base64Encoded: String(s.split(separator: ",").last ?? "")) else { print("Icon failed: \(String(describing: e))"); exit(1) }
      try! d.write(to: URL(fileURLWithPath: self.out)); exit(0)
    }
  }
  static func run(to path: String) -> Never { let a = NSApplication.shared; a.setActivationPolicy(.prohibited); let m = IconMaker(path); withExtendedLifetime(m) { a.run() }; exit(0) }
}
