import { previewTap, cellAt } from "./scenes/feed.js";
const offline = false,
  host = offline ? null : window.dy;
const ready = dy.deferFeedReady();
const canvas = document.getElementById("game");
let g = canvas.getContext("2d");
const ink = "#662d36",
  paper = "#fffcdf",
  green = "#126951";
const chart = [
  ".......gg......",
  "...gg..gl..gg..",
  "...glggllgglg..",
  "....gllglllg...",
  "..rrggllglgrr..",
  ".rppprgggrrrrd.",
  "rppyrgrrgrryrrd",
  "rpyrrrrryrrrrrd",
  "rrrrrrrrrrrrryd",
  ".rrrkrrrrrkrrd.",
  ".rhhkrsrsrkhhd.",
  "..rryrrsrryrd..",
  "...drrrrrrrd...",
  "....ddryrdd....",
  "......ddd......",
];
const colors = {
  r: "#fa374d",
  p: "#ff948e",
  g: "#168863",
  l: "#96d951",
  y: "#ffdb76",
  d: "#c42047",
  k: "#482333",
  h: "#ffb399",
  s: "#522239",
};
const shades = { r: "rd", g: "gl", p: "ph", y: "y", k: "ks" };
const names = { r: "莓红", g: "叶绿", p: "浅粉", y: "奶黄", k: "可可" };
let selected = "auto",
  pendingCount = 0,
  notice = "",
  noticeUntil = 0;
const allowed = (b, id = selected) => id === "auto" || shades[id].includes(b.t);
const leftOf = (id) => cells.filter((b) => b.at < 0 && allowed(b, id)).length;
const cells = [];
const titles = ["甜心草莓", "小蘑菇", "粉耳兔", "花蝴蝶", "向日葵", "橘子猫"];
const patterns = [
  chart,
  ...[
    [
      "rrrrr",
      "rryyyyrrr",
      "rrryyyyrrrr",
      "ryrrrrrrryyr",
      "ryyrrrrryyyrr",
      "rrrryyrrrrrrr",
      "drryyyyrrrrrd",
      "ddddddddddd",
      "yyyyyyy",
      "ykyyyky",
      "yphshpy",
      "yyyyyyy",
      "ggyyyyyyygg",
      "ggggggggggg",
    ],
    [
      "ppp...ppp",
      "phhp.phhp",
      "phhp.phhp",
      "phhp.phhp",
      "phhp.phhp",
      "ppppppppp",
      "ppppppppppp",
      "ppppppppppppp",
      "ppkpppppppkpp",
      "phhppprppphhp",
      "pppppsssppppp",
      "ppppppppppp",
      "gggkykggg",
      "ggg.y.ggg",
    ],
    [
      "k...k",
      "k.k",
      "ggg...k...ggg",
      "gllgg.k.ggllg",
      "glrylgkglyrlg",
      "glrrplklprrlg",
      "gllppkykppllg",
      "gggggkykggggg",
      "ppppkykpppp",
      "prrypkykpyrrp",
      "pryypkykpyyrp",
      "prrpp.k.pprrp",
      "ppp.....ppp",
    ],
    [
      "yyy",
      "yy.yyy.yy",
      "yyyyyyyyyyy",
      "yyydddddyyy",
      "yyddkkkddyy",
      "yyydkkkkkkkdyyy",
      "yyyddkkkddyyy",
      "yyydddddyyy",
      "yyyyyyyyyyy",
      "yy.yyy.yy",
      "ggg",
      "lll.gg..ggg",
      "gllggggllg",
      "ggggggg",
      "ggg",
    ],
    [
      "rr.......rr",
      "ryyr.....ryyr",
      "rypyr...rypyr",
      "ryyyrrrrryyyr",
      "ryyyyryryyyyr",
      "yyyyyryryyyyy",
      "ryyyyyyyyyyyyyr",
      "rryykyyyyykyyrr",
      "ryyyyyyryyyyyyr",
      "yppyyysyyyppy",
      "yyyyysssyyyyy",
      "yyyyyyyyyyy",
      "ggggrgggg",
      "ggrgg",
      "rrr",
    ],
  ].map((rows) =>
    Array.from({ length: 15 }, (_, j) => {
      const a = rows[j - Math.floor((15 - rows.length) / 2)] || "";
      return a.padStart(Math.floor((15 + a.length) / 2), ".").padEnd(15, ".");
    }),
  ),
];
let level = 0,
  slide = false;
function loadBoard() {
  cells.length = 0;
  patterns[level].forEach((row, j) =>
    [...row].forEach((t, i) => {
      if (t !== ".")
        cells.push({
          x: 80 + i * 40,
          y: 280 + j * 40,
          t,
          at: -1,
          preview: false,
          pending: false,
        });
    }),
  );
}
loadBoard();
let poster = false;
let foldX = 360,
  foldStart = 0;
let phase = "fill",
  detail = false,
  wanted = false,
  paused = false,
  mute = false,
  quiet = false,
  done = 0,
  heat = 0,
  peel = 0,
  now = 0,
  last = 0,
  freeze = 0,
  cycle = 0,
  flash = 0;
let snap,
  W,
  H,
  D,
  S,
  X,
  Y,
  buttons = [],
  touch = null,
  trail = null,
  fxs = [],
  trace,
  waiting = false,
  delay,
  sent = false,
  players = [],
  audioAt = -5,
  vibAt = -5;
const key = "strawberry.beads.multi";
if (offline)
  try {
    let data = JSON.parse(localStorage.getItem(key));
    if (Number.isInteger(data?.level) && patterns[data.level]) {
      level = data.level;
      slide = !!data.slide;
      loadBoard();
    }
    if (data?.bits?.length === cells.length && /^[01]+$/.test(data.bits)) {
      cells.forEach((b, i) => {
        if (data.bits[i] === "1") {
          b.at = 0;
          done++;
        }
      });
      if (done === cells.length)
        phase = data.won ? "won" : data.film ? "film" : "iron";
      mute = !!data.mute;
      quiet = !!data.quiet;
    }
  } catch {}
