import { tapPaper } from "./scenes/feed.js";
const offline = false,
  host = offline ? null : window.dy,
  ready = host?.deferFeedReady();
const can = document.getElementById("game"),
  c = can.getContext("2d"),
  img = new Image(),
  paw = new Image();
img.src = "assets/cats.jpg";
paw.src = "assets/paw.png";
let s = {};
if (offline)
  try {
    s = JSON.parse(localStorage.getItem("catpaw.rip.v3")) || {};
  } catch {}
if (typeof s !== "object" || Array.isArray(s)) s = {};
const rand = Math.random,
  items = [
    "吐司夹喵",
    "炸虾冲浪手",
    "拉面泡澡王",
    "香蕉宇航员",
    "草莓大福气",
    "鱼干大富翁",
  ],
  jokes = [
    "早饭自己长脚跑了",
    "老板，来一份乘风破浪",
    "汤底有点烫，先泡个脚",
    "目的地是喵星，燃料是香蕉",
    "切蛋糕之前请先叫醒我",
    "朕的江山，全是小鱼干",
  ],
  key = "catpaw.rip.v3";
const valid = (n) => Number.isInteger(n) && n >= 0 && n < 6;
s.got = Array.isArray(s.got) ? [...new Set(s.got.filter(valid))] : [];
function choose() {
  let a = items
    .map((_, i) => i)
    .filter((i) => (s.got.length < 6 ? !s.got.includes(i) : i !== s.i));
  return a[Math.floor(rand() * a.length)];
}
if (!valid(s.i)) s.i = choose();
if (
  !Array.isArray(s.log) ||
  !s.log.every(
    (a) =>
      Array.isArray(a) &&
      a.length == 3 &&
      a.every(Number.isFinite) &&
      [0, 1, 2].includes(a[2]),
  )
)
  s.log = [];
s.mode = [0, 1, 2].includes(s.mode) ? s.mode : 1;
s.done = !!s.done && s.got.includes(s.i);
const layer = () => {
    let a = document.createElement("canvas");
    a.width = a.height = 720;
    return a.getContext("2d");
  },
  paper = layer(),
  fiber = layer(),
  foil = layer();
let play = false,
  marks,
  count,
  fish,
  parts = [],
  finger = null,
  prev,
  clock = 0,
  fall = 0,
  dt0 = 0,
  lastdemo = -1,
  timer,
  paused = false;
