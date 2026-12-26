// The menu bar item. The same menu opens when you right-click the cat.
import AppKit
import ServiceManagement

final class MenuBar: NSObject, NSMenuDelegate {
  private let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength), pet: Pet, hub: AgentHub
  var customize: () -> Void = {}
  init(pet: Pet, hub: AgentHub) {
    self.pet = pet; self.hub = hub; super.init()
    item.button?.image = Self.face; item.button?.imagePosition = .imageLeading
    let m = NSMenu(); m.delegate = self; item.menu = m
  }
  func refresh() {
    let n = hub.alerts.count
    item.button?.title = n > 0 ? " \(n)" : ""
    item.button?.setAccessibilityLabel(n > 0 ? "AgentPal, \(n) waiting for you" : "AgentPal")
  }
  func menuNeedsUpdate(_ m: NSMenu) { m.removeAllItems(); fill(m) }
  func build() -> NSMenu { let m = NSMenu(); fill(m); return m }

  private func add(_ m: NSMenu, _ title: String, on: Bool = false, enabled: Bool = true, _ f: @escaping () -> Void = {}) {
    let i = NSMenuItem(title: title, action: enabled ? #selector(Act.go) : nil, keyEquivalent: ""); let a = Act(f); i.target = a; i.representedObject = a; i.state = on ? .on : .off; m.addItem(i)
  }
  private func sub(_ m: NSMenu, _ title: String, _ f: (NSMenu) -> Void) { let i = NSMenuItem(title: title, action: nil, keyEquivalent: ""), s = NSMenu(); f(s); i.submenu = s; m.addItem(i) }

  private func fill(_ m: NSMenu) {
    let alerts = hub.alerts, w = hub.working
    for (s, a) in alerts.prefix(8) { let from = s.topic.isEmpty ? s.folder : s.topic; add(m, a.title + (from.isEmpty ? "" : ": \(from)")) { self.hub.open(s.key) } }
    if alerts.count > 0 { add(m, "Clear") { self.hub.clear() } }
    if w > 0 { add(m, w == 1 ? "1 agent working" : "\(w) agents working", enabled: false) } else if alerts.isEmpty { add(m, "No agents working", enabled: false) }
    m.addItem(.separator())
    add(m, "Agent mode", on: pet.mode == "agent") { self.pet.mode = "agent" }
    add(m, "Cursor mode", on: pet.mode == "cursor") { self.pet.mode = "cursor" }
    m.addItem(.separator())
    sub(m, "Animal") { s in for (k, n) in pet.animals { add(s, n, on: pet.coat == k) { self.pet.coat = k } } }
    add(m, "Customize…") { self.customize() }
    sub(m, "While working") { s in
      let own = pet.waits
      add(s, "Surprise me", on: !own.contains { $0.0 == pet.wait }) { self.pet.wait = "surprise" }; s.addItem(.separator())
      for (k, n) in own { add(s, n, on: pet.wait == k) { self.pet.wait = k } }
    }
    sub(m, "Size") { s in for (k, n) in [("s", "Small"), ("m", "Medium"), ("l", "Large")] { add(s, n, on: pet.sizeName == k) { self.pet.sizeName = k } } }
    add(m, pet.hidden ? "Show" : "Hide") { self.pet.hidden.toggle() }
    m.addItem(.separator())
    sub(m, "Connected agents") { s in
      for g in Agent.allCases { let on = g.connected; add(s, g.installed ? g.name : "\(g.name) (not found)", on: on, enabled: g.installed) { self.toggle(g, on) } }
      s.addItem(.separator()); add(s, "Show a test alert") { self.hub.test() }
    }
    let login = SMAppService.mainApp.status == .enabled
    add(m, "Open at login", on: login) { do { login ? try SMAppService.mainApp.unregister() : try SMAppService.mainApp.register() } catch { self.say("Open at login could not be changed", error.localizedDescription) } }
    m.addItem(.separator())
    add(m, "Quit AgentPal") { NSApp.terminate(nil) }
  }
  private func toggle(_ g: Agent, _ on: Bool) {
    do {
      try on ? g.disconnect() : g.connect()
      if !on, g == .codex { say("One more step for Codex", "Codex only runs hooks you have approved. In the ChatGPT app, open Settings, then Hooks, and approve the AgentPal ones. In a terminal, type /hooks.") }
    } catch { say("\(g.name) could not be \(on ? "disconnected" : "connected")", error.localizedDescription) }
  }
  private func say(_ t: String, _ s: String) { let a = NSAlert(); a.messageText = t; a.informativeText = s; NSApp.activate(ignoringOtherApps: true); a.runModal() }

  final class Act: NSObject { let f: () -> Void; init(_ f: @escaping () -> Void) { self.f = f }; @objc func go() { f() } }

  static let face: NSImage = {
    let i = NSImage(size: NSSize(width: 19, height: 18), flipped: true) { _ in
      let p = NSBezierPath(); p.windingRule = .evenOdd
      p.move(to: NSPoint(x: 3, y: 1.4)); p.curve(to: NSPoint(x: 7, y: 4.6), controlPoint1: NSPoint(x: 4.4, y: 2), controlPoint2: NSPoint(x: 5.8, y: 3.4))
      p.curve(to: NSPoint(x: 12, y: 4.6), controlPoint1: NSPoint(x: 8.6, y: 4.2), controlPoint2: NSPoint(x: 10.4, y: 4.2))
      p.curve(to: NSPoint(x: 16, y: 1.4), controlPoint1: NSPoint(x: 13.2, y: 3.4), controlPoint2: NSPoint(x: 14.6, y: 2))
      p.curve(to: NSPoint(x: 9.5, y: 16.8), controlPoint1: NSPoint(x: 18.6, y: 10), controlPoint2: NSPoint(x: 17, y: 16.8))
      p.curve(to: NSPoint(x: 3, y: 1.4), controlPoint1: NSPoint(x: 2, y: 16.8), controlPoint2: NSPoint(x: 0.4, y: 10)); p.close()
      for x in [6.6, 12.4] { p.appendOval(in: NSRect(x: x - 2, y: 8, width: 4, height: 4)); p.appendOval(in: NSRect(x: x - 1.05, y: 8.95, width: 2.1, height: 2.1)) }
      NSColor.black.setFill(); p.fill(); return true
    }
    i.isTemplate = true; return i
  }()
}