function save() {
  if (offline && detail)
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          level,
          slide,
          bits: cells.map((b) => (b.at < 0 ? 0 : 1)).join(""),
          won: phase === "won",
          film: phase === "film" || phase === "peel",
          mute,
          quiet,
        }),
      );
    } catch {}
}
function sound(i) {
  if (!detail || paused) return;
  if (!quiet && now - vibAt > 0.095) {
    vibAt = now;
    try {
      if (host) host.vibrateShort({});
      else navigator.vibrate?.(i ? 19 : 8);
    } catch {}
  }
  if (mute || (!i && now - audioAt < 0.065)) return;
  audioAt = now;
  try {
    let a = players[i];
    a.currentTime = 0;
    a.play()?.catch(() => {});
  } catch {}
}
function stop() {
  players.forEach((a) => a.pause());
}
function drop() {
  if (phase === "film") peel = 0;
  touch = null;
  trail = null;
  save();
}
function reset() {
  for (const b of cells) {
    b.at = -1;
    b.pending = false;
  }
  selected = "auto";
  pendingCount = 0;
  noticeUntil = 0;
  phase = "fill";
  done = heat = peel = 0;
  fxs = [];
  drop();
}
function show() {
  for (const b of cells) b.preview = b.at >= 0 || b.pending;
  cycle = freeze = 0;
}
function chooseColor(id) {
  if (!leftOf(id)) return;
  selected = id === selected ? "auto" : id;
  noticeUntil = 0;
}
function palette() {
  const msg =
    now < noticeUntil
      ? notice
      : selected === "auto"
        ? "" + (slide ? "按住滑过彩格，连续放豆" : "轻点彩格，一次放一颗") + ""
        : names[selected] + "还差 " + leftOf(selected) + " 颗 · 按亮格放豆";
  label(msg, 360, 959, 35, green);
  relief(13, 1001, 694, 123, 55);
  rect(
    13,
    1001,
    694,
    123,
    55,
    gradient(0, 1001, 0, 1124, "#fffef5", "#ffebcf"),
    4,
    "#be735c",
  );
  button("auto", "自动", 30, 1015, 122, 91, () => chooseColor("auto"));
  if (selected === "auto") rect(46, 1084, 90, 7, 3, green);
  ["r", "g", "p", "y", "k"].forEach((id, i) => {
    const x = 216 + i * 104,
      y = 1060,
      left = leftOf(id);
    if (left)
      buttons.push({
        id,
        x: x - 51,
        y: y - 55,
        w: 102,
        h: 110,
        cb: () => chooseColor(id),
      });
    if (selected === id) {
      dot(x, y, 48, green);
      dot(x, y, 41, paper);
    }
    g.globalAlpha = left ? 1 : 0.25;
    shade(x + 3, y + 10, 40, 36, 0.39);
    bead(x, y - 2, id, 1.47);
    g.globalAlpha = 1;
    if (!left) {
      g.strokeStyle = green;
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(x - 16, y);
      g.lineTo(x - 4, y + 13);
      g.lineTo(x + 17, y - 14);
      g.stroke();
    }
  });
}
function spark(x, y, n, color) {
  for (let i = 0; i < n; i++)
    fxs.push({
      x,
      y,
      u: (Math.random() - 0.5) * 390,
      v: -70 - Math.random() * 300,
      t: 0.33 + Math.random() * 0.36,
      color: i % 2 ? color : "#ffcf39",
    });
  if (fxs.length > 90) fxs.splice(0, fxs.length - 90);
}
function place(x, y) {
  if (touch?.finishedColor) return;
  if (phase !== "fill") return;
  let added = 0;
  const b = cellAt(cells, x, y);
  if (b && b.at < 0 && !allowed(b) && !trail) {
    notice = "请沿" + names[selected] + "色亮格放豆";
    noticeUntil = now + 0.68;
  }
  if (b && b.at < 0 && allowed(b)) {
    b.at = now;
    noticeUntil = 0;
    done++;
    added++;
    spark(b.x, b.y, 2, colors[b.t]);
  }
  if (added) {
    sound(0);
    if (selected !== "auto" && !leftOf(selected)) {
      notice = names[selected] + "拼好了，已切回自动";
      noticeUntil = now + 1.15;
      selected = "auto";
      if (touch) touch.finishedColor = true;
    }
    if (done === cells.length) {
      phase = "iron";
      drop();
      spark(115, 650, 14, "#ff6084");
      spark(605, 650, 14, "#ff6084");
    }
  }
}
function playAt(x, y) {
  if (phase !== "fill") return;
  trace(trail, [x, y], place);
  if (phase === "fill") trail = inside(x, y) ? [x, y] : null;
}
function film(start = 0) {
  foldStart = start;
  if (!start) foldX = 360;
  phase = "peel";
  peel = start;
  sound(2);
}
function action() {
  if (!detail) {
    if (waiting) return;
    if (offline) {
      scene(true);
      return;
    }
    waiting = true;
    clearTimeout(delay);
    delay = setTimeout(() => (waiting = false), 2800);
    try {
      Promise.resolve(host.enterDetail()).then(
        (a) => {
          if (a?.ok === false) waiting = false;
        },
        () => (waiting = false),
      );
    } catch {
      waiting = false;
    }
  } else if (phase === "iron") {
    phase = "heat";
    sound(1);
  } else if (phase === "film") film();
  else if (phase === "won") {
    level = (level + 1) % patterns.length;
    loadBoard();
    sticker = null;
    reset();
  }
}
async function scene(on) {
  wanted = on;
  if (on && !trace) trace = (await import("./scenes/detail.js")).trace;
  if (wanted !== on || detail === on) return;
  drop();
  stop();
  detail = on;
  waiting = false;
  clearTimeout(delay);
  fxs = [];
  flash = 0;
  if (!on) {
    show();
    demoStart();
  } else {
    for (const b of cells)
      if (b.pending) {
        b.pending = false;
        if (b.at < 0) {
          b.at = now;
          done++;
        }
      }
    pendingCount = 0;
    selected = "auto";
    noticeUntil = 0;
    if (done === cells.length && phase === "fill") phase = "iron";
  }
  if (on && !players.length)
    try {
      players = [
        new Audio("assets/snap.mp3"),
        new Audio("assets/steam.mp3"),
        new Audio("assets/film.mp3"),
      ];
    } catch {}
  if (canvas.style) canvas.style.touchAction = on ? "none" : "pan-y";
  layout();
}
function bounds(a) {
  let x = a.left ?? a.x,
    y = a.top ?? a.y;
  return [x, y, a.right ?? x + a.width, a.bottom ?? y + a.height];
}
function layout() {
  drop();
  W = window.innerWidth;
  H = window.innerHeight;
  D = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(W * D);
  canvas.height = Math.round(H * D);
  let [l, t, r, b] = snap?.safeArea
    ? bounds(snap.safeArea)
    : offline
      ? [0.02 * W, 0.07 * H, 0.98 * W, 0.93 * H]
      : [
          W * (detail ? 0.12 : 0.2),
          H * 0.15,
          W * (detail ? 0.88 : 0.8),
          H * (detail ? 0.9 : 0.75),
        ];
  // Fit the board around the screen centre. Check each vertical band independently.
  const obstacles = (snap?.avoidAreas || []).map((a) => bounds(a.rect || a));
  const cx = W / 2;
  const maxScale = Math.min(
    Math.min(cx - l, r - cx) / 360,
    (b - t) / 1152,
    H / 1280,
  );
  const bands = [
    [10, 205, 349],
    [205, 920, 344],
    [920, 1152, detail ? 350 : 290],
  ];
  let scale = Math.max(0.01, maxScale),
    offset = 0;
  outer: for (let k = 0; k <= 90; k++) {
    const v = scale * (1 - k / 100);
    const middle = (b + t - 1152 * v) / 2;
    const gaps = (b - t - 1152 * v) / 2;
    for (const shift of [0, -0.25, 0.25, -0.5, 0.5, -0.75, 0.75, -1, 1]) {
      const y = middle + shift * gaps;
      const overlap = obstacles.some(([a, c, u, d]) =>
        bands.some(
          ([top, bottom, half]) =>
            a < cx + half * v &&
            u > cx - half * v &&
            c < y + bottom * v &&
            d > y + top * v,
        ),
      );
      if (!overlap) {
        scale = v;
        offset = shift * gaps;
        break outer;
      }
    }
  }
  S = scale;
  X = cx - 360 * S;
  Y = (b + t - 1152 * S) / 2 + offset;
}
function rect(x, y, w, h, r, col, width = 0, edge = ink) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = col;
  g.fill();
  if (width) {
    g.lineWidth = width;
    g.strokeStyle = edge;
    g.stroke();
  }
}
function dot(x, y, r, c) {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}
function label(s, x, y, size, color = ink) {
  g.font = "bold " + size + "px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = color;
  g.fillText(s, x, y);
}
function star(x, y, r, col) {
  g.save();
  g.translate(x, y);
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const k = i % 2 ? r * 0.3 : r;
    g.lineTo(k * Math.sin((i * Math.PI) / 4), k * Math.cos((i * Math.PI) / 4));
  }
  g.closePath();
  g.fillStyle = col;
  g.fill();
  g.restore();
}
// Top-left window light. Bake miniature surfaces once, then reuse at any size.
const stampCache = new Map();
function offscreen(w, h = w) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}
function clamped(v) {
  return Math.min(1, Math.max(0, v));
}
function rng(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function gradient(x, y, u, v, ...stops) {
  const col = g.createLinearGradient(x, y, u, v);
  stops.forEach((s, i) =>
    Array.isArray(s)
      ? col.addColorStop(...s)
      : col.addColorStop(i / (stops.length - 1), s),
  );
  return col;
}
function shade(x, y, rx, ry, opacity) {
  g.save();
  g.translate(x, y);
  g.scale(rx, ry);
  const light = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  light.addColorStop(0, "rgba(91,30,26," + opacity + ")");
  light.addColorStop(1, "rgba(91,30,26,0)");
  g.fillStyle = light;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}
function relief(x, y, w, h, r, offset = 8) {
  for (let j = 6; j >= 0; --j) {
    const v = j * 3;
    rect(
      x - v * 0.75 + offset * 0.28,
      y - v * 0.8 + offset,
      w + 1.5 * v,
      h + 1.6 * v,
      r + v,
      "rgba(87,25,16," + (0.009 + (0.043 * (6 - j)) / 6) + ")",
    );
  }
}
// A rounded annulus (or fused square) with beveled normals, contact darkening,
// cavity occlusion, a broad satin lobe, and a sharper reflected strip.
function makeStamp(id, flat) {
  const n = 144,
    c = offscreen(n),
    ctx = c.getContext("2d");
  const image = ctx.createImageData(n, n),
    px = image.data;
  const rgb = colors[id]
    .slice(1)
    .match(/../g)
    .map((v) => parseInt(v, 16));
  const rand = rng(190 + id.charCodeAt(0));
  for (let v = 0; v < n; v++)
    for (let u = 0; u < n; u++) {
      const i = (v * n + u) * 4;
      const x = (u + 0.5) / 3 - 24,
        y = (v + 0.5) / 3 - 24;
      const top = y + (flat ? 1 : 2.5);
      const radius = Math.hypot(x, top);
      let nx = 0,
        ny = 0,
        wall = 1,
        occlusion = 1,
        edge,
        thickness = 0;
      if (flat) {
        const ax = Math.max(0, Math.abs(x) - 13.5),
          ay = Math.max(0, Math.abs(top) - 13.5);
        const d = Math.hypot(ax, ay);
        edge = 6.7 - d;
        if (edge < 0) {
          if (edge < -2.7 || top < 13.5 || Math.abs(x) > 20.1) continue;
          wall = 0.67;
          thickness = 1;
        }
        const bevel = (0.88 * clamped(1 - edge / 5) ** 2) / (d || 1);
        nx = bevel * ax * Math.sign(x);
        ny = bevel * ay * Math.sign(top);
        const indented = 0.12 * Math.exp(-((radius - 3) ** 2) / 3);
        nx -= (indented * x) / (radius || 1);
        ny -= (indented * top) / (radius || 1);
        occlusion -= 0.05 * Math.exp(-radius * 0.45);
      } else {
        edge = 18.6 - radius;
        if (edge < 0) {
          if (Math.hypot(x, y - 2.8) > 18.6 || top < 0) continue;
          thickness = 1;
          wall = 0.65 + 0.08 * Math.sin(x * 0.32) - (0.08 * x) / 18;
        }
        if (radius < 7.3) {
          // Hole wall with a pale peg catching bounced light at the back.
          const peg = clamped(5.6 - Math.hypot(x + 0.3, top - 4.9));
          const a =
            (0.32 + 0.39 * clamped((top + 3) / 10)) * (0.96 - (0.23 * x) / 8);
          for (let k = 0; k < 3; k++)
            px[i + k] =
              rgb[k] * a * (1 - peg) + [221, 195, 155][k] * peg * 0.91 + 8;
          px[i + 3] = 255;
          continue;
        }
        const side = radius < 12 ? -1 : 1;
        const gap = side < 0 ? radius - 7.3 : edge;
        const slope =
          ((0.08 + 0.85 * clamped(1 - gap / 4.7) ** 1.6) * side) /
          (radius || 1);
        nx = x * slope;
        ny = top * slope;
        occlusion = 1 - 0.16 * clamped(1 - (radius - 7.3) / 2.3);
      }
      const nz = Math.sqrt(Math.max(0.01, 1 - nx * nx - ny * ny));
      const diffuse = 0.77 * nz - 0.37 * nx - 0.51 * ny;
      const rough = flat ? 0.48 : 0.25;
      const spec = Math.max(0, 0.922 * nz - 0.205 * nx - 0.327 * ny);
      const light =
        wall *
        occlusion *
        (0.66 + 0.43 * diffuse - 0.0025 * (x + top) + (rand() - 0.5) * 0.033);
      const reflection = thickness
        ? 0
        : 0.18 * spec ** (9 / rough) +
          0.65 * spec ** (33 / rough) +
          (flat ? 0.1 : 0.19) *
            clamped(1 - Math.abs(x + 0.47 * top + 9) / 4.5) *
            clamped(edge / 2) +
          0.19 * (1 - nz) ** 2;
      for (let k = 0; k < 3; k++) {
        let base = rgb[k] * light + 4 + (k === 0 ? 4 : 0);
        px[i + k] = base + (255 - base) * reflection;
      }
      px[i + 3] = 255;
    }
  ctx.putImageData(image, 0, 0);
  return c;
}
function bead(x, y, t, scale = 1, melt = false) {
  const key = t + (melt ? "-f" : "-o");
  if (!stampCache.has(key)) stampCache.set(key, makeStamp(t, melt));
  const size = 48 * scale;
  g.drawImage(stampCache.get(key), x - size / 2, y - size / 2, size, size);
}
let cloth;
function linen() {
  if (cloth) return cloth;
  const n = 256;
  const c = offscreen(n),
    ctx = c.getContext("2d"),
    im = ctx.createImageData(n, n),
    rand = rng(77);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const k = (y * n + x) * 4,
        warp = x % 4,
        weft = y % 4;
      const stripe = (x < 128 ? 1 : 0) + (y < 128 ? 1 : 0);
      const thread = ((x >> 2) + (y >> 2)) % 2 ? warp : weft;
      const luminance =
        (rand() - 0.5) * 11 +
        [4, 2, -1, -5][thread] +
        (warp === 0 && weft === 0 ? -5 : 0);
      const rgb = [
        [255, 243, 218],
        [255, 219, 196],
        [250, 190, 172],
      ][stripe];
      for (let a = 0; a < 3; a++) im.data[k + a] = rgb[a] + luminance;
      im.data[k + 3] = 255;
    }
  ctx.putImageData(im, 0, 0);
  cloth = c;
  return c;
}
function flower(x, y, r) {
  g.save();
  g.translate(x, y);
  g.rotate(x * 0.01);
  shade(4, 10, r * 2.6, r * 2.5, 0.31);
  for (let j = 0; j < 6; j++) {
    g.rotate(Math.PI / 3);
    g.beginPath();
    g.ellipse(0, -r, r * 0.63, r * 0.95, 0, 0, Math.PI * 2);
    g.fillStyle = gradient(
      -r,
      0,
      r,
      0,
      "#e8baa4",
      "#fff9e7",
      "#fffefa",
      "#edceae",
    );
    g.fill();
  }
  dot(0, 2, r * 0.66, "#b46830");
  dot(
    0,
    0,
    r * 0.65,
    gradient(
      -r * 0.45,
      -r * 0.51,
      r * 0.5,
      r * 0.5,
      "#ffed87",
      "#ffbd24",
      "#ed7211",
    ),
  );
  for (let i = 0; i < 6; i++)
    dot(
      r * 0.38 * Math.sin(1.047 * i),
      r * 0.38 * Math.cos(1.047 * i),
      r * 0.078,
      "#f18f19",
    );
  g.restore();
}
let background = null;
function capture(w, h, d, fn) {
  const c = offscreen(Math.ceil(w * d), Math.ceil(h * d)),
    original = g;
  try {
    g = c.getContext("2d");
    g.scale(d, d);
    fn();
  } finally {
    g = original;
  }
  return c;
}
function backdrop() {
  const id = [W, H, S, X, Y, D, poster].join("/");
  if (background?.id !== id) {
    const texture = capture(W, H, D, () => {
      const t = Math.max(40, S * 121);
      const pat = g.createPattern(linen(), "repeat");
      g.save();
      g.scale(t / 256, t / 256);
      g.fillStyle = pat;
      g.fillRect(0, 0, (W * 256) / t, (H * 256) / t);
      g.restore();
      g.fillStyle = gradient(
        0,
        0,
        W,
        H,
        "#fffcdf88",
        [0.28, "#fff7d831"],
        [0.52, "#ffc49f12"],
        [0.84, "#ee9d8f21"],
        "#b050643c",
      );
      g.fillRect(0, 0, W, H);
      g.fillStyle = gradient(
        0,
        0,
        W,
        H * 0.4,
        "#96374a32",
        [0.16, "#86404908"],
        [0.2, "#fff8d721"],
        [0.59, "#fff7cb04"],
        [0.68, "#b3626420"],
        [0.73, "#a7475f20"],
        [0.81, "#ffefdb23"],
        "#fff7d511",
      );
      g.fillRect(0, 0, W, H);
      g.translate(X, Y);
      g.scale(S, S);
      const loose = (x, y, t, k) => {
        shade(x + 3, y + 9, 29 * k, 22 * k, 0.43);
        bead(x, y, t, k);
      };
      const daisy = (x, y, r) => flower(x, y, r);
      daisy(62, -91, 31);
      daisy(637, -147, 24);
      daisy(139, 1224, 28);
      daisy(610, 1208, 36);
      for (const a of [
        [152, -66, "g", 1.13],
        [213, -101, "l", 0.8],
        [564, -49, "p", 1.2],
        [697, -67, "y", 0.8],
        [36, 1167, "p", 1],
        [289, 1217, "y", 0.94],
        [458, 1178, "g", 1.17],
        [513, 1212, "l", 0.81],
        [-25, 341, "g", 1.28],
        [749, 697, "r", 1.25],
        [-36, 795, "p", 1.04],
        [759, 289, "y", 1.5],
      ])
        loose(...a);
    });
    background = { id, texture };
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(background.texture, 0, 0);
  g.imageSmoothingQuality = "medium";
  g.setTransform(D * S, 0, 0, D * S, D * X, D * Y);
}

function title() {
  g.save();
  g.translate(360, 92);

  g.lineJoin = "round";
  for (let [w, color, y] of [
    [32, "#fffdf4", 6],
    [20, ink, 9],
    [15, ink, 0],
    [0, "", 0],
  ]) {
    [..."草莓拼豆屋"].forEach((a, i) => {
      const x = (i - 2) * 110;
      g.font = "bold 108px sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      if (w) {
        g.lineWidth = w;
        g.strokeStyle = color;
        g.strokeText(a, x, y);
      } else label(a, x, 0, 108, i < 2 ? "#ff5864" : "#fff6c1");
    });
  }
  g.restore();
  star(655, 37, 25, green);
  flower(57, 123, 15);
}
function button(id, caption, x, y, w, h, cb, primary = false) {
  buttons.push({ id, x, y, w, h, cb });
  const down = touch?.id === id && !touch.drag;
  const dy = down ? 7 : 0;
  const dark = primary ? "#075e48" : "#bd6c50";
  relief(x, y, w, h, h / 2, down ? 6 : 10);
  rect(x, y + 9, w, h, h / 2, dark, 3, primary ? "#124b3b" : "#945744");
  rect(
    x,
    y + dy,
    w,
    h,
    h / 2,
    primary
      ? gradient(x, y, x, y + h, "#42c695", "#13a476", "#047453")
      : gradient(x, y, x, y + h, "#fffef3", "#fff7dc", "#ffe2bd"),
    4,
    dark,
  );
  if (!down) rect(x + w * 0.16, y + 8, w * 0.68, 4, 2, "#ffffff66");
  label(
    caption,
    x + w / 2,
    y + dy + h / 2,
    primary ? 48 : 31,
    primary ? "white" : ink,
  );
}
// Cache the tray, empty pegs and stitched mat. Only placed beads and film move.
let tray = null,
  card = null,
  shadow = null;
