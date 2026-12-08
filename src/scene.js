import { drawAvatar } from "./avatar.js";
import {
  defaultAvatar,
  defaults,
  quality,
  swingDurationMs,
} from "../shared/game.js";
const W = 1400,
  H = 650,
  BX = 747,
  BY = 419,
  ink = "#41352b",
  hitPoseSeconds = 0.34;
const decor = [
  { ...defaultAvatar, hat: 6, outfit: 6, color: 7, trim: 2 },
  { ...defaultAvatar, hat: 1, outfit: 1, color: 0, trim: 10, skin: 5 },
  { ...defaultAvatar, hat: 18, outfit: 18, color: 10, trim: 0 },
  { ...defaultAvatar, hat: 13, outfit: 13, color: 9, trim: 2, skin: 3 },
];
function poly(c, points, fill, stroke = ink, width = 2) {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.stroke();
  }
}
function ellipse(c, x, y, rx, ry, fill, angle = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
}
function line(c, x, y, X, Y, color, w = 2) {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(X, Y);
  c.stroke();
}
function beam(c, x, y, X, Y, w) {
  const L = Math.hypot(X - x, Y - y);
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(Y - y, X - x));
  c.strokeStyle = ink;
  c.lineWidth = 3;
  const grad = c.createLinearGradient(0, -w / 2, 0, w / 2);
  grad.addColorStop(0, "#e5b16b");
  grad.addColorStop(0.2, "#bc8345");
  grad.addColorStop(0.75, "#9b663d");
  grad.addColorStop(1, "#795037");
  poly(
    c,
    [
      [0, -w / 2],
      [L - 3, -w / 2 - 1],
      [L, -w / 2 + 2],
      [L, w / 2],
      [0, w / 2 + 1],
    ],
    grad,
  );
  for (let i = 0; i < 7; i++) {
    const sy = -w * 0.39 + i * w * 0.13;
    c.strokeStyle = i % 2 ? "#9a683e" : "#d7a065";
    c.lineWidth = i % 3 === 0 ? 1.7 : 0.9;
    c.beginPath();
    c.moveTo(6 + i * 1.6, sy);
    c.bezierCurveTo(
      L * 0.35,
      sy + Math.sin(i) * 4,
      L * 0.6,
      sy - 2,
      L - 8 - i * 2,
      sy + 1,
    );
    c.stroke();
  }
  for (const xx of [L * 0.26, L * 0.68]) {
    ellipse(c, xx, 2, 6, 2, "#8e5a36");
    ellipse(c, xx, 2, 3.8, 0.85, "#d7a065");
  }
  c.restore();
}
function frame(c) {
  ellipse(c, BX + 16, BY + 17, 145, 16, "#3c471d38", -0.025);
  ellipse(c, BX, BY + 7, 89, 9, "#3f48272b");
  beam(c, BX - 125, BY + 10, BX - 112, BY - 251, 20);
  beam(c, BX + 146, BY + 9, BX + 132, BY - 253, 20);
  beam(c, BX - 85, BY + 10, BX - 116, BY - 74, 12);
  beam(c, BX + 177, BY + 9, BX + 138, BY - 73, 12);
  beam(c, BX - 115, BY - 188, BX - 55, BY - 244, 13);
  beam(c, BX + 131, BY - 186, BX + 72, BY - 244, 13);
  beam(c, BX - 138, BY - 242, BX + 155, BY - 246, 25);
  for (const x of [BX - 113, BX + 133]) {
    for (let j = 0; j < 4; j++)
      line(
        c,
        x - 10 + j * 5,
        BY - 261,
        x - 5 + j * 5,
        BY - 232,
        "#dfc392",
        3.3,
      );
    ellipse(c, x, BY - 202, 3, 3, "#514e42");
  }
  for (let j = 0; j < 4; j++)
    line(c, BX - 10 + j * 5, BY - 261, BX - 6 + j * 5, BY - 232, "#eac99b", 4);
}
const order = [0, 15, 2, 13, 1, 14, 4, 11, 3, 12, 6, 10, 5, 9, 7, 8];
function barrel(c, s, t, impact) {
  c.save();
  c.translate(BX, BY - 233);
  c.rotate(
    Math.sin(t * 1.4) * 0.014 +
      Math.sin(impact.age * 18) *
        Math.exp(-impact.age * 4) *
        impact.power *
        0.0027,
  );
  line(c, -2, 0, (s?.boards ?? 16) > 2 ? -12 : -2, 58, "#594634", 4);
  line(c, 3, 0, (s?.boards ?? 16) > 2 ? 14 : 3, 58, "#68533b", 4);
  line(c, -1, 0, (s?.boards ?? 16) > 2 ? -10 : -1, 57, "#e5ca94", 1.8);
  line(c, 4, 0, (s?.boards ?? 16) > 2 ? 15 : 4, 57, "#e5ca94", 1.8);
  c.translate(0, 59);
  const n = s?.boards ?? 16,
    cr = s?.cracks || 0,
    lost = order.slice(0, 16 - n);
  if (n > 4) ellipse(c, 0, 0, 47, 9, "#543c2e");
  const woods = [
    "#9d5a30",
    "#a56534",
    "#b4783e",
    "#be8040",
    "#cc9148",
    "#d49a4b",
    "#daa456",
    "#dfa95c",
    "#e3ad60",
    "#e2a858",
    "#d39b4e",
    "#c18946",
    "#b8793b",
    "#ac6b36",
    "#9f6434",
    "#8e542c",
  ];
  for (let i = 0; i < 16; i++) {
    if (lost.includes(i)) continue;
    const l = -46 + i * 5.75,
      r = l + 5.85,
      bulge = (x) => x * 1.2;
    const shift = cr > 1 ? Math.sin(i * 81) * 1.8 : 0;
    c.save();
    c.translate(shift, cr > 1 ? Math.sin(i) * 1.3 : 0);
    const yy = (x) => 7 * (1 - (x / 46) ** 2);
    c.beginPath();
    c.moveTo(l, yy(l));
    c.quadraticCurveTo(bulge(l) * 1.08, 56, l, 107 + yy(l));
    c.lineTo(r, 107 + yy(r));
    c.quadraticCurveTo(bulge(r) * 1.08, 56, r, yy(r));
    c.closePath();
    c.fillStyle = woods[i];
    c.fill();
    c.strokeStyle = "#70472d";
    c.lineWidth = 0.85;
    c.stroke();
    c.strokeStyle = "#f6cc854d";
    c.beginPath();
    c.moveTo(l + 2, yy(l) + 6);
    c.quadraticCurveTo(bulge(l) + 3, 44, bulge(l) + 2, 61);
    c.stroke();
    if (cr > 0 && i % (5 - cr) === 0) {
      c.strokeStyle = "#684126";
      c.lineWidth = cr > 1 ? 2 : 1.3;
      c.beginPath();
      c.moveTo(l + 1, 19);
      c.lineTo(l + 4, 30);
      c.lineTo(l + 1, 38);
      c.lineTo(l + 4, 43 + cr * 5);
      c.stroke();
    }
    c.restore();
  }
  if (s?.bottom !== false) {
    c.beginPath();
    c.ellipse(0, 108, 46, 8, 0, 0, Math.PI);
    c.strokeStyle = "#5e432c";
    c.lineWidth = 4;
    c.stroke();
  }
  if (n > 4) {
    for (const [y, show] of [
      [17, n > 4],
      [88, n > 10],
    ])
      if (show) {
        c.beginPath();
        c.moveTo(-50, y);
        c.quadraticCurveTo(0, y + 14, 50, y);
        c.lineTo(51, y + 10);
        c.quadraticCurveTo(0, y + 25, -51, y + 10);
        c.closePath();
        const band = c.createLinearGradient(-51, 0, 51, 0);
        band.addColorStop(0, "#4e585c");
        band.addColorStop(0.44, "#a4b9b8");
        band.addColorStop(0.8, "#718283");
        band.addColorStop(1, "#4c565a");
        c.fillStyle = band;
        c.fill();
        c.strokeStyle = "#484a44";
        c.lineWidth = 2;
        c.stroke();
        for (const x of [-39, -14, 18, 40])
          ellipse(c, x, y + 7 + 5 * (1 - (x / 50) ** 2), 2, 2, "#445050");
      }
  }
  if (n >= 12) {
    c.save();
    c.translate(0, 61);
    c.rotate(-0.07);
    poly(
      c,
      [
        [-20, -21],
        [-9, -12],
        [4, -14],
        [17, -22],
        [18, -6],
        [22, 1],
        [19, 12],
        [10, 18],
        [-3, 20],
        [-17, 13],
        [-22, 2],
        [-19, -7],
      ],
      "#403b37",
      "",
      0,
    );
    ellipse(c, -9, 0, 3.5, 2.1, "#f5c46d", 0.2);
    ellipse(c, 8, -1, 3.5, 2.1, "#f5c46d", -0.2);
    poly(
      c,
      [
        [-2, 5],
        [2, 5],
        [0, 8],
      ],
      "#f5c46d",
      "",
    );
    for (const sign of [-1, 1]) {
      line(c, sign * 12, 6, sign * 27, 2, "#403b37", 2);
      line(c, sign * 13, 9, sign * 27, 10, "#403b37", 2);
    }
    c.restore();
  }
  c.restore();
}
export function drawBarrelPreview(canvas, state) {
  const ctx = canvas.getContext("2d");
  canvas.width = 320;
  canvas.height = 360;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(160 - BX * 1.65, 20 - (BY - 233) * 1.65);
  ctx.scale(1.65, 1.65);
  barrel(ctx, state, 0, { age: 0, power: 0 });
  ctx.restore();
}