function wrap(i) {
  let g = paper.createLinearGradient(10, 10, 670, 820),
    tone = ["#ff716b", "#8191ff", "#21b3a0", "#ac78dd", "#ff779f", "#f48641"][
      i
    ];
  g.addColorStop(0, "#ffb5a3");
  g.addColorStop(0.26, tone);
  g.addColorStop(0.95, tone);
  g.addColorStop(1, "#ac484e");
  paper.globalCompositeOperation = fiber.globalCompositeOperation =
    "source-over";
  fiber.fillStyle = "#fff7e8";
  fiber.fillRect(0, 0, 720, 720);
  paper.fillStyle = g;
  paper.fillRect(0, 0, 720, 720);
  for (let y = 0; y < 9; y++)
    for (let x = -1; x < 7; x++) {
      paper.save();
      paper.translate(x * 132 + 48 + (y % 2) * 66, 46 + y * 91);
      paper.rotate(0.42 * Math.sin(x * 8 + y));
      paper.fillStyle = "#fff8d8ae";
      for (let [u, v, a, b] of [
        [-21, -6, 6, 9],
        [-8, -17, 7, 10],
        [8, -17, 7, 10],
        [21, -6, 6, 9],
        [0, 11, 18, 13],
      ]) {
        paper.beginPath();
        paper.ellipse(u, v, a, b, u * 0.022, 0, 7);
        paper.fill();
      }
      paper.fillStyle = "#fff9";
      paper.fillRect(58, 3, 4, 18);
      paper.fillRect(51, 10, 18, 4);
      paper.restore();
    }
  let pix = paper.getImageData(0, 0, 720, 720);
  for (let j = 0; j < pix.data.length; j += 4) {
    let k = rand() * 24 - 12;
    for (let h = 0; h < 3; h++) pix.data[j + h] += k;
  }
  paper.putImageData(pix, 0, 0);
  marks = new Uint8Array(5184);
  count = 0;
  parts = [];
  fall = 0;
  fish = [
    [113 + 50 * (i % 3), 120],
    [590 - 55 * (i % 4), 600],
  ];
  for (let [x, y] of fish) {
    paper.save();
    paper.translate(x, y);
    paper.rotate(-0.3);
    paper.fillStyle = "#ffcf33";
    paper.strokeStyle = "#fff9dc";
    paper.lineWidth = 12;
    paper.shadowColor = "#7f371d99";
    paper.shadowBlur = 9;
    paper.shadowOffsetY = 6;
    let f = new Path2D("M-32 0Q1 -50 46 0Q1 48 -32 0L-60 22V-22Z");
    paper.stroke(f);
    paper.shadowColor = "transparent";
    paper.fill(f);
    paper.strokeStyle = "#ad5623";
    paper.lineWidth = 4;
    paper.stroke(f);
    paper.fillStyle = "#723220";
    paper.beginPath();
    paper.arc(22, -3, 5, 0, 7);
    paper.fill();
    paper.restore();
  }
  paper.globalCompositeOperation = fiber.globalCompositeOperation =
    "destination-out";
}
function hole(x, y, r) {
  let h = 0;
  for (
    let j = Math.max(0, Math.floor((y - r) / 10));
    j < Math.min(72, (y + r) / 10);
    j++
  )
    for (
      let k = Math.max(0, Math.floor((x - r) / 10));
      k < Math.min(72, (x + r) / 10);
      k++
    ) {
      let a = j * 72 + k;
      if (!marks[a] && (10 * k + 5 - x) ** 2 + (10 * j + 5 - y) ** 2 <= r * r) {
        marks[a] = 1;
        h++;
      }
    }
  if (!h) return 0;
  count += h;
  for (let l of [paper, fiber]) {
    l.beginPath();
    let N = Math.ceil(r * 1.8);
    for (let a = 0; a < N; a++) {
      let t = (a * 6.283) / N,
        R = r + (l === paper ? 8 : 0) + rand() * 11 - 5;
      l.lineTo(x + R * Math.cos(t), y + R * Math.sin(t));
    }
    l.closePath();
    l.fill();
  }
  return h;
}
function burst(x, y, n, win = false) {
  for (let k = 0; k < n; k++)
    parts.push({
      x,
      y,
      v: (rand() - 0.5) * (win ? 1100 : 520),
      u: -rand() * (win ? 970 : 470),
      t: win ? 1.3 : 0.44,
      a: rand() * 7,
      col: win
        ? ["#ffe345", "#f95b69", "#7ef9f2", "#fff"][k % 4]
        : k % 2
          ? "#fff4df"
          : "#ff9184",
    });
  if (parts.length > 105) parts.splice(0, parts.length - 105);
}
function rip(x, y, m, rebuild = false) {
  let base = count,
    bonus = false;
  if (m === 0) {
    for (let a = -1; a <= 1; a++) hole(x + 42 * a, y + 10 * Math.abs(a), 16);
  } else if (m === 1) hole(x, y, 81);
  else if (y >= 0 && y < 720 && x >= 0 && x < 720) {
    let row = Math.floor(y / 120) * 120;
    if (!rebuild && marks.subarray(row * 7.2, (row + 120) * 7.2).includes(0)) {
      let strip = document.createElement("canvas");
      strip.width = 720;
      strip.height = 120;
      strip.getContext("2d").drawImage(paper.canvas, 0, -row);
      parts.push({
        strip,
        x: 360,
        y: row + 60,
        u: -100,
        v: (x - 360) * 0.45,
        a: 0,
        t: 0.73,
      });
    }
    for (let j = row * 7.2; j < (row + 120) * 7.2; j++)
      if (!marks[j]) {
        marks[j] = 1;
        count++;
      }
    for (let l of [paper, fiber]) {
      l.clearRect(0, row, 720, 120);
      if (l === paper)
        for (let k = 0; k < 720; k += 4) {
          l.clearRect(k, row - rand() * 11, 5, 139 * 1 - rand() * 8);
        }
    }
  }
  if (count === base) return;
  for (let f of fish)
    if (!f[2] && marks[Math.floor(f[1] / 10) * 72 + Math.floor(f[0] / 10)]) {
      f[2] = 1;
      bonus = true;
      hole(f[0], f[1], 150);
      if (!rebuild) burst(...f.slice(0, 2), 17, true);
    }
  if (rebuild) return;
  burst(x, y, 4);
  if (!play) return;
  s.log.push([x, y, m]);
  if (count >= 4174) {
    s.done = true;
    if (!s.got.includes(s.i)) s.got.push(s.i);
    fall = 0.001;
    cancel();
    burst(360, 420, 68, true);
    fx(2);
    save();
  } else fx(bonus || m == 2 ? 1 : 0);
  //'已撕开 '+Math.min(100,Math.floor(count/51.84))+'%　·　抓住小鱼干能撕开一大片';
}
function paint(d) {
  let i = play ? s.i : 0;
  if (!play) {
    if (freeze <= 0) clock += d;
    if (clock > 4.3 || lastdemo < 0) {
      clock = 0;
      wrap(0);
      prev = null;
      for (let x = 220; x <= 486; x += 20)
        rip(x, 251 + 14 * Math.sin(x * 0.021), 1);
      lastdemo = 0;
    }
    let p = Math.min(1, clock / 1.22),
      q = Math.max(0, Math.min(1, (clock - 1.5) / 1.15));
    if (freeze <= 0) move(470 - 308 * p + 347 * q, 240 + 176 * p + 48 * q, 1);
  }
  if (img.width) {
    let w = img.width / 3;
    c.drawImage(
      img,
      (i % 3) * w + 2,
      Math.floor(i / 3) * w + 2,
      w - 4,
      w - 4,
      0,
      0,
      720,
      720,
    );
  }
  if (!play || !s.done || fall) {
    c.save();
    if (fall) {
      fall += d;
      c.translate(0, 2400 * fall * fall);
      c.rotate(fall * 0.24);
      if (fall > 0.62) {
        fall = 0;
      }
    }
    c.shadowColor = "#3419099c";
    c.shadowBlur = 12;
    c.shadowOffsetY = 9;
    c.drawImage(fiber.canvas, 0, 0);
    c.shadowColor = "transparent";
    c.drawImage(paper.canvas, 0, 0);
    c.restore();
  }
  for (let b of parts) {
    b.x += b.v * d;
    b.y += b.u * d;
    b.u += 1740 * d;
    b.t -= d;
    b.a += d * (b.strip ? b.v * 0.009 : 9);
    c.save();
    c.translate(b.x, b.y);
    c.rotate(b.a);
    c.globalAlpha = Math.min(1, Math.max(0, b.t * 4));
    if (b.strip) {
      c.shadowBlur = 12;
      c.shadowColor = "#4116";
      c.scale(1, Math.cos(b.t * 7));
      c.drawImage(b.strip, -360, -60);
    } else {
      c.fillStyle = b.col;
      c.fillRect(-7, -4, 15, 8 * Math.cos(b.a));
    }
    c.restore();
  }
  parts = parts.filter((a) => a.t > 0);
}
let freeze = 0,
  arm = null,
  album = false,
  view = -1,
  dragPaper,
  desired = false,
  snap,
  press,
  pending = false,
  entered = 0,
  loaded = false;
