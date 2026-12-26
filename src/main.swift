// AgentPal for Mac. A cat that sits on your screen, chases the pointer, and tells you when your AI agents need you.
import AppKit

let args = CommandLine.arguments
if args.count > 1, args[1].hasPrefix("--") { Command.run(Array(args.dropFirst())) }

let me = NSRunningApplication.current
if let id = Bundle.main.bundleIdentifier, NSRunningApplication.runningApplications(withBundleIdentifier: id).contains(where: { $0 != me && !$0.isTerminated }) { exit(0) }

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.accessory)
app.run()

final class AppDelegate: NSObject, NSApplicationDelegate {
  let hub = AgentHub(), pet = Pet()
  lazy var bar = MenuBar(pet: pet, hub: hub)
  lazy var studio = Studio(pet: pet)

  func applicationDidFinishLaunching(_ n: Notification) {
    Helper.install()
    hub.changed = { [unowned self] in self.pet.show(self.hub); self.bar.refresh() }
    pet.open = { [unowned self] id in self.hub.open(id) }
    pet.menu = { [unowned self] in self.bar.build() }
    hub.modeIsCursor = { [unowned self] in self.pet.mode == "cursor" }
    bar.customize = { [unowned self] in self.studio.show() }
    pet.start()
    bar.refresh()
    hub.listen()
  }
  // Opening the app again brings the cat back if it was hidden.
  func applicationShouldHandleReopen(_ s: NSApplication, hasVisibleWindows: Bool) -> Bool { pet.hidden = false; return false }
  func applicationWillTerminate(_ n: Notification) { hub.stop() }
}

/// The parts that also work from a terminal: --connect, --disconnect, --status, and --icon for the build.
enum Command {
  static func run(_ a: [String]) -> Never {
    switch a[0] {
    case "--connect", "--disconnect":
      guard a.count > 1, let agent = Agent(rawValue: a[1]) else { print("Name an agent: claude or codex"); exit(2) }
      Helper.install()
      do { try a[0] == "--connect" ? agent.connect() : agent.disconnect(); print("\(agent.name): \(agent.connected ? "connected" : "not connected")"); exit(0) }
      catch { print("\(agent.name): \(error.localizedDescription)"); exit(1) }
    case "--status": for g in Agent.allCases { print("\(g.name): \(!g.installed ? "not installed" : g.connected ? "connected" : "not connected")") }; exit(0)
    case "--icon": IconMaker.run(to: a[1])
    default: print("Unknown option \(a[0])"); exit(2)
    }
  }
}
