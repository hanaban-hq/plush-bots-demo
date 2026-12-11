"use strict";
var PlushBots = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all2) => {
    for (var name in all2)
      __defProp(target, name, { get: all2[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/index.ts
  var index_exports = {};
  __export(index_exports, {
    BOT_TYPES: () => BOT_TYPES,
    DEFAULTS: () => DEFAULTS,
    SHAPES: () => SHAPES,
    boxStyle: () => boxStyle,
    createBot: () => createBot
  });

  // src/color.ts
  var hexToRgb = (hex) => {
    const h = hex.replace("#", "");
    const full = h.length === 3 ? [...h].map((c) => c + c).join("") : h;
    const n = parseInt(full, 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
  };
  var mix = (a, b, t) => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
  ];
  var css = (c, a = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;

  // src/sdf.ts
  var circle = (cx, cy, r) => (x, y) => Math.hypot(x - cx, y - cy) - r;
  var ellipse = (cx, cy, rx, ry) => (x, y) => (Math.hypot((x - cx) / rx, (y - cy) / ry) - 1) * Math.min(rx, ry);
  var box = (cx, cy, hw, hh, r = 0) => (x, y) => {
    const qx = Math.abs(x - cx) - hw + r;
    const qy = Math.abs(y - cy) - hh + r;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
  };
  var taper = (cx, yBig, rBig, ySmall, rSmall) => (x, y) => {
    const px = Math.abs(x - cx);
    const py = yBig - y;
    const h = yBig - ySmall;
    const b = (rBig - rSmall) / h;
    const a = Math.sqrt(1 - b * b);
    const k = -b * px + a * py;
    if (k < 0) return Math.hypot(px, py) - rBig;
    if (k > a * h) return Math.hypot(px, py - h) - rSmall;
    return a * px + b * py - rBig;
  };
  var poly = (pts, r = 0) => (x, y) => {
    let d = Infinity;
    let s = 1;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [vx, vy] = pts[i];
      const [ux, uy] = pts[j];
      const ex = ux - vx;
      const ey = uy - vy;
      const wx = x - vx;
      const wy = y - vy;
      const h = Math.min(1, Math.max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey)));
      d = Math.min(d, Math.hypot(wx - ex * h, wy - ey * h));
      const a = y >= vy;
      const b = y < uy;
      const c = ex * wy > ey * wx;
      if (a && b && c || !a && !b && !c) s = -s;
    }
    return s * d - r;
  };
  var ngon = (n, R, rot = 0, cx = 0, cy = 0) => Array.from({ length: n }, (_, k) => {
    const a = rot + k / n * Math.PI * 2;
    return [cx + Math.cos(a) * R, cy + Math.sin(a) * R];
  });
  var starPts = (n, outer, inner, rot = -Math.PI / 2) => Array.from({ length: n * 2 }, (_, k) => {
    const a = rot + k / (n * 2) * Math.PI * 2;
    const r = k % 2 ? inner : outer;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  var polar = (r) => (x, y) => Math.hypot(x, y) - r(Math.atan2(y, x));
  var union = (...s) => (x, y) => Math.min(...s.map((f) => f(x, y)));
  var blend = (k, ...s) => (x, y) => s.reduce((acc, f) => {
    const b = f(x, y);
    const h = Math.max(k - Math.abs(acc - b), 0) / k;
    return Math.min(acc, b) - h * h * k * 0.25;
  }, Infinity);
  var cut = (a, b, k = 0) => (x, y) => {
    const p = a(x, y);
    const q = b(x, y);
    if (k <= 0) return Math.max(p, q);
    const h = Math.max(k - Math.abs(p - q), 0) / k;
    return Math.max(p, q) + h * h * k * 0.25;
  };

  // src/shapes.ts
  var UP = -Math.PI / 2;
  var mochi = (cheek = 0.9) => blend(0.22, ellipse(0, -0.02, 0.68, 0.52), ellipse(0, 0.3, cheek, 0.52));
  var heart = (s, tip, r) => (x, y) => {
    const px = Math.abs(x) / s;
    const py = (tip - y) / s;
    let d;
    if (px + py > 1) d = Math.hypot(px - 0.25, py - 0.75) - Math.SQRT2 / 4;
    else {
      const m = 0.5 * Math.max(px + py, 0);
      d = Math.sqrt(Math.min(px * px + (py - 1) ** 2, (px - m) ** 2 + (py - m) ** 2)) * Math.sign(px - py);
    }
    return d * s - r;
  };
  var leaf = (x, lean, top) => poly([[x - 0.02, -0.36], [x + lean - 0.08, top], [x + lean + 0.08, top], [x + 0.02, -0.36]], 0.08);
  var leafShape = (x, y, a, len, w) => Array.from({ length: 16 }, (_, k) => {
    const t = k / 16 * Math.PI * 2;
    const u = (1 - Math.cos(t)) / 2;
    const v = Math.sign(Math.sin(t)) * w * Math.sin(u * Math.PI) ** 0.7;
    const along = u * len;
    return [x + along * Math.sin(a) + v * Math.cos(a), y + along * Math.cos(a) - v * Math.sin(a)];
  });
  var dinoPlates = [
    [[-0.13, -0.54], [0, -0.9], [0.13, -0.54]],
    [[-0.42, -0.46], [-0.34, -0.8], [-0.14, -0.56]],
    [[0.42, -0.46], [0.34, -0.8], [0.14, -0.56]]
  ];
  var roundEars = (x, y, r) => union(...[-1, 1].map((s) => blend(0.14, circle(s * x, y, r), circle(s * x * 0.6, y + r * 1.4, r))));
  var blazeSide = Array.from({ length: 13 }, (_, i) => {
    const t = i / 12;
    const u = 1 - t;
    const at = (a, b, c, d) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
    return [at(0.01, 0.08, 0.2, 0.6), at(-0.5, -0.24, 0.18, 0.385)];
  });
  var corgiBlaze = [...blazeSide, [0.5, 0.55], [-0.5, 0.55], ...blazeSide.map(([x, y]) => [-x, y]).reverse()];
  var catPatches = [
    // Big enough to cover the ears and the whole top of the head.
    // Black last, so the orange edge never shows as a thin sliver inside the black patch.
    ["circle", 0.58, -0.64, 0.58, "#f2b968"],
    ["circle", -0.58, -0.66, 0.6, "#3a353c"]
  ];
  var foxEar = (s) => poly([[s * 0.72, -0.2], [s * 0.64, -1], [s * 0.2, -0.52]], 0.1);
  var corgiEar = (s) => poly([[s * 0.8, -0.1], [s * 0.82, -1], [s * 0.28, -0.5]], 0.12);
  var catEar = (s) => poly([[s * 0.66, -0.26], [s * 0.6, -0.8], [s * 0.22, -0.5]], 0.11);
  var SKIN = "#ffe2cc";
  var PERSON_SKIN = "#ffebdd";
  var personHead = ellipse(0, 0.06, 0.82, 0.76);
  var personFace = { y: 0.26, gap: 0.46, scale: 1.15, shine: true, cheeks: "rgba(255,135,135,0.5)", mouth: "tiny", mouthY: 0.15 };
  var hairCap = (color, bangs, sides = 0.36) => [
    ["ellipse", 0, -0.5, 1, 0.46, color],
    // Hair down the sides, so a turned head shows hair rather than a bare temple.
    ["ellipse", -0.8, -0.44 + sides, 0.26, sides, color],
    ["ellipse", 0.8, -0.44 + sides, 0.26, sides, color],
    ...bangs.map((x) => ["circle", x, -0.1, 0.16, color])
  ];
  var partedHair = (color, part, jaw = 0.42, peak = 0.3) => {
    const line = Array.from({ length: 29 }, (_, i) => {
      const x = -0.98 + i * 0.07;
      const d = Math.min(1, Math.abs(x - part) / (0.72 + Math.sign(x - part) * part * 0.6));
      const y = -peak + peak * Math.sin(d * Math.PI / 2);
      return [x, Math.abs(x) > 0.7 ? y + (jaw - y) * ((Math.abs(x) - 0.7) / 0.28) : y];
    });
    return ["poly", [...line, [0.98, -1.3], [-0.98, -1.3]], color];
  };
  var personEars = (extra = []) => ({
    sdf: union(circle(-0.84, 0.2, 0.13), circle(0.84, 0.2, 0.13), ...extra),
    at: [0.84, 0.2],
    color: SKIN,
    inner: [-1, 1].map((s) => ["circle", s * 0.85, 0.2, 0.06, "#f6c4ae"])
  });
  var smileLine = (s, color = "rgba(190,130,110,0.4)") => {
    const pts = Array.from({ length: 9 }, (_, i) => {
      const t = i / 8;
      return [s * (0.13 + 0.08 * Math.sin(t * 1.5)), 0.47 + t * 0.17, 0.012 * Math.sin(t * Math.PI) + 3e-3];
    });
    return ["poly", [...pts.map(([x, y, w]) => [x - s * w, y]), ...pts.reverse().map(([x, y, w]) => [x + s * w, y])], color];
  };
  var SHAPES = {
    boy: {
      // A round soft cut with even bangs and one tuft sticking up on top.
      color: PERSON_SKIN,
      sdf: personHead,
      // Short fur, so the chin's edge never reads as a beard.
      fur: 0.35,
      bright: 0.35,
      face: personFace,
      faceDecor: hairCap("#4a3428", [-0.46, -0.15, 0.15, 0.46]),
      back: "#4a3428",
      ears: { sdf: poly(leafShape(0.04, -0.6, Math.PI - 0.45, 0.34, 0.09), 0.02), at: [0, -0.62], color: "#4a3428" }
    },
    girl: {
      capColor: "pink",
      // Soft bangs, a round bun on each side, and a pink ribbon.
      color: PERSON_SKIN,
      sdf: personHead,
      // Short fur, so the chin's edge never reads as a beard.
      fur: 0.35,
      bright: 0.35,
      face: { ...personFace, cheeks: "rgba(255,120,140,0.6)" },
      faceDecor: hairCap("#6b4430", [-0.5, -0.25, 0, 0.25, 0.5]),
      ribbon: [0.44, -0.44],
      back: "#6b4430",
      ears: { sdf: union(circle(-0.74, -0.5, 0.27), circle(0.74, -0.5, 0.27)), at: [0.74, -0.5], color: "#6b4430" }
    },
    dad: {
      // An older dad: short grey hair with a side part, thin grey brows, round glasses and faint smile lines.
      color: PERSON_SKIN,
      sdf: personHead,
      fur: 0.35,
      bright: 0.35,
      face: { ...personFace, glasses: "#2f2a28" },
      faceDecor: [
        partedHair("#756c67", 0.3, 0.12, 0.4),
        ...[-1, 1].map((m) => ["ellipse", m * 0.25, -0.03, 0.1, 0.022, "#756c67"]),
        smileLine(-1),
        smileLine(1)
      ],
      back: "#756c67",
      ears: personEars()
    },
    mom: {
      // An older mum: a grey bob that flares out a little at the ends, parted to one side, with thin grey brows, reading glasses and faint smile lines. The outline itself is wider at the jaw, so the hair is part of the head, not a lump stuck on.
      capColor: "pink",
      color: PERSON_SKIN,
      sdf: blend(0.25, personHead, ellipse(0, 0.3, 0.92, 0.58)),
      fur: 0.35,
      bright: 0.35,
      face: { ...personFace, cheeks: "rgba(235,130,130,0.35)", glasses: "#2f2a28", brows: ["rgba(117,108,103,0.5)"] },
      faceDecor: [
        ["ellipse", 0, 0.2, 1.3, 1.2, "#756c67"],
        ["ellipse", 0, 0.32, 0.8, 0.7, PERSON_SKIN],
        partedHair("#756c67", 0.3, 0.55, 0.36),
        smileLine(-1),
        smileLine(1)
      ],
      back: "#756c67",
      // Ears poke out through the hair.
      ears: {
        sdf: union(circle(-0.93, 0.3, 0.13), circle(0.93, 0.3, 0.13)),
        at: [0.93, 0.3],
        color: SKIN,
        inner: [-1, 1].map((m) => ["circle", m * 0.94, 0.3, 0.06, "#f6c4ae"])
      }
    },
    woman: {
      capColor: "pink",
      // The bride without her crown and veil: hair parted in the middle down to the jaw, pearl earrings and a low bun.
      color: PERSON_SKIN,
      sdf: personHead,
      fur: 0.35,
      bright: 0.35,
      face: { ...personFace, cheeks: "rgba(255,120,140,0.55)", brows: ["rgba(90,58,42,0.5)"] },
      faceDecor: [partedHair("#5a3a2a", 0)],
      back: "#5a3a2a",
      ears: { ...personEars(), heartDrop: { x: 0.87, y: 0.45, size: 0.09, kind: "pearl" } },
      bun: { x: 0, y: 0.5, color: "#5a3a2a", pin: true, slide: 0.62 },
      noSpin: true
    },
    groom: {
      // A neat side part, small ears and a bow tie hanging under the chin.
      color: PERSON_SKIN,
      sdf: personHead,
      // Short fur, so the chin's edge never reads as a beard.
      fur: 0.35,
      bright: 0.35,
      face: { ...personFace, brows: ["#3a2a24", 0.11, 0.85] },
      faceDecor: [partedHair("#3a2a24", -0.3, 0.05, 0.46)],
      bowTie: 0.84,
      rise: 0.05,
      back: "#3a2a24",
      ears: personEars()
    },
    bride: {
      capColor: "pink",
      // Hair parted in the middle down to the jaw, pink pearl earrings, a crown of small white flowers, a low bun and a soft veil behind.
      color: PERSON_SKIN,
      sdf: personHead,
      // Short fur, so the chin's edge never reads as a beard.
      fur: 0.35,
      bright: 0.35,
      face: { ...personFace, cheeks: "rgba(255,120,140,0.55)", brows: ["rgba(90,58,42,0.5)"] },
      faceDecor: [partedHair("#5a3a2a", 0)],
      back: "#5a3a2a",
      // A solid pink heart hangs from each lobe; it is drawn with the ear, so it follows the ear's turn.
      ears: { ...personEars(), heartDrop: { x: 0.87, y: 0.45, size: 0.09 } },
      // The crown follows the head's outline (personHead) so it sits on the hair; a low bun hides behind the head and slides out when it turns.
      flowers: -0.6,
      flowerRing: [0, 0.06, 0.82, 0.76],
      flowerScale: 1.25,
      bun: { x: 0, y: 0.5, color: "#5a3a2a", pin: true, slide: 0.62 },
      veil: true,
      rise: 0.06,
      noSpin: true
    },
    clover: {
      color: "#7ed957",
      sdf: blend(0.12, circle(0, -0.42, 0.46), circle(0.42, 0, 0.46), circle(0, 0.42, 0.46), circle(-0.42, 0, 0.46))
    },
    flower: {
      color: "#ff8fb8",
      sdf: blend(
        0.1,
        circle(0, 0, 0.55),
        ...ngon(6, 0.56, UP).map(([x, y]) => circle(x, y, 0.34))
      )
    },
    star: {
      color: "#f7c948",
      sdf: poly(starPts(5, 0.8, 0.44), 0.14),
      face: { y: 0.08 }
    },
    ghost: {
      color: "#f4f2f8",
      // Dome on top, straight sides, three soft lobes at the hem.
      sdf: cut(
        blend(0.08, circle(0, -0.18, 0.7), box(0, 0.22, 0.7, 0.52, 0.26)),
        (x, y) => y - (0.64 + 0.12 * Math.cos(x / 0.7 * Math.PI * 2)),
        0.12
      ),
      face: { y: -0.12 }
    },
    mech: {
      color: "#93a3b8",
      noSpin: true,
      sdf: union(box(0, 0, 0.7, 0.66, 0.2), box(-0.78, 0, 0.13, 0.24, 0.06), box(0.78, 0, 0.13, 0.24, 0.06)),
      face: { y: -0.02, gap: 0.36, scale: 1, rect: true, color: "#7ff6ff", reach: 0.14, visor: [0.5, 0.21, 0.18, "#2b3445"] }
    },
    circle: { color: "#ff9b54", sdf: circle(0, 0, 0.85) },
    hexagon: { color: "#5c7cfa", sdf: poly(ngon(6, 0.78), 0.12) },
    square: { color: "#b197fc", sdf: box(0, 0, 0.8, 0.8, 0.3), cap: [-0.06, -0.74, -0.2, 1] },
    triangle: {
      color: "#ff6b6b",
      sdf: poly(ngon(3, 0.82, UP, 0, 0.16), 0.18),
      face: { y: 0.3 }
    },
    drop: { color: "#74c0fc", sdf: taper(0, 0.25, 0.62, -0.82, 0.06), face: { y: 0.3 } },
    droid: {
      color: "#d0d7e2",
      sdf: union(box(0, 0.08, 0.72, 0.6, 0.32), circle(-0.76, 0.1, 0.16), circle(0.76, 0.1, 0.16)),
      face: { shine: true, y: 0.08, rect: true, reach: 0.22 },
      parts: [[0, -0.45, 0, -0.92, 0.1]]
    },
    alien: {
      color: "#8ce99a",
      sdf: blend(0.15, ellipse(0, -0.12, 0.85, 0.66), taper(0, -0.1, 0.55, 0.78, 0.16)),
      face: { shine: true, y: 0 },
      parts: [[-0.3, -0.6, -0.5, -0.98, 0.09], [0.3, -0.6, 0.5, -0.98, 0.09]]
    },
    cat: {
      cap: [-0.57, -0.71, -0.35, 0.54],
      // A calico mochi: wide soft head, small round-tipped ears, black and orange patches on top.
      color: "#fbfaf7",
      sdf: mochi(),
      face: { y: 0.18, gap: 0.46, scale: 1.25, mouth: "tiny", mouthY: 0.14, whiskers: true, shine: true },
      faceDecor: catPatches,
      // The back of the head is one plain patch colour, so a spin does not show a white rump under a dark cap.
      back: "#f2b968",
      // The ears are separate parts that turn with the head; their patch colours are painted on them.
      ears: {
        sdf: union(catEar(-1), catEar(1)),
        at: [0.45, -0.5],
        color: "#fbfaf7",
        decor: [
          // Big enough to cover each whole ear, so no white shows at its edge.
          ["circle", 0.5, -0.55, 0.5, "#f2b968"],
          ["circle", -0.5, -0.55, 0.5, "#3a353c"]
        ]
      }
    },
    cloud: {
      color: "#e7f0ff",
      sdf: blend(
        0.1,
        circle(-0.5, 0.12, 0.42),
        circle(0.5, 0.12, 0.42),
        circle(-0.12, -0.25, 0.52),
        circle(0.32, -0.12, 0.42),
        box(0, 0.3, 0.8, 0.28, 0.25)
      ),
      face: { shine: true, y: 0.15 }
    },
    pill: {
      color: "#fff0f6",
      face: { shine: true },
      noSpin: true,
      sdf: box(0, 0, 0.92, 0.52, 0.52),
      split: "#f783ac"
    },
    pebble: {
      color: "#adb5bd",
      sdf: polar((a) => 1 / Math.hypot(Math.cos(a) / 0.92, Math.sin(a) / 0.68) + 0.04 * Math.sin(2 * a + 1))
    },
    puddle: {
      cap: [-0.06, -0.1, -0.2, 0.85],
      color: "#3bc9db",
      sdf: (x, y) => ellipse(0, 0.3, 0.98, 0.45)(x, y) - (0.04 * Math.sin(4 * Math.atan2(y - 0.3, x)) + 0.03 * Math.sin(7 * Math.atan2(y - 0.3, x) + 1)),
      face: { y: 0.28 }
    },
    // Extras beyond the usual set
    heart: {
      cap: [-0.42, -0.66, -0.4, 0.7],
      color: "#ff8787",
      sdf: heart(1.42, 0.86, 0.07),
      face: { y: -0.08 }
    },
    bear: {
      // A wide round head, big ears at the top corners with a pale inside, a tan muzzle and big pink cheeks.
      color: "#b07a50",
      sdf: ellipse(0, 0.12, 0.84, 0.7),
      face: { shine: true, y: 0.08, gap: 0.5, scale: 1.1, color: "#2a1a14", cheeks: "rgba(240,130,130,0.6)", nose: [0.17, 0.085, 0.058, "#2a1a14", "oval"], mouth: "cat", muzzle: [0.26, 0.28, 0.21, "#e8b88e", "", "plain"] },
      ears: { sdf: roundEars(0.62, -0.44, 0.3), at: [0.62, -0.44], inner: [
        ["circle", -0.62, -0.44, 0.17, "#e8b88e"],
        ["circle", 0.62, -0.44, 0.17, "#e8b88e"]
      ] }
    },
    bunny: {
      cap: [-0.3, -1, -0.12, 0.38],
      // A pear-shaped head, wider at the bottom, two long ears with a big pink inside, a tiny pink nose and round cheeks.
      color: "#fbf0ee",
      sdf: blend(0.3, ellipse(0, 0.04, 0.6, 0.56), ellipse(0, 0.34, 0.82, 0.5)),
      face: { shine: true, y: 0.3, gap: 0.5, scale: 1.2, color: "#3a2a2a", cheeks: "rgba(245,150,160,0.55)", nose: [0.1, 0.05, 0.035, "#f0a0a0", "oval"], mouth: "w" },
      ears: { sdf: union(ellipse(-0.34, -0.66, 0.2, 0.5), ellipse(0.34, -0.66, 0.2, 0.5)), at: [0.34, -0.66], inner: [
        ["ellipse", -0.34, -0.66, 0.11, 0.34, "#f6b7bd"],
        ["ellipse", 0.34, -0.66, 0.11, 0.34, "#f6b7bd"]
      ] }
    },
    mushroom: {
      color: "#ff6b6b",
      sdf: blend(0.06, cut(ellipse(0, -0.12, 0.95, 0.72), (_, y) => y - 0.14, 0.08), box(0, 0.47, 0.48, 0.4, 0.2)),
      face: { shine: true, y: 0.42, gap: 0.3, scale: 0.95, cheeks: "rgba(255,130,150,0.45)" },
      decor: [["rect", 0, 0.57, 0.65, 0.43, 0, "#fff1dc"]],
      faceDecor: [
        ["circle", -0.45, -0.35, 0.14, "#ffffff"],
        ["circle", 0.15, -0.58, 0.11, "#ffffff"],
        ["circle", 0.52, -0.18, 0.13, "#ffffff"],
        ["circle", -0.08, -0.12, 0.08, "#ffffff"]
      ]
    },
    diamond: {
      color: "#99e9f2",
      sdf: poly([[0, -0.86], [0.72, 0], [0, 0.86], [-0.72, 0]], 0.12),
      face: { y: 0.04 }
    },
    onigiri: {
      color: "#f8f9fa",
      sdf: poly(ngon(3, 0.72, UP, 0, 0.18), 0.3),
      face: { y: 0.06 },
      faceDecor: [["rect", 0, 0.8, 0.24, 0.2, 0.04, "#2b3a2e"]]
    },
    slime: {
      // A green drop pulled into a nub on top, diamond-pupil eyes and a cat mouth.
      color: "#3ec93a",
      sdf: blend(0.26, cut(ellipse(0, 0.24, 0.84, 0.64), (_, y) => y - 0.78, 0.16), taper(0, -0.1, 0.34, -0.52, 0.09)),
      face: { y: 0.18, gap: 0.64, scale: 1.45, round: true, color: "#0b0f0b", shine: "star", mouth: "cat", mouthY: 0.1 }
    },
    panda: {
      cap: [-0.5, -0.62, -0.45, 0.62],
      color: "#f5f5f2",
      sdf: mochi(0.88),
      face: {
        y: 0.16,
        gap: 0.46,
        scale: 0.85,
        color: "#0b0b0e",
        lines: "#ffffff",
        shine: true,
        patches: [0.12, 0.15, "#4a4a55"],
        cheeks: "rgba(255,140,165,0.4)",
        nose: [0.15, 0.055, 0.038, "#2b2b30", "oval"],
        mouth: "cat"
      },
      ears: { sdf: roundEars(0.5, -0.5, 0.2), at: [0.5, -0.5], color: "#33333b" }
    },
    hamster: {
      cap: [-0.52, -0.74, -0.3, 0.46],
      // A mochi hamster like the squirrel: a wide bottom with full cheek pouches, a warm orange top over a white lower face,
      // pink-lined ears and a sunflower seed tossed on its head.
      color: "#f2be86",
      back: "#f2be86",
      sdf: mochi(1),
      face: {
        y: 0.12,
        gap: 0.5,
        scale: 1.2,
        color: "#3a1f1c",
        shine: true,
        cheeks: "rgba(240,120,130,0.6)",
        nose: [0.12, 0.05, 0.035, "#e8798f", "tri"],
        mouth: "cat"
      },
      ears: { sdf: roundEars(0.48, -0.54, 0.21), at: [0.48, -0.54], inner: [
        ["circle", -0.49, -0.52, 0.14, "#f29bb0"],
        ["circle", 0.49, -0.52, 0.14, "#f29bb0"],
        ["circle", -0.5, -0.48, 0.065, "#fff1f1"],
        ["circle", 0.5, -0.48, 0.065, "#fff1f1"]
      ] },
      // The white starts just under the eyes, as on a real hamster's face.
      faceDecor: [["ellipse", 0, 0.6, 1.2, 0.5, "#fff4ef"]],
      seed: -0.56
    },
    chick: {
      // A plump round chick in a yellow cap: little wings, a small oval beak and two hair-thin legs.
      color: "#ffe15a",
      bright: 0.3,
      sdf: blend(0.24, ellipse(0, 0.1, 0.76, 0.78), ellipse(-0.8, 0.4, 0.18, 0.22), ellipse(0.8, 0.4, 0.18, 0.22)),
      legs: [0.3, 0.84],
      hat: -0.4,
      face: { y: 0.16, gap: 0.6, scale: 0.85, round: true, color: "#1a1a1a", shine: true, cheeks: "rgba(255,150,120,0.6)", nose: [0.1, 0.13, 0.08, "#f29a2e", "drop"], mouth: "none" }
    },
    pig: {
      color: "#ffb3c6",
      sdf: ellipse(0, 0.08, 0.84, 0.78),
      ears: {
        sdf: union(poly([[-0.6, -0.34], [-0.74, -0.7], [-0.34, -0.54]], 0.1), poly([[0.6, -0.34], [0.74, -0.7], [0.34, -0.54]], 0.1)),
        at: [0.56, -0.53]
      },
      face: { y: 0.08, gap: 0.5, scale: 1.2, shine: true, cheeks: "rgba(255,120,150,0.35)", mouthY: 0.4, muzzle: [0.26, 0.22, 0.15, "#ff8fab", "#d6336c", "pig"] }
    },
    frog: {
      cap: [-0.4, -0.55, -0.4, 0.62],
      color: "#69db7c",
      sdf: blend(0.14, ellipse(0, 0.2, 0.9, 0.62), circle(-0.38, -0.38, 0.28), circle(0.38, -0.38, 0.28)),
      face: { y: -0.4, gap: 0.76, scale: 1.25, shine: true, cheeks: "rgba(255,140,165,0.5)", mouth: "cat", mouthY: 0.62 }
    },
    radish: {
      color: "#fbfbf6",
      sdf: union(
        ellipse(0, 0.24, 0.74, 0.66),
        leaf(-0.2, -0.12, -0.74),
        leaf(0, 0, -0.86),
        leaf(0.2, 0.12, -0.74)
      ),
      face: { y: 0.22, scale: 1.25, shine: true, cheeks: "rgba(255,140,165,0.45)", mouth: "w" },
      decor: [["rect", 0, -0.8, 0.7, 0.42, 0, "#58b368"]]
    },
    broccoli: {
      color: "#cdeaa6",
      sdf: blend(
        0.12,
        box(0, 0.38, 0.6, 0.52, 0.3),
        circle(-0.5, -0.3, 0.36),
        circle(0, -0.36, 0.4),
        circle(0.5, -0.3, 0.36),
        circle(-0.26, -0.66, 0.32),
        circle(0.26, -0.66, 0.32)
      ),
      face: { y: 0.34, gap: 0.42, scale: 1.1, shine: true, cheeks: "rgba(255,140,150,0.4)" },
      decor: [
        ["circle", -0.5, -0.3, 0.42, "#3f9b48"],
        ["circle", 0, -0.36, 0.46, "#3f9b48"],
        ["circle", 0.5, -0.3, 0.42, "#3f9b48"],
        ["circle", -0.26, -0.66, 0.4, "#3f9b48"],
        ["circle", 0.26, -0.66, 0.4, "#3f9b48"]
      ]
    },
    egg: {
      color: "#fdfcf8",
      sdf: blend(0.3, circle(0, 0.22, 0.72), circle(0, -0.32, 0.52)),
      face: { y: 0.16, gap: 0.38, scale: 1.1, shine: true, cheeks: "rgba(255,140,100,0.45)", mouth: "tiny", muzzle: [0.04, 0.46, 0.46, "#ffcc3d", "", "disc"] }
    },
    garlic: {
      color: "#fbf5ea",
      // A plump bulb that narrows into a short neck, with a green sprout splitting in two on top.
      sdf: union(
        blend(0.32, ellipse(0, 0.32, 0.84, 0.58), taper(0, -0.06, 0.3, -0.66, 0.11)),
        blend(
          0.05,
          poly([[-0.1, -0.62], [-0.3, -1], [-0.14, -1.06], [0.02, -0.66]], 0.06),
          poly([[0.1, -0.62], [0.3, -1], [0.14, -1.06], [-0.02, -0.66]], 0.06)
        )
      ),
      face: { y: 0.32, gap: 0.42, scale: 1.2, shine: true, cheeks: "rgba(255,140,165,0.45)" },
      decor: [["rect", 0, -0.98, 0.5, 0.3, 0, "#7cc24f"]]
    },
    strawberry: {
      cap: [-0.05, -0.8, -0.25, 0.45],
      // Plump and wide, a short round point, a leafy cap sticking up from the top.
      color: "#ff6b7a",
      sdf: blend(0.3, ellipse(0, 0, 0.86, 0.6), circle(0, 0.38, 0.46)),
      // The leaves and stem are one cap, so they stay joined as the head turns.
      ears: {
        sdf: union(
          taper(0, -0.5, 0.06, -0.8, 0.045),
          ...[-1.25, -0.62, 0, 0.62, 1.25].map((a) => poly(leafShape(0, -0.56, a, 0.36, 0.11), 0.02))
        ),
        at: [0, -0.56],
        color: "#5cb85c",
        decor: [["rect", 0, -0.68, 0.05, 0.16, 0.03, "#4a9a4a"]],
        stem: true
      },
      face: { y: 0.1, gap: 0.42, scale: 1.2, shine: true, cheeks: "rgba(255,200,205,0.6)", mouth: "tiny" },
      faceDecor: [
        ...[
          [-0.56, -0.28],
          [0.56, -0.28],
          [-0.32, -0.42],
          [0.32, -0.42],
          [-0.74, 0.04],
          [0.74, 0.04],
          [-0.6, 0.32],
          [0.6, 0.32],
          [-0.36, 0.58],
          [0.36, 0.58],
          [0, 0.72],
          [-0.16, 0.5],
          [0.16, 0.5]
        ].map(([x, y]) => ["ellipse", x, y, 0.024, 0.036, "#ffe9a8"])
      ]
    },
    pepper: {
      cap: [-0.38, -0.78, -0.35, 0.55],
      // A soft bell-shaped body, two round green sprouts on top and little nubs for arms.
      color: "#eef7cf",
      // The nubs melt into the body with a wide blend: a tight one pinches them off into little fins with a bright edge.
      sdf: blend(
        0.22,
        blend(0.2, ellipse(0, 0.06, 0.74, 0.62), ellipse(0, 0.42, 0.8, 0.38)),
        ellipse(-0.84, 0.42, 0.17, 0.13),
        ellipse(0.84, 0.42, 0.17, 0.13)
      ),
      face: { y: 0.26, gap: 0.54, scale: 1.35, shine: true, cheeks: "rgba(255,190,140,0.55)", mouth: "tiny" },
      ears: {
        sdf: union(taper(-0.36, -0.3, 0.17, -0.88, 0.15), taper(0.36, -0.3, 0.17, -0.88, 0.15)),
        at: [0.36, -0.6],
        color: "#5fb94f"
      }
    },
    mouse: {
      cap: [-0.6, -0.62, -0.45, 0.62],
      color: "#e4e0e8",
      sdf: ellipse(0, 0.2, 0.8, 0.68),
      face: { y: 0.18, gap: 0.44, scale: 1.25, shine: true, cheeks: "rgba(255,140,165,0.5)", nose: [0.14, 0.05, 0.04, "#ff8fa8", "oval"], mouth: "w" },
      ears: { sdf: roundEars(0.58, -0.46, 0.3), at: [0.58, -0.46], inner: [
        ["circle", -0.58, -0.46, 0.17, "#ffc4d2"],
        ["circle", 0.58, -0.46, 0.17, "#ffc4d2"]
      ] }
    },
    dino: {
      // A chubby little dinosaur: pointed plates along the top of its head, stubby arms and a cream tummy.
      color: "#bba8f2",
      back: "#bba8f2",
      // Plates keep a tight blend so they stay pointed; the arms melt in softly instead of pinching off.
      sdf: blend(
        0.2,
        blend(0.06, ellipse(0, 0.16, 0.74, 0.76), ...dinoPlates.map((p) => poly(p, 0.08))),
        ellipse(-0.7, 0.38, 0.16, 0.13),
        ellipse(0.7, 0.38, 0.16, 0.13)
      ),
      face: { y: 0, gap: 0.42, scale: 1.2, shine: true, cheeks: "rgba(255,140,170,0.45)", mouth: "w" },
      decor: [
        ...dinoPlates.map((p) => ["poly", p, "#8a72de"])
      ],
      faceDecor: [["ellipse", 0, 0.64, 0.4, 0.28, "#f6efe0"]]
    },
    lizard: {
      // A gecko: a wide flat head, round cheeks out to the sides and a few spots on top.
      color: "#c9e57e",
      sdf: blend(0.16, ellipse(0, 0.16, 0.92, 0.6), circle(-0.8, 0.32, 0.2), circle(0.8, 0.32, 0.2)),
      face: { y: 0.04, gap: 0.6, scale: 1.25, shine: true, cheeks: "rgba(255,150,140,0.45)", mouth: "grin", mouthY: 0.22 },
      faceDecor: [
        ["circle", -0.22, -0.3, 0.06, "#a3c95a"],
        ["circle", 0.12, -0.34, 0.05, "#a3c95a"],
        ["circle", 0.4, -0.22, 0.045, "#a3c95a"],
        ["circle", -0.48, -0.16, 0.04, "#a3c95a"]
      ]
    },
    squirrel: {
      cap: [0, -0.52, -0.2, 0.78],
      // Round mochi cheeks, a cream lower face that turns with the head, forehead stripes and an acorn on top.
      color: "#bd8758",
      back: "#bd8758",
      sdf: mochi(0.94),
      face: {
        y: 0.1,
        gap: 0.5,
        scale: 1.1,
        color: "#3b2618",
        shine: true,
        cheeks: "rgba(245,150,100,0.6)",
        nose: [0.1, 0.055, 0.035, "#3b2618", "tri"],
        mouth: "cat"
      },
      ears: { sdf: roundEars(0.52, -0.5, 0.2), at: [0.52, -0.5], inner: [
        ["circle", -0.54, -0.48, 0.1, "#f8e6c6"],
        ["circle", 0.54, -0.48, 0.1, "#f8e6c6"]
      ] },
      faceDecor: [
        ["ellipse", 0, 0.5, 0.98, 0.4, "#f5dcae"],
        ["ellipse", 0, -0.38, 0.05, 0.16, "#8f5f37"],
        ["ellipse", -0.22, -0.34, 0.045, 0.13, "#8f5f37"],
        ["ellipse", 0.22, -0.34, 0.045, 0.13, "#8f5f37"]
      ],
      acorn: -0.58
    },
    dog: {
      cap: [0, -0.52, -0.2, 0.78],
      // A corgi: a wide golden head with tall upright ears (pink inside), a white blaze running down between the eyes into a white lower face, small round eyes and a tiny nose.
      color: "#efb866",
      sdf: mochi(0.86),
      face: { y: 0.18, gap: 0.56, scale: 1.3, shine: "right", color: "#2a1a14", cheeks: "rgba(240,130,130,0.6)", nose: [0.22, 0.065, 0.045, "#2a1a14", "oval"], mouth: "w" },
      // The back of the head is plain, so a turn never shows the white face on it.
      back: "#efb866",
      backRamp: 0.08,
      faceDecor: [
        ["poly", corgiBlaze, "#fffaf2"],
        ["ellipse", 0, 0.7, 0.86, 0.44, "#fffaf2"]
      ],
      // The ears are separate parts that turn with the head (like the pepper's sprouts), pink inside on the front.
      ears: {
        sdf: union(corgiEar(-1), corgiEar(1)),
        at: [0.55, -0.6],
        // Tall ears drawn again in front bring their shaded root over the head as a dark band: eased toward the ear colour.
        softRoot: true,
        color: "#efb866",
        inner: [
          ["poly", [[0.62, -0.38], [0.74, -0.9], [0.4, -0.55]], "#f3c6c9"],
          ["poly", [[-0.62, -0.38], [-0.74, -0.9], [-0.4, -0.55]], "#f3c6c9"]
        ]
      }
    },
    penguin: {
      // A round penguin: a dark head, a big cream face with a dark notch down to a fat orange beak between small eyes, pink cheeks and no flippers.
      color: "#323234",
      sdf: ellipse(0, 0.1, 0.82, 0.74),
      face: { y: 0.1, gap: 0.62, scale: 0.85, round: true, color: "#1a1a1c", cheeks: "rgba(240,150,150,0.5)", nose: [0.14, 0.13, 0.085, "#f5a623", "oval"], mouth: "none" },
      // The back of the head is plain, so a turn never shows the white face on it.
      back: "#323234",
      backRamp: 0.08,
      // The two lobes round the eyes meet in a soft V by themselves; no dark wedge is painted on, so nothing bends when the head turns.
      faceDecor: [
        ["circle", -0.39, 0.06, 0.37, "#f7f0e3"],
        ["circle", 0.39, 0.06, 0.37, "#f7f0e3"],
        ["ellipse", 0, 0.34, 0.7, 0.42, "#f7f0e3"]
      ]
    },
    fox: {
      cap: [0, -0.52, -0.2, 0.78],
      // An orange fox: a wide soft head with tall pointed ears (dark tips), white cheeks and chin, a small black nose.
      color: "#f08a3c",
      sdf: mochi(),
      face: { y: 0.2, gap: 0.46, scale: 1.2, shine: true, color: "#2a1a1a", cheeks: "rgba(240,130,130,0.45)", nose: [0.2, 0.07, 0.05, "#2a1a1a", "oval"], mouth: "w" },
      // The back of the head is plain, so a turn never shows the white face on it.
      back: "#f08a3c",
      backRamp: 0.08,
      faceDecor: [
        ["circle", -0.42, 0.52, 0.42, "#fff6ec"],
        ["circle", 0.42, 0.52, 0.42, "#fff6ec"],
        ["ellipse", 0, 0.7, 0.6, 0.3, "#fff6ec"]
      ],
      // The ears are separate parts that turn with the head (like the pepper's sprouts), with dark tips painted on them.
      ears: {
        sdf: union(foxEar(-1), foxEar(1)),
        at: [0.5, -0.65],
        softRoot: true,
        color: "#f08a3c",
        decor: [
          ["poly", [[0.52, -0.64], [0.66, -1], [0.34, -0.72]], "#4a2e22"],
          ["poly", [[-0.52, -0.64], [-0.66, -1], [-0.34, -0.72]], "#4a2e22"]
        ]
      }
    }
  };
  var BOT_TYPES = Object.keys(SHAPES);

  // src/field.ts
  var EXTENT = 1.25;
  var THICK = 0.7;
  var DOME_R = 0.14;
  var DOME_H = 0.3;
  var rng = (seed) => () => {
    seed = seed * 16807 % 2147483647;
    return (seed - 1) / 2147483646;
  };
  var blur = (src, N, r) => {
    let a = Float32Array.from(src);
    let b = new Float32Array(a.length);
    const w = r * 2 + 1;
    for (let pass = 0; pass < 3; pass++) {
      for (const horizontal of [true, false]) {
        for (let line = 0; line < N; line++) {
          const idx = (i) => {
            const c = Math.min(N - 1, Math.max(0, i));
            return horizontal ? line * N + c : c * N + line;
          };
          let sum = 0;
          for (let i = -r; i <= r; i++) sum += a[idx(i)];
          for (let i = 0; i < N; i++) {
            b[idx(i)] = sum / w;
            sum += a[idx(i + r + 1)] - a[idx(i - r)];
          }
        }
        ;
        [a, b] = [b, a];
      }
    }
    return a;
  };
  var build = (sdf, seed, N) => {
    const step2 = EXTENT * 2 / N;
    const size = N * N;
    const at = (a, i, j) => a[Math.min(N - 1, Math.max(0, j)) * N + Math.min(N - 1, Math.max(0, i))];
    const d = new Float32Array(size);
    const mask = new Float32Array(size);
    let maxY = 0;
    for (let j = 0; j < N; j++) {
      const y = -EXTENT + (j + 0.5) * step2;
      for (let i = 0; i < N; i++) {
        const v = -sdf(-EXTENT + (i + 0.5) * step2, y);
        d[j * N + i] = v;
        if (v > 0) {
          mask[j * N + i] = 1;
          if (y > maxY) maxY = y;
        }
      }
    }
    const m = blur(mask, N, Math.max(2, Math.round(0.2 / step2)));
    const h = new Float32Array(size);
    for (let k = 0; k < size; k++) {
      if (d[k] <= 0) continue;
      const t = Math.min(1, Math.max(0.02, (m[k] - 0.3) / 0.6));
      const r = Math.min(1, d[k] / DOME_R);
      const a = THICK * Math.sqrt(1 - (1 - t) * (1 - t));
      const b = DOME_H * Math.sqrt(1 - (1 - r) * (1 - r));
      h[k] = (a + b + Math.sqrt((a - b) * (a - b) + 0.01)) / 2;
    }
    const nx = new Float32Array(size);
    const ny = new Float32Array(size);
    const nz = new Float32Array(size);
    const ox = new Float32Array(size);
    const oy = new Float32Array(size);
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const k = j * N + i;
        let gx = -(at(d, i + 1, j) - at(d, i - 1, j));
        let gy = -(at(d, i, j + 1) - at(d, i, j - 1));
        const gl = Math.hypot(gx, gy) || 1;
        gx /= gl;
        gy /= gl;
        ox[k] = gx;
        oy[k] = gy;
        let x;
        let y;
        let z;
        if (d[k] > 0) {
          x = -(at(h, i + 1, j) - at(h, i - 1, j)) / (2 * step2);
          y = -(at(h, i, j + 1) - at(h, i, j - 1)) / (2 * step2);
          z = 1;
        } else {
          x = gx;
          y = gy;
          z = 0.25;
        }
        const l = Math.hypot(x, y, z);
        nx[k] = x / l;
        ny[k] = y / l;
        nz[k] = z / l;
      }
    }
    const rand = rng([...seed].reduce((s, c) => s * 31 + c.charCodeAt(0), 7) % 2147483e3 + N);
    const G = 9;
    const swirl = Array.from({ length: (G + 1) * (G + 1) }, () => (rand() - 0.5) * 1.1);
    const tx = new Float32Array(size);
    const ty = new Float32Array(size);
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const k = j * N + i;
        const u = i / N * G;
        const v = j / N * G;
        const iu = Math.floor(u);
        const iv = Math.floor(v);
        const fu = u - iu;
        const fv = v - iv;
        const s = (a2, b) => swirl[Math.min(G, b) * (G + 1) + Math.min(G, a2)];
        const noise = (s(iu, iv) * (1 - fu) + s(iu + 1, iv) * fu) * (1 - fv) + (s(iu, iv + 1) * (1 - fu) + s(iu + 1, iv + 1) * fu) * fv;
        const edge = Math.min(1, Math.max(0, 1 - d[k] / 0.22));
        const down = Math.PI / 2;
        let out = Math.atan2(oy[k], ox[k]);
        let diff = out - down;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        out = down + diff * edge * 0.85;
        const a = out + noise * (1 - edge * 0.6);
        tx[k] = Math.cos(a);
        ty[k] = Math.sin(a);
      }
    }
    const white = new Float32Array(size);
    for (let k = 0; k < size; k++) white[k] = rand();
    const licOf = (L2) => {
      const out = new Float32Array(size);
      const gain = Math.sqrt(2 * L2 + 1) * 0.55;
      for (let j = 0; j < N; j++) {
        for (let i = 0; i < N; i++) {
          const k = j * N + i;
          let sum = white[k];
          for (const dir of [1, -1]) {
            let x = i + 0.5;
            let y = j + 0.5;
            for (let q = 0; q < L2; q++) {
              const kk = Math.min(N - 1, Math.max(0, Math.floor(y))) * N + Math.min(N - 1, Math.max(0, Math.floor(x)));
              x += tx[kk] * dir;
              y += ty[kk] * dir;
              sum += at(white, Math.floor(x), Math.floor(y));
            }
          }
          out[k] = Math.min(1, Math.max(0, (sum / (2 * L2 + 1) - 0.5) * gain + 0.5));
        }
      }
      return out;
    };
    const lic = licOf(Math.max(3, Math.round(0.05 / step2)));
    const grain = licOf(Math.max(1, Math.round(0.012 / step2)));
    return { N, step: step2, d, h, nx, ny, nz, tx, ty, lic, grain, maxY };
  };
  var cache = /* @__PURE__ */ new Map();
  var fieldOf = (type, N, part = "body") => {
    const key = `${type}:${part}:${N}`;
    let f = cache.get(key);
    const def = SHAPES[type];
    if (!f) cache.set(key, f = build(part === "ears" ? def.ears.sdf : def.sdf, type + part, N));
    return f;
  };
  var sample = (f, a, x, y) => {
    const i = Math.min(f.N - 1, Math.max(0, Math.floor((x + EXTENT) / f.step)));
    const j = Math.min(f.N - 1, Math.max(0, Math.floor((y + EXTENT) / f.step)));
    return a[j * f.N + i];
  };

  // src/shade.ts
  var topTurn = (y) => {
    const t = Math.min(1, Math.max(0, (-y - 0.05) / 0.55));
    return 1 - 0.8 * t * t * (3 - 2 * t);
  };
  var L = (() => {
    const v = [-0.5, -0.62, 0.6];
    const l = Math.hypot(v[0], v[1], v[2]);
    return v.map((c) => c / l);
  })();
  var H = (() => {
    const v = [L[0], L[1], L[2] + 1];
    const l = Math.hypot(v[0], v[1], v[2]);
    return v.map((c) => c / l);
  })();
  var TAU = Math.PI * 2;
  var RIM = 0.2;
  var RIM_WIDTH = 0.07;
  var decorPath = (d) => {
    const p = new Path2D();
    if (d[0] === "circle") p.arc(d[1], d[2], d[3], 0, TAU);
    else if (d[0] === "ellipse") p.ellipse(d[1], d[2], d[3], d[4], 0, 0, TAU);
    else if (d[0] === "rect") p.roundRect(d[1] - d[3], d[2] - d[4], d[3] * 2, d[4] * 2, d[5]);
    else d[1].forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y));
    return p;
  };
  var albedoCache = /* @__PURE__ */ new Map();
  var albedoOf = (type, color, N, part = "body") => {
    const key = `${type}:${color}:${N}:${part}`;
    let a = albedoCache.get(key);
    if (a) return a;
    const c = document.createElement("canvas");
    c.width = N;
    c.height = N;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    const def = SHAPES[type];
    if (part !== "skin") {
      ctx.fillStyle = part === "ears" || part === "earsBack" ? def.ears?.color ?? color : color;
      ctx.fillRect(0, 0, N, N);
    }
    ctx.setTransform(N / (EXTENT * 2), 0, 0, N / (EXTENT * 2), N / 2, N / 2);
    const ears = def.ears?.decor ?? [];
    const decor = { body: def.decor, skin: def.faceDecor, ears: [...ears, ...def.ears?.inner ?? []], earsBack: ears }[part] ?? [];
    for (const d of decor) {
      ctx.fillStyle = d[d.length - 1];
      ctx.fill(decorPath(d));
    }
    a = ctx.getImageData(0, 0, N, N).data;
    albedoCache.set(key, a);
    return a;
  };
  var clamp01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
  var shade = (f, albedo, out, o) => {
    const { d, nx, ny, nz, tx, ty, lic, grain } = f;
    const px = out.data;
    const cy = Math.cos(o.yaw);
    const sy = Math.sin(o.yaw);
    const cp = Math.cos(o.pitch);
    const sp = Math.sin(o.pitch);
    const fabric = o.shading === "fabric";
    const fuzz = 0.045 * o.furLength;
    const perPx = 1 / f.step;
    const { skin } = o;
    const [ty0, tp0] = o.turn ?? [0, 0];
    const tcp = Math.cos(tp0);
    const tsp = Math.sin(tp0);
    const N = f.N;
    const rowCos = new Float32Array(N);
    const rowSin = new Float32Array(N);
    for (let j = 0; j < N; j++) {
      const a = ty0 * topTurn(-EXTENT + (j + 0.5) * f.step) + (o.spin ?? 0);
      rowCos[j] = Math.cos(a);
      rowSin[j] = Math.sin(a);
    }
    for (let k = 0, n = d.length; k < n; k++) {
      const di = d[k];
      let a;
      if (fabric && fuzz > 0) {
        const e = di / fuzz;
        if (e > 0.15) a = 1;
        else if (e < -1) a = 0;
        else a = clamp01((lic[k] - (0.15 - e) / 1.15 * 0.85) * 4);
      } else a = clamp01(di * perPx + 0.5);
      const p = k * 4;
      if (a <= 0) {
        px[p + 3] = 0;
        continue;
      }
      const x = nx[k] * cy + nz[k] * sy;
      const z1 = -nx[k] * sy + nz[k] * cy;
      const y = ny[k] * cp - z1 * sp;
      const z = ny[k] * sp + z1 * cp;
      const ndl = x * L[0] + y * L[1] + z * L[2];
      const ndh = Math.max(0, x * H[0] + y * H[1] + z * H[2]);
      const facing = Math.max(0, z);
      let lit;
      let add = 0;
      if (fabric) {
        const dn = tx[k] * nx[k] + ty[k] * ny[k];
        let ax = tx[k] - nx[k] * dn;
        let ay = ty[k] - ny[k] * dn;
        let az = -nz[k] * dn;
        const al = Math.hypot(ax, ay, az) || 1;
        ax /= al;
        ay /= al;
        az /= al;
        const tX = ax * cy + az * sy;
        const tz1 = -ax * sy + az * cy;
        const tY = ay * cp - tz1 * sp;
        const tZ = ay * sp + tz1 * cp;
        const th = tX * H[0] + tY * H[1] + tZ * H[2];
        const sinTH = Math.sqrt(Math.max(0, 1 - th * th));
        const edge = clamp01(1 - di / 0.1);
        const strand = grain[k] + (lic[k] - grain[k]) * edge;
        const contrast = 0.18 + 0.4 * edge;
        const wrap = clamp01((ndl + 0.55) / 1.55);
        const under = o.soft ? 0 : clamp01(y) * (1 - wrap);
        lit = (o.soft ? 0.55 + 0.55 * wrap : 0.5 + 0.62 * wrap) * (1 - 0.28 * under) * (1 - contrast / 2 + contrast * strand);
        add = (sinTH ** 30 * (0.06 + 0.14 * edge) + (1 - facing) ** 2 * 0.16 * clamp01(1.5 - di / 0.1)) * wrap * (0.6 + 0.4 * strand);
      } else if (o.shading === "plastic") {
        lit = 0.64 + 0.44 * Math.max(0, ndl);
        add = ndh ** 70 * 0.95 + ndh ** 10 * 0.12 + (1 - facing) ** 3 * 0.18;
      } else if (o.shading === "smooth") {
        lit = 0.64 + 0.44 * clamp01((ndl + 0.3) / 1.3);
        add = ndh ** 18 * 0.22;
      } else lit = 1;
      if (o.bright) lit += (1.05 - lit) * o.bright;
      if (fabric) {
        const pale = clamp01((0.2126 * albedo[p] + 0.7152 * albedo[p + 1] + 0.0722 * albedo[p + 2]) / 255 - 0.9) * 10;
        if (pale > 0) lit *= 1 - RIM * pale * clamp01(1 - di / RIM_WIDTH) ** 1.5;
      }
      if (lit > 1) lit = 1 + (lit - 1) * 0.4;
      let r = albedo[p];
      let g = albedo[p + 1];
      let b = albedo[p + 2];
      if (skin) {
        const X = -EXTENT + (k % N + 0.5) * f.step;
        const Y = -EXTENT + (Math.floor(k / N) + 0.5) * f.step;
        const Z = f.h[k];
        const row = Math.floor(k / N);
        const tcy = rowCos[row];
        const tsy = rowSin[row];
        const z12 = -Y * tsp + Z * tcp;
        const ux = X * tcy - z12 * tsy;
        const uy = Y * tcp + Z * tsp;
        const i = Math.floor((ux + EXTENT) / f.step);
        const j = Math.floor((uy + EXTENT) / f.step);
        if (i >= 0 && j >= 0 && i < N && j < N) {
          const q = (j * N + i) * 4;
          const m = skin[q + 3] / 255;
          r += (skin[q] - r) * m;
          g += (skin[q + 1] - g) * m;
          b += (skin[q + 2] - b) * m;
        }
        const back = o.back;
        const zs = X * tsy + z12 * tcy;
        if (back && zs < -0.02) {
          const m = clamp01((-0.02 - zs) / (o.backRamp ?? 0.3));
          r += (back[0] - r) * m;
          g += (back[1] - g) * m;
          b += (back[2] - b) * m;
        }
      }
      if (o.outline && o.shading === "flat") {
        const m = clamp01((o.outline - di) * perPx) * 0.14;
        r -= r * m;
        g -= g * m;
        b -= b * m;
      }
      px[p] = r * lit + add * 255;
      px[p + 1] = g * lit + add * 255;
      px[p + 2] = b * lit + add * 255;
      px[p + 3] = a * 255;
    }
  };

  // src/acorn.ts
  var acornHop = (p) => {
    if (p < 0.7) return 4 * (p / 0.7) * (1 - p / 0.7) * 0.3;
    if (p < 1.05) return 4 * ((p - 0.7) / 0.35) * (1 - (p - 0.7) / 0.35) * 0.06;
    return 0;
  };
  var drawAcornShadow = (ctx, y, up) => {
    const k = Math.max(0, 1 - up * 3);
    if (k <= 0) return;
    ctx.save();
    ctx.translate(0, y + 0.02);
    ctx.scale(1, 0.35);
    const r = 0.2 * (0.6 + 0.4 * k);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, `rgba(60,30,10,${0.35 * k})`);
    g.addColorStop(1, "rgba(60,30,10,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  var drawAcorn = (ctx) => {
    const nut = ctx.createRadialGradient(-0.05, -0.13, 0.01, 0, -0.08, 0.17);
    nut.addColorStop(0, "#ffd88a");
    nut.addColorStop(0.55, "#e39a35");
    nut.addColorStop(1, "#a8661c");
    ctx.beginPath();
    ctx.moveTo(-0.13, -0.17);
    ctx.bezierCurveTo(-0.14, -0.05, -0.06, 0, 0, 0);
    ctx.bezierCurveTo(0.06, 0, 0.14, -0.05, 0.13, -0.17);
    ctx.closePath();
    ctx.fillStyle = nut;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-0.06, -0.11, 0.022, 0.04, 0.3, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.fill();
    const cap = ctx.createRadialGradient(-0.06, -0.25, 0.01, 0, -0.2, 0.18);
    cap.addColorStop(0, "#c08a58");
    cap.addColorStop(1, "#6e4122");
    ctx.beginPath();
    ctx.ellipse(0, -0.19, 0.16, 0.08, 0, Math.PI, 0);
    ctx.quadraticCurveTo(0.165, -0.15, 0.14, -0.155);
    ctx.quadraticCurveTo(0, -0.13, -0.14, -0.155);
    ctx.quadraticCurveTo(-0.165, -0.15, -0.16, -0.19);
    ctx.closePath();
    ctx.fillStyle = cap;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = "rgba(60,30,12,0.3)";
    ctx.lineWidth = 0.012;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 0.06 - 0.08, -0.13);
      ctx.lineTo(i * 0.06 + 0.06, -0.28);
      ctx.moveTo(i * 0.06 + 0.08, -0.13);
      ctx.lineTo(i * 0.06 - 0.06, -0.28);
      ctx.stroke();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(-0.06, -0.225, 0.04, 0.015, -0.2, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,230,200,0.35)";
    ctx.fill();
    ctx.strokeStyle = "#6e4526";
    ctx.lineCap = "round";
    ctx.lineWidth = 0.024;
    ctx.beginPath();
    ctx.moveTo(0, -0.26);
    ctx.quadraticCurveTo(0.02, -0.3, 0.05, -0.31);
    ctx.stroke();
  };
  var drawSeed = (ctx) => {
    const shell = new Path2D();
    shell.moveTo(0, 0);
    shell.bezierCurveTo(-0.11, 0, -0.12, -0.12, -0.07, -0.21);
    shell.quadraticCurveTo(-0.03, -0.29, 0, -0.31);
    shell.quadraticCurveTo(0.03, -0.29, 0.07, -0.21);
    shell.bezierCurveTo(0.12, -0.12, 0.11, 0, 0, 0);
    const dark = ctx.createRadialGradient(-0.04, -0.17, 0.01, 0, -0.12, 0.17);
    dark.addColorStop(0, "#a29ca8");
    dark.addColorStop(1, "#4f4a56");
    ctx.fillStyle = dark;
    ctx.fill(shell);
    ctx.lineWidth = 0.014;
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.stroke(shell);
    ctx.save();
    ctx.clip(shell);
    ctx.strokeStyle = "rgba(245,238,220,0.85)";
    ctx.lineWidth = 0.022;
    ctx.lineCap = "round";
    for (const x of [-0.055, 0.055]) {
      ctx.beginPath();
      ctx.moveTo(x * 1.1, -0.02);
      ctx.quadraticCurveTo(x * 1.2, -0.16, 0, -0.31);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, -0.01);
    ctx.lineTo(0, -0.3);
    ctx.lineWidth = 0.016;
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(-0.045, -0.15, 0.016, 0.045, 0.25, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fill();
  };

  // src/crown.ts
  var drawFlower = (ctx, x, y, r) => {
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 - Math.PI / 2;
      const p = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, r * 0.1, x, y, r * 1.4);
      p.addColorStop(0, "#ffffff");
      p.addColorStop(1, "#efe6dc");
      ctx.fillStyle = p;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#f2c14e";
    ctx.beginPath();
    ctx.arc(x, y, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
  };
  var drawFlowers = (ctx) => {
    const arc = (x) => 0.2 * (x / 0.62) ** 2;
    ctx.fillStyle = "#7fb069";
    for (const x of [-0.46, -0.16, 0.16, 0.46]) {
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(x + s * 0.04, arc(x) - 0.03, 0.06, 0.028, s * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (const [x, r] of [[-0.6, 0.075], [-0.3, 0.09], [0, 0.105], [0.3, 0.09], [0.6, 0.075]]) drawFlower(ctx, x, arc(x), r);
  };
  var drawVeil = (ctx) => {
    const p = new Path2D();
    p.moveTo(-0.5, -0.6);
    p.bezierCurveTo(-0.95, -0.4, -1, 0.4, -1.12, 0.95);
    for (let i = 1; i <= 6; i++) {
      const x0 = -1.12 + (i - 1) * 2.24 / 6;
      const x1 = -1.12 + i * 2.24 / 6;
      p.quadraticCurveTo((x0 + x1) / 2, 1.05, x1, 0.95);
    }
    p.bezierCurveTo(1, 0.4, 0.95, -0.4, 0.5, -0.6);
    p.quadraticCurveTo(0, -0.82, -0.5, -0.6);
    p.closePath();
    const g = ctx.createLinearGradient(-1, -0.6, 1, 1);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(1, "#e9e9f0");
    ctx.fillStyle = g;
    ctx.fill(p);
    ctx.strokeStyle = "rgba(200,198,210,0.7)";
    ctx.lineWidth = 0.02;
    ctx.stroke(p);
    ctx.strokeStyle = "rgba(210,208,220,0.6)";
    ctx.lineWidth = 0.025;
    ctx.lineCap = "round";
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 0.86, 0.2);
      ctx.quadraticCurveTo(s * 0.92, 0.55, s * 0.9, 0.9);
      ctx.stroke();
    }
  };
  var drawRibbon = (ctx) => {
    const pink = ctx.createLinearGradient(-0.18, -0.1, 0.18, 0.1);
    pink.addColorStop(0, "#ffc2d4");
    pink.addColorStop(0.5, "#ff7fa6");
    pink.addColorStop(1, "#e0507e");
    ctx.fillStyle = pink;
    ctx.lineJoin = "round";
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 0.02, 0.02);
      ctx.lineTo(s * 0.09, 0.15);
      ctx.lineTo(s * 0.05, 0.13);
      ctx.lineTo(s * 0.035, 0.16);
      ctx.closePath();
      ctx.fill();
    }
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(s * 0.06, -0.13, s * 0.2, -0.12, s * 0.19, 0);
      ctx.bezierCurveTo(s * 0.2, 0.11, s * 0.06, 0.1, 0, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(s * 0.03, 0);
      ctx.quadraticCurveTo(s * 0.1, -0.04, s * 0.13, 0);
      ctx.quadraticCurveTo(s * 0.1, 0.03, s * 0.03, 0);
      ctx.fillStyle = "rgba(180,40,90,0.3)";
      ctx.fill();
      ctx.fillStyle = pink;
    }
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.045, 0.055, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#f06b96";
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-0.1, -0.05, 0.035, 0.016, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    ctx.fill();
  };
  var drawBowTie = (ctx) => {
    const satin = ctx.createLinearGradient(0, -0.1, 0, 0.1);
    satin.addColorStop(0, "#2a2a30");
    satin.addColorStop(0.5, "#141418");
    satin.addColorStop(1, "#0a0a0c");
    ctx.lineJoin = "round";
    ctx.lineWidth = 0.014;
    ctx.strokeStyle = "rgba(255,255,255,0.3)";
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(s * 0.08, -0.1, s * 0.2, -0.12, s * 0.21, -0.03);
      ctx.quadraticCurveTo(s * 0.23, 0.03, s * 0.21, 0.07);
      ctx.bezierCurveTo(s * 0.2, 0.13, s * 0.08, 0.1, 0, 0);
      ctx.fillStyle = satin;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(s * 0.12, -0.045, 0.06, 0.016, s * -0.25, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.05, 0.06, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#1c1c21";
    ctx.fill();
    ctx.stroke();
  };
  var drawHat = (ctx) => {
    const line = "#b98a1c";
    const dome = new Path2D();
    dome.moveTo(-0.56, 0);
    dome.bezierCurveTo(-0.58, -0.4, -0.3, -0.54, 0, -0.54);
    dome.bezierCurveTo(0.3, -0.54, 0.58, -0.4, 0.56, 0);
    dome.closePath();
    ctx.fillStyle = "#f6d24a";
    ctx.fill(dome);
    ctx.save();
    ctx.clip(dome);
    const mid = new Path2D();
    mid.moveTo(-0.24, 0);
    mid.bezierCurveTo(-0.27, -0.3, -0.13, -0.5, 0, -0.54);
    mid.bezierCurveTo(0.13, -0.5, 0.27, -0.3, 0.24, 0);
    mid.closePath();
    ctx.fillStyle = "#ffee58";
    ctx.fill(mid);
    ctx.strokeStyle = line;
    ctx.lineWidth = 0.022;
    ctx.stroke(mid);
    ctx.restore();
    ctx.lineWidth = 0.022;
    ctx.strokeStyle = line;
    ctx.stroke(dome);
    ctx.beginPath();
    ctx.ellipse(0, -0.55, 0.06, 0.035, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#f6d24a";
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0.01, 0.78, 0.065, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#f2c63c";
    ctx.fill();
    ctx.stroke();
  };
  var drawFlowerRing = (ctx, [cx, cy, rx, ry, tilt = 0], k) => {
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    ctx.translate(-cx, -cy);
    const at = (a, out = 0.03) => [cx + (rx + out) * Math.sin(a), cy - (ry + out) * Math.cos(a)];
    ctx.fillStyle = "#7fb069";
    for (const a of [-0.64, -0.21, 0.21, 0.64]) {
      const [x, y] = at(a, 0);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(x + s * 0.045 * k * Math.cos(a), y + s * 0.045 * k * Math.sin(a), 0.065 * k, 0.03 * k, a + s * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (const [a, r] of [[-0.85, 0.08], [-0.43, 0.095], [0, 0.11], [0.43, 0.095], [0.85, 0.08]]) {
      const [x, y] = at(a);
      drawFlower(ctx, x, y, r * k);
    }
  };
  var drawBun = (ctx, color, pin) => {
    const g = ctx.createRadialGradient(-0.08, -0.1, 0.03, 0, 0, 0.3);
    g.addColorStop(0, "#8a6046");
    g.addColorStop(0.5, color);
    g.addColorStop(1, "#3d271c");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,225,200,0.3)";
    ctx.lineWidth = 0.018;
    ctx.lineCap = "round";
    for (const r of [0.07, 0.13, 0.19]) {
      ctx.beginPath();
      ctx.arc(0.01, 0.01, r, Math.PI * 0.9, Math.PI * 2.1);
      ctx.stroke();
    }
    if (pin) {
      ctx.fillStyle = "#fffaf2";
      ctx.strokeStyle = "#b9a79c";
      ctx.lineWidth = 0.012;
      ctx.beginPath();
      ctx.arc(0.14, -0.1, 0.035, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  };
  var drawHeartDrop = (ctx, x, y, s) => {
    const heart2 = new Path2D();
    heart2.moveTo(x, y + s * 0.95);
    heart2.bezierCurveTo(x - s * 1.5, y + s * 0.1, x - s * 0.9, y - s * 0.85, x, y - s * 0.3);
    heart2.bezierCurveTo(x + s * 0.9, y - s * 0.85, x + s * 1.5, y + s * 0.1, x, y + s * 0.95);
    ctx.strokeStyle = "#d9a53a";
    ctx.lineWidth = s * 0.14;
    ctx.beginPath();
    ctx.moveTo(x, y - s * 0.3);
    ctx.lineTo(x, y - s * 0.85);
    ctx.stroke();
    ctx.fillStyle = "#f3a8bd";
    ctx.strokeStyle = "#c9708c";
    ctx.lineWidth = s * 0.16;
    ctx.lineJoin = "round";
    ctx.fill(heart2);
    ctx.stroke(heart2);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.arc(x - s * 0.42, y - s * 0.12, s * 0.16, 0, Math.PI * 2);
    ctx.fill();
  };
  var drawDrop = (ctx, x, y, s, kind) => {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (kind === "hoop") {
      ctx.strokeStyle = "#e0b04a";
      ctx.lineWidth = s * 0.3;
      ctx.beginPath();
      ctx.arc(x, y + s * 0.2, s * 0.85, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }
    ctx.strokeStyle = "#d9a53a";
    ctx.lineWidth = s * 0.14;
    ctx.beginPath();
    ctx.moveTo(x, y - s * 0.3);
    ctx.lineTo(x, y - s * 0.85);
    ctx.stroke();
    if (kind === "pearl") {
      const g = ctx.createRadialGradient(x - s * 0.3, y - s * 0.05, s * 0.05, x, y + s * 0.2, s * 0.95);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(1, "#dcd3c9");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y + s * 0.2, s * 0.75, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.fillStyle = "#ffd95e";
    ctx.strokeStyle = "#e0a93a";
    ctx.lineWidth = s * 0.14;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2 - Math.PI / 2;
      const r = (i % 2 ? 0.42 : 1.05) * s;
      ctx[i ? "lineTo" : "moveTo"](x + Math.cos(a) * r, y + s * 0.2 + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  // src/nightcap.ts
  var TINTS = { blue: ["#d6e6fb", "#93b4e6"], pink: ["#ffe0ec", "#f3a3c2"] };
  var drawNightcap = (ctx, tint = "blue") => {
    const cone = new Path2D();
    cone.moveTo(0.4, 0);
    cone.bezierCurveTo(0.38, -0.32, 0.12, -0.56, -0.22, -0.52);
    cone.bezierCurveTo(-0.48, -0.48, -0.62, -0.32, -0.68, -0.12);
    cone.bezierCurveTo(-0.58, -0.26, -0.44, -0.3, -0.32, -0.24);
    cone.bezierCurveTo(-0.38, -0.14, -0.42, -0.07, -0.4, 0);
    cone.closePath();
    const blue = ctx.createLinearGradient(-0.3, -0.55, 0.35, 0);
    blue.addColorStop(0, TINTS[tint][0]);
    blue.addColorStop(1, TINTS[tint][1]);
    ctx.fillStyle = blue;
    ctx.fill(cone);
    ctx.save();
    ctx.clip(cone);
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    for (const [x, y] of [[0.22, -0.12], [-0.02, -0.3], [0.18, -0.38], [-0.24, -0.4], [-0.1, -0.1], [-0.46, -0.3]]) {
      ctx.beginPath();
      ctx.arc(x, y, 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    const white = (x, y, r) => {
      const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(1, "#e2e6ee");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };
    for (let i = 0; i <= 6; i++) white(-0.42 + i * 0.14, 0.02 + Math.sin(i * 1.7) * 0.012, 0.1);
    white(-0.69, -0.08, 0.12);
  };
  var drawTwinkle = (ctx, x, y, r) => {
    const gap = r * 0.28;
    ctx.lineWidth = Math.max(1, r * 0.2);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x, y - gap);
    ctx.moveTo(x, y + gap);
    ctx.lineTo(x, y + r * 0.85);
    ctx.moveTo(x - r * 0.9, y);
    ctx.lineTo(x - gap, y);
    ctx.moveTo(x + gap, y);
    ctx.lineTo(x + r * 0.9, y);
    ctx.stroke();
  };

  // src/split.ts
  var tints = /* @__PURE__ */ new WeakMap();
  var tintCanvas = (buf) => {
    let tint = tints.get(buf);
    if (!tint) tints.set(buf, tint = document.createElement("canvas"));
    if (tint.width !== buf.width || tint.height !== buf.height) {
      tint.width = buf.width;
      tint.height = buf.width;
    }
    return tint;
  };
  var tintBody = (buf, color, area, evenOdd = false) => {
    const tint = tintCanvas(buf);
    const N = buf.width;
    const ctx = tint.getContext("2d");
    ctx.globalCompositeOperation = "copy";
    ctx.drawImage(buf, 0, 0);
    ctx.globalCompositeOperation = "multiply";
    ctx.save();
    ctx.setTransform(N / (EXTENT * 2), 0, 0, N / (EXTENT * 2), N / 2, N / 2);
    ctx.beginPath();
    area(ctx);
    ctx.fillStyle = color;
    ctx.fill(evenOdd ? "evenodd" : "nonzero");
    ctx.restore();
    ctx.globalCompositeOperation = "destination-in";
    ctx.drawImage(buf, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    return tint;
  };
  var splitBody = (buf, color, c, yaw, pitch) => {
    const front = Math.cos(yaw) >= 0 ? 1 : -1;
    const lean = -Math.sin(yaw) * Math.sin(pitch) * 0.8;
    return tintBody(buf, color, (ctx) => {
      const top = c.x + lean * (-2 - c.y);
      const bottom = c.x + lean * (2 - c.y);
      const side = -EXTENT * 1.2 * front;
      ctx.moveTo(top, -2);
      ctx.lineTo(bottom, 2);
      ctx.lineTo(side, 2);
      ctx.lineTo(side, -2);
      ctx.closePath();
    });
  };

  // src/face.ts
  var TAU2 = Math.PI * 2;
  var project = (f, x, y, yaw, pitch) => {
    const z = sample(f, f.h, x, y);
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const x1 = x * cy + z * sy;
    const z1 = -x * sy + z * cy;
    const nx = sample(f, f.nx, x, y);
    const ny = sample(f, f.ny, x, y);
    const nz = sample(f, f.nz, x, y);
    const nz1 = -nx * sy + nz * cy;
    return { x: x1, y: y * cp - z1 * sp, fore: ny * sp + nz1 * cp };
  };
  var curve = (fore) => Math.pow(Math.max(fore, 0), 0.6);
  var layoutFace = (f, face, yaw, pitch, lead) => {
    const sc = face.scale ?? 1.45;
    const gap = face.gap ?? 0.46;
    const fy = face.y ?? 0.02;
    const ew = 0.095 * sc;
    const eh = face.round ? ew : 0.12 * sc;
    const lk = face.visor ? 0.35 : 1;
    const width = (fore) => face.visor ? 1 : curve(fore);
    const glance = face.visor ? 1 : 0;
    const feat = (x, y, follow = true) => ({
      x,
      y,
      to: project(f, x + (follow ? lead[0] * 0.1 * lk * glance : 0), y + (follow ? lead[1] * 0.07 * lk * glance : 0), yaw, pitch)
    });
    const at = (F, t2) => ({ x: F.x + (F.to.x - F.x) * t2, y: F.y + (F.to.y - F.y) * t2, fore: F.to.fore });
    const room = (x, y, hw, hh) => Math.min(sample(f, f.d, x - hw, y), sample(f, f.d, x + hw, y), sample(f, f.d, x, y - hh), sample(f, f.d, x, y + hh));
    const eyeF = [-1, 1].map((side) => feat(side * gap / 2, fy));
    const plate = face.visor ? feat(0, fy, false) : null;
    const snout = face.muzzle ? feat(0, fy + face.muzzle[0], false) : null;
    const fits = (t2) => {
      const parts = plate ? [[plate, face.visor[0], face.visor[1]]] : eyeF.map((F) => [F, ew, eh]);
      if (snout) parts.push([snout, face.muzzle[1], face.muzzle[2]]);
      return parts.every(([F, hw, hh]) => {
        const p = at(F, t2);
        if (p.fore < 0.08) return true;
        return Math.abs(p.x - F.x) <= (face.reach ?? Infinity) && room(p.x, p.y, hw * width(p.fore), hh) > 0.03;
      });
    };
    let t = 1;
    if (!fits(1)) {
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 8; i++) {
        const m = (lo + hi) / 2;
        if (fits(m)) lo = m;
        else hi = m;
      }
      t = lo;
    }
    return { sc, gap, fy, ew, eh, lk, width, feat, at, eyeF, plate, snout, t };
  };
  var faceCenter = (f, face, yaw, pitch, lead) => {
    const { fy, feat, at, eyeF, t } = layoutFace(f, face, yaw, pitch, lead);
    const a = at(eyeF[0], t);
    const b = at(eyeF[1], t);
    const h = at(feat(0, fy, false), t);
    return { eyes: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, head: { x: h.x, y: h.y }, t };
  };
  var drawFace = (ctx, f, face, style, eyes, open, yaw, pitch, ink, lead) => {
    if (style === "none") return;
    const { sc, gap, fy, ew, eh, lk, width, feat, at, eyeF, plate, snout, t } = layoutFace(f, face, yaw, pitch, lead);
    const color = face.color ?? ink;
    const squeeze = face.visor ? 1 : 1 - 0.35 * (1 - t);
    const place = (x, y, follow = true) => at(feat(x, y, follow), t);
    const fill = (c) => {
      ctx.fillStyle = c;
      ctx.fill();
    };
    if (face.visor) {
      const p = at(plate, t);
      if (p.fore > 0.08) {
        const [hw, hh, r, c] = face.visor;
        const w = hw * width(p.fore) * squeeze;
        ctx.beginPath();
        ctx.roundRect(p.x - w, p.y - hh, w * 2, hh * 2, Math.min(r, w));
        fill(c);
      }
    }
    if (face.patches) {
      const [rx, ry, c] = face.patches;
      eyeF.forEach((F, i) => {
        const p = at(F, t);
        if (p.fore < 0.08) return;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 0.02, rx * width(p.fore) * squeeze, ry, (i ? -1 : 1) * 0.3, 0, TAU2);
        fill(c);
      });
    }
    if (face.muzzle) {
      const p = at(snout, t);
      if (p.fore > 0.08) {
        const [, hw, hh, c, nose, kind] = face.muzzle;
        const w = hw * width(p.fore) * squeeze;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, w, hh, 0, 0, TAU2);
        if (kind === "disc") {
          const g = ctx.createRadialGradient(p.x - w * 0.35, p.y - hh * 0.4, 0, p.x, p.y, Math.max(w, hh) * 1.05);
          const rgb = hexToRgb(c);
          g.addColorStop(0, css(mix(rgb, [255, 255, 255], 0.3)));
          g.addColorStop(1, css(mix(rgb, [0, 0, 0], 0.1)));
          fill(g);
        } else fill(c);
        if (kind === "pig") {
          for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.ellipse(p.x + side * w * 0.36, p.y, w * 0.14, hh * 0.38, 0, 0, TAU2);
            fill(nose);
          }
        } else if (kind !== "disc" && kind !== "plain") {
          ctx.beginPath();
          ctx.ellipse(p.x, p.y - hh * 0.4, w * 0.32, hh * 0.3, 0, 0, TAU2);
          fill(nose);
        }
      }
    }
    if (face.cheeks) {
      for (const side of [-1, 1]) {
        const c = place(side * gap * 0.88, fy + (face.mouthY ?? 0.15 * sc));
        if (c.fore < 0.1) continue;
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, 0.085 * c.fore, 0.05, 0, 0, TAU2);
        fill(face.cheeks);
      }
    }
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 0.045 * sc;
    ctx.strokeStyle = face.lines ?? color;
    ctx.fillStyle = color;
    if (face.visor) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 8;
    }
    eyeF.forEach((F, i) => {
      const p = at(F, t);
      if (p.fore < 0.08) return;
      const w = ew * width(p.fore) * squeeze;
      ctx.beginPath();
      if (eyes === "squeeze") {
        const d = i ? -1 : 1;
        ctx.moveTo(p.x - d * w * 0.9, p.y - eh * 0.6);
        ctx.lineTo(p.x + d * w * 0.8, p.y);
        ctx.lineTo(p.x - d * w * 0.9, p.y + eh * 0.6);
        ctx.stroke();
      } else if (eyes === "happy") {
        ctx.arc(p.x, p.y + eh * 0.45, w * 0.95, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      } else if (eyes === "sleep") {
        ctx.arc(p.x, p.y - eh * 0.35, w * 0.9, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      } else {
        const h = eh * Math.max(0.08, open);
        if (eyes === "drowsy") {
          ctx.ellipse(p.x, p.y - eh * 0.35 + w * 0.41, w * 0.95, eh * Math.max(0.08, open) * 1.8, 0, 0, Math.PI);
          ctx.closePath();
        } else if (face.rect) ctx.roundRect(p.x - w, p.y - h, w * 2, h * 2, Math.min(w, h) * 0.6);
        else ctx.ellipse(p.x, p.y, w, h, 0, 0, TAU2);
        if (eyes === "drowsy" && face.lines) ctx.fillStyle = face.lines;
        ctx.fill();
        ctx.fillStyle = color;
        if (face.shine === "star" && open > 0.55) {
          const r = w * 0.95;
          ctx.save();
          ctx.shadowBlur = 0;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - r);
          for (const [x, y] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) ctx.quadraticCurveTo(p.x, p.y, p.x + x * r * (y ? 1 : 0.8), p.y + y * r);
          ctx.fillStyle = "#ffe23d";
          ctx.fill();
          ctx.restore();
        } else if (face.shine && open > 0.55) {
          ctx.save();
          ctx.shadowBlur = 0;
          ctx.beginPath();
          ctx.arc(p.x + (face.shine === "right" ? 0.22 : -0.3) * w, p.y - h * (face.shine === "right" ? 0.3 : 0.38), w * (face.shine === "right" ? 0.36 : 0.32), 0, TAU2);
          ctx.fillStyle = "rgba(255,255,255,0.92)";
          ctx.fill();
          ctx.restore();
        }
      }
    });
    ctx.restore();
    if (face.brows) {
      const [bc, gap2 = 0.11, thick = 1] = face.brows;
      eyeF.forEach((F, i) => {
        const p = at(F, t);
        if (p.fore < 0.08) return;
        const d = i ? 1 : -1;
        const hw = ew * width(p.fore) * squeeze * 0.75;
        const base = p.y - eh - gap2;
        ctx.save();
        ctx.strokeStyle = bc;
        ctx.lineWidth = 0.022 * thick;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p.x - d * hw, base - 4e-3);
        ctx.quadraticCurveTo(p.x, base - 0.03, p.x + d * hw, base + 0.012);
        ctx.stroke();
        ctx.restore();
      });
    }
    if (face.glasses) {
      const lens = eyeF.map((F) => {
        const p = at(F, t);
        return { p, w: ew * width(p.fore) * squeeze * 1.35, h: eh * 0.5, y: p.y + eh * 1.1 };
      });
      ctx.save();
      ctx.strokeStyle = face.glasses;
      ctx.lineWidth = 0.028;
      ctx.lineCap = "round";
      lens.forEach(({ p, w, h, y }) => {
        if (p.fore < 0.08) return;
        ctx.beginPath();
        ctx.ellipse(p.x, y, w, h, 0, 0, TAU2);
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        ctx.fill();
        ctx.stroke();
      });
      const [l, r] = lens;
      if (l.p.fore > 0.08 && r.p.fore > 0.08) {
        ctx.beginPath();
        ctx.moveTo(l.p.x + l.w, l.y - l.h * 0.3);
        ctx.quadraticCurveTo((l.p.x + r.p.x) / 2, l.y - l.h * 0.9, r.p.x - r.w, r.y - r.h * 0.3);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    let mouthAt = fy + (face.mouthY ?? 0.13 * sc);
    if (face.nose) {
      const [dy, rx, ry, c, kind] = face.nose;
      const p = place(0, fy + dy);
      if (p.fore > 0.08) {
        const w = rx * width(p.fore) * squeeze;
        ctx.beginPath();
        if (kind === "oval") ctx.ellipse(p.x, p.y, w, ry, 0, 0, TAU2);
        else if (kind === "tri") {
          ctx.moveTo(p.x - w, p.y - ry);
          ctx.lineTo(p.x + w, p.y - ry);
          ctx.lineTo(p.x, p.y + ry);
          ctx.closePath();
        } else {
          ctx.moveTo(p.x - w, p.y);
          ctx.lineTo(p.x, p.y - ry * 0.7);
          ctx.lineTo(p.x + w, p.y);
          ctx.lineTo(p.x, p.y + ry * 1.3);
          ctx.closePath();
        }
        ctx.strokeStyle = c;
        ctx.lineWidth = 0.03;
        ctx.stroke();
        fill(c);
      }
      mouthAt = fy + dy + ry + 0.035;
    }
    if (face.whiskers) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 0.022;
      for (const side of [-1, 1]) {
        const inner = gap / 2 + 0.2;
        for (const [y0, tilt] of [[0.08, -0.025], [0.16, 0.015]]) {
          const a = place(side * inner, fy + y0);
          const b = place(side * (inner + 0.13), fy + y0 + tilt);
          if (Math.min(a.fore, b.fore) < 0.15) continue;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    const mouth = (style === "smile" || face.mouth === "cat") && face.mouth !== "none" ? face.mouth ?? "smile" : null;
    if (mouth) {
      const m = place(0, mouthAt);
      if (m.fore > 0.08) {
        const k = width(m.fore);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 0.03 * Math.max(1, sc * 0.8);
        ctx.beginPath();
        if (mouth === "w") {
          ctx.arc(m.x - 0.042 * k, m.y, 0.042 * k, 0.1 * Math.PI, 0.9 * Math.PI);
          ctx.moveTo(m.x + 0.042 * k * (1 + Math.cos(0.1 * Math.PI)), m.y + 0.042 * k * Math.sin(0.1 * Math.PI));
          ctx.arc(m.x + 0.042 * k, m.y, 0.042 * k, 0.1 * Math.PI, 0.9 * Math.PI);
        } else if (mouth === "cat") {
          for (const side of [-1, 1]) {
            ctx.moveTo(m.x, m.y);
            ctx.quadraticCurveTo(m.x + side * 0.03 * k, m.y + 0.085, m.x + side * 0.085 * k, m.y + 0.065);
            ctx.quadraticCurveTo(m.x + side * 0.13 * k, m.y + 0.045, m.x + side * 0.12 * k, m.y + 5e-3);
          }
        } else if (mouth === "grin") ctx.arc(m.x, m.y - 0.14, 0.2 * k, 0.22 * Math.PI, 0.78 * Math.PI);
        else if (mouth === "tiny") ctx.arc(m.x, m.y - 0.09, 0.1 * k, 0.32 * Math.PI, 0.68 * Math.PI);
        else ctx.arc(m.x, m.y - 0.03 * sc, 0.06 * sc * k, 0.2 * Math.PI, 0.8 * Math.PI);
        ctx.stroke();
      }
    }
    if (style === "smile" && !face.cheeks) {
      for (const side of [-1, 1]) {
        const c = place(side * gap * 0.82, fy + 0.13 * sc);
        if (c.fore < 0.1) continue;
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, 0.075 * sc * c.fore, 0.042 * sc, 0, 0, TAU2);
        fill("rgba(255,120,150,0.4)");
      }
    }
  };

  // src/render.ts
  var DEFAULTS = {
    type: "clover",
    size: 96,
    state: "awake",
    shading: "fabric",
    face: "eyes",
    ink: "#211c3a",
    furLength: 2,
    backLight: 0.25,
    speed: 1,
    follow: true,
    // Only a pointer within this many sizes of a bot's centre is followed; farther off it keeps looking around.
    followRadius: 4.5,
    interactive: true,
    playful: true,
    wakeHop: false,
    sleepAfter: 3e5,
    paused: false,
    calm: false
  };
  var boxStyle = (size) => ({
    display: "inline-block",
    verticalAlign: "middle",
    width: `${size * 1.5}px`,
    height: `${size * 1.5}px`,
    margin: `${-size * 0.25}px`,
    flex: "0 0 auto"
  });
  var WHITE = [255, 255, 255];
  var DEEP = [30, 18, 52];
  var TAU3 = Math.PI * 2;
  var YAW = 0.65;
  var SINK = 0.6;
  var squishAt = (u) => {
    if (u < 0) return 0;
    if (u < SINK) return 0.1 * smooth(u / SINK);
    const v = u - SINK;
    return v < 2.2 ? 0.1 * Math.exp(-2.6 * v) * Math.cos(TAU3 * 1.7 * v) : 0;
  };
  var DROWSY = 2.6;
  var drowsyOpen = (u) => {
    if (u < 0 || u >= DROWSY) return 0;
    const flutter = (c) => 1 - 0.8 * Math.max(0, Math.sin((u - c) / 0.32 * Math.PI)) * (u >= c && u < c + 0.32 ? 1 : 0);
    return 0.36 * smooth(Math.min(1, u / 0.4)) * (u < 1.8 ? 1 : 1 - smooth((u - 1.8) / (DROWSY - 1.8))) * flutter(0.8) * flutter(1.3);
  };
  var PITCH = 0.32;
  var hopPose = (p, height) => {
    const k = Math.min(1, height);
    const crouch = 0.16 * k;
    const stretch = 0.18 * k;
    if (p < 0.15) {
      const q2 = Math.sin(p / 0.15 * Math.PI / 2);
      return { h: 0, sx: 1 + crouch * 0.8 * q2, sy: 1 - crouch * q2, air: 0 };
    }
    if (p < 0.7) {
      const q2 = (p - 0.15) / 0.55;
      const fast = 1 - crouch + (1 + stretch * Math.abs(1 - 2 * q2) - (1 - crouch)) * smooth(Math.min(1, q2 / 0.15));
      return { h: 4 * q2 * (1 - q2) * height, sx: 1 - (fast - 1) * 0.8, sy: fast, air: q2 };
    }
    const q = (p - 0.7) / 0.3;
    const x = q < 0.2 ? -smooth(q / 0.2) : -Math.exp(-(q - 0.2) * 5) * Math.cos((q - 0.2) * Math.PI * 3);
    const sy = 1 + 0.26 * k * x + stretch * Math.max(0, 1 - q / 0.2);
    return { h: 0, sx: 1 - (sy - 1) * 0.8, sy, air: 1 };
  };
  var live = /* @__PURE__ */ new Set();
  var raf = 0;
  var pointer = { x: 0, y: 0, at: -1e9 };
  var FOLLOW_MS = 2e3;
  var listening = false;
  var all = /* @__PURE__ */ new Set();
  var lastInput = 0;
  var idleTimer = 0;
  var touch = () => {
    lastInput = performance.now();
    for (const s of all) if (s.idle) s.rest(false);
  };
  var checkIdle = () => {
    const gap = performance.now() - lastInput;
    for (const s of all) if (!s.idle && s.o.sleepAfter > 0 && gap >= s.o.sleepAfter) s.rest(true);
  };
  var BUDGET = 7;
  var CROWD_BUDGET = 4;
  var frameStart = 0;
  var relit = 0;
  var budget = BUDGET;
  var OUTLINE = 0.022;
  var CROWD = 8;
  var SMALL = 100;
  var ticks = 0;
  var tick = (now) => {
    frameStart = performance.now();
    relit = 0;
    ticks++;
    const crowd = [...live].filter((s) => !s.o.calm).length > CROWD;
    budget = crowd ? CROWD_BUDGET : BUDGET;
    const rest = crowd ? new Set([...live].filter((s, i) => s.o.size < SMALL && (ticks + i) % 2)) : null;
    const all2 = [...live].sort((a, b) => b.wait * b.o.size * b.o.size - a.wait * a.o.size * a.o.size);
    for (const s of all2) if (!rest?.has(s)) frame(s, now);
    raf = live.size ? requestAnimationFrame(tick) : 0;
  };
  var listen = () => {
    if (listening) return;
    listening = true;
    addEventListener(
      "pointermove",
      (e) => {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.at = performance.now();
        touch();
      },
      { passive: true }
    );
    for (const e of ["pointerdown", "keydown", "wheel", "focus"]) addEventListener(e, touch, { passive: true });
    const off = () => pointer.at = -1e9;
    document.documentElement.addEventListener("pointerleave", off);
    addEventListener("blur", off);
    addEventListener("pointerup", (e) => e.pointerType !== "mouse" && off());
  };
  var aim = (s) => {
    const r = s.canvas.getBoundingClientRect();
    const dx = pointer.x - (r.left + r.width / 2);
    const dy = pointer.y - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy) || 1;
    const reach = Math.min(1, d / (s.o.size * 2.5));
    return { to: [dx / d * reach, dy / d * reach], near: s.o.followRadius === "viewport" || d < s.o.size * s.o.followRadius };
  };
  var reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ease = (dt, rate) => 1 - Math.exp(-dt * rate);
  var smooth = (x) => x * x * (3 - 2 * x);
  var step = (s, dt) => {
    const { o } = s;
    s.work += ((o.state === "working" ? 1 : 0) - s.work) * ease(dt, 6);
    s.sleep += ((o.state === "sleeping" ? 1 : 0) - s.sleep) * ease(dt, 4);
    if (o.state === "sleeping" && s.sleep > 0.9) {
      s.cap = Math.min(1, s.cap + dt / 0.6);
      s.capV += (-285 * s.capY - 20 * s.capV) * dt;
      s.capY += s.capV * dt;
    } else {
      s.cap = Math.max(0, s.cap - dt / 0.3);
      s.capV = 0;
      s.capY = Math.min(1, s.capY + dt / 0.3);
    }
    s.life += ((o.calm ? 0 : 1) - s.life) * ease(dt, 4);
    if (s.life < 5e-3) s.life = 0;
    s.breathPhase += dt * (2.4 - s.sleep * 1.4);
    let tx = 0;
    let ty = 0;
    let following = false;
    if (s.sleep > 0.5) ty = 0.25;
    else if (o.calm) s.jitter = [0, 0];
    else if (o.gaze) [tx, ty] = o.gaze;
    else if (o.follow && performance.now() - pointer.at < FOLLOW_MS) {
      const a = aim(s);
      following = a.near;
      [tx, ty] = a.to;
    }
    if (following) s.held = [tx, ty];
    else if (o.calm) s.held = null;
    else if (s.held) {
      s.wander = s.held;
      s.held = null;
      s.nextWander = s.t + 1.5 + Math.random() * 1.5;
    }
    if (!following && !o.gaze && !o.calm && s.sleep <= 0.5) {
      if (s.t > s.nextWander) {
        s.nextWander = s.t + (o.state === "working" ? 1 : 1.6) + Math.random() * 2.4;
        const far = Math.random() < 0.3;
        s.wander = Math.random() < 0.2 ? [0, 0] : [(Math.random() * 2 - 1) * (far ? 1 : 0.6), (Math.random() * 2 - 1) * 0.35];
      }
      ;
      [tx, ty] = s.wander;
    }
    if (s.t > s.nextSaccade) {
      s.nextSaccade = s.t + 0.25 + Math.random() * 1.3;
      const still = s.sleep > 0.5 || o.calm || !!o.gaze;
      const k = following ? 0.35 : 1;
      s.jitter = still ? [0, 0] : [(Math.random() - 0.5) * 0.45 * k, (Math.random() - 0.5) * 0.2 * k];
      if (Math.hypot(tx + s.jitter[0] - s.gazeTo[0], ty + s.jitter[1] - s.gazeTo[1]) > 0.5 && Math.random() < 0.4) s.blinkAt = s.t;
    }
    s.gazeTo = [tx + s.jitter[0], ty + s.jitter[1]];
    s.gaze[0] += (s.gazeTo[0] - s.gaze[0]) * ease(dt, 24);
    s.gaze[1] += (s.gazeTo[1] - s.gaze[1]) * ease(dt, 24);
    s.look[0] += (s.gaze[0] - s.look[0]) * ease(dt, 4.5);
    s.look[1] += (s.gaze[1] - s.look[1]) * ease(dt, 4.5);
    if (s.t > s.nextBlink) {
      s.blinkAt = s.t;
      s.nextBlink = s.t + (Math.random() < 0.15 ? 0.3 : 2 + Math.random() * 4);
    }
    if (s.move && s.t > s.move.at + s.move.dur) s.move = null;
    if (o.calm) return;
    if (o.state === "working" && !s.move && s.t > s.nextAction) {
      const spin = Math.random() < 0.12;
      s.move = { at: s.t, dur: spin ? 1.2 : 1, height: spin ? 1.1 : 0.45, spin };
      s.nextAction = s.t + s.move.dur + 0.4 + Math.random() * 0.6;
    } else if (o.playful && o.state === "awake" && s.t > s.nextAction && !s.move) {
      s.nextAction = s.t + 3 + Math.random() * 5;
      const r = Math.random();
      const move = o.playful !== "face";
      if (move && r < 0.35) s.move = { at: s.t, dur: 1.05, height: 1.3, spin: true };
      else if (move && r < 0.55) s.move = { at: s.t, dur: 0.7, height: 0.6, spin: false };
      else if (r < 0.65) s.happyUntil = s.t + 1.4;
      else if (r < 0.9) s.squeezeUntil = s.t + 1.1;
    } else if (o.playful && o.state === "sleeping" && s.t > s.nextAction) {
      s.squishAt = s.t;
      if (Math.random() < 0.4) s.drowsyAt = s.t;
      s.nextAction = s.t + 4 + Math.random() * 5;
    }
  };
  var tops = /* @__PURE__ */ new WeakMap();
  var headTop = (f) => {
    let y = tops.get(f);
    if (y === void 0) {
      const mid = Math.floor(f.N / 2);
      let j = 0;
      while (j < f.N - 1 && f.d[j * f.N + mid] <= 0) j++;
      y = -EXTENT + (j + 0.5) * f.step;
      tops.set(f, y);
    }
    return y;
  };
  var insides = /* @__PURE__ */ new WeakMap();
  var headInside = (f, level) => {
    let all2 = insides.get(f);
    if (!all2) insides.set(f, all2 = []);
    if (all2[level]) return all2[level];
    const c = document.createElement("canvas");
    c.width = f.N;
    c.height = f.N;
    const cx = c.getContext("2d");
    const img = cx.createImageData(f.N, f.N);
    const depth = level * 0.02;
    for (let k = 0; k < f.d.length; k++) img.data[k * 4 + 3] = Math.max(0, Math.min(1, (f.d[k] - depth) / 0.03)) * 255;
    cx.putImageData(img, 0, 0);
    return all2[level] = c;
  };
  var draw = (s) => {
    const { ctx, o, t, look, work, sleep } = s;
    const shape = SHAPES[o.type];
    const size = o.size;
    const W = size * 1.5;
    const U = size * 0.42;
    const color = o.color ?? shape.color;
    const base = hexToRgb(color);
    const N = Math.min(420, Math.ceil(EXTENT * 2 * U * s.dpr / 30) * 30);
    const f = fieldOf(o.type, N);
    const m = s.move;
    const hp = m ? hopPose((t - m.at) / m.dur, m.height) : { h: 0, sx: 1, sy: 1, air: 0 };
    const h = hp.h;
    const spin = m?.spin && !shape.noSpin ? smooth(Math.min(1, Math.max(0, (hp.air - 0.05) / 0.85))) * TAU3 : 0;
    const breath = Math.sin(s.breathPhase) * (0.018 + sleep * 0.022) * s.life;
    const lookYaw = look[0] * YAW * (1 - sleep);
    const turn = Math.abs(Math.cos(lookYaw + spin));
    const squish = squishAt(t - s.squishAt) * sleep;
    const sy = (1 + breath) * hp.sy * (1 - squish);
    const sx = (1 - breath * 0.5) * hp.sx * (0.8 + 0.2 * turn) * (1 + squish * 0.8);
    const ground = W / 2 + size * 0.38 - (shape.rise ?? 0) * size;
    const tilt = (look[0] * 0.12 + (Math.sin(t * 0.7) * 0.03 + Math.sin(t * 1.9 + 1) * 0.015) * s.life) * (1 - sleep) + sleep * Math.sin(t * 0.9) * 0.08;
    const yaw = lookYaw + spin;
    const pitch = -look[1] * PITCH;
    const spinKey = shape.faceDecor ? (spin * 30).toFixed(0) : "";
    const shapeKey = `${o.type}|${color}|${N}|${o.shading}|${o.furLength}`;
    const steps = shape.faceDecor ? 90 : 30;
    const key = `${shapeKey}|${(lookYaw * steps).toFixed(0)}|${(pitch * steps).toFixed(0)}|${spinKey}`;
    if (key === s.shadeKey) s.wait = 0;
    else if (shapeKey !== s.shapeKey || !relit || performance.now() - frameStart < budget) {
      s.wait = 0;
      s.shapeKey = shapeKey;
      relit++;
      if (s.buf.width !== N || s.buf.height !== N) {
        s.buf.width = N;
        s.buf.height = N;
        s.img = null;
      }
      s.img ??= s.bctx.createImageData(N, N);
      const light = { yaw: lookYaw * 0.3, pitch: pitch * 0.25, shading: o.shading, furLength: o.furLength * (shape.fur ?? 1), bright: shape.bright, outline: shape.outline ?? OUTLINE };
      const skin = shape.faceDecor && albedoOf(o.type, color, N, "skin");
      const took = skin ? faceCenter(f, shape.face ?? {}, lookYaw, pitch, [0, 0]).t : 0;
      s.skinTurn = [lookYaw * took, pitch * took];
      shade(f, albedoOf(o.type, color, N), s.img, { ...light, skin, turn: s.skinTurn, spin, back: shape.back ? hexToRgb(shape.back) : void 0, backRamp: shape.backRamp });
      s.bctx.putImageData(s.img, 0, 0);
      for (const part of shape.ears ? ["ears", "earsBack"] : []) {
        const c = s[part];
        c.width = N;
        c.height = N;
        shade(fieldOf(o.type, N, "ears"), albedoOf(o.type, color, N, part), s.img, { ...light, soft: true });
        c.getContext("2d").putImageData(s.img, 0, 0);
      }
      s.shadeKey = key;
    } else s.wait++;
    ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
    ctx.clearRect(0, 0, W, W);
    const lift = Math.min(1, h);
    ctx.save();
    ctx.translate(W / 2, ground);
    ctx.scale(1, 0.18);
    for (const [r, a] of [[U * 0.95, 0.22], [U * 0.55, 0.28]]) {
      const rr = r * (1 - 0.3 * lift);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rr);
      g.addColorStop(0, `rgba(0,0,0,${a * (1 - 0.6 * lift)})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rr, 0, TAU3);
      ctx.fill();
    }
    ctx.restore();
    ctx.save();
    ctx.translate(W / 2 + sleep * Math.sin(t * 0.9) * size * 0.02, ground - h * size * 0.22);
    ctx.rotate(tilt);
    ctx.scale(U * sx, U * sy);
    ctx.translate(0, -f.maxY);
    ctx.lineCap = "round";
    shape.parts?.forEach(([x1, y1, x2, y2, r], i) => {
      const bx = x2 * Math.cos(yaw) + Math.sin(t * 2.6 + i) * 0.04 * s.life - look[0] * 0.05;
      const by = y2 + h * 0.04;
      ctx.beginPath();
      ctx.moveTo(x1 * Math.cos(yaw), y1);
      ctx.quadraticCurveTo((x1 + bx) / 2, (y1 + by) / 2, bx, by);
      ctx.strokeStyle = css(mix(base, DEEP, 0.35));
      ctx.lineWidth = 0.06;
      ctx.stroke();
      const bg = ctx.createRadialGradient(bx - r * 0.35, by - r * 0.35, 0, bx, by, r);
      bg.addColorStop(0, css(mix(base, WHITE, 0.45)));
      bg.addColorStop(1, css(mix(base, DEEP, 0.3)));
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, TAU3);
      ctx.fill();
    });
    if (shape.legs) {
      const [lx, ly] = shape.legs;
      ctx.strokeStyle = "#3a3128";
      ctx.lineWidth = 0.035;
      ctx.lineJoin = "round";
      for (const side of [-1, 1]) {
        const x = side * lx * Math.cos(yaw);
        ctx.beginPath();
        ctx.moveTo(x, ly);
        ctx.lineTo(x, ly + 0.2);
        for (const d of [-1, 0, 1]) {
          ctx.moveTo(x, ly + 0.2);
          ctx.lineTo(x + d * 0.1, ly + 0.2 + 0.07 + (d ? 0 : 0.03));
        }
        ctx.stroke();
      }
    }
    ctx.save();
    if (o.backLight > 0 && o.shading !== "flat") {
      ctx.shadowColor = css(mix(base, WHITE, 0.5), 0.75 * o.backLight);
      ctx.shadowBlur = size * 0.16 * s.dpr;
    }
    const lead = [(s.gaze[0] - look[0]) * (1 - sleep), (s.gaze[1] - look[1]) * (1 - sleep)];
    const fy = shape.face?.y ?? 0.02;
    const ey = lookYaw * 0.55 + spin;
    const ep = pitch * 0.6;
    const ears = shape.ears ? (shape.ears.at[0] ? [-1, 1] : [0]).map((side) => {
      const { at, stem } = shape.ears;
      const [ax, ay] = at;
      const az = stem ? sample(f, f.h, ax, ay) : at[2] ?? 0.2;
      const skinYaw = s.skinTurn[0] * topTurn(stem ? ay : ay + 0.12);
      const [ry, rp] = stem ? [skinYaw, s.skinTurn[1]] : [ey, ep];
      const x = side * ax;
      const z1 = -x * Math.sin(ry) + az * Math.cos(ry);
      return {
        side,
        x,
        ay,
        // Flat like a real ear: seen edge on from the side, so it narrows as it turns, and from behind it is mirrored,
        // its root still toward the middle (stems are round and keep their width).
        thin: stem || !side ? 1 : (Math.cos(ry) < 0 ? -1 : 1) * (0.3 + 0.7 * Math.abs(Math.cos(ry))),
        fwd: z1 - az,
        // The outline never turns, so an ear swinging outward would leave the head: it stays near its base and narrows instead.
        dx: ((d) => d * side > 0 ? d * 0.25 : d)(x * Math.cos(ry) + az * Math.sin(ry) - x),
        dy: ay * Math.cos(rp) - z1 * Math.sin(rp) - ay
      };
    }) : [];
    const earImg = Math.cos(ey) < 0 ? s.earsBack : s.ears;
    const drawEar = (e, img) => {
      ctx.save();
      ctx.translate(e.dx, e.dy);
      if (e.thin !== 1) {
        ctx.translate(e.x, e.ay);
        ctx.scale(e.thin, 1);
        ctx.translate(-e.x, -e.ay);
      }
      if (e.side) {
        const h2 = s.earHalf;
        if (h2.width !== img.width || h2.height !== img.height) {
          h2.width = img.width;
          h2.height = img.height;
        }
        const hx = h2.getContext("2d");
        hx.clearRect(0, 0, h2.width, h2.height);
        hx.drawImage(img, e.side < 0 ? 0 : img.width / 2, 0, img.width / 2, img.height, e.side < 0 ? 0 : h2.width / 2, 0, h2.width / 2, h2.height);
        img = h2;
      }
      ctx.drawImage(img, -EXTENT, -EXTENT, EXTENT * 2, EXTENT * 2);
      const drop = shape.ears?.heartDrop;
      if (drop && e.side) {
        if (drop.kind) drawDrop(ctx, e.side * drop.x, drop.y, drop.size, drop.kind);
        else drawHeartDrop(ctx, e.side * drop.x, drop.y, drop.size);
      }
      ctx.restore();
    };
    if (shape.veil) {
      ctx.save();
      ctx.translate(-Math.sin(ey) * 0.08, 0);
      drawVeil(ctx);
      ctx.restore();
    }
    if (shape.bun) {
      ctx.save();
      ctx.translate(shape.bun.x - Math.tanh(ey * 20) * (shape.bun.slide ?? 0.5), shape.bun.y);
      ctx.scale(1 / sx, 1 / sy);
      drawBun(ctx, shape.bun.color, !!shape.bun.pin);
      ctx.restore();
    }
    if (!shape.ears?.stem) ears.forEach((e) => drawEar(e, earImg));
    let body = s.buf;
    if (shape.split) {
      const eyes2 = faceCenter(f, shape.face ?? {}, yaw, pitch, lead).eyes;
      const w = Math.sin(spin / 2);
      body = splitBody(s.buf, shape.split, { x: eyes2.x + (0.9 * Math.sin(yaw) - eyes2.x) * w, y: eyes2.y }, yaw, pitch);
    }
    ctx.drawImage(body, -EXTENT, -EXTENT, EXTENT * 2, EXTENT * 2);
    ctx.restore();
    if (shape.ears?.stem) ears.forEach((e) => drawEar(e, earImg));
    const cover = shape.ears && !shape.ears.at[0] && !shape.ears.stem ? Math.min(1, Math.max(0, -Math.cos(ey) / 0.3)) : 0;
    if (cover > 0) {
      ctx.save();
      ctx.globalAlpha = cover;
      ears.forEach((e) => drawEar(e, earImg));
      ctx.restore();
    }
    if (shape.ears && !shape.ears.at[0] && !shape.ears.stem && cover < 1) {
      const e = ears[0];
      const N2 = earImg.width;
      const tc = s.earFront;
      if (tc.width !== N2 || tc.height !== N2) {
        tc.width = N2;
        tc.height = N2;
      }
      const tx = tc.getContext("2d");
      tx.setTransform(1, 0, 0, 1, 0, 0);
      tx.globalCompositeOperation = "copy";
      tx.drawImage(earImg, 0, 0);
      tx.globalCompositeOperation = "destination-out";
      const px = N2 / (EXTENT * 2);
      tx.drawImage(headInside(f, 5), -e.dx * px, -e.dy * px);
      tx.setTransform(px, 0, 0, px, N2 / 2, N2 / 2);
      const fade = tx.createLinearGradient(0, 0.6, 0, 0.74);
      fade.addColorStop(0, "rgba(0,0,0,0)");
      fade.addColorStop(1, "rgba(0,0,0,1)");
      tx.fillStyle = fade;
      tx.fillRect(-EXTENT, -EXTENT, EXTENT * 2, EXTENT * 2);
      tx.globalCompositeOperation = "source-over";
      drawEar(e, tc);
    }
    for (const e of shape.ears?.stem || !shape.ears?.at[0] ? [] : ears) {
      if (e.fwd <= 0.02) continue;
      const N2 = earImg.width;
      const tc = s.earFront;
      if (tc.width !== N2 || tc.height !== N2) {
        tc.width = N2;
        tc.height = N2;
      }
      const tx = tc.getContext("2d");
      tx.setTransform(1, 0, 0, 1, 0, 0);
      tx.globalCompositeOperation = "copy";
      tx.drawImage(earImg, 0, 0);
      tx.globalCompositeOperation = "destination-out";
      tx.setTransform(N2 / (EXTENT * 2), 0, 0, N2 / (EXTENT * 2), N2 / 2, N2 / 2);
      tx.translate(e.x, e.ay);
      tx.scale(1 / e.thin, 1);
      tx.translate(-e.x - e.dx, -e.ay - e.dy);
      tx.drawImage(headInside(f, Math.round(Math.min(1, (e.fwd - 0.02) / 0.15) * 5)), -EXTENT, -EXTENT, EXTENT * 2, EXTENT * 2);
      if (shape.ears.softRoot) {
        const rgb = shape.ears.color ? hexToRgb(shape.ears.color) : base;
        const g = tx.createLinearGradient(0, e.ay + 0.05, 0, e.ay + 0.3);
        g.addColorStop(0, css(rgb, 0));
        g.addColorStop(1, css(rgb, 0.6));
        tx.setTransform(N2 / (EXTENT * 2), 0, 0, N2 / (EXTENT * 2), N2 / 2, N2 / 2);
        tx.globalCompositeOperation = "source-atop";
        tx.fillStyle = g;
        tx.fillRect(-EXTENT, -EXTENT, EXTENT * 2, EXTENT * 2);
      }
      tx.globalCompositeOperation = "source-over";
      drawEar(e, tc);
    }
    const veilOver = shape.veil ? smooth(Math.min(1, Math.max(0, (0.15 - Math.cos(ey)) / 0.4))) : 0;
    if (veilOver > 0) {
      ctx.save();
      ctx.globalAlpha = veilOver;
      ctx.translate(-Math.sin(ey) * 0.08, 0);
      drawVeil(ctx);
      ctx.restore();
    }
    const nutY = shape.acorn ?? shape.seed;
    if (nutY !== void 0) {
      const up = acornHop(t % 3.6) * (1 - sleep) * s.life;
      ctx.save();
      ctx.globalAlpha = 1 - sleep;
      drawAcornShadow(ctx, nutY, up);
      ctx.translate(Math.sin(t * 0.6) * 0.03 * s.life, nutY - up);
      ctx.scale(1.15 / sx, 1.15 / sy);
      ctx.rotate(Math.sin(t * 2.5) * 0.15 * (1 - sleep) * s.life);
      if (shape.acorn !== void 0) drawAcorn(ctx);
      else drawSeed(ctx);
      ctx.restore();
    }
    if (shape.flowers !== void 0) {
      ctx.save();
      ctx.globalAlpha = 1 - sleep;
      ctx.translate(Math.sin(s.skinTurn[0] * topTurn(shape.flowers)) * 0.12, shape.flowerRing ? 0 : shape.flowers);
      const k = shape.flowerScale ?? 1.2;
      if (shape.flowerRing) drawFlowerRing(ctx, shape.flowerRing, k);
      else {
        ctx.scale(k / sx, k / sy);
        drawFlowers(ctx);
      }
      ctx.restore();
    }
    if (shape.hat !== void 0) {
      ctx.save();
      ctx.globalAlpha = 1 - sleep;
      ctx.translate(Math.sin(s.skinTurn[0] * topTurn(shape.hat)) * 0.12, shape.hat);
      ctx.scale(1 / sx, 1 / sy);
      drawHat(ctx);
      ctx.restore();
    }
    if (shape.ribbon) {
      const [rx, ry] = shape.ribbon;
      const rz = sample(f, f.h, rx, ry);
      const ty = s.skinTurn[0] * topTurn(ry) + spin;
      const tp = s.skinTurn[1];
      const z1 = -rx * Math.sin(ty) + rz * Math.cos(ty);
      const depth = ry * Math.sin(tp) + z1 * Math.cos(tp);
      const show = Math.min(1, Math.max(0, depth / 0.15));
      if (show > 0) {
        ctx.save();
        ctx.globalAlpha = show;
        ctx.translate(rx * Math.cos(ty) + rz * Math.sin(ty), ry * Math.cos(tp) - z1 * Math.sin(tp));
        ctx.scale(1.15 / sx * (0.4 + 0.6 * show), 1.15 / sy);
        ctx.rotate(0.25);
        drawRibbon(ctx);
        ctx.restore();
      }
    }
    if (shape.bowTie !== void 0) {
      const by = shape.bowTie;
      const bz = sample(f, f.h, 0, by - 0.14);
      const ty = s.skinTurn[0] * topTurn(by) + spin;
      const tp = s.skinTurn[1];
      const z1 = bz * Math.cos(ty);
      const show = Math.min(1, Math.max(0, (by * Math.sin(tp) + z1 * Math.cos(tp)) / 0.15));
      if (show > 0) {
        ctx.save();
        ctx.globalAlpha = show;
        ctx.translate(bz * Math.sin(ty), by);
        ctx.scale(1.3 / sx * (0.4 + 0.6 * show), 1.3 / sy);
        drawBowTie(ctx);
        ctx.restore();
      }
    }
    if (s.cap > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, s.cap * 2);
      const [cx, cy, rot, k] = shape.cap ?? [-0.06, headTop(f) + 0.14, -0.2, 1];
      ctx.translate(cx, cy - (s.capY > 0 ? smooth(Math.min(1, s.capY)) : s.capY) * 0.7 * k);
      ctx.scale(k / sx, k / sy);
      ctx.rotate(rot);
      drawNightcap(ctx, shape.capColor);
      ctx.restore();
    }
    const b = (t - s.blinkAt) / 0.16;
    let open = (b >= 0 && b < 1 ? Math.abs(1 - 2 * b) : 1) * (1 - work * 0.15);
    let eyes = "open";
    const drowsy = drowsyOpen(t - s.drowsyAt);
    if (sleep > 0.5 && drowsy > 0.02) {
      open = drowsy;
      eyes = "drowsy";
    } else if (sleep > 0.5) eyes = "sleep";
    else if (t < s.happyUntil) eyes = "happy";
    else if (t < s.squeezeUntil) eyes = "squeeze";
    ctx.translate(0, fy);
    ctx.scale(1 / (1 + squish * 0.8), 1 / (1 - squish));
    ctx.translate(0, -fy);
    const face = { ...shape.face };
    if (o.shine !== void 0) face.shine = o.shine && (face.shine || true);
    if (o.catMouth) face.mouth = "cat";
    else if (o.catMouth === false && face.mouth === "cat") face.mouth = void 0;
    drawFace(ctx, f, face, o.face, eyes, open, yaw, pitch, o.ink, lead);
    ctx.restore();
    if (sleep > 0.01) {
      ctx.fillStyle = css(mix(base, WHITE, 0.35), 1);
      for (let i = 0; i < 3; i++) {
        const p = (t * 0.3 + i / 3) % 1;
        ctx.globalAlpha = Math.sin(p * Math.PI) * sleep;
        ctx.font = `700 ${size * (0.09 + p * 0.08)}px system-ui, sans-serif`;
        ctx.fillText("z", W / 2 + U * (0.6 + p * 0.35), ground - U * (1.6 + p * 0.6));
      }
      const u = t - s.drowsyAt;
      if (u >= 0 && u < DROWSY) {
        ctx.strokeStyle = ctx.fillStyle;
        [[-0.92, 2, 0.11, 0.1], [-0.68, 1.74, 0.07, 0.45], [-0.92, 2, 0.11, 1], [-0.68, 1.74, 0.07, 1.25]].forEach(([x, y, r, at]) => {
          const v = (u - at) / 0.6;
          if (v <= 0 || v >= 1) return;
          ctx.globalAlpha = sleep;
          drawTwinkle(ctx, W / 2 + U * x, ground - U * y, U * r * Math.sin(v * Math.PI));
        });
      }
      ctx.globalAlpha = 1;
    }
  };
  function frame(s, now) {
    const dt = s.last ? Math.min(0.05, (now - s.last) / 1e3) * s.o.speed : 0;
    s.last = now;
    s.t += dt;
    step(s, dt);
    if (resting(s)) return;
    draw(s);
    s.painted = true;
  }
  var AFTER = 0.3;
  var resting = (s) => s.o.calm && s.painted && s.wait === 0 && !s.move && s.life === 0 && s.sleep < 0.01 && s.t > Math.max(s.blinkAt, s.happyUntil, s.squeezeUntil) + AFTER && Math.hypot(...s.look) < 5e-3;
  var nameOf = (s) => s[0].toUpperCase() + s.slice(1);
  var createBot = (canvas, init = {}) => {
    const ctx = canvas.getContext("2d");
    const buf = document.createElement("canvas");
    const bctx = buf.getContext("2d");
    if (!ctx || !bctx) throw new Error("plush-bots: 2D canvas is not available");
    const t0 = Math.random() * 10;
    const s = {
      canvas,
      ctx,
      buf,
      bctx,
      img: null,
      ears: document.createElement("canvas"),
      earsBack: document.createElement("canvas"),
      earFront: document.createElement("canvas"),
      earHalf: document.createElement("canvas"),
      shadeKey: "",
      shapeKey: "",
      wait: 0,
      life: init.calm ? 0 : 1,
      painted: false,
      o: { ...DEFAULTS, ...init },
      want: init.state ?? DEFAULTS.state,
      idle: false,
      rest: () => {
      },
      dpr: 1,
      t: t0,
      last: 0,
      look: [0, 0],
      gaze: [0, 0],
      gazeTo: [0, 0],
      nextSaccade: 0,
      jitter: [0, 0],
      wander: [0, 0],
      nextWander: 0,
      held: null,
      skinTurn: [0, 0],
      blinkAt: -9,
      nextBlink: t0 + 1 + Math.random() * 3,
      move: null,
      happyUntil: -9,
      squeezeUntil: -9,
      squishAt: -9,
      drowsyAt: -9,
      cap: init.state === "sleeping" ? 1 : 0,
      capY: init.state === "sleeping" ? 0 : 1,
      capV: 0,
      breathPhase: 0,
      nextAction: t0 + 2 + Math.random() * 5,
      work: init.state === "working" ? 1 : 0,
      sleep: init.state === "sleeping" ? 1 : 0,
      visible: true
    };
    const box2 = boxStyle(s.o.size);
    const owned = Object.keys(box2).filter((k) => !canvas.style[k]);
    let dead = false;
    let dprQuery = null;
    const resize = () => {
      const W = s.o.size * 1.5;
      s.dpr = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(W * s.dpr);
      canvas.height = Math.round(W * s.dpr);
      s.painted = false;
      const next = boxStyle(s.o.size);
      for (const k of owned) canvas.style[k] = next[k];
      dprQuery?.removeEventListener("change", onDpr);
      dprQuery = matchMedia(`(resolution: ${devicePixelRatio || 1}dppx)`);
      dprQuery.addEventListener("change", onDpr);
    };
    const onDpr = () => {
      resize();
      redraw();
    };
    const label = () => {
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", s.o.label ?? `${nameOf(s.o.type)} bot, ${s.o.state}`);
      canvas.dataset.botAvatar = s.o.type;
      canvas.dataset.state = s.o.state;
    };
    const sync = () => {
      if (dead) return;
      const run = s.visible && !s.o.paused && !reducedMotion();
      if (run && !live.has(s)) {
        s.last = 0;
        live.add(s);
        if (!raf) raf = requestAnimationFrame(tick);
      } else if (!run) {
        live.delete(s);
        s.work = s.o.state === "working" ? 1 : 0;
        s.sleep = s.o.state === "sleeping" ? 1 : 0;
        s.cap = s.sleep;
        s.capY = 1 - s.sleep;
        s.capV = 0;
        if (s.o.calm && (s.o.paused || reducedMotion())) {
          s.life = 0;
          s.move = null;
          s.look = [0, 0];
          s.gaze = [0, 0];
          s.gazeTo = [0, 0];
          s.blinkAt = s.happyUntil = s.squeezeUntil = -9;
        }
        draw(s);
      }
    };
    const io = new IntersectionObserver(([e]) => {
      s.visible = e.isIntersecting;
      sync();
    });
    io.observe(canvas);
    const redraw = () => {
      if (dead || live.has(s)) return;
      frameStart = performance.now();
      relit = 0;
      draw(s);
    };
    const onTap = () => {
      if (dead || !s.o.interactive || s.move?.tap) return;
      if (s.o.state === "sleeping") {
        if (s.t - s.drowsyAt < DROWSY) return;
        s.squishAt = s.t;
        s.drowsyAt = s.t;
        s.nextAction = s.t + DROWSY + 3 + Math.random() * 3;
        return;
      }
      if (Math.random() < 0.5) bot.jump();
      else bot.spin();
      s.move.tap = true;
      s.nextAction = s.t + s.move.dur + 2 + Math.random() * 2;
      if (Math.random() < 0.5) bot.smile();
      else bot.squeeze();
    };
    canvas.addEventListener("pointerdown", onTap);
    const shown = (o) => s.want === "awake" && s.idle && !(o.calm ?? s.o.calm) && (o.sleepAfter ?? s.o.sleepAfter) > 0 ? "sleeping" : s.want;
    const bot = {
      update(next) {
        if (dead) return;
        if (next.state !== void 0) s.want = next.state;
        const o = { ...next, state: shown(next) };
        const resized = o.size !== void 0 && o.size !== s.o.size;
        if (o.state !== void 0 && o.state !== s.o.state) s.nextAction = s.t;
        const woke = s.o.state === "sleeping" && o.state === "awake";
        s.o = { ...s.o, ...o };
        s.painted = false;
        if (resized) resize();
        if (o.gaze) {
          s.look = [...o.gaze];
          s.gaze = [...o.gaze];
          s.gazeTo = [...o.gaze];
        }
        label();
        sync();
        if (woke && s.o.wakeHop && !s.o.calm) Math.random() < 0.5 ? bot.jump() : bot.spin();
        else redraw();
      },
      jump() {
        s.move = { at: s.t, dur: 0.75, height: 0.8, spin: false };
        redraw();
      },
      spin() {
        s.move = { at: s.t, dur: 1.05, height: 1.3, spin: true };
        redraw();
      },
      smile() {
        s.squeezeUntil = -9;
        s.happyUntil = s.t + 1.4;
        redraw();
      },
      squeeze() {
        s.happyUntil = -9;
        s.squeezeUntil = s.t + 1.2;
        redraw();
      },
      destroy() {
        dead = true;
        all.delete(s);
        if (!all.size) {
          clearInterval(idleTimer);
          idleTimer = 0;
        }
        dprQuery?.removeEventListener("change", onDpr);
        live.delete(s);
        io.disconnect();
        canvas.removeEventListener("pointerdown", onTap);
      }
    };
    s.rest = (idle) => {
      s.idle = idle;
      bot.update({});
    };
    all.add(s);
    lastInput = Math.max(lastInput, performance.now());
    if (!idleTimer) idleTimer = window.setInterval(checkIdle, 1e3);
    if (s.o.follow && !s.o.calm && !s.o.gaze && s.o.state === "awake" && pointer.at > -1e9) {
      const { to } = aim(s);
      s.look = [...to];
      s.gaze = [...to];
      s.gazeTo = [...to];
      s.held = to;
    }
    listen();
    resize();
    label();
    sync();
    return bot;
  };
  return __toCommonJS(index_exports);
})();