let sounds = [],
  last = -100,
  vib = -100;
function save() {
  if (offline)
    try {
      localStorage.setItem(key, JSON.stringify(s));
    } catch {}
}
function silence() {
  for (const a of sounds) a.pause();
}
function fx(i) {
  if (!play || paused) return;
  let t = performance.now();
  if (!i && t - last < 83) return;
  last = t;
  if (!s.quiet && t - vib > 90) {
    vib = t;
    try {
      if (host) host.vibrateShort({});
      else navigator.vibrate?.([9, 20, 32][i]);
    } catch {}
  }
  if (!s.mute && sounds[i])
    try {
      let a = sounds[i];
      a.currentTime = 0;
      a.play()?.catch(() => {});
    } catch {}
}
function move(x, y, m) {
  if (play) dragPaper(x, y, m, prev, rip, () => s.done);
  else rip(x, y, m);
  if (play && s.done) return;
  arm = [x, y, m];
  prev = [x, y];
}
function cancel() {
  finger = null;
  prev = null;
  arm = null;
  press = null;
  if (play) save();
}
function mount(detail) {
  cancel();
  silence();
  album = false;
  view = -1;
  freeze = clock = 0;
  lastdemo = -1;
  play = detail;
  pending = false;
  clearTimeout(timer);
  if (can.style) can.style.touchAction = play ? "none" : "pan-y";
  if (play && !sounds.length) {
    try {
      sounds = [
        new Audio("assets/scratch.mp3"),
        new Audio("assets/rip.mp3"),
        new Audio("assets/pop.mp3"),
      ];
    } catch {}
  }
  wrap(play ? s.i : 0);
  if (play && !s.done) for (const a of s.log) rip(...a, true);
  resize();
}
async function scene(detail) {
  desired = detail;
  if (!detail) {
    if (play || pending) mount(false);
    return;
  }
  if (!dragPaper) dragPaper = (await import("./scenes/detail.js")).dragPaper;
  if (desired && !play) mount(true);
}
function enter() {
  if (pending) return;
  if (offline) {
    try {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } catch {}
    scene(true);
    return;
  }
  pending = true;
  const id = ++entered;
  const reset = () => {
    if (id === entered) pending = false;
  };
  timer = setTimeout(reset, 2800);
  try {
    Promise.resolve(host.enterDetail()).then((r) => {
      if (r?.ok === false) reset();
    }, reset);
  } catch {
    reset();
  }
}
let W,
  H,
  S,
  X,
  Y,
  D,
  buttons = [];
