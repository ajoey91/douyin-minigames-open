import { tapOnly } from "./scenes/feed.js";
const ready = dy.deferFeedReady();
const offline = false,
  host = offline ? null : window.dy,
  canvas = document.getElementById("game"),
  g = canvas.getContext("2d");
const ink = "#51241e",
  white = "#fffaf0",
  pi = Math.PI,
  flavors = ["焦糖奶冻", "莓莓奶冻", "抹茶奶冻"];
let W,
  H,
  D,
  S,
  X,
  Y,
  snap,
  detail = false,
  paused = false,
  sent = false,
  waiting = false,
  desired = false,
  press,
  level = 0,
  broken = [],
  soft = 0,
  parts = [],
  touch = null,
  age = 0,
  hit = null,
  stretch = 0,
  speed = 0,
  mute = false,
  players = [],
  timer,
  poster = false;
const count = () => 4 + level * 2,
  won = () => soft >= 3;
function drop() {
  touch = null;
}
function bounds(a) {
  let x = a.left ?? a.x,
    y = a.top ?? a.y;
  return [x, y, a.right ?? x + a.width, a.bottom ?? y + a.height];
}
function layout() {
  paints.clear();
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
    [920, 1152, 350],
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
// Fixed design-space paints share the same canvas. Resize invalidates the cache.
const paints = new Map();
let remainingPaints = 0,
  custard,
  glaze;
function grad(x, y, u, v, ...colors) {
  const key = [x, y, u, v, ...colors].join("/");
  if (paints.has(key)) return paints.get(key);
  if (remainingPaints === 0) return colors[Math.floor(colors.length / 2)];
  remainingPaints--;
  const l = g.createLinearGradient(x, y, u, v);
  colors.forEach((c, i) => l.addColorStop(i / (colors.length - 1), c));
  paints.set(key, l);
  return l;
}
function oval(x, y, a, b, c) {
  g.beginPath();
  g.ellipse(x, y, a, b, 0, 0, 2 * pi);
  g.fillStyle = c;
  g.fill();
}
function line(c, w) {
  g.lineWidth = w;
  g.strokeStyle = c;
  g.lineCap = "round";
  g.stroke();
}
function fill(c) {
  g.fillStyle = c;
  g.fill();
}
function wedge(i) {
  const step = (2 * pi) / count(),
    a = i * step,
    b = a + step;
  function edge(q, rev) {
    for (let j = 1; j < 8; j++) {
      const k = rev ? 8 - j : j,
        r = k / 8,
        t = q + 0.13 * Math.sin(k * 8 + q * 5) * (1 - r);
      g.lineTo(360 + 222 * r * Math.cos(t), 448 + 117 * r * Math.sin(t));
    }
  }
  g.beginPath();
  g.moveTo(360, 448);
  edge(a, false);
  g.ellipse(360, 448, 222, 117, 0, a, b);
  edge(b, true);
  g.closePath();
}
function pudding() {
  const [light, mid, dark] = [
    ["#fff6be", "#ffcf5c", "#d57518"],
    ["#ffe0d8", "#ff9694", "#ca4456"],
    ["#f6ffbb", "#bbdf6d", "#618841"],
  ][level];
  for (let i = 10; i > 0; i--)
    oval(377, 777, 292 + i * 6, 126 + i * 4, "#82311608");
  oval(360, 751, 342, 158, "#347472");
  oval(
    360,
    739,
    342,
    158,
    grad(90, 669, 550, 890, "#f7fff0", "#9ddfce", "#5bafa4"),
  );
  oval(360, 732, 337, 151, "#fff9e8");
  oval(360, 733, 305, 132, "#9bd4c3");
  oval(360, 738, 297, 125, "#e7f4db");
  for (let i = 0; i < 44; i++)
    dot(
      360 + 321 * Math.cos((i * pi) / 22),
      734 + 141 * Math.sin((i * pi) / 22),
      4,
      "#48a195",
    );
  oval(363, 742, 283, 107, "#b44414");
  oval(358, 733, 279, 105, "#ed8821");
  g.save();
  g.translate(360, 765);
  g.scale(1 + stretch * 0.45, 1 - stretch);
  g.translate(-360, -765);
  g.beginPath();
  g.moveTo(138, 448);
  g.lineTo(101, 685);
  g.bezierCurveTo(68, 861, 652, 861, 619, 685);
  g.lineTo(582, 448);
  g.closePath();
  fill(custard);
  line("#974519", 4);
  oval(165, 606, 16, 63, "#ffffff53");
  oval(159, 685, 10, 13, "#ffffff80");
  oval(360, 464, 224, 127, "#b85611");
  for (const [x, y, r] of [
    [182, 526, 17],
    [216, 532, 7],
    [509, 560, 16],
    [539, 533, 9],
  ]) {
    rect(
      x - r,
      y - 74,
      2 * r,
      100,
      r,
      grad(x - r, 0, x + r, 0, "#9e340f", "#e87413", "#af3e0f"),
    );
    oval(x - 4, y + 11, 3, 7, "#ffd166");
  }
  oval(360, 448, 224, 119, light);
  for (let i = 0; i < count(); i++)
    if (!broken.includes(i)) {
      wedge(i);
      fill(glaze);
      line(broken.length ? "#76260c" : "#f9a632", broken.length ? 4 : 1);
      if (broken.length) {
        g.save();
        g.translate(0, -3);
        wedge(i);
        line("#ffde77", 2);
        g.restore();
      }
    }
  for (let i = 0; i < 160; i++) {
    const q = i * 2.399,
      r = 0.94 * Math.sqrt(i / 160),
      k = Math.floor(((q % (2 * pi)) * count()) / (2 * pi));
    if (!broken.includes(k))
      dot(
        360 + 222 * r * Math.cos(q),
        448 + 117 * r * Math.sin(q),
        1 + (i % 4),
        i % 3 ? "#8d250632" : "#fff39390",
      );
  }
  g.beginPath();
  g.ellipse(360, 448, 201, 99, 0, 3.59, 4.65);
  line("#ffffdbb8", 14);
  oval(178, 418, 10, 7, white);
  oval(493, 497, 32, 7, "#fff9cb9c");
  for (const x of [260, 460]) {
    oval(x + (x < 360 ? -32 : 32), 693, 34, 17, "#ef63557c");
    if (stretch > 0.09 || won()) {
      g.beginPath();
      g.arc(x, 675, 21, 3.44, 5.98);
      line(ink, 10);
    } else {
      oval(x, 659, 19, 27, ink);
      dot(x - 5, 650, 7, white);
      dot(x + 6, 667, 3, white);
    }
  }
  g.beginPath();
  g.arc(360, 674, 24, 0, pi);
  line(ink, 8);
  g.restore();
}
function render() {
  remainingPaints = 2;
  const [light, mid, dark] = [
    ["#fff6be", "#ffcf5c", "#d57518"],
    ["#ffe0d8", "#ff9694", "#ca4456"],
    ["#f6ffbb", "#bbdf6d", "#618841"],
  ][level];
  custard = grad(95, 550, 628, 570, dark, mid, light, mid, mid, dark);
  glaze = grad(
    245,
    329,
    350,
    570,
    "#803014",
    "#cc4a08",
    "#ffb629",
    "#ff8a07",
    "#bd4105",
    "#84250c",
  );

  g.setTransform(D, 0, 0, D, 0, 0);
  g.fillStyle = grad(0, 0, W, H, "#ffedb5", "#ffda95", "#f9a477");
  g.fillRect(0, 0, W, H);
  g.translate(X, Y);
  g.scale(S, S);
  for (let i = -9; i < 10; i++) {
    g.save();
    g.translate(360, 520);
    g.rotate((i * pi) / 9);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(-115, -2100);
    g.lineTo(115, -2100);
    fill("#fff9ce38");
    g.restore();
  }
  for (let j = 0; j < 36; j++)
    star(
      ((j * 317) % 900) - 90,
      ((j * 569) % 1530) - 170,
      6 + (j % 12),
      "#fffde8a0",
    );
  const title =
    poster || !detail
      ? "焦糖脆脆捏"
      : won()
        ? level === 2
          ? "三味全通关"
          : "奶冻大成功"
        : flavors[level];
  g.lineJoin = "round";
  g.font = "bold 102px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  for (const [c, w, y] of [
    [white, 31, 169],
    ["#82340f", 21, 171],
    [ink, 15, 162],
  ]) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.strokeText(title, 360, y);
  }
  label(title, 360, 162, 102, "#fff4b1");
  rect(155, 236, 410, 62, 31, ink);
  label(
    !detail
      ? "酥脆糖壳  ×  软弹布丁"
      : "第 " +
          (level + 1) +
          " / 3 关   ·   " +
          (broken.length < count()
            ? "碎壳 " + broken.length + "/" + count()
            : "捏捏 " + soft + "/3"),
    360,
    266,
    33,
    white,
  );
  if (detail && offline) {
    label("返回", 94, 44, 32);
    label(mute ? "声音关" : "声音开", 618, 44, 32);
  }
  pudding();
  if (hit && age - hit.at < 0.57) {
    g.save();
    g.translate(hit.x, hit.y);
    g.globalAlpha = Math.min(1, (0.57 - age + hit.at) * 4);
    for (let i = 0; i < 7; i++) {
      g.rotate(0.9);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(18, -6);
      g.lineTo(31, 3);
      g.lineTo(47 + i * 5, -7);
      line("#76220c", 5);
      line("#fff2bc", 2);
    }
    g.restore();
  }
  for (const f of parts) {
    g.save();
    g.translate(f.x, f.y);
    g.rotate(f.a);
    g.globalAlpha = Math.min(1, f.life * 6);
    if (f.spark) star(0, 0, f.r, f.c);
    else {
      g.beginPath();
      g.moveTo(-f.r, -f.r);
      g.lineTo(f.r * 1.3, -f.r * 0.45);
      g.lineTo(-2, f.r);
      g.closePath();
      fill(f.c);
      line("#fff1a6", 3);
    }
    g.restore();
  }
  const shell = broken.length < count(),
    button = !detail || won();
  label(
    poster
      ? "轻敲碎糖壳，长按捏布丁"
      : !detail
        ? "点点布丁，试试手感"
        : won()
          ? flavors[level] + " · 完成！"
          : shell
            ? "轻敲布丁，让糖壳裂开"
            : "按住布丁，松手看它弹起来",
    360,
    940,
    38,
  );
  if (!button) {
    const n = shell ? count() : 3,
      completed = shell ? broken.length : soft;
    for (let i = 0; i < n; i++) {
      const cx = 360 + (i - (n - 1) / 2) * 64;
      dot(cx, 1034, 24, "#fff8db");
      dot(cx, 1034, 18, i < completed ? "#108471" : "#d89b65");
      if (i < completed) star(cx, 1034, 12, white);
    }
    label(
      touch?.body
        ? "松开手指"
        : shell
          ? "还剩 " + (n - completed) + " 块糖壳"
          : "再捏 " + (3 - soft) + " 次",
      360,
      1096,
      34,
    );
    return;
  }
  rect(93, 1012, 534, 110, 55, button ? "#185f57" : "#a74e23");
  rect(
    93,
    1001,
    534,
    110,
    55,
    button ? grad(0, 1001, 0, 1111, "#41bfa0", "#118270") : "#fff3ce",
    5,
    button ? "#184f49" : "#b86431",
  );
  label(
    poster
      ? "咔嚓！软乎乎"
      : !detail
        ? waiting
          ? "正在进入…"
          : offline
            ? "开始捏捏"
            : "进入详情试玩"
        : won()
          ? level === 2
            ? "再玩一轮"
            : "下一关"
          : shell
            ? "还剩 " + (count() - broken.length) + " 块糖壳"
            : touch?.body
              ? "松开手指"
              : "再捏 " + (3 - soft) + " 次",
    360,
    1056,
    46,
    button ? white : ink,
  );
}
function burst(x, y, spark = false) {
  for (let i = 0; i < (spark ? 24 : 16); i++) {
    const a = i * 2.4;
    parts.push({
      x,
      y,
      a,
      spark,
      v: -150 - Math.random() * 510,
      u: Math.sin(a) * 410,
      r: 6 + Math.random() * 16,
      c: ["#fb9615", "#a7410d", "#ffcf39", "#f67539"][i % 4],
      life: 0.42 + Math.random() * 0.3,
    });
  }
  parts = parts.slice(-90);
}
function stop() {
  players.forEach((a) => a.pause());
}
function play(i) {
  if (!detail || paused) return;
  try {
    host?.vibrateShort({});
  } catch {}
  if (!mute && players[i]) {
    const a = players[i];
    a.currentTime = 0;
    a.play()?.catch(() => {});
  }
}
function crack(x, y) {
  hit = { x, y, at: age };
  speed = 1.55;
  burst(x, y);
  if (!detail) return;
  let k = Math.floor(
    (((Math.atan2((y - 448) / 117, (x - 360) / 222) + 2 * pi) % (2 * pi)) *
      count()) /
      (2 * pi),
  );
  while (broken.includes(k)) k = (k + 1) % count();
  broken.push(k);
  play(0);
}
async function scene(on) {
  desired = on;
  if (on && !press) press = (await import("./scenes/detail.js")).trace;
  if (desired !== on) return;
  detail = on;
  waiting = false;
  clearTimeout(timer);
  stop();
  parts = [];
  hit = null;
  stretch = speed = 0;
  if (on && !players.length)
    players = [
      new Audio("assets/snap.mp3"),
      new Audio("assets/squish.mp3"),
      new Audio("assets/pop.mp3"),
    ];
  canvas.style.touchAction = on ? "none" : "pan-y";
  layout();
}
function next() {
  if (!detail) {
    if (offline) return scene(true);
    if (waiting) return;
    waiting = true;
    timer = setTimeout(() => (waiting = false), 2400);
    try {
      Promise.resolve(host.enterDetail()).then(
        (r) => {
          if (r?.ok === false) waiting = false;
        },
        () => (waiting = false),
      );
    } catch {
      waiting = false;
    }
  } else if (won()) {
    level = (level + 1) % 3;
    broken = [];
    soft = 0;
    parts = [];
    speed = stretch = 0;
    hit = null;
  }
}
function input(e) {
  if (paused || !sent) return;
  const x = (e.clientX - X) / S,
    y = (e.clientY - Y) / S;
  const dx = (x - 360) / (1 + stretch * 0.45),
    dy = 765 + (y - 765) / (1 - stretch);
  const body =
    (dx / 222) ** 2 + ((dy - 448) / 117) ** 2 <= 1 ||
    (dy >= 448 && dy <= 697 && Math.abs(dx) <= 222 + (dy - 448) * 0.14) ||
    (dy > 697 && (dx / 258) ** 2 + ((dy - 697) / 120) ** 2 <= 1);
  const id = body
    ? "body"
    : (!detail || won()) && y >= 1001 && y <= 1112 && x >= 93 && x <= 627
      ? "next"
      : detail && offline && y >= 0 && y < 90
        ? x < 180
          ? "back"
          : x > 512
            ? "sound"
            : ""
        : "";
  if (e.type === "pointerdown") {
    if (touch || !id) return;
    touch = { x, y, id, p: e.pointerId, start: Date.now(), at: age };
    if (detail && body && !won()) {
      canvas.setPointerCapture?.(e.pointerId);
      if (broken.length < count()) crack(x, y);
      else {
        touch.body = true;
        speed = 2.5;
        play(1);
      }
    }
    return;
  }
  if (!touch || touch.p !== e.pointerId) return;
  if (e.type === "pointercancel" || e.type === "lostpointercapture")
    return drop();
  if (Math.hypot(x - touch.x, y - touch.y) * S > 9) touch.drag = true;
  if (e.type !== "pointerup") return;
  const t = touch;
  drop();
  if (t.body) {
    soft++;
    speed = -3;
    burst(t.x, t.y, true);
    play(2);
    return;
  }
  if (!tapOnly(t) || t.id !== id) return;
  if (id === "body" && !detail) crack(x, y);
  if (id === "next") next();
  if (id === "back") scene(false);
  if (id === "sound") {
    mute = !mute;
    if (mute) stop();
  }
}
let last = null,
  frameId = null,
  epoch = 0,
  hostHidden = false,
  pageHidden = false;
