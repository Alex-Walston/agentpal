// Listening to the agents: a private socket, and what each session is up to.
import AppKit
import JavaScriptCore

let support = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/AgentPal", isDirectory: true)

enum Helper {
  static let path = support.appendingPathComponent("agentpal-hook")
  /// The hook command lives outside the app, so an agent never points at a missing file if you move or delete AgentPal.
  static func install() {
    let fm = FileManager.default
    try? fm.createDirectory(at: support, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
    let from = Bundle.main.bundleURL.appendingPathComponent("Contents/Helpers/agentpal-hook")
    guard let new = try? Data(contentsOf: from) else { return }
    if (try? Data(contentsOf: path)) != new {
      try? fm.removeItem(at: path); try? fm.copyItem(at: from, to: path)
      try? fm.setAttributes([.posixPermissions: 0o755], ofItemAtPath: path.path)
    }
    let p = Process(); p.executableURL = path; p.arguments = ["warmup"]; p.standardInput = FileHandle.nullDevice   // macOS checks a new program on its first run: get that over with now
    try? p.run()
  }
}

enum Agent: String, CaseIterable {
  case claude, codex
  var name: String { self == .claude ? "Claude Code" : "Codex" }
  var short: String { self == .claude ? "Claude" : "Codex" }
  private var folder: URL { FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent(self == .claude ? ".claude" : ".codex") }
  private var file: URL { folder.appendingPathComponent(self == .claude ? "settings.json" : "hooks.json").resolvingSymlinksInPath() }
  private var backup: URL { file.appendingPathExtension("before-agentpal") }
  var installed: Bool { FileManager.default.fileExists(atPath: folder.path) }

  struct Problem: LocalizedError { let errorDescription: String? }
  private func call(_ f: String, _ a: [Any]) throws -> JSValue {
    guard let c = JSContext(), let u = Bundle.main.url(forResource: "connect", withExtension: "js", subdirectory: "web"), let s = try? String(contentsOf: u, encoding: .utf8) else { throw Problem(errorDescription: "AgentPal is missing a file. Build it again.") }
    c.evaluateScript(s)
    guard let v = c.objectForKeyedSubscript(f)?.call(withArguments: a), c.exception == nil else { throw Problem(errorDescription: "\(file.path) could not be read (\(c.exception?.toString() ?? "unknown problem")). Nothing was changed.") }
    return v
  }
  private func text() throws -> String { FileManager.default.fileExists(atPath: file.path) ? try String(contentsOf: file, encoding: .utf8) : "" }
  var connected: Bool { ((try? call("connected", [(try? text()) ?? "", rawValue]))?.toBool()) ?? false }

  func connect() throws { let t = try text(); try save(try call("connect", [t, rawValue, Helper.path.path]).toString(), was: t) }
  func disconnect() throws { let t = try text(); if !t.isEmpty { try save(try call("disconnect", [t]).toString(), was: t) } }

  private func save(_ new: String, was old: String) throws {
    let fm = FileManager.default, exists = fm.fileExists(atPath: file.path)
    if new.trimmingCharacters(in: .whitespacesAndNewlines) == "{}", !fm.fileExists(atPath: backup.path) { if exists { try fm.removeItem(at: file) }; return }   // we made this file, so take it away again
    if exists, !old.contains("agentpal-hook"), !fm.fileExists(atPath: backup.path) { try fm.copyItem(at: file, to: backup) }
    let mode = (exists ? try fm.attributesOfItem(atPath: file.path)[.posixPermissions] : nil) ?? 0o600
    let tmp = file.deletingLastPathComponent().appendingPathComponent(".\(file.lastPathComponent).\(getpid())")
    guard fm.createFile(atPath: tmp.path, contents: Data(new.utf8), attributes: [.posixPermissions: mode]), rename(tmp.path, file.path) == 0 else { try? fm.removeItem(at: tmp); throw Problem(errorDescription: "\(file.path) could not be written.") }
  }
}

enum Kind: String { case approval, question, error, done
  var rank: Int { switch self { case .approval: 0; case .question: 1; case .error: 2; case .done: 3 } }
}
struct Alert { let kind: Kind, title: String, text: String, at = Date(); var seen = false, front = 0, around = 0 }
struct Session {
  let key: String, agent: Agent
  var topic = "", folder = "", working = false, alert: Alert?, pending = "", by = "", pid: pid_t = 0, app: pid_t = 0, bundle = "", chat = "", last = Date()
}

final class AgentHub {
  private(set) var sessions: [String: Session] = [:]
  var changed: () -> Void = {}
  var modeIsCursor: () -> Bool = { false }
  private var fd: Int32 = -1, source: DispatchSourceRead?, clock: Timer?
  private let sock = support.appendingPathComponent("cat.sock").path, queue = DispatchQueue(label: "agentpal.agents")   // one at a time, so events keep their order