function box(r) {
  let l = r.left ?? r.x,
    t = r.top ?? r.y;
  return [l, t, r.right ?? l + r.width, r.bottom ?? t + r.height];
}
function resize() {
  cancel();
  W = window.innerWidth;
  H = window.innerHeight;
  D = Math.min(2, window.devicePixelRatio || 1);
  can.width = Math.round(W * D);
  can.height = Math.round(H * D);
  let [l, t, r, b] = snap?.safeArea
    ? box(snap.safeArea)
    : offline
      ? [W * 0.02, H * 0.07, W * 0.98, H * 0.935]
      : [
          W * (play ? 0.12 : 0.2),
          H * 0.15,
          W * (play ? 0.88 : 0.8),
          H * (play ? 0.9 : 0.75),
        ];
  for (const a of snap?.avoidAreas || []) {
    let [x, y, u, v] = box(a.rect || a);
    if (x >= r || y >= b || u <= l || v <= t) continue;
    let choices = [
      [u, t, r, b],
      [l, t, x, b],
      [l, v, r, b],
      [l, t, r, y],
    ];
    const score = (q) => Math.min((q[2] - q[0]) / 720, (q[3] - q[1]) / 1190);
    [l, t, r, b] = choices.sort((a, b) => score(b) - score(a))[0];
  }
  S = Math.max(
    0.01,
    Math.min((r - l) / 720, (b - t) / 1190, Math.min(W, (H * 9) / 16) / 720),
  );
  X = Math.max(l, Math.min(r - S * 720, (W - S * 720) / 2));
  Y = (b + t - S * 1190) / 2;
}
const ink = "#623328",
  cream = "#fff9e4",
  teal = "#175461";
