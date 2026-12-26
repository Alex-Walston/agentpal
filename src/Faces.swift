// The menu bar icon: a black silhouette of the kind of animal you have picked. macOS turns it white on a dark menu bar.
import AppKit

enum Faces {
  static let size = NSSize(width: 20, height: 18)
  private static var made: [String: NSImage] = [:]

  static func icon(_ kind: String) -> NSImage {
    if let i = made[kind] { return i }
    let i = NSImage(size: size)
    for scale in [1, 2, 3] {
      let r = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(size.width) * scale, pixelsHigh: Int(size.height) * scale, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
      let c = NSGraphicsContext(bitmapImageRep: r)!.cgContext; r.size = size
      c.translateBy(x: 0, y: CGFloat(r.pixelsHigh)); c.scaleBy(x: CGFloat(scale), y: CGFloat(-scale)); draw(kind, Pen(c: c)); i.addRepresentation(r)
    }
    i.isTemplate = true; made[kind] = i; return i
  }

  /// Fills in black and cuts holes. x is measured from the middle, y from the top, in points.
  struct Pen {
    let c: CGContext
    func oval(_ x: CGFloat, _ y: CGFloat, _ rx: CGFloat, _ ry: CGFloat, turn: CGFloat = 0) -> CGPath {
      var t = CGAffineTransform(translationX: 10 + x, y: y).rotated(by: turn * .pi / 180); return CGPath(ellipseIn: CGRect(x: -rx, y: -ry, width: 2 * rx, height: 2 * ry), transform: &t)
    }
    /// A smooth closed shape through these spots.
    func shape(_ v: [(CGFloat, CGFloat)]) -> CGPath {
      let p = CGMutablePath(), n = v.count, at = { (i: Int) in CGPoint(x: 10 + v[(i + n) % n].0, y: v[(i + n) % n].1) }; p.move(to: at(0))
      for i in 0..<n { let a = at(i - 1), b = at(i), d = at(i + 1), e = at(i + 2); p.addCurve(to: d, control1: CGPoint(x: b.x + (d.x - a.x) / 6, y: b.y + (d.y - a.y) / 6), control2: CGPoint(x: d.x - (e.x - b.x) / 6, y: d.y - (e.y - b.y) / 6)) }
      p.closeSubpath(); return p
    }
    /// The same, from its right half: top to bottom.
    func even(_ v: [(CGFloat, CGFloat)]) -> CGPath { shape(v + v.reversed().filter { $0.0 != 0 }.map { (-$0.0, $0.1) }) }
    func fill(_ p: CGPath) { c.setBlendMode(.normal); c.setFillColor(.black); c.addPath(p); c.fillPath() }
    func cut(_ p: CGPath) { c.setBlendMode(.clear); c.addPath(p); c.fillPath() }
    func cut(line v: [(CGFloat, CGFloat)], _ w: CGFloat) { c.setBlendMode(.clear); c.setLineWidth(w); c.setLineCap(.round); c.setLineJoin(.round); c.addLines(between: v.map { CGPoint(x: 10 + $0.0, y: $0.1) }); c.strokePath() }
    /// In front of what is there already, with a gap around it.
    func over(_ p: CGPath, gap: CGFloat = 0.8) { c.setBlendMode(.clear); c.setLineWidth(gap * 2); c.setLineJoin(.round); c.addPath(p); c.strokePath(); fill(p) }
    /// A thick line that gets thinner towards its end.
    func limb(_ v: [(CGFloat, CGFloat)], _ from: CGFloat, _ to: CGFloat) {
      let n = v.count - 1; for i in 0..<n { for k in 0...12 { let q = CGFloat(k) / 12, a = v[max(i - 1, 0)], b = v[i], d = v[i + 1], e = v[min(i + 2, n)], r = from + (to - from) * (CGFloat(i) + q) / CGFloat(n)
        let f = { (a: CGFloat, b: CGFloat, d: CGFloat, e: CGFloat) in b + (d - a) / 2 * q + (a - 2.5 * b + 2 * d - e / 2) * q * q + (1.5 * (b - d) + (e - a) / 2) * q * q * q }; fill(oval(f(a.0, b.0, d.0, e.0), f(a.1, b.1, d.1, e.1), r, r)) } }
    }
    func both(_ f: (CGFloat) -> Void) { f(1); f(-1) }
    func eyes(_ x: CGFloat, _ y: CGFloat, _ r: CGFloat = 1.15) { both { cut(oval($0 * x, y, r, r)) } }
  }

