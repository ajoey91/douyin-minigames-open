import { previewTap } from "./scenes/feed.js";
const offline = false,
  host = offline ? null : window.dy,
  ready = host?.deferFeedReady();
const canvas = document.getElementById("game"),
  g = canvas.getContext("2d");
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
  r: "#ff414e",
  p: "#ff9488",
  g: "#16865b",
  l: "#91d945",
  y: "#ffe599",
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
chart.forEach((row, j) =>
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
let poster = false;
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
const key = "strawberry.beads.1";
if (offline)
  try {
    let data = JSON.parse(localStorage.getItem(key));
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
        ? "滑动自动放豆，也可以点选颜色"
        : names[selected] + "还差 " + leftOf(selected) + " 颗 · 沿亮格滑动";
  label(msg, 360, 959, 35, green);
  rect(13, 1001, 694, 123, 55, "#fff9e8", 4);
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
  for (const b of cells)
    if (b.at < 0 && allowed(b) && (b.x - x) ** 2 + (b.y - y) ** 2 <= 51 ** 2) {
      b.at = now;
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
      spark(360, 550, 30, "#ff6084");
    }
  }
}
function playAt(x, y) {
  if (phase !== "fill") return;
  trace(trail, [x, y], place);
  if (phase === "fill") trail = [x, y];
}
function film(start = 0) {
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
  else if (phase === "won") reset();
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
function flower(x, y, r) {
  for (let i = 0; i < 5; i++)
    dot(
      x + Math.cos(i * 1.257) * r,
      y + Math.sin(i * 1.257) * r,
      r * 0.76,
      "#fffdf2",
    );
  dot(x, y, r * 0.7, "#f9af21");
}
function bead(x, y, t, scale = 1, melt = false) {
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  if (melt) {
    rect(-20, -18, 40, 41, 8, ink);
    rect(-20, -21, 40, 40, 8, colors[t]);
    rect(-15, -16, 29, 4, 2, "rgba(255,255,255,.29)");
  } else {
    dot(0, 5, 19.6, "#9f5b50");
    dot(0, 2, 19.4, colors[t]);
    dot(0, 2, 19.4, "rgba(62,0,20,.23)");
    dot(0, -2, 19.4, colors[t]);
    g.lineWidth = 4;
    g.lineCap = "round";
    g.strokeStyle = "rgba(255,255,255,.66)";
    g.beginPath();
    g.arc(0, -2, 15, 3.65, 5.13);
    g.stroke();
    dot(0, -1, 8, "rgba(255,255,255,.52)");
    dot(0, -2, 7.5, "#652e38");
    dot(0, 0, 5.7, colors[t]);
    dot(0, 0, 5.7, "rgba(45,8,14,.42)");
  }
  g.restore();
}
function backdrop() {
  g.setTransform(D, 0, 0, D, 0, 0);
  g.fillStyle = "#fff1ca";
  g.fillRect(0, 0, W, H);
  const k = Math.max(18, 55 * S);
  g.fillStyle = "rgba(255,146,123,.16)";
  for (let x = 0; x < W; x += 2 * k) g.fillRect(x, 0, k, H);
  for (let y = 0; y < H; y += 2 * k) g.fillRect(0, y, W, k);
  g.translate(X, Y);
  g.scale(S, S);
  for (let i = -3; i <= 3; i++) {
    flower(121 + i * 310, -95, 23);
    flower(230 + i * 300, 1228, 19);
    bead(260 + i * 321, -39, i % 2 ? "l" : "r", 0.93);
    bead(35 + i * 300, 1178, i % 2 ? "p" : "g", 0.85);
  }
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
  rect(x, y + 9, w, h, h / 2, ink);
  let dy = touch?.id === id && !touch.drag ? 7 : 0;
  rect(x, y + dy, w, h, h / 2, primary ? "#127453" : "#eca36d", 5);
  rect(
    x + 4,
    y + dy + 4,
    w - 8,
    h - 15,
    h / 2 - 6,
    primary ? "#26ab78" : paper,
  );
  rect(x + w * 0.17, y + dy + 10, w * 0.27, 6, 3, "rgba(255,255,255,.42)");
  label(
    caption,
    x + w / 2,
    y + dy + h / 2,
    primary ? 48 : 31,
    primary ? "#ffffff" : ink,
  );
}
function board() {
  rect(21, 237, 678, 678, 63, "rgba(102,39,45,.14)");
  rect(21, 226, 678, 678, 61, "#e88771", 6);
  rect(21, 211, 678, 678, 61, "#fffdf5", 6);
  rect(44, 234, 632, 632, 44, "#ffe4cc", 4, "#edb399");
  rect(48, 241, 624, 621, 39, "#fff4df");
  let won = detail && phase === "won";
  if (!won)
    for (let i = 0; i < 15; i++)
      for (let j = 0; j < 15; j++) {
        let x = 80 + i * 40,
          y = 280 + j * 40;
        dot(x, y + 3, 7, "#e7c9a9");
        dot(x, y, 7, "#fffcf3");
      }
  g.save();
  if (won) {
    g.translate(360, 560);

    g.scale(0.94, 0.94);
    g.translate(-360, -560);
  }
  for (let b of cells) {
    const { x, y, t } = b,
      filled = detail ? b.at >= 0 : b.preview || b.pending || b.at >= 0;
    if (!filled) {
      const match = detail && selected !== "auto" && allowed(b);
      if (match) dot(x, y, 19.5, green);
      g.globalAlpha = match
        ? 0.92
        : detail && selected !== "auto"
          ? 0.095
          : 0.33;
      dot(x, y, 18, colors[t]);
      g.globalAlpha = 1;
      dot(x, y, 7, paper);
    } else {
      const p = detail ? Math.min(1, (now - b.at) / 0.18) : 1;
      if (!detail && !b.pending && b.at < 0 && !poster) g.globalAlpha = 0.78;
      const merged =
        detail &&
        (won ||
          phase === "peel" ||
          phase === "film" ||
          (phase === "heat" && x < heat * 890 - 90));
      bead(
        x,
        y - 32 * (1 - p) ** 2,
        t,
        1 + 0.15 * Math.sin(Math.PI * p),
        merged,
      );
      g.globalAlpha = 1;
      if (t === "k" && y === 640 && p > 0.7) dot(x - 6, y - 6, 6, "#fffef4");
    }
  }
  g.restore();
  if (detail && ["heat", "film", "peel"].includes(phase)) {
    let p = phase === "peel" || phase === "film" ? peel : 0;
    g.save();
    g.beginPath();
    g.rect(44, 234, 632, 632);
    g.clip();
    g.translate(0, -650 * p);
    rect(50, 240, 620, 622, 34, "rgba(255,255,255,.25)", 4, "white");
    for (let i = 0; i < 3; i++) {
      g.save();
      g.translate(210 + i * 150, 515);
      g.rotate(0.5);
      rect(0, -220, 37, 440, 14, "rgba(255,255,255,.27)");
      g.restore();
    }
    rect(465, 799, 188, 54, 24, "#fff8cb", 3);
    label("上滑揭膜", 559, 826, 30);
    g.restore();
    if (phase === "heat") {
      let x = heat * 890 - 90;
      rect(x - 36, 246, 72, 610, 34, "#e66e4a", 5);
      rect(x - 22, 258, 22, 570, 11, "#fff7b0");
    }
  }
  if (won) {
    for (let i = 0; i < 4; i++)
      star(
        [133, 586, 141, 579][i],
        [348, 342, 745, 760][i],
        23 + 6 * Math.cos(now * 4 + i),
        "#ffad16",
      );
  }
  if (trail) {
    dot(...trail, 47, "rgba(255,255,255,.32)");
    star(...trail, 23, "white");
  }
}
function render() {
  buttons = [];
  backdrop();
  if (!detail) title();
  else {
    if (offline) {
      button("back", "返回", 22, 15, 137, 91, () => scene(false));
      button("sound", mute ? "声音关" : "声音开", 532, 15, 163, 91, () => {
        mute = !mute;
        if (mute) stop();
        else sound(0);
        save();
      });
    }
    button("buzz", quiet ? "振动关" : "振动开", 271, 15, 178, 91, () => {
      quiet = !quiet;
      save();
    });
    label(
      phase === "won"
        ? "草莓贴纸完成！"
        : "草莓拼豆  " + done + " / " + cells.length,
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
          : "自动演示 · 轻点彩格试拼",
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
      won: "151 颗拼豆 · 甜心草莓贴纸",
    };
    label(status[phase], 360, 959, 36, green);
    if (["iron", "film", "won"].includes(phase))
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
    star(a.x, a.y, 11, a.color);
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
        spark(250, 585, 36, "#ff495a");
        spark(480, 550, 36, green);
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
      ready?.();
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
    peel = Math.max(0, Math.min(0.96, (touch.y - y) / 620));
    if (e.type === "pointerup") {
      const amount = peel,
        click =
          Math.hypot(x - touch.x, y - touch.y) * S < 9 &&
          Date.now() - touch.time < 520;
      drop();
      if (amount >= 0.12 || click) film(amount);
    }
    return;
  }
  if (touch.drawing) {
    if (e.cancelable) e.preventDefault();
    if (inside(x, y)) playAt(x, y);
    else trail = null;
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
            ? "草莓贴纸已完成"
            : done + pendingCount === cells.length
              ? "豆子已齐，进入详情熨烫"
              : "点一下还没拼好的彩格";
      freeze = flash = 0.85;
      spark(x, y, 9, "#f73a43");
    } else if (phase === "film") film();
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