function rect(x, y, w, h, r, col, line = 0) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = col;
  c.fill();
  if (line) {
    c.strokeStyle = ink;
    c.lineWidth = line;
    c.stroke();
  }
}
function txt(str, x, y, size, col = ink) {
  c.fillStyle = col;
  c.font = "bold " + size + "px sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(str, x, y);
}
function btn(label, x, y, w, h, fn, hot = false, size = 33) {
  buttons.push({ label, x, y, w, h, fn });
  let down = press?.label === label && !press.drag;
  rect(x, y + 9, w, h, h / 2, ink);
  let top = y + (down ? 8 : 0);
  rect(x, top, w, h, h / 2, hot ? "#ffb328" : "#ffd7a2", 5);
  rect(x + 4, top + 4, w - 8, h - 15, h / 2 - 5, hot ? "#ffdc58" : cream);
  txt(label, x + w / 2, top + h / 2, size);
}
function title() {
  c.save();
  c.translate(360, 85);
  c.rotate(-0.056);
  c.lineJoin = "round";
  for (let [width, color, dy] of [
    [30, "white", 6],
    [19, ink, 7],
    [16, ink, 0],
    [0, "", 0],
  ]) {
    [..."猫爪撕撕乐"].forEach((a, i) => {
      let x = (i - 2) * 109;
      c.font = "bold 110px sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      if (width) {
        c.strokeStyle = color;
        c.lineWidth = width;
        c.strokeText(a, x, dy);
      } else txt(a, x, 0, 110, i < 2 ? "#ff8836" : cream);
    });
  }
  c.restore();
}
function toggle() {
  cancel();
  silence();
  album = !album;
  view = -1;
}
function header() {
  btn(
    album ? "回到撕纸" : "图鉴 " + s.got.length + "/6",
    offline ? 145 : 100,
    15,
    206,
    98,
    toggle,
    false,
    31,
  );
  if (offline) {
    btn(
      "返回",
      12,
      15,
      120,
      98,
      () => {
        mount(false);
        if (document.fullscreenElement)
          document.exitFullscreen().catch(() => {});
      },
      false,
      30,
    );
    btn(
      s.mute ? "声音关" : "声音开",
      365,
      15,
      161,
      98,
      () => {
        s.mute = !s.mute;
        if (s.mute) silence();
        else fx(0);
        save();
      },
      !s.mute,
      30,
    );
  }
  btn(
    s.quiet ? "振动关" : "振动开",
    offline ? 540 : 400,
    15,
    165,
    98,
    () => {
      s.quiet = !s.quiet;
      save();
    },
    !s.quiet,
    30,
  );
}
function gallery() {
  txt(view < 0 ? "橘猫图鉴" : items[view], 360, 203, 50);
  if (view >= 0) {
    c.drawImage(
      img,
      (view % 3) * 512,
      Math.floor(view / 3) * 512,
      512,
      512,
      30,
      273,
      660,
      660,
    );
    btn("收起", 190, 1010, 340, 110, () => (view = -1), true);
  } else
    for (let i = 0; i < 6; i++) {
      let x = 49 + (i % 2) * 330,
        y = 261 + Math.floor(i / 2) * 302,
        ok = s.got.includes(i);
      rect(x, y, 292, 278, 26, cream, 5);
      if (ok) {
        c.drawImage(
          img,
          (i % 3) * 512,
          Math.floor(i / 3) * 512,
          512,
          512,
          x + 36,
          y + 9,
          220,
          220,
        );
        buttons.push({
          label: items[i],
          x,
          y,
          w: 292,
          h: 278,
          fn: () => (view = i),
        });
      } else txt("？", x + 146, y + 110, 88, "#bd906d");
      txt(ok ? items[i] : "待揭晓", x + 146, y + 248, 29);
    }
}
const bx = 32,
  by = 211,
  side = 656;