  /// Most pressing first: not yet seen, then by kind, then newest.
  var alerts: [(Session, Alert)] {
    sessions.values.compactMap { s in s.alert.map { (s, $0) } }.sorted { a, b in
      a.1.seen != b.1.seen ? !a.1.seen : a.1.kind.rank != b.1.kind.rank ? a.1.kind.rank < b.1.kind.rank : a.1.at > b.1.at }
  }
  var working: Int { sessions.values.filter(\.working).count }

  // MARK: socket

  func listen() {
    fd = socket(AF_UNIX, SOCK_STREAM, 0); unlink(sock)
    var a = sockaddr_un(); a.sun_family = sa_family_t(AF_UNIX)
    let ok = withUnsafeMutableBytes(of: &a.sun_path) { b -> Bool in let u = Array(sock.utf8); guard u.count < b.count else { return false }; b.copyBytes(from: u); return true }
    let old = umask(0o077); defer { umask(old) }
    guard ok, fd >= 0, withUnsafePointer(to: &a, { $0.withMemoryRebound(to: sockaddr.self, capacity: 1) { bind(fd, $0, socklen_t(MemoryLayout<sockaddr_un>.size)) } }) == 0, Darwin.listen(fd, 32) == 0 else { NSLog("AgentPal cannot listen for agents: %s", strerror(errno)); return }
    let s = DispatchSource.makeReadSource(fileDescriptor: fd, queue: queue)
    s.setEventHandler { [weak self] in self?.accept() }
    s.resume(); source = s
    clock = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] _ in self?.second() }
    clock?.tolerance = 0.3
  }
  func stop() { source?.cancel(); if fd >= 0 { close(fd); unlink(sock) } }

  private func accept() {
    let c = Darwin.accept(fd, nil, nil); guard c >= 0 else { return }
    do {
      defer { close(c) }
      var uid: uid_t = 0, gid: gid_t = 0; guard getpeereid(c, &uid, &gid) == 0, uid == getuid() else { return }   // only your own programs
      var t = timeval(tv_sec: 1, tv_usec: 0); setsockopt(c, SOL_SOCKET, SO_RCVTIMEO, &t, socklen_t(MemoryLayout<timeval>.size))
      var d = Data(), b = [UInt8](repeating: 0, count: 65536)
      while d.count < 32 << 20 { let n = read(c, &b, b.count); if n <= 0 { break }; d.append(b, count: n) }
      guard let nl = d.firstIndex(of: 10), let head = String(data: d[..<nl], encoding: .utf8)?.split(separator: " "), head.count >= 4, let agent = Agent(rawValue: String(head[0])),
            let j = (try? JSONSerialization.jsonObject(with: d[(nl + 1)...])) as? [String: Any] else { return }
      let pid = pid_t(head[1]) ?? 0, app = pid_t(head[2]) ?? 0, bundle = String(head[3]), chat = head.count > 4 && head[4] != "-" ? String(head[4]) : ""
      DispatchQueue.main.async { [weak self] in self?.take(agent, j, pid, app, bundle, chat) }
    }
  }

  // MARK: what an event means

  func take(_ agent: Agent, _ j: [String: Any], _ pid: pid_t, _ app: pid_t, _ bundle: String, _ chat: String = "") {
    guard let event = j["hook_event_name"] as? String, let id = j["session_id"] as? String else { return }
    let key = agent.rawValue + ":" + id, by = j["agent_id"] as? String ?? "", tool = j["tool_name"] as? String ?? "", input = j["tool_input"] as? [String: Any] ?? [:]
    var s = sessions[key] ?? Session(key: key, agent: agent)
    s.pid = pid; s.app = app; s.bundle = bundle; s.chat = chat; s.last = Date()
    if let c = j["cwd"] as? String { s.folder = (c as NSString).lastPathComponent }
    let was = s.alert?.at
    let mark = ["AskUserQuestion", "ExitPlanMode"].contains(tool) ? tool : tool + Self.stamp(input)
    func waiting() -> Bool { s.alert.map { $0.kind == .approval || $0.kind == .question } ?? false }
    func ask(_ k: Kind, _ title: String, _ text: String) { s.alert = Alert(kind: k, title: "\(agent.short) \(title)", text: Self.tidy(text, 170)); s.pending = mark; s.by = by; s.working = false }
    func go() { s.alert = nil; s.pending = ""; s.working = true }

    switch event {
    case "UserPromptSubmit":
      go()
      let p = (j["session_title"] as? String) ?? Self.tidy((j["prompt"] as? String) ?? "", 46)
      if !p.isEmpty, !p.hasPrefix("<") { s.topic = p }
    case "PreToolUse", "PermissionRequest":
      if waiting(), s.pending == mark, s.by == by { break }
      if tool == "AskUserQuestion" { ask(.question, "has a question", ((input["questions"] as? [[String: Any]])?.first?["question"] as? String) ?? "") }
      else if tool == "ExitPlanMode" { ask(.approval, "has a plan for you", "Read it and say if it can start.") }
      else if event == "PermissionRequest" { ask(.approval, "needs your OK", Self.describe(tool, input)) }
    case "Notification":
      if waiting() { break }
      let k = j["notification_type"] as? String ?? "", m = j["message"] as? String ?? ""
      if k == "permission_prompt" { ask(.approval, "needs your OK", m) } else { ask(.question, "has a question", m) }
    case "PostToolUse", "PostToolUseFailure":
      if !waiting() || (s.pending == mark && s.by == by) { go() }
    case "PostToolBatch":
      if !waiting() || s.by == by { go() }
    case "Stop":
      if !by.isEmpty { break }
      let said = j["last_assistant_message"] as? String ?? ""
      if Self.stillBusy(j["background_tasks"]) { go(); break }
      if let q = Self.closingQuestion(said) { ask(.question, "has a question", q) } else { ask(.done, "is done", Self.opening(said)) }
    case "StopFailure":
      ask(.error, "hit a problem", (j["error_message"] as? String) ?? (j["last_assistant_message"] as? String) ?? "It stopped before finishing.")
    case "Interrupt": s.alert = nil; s.working = false
    case "SessionEnd":
      if s.alert == nil || waiting() { sessions[key] = nil; changed(); return }
      s.working = false
    default: return
    }
    sessions[key] = s
    if let a = s.alert, a.at != was { NSAccessibility.post(element: NSApp as Any, notification: .announcementRequested, userInfo: [.announcement: "\(a.title). \(a.text)", .priority: NSAccessibilityPriorityLevel.high.rawValue]) }
    changed()
  }

  static func stamp(_ i: [String: Any]) -> String { (try? JSONSerialization.data(withJSONObject: i, options: .sortedKeys)).map { String($0.hashValue) } ?? "" }
  static func tidy(_ s: String, _ n: Int) -> String {
    var t = s.replacingOccurrences(of: #"\[([^\]]*)\]\([^)]*\)"#, with: "$1", options: .regularExpression)
    t = t.replacingOccurrences(of: #"[*`]+|^#+\s*|^[-•>]\s+"#, with: "", options: .regularExpression)
    t = t.replacingOccurrences(of: #"\s+"#, with: " ", options: .regularExpression).trimmingCharacters(in: .whitespaces)
    return t.count > n ? t.prefix(n - 1).trimmingCharacters(in: .whitespaces) + "…" : t
  }
  private static func lines(_ s: String) -> [String] { s.split(whereSeparator: \.isNewline).map { tidy(String($0), 400) }.filter { $0.count > 1 && !$0.hasPrefix("|") } }
  static func opening(_ s: String) -> String { lines(s).first ?? "" }
  static func closingQuestion(_ s: String) -> String? {
    guard let l = lines(s).last, l.hasSuffix("?") else { return nil }
    var q = ""; l.enumerateSubstrings(in: l.startIndex..., options: .bySentences) { t, _, _, _ in q = t ?? q }   // the last sentence only
    return q.trimmingCharacters(in: .whitespaces)
  }
  /// Still busy when helpers of its own are running. A dev server left on in the background does not count.
  static func stillBusy(_ v: Any?) -> Bool {
    (v as? [[String: Any]] ?? []).contains { t in let k = (t["type"] as? String ?? "").lowercased(); return (k.contains("agent") || k.contains("workflow")) && ["running", "pending", "in_progress", ""].contains((t["status"] as? String ?? "").lowercased()) }
  }
  static func describe(_ tool: String, _ i: [String: Any]) -> String {
    let file = ((i["file_path"] ?? i["notebook_path"] ?? i["path"]) as? String).map { ($0 as NSString).lastPathComponent }
    switch tool {
    case "Bash", "shell", "exec_command": return (i["description"] as? String) ?? (i["command"] as? String).map { "Run: \($0)" } ?? "Run a command"
    case "Edit", "Write", "NotebookEdit", "MultiEdit": return "Change \(file ?? "a file")"
    case "apply_patch": return "Change files"
    case "Read": return "Read \(file ?? "a file")"
    case "WebFetch": return "Open \((i["url"] as? String).flatMap { URL(string: $0)?.host } ?? "a web page")"
    default: return "Use " + (tool.components(separatedBy: "__").last ?? tool).replacingOccurrences(of: "_", with: " ")
    }
  }

  // MARK: noticing that you noticed

  private var ticks = 0
  private func second() {
    ticks += 1; var dirty = false
    let front = NSWorkspace.shared.frontmostApplication, idle = CGEventSource.secondsSinceLastEventType(.combinedSessionState, eventType: CGEventType(rawValue: ~0)!), cursor = modeIsCursor()
    for (k, s) in sessions {
      if ticks % 20 == 0, s.alert == nil || s.alert!.kind.rank < 2, (s.pid > 0 && kill(s.pid, 0) != 0 && errno == ESRCH) || Date().timeIntervalSince(s.last) > 3 * 3600 { sessions[k] = nil; dirty = true; continue }
      guard var a = s.alert, !a.seen else { continue }
      if let f = front, f.processIdentifier == s.app || f.bundleIdentifier == s.bundle { a.front += 1 }
      if idle < 10 { a.around += 1 }
      let read = a.front >= 10, stale = a.around >= (cursor ? 12 : 90)
      if read || stale { a.seen = true; dirty = true }
      sessions[k]?.alert = a.seen && a.kind.rank >= 2 && (read || cursor) ? nil : a
    }
    if dirty { changed() }
  }

  /// Goes to the chat itself in the Claude app, and otherwise to the app the agent runs in.
  func open(_ key: String) {
    guard let s = sessions[key] else { return }
    if s.alert?.kind.rank ?? 0 >= 2 { sessions[key]?.alert = nil } else { sessions[key]?.alert?.seen = true }
    changed()
    let url = NSRunningApplication(processIdentifier: s.app)?.bundleURL ?? NSWorkspace.shared.urlForApplication(withBundleIdentifier: s.bundle)
    guard let url else { return }
    let c = NSWorkspace.OpenConfiguration(); c.activates = true
    if let link = Self.link(s.chat), Bundle(url: url)?.bundleIdentifier == "com.anthropic.claudefordesktop" { NSWorkspace.shared.open([link], withApplicationAt: url, configuration: c) }
    else { NSWorkspace.shared.openApplication(at: url, configuration: c) }
  }
  static func link(_ chat: String) -> URL? {
    chat.range(of: "^local_[A-Za-z0-9-]+$", options: .regularExpression) == nil ? nil : URL(string: "claude://claude.ai/epitaxy/" + chat)
  }
  func clear() { for k in sessions.keys { if sessions[k]?.alert?.kind.rank ?? 0 >= 2 { sessions[k]?.alert = nil } else { sessions[k]?.alert?.seen = true } }; changed() }
  func test() { take(.claude, ["hook_event_name": "Stop", "session_id": "agentpal-test", "last_assistant_message": "This is what it looks like when an agent finishes."], 0, 0, "-") }
}