function drawTray(won) {
  relief(22, 222, 677, 677, 64, 19);
  rect(
    22,
    229,
    677,
    677,
    64,
    gradient(30, 0, 697, 0, "#f8b8a0", "#d57966", "#e7957b", "#bf645c"),
    3,
    "#9d503d",
  );
  rect(
    21,
    210,
    678,
    681,
    64,
    gradient(40, 224, 671, 907, "#fffef3", "#fff1d9", "#ffd7bc"),
    4,
    "#b76650",
  );
  rect(
    26,
    215,
    668,
    671,
    59,
    gradient(0, 216, 603, 899, "#fffefb", "#fff7e7", "#ffe4d0"),
    4,
    "#fffcf3",
  );
  rect(
    44,
    234,
    632,
    632,
    44,
    gradient(65, 236, 580, 866, "#cb9174", "#dcaa87", "#fffbef"),
    2,
    "#edc197",
  );
  rect(
    47,
    240,
    626,
    623,
    41,
    gradient(
      50,
      234,
      650,
      853,
      won ? "#ffe5b0" : "#f2d9c2",
      "#fff5dc",
      won ? "#ffd5b7" : "#fff1da",
    ),
  );
  if (won) {
    g.save();
    g.lineWidth = 3;
    g.setLineDash([9, 9]);
    g.strokeStyle = "#eab384";
    g.beginPath();
    g.roundRect(58, 251, 604, 600, 33);
    g.stroke();
    g.restore();
  } else {
    for (let i = 0; i < 15; i++)
      for (let j = 0; j < 15; j++) {
        const x = 80 + i * 40,
          y = 280 + j * 40;
        shade(x + 2, y + 4, 12, 10, 0.28);
        dot(x, y + 2, 5.9, "#cea689");
        dot(
          x,
          y - 0.4,
          5.9,
          gradient(x - 5, y - 4, x + 4, y + 5, "#fff", "#fff8e8", "#e6bfa1"),
        );
      }
  }
  for (const x of [48, 672])
    for (const y of [237, 863]) {
      dot(x, y, 5, "#edb797");
      dot(x, y + 1, 3.5, "#fff1d8");
    }
}
function pegBoard(won) {
  if (!tray && !won)
    tray = capture(740, 746, 1.5, () => {
      g.translate(10, -190);
      drawTray(false);
    });
  if (!card && won)
    card = capture(740, 746, 1.5, () => {
      g.translate(10, -190);
      drawTray(true);
    });
  g.drawImage(won ? card : tray, -10, 190, 740, 746);
  if (!shadow)
    shadow = capture(64, 64, 2, () => {
      shade(34, 39, 30, 24, 0.58);
      shade(32, 34, 24, 22, 0.33);
    });
}
function guide(x, y, t, match, filter) {
  if (match) {
    dot(x, y, 18.4, "#29765f");
    dot(x, y, 16.1, "#fffdf0");
  }
  g.globalAlpha = match ? 0.82 : filter ? 0.1 : 0.34;
  dot(x, y, match ? 13.8 : 16.5, colors[t]);
  g.globalAlpha = 1;
  dot(x, y, 6.5, "#fff4db");
  dot(x - 0.8, y - 1, 5.5, "#fffdf2");
}
let filmSurface;
function drawFilm(p) {
  if (!filmSurface) filmSurface = offscreen(624, 626);
  const main = g;
  try {
    g = filmSurface.getContext("2d");
    g.clearRect(0, 0, 624, 626);
    g.save();
    g.translate(-48, -238);
    paintFilm(p);
  } finally {
    g.restore();
    g = main;
  }
  g.drawImage(filmSurface, 48, 238);
}
function paintFilm(p) {
  const release = clamped((p - foldStart) / Math.max(0.001, 1 - foldStart));
  const finger = touch?.film
    ? touch.fingerX
    : phase === "peel"
      ? 360 + (foldX - 360) * (1 - release) ** 2
      : 360;
  const focus = clamped((finger - 44) / 632),
    rise = Math.min(1, p * 7),
    curl = rise * 56;
  const y = 862 - 678 * p;
  // The curl follows the pulling finger, and relaxes flat at the end.
  const lift = rise * (1 - p) * 71,
    ax = y - lift * (1 - focus),
    bx = y - lift * focus;
  function crease(d) {
    g.bezierCurveTo(
      195,
      ax + d,
      Math.max(150, finger - 83),
      y - lift + d,
      Math.max(181, Math.min(544, finger)),
      y - lift + d,
    );
    g.bezierCurveTo(
      Math.min(572, finger + 104),
      y - lift + d,
      525,
      bx + d,
      670,
      bx + d,
    );
  }
  g.save();

  if (curl > 1) {
    for (let j = 1; j < 6; j++) {
      g.beginPath();
      g.moveTo(50, ax + 5 + j * 2);
      crease(5 + j * 2);
      g.strokeStyle = "#74363813";
      g.lineWidth = j * 4;
      g.stroke();
    }
  }
  g.beginPath();
  g.moveTo(50, ax);
  crease(0);
  g.lineTo(670, 240);
  g.lineTo(50, 240);
  g.closePath();
  const shift = 160 * p + 0.16 * (finger - 360) + 10 * Math.sin(now * 2.1);
  g.fillStyle = gradient(
    30 + shift,
    370,
    640 + shift,
    678,
    "#daecfa39",
    [0.18, "#e8ffff59"],
    [0.25, "#ffffff97"],
    [0.28, "#edfcff47"],
    [0.31, "#ffffff81"],
    [0.36, "#d7edff3c"],
    [0.69, "#cdffff26"],
    [0.79, "#fffdf67f"],
    [0.95, "#eaf4ff3c"],
    "#f5ffff6b",
  );
  g.fill();
  g.strokeStyle = "#ffffffce";
  g.lineWidth = 4;
  g.stroke();
  if (curl > 1) {
    g.beginPath();
    g.moveTo(50, ax - curl * 0.46);
    crease(-curl * 0.46);
    g.lineCap = "round";
    g.lineWidth = curl;
    g.strokeStyle = gradient(
      55,
      y,
      668,
      y,
      "#fffcf5ed",
      "#fff7e2",
      "#fbf2e3",
      "#fffdf7",
    );
    g.stroke();
    for (const [h, v, c] of [
      [-0.79, 0.27, "#ab836139"],
      [-0.57, 0.19, "#e1bf9144"],
      [-0.32, 0.2, "#ffffffd0"],
      [-0.11, 0.085, "#d0ad8344"],
    ]) {
      g.beginPath();
      g.moveTo(50, ax + h * curl);
      crease(h * curl);
      g.strokeStyle = c;
      g.lineWidth = v * curl;
      g.stroke();
    }
  } else if (phase === "film") {
    rect(475, 788, 174, 57, 27, "#fffef1", 3, "#c87c62");
    label("↑ 上滑揭膜", 562, 817, 28);
  }
  g.restore();
}
function roller() {
  const x = heat * 890 - 90;
  g.save();
  g.translate(x, 0);
  relief(-37, 252, 76, 602, 35, 14);
  rect(
    -33,
    240,
    66,
    627,
    32,
    gradient(
      -33,
      0,
      33,
      0,
      "#6f3643",
      "#eed6b9",
      "#fff9da",
      "#bb8a75",
      "#6e3644",
    ),
    3,
    "#a76152",
  );
  rect(
    -45,
    272,
    90,
    560,
    32,
    gradient(
      -45,
      0,
      45,
      0,
      "#a73243",
      [0.19, "#ff7153"],
      [0.33, "#ffbf8e"],
      [0.38, "#fff0bf"],
      [0.52, "#ff876d"],
      [0.85, "#df404f"],
      "#a02438",
    ),
    3,
    "#a74c49",
  );
  for (let j = 0; j < 8; j++) {
    const u = (now * 1.9 + j * 0.21) % 1;
    dot(
      -43 - 55 * u,
      317 + j * 71 - 35 * u,
      8 + 15 * u,
      "rgba(255,255,255," + 0.75 * (1 - u) + ")",
    );
  }
  g.restore();
}
function stickerBase() {
  // Union the outlines, then shade the single paper cutout.
  if (!sticker) {
    const cutout = capture(660, 660, 1.5, () => {
      g.translate(-30, -230);
      for (const b of cells) rect(b.x - 31, b.y - 31, 62, 62, 15, "#fffef5");
    });
    sticker = capture(710, 710, 1.5, () => {
      g.shadowOffsetX = 2;
      g.shadowOffsetY = 13.5;
      g.shadowBlur = 18;
      g.shadowColor = "rgba(112,43,38,.35)";
      g.drawImage(cutout, 25, 25, 660, 660);
    });
  }
  g.drawImage(sticker, 5, 205, 710, 710);
}
let sticker = null;
function board() {
  const won = detail && phase === "won";
  pegBoard(won);
  g.save();
  if (won) {
    g.translate(360, 554);
    g.scale(0.9, 0.9);
    g.translate(-360, -560);
    stickerBase();
  }
  for (const b of cells) {
    const { x, y, t } = b;
    const filled = detail ? b.at >= 0 : b.preview || b.pending || b.at >= 0;
    if (!filled)
      guide(
        x,
        y,
        t,
        detail && selected !== "auto" && allowed(b),
        detail && selected !== "auto",
      );
    else if (!won) g.drawImage(shadow, x - 32, y - 32, 64, 64);
  }
  const gleam = (now % 4) * 467 - 380;
  for (const b of cells) {
    const { x, y, t } = b;
    if (!(detail ? b.at >= 0 : b.preview || b.pending || b.at >= 0)) continue;
    const p = detail ? clamped((now - b.at) / 0.19) : 1;
    const merged =
      detail &&
      (won ||
        phase === "peel" ||
        phase === "film" ||
        (phase === "heat" && x < heat * 890 - 90));
    const lift = 32 * (1 - p) ** 2;
    bead(x, y - lift, t, 1 + 0.14 * Math.sin(Math.PI * p), merged);
    if (t === "k" && y === 640 && p > 0.7) dot(x - 6, y - 7, 5.5, "#fffef4");
    if (won) {
      const amount = clamped(1 - Math.abs(x + 0.46 * y - gleam) / 100);
      if (amount > 0)
        rect(
          x - 19,
          y - 20,
          38,
          38,
          6,
          "rgba(255,251,230," + 0.3 * amount + ")",
        );
    }
  }
  g.restore();
  if (detail && ["heat", "film", "peel"].includes(phase)) {
    drawFilm(phase === "heat" ? 0 : peel);
    if (phase === "heat") roller();
  }
  if (won) {
    for (let i = 0; i < 4; i++)
      star(
        [133, 586, 141, 579][i],
        [348, 342, 745, 760][i],
        22 + 6 * Math.cos(now * 4 + i),
        "#ffad16",
      );
  }
  if (trail) {
    g.save();
    g.lineWidth = 4;
    g.strokeStyle = "#fffef5e5";
    g.beginPath();
    g.arc(...trail, 25, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }
}

function render() {
  buttons = [];
  backdrop();
  if (!detail) title();
  else {
    if (offline) {
      button("back", "返回", 14, 15, 105, 91, () => scene(false));
      button("sound", mute ? "声音关" : "声音开", 563, 15, 143, 91, () => {
        mute = !mute;
        if (mute) stop();
        else sound(0);
        save();
      });
    }
    for (const [i, name] of ["拼豆", "滑豆"].entries()) {
      const active = slide === !!i,
        x = 130 + i * 142;
      button(
        "mode" + i,
        name,
        x,
        15,
        132,
        91,
        () => {
          slide = !!i;
          noticeUntil = 0;
          save();
        },
        active,
      );
    }
    button("buzz", quiet ? "振动关" : "振动开", 415, 15, 138, 91, () => {
      quiet = !quiet;
      save();
    });
    label(
      phase === "won"
        ? titles[level] + "完成！"
        : "第" +
            (level + 1) +
            "/6关 · " +
            titles[level] +
            "  " +
            done +
            " / " +
            cells.length,
      360,
      152,
      41,
    );
    rect(81, 186, 558, 13, 6, paper);
    if (done) rect(81, 186, (558 * done) / cells.length, 13, 6, "#e13050");
  }
  board();
  if (!detail) {
    label(
      flash > 0
        ? notice
        : done + pendingCount > 0
          ? "已拼 " + (done + pendingCount) + " / " + cells.length
          : "轻点试拼 · 进入后切换模式",
      360,
      960,
      37,
      green,
    );
    button(
      "go",
      waiting
        ? "正在进入…"
        : phase === "won"
          ? "查看成品"
          : done + pendingCount > 0
            ? "继续拼豆"
            : offline
              ? "开始拼豆"
              : "进入详情拼豆",
      84,
      1005,
      552,
      108,
      action,
      true,
    );
  } else if (phase === "fill") {
    palette();
  } else {
    const status = {
      iron: "豆子放齐啦，压平它们吧",
      heat: "正在熨烫…",
      film: "在豆板上向上滑，或点下方按钮",
      peel: "马上就好…",
      won: level === 5 ? "六关全部完成！" : "下一关 · " + titles[level + 1],
    };
    label(status[phase], 360, 959, 36, green);
    if (phase === "won") {
      button("retry", "重玩本关", 36, 1005, 262, 108, reset);
      button(
        "advance",
        level === 5 ? "从头再拼" : "下一关",
        319,
        1005,
        365,
        108,
        action,
        true,
      );
    } else if (["iron", "film"].includes(phase))
      button(
        "next",
        phase === "iron"
          ? "开始熨烫"
          : phase === "film"
            ? "揭开薄膜"
            : "再拼一次",
        86,
        1005,
        548,
        108,
        action,
        true,
      );
  }
  for (const a of fxs) {
    g.globalAlpha = Math.min(1, a.t * 6);
    star(a.x, a.y, 5 + 6 * Math.min(1, a.t * 3), a.color);
  }
  g.globalAlpha = 1;
}
function tick(ts) {
  const dt = last ? Math.max(0, Math.min(0.05, (ts - last) * 0.001)) : 0;
  last = ts;
  if (!paused && !document.hidden) {
    now += dt;
    freeze -= dt;
    flash -= dt;
    if (!detail && freeze <= 0 && !done && !pendingCount) {
      cycle += dt;
      const n = Math.floor(cycle * 28);
      const list = cells.filter((b) => !b.preview);
      if (n > 0 && list.length) {
        list[0].preview = true;
        cycle -= 1 / 28;
      }
      if (!list.length && cycle > 1.5) {
        show();
        demoStart();
      }
    }
    if (detail && phase === "heat") {
      heat += dt * 0.92;
      if (heat >= 1) {
        phase = "film";
        save();
      }
    }
    if (detail && phase === "peel") {
      peel += dt * 1.6;
      if (peel >= 1) {
        phase = "won";
        save();
        spark(108, 531, 24, "#ff495a");
        spark(612, 531, 24, green);
      }
    }
    for (let a of fxs) {
      a.t -= dt;
      a.x += dt * a.u;
      a.y += dt * a.v;
      a.v += dt * 640;
    }
    fxs = fxs.filter((a) => a.t > 0);
    render();
    if (!sent) {
      sent = true;
      ready();
    }
  }
  requestAnimationFrame(tick);
}
function inside(x, y) {
  return x >= 38 && x <= 682 && y >= 230 && y <= 883;
}
function hit(x, y) {
  return buttons.find(
    (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h,
  );
}
function input(e) {
  if (paused || !sent) return;
  const x = (e.clientX - X) / S,
    y = (e.clientY - Y) / S,
    b = hit(x, y);
  if (e.type === "pointerdown") {
    if (touch || (!b && !inside(x, y))) return;
    touch = {
      pointer: e.pointerId,
      x,
      y,
      id: b?.id,
      time: Date.now(),
      drawing: detail && phase === "fill" && !b,
    };
    if (detail && phase === "film" && !b) {
      touch.film = true;
      touch.fingerX = x;
      try {
        canvas.setPointerCapture?.(e.pointerId);
      } catch {}
    }
    if (touch.drawing) {
      try {
        canvas.setPointerCapture?.(e.pointerId);
      } catch {}
      playAt(x, y);
    }
    return;
  }
  if (!touch || e.pointerId !== touch.pointer) return;
  if (e.type === "pointercancel" || e.type === "lostpointercapture") {
    drop();
    return;
  }
  if (touch.film) {
    if (e.cancelable) e.preventDefault();
    touch.fingerX = Math.min(670, Math.max(50, x));
    peel = Math.max(0, Math.min(0.96, (touch.y - y) / 620));
    if (e.type === "pointerup") {
      const amount = peel;
      foldX = touch.fingerX;
      const upward = touch.y - y > Math.abs(touch.x - x) * 0.8;
      drop();
      if (amount >= 0.12 && upward) film(amount);
    }
    return;
  }
  if (touch.drawing) {
    if (e.cancelable) e.preventDefault();
    if (slide && (inside(x, y) || trail)) playAt(x, y);
    if (e.type === "pointerup") drop();
    return;
  }
  if (Math.hypot(x - touch.x, y - touch.y) * S > 9) touch.drag = true;
  if (e.type !== "pointerup") return;
  const p = touch;
  drop();
  if (p.drag || Date.now() - p.time > 520) return;
  if (b && p.id === b.id) b.cb();
  else if (!p.id && inside(x, y)) {
    if (!detail) {
      const picked = phase === "fill" ? previewTap(cells, x, y) : [];
      if (picked.length) {
        for (const a of picked) {
          a.pending = true;
          pendingCount++;
          spark(a.x, a.y, 3, colors[a.t]);
        }
        show();
        notice = "试拼 " + pendingCount + " 颗 · 进入后保留";
      } else
        notice =
          phase === "won"
            ? titles[level] + "已完成"
            : done + pendingCount === cells.length
              ? "豆子已齐，进入详情熨烫"
              : "点一下还没拼好的彩格";
      freeze = flash = 0.85;
      spark(x, y, 9, "#f73a43");
    }
  }
}
function pause() {
  drop();
  stop();
  last = 0;
}
for (const t of [
  "pointerdown",
  "pointermove",
  "pointerup",
  "pointercancel",
  "lostpointercapture",
])
  canvas.addEventListener(t, input);
window.addEventListener("resize", layout);
window.addEventListener("blur", pause);
window.addEventListener("pagehide", pause);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
function demoStart() {
  if (!done && !pendingCount)
    for (let b of cells)
      b.preview = b.y <= 560 || b.x < 290 || ["k", "s", "h"].includes(b.t);
}
show();
demoStart();
layout();
if (host) {
  host.watchSafeArea((a) => {
    snap = a;
    layout();
  });
  host.onLifecycleChange((a) => {
    paused = a.visible === false || a.type === "hide";
    if (paused) pause();
    if (a.type === "init" || a.type === "scene" || a.scene)
      scene(a.scene === "detail");
    if (a.type === "scene") {
      snap = host.refreshSafeArea?.() || snap;
      layout();
    }
  });
}
requestAnimationFrame(tick);