function haltFrames() {
  epoch++;
  if (frameId !== null) cancelAnimationFrame(frameId);
  frameId = null;
  last = null;
  stop();
  drop();
}
function resumeFrames() {
  if (paused || frameId !== null) return;
  const ticket = epoch;
  frameId = requestAnimationFrame((ts) => {
    if (ticket !== epoch) return;
    frameId = null;
    frame(ts);
  });
}
function syncVisibility() {
  paused = hostHidden || pageHidden || document.hidden;
  if (paused) haltFrames();
  else resumeFrames();
}
function frame(ts) {
  const dt =
    last === null ? 0 : Math.min(0.035, Math.max(0, (ts - last) / 1000));
  last = ts;
  if (!paused && !document.hidden) {
    age += dt;
    const goal = touch?.body ? press(age - touch.at) * 0.31 : 0;
    speed += ((goal - stretch) * 190 - speed * 13) * dt;
    stretch = Math.max(-0.085, Math.min(0.33, stretch + speed * dt));
    for (const f of parts) {
      f.x += f.u * dt;
      f.y += f.v * dt;
      f.v += 1250 * dt;
      f.life -= dt;
      f.a += dt * 6;
    }
    parts = parts.filter((f) => f.life > 0);
    render();
    if (!sent) {
      sent = true;
      ready();
    }
  }
  resumeFrames();
}
for (const e of [
  "pointerdown",
  "pointerup",
  "pointermove",
  "pointercancel",
  "lostpointercapture",
])
  canvas.addEventListener(e, input);
window.addEventListener("resize", layout);
window.addEventListener("blur", () => {
  stop();
  drop();
});
document.addEventListener("visibilitychange", syncVisibility);
window.addEventListener("pagehide", () => {
  pageHidden = true;
  syncVisibility();
});
window.addEventListener("pageshow", () => {
  pageHidden = false;
  syncVisibility();
});
layout();
if (host) {
  host.watchSafeArea((a) => {
    snap = a;
    layout();
  });
  host.onLifecycleChange((a) => {
    if (a.type === "hide" || a.visible === false) hostHidden = true;
    else if (a.type === "show" || a.visible === true) hostHidden = false;
    if (a.type === "scene" || a.type === "show" || a.type === "init")
      haltFrames();
    if (a.scene === "feed" || a.scene === "detail") scene(a.scene === "detail");
    syncVisibility();
  });
}
syncVisibility();