function draw(d) {
  c.setTransform(D, 0, 0, D, 0, 0);
  c.fillStyle = "#a6e7ec";
  c.fillRect(0, 0, W, H);
  c.fillStyle = "rgba(255,255,255,.18)";
  let unit = Math.max(16, 52 * S);
  for (let x = 0; x < W; x += 2 * unit) c.fillRect(x, 0, unit, H);
  for (let y = 0; y < H; y += 2 * unit) c.fillRect(0, y, W, unit);
  c.translate(X, Y);
  c.scale(S, S);
  buttons = [];
  if (!play) title();
  else header();
  if (album) {
    gallery();
    return;
  }
  rect(10, 200, 700, 702, 40, "#d8a268", 5);
  rect(10, 190, 700, 700, 40, cream, 5);
  c.save();
  c.translate(bx, by);
  c.scale(side / 720, side / 720);
  c.beginPath();
  c.roundRect(0, 0, 720, 720, 23);
  c.clip();
  paint(d);
  c.restore();
  c.save();
  c.translate(360, 210);
  c.rotate(-0.045);
  rect(-112, -22, 224, 44, 2, "#ffdb54");
  for (let i = -93; i < 105; i += 34) {
    c.fillStyle = "#fff0a7";
    c.fillRect(i, -22, 14, 44);
  }
  c.restore();
  if (arm && paw.width) {
    let [x, y, m] = arm;
    c.save();
    c.translate(bx + (x * side) / 720, by + (y * side) / 720);
    c.rotate(-0.34);
    let a = m === 0 ? 138 : 226;
    c.drawImage(paw, -a / 2, -15, a, a * 1.432);
    c.restore();
  }
  if (!play) {
    txt(
      freeze > 0 ? "喵！被你发现啦" : "点点包装纸，猜猜藏着谁",
      360,
      957,
      36,
      teal,
    );
    btn(
      pending ? "正在进入…" : offline ? "全屏试玩" : "进入详情试玩",
      78,
      1017,
      564,
      126,
      enter,
      true,
      48,
    );
  } else if (s.done && !fall) {
    txt("✦  " + items[s.i] + "  ✦", 360, 155, 42);
    txt(jokes[s.i], 360, 958, 36, teal);
    btn(
      "再撕一次",
      24,
      1020,
      278,
      117,
      () => {
        s.log = [];
        s.done = false;
        mount(true);
      },
      false,
      38,
    );
    btn(
      "下一张",
      326,
      1020,
      371,
      117,
      () => {
        s.i = choose();
        s.log = [];
        s.done = false;
        mount(true);
      },
      true,
      45,
    );
  } else {
    txt(
      "橘猫藏图  ·  " +
        (s.got.length === 6 ? "全收集" : s.got.length + 1 + " / 6"),
      360,
      156,
      32,
      teal,
    );
    rect(32, 928, 656, 17, 8, cream);
    rect(
      32,
      928,
      Math.max(15, 656 * Math.min(1, count / 4174)),
      17,
      8,
      "#fc7841",
    );
    txt(
      count
        ? "已撕开 " + Math.floor(count / 51.84) + "%  ·  抓鱼干撕一大片"
        : "滑动撕纸，抓住小鱼干！",
      360,
      983,
      34,
      teal,
    );
    ["小爪抓", "大爪撕", "扯整条"].forEach((a, i) =>
      btn(
        a,
        13 + 235 * i,
        1037,
        222,
        105,
        () => {
          s.mode = i;
          save();
        },
        s.mode === i,
        36,
      ),
    );
  }
}
function hit(x, y) {
  return buttons.find(
    (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h,
  );
}
function inside(x, y) {
  return x >= bx && x <= bx + side && y >= by && y <= by + side;
}
function input(e) {
  if (!loaded || paused) return;
  const x = (e.clientX - X) / S,
    y = (e.clientY - Y) / S,
    id = e.pointerId;
  const px = Math.max(0, Math.min(720, ((x - bx) * 720) / side)),
    py = Math.max(0, Math.min(720, ((y - by) * 720) / side));
  if (e.type === "pointerdown") {
    if (finger !== null || press) return;
    const b = hit(x, y);
    if (play && inside(x, y) && !album && !s.done) {
      finger = id;
      try {
        can.setPointerCapture?.(id);
      } catch {}
      move(px, py, s.mode);
    } else if (b || (!play && inside(x, y)))
      press = { x, y, id, label: b?.label, time: Date.now() };
    return;
  }
  if (e.type === "pointercancel" || e.type === "lostpointercapture") {
    if (finger === id || press?.id === id) cancel();
    return;
  }
  if (play && finger === id) {
    if (e.cancelable) e.preventDefault();
    move(px, py, s.mode);
    if (e.type === "pointerup") cancel();
  } else if (press?.id === id) {
    if (Math.hypot(x - press.x, y - press.y) * S > 9) press.drag = true;
    if (e.type !== "pointerup") return;
    let p = press;
    press = null;
    if (p.drag || Date.now() - p.time > 500) return;
    const b = hit(x, y);
    if (b && b.label === p.label) b.fn();
    else if (!play && !p.label && inside(x, y)) {
      tapPaper(px, py, { rip, burst });
      freeze = 0.82;
      arm = [px, py, 1];
    }
  }
}
for (const type of [
  "pointerdown",
  "pointermove",
  "pointerup",
  "pointercancel",
  "lostpointercapture",
])
  can.addEventListener(type, input);
function pause() {
  cancel();
  silence();
  dt0 = 0;
}
function life(state) {
  paused = state.visible === false || state.type === "hide";
  if (paused) pause();
  else if (state.type === "init" || state.type === "scene" || state.scene)
    scene(state.scene === "detail");
  if (state.type === "scene") {snap=host.refreshSafeArea?.()||snap;resize()}
}
if (host) {
  host.watchSafeArea((a) => {
    snap = a;
    resize();
  });
  host.onLifecycleChange(life);
}
window.addEventListener("resize", resize);
window.addEventListener("blur", pause);
window.addEventListener("pagehide", pause);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
resize();
function tick(t) {
  let d = Math.max(0, Math.min(0.04, (t - dt0) / 1000));
  dt0 = t;
  if (!paused && !document.hidden && img.width && paw.width) {
    freeze -= d;
    draw(d);
    if (!loaded) {
      loaded = true;
      ready?.();
    }
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