  private static func draw(_ kind: String, _ p: Pen) {
    switch kind {
    case "pup":
      p.fill(p.even([(0, 2.6), (4, 3.4), (5.6, 7), (5, 11.6), (3.4, 15.4), (0, 16.8)]))
      p.both { s in p.over(p.shape([(s * 3.6, 2.4), (s * 6.4, 2.6), (s * 8.4, 6.4), (s * 8.8, 10.4), (s * 6.8, 11.8), (s * 5.2, 9), (s * 4.6, 5.4)])) }
      p.eyes(2.3, 8.6); p.cut(p.oval(0, 12.2, 1.7, 1.2))
    case "pug":
      p.fill(p.even([(0, 2.4), (5, 3.2), (7.4, 7.6), (7, 12.4), (4, 16), (0, 16.8)]))
      p.both { s in p.over(p.shape([(s * 3.6, 1.8), (s * 7.4, 1.8), (s * 9.2, 5), (s * 8.4, 8.2), (s * 6.4, 6.4)])); p.cut(p.oval(s * 3.7, 9, 2, 2)); p.fill(p.oval(s * 3.7, 9, 1.05, 1.05)) }
      p.cut(line: [(-1.7, 5), (0, 4.2), (1.7, 5)], 0.8); p.cut(p.oval(0, 11, 1.3, 0.85)); p.cut(line: [(-2.1, 14.2), (-1, 13.3), (1, 13.3), (2.1, 14.2)], 0.8)
    case "husky":
      p.fill(p.even([(0, 4), (2.4, 3.8), (4.6, 0.8), (5.8, 1), (6.4, 6), (7.4, 10.4), (5, 13.6), (2.4, 16.6), (0, 17.2)]))
      p.cut(p.even([(0, 7.4), (1.4, 6.6), (3.6, 6), (5.2, 7.8), (5, 11), (3, 13.6), (1.4, 15.4), (0, 15.8)]))
      p.fill(p.even([(0, 5), (0.9, 6), (0.7, 9), (0, 10.4)])); p.both { p.fill(p.oval($0 * 2.9, 9, 1.1, 1.1)) }; p.fill(p.oval(0, 12.4, 1.5, 1.05))
    case "corgi":
      p.fill(p.even([(0, 5.6), (2.2, 5.2), (5.2, 0.6), (7.4, 0.6), (7.6, 4.6), (6.5, 8), (6.4, 11.4), (4, 14.4), (2, 16.8), (0, 17.2)]))
      p.cut(p.even([(0, 6.6), (0.7, 7), (0.9, 10), (2.4, 12.4), (1.8, 14.8), (0, 15.8)])); p.both { s in p.cut(p.shape([(s * 5.4, 2.6), (s * 6.4, 2.6), (s * 6.2, 4.8), (s * 5, 5.6)])) }
      p.eyes(3.3, 9.4, 1.05); p.fill(p.oval(0, 13, 1.35, 0.95))
    case "dalmatian":
      p.fill(p.even([(0, 2.2), (4, 3), (5.6, 7), (5, 11.6), (3.6, 15.4), (0, 16.8)]))
      p.both { s in p.over(p.shape([(s * 3.8, 1.6), (s * 6.6, 1.4), (s * 9, 4.6), (s * 9, 8.4), (s * 7, 9.4), (s * 5.4, 6.8)])) }
      p.eyes(2.3, 8.8); p.cut(p.oval(0, 12.4, 1.6, 1.1)); p.cut(p.oval(-1.2, 5, 0.9, 0.75)); p.cut(p.oval(1.9, 5.6, 0.6, 0.6)); p.cut(p.oval(3.4, 12, 0.65, 0.65)); p.cut(p.oval(-3.3, 13, 0.75, 0.65)); p.cut(p.oval(7.2, 5, 0.75, 0.75)); p.cut(p.oval(-7.4, 6.4, 0.75, 0.75))
    case "dachshund":
      p.fill(p.even([(0, 1.8), (3.4, 2.6), (4.6, 6), (3.6, 9.6), (2.8, 14.4), (0, 17.2)]))
      p.both { s in p.over(p.shape([(s * 3.2, 2.6), (s * 5.8, 3.4), (s * 7.8, 8), (s * 8.2, 13), (s * 6.2, 14.8), (s * 4.6, 12), (s * 4.4, 7)])) }
      p.eyes(1.9, 7.4, 1.05); p.cut(p.oval(0, 14, 1.5, 1.05))
    case "bunny":
      p.fill(p.oval(0, 12.6, 5.6, 4.9)); p.both { s in p.fill(p.oval(s * 2.7, 5.4, 1.75, 5.1, turn: s * 9)); p.cut(p.oval(s * 2.85, 4.9, 0.55, 2.9, turn: s * 9)) }
      p.eyes(2.5, 12); p.cut(p.even([(0, 14.8), (0.9, 14), (0, 13.8)]))
    case "hamster":
      p.both { s in p.fill(p.oval(s * 5, 3.9, 2.1, 2.2)); p.cut(p.oval(s * 5.1, 3.9, 0.85, 0.9)) }
      p.fill(p.even([(0, 3.4), (4, 3.9), (6.4, 6.8), (9.4, 11.4), (7.8, 15.6), (0, 16.4)]))
      p.eyes(3, 8.4, 1.1); p.both { p.cut(p.oval($0 * 6, 11.8, 1.3, 0.9)) }; p.cut(p.oval(0, 10.6, 0.95, 0.65))
      p.cut(CGPath(roundedRect: CGRect(x: 8.75, y: 12.1, width: 2.5, height: 2.3), cornerWidth: 0.5, cornerHeight: 0.5, transform: nil)); p.fill(CGPath(rect: CGRect(x: 9.8, y: 12, width: 0.4, height: 2.5), transform: nil))
    case "bird":
      p.fill(p.oval(0, 10.4, 6.9, 6.6)); p.fill(p.oval(0, 3, 0.95, 2.5)); p.both { p.fill(p.oval($0 * 1.7, 3.4, 0.85, 2.1, turn: $0 * 32)) }
      p.eyes(3.4, 9.2, 1.2); p.cut(p.even([(0, 9.6), (1.5, 10.8), (1, 12.4), (0, 14)])); p.cut(line: [(-1.6, 11), (1.6, 11)], 0.3)
    case "gator":
      p.fill(p.shape([(-9.2, 9), (-8, 4.8), (-5.6, 2.8), (-3, 3.6), (-1.4, 5.8), (2.8, 6.4), (6, 5), (8.6, 5.4), (9.5, 7.4), (8, 8.7), (2, 8.9), (-3.4, 10.2), (2, 12.9), (7.8, 13.2), (8.7, 14.6), (6.6, 15.8), (-2, 16.2), (-7.6, 14.6)]))   // from the side, with its mouth open
      for (x, y, d) in [(-0.2, 9.1, 2.0), (2.6, 8.6, 2.2), (5.4, 8.5, 2.2), (7.9, 8.2, 2.2), (1.4, 13.0, -1.6), (4.1, 13.3, -1.8), (6.8, 13.4, -1.8)] as [(CGFloat, CGFloat, CGFloat)] { let t = CGMutablePath(); t.addLines(between: [CGPoint(x: 9 + x, y: y), CGPoint(x: 11 + x, y: y), CGPoint(x: 10 + x, y: y + d)]); t.closeSubpath(); p.fill(t) }
      p.cut(p.oval(-5, 5.9, 1.5, 1.5)); p.fill(p.oval(-5, 5.9, 0.5, 1.3)); p.cut(p.oval(7.6, 6.5, 0.55, 0.45))
    case "gecko":                                         // from above
      p.limb([(0, 10.6), (0.1, 13), (1.2, 15.6), (3.2, 16.6), (5, 16)], 1.7, 0.55)
      p.fill(p.even([(0, 0.6), (2.8, 1.5), (3.5, 4), (2, 6), (2.7, 8.6), (1.8, 11.2), (0, 12)])); p.eyes(2, 3.4, 0.85)
      p.both { s in
        p.limb([(s * 1.4, 7), (s * 4.6, 7.2), (s * 6.2, 4.6)], 0.95, 0.85); p.limb([(s * 1.4, 9.8), (s * 4.8, 9.2), (s * 6.6, 11.8)], 0.95, 0.85)
        for (x, y, t) in [(5.4, 3.7, -40), (7.2, 3.8, 35), (5.9, 12.7, 40), (7.6, 12.4, -35)] as [(CGFloat, CGFloat, CGFloat)] { p.fill(p.oval(s * x, y, 0.75, 1.35, turn: s * t)) }
      }
    case "capybara":                                      // from the side, an orange on its head
      p.fill(p.shape([(-9.5, 8), (-8.6, 6.2), (-5.4, 4.9), (-2.4, 4.9), (0, 6), (3.4, 6.2), (7.4, 7.4), (9.3, 10.6), (8.8, 14), (5, 15.2), (-1, 15.2), (-3.4, 13.6), (-5, 12.6), (-8.6, 12.4), (-9.6, 10.6)]))
      p.fill(p.oval(-1.4, 4.9, 1.1, 1.2)); for x in [-2.2, 0.4, 5, 7.4] as [CGFloat] { p.fill(CGPath(roundedRect: CGRect(x: 10 + x - 1.1, y: 12, width: 2.2, height: 5.2), cornerWidth: 0.9, cornerHeight: 0.9, transform: nil)) }
      p.over(p.oval(-4.4, 3, 2, 2), gap: 0.6); p.fill(p.oval(-3.2, 0.8, 1.2, 0.6, turn: -20))
      p.cut(p.oval(-5, 7.6, 0.85, 0.85)); p.cut(p.oval(-8.5, 8, 0.5, 0.45)); p.cut(line: [(-9.4, 10.6), (-7, 10.5)], 0.55)
    case "wombat":                                        // a broad, flat head and a very big nose
      p.both { p.fill(p.shape([($0 * 4.2, 5.6), ($0 * 5, 2.8), ($0 * 7, 1.9), ($0 * 8, 3.8), ($0 * 7.4, 6.8)])) }
      p.fill(p.even([(0, 4), (4.6, 4), (8, 6.4), (9.2, 10.6), (7.4, 14.2), (3.6, 16), (0, 16.4)]))
      p.eyes(5, 8.6, 0.95); p.cut(p.even([(0, 6.6), (2.6, 7.4), (3.6, 10.6), (2.8, 13.8), (0, 14.6)])); p.fill(p.even([(0, 7.9), (2.2, 8.3), (2.4, 10.2), (1, 11.6), (0, 11.8)])); p.fill(p.oval(0, 12.4, 0.35, 1))
    case "frog":
      p.both { p.fill(p.oval($0 * 4.4, 5, 2.9, 2.9)) }; p.fill(p.even([(0, 5.4), (4, 5), (7.6, 7.4), (9.2, 11), (7, 14.6), (0, 16)]))
      p.both { p.cut(p.oval($0 * 4.4, 4.9, 1.75, 1.75)); p.fill(p.oval($0 * 4.4, 4.9, 1.3, 0.65)) }
      p.cut(line: [(-6.6, 10.4), (-4, 12.2), (0, 12.9), (4, 12.2), (6.6, 10.4)], 0.9); p.both { p.cut(p.oval($0 * 0.9, 8.6, 0.4, 0.35)) }
    case "axolotl":
      p.both { s in p.limb([(s * 4, 7), (s * 5.8, 4.6), (s * 6.4, 2)], 1.1, 1.25); p.limb([(s * 4.6, 9), (s * 7, 7.6), (s * 8.7, 6)], 1, 1.15); p.limb([(s * 4.6, 11), (s * 7, 11), (s * 8.8, 10.4)], 1, 1.1) }
      p.over(p.even([(0, 4.8), (4, 5.6), (6, 9), (5.4, 12.8), (3, 15), (0, 15.6)]), gap: 0.6)
      p.eyes(3.6, 9.4, 0.95); p.cut(line: [(-2.4, 11.8), (-1.2, 12.6), (0, 12.9), (1.2, 12.6), (2.4, 11.8)], 0.8)
    case "yippee":
      p.fill(p.even([(0, 11), (3.8, 11), (4.6, 14.2), (4.5, 16.6), (3, 17.2), (1.5, 15.8), (0, 15.5)]))
      p.over(p.shape([(0, 0.8), (4.6, 1.7), (7, 4.8), (7.9, 7), (6.6, 9), (3.8, 11.8), (0, 12.6), (-4, 11.8), (-6.8, 8.6), (-7, 4.8), (-4.6, 1.7)]), gap: 0.7)
      p.both { p.cut(p.oval(0.4 + $0 * 2.9, 7, 1.5, 2.1)) }; p.cut(line: [(-0.4, 10.5), (1.2, 10.5)], 0.8)
    default:                                              // cat
      let h = CGMutablePath(), at = { (x: CGFloat, y: CGFloat) in CGPoint(x: x + 0.5, y: y) }
      h.move(to: at(3, 1.4)); h.addCurve(to: at(7, 4.6), control1: at(4.4, 2), control2: at(5.8, 3.4)); h.addCurve(to: at(12, 4.6), control1: at(8.6, 4.2), control2: at(10.4, 4.2))
      h.addCurve(to: at(16, 1.4), control1: at(13.2, 3.4), control2: at(14.6, 2)); h.addCurve(to: at(9.5, 16.8), control1: at(18.6, 10), control2: at(17, 16.8)); h.addCurve(to: at(3, 1.4), control1: at(2, 16.8), control2: at(0.4, 10)); h.closeSubpath()
      p.fill(h); p.both { p.cut(p.oval($0 * 2.9, 10, 2, 2)); p.fill(p.oval($0 * 2.9, 10, 1.05, 1.05)) }
    }
  }
}
