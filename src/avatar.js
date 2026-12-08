import { palette, skins, hairs, wardrobe } from "../shared/game.js";
const ink = "#40373a";
const path = (d, f, stroke = ink, w = 1.8) =>
  `<path d="${d}" fill="${f}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const e = (x, y, rx, ry, f, stroke = "none", w = 1.5) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" stroke="${stroke}" stroke-width="${w}"/>`;
const line = (d, c = ink, w = 1.6) => path(d, "none", c, w);
const star = (x, y, r, f) =>
  path(
    Array.from({ length: 10 }, (_, i) => {
      const a = (i * Math.PI) / 5 - Math.PI / 2,
        v = i % 2 ? r * 0.42 : r;
      return (
        (i ? "L" : "M") + (x + Math.cos(a) * v) + " " + (y + Math.sin(a) * v)
      );
    }).join("") + "Z",
    f,
    ink,
    1,
  );
const white = "#fff1cc",
  metal = "#8fa7af",
  gold = "#efbd55";
function headwear(i, c, t) {
  const brim = path("M13 25Q32 17 51 24L52 28Q33 25 12 30Z", t);
  const dome = path("M14 26Q12 4 33 4Q51 4 51 26Q34 20 14 29Z", c);
  const ears = (fill, round) =>
    round
      ? e(16, 12, 8, 9, fill, ink) + e(47, 12, 8, 9, fill, ink)
      : path("M13 24L12 3L26 14L37 13L50 2L50 25Z", fill);
  switch (i) {
    case 0:
      return "";
    case 1:
      return (
        path(
          "M7 21Q14 24 20 13Q30 0 42 13Q48 23 58 16L53 30Q31 26 12 31Z",
          "#3e4050",
        ) +
        line("M12 26Q19 27 24 17Q31 9 39 17Q45 26 52 23", gold, 2.4) +
        star(32, 19, 4, white)
      );
    case 2:
      return (
        path(
          "M18 20Q2 20 5 1Q9 11 22 10ZM45 20Q62 17 59 0Q52 12 42 11Z",
          white,
        ) +
        dome.replaceAll(c, metal) +
        path("M28 5L35 4L37 24L29 24Z", gold) +
        brim
      );
    case 3:
      return (
        dome.replaceAll(c, metal) +
        path("M29 5Q24 -7 49 -6Q39 -2 39 6Z", t) +
        path("M13 24L52 20L50 31L17 34Z", metal) +
        line("M22 26L22 30M29 25L29 29M36 24L36 28M43 23V27")
      );
    case 4:
      return (
        path(
          "M10 31Q4 1 32 0Q60 1 55 31L48 35Q54 12 33 13Q13 13 18 34Z",
          "#eee5d4",
        ) +
        line("M17 16Q26 4 41 9", "#a4d5d9", 3) +
        e(11, 26, 4, 7, t, ink) +
        e(54, 24, 4, 7, t, ink)
      );
    case 5:
    case 17:
      return (
        path("M13 23L14 8L22 13L26 0L34 11L43 1L45 13L53 9L51 27Z", t) +
        dome +
        e(42, 16, 5, 6, white, ink) +
        e(43, 17, 2, 3, ink) +
        path("M34 22Q46 16 55 20L53 27L48 24L46 29L42 25L38 30Z", white)
      );
    case 6:
    case 7:
      return (
        path(
          i === 6
            ? "M15 24Q22 4 33 -12Q32 0 48 22Z"
            : "M15 24L26 -7Q34 -14 46 -6L35 -3L48 22Z",
          c,
        ) +
        brim +
        star(31, 11, 4, gold)
      );
    case 8:
      return (
        path("M15 23L19 6Q25 3 31 10Q38 5 43 7L48 24Z", "#b97c41") +
        path(
          "M4 20Q17 28 30 21Q46 27 59 16Q60 32 34 29Q11 36 4 20Z",
          "#cd9552",
        ) +
        line("M19 21Q34 17 45 21", t, 3)
      );
    case 9:
      return (
        dome +
        path("M13 19L50 17L52 24L14 27Z", t) +
        path("M16 20L2 17L8 24L2 30L15 26Z", t)
      );
    case 10:
      return (
        path("M12 25V8L21 5H43L51 10V25Z", metal) +
        line("M31 7V-2") +
        e(31, -3, 3, 3, t, ink) +
        path("M17 14H46V21H17Z", c)
      );
    case 11:
    case 12:
      return (
        path(
          i === 11
            ? "M13 10L23 18L31 2L39 16L51 7L47 28Q31 24 17 29Z"
            : "M13 21L21 15L25 20L33 8L40 19L48 12L49 25L16 29Z",
          gold,
        ) + e(32, 19, 3, 4, t, ink)
      );
    case 13:
      return (
        path(
          "M13 26Q5 16 6 8Q18 7 28 17Q29 0 36 -4Q45 0 40 14Q50 4 57 9L50 24Q34 19 13 28Z",
          c,
        ) +
        e(6, 9, 3, 3, gold) +
        e(36, -4, 3, 3, gold) +
        e(57, 9, 3, 3, gold) +
        brim
      );
    case 14:
      return (
        path(
          "M14 29Q24 23 31 29Q41 22 51 25L49 34Q39 40 33 32Q22 43 15 34Z",
          t,
        ) +
        e(24, 31, 3, 2, white) +
        e(42, 29, 3, 2, white)
      );
    case 15:
      return path(
        "M9 33Q7 7 27 4L40 -2L40 5Q56 11 55 34L49 41Q49 22 34 22Q17 22 16 42Z",
        white,
      );
    case 16:
    case 25:
      return (
        ears(c, i === 25) +
        (i === 16
          ? path("M16 9L22 17L17 18ZM47 9L41 17L46 17Z", "#efa2a4")
          : "") +
        dome
      );
    case 18:
      return (
        e(18, 9, 11, 10, white, ink) +
        e(32, 4, 12, 12, white, ink) +
        e(46, 8, 11, 10, white, ink) +
        path("M17 12Q33 17 48 11L46 26L18 28Z", white)
      );
    case 19:
      return dome + line("M24 7L19 24M35 6L41 24", t, 2) + brim;
    case 20:
      return path(
        "M11 27L5 19L15 19L9 8L21 12L20 1L31 8L39 0L40 11L53 7L49 19L57 21L50 28Q32 13 11 27Z",
        white,
      );
    case 21:
      return (
        line("M23 15Q18 4 13 2M42 14Q48 3 53 4", c, 4) +
        e(13, 1, 5, 5, t, ink) +
        e(53, 3, 5, 5, t, ink) +
        dome
      );
    case 22:
      return path("M12 17Q7 9 24 7Q41 -3 53 9Q54 17 46 21Z", white) + brim;
    case 23:
      return (
        line("M14 24Q29 8 49 19", "#538251", 4) +
        [16, 24, 32, 40, 47]
          .map((x, j) => star(x, 21 - Math.sin(j * 0.7) * 7, 5, j % 2 ? t : c))
          .join("")
      );
    default:
      return (
        path("M18 21L14 0L42 -2L46 22Z", "#464452") +
        line("M18 18L44 15", t, 5) +
        brim
      );
  }
}
function hairdo(i, h) {
  if (i === 14) return "";
  const fringe = [
    "M12 28Q7 9 26 9Q46 4 51 20L44 27L42 20Q33 29 24 24L24 20L15 32Z",
    "M12 32Q3 16 17 12Q22 1 31 8Q47 1 51 21Q50 28 43 27L42 20Q25 33 25 24L18 32Z",
    "M10 40Q4 8 30 7Q53 6 54 37L47 35L45 22L17 26L16 40Z",
  ];
  let extra = "";
  if ([3, 12].includes(i))
    for (let j = 0; j < 8; j++) {
      const a = Math.PI + (j * Math.PI) / 7;
      extra += e(
        32 + Math.cos(a) * 18,
        25 + Math.sin(a) * 15,
        i === 12 ? 10 : 6,
        i === 12 ? 11 : 7,
        h,
        ink,
      );
    }
  if (i === 7) extra += e(23, 7, 10, 9, h, ink);
  if (i === 10 || i === 6)
    extra += e(10, 32, 6, 12, h, ink) + e(53, 31, 6, 12, h, ink);
  if (i === 8 || i === 9)
    extra += path("M15 20L17 4L24 12L29 -2L35 9L45 1L44 20Z", h);
  if (i === 4) extra += path("M13 21Q5 2 32 2Q44 -3 47 7Q41 20 25 19Z", h);
  if (i === 13)
    extra += path("M11 25Q6 39 7 50L18 46L20 25ZM46 20L53 20L56 47L47 46Z", h);
  return (
    extra +
    path(fringe[[0, 1, 2, 0, 1, 1, 0, 0, 0, 0, 1, 2, 0, 2][i]], h) +
    line("M17 18Q22 12 28 13", "#fff", 1).replace(
      'stroke="#fff"',
      'opacity=".32" stroke="#fff"',
    )
  );
}
const jewel = (x, y, t) => e(x, y, 3, 3, t, ink, 1);
function outfit(i, c, t) {
  let base = path("M22 47Q32 51 42 46Q49 49 49 58L48 73Q32 79 15 73L17 54Z", c);
  const v = path("M21 48L32 60L43 48L38 48L32 54L26 48Z", t);
  const belt =
    path("M16 65Q32 70 48 64V69Q32 74 16 70Z", "#63483d") +
    path("M29 67H36V72H29Z", gold);
  const buttons = [55, 62, 69].map((y) => jewel(34, y, t)).join("");
  const robe =
    path("M19 57Q31 64 44 56L53 78Q32 84 11 78Z", c) +
    line("M15 76Q30 82 48 76", t, 3);
  const cross = line("M21 50L44 71", t, 5);
  const detail = [
    v + buttons,
    path("M22 49L29 53L25 71L18 70Z", t) + belt + cross,
    path(
      "M17 54L16 47L22 49L25 44L30 49L35 45L39 49L46 45L48 53L40 56L36 54L30 59L25 54L20 57Z",
      "#e7d5ab",
    ) +
      belt +
      cross,
    path("M19 49L32 54L45 49L43 65L32 71L20 64Z", metal) +
      star(32, 59, 5, t) +
      belt,
    path("M18 52Q32 57 47 51L46 64Q31 68 18 62Z", "#f4e7cd") +
      path("M24 53H39V63H24Z", metal) +
      line("M27 57H34", c, 2) +
      belt,
    e(32, 62, 10, 13, t, ink) + line("M25 59H39M25 64H39", c),
    robe + star(26, 61, 4, t) + star(38, 70, 3, gold) + v,
    robe + v + belt,
    path("M19 48L27 50L25 64L17 67ZM43 47L37 50L39 64L47 65Z", "#97623d") +
      star(41, 54, 4, gold) +
      belt,
    cross + line("M43 48L25 64", t, 3) + belt,
    path("M20 50H45L44 68H19Z", metal) +
      e(26, 58, 4, 4, c, ink) +
      line("M34 56H41M34 60H40") +
      belt,
    robe +
      v +
      path("M18 48Q31 55 45 47L44 54Q31 61 18 54Z", white) +
      jewel(32, 55, gold),
    robe +
      path("M19 50Q28 52 32 58Q38 51 45 49L42 62L32 67L22 62Z", t) +
      jewel(32, 60, gold),
    v + buttons + e(22, 62, 4, 4, t) + e(42, 70, 4, 4, white),
    v + path("M23 55L40 54L37 64L32 68L24 63Z", t) + star(32, 60, 4, c) + belt,
    path(
      "M17 48Q31 53 45 47L52 77L44 73L38 79L32 74L24 79L18 74L11 77Z",
      white,
    ) +
      e(28, 57, 2, 3, ink) +
      e(37, 56, 2, 3, ink),
    e(32, 62, 9, 12, t) + path("M18 52L24 56L17 57ZM47 53L41 57L47 58Z", ink),
    path("M21 50L28 55L30 51L36 55L44 49L42 62L37 60L33 67L27 61L22 64Z", t) +
      belt,
    path("M18 50L29 51L41 65L40 73L18 73Z", white) +
      line("M22 52L37 65") +
      jewel(24, 59, ink) +
      jewel(29, 66, ink),
    v + cross + belt + buttons,
    path("M18 49L25 48L32 68L39 49L46 49L49 74L16 75Z", white) +
      line("M23 52L29 59L26 61L32 69") +
      line("M38 61H45", t, 3),
    path("M17 52Q31 64 47 50L45 60Q32 69 17 60Z", t) + jewel(32, 61, gold),
    path("M19 48L32 56L45 47L42 57L32 62L20 56Z", white) +
      line("M18 64H46M17 70H46", t, 3),
    path("M20 48L24 49V58H40V48L44 47L47 74L17 75Z", t) +
      path("M25 60H39V66Q33 71 26 66Z", c),
    v + line("M22 56L41 54M22 62L41 60M22 68L41 66", gold, 2) + belt,
    path("M18 58L25 49L31 58L25 69ZM32 63L39 53L46 62L39 72Z", t) + v,
  ];
  return base + detail[i];
}
function accessory(i, c, t) {
  return [
    "",
    path("M17 48Q32 54 45 46L45 51L30 56L26 69L18 65L24 55L17 53Z", t),
    e(23, 31, 7, 5, "#cfe6df88", ink, 2) +
      e(40, 30, 7, 5, "#cfe6df88", ink, 2) +
      line("M30 30H33"),
    path("M14 27L49 25L46 34L36 35L32 29L28 35L18 36Z", "#34444e") +
      line("M19 29L24 28M38 28L42 27", "#91c9c8"),
    line("M14 33L47 21", ink, 2) +
      path("M16 28L29 26L28 35Q19 40 16 32Z", "#353b42"),
    path("M21 49L32 54L43 48L43 59L32 55L22 60Z", t),
    line("M20 49Q32 70 44 48", gold, 2.7),
    vCape(),
    e(32, 61, 5, 5, gold, ink) + line("M24 49L32 59L41 48", t, 3),
    line("M18 49L43 70", "#875937", 4) +
      path("M34 63L49 61L51 73L37 75Z", "#b48250"),
    star(41, 55, 6, t) + jewel(41, 55, gold),
    path("M22 38Q25 34 32 36Q39 32 44 36Q41 43 33 39Q27 44 22 38Z", "#634235"),
    path("M15 36Q32 40 49 32L45 43L32 49L20 45Z", t),
    e(41, 30, 6, 6, "#efddab66", gold, 2) + line("M47 31Q52 46 44 52", gold),
    line("M21 49L29 63L40 49") +
      path("M23 58H42V69H23Z", ink) +
      e(33, 63, 4, 4, metal),
    jewel(40, 55, gold),
    line("M22 49L24 72M40 49L38 71", t, 3),
    path("M19 48Q32 54 44 47L33 62Z", t),
    path("M13 26L50 24L48 33L37 35L32 31L28 35L16 36Z", metal) +
      e(23, 30, 4, 3, "#77c1c8") +
      e(41, 29, 4, 3, "#77c1c8"),
    path("M38 54L44 53L47 65L43 62L40 66Z", t) + e(41, 54, 4, 4, gold),
    star(41, 55, 5, gold),
  ][i];
  function vCape() {
    return path("M19 47L25 50L21 65L15 72L14 56ZM40 48L46 46L51 72L43 66Z", t);
  }
}
const cache = new Map();
export function sprite(a) {
  const key = Object.keys(wardrobe)
    .map((k) => a[k])
    .join(",");
  if (cache.has(key)) return cache.get(key);
  const c = palette[a.color],
    t = palette[a.trim],
    sk = skins[a.skin],
    h = hairs[a.hairColor];
  const face =
    e(13, 32, 5, 6, sk, ink) +
    e(50, 30, 5, 6, sk, ink) +
    path(
      "M13 24Q12 11 31 10Q50 10 51 24L50 35Q49 45 35 48Q23 50 16 41Q13 37 13 24Z",
      sk,
    ) +
    e(20, 37, 4, 2, "#d675637d") +
    e(44, 35, 3.8, 2, "#d675637d") +
    path("M31 33Q30 37 35 36", "none", "#ac7059", 1.2);
  const eyes = (blink) =>
    [24, 41]
      .map((x, j) =>
        blink || a.face === 5 || (a.face === 2 && j === 0)
          ? line("M" + (x - 3) + " 32q3 -3 6 -1")
          : e(x, 31 - j, 2.6, a.face === 6 ? 4 : 3.3, ink) +
            e(x + 0.7, 29.8 - j, 0.9, 1, white),
      )
      .join("");
  const mouth = [
    line("M27 39Q32 44 39 37"),
    path("M25 38Q32 40 40 36Q36 48 27 42Z", white),
    line("M29 40Q34 42 39 37"),
    line("M30 40Q33 38 36 39"),
    line("M29 40L38 38"),
    line("M30 40Q34 41 37 39"),
    e(34, 40, 2.8, 3.3, ink),
    line("M28 39Q34 45 39 37"),
    line("M28 39Q33 43 39 37") +
      e(19, 35, 1, 1, ink) +
      e(22, 36, 1, 1, ink) +
      e(45, 34, 1, 1, ink),
    line("M27 39Q35 43 40 36"),
  ][a.face];
  const head = (blink) =>
    face +
    eyes(blink) +
    mouth +
    hairdo(a.hair, h) +
    headwear(a.hat, c, t) +
    ([2, 3, 4, 11, 12, 13, 18].includes(a.accessory)
      ? accessory(a.accessory, c, t)
      : "");
  const body =
    outfit(a.outfit, c, t) +
    (![2, 3, 4, 11, 12, 13, 18].includes(a.accessory)
      ? accessory(a.accessory, c, t)
      : "");
  const shoes = [
    path("M21 75L31 74L30 83L34 86Q28 90 18 87L18 84L22 82Z", t) +
      line("M21 77L30 76", c, 2),
    path("M21 80L29 78L33 84V87H16Q14 83 21 80Z", t) +
      line("M18 86H32", white, 2) +
      line("M22 81L25 82M25 80L28 81", c, 1),
    path("M22 79L30 78L32 83L31 87Q18 91 14 84Q14 79 22 79Z", "#cf985f") +
      line("M17 83Q24 87 30 83", "#946038"),
    path("M20 81Q20 78 24 78L30 82L32 85Q25 89 16 86Q15 83 20 81Z", t) +
      e(20, 80, 3, 3, white, ink, 1),
    path("M21 72L32 72L30 82L34 85L31 88H16L15 85L22 81Z", metal) +
      line("M21 75L31 75M20 79L30 79", "#566872", 2),
    path("M20 74H32V82L34 86Q27 90 16 86V82L21 80Z", white) +
      line("M20 77H32", t, 3) +
      line("M17 86L32 86", ink, 2),
    path("M20 73L25 76L32 72L30 82L35 86L31 88L23 86L20 89H17V83L22 80Z", t) +
      line("M23 77L27 80L30 76", c, 1.4),
    path("M22 74L31 73L30 82L33 85L31 87H16L16 83L22 81Z", t) +
      line("M23 76L30 77M23 79L29 80", white, 1.5) +
      line("M17 86L31 86", white, 2),
    path("M22 77L30 76L32 84Q23 92 14 83Q12 80 13 77Q16 83 22 81Z", t) +
      e(13, 77, 2, 2, gold),
    path("M23 77H30L30 83L33 85Q26 88 16 85Q16 82 22 81Z", sk) +
      line("M22 81L27 85M27 79L30 83", t, 2.4) +
      line("M17 86H31", "#896e48", 2),
  ];
  const boot = path("M22 69H31L30 83H23Z", "#52515e") + shoes[a.shoes];
  const arm =
    path("M18 50Q12 48 11 54L10 62L16 64L21 55Z", c) +
    path("M11 60Q8 62 9 67Q12 72 16 67L17 61Z", sk);
  const pieces = [body, head(false), head(true), boot, arm];
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="312" viewBox="0 -12 320 104">' +
    pieces
      .map((p, i) => '<g transform="translate(' + 64 * i + ' 0)">' + p + "</g>")
      .join("") +
    "</svg>";
  const sheet = document.createElement("canvas");
  sheet.width = 0;
  sheet.height = 0;
  const img = new Image();
  img.onload = () => {
    sheet.width = 960;
    sheet.height = 312;
    sheet.getContext("2d").drawImage(img, 0, 0);
  };
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  cache.set(key, sheet);
  if (cache.size > 120) cache.delete(cache.keys().next().value);
  return sheet;
}
export function drawAvatar(
  ctx,
  a,
  x,
  y,
  height,
  time,
  {
    walk = 0,
    phase = 0,
    swing = -1,
    crown = false,
    flip = false,
    reduced = false,
    batBlend = 1,
    rack = null,
  } = {},
) {
  const img = sprite(a);
  if (!img.width) return;
  const k = height / 100,
    b = reduced ? 0 : Math.sin(time * 2.7 + phase),
    step = reduced ? 0 : Math.sin(time * 10 + phase) * walk;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k * (flip ? -1 : 1), k);
  ctx.fillStyle = "#252e4038";
  ctx.beginPath();
  ctx.ellipse(0, -1, 22, 4, 0, 0, 7);
  ctx.fill();
  ctx.translate(-32, -87);
  function piece(
    n,
    px = 0,
    py = 0,
    angle = 0,
    ox = 32,
    oy = 54,
    mirror = false,
  ) {
    ctx.save();
    ctx.translate(px + ox, py + oy);
    ctx.rotate(angle);
    ctx.scale(mirror ? -1 : 1, 1);
    ctx.translate(-ox, -oy);
    ctx.drawImage(img, n * 192, 0, 192, 312, 0, -12, 64, 104);
    ctx.restore();
  }
  piece(3, 0, -Math.max(step, 0) * 2, step * 0.24, 26, 71);
  piece(3, 0, Math.min(step, 0) * 2, -step * 0.24, 32, 71, true);
  ctx.translate(
    0,
    b * 0.7 -
      Math.abs(step) * 1.5 -
      (swing > 0 ? Math.sin(swing * Math.PI) * 1.8 : 0),
  );
  piece(4, 0, 0, -step * 0.2, 17, 52);
  piece(0);
  piece(
    1 + (Math.sin(time * 1.72 + phase) > 0.994 ? 1 : 0),
    0,
    0,
    b * 0.018,
    32,
    47,
  );
  if (crown) {
    ctx.font = "bold 14px sans-serif";
    ctx.fillStyle = gold;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(17, -10);
    ctx.lineTo(26, -6);
    ctx.lineTo(31, -15);
    ctx.lineTo(36, -7);
    ctx.lineTo(46, -12);
    ctx.lineTo(43, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  if (swing < 0) piece(4, 0, 0, step * 0.22, 32, 52, true);
  if (swing >= 0) {
    ctx.save();
    const wind = Math.sin((Math.min(swing / 0.66, 1) * Math.PI) / 2),
      strike = Math.max(0, (swing - 0.66) / 0.34);
    const handX = 48 - 5 * wind + 12 * strike,
      handY = 53 - 17 * wind + 2 * strike;
    ctx.beginPath();
    ctx.moveTo(44, 52);
    ctx.lineTo(handX, handY);
    ctx.lineWidth = 9;
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.strokeStyle = skins[a.skin];
    ctx.stroke();
    const rackX = rack ? (rack[0] - x) / k + 32 : handX,
      rackY = rack ? (rack[1] - y) / k + 87 : handY;
    ctx.translate(
      rackX + (handX - rackX) * batBlend,
      rackY + (handY - rackY) * batBlend,
    );
    ctx.rotate(0.25 + (-0.4 - 1.6 * wind + 2.86 * strike) * batBlend);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -43);
    ctx.stroke();
    ctx.strokeStyle = "#e7ae65";
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