function pointOnPath(points, d) {
  let rem = d;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i],
      len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (rem <= len) {
      const f = rem / len;
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    }
    rem -= len;
  }
  return points.at(-1);
}
const path = [
  [623, 423],
  [527, 417],
  [417, 407],
  [309, 403],
  [214, 410],
  [156, 439],
  [145, 469],
  [186, 500],
  [284, 511],
  [500, 516],
  [720, 516],
  [920, 509],
  [1050, 495],
  [1106, 512],
  [1134, 547],
  [1116, 581],
  [1032, 609],
  [855, 617],
  [650, 622],
  [401, 619],
  [238, 613],
  [127, 596],
  [77, 561],
  [64, 513],
];
const financePalettes = {
  "open-finance": {
    shade: "#101b4555",
    panel: "#101c39",
    highlight: "#9df5d7",
    chart: "#8ff1d1",
    ink: "#e0fff3",
  },
  "open-finance-mastercard": {
    shade: "#3d1c1538",
    panel: "#211b19",
    highlight: "#f79e1b",
  },
};
function label(c, text, x, y, active, small, palette) {
  const size = small ? 11 : 15;
  const maxWidth = small ? (active ? 144 : 90) : 150;
  const font = (px) => `700 ${px}px "DM Sans", sans-serif`;
  c.font = font(size);
  const measured = c.measureText(text).width;
  const fitted = Math.min(size, (size * maxWidth) / Math.max(1, measured));
  const width = Math.min(measured, maxWidth) + 12;
  c.fillStyle = active
    ? (palette?.highlight ?? "#ffcd68")
    : (palette?.panel ?? "#233531e8");
  c.beginPath();
  c.roundRect(x - width / 2, y - 13, width, 18, 5);
  c.fill();
  c.fillStyle = active ? "#172739" : "#fff8df";
  c.font = font(fitted);
  c.textAlign = "center";
  c.fillText(text, x, y - 4 + fitted * 0.34, maxWidth);
}
export function startScene(canvas, world, sound) {
  const c = canvas.getContext("2d"),
    bg = new Image();
  bg.src = "/art/grounds.png";
  let raf,
    last = 0,
    stamp = "",
    lastActor = "",
    lastGame = "",
    impact = { at: -100000, power: 0 },
    actors = new Map(),
    particles = [],
    lastPhase = "",
    intro = 0;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let initialSnapshot = true;
  const staticLayer = document.createElement("canvas");
  staticLayer.className = "scenery";
  staticLayer.setAttribute("aria-hidden", "true");
  canvas.before(staticLayer);
  staticLayer.width = 1680;
  staticLayer.height = 780;
  const sc = staticLayer.getContext("2d");
  let paintedTheme;
  function backdrop() {
    if (!bg.naturalWidth) return;
    paintedTheme = world.current?.theme ?? defaults.theme;
    sc.setTransform(staticLayer.width / W, 0, 0, staticLayer.height / H, 0, 0);
    sc.drawImage(bg, 0, 0, W, H);
    const palette = financePalettes[paintedTheme];
    if (palette) {
      sc.fillStyle = palette.shade;
      sc.fillRect(0, 0, W, H);
    }
    if (palette?.chart) {
      sc.fillStyle = palette.panel;
      sc.beginPath();
      sc.roundRect(1060, 177, 218, 112, 12);
      sc.fill();
      sc.strokeStyle = palette.highlight;
      sc.lineWidth = 2;
      sc.stroke();
      sc.fillStyle = palette.ink;
      sc.font = '800 21px "DM Sans", sans-serif';
      sc.fillText("Open Finance", 1078, 206);
      const points = [
        [1079, 267],
        [1117, 252],
        [1154, 261],
        [1196, 239],
        [1255, 230],
      ];
      for (let i = 1; i < points.length; i++)
        line(sc, ...points[i - 1], ...points[i], palette.chart, 3);
      for (const [x, y] of points) ellipse(sc, x, y, 4, 4, palette.chart);
    }
    frame(sc);
  }
  if (bg.complete && bg.naturalWidth) backdrop();
  else bg.onload = backdrop;
  function burst(num, x, y, type, power) {
    for (let i = 0; i < num; i++) {
      if (particles.length >= 230) particles.shift();
      particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * (type === "confetti" ? 400 : 150 + power),
        vy: -40 - Math.random() * 185,
        rot: Math.random() * 6,
        spin: Math.random() * 5 - 2,
        type,
        life: 0,
        ground: y + 30 + Math.random() * 75,
        hue: i % 6,
      });
    }
  }
  function loop(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
    last = ts;
    const t = ts / 1000,
      s = world.current;
    if (paintedTheme !== (s?.theme ?? defaults.theme)) backdrop();
    const width = canvas.clientWidth,
      height = canvas.clientHeight,
      ratio = Math.min(devicePixelRatio || 1, 2);
    const scale = Math.min(width / W, height / H);
    if (
      canvas.width !== Math.round(W * scale * ratio) ||
      canvas.height !== Math.round(H * scale * ratio)
    ) {
      canvas.width = Math.round(W * scale * ratio);
      canvas.height = Math.round(H * scale * ratio);
    }
    c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    c.clearRect(0, 0, W, H);
    const now = Date.now() + (s?.clock || 0),
      age = (now - impact.at) / 1000;
    if (s?.id !== lastGame) {
      lastGame = s?.id;
      stamp = s?.event?.key || "";
      particles = [];
      actors.clear();
      impact = { at: -100000, power: 0 };
    }
    if (s?.phase === "Running" && lastPhase === "Lobby") intro = ts;
    lastPhase = s?.phase;
    if (s?.event && s.event.key !== stamp) {
      const ev = s.event;
      stamp = ev.key;
      if (now - ev.at < 2200) {
        impact = { at: ev.at, power: ev.power };
        sound("hit", ev.power);
        burst(
          7 + Math.round(ev.power / 4),
          BX - 37,
          BY - 103,
          "wood",
          ev.power,
        );
        if (ev.fallen) sound("board");
        if (ev.title) {
          sound("celebrate");
          burst(75, BX, BY - 210, "confetti", 90);
        }
        if (ev.title === "Cat King") {
          burst(50, 340, 125, "confetti", 100);
          burst(50, 1060, 125, "confetti", 100);
        }
        if (ev.title === "Cat Queen") {
          burst(38, BX, BY - 52, "candy", 85);
          sound("candy");
        }
        if ([4, 10].some((n) => s.boards <= n && s.boards + ev.fallen > n))
          sound("metal");
        if (s.cracks) sound("crack", ev.power);
        const a = actors.get(ev.id);
        if (a)
          a.route = [
            [BX - 35, 470],
            [BX + 60, 495],
            [1010, 475],
            [1120, 525],
          ];
      }
    }
    if (
      s?.actor &&
      s.phase === "Running" &&
      s.actor.start !== lastActor &&
      now >= s.actor.contact - 230
    ) {
      lastActor = s.actor.start;
      sound("swing");
    }
    c.save();
    if (!reduced && s?.shake && age >= 0 && age < 0.32) {
      const f = (1 - age / 0.32) * impact.power * 0.048;
      const dx = Math.sin(ts * 0.064) * f,
        dy = Math.cos(ts * 0.09) * f * 0.5;
      c.translate(dx, dy);
      staticLayer.style.transform =
        "translate(" + dx * scale + "px," + dy * scale + "px)";
    } else if (staticLayer.style.transform) staticLayer.style.transform = "";

    for (const [x, hue, phase] of [
      [BX - 113, "#d8604b", 0],
      [BX + 133, "#418e83", 2],
    ]) {
      const sway = reduced ? 0 : Math.sin(t * 2 + phase) * 3;
      poly(
        c,
        [
          [x + 5, BY - 234],
          [x + 13, BY - 235],
          [x + 14 + sway, BY - 204],
          [x + 10 + sway, BY - 209],
          [x + 6 + sway, BY - 201],
        ],
        hue,
        "#735d42",
        1,
      );
    }
    if (!reduced) {
      for (let j = 0; j < 12; j++) {
        const x = (j * 127 + t * (4 + (j % 4))) % W,
          y = 344 + (j % 5) * 38 + Math.sin(t * 0.6 + j * 3) * 9;
        ellipse(c, x, y, 1.7, 1.2, "#fff6b8a8");
      }
    }
    if (
      !s?.actor &&
      !(s?.event && age >= 0 && age < hitPoseSeconds / (s.tempo || 1))
    ) {
      beam(c, BX - 147, BY + 5, BX - 135, BY - 44, 6);
      ellipse(c, BX - 135, BY - 42, 4, 10, "#c38b4e", 0.25);
    }
    barrel(c, s, t, { age: Math.max(0, age), power: impact.power });
    // A detached component follows a deterministic arc and lands in its persisted slot.
    const fall = Math.min(1, Math.max(0, age / 0.85)),
      ease = fall * fall;
    function component(x1, y1, x2, y2, angle1, angle2, moving, paint) {
      const f = moving ? fall : 1,
        fy = moving ? ease : 1;
      c.save();
      c.translate(
        x1 + (x2 - x1) * f,
        y1 + (y2 - y1) * fy - (moving ? Math.sin(f * Math.PI) * 12 : 0),
      );
      c.rotate(angle1 + (angle2 - angle1) * f);
      paint();
      c.restore();
    }
    const gone = 16 - (s?.boards ?? 16),
      newly = s?.event?.fallen || 0;
    for (let i = 0; i < gone; i++) {
      const moving = i >= gone - newly && s.event?.key === stamp;
      component(
        BX - 46 + order[i] * 5.75,
        BY - 115,
        BX + Math.cos(i * 81) * 58,
        BY + 5 + (i % 4) * 4,
        Math.PI / 2,
        Math.sin(i * 3) * 0.28,
        moving,
        () => {
          const len = 22 + (moving ? (1 - fall) * 26 : 0);
          poly(
            c,
            [
              [-len, -3],
              [len - 3, -4],
              [len, 0],
              [len - 4, 4],
              [-len, 4],
            ],
            "#b77e45",
            "#6f5039",
            1.4,
          );
          line(c, -len + 4, -1, len * 0.6, 0, "#dfa967", 1);
        },
      );
    }
    if (s?.bottom === false) {
      const queenHit = s.event?.title === "Cat Queen";
      component(BX, BY - 60, BX + 9, BY + 5, 0.06, 0.12, queenHit, () => {
        ellipse(c, 0, 0, 29, 6, "#82542e");
        ellipse(c, 0, -2, 28, 5, "#c38b4c");
        line(c, -19, -2, 15, -3, "#875a32", 1);
      });
      for (let i = 0; i < 22; i++)
        component(
          BX + Math.sin(i * 12) * 16,
          BY - 64,
          BX + Math.cos(i * 7.7) * (18 + i * 2.5),
          BY + 10 + Math.sin(i * 3) * 9,
          0,
          i,
          queenHit,
          () => {
            const color = ["#ef7569", "#eac849", "#82a7d5"][i % 3];
            poly(
              c,
              [
                [-6, -3],
                [-1, 0],
                [-6, 3],
              ],
              color,
              null,
            );
            poly(
              c,
              [
                [6, -3],
                [1, 0],
                [6, 3],
              ],
              color,
              null,
            );
            ellipse(c, 0, 0, 3.8, 2.7, color);
          },
        );
      for (const [threshold, dx, y] of [
        [10, -39, 88],
        [4, 43, 17],
      ])
        if (s.boards <= threshold) {
          const moving = s.boards + newly > threshold;
          component(BX, BY - 171 + y, BX + dx, BY + 15, 0, 0.12, moving, () => {
            c.strokeStyle = "#657777";
            c.lineWidth = 4;
            c.beginPath();
            c.ellipse(0, 0, 28 + (moving ? (1 - fall) * 20 : 0), 6, 0, 0, 7);
            c.stroke();
          });
        }
    }
    const q = s?.queue || [],
      n = q.length,
      spacing = Math.min(89, 2670 / Math.max(1, n - 1)),
      h = Math.min(102, Math.max(50, spacing * 1.1));
    let render = [];
    for (const id of actors.keys()) if (!q.includes(id)) actors.delete(id);
    // Troupe members staff the stalls and welcome arrivals even before the first phone joins.
    [
      [166, 376, 73],
      [326, 337, 54],
      [1055, 333, 49],
      [1170, 362, 59],
    ].forEach(([x, y, h], i) =>
      render.push({ x, y, h, a: decor[i], walk: 0, phase: i * 2 }),
    );
    q.forEach((id, i) => {
      const p = s.people[id];
      if (!p) return;
      let a = actors.get(id);
      if (!a) {
        const spawn = initialSnapshot
          ? pointOnPath(path, i * spacing)
          : [77, 394];
        a = { x: spawn[0], y: spawn[1], phase: i * 1.9, route: [] };
        actors.set(id, a);
      }
      const hitting =
        s.actor?.id === id ||
        (s.event?.id === id && age >= 0 && age < hitPoseSeconds / (s.tempo || 1));
      // The queue rotates as soon as the hit resolves. Advance the new first
      // player while the previous swinger walks off, so they are already at
      // the barrel when their countdown begins.
      const approaching =
        !s.actor &&
        s.phase === "Running" &&
        s.queue[0] === id &&
        s.event?.id !== id;
      const atBarrel = hitting || approaching;
      let target = atBarrel
        ? [BX - 74, BY + 16]
        : pointOnPath(path, i * spacing);
      if (atBarrel && s.actor?.id === id) a.route = [];
      if (a.route.length && !atBarrel) {
        target = a.route[0];
        if (Math.hypot(target[0] - a.x, target[1] - a.y) < 18) a.route.shift();
      }
      const dx = target[0] - a.x,
        dy = target[1] - a.y,
        dist = Math.hypot(dx, dy),
        v = Math.min(
          dist,
          (atBarrel ? 430 : 145 + dist * 0.9) * dt * (s.tempo || 1),
        );
      if (dist > 0.1) {
        a.x += (dx * v) / dist;
        a.y += (dy * v) / dist;
      }
      let swing = -1;
      if (s.actor?.id === id) {
        const swingStart = Math.max(
          s.actor.start,
          s.actor.contact - swingDurationMs / (s.tempo || 1),
        );
        swing = Math.max(
          0,
          Math.min(
            1,
            ((s.pausedAt || now) - swingStart) / (s.actor.contact - swingStart),
          ),
        );
      } else if (hitting) swing = 1;
      const batBlend =
        s.actor?.id === id
          ? Math.min(1, swing * 4)
          : Math.max(0, 1 - (age * (s.tempo || 1)) / hitPoseSeconds);
      const cheer =
        !reduced &&
        s.event?.power >= 96 &&
        age >= 0 &&
        age < 1 &&
        Math.abs(a.x - BX) < 340
          ? Math.abs(Math.sin(age * Math.PI * 2)) * 7
          : 0;
      render.push({
        batBlend,
        rack: [BX - 147, BY + 5],
        x: a.x,
        y: a.y - cheer,
        h: atBarrel ? 124 : h,
        a: p.avatar,
        walk: Math.min(1, dist / 10),
        phase: a.phase,
        swing,
        name: p.name,
        active: atBarrel,
        crown: s.queen === id || s.king === id,
      });
    });
    if (s) initialSnapshot = false;
    render.sort((a, b) => a.y - b.y);
    for (const a of render) {
      drawAvatar(c, a.a, a.x, a.y, a.h, t, { ...a, reduced });
      if (a.name)
        label(
          c,
          a.name,
          a.x,
          a.y + 13,
          a.active,
          n > 25,
          financePalettes[s?.theme],
        );
    }
    for (const p of particles) {
      p.life += dt;
      p.vy += (p.type === "confetti" ? 110 : 460) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
      if (p.y > p.ground && p.type !== "confetti") {
        p.y = p.ground;
        p.vy *= -0.23;
        p.vx *= 0.8;
      }
      c.save();
      c.globalAlpha = Math.min(1, (3.4 - p.life) * 2);
      c.translate(p.x, p.y);
      c.rotate(p.rot);
      c.fillStyle =
        p.type === "wood" || p.type === "board"
          ? "#bc8451"
          : ["#f5bf55", "#f27767", "#53bcb4", "#d997cf", "#f8eabd", "#7e94bf"][
              p.hue
            ];
      c.fillRect(
        -3,
        -2,
        p.type === "board" ? 34 : p.type === "wood" ? 5 : 8,
        p.type === "board" ? 8 : 4,
      );
      c.restore();
    }
    particles = particles.filter((p) => p.life < 3.3);
    if (s?.event && !s.event.title && age >= 0 && age < 1.6) {
      const ev = s.event;
      c.save();
      c.textAlign = "center";
      c.translate(BX, BY - 276 - Math.min(12, age * 18));
      c.rotate(-0.04);
      c.font = '800 36px "Barlow Condensed",sans-serif';
      c.lineWidth = 5;
      c.strokeStyle = "#293538";
      c.fillStyle = "#ffdc78";
      const txt = ev.auto
        ? "BARELY A SCRATCH!"
        : quality(ev.power).toUpperCase() + "!";
      c.strokeText(txt, 0, 0);
      c.fillText(txt, 0, 0);
      label(c, ev.power + "% POWER", 0, 24, true, false);
      c.restore();
    }
    if (intro && ts - intro < 1600) {
      c.textAlign = "center";
      c.font = '800 50px "Barlow Condensed"';
      c.lineWidth = 6;
      c.strokeStyle = "#25383a";
      c.fillStyle = "#ffe18a";
      c.strokeText("LET’S PLAY!", W / 2, 100);
      c.fillText("LET’S PLAY!", W / 2, 100);
    }
    c.restore();
    raf = requestAnimationFrame(loop);
  }
  function resumeDisplay() {
    if (document.hidden) return;
    cancelAnimationFrame(raf);
    last = performance.now();
    loop(last);
  }
  document.addEventListener("visibilitychange", resumeDisplay);
  raf = requestAnimationFrame(loop);
  return () => {
    cancelAnimationFrame(raf);
    document.removeEventListener("visibilitychange", resumeDisplay);
    bg.onload = null;
    staticLayer.remove();
  };
}
