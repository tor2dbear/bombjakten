(function () {
  const W = 1280, H = 916, RES = 1.5;
  const GOAL = 20, ROUND = 60;
  const BARRELS = 3;
  // Slots are traced from the drawing.
  const SLOTS = [
    { fill: [[335.7, 779.6], [399.3, 812.1], [393.2, 877.4], [366.3, 852.9], [347.9, 846.8], [340.6, 834.6]], lines: [[[333.3, 778.4], [338.2, 815.0], [340.6, 834.6], [346.7, 846.8], [357.7, 869.3]], [[333.3, 778.4], [399.3, 812.1], [392.0, 876.2]], [[329.6, 840.7], [350.4, 846.8], [367.5, 852.9], [394.4, 877.4]], [[338.2, 817.5], [405.4, 846.3]], [[338.2, 825.3], [389.5, 856.6]], [[350.4, 823.6], [356.5, 838.3], [363.8, 825.3], [368.7, 846.8], [376.1, 830.9], [385.8, 857.8], [384.6, 834.6], [390.0, 854.2]]] },
    { fill: [[438.4, 824.8], [478.8, 840.7], [476.3, 873.7], [436.0, 871.3]], lines: [[[444.5, 813.1], [438.4, 827.3], [434.8, 871.3], [438.4, 882.3]], [[438.4, 824.8], [478.8, 840.7], [476.3, 882.3]], [[436.0, 871.3], [475.1, 873.2]], [[439.7, 832.6], [475.1, 846.8]], [[425.0, 843.2], [486.1, 860.3]], [[440.9, 838.3], [445.8, 837.0], [453.1, 849.3], [459.2, 838.3], [464.1, 851.7], [472.7, 843.2]]] },
    { fill: [[489.3, 841.5], [532.6, 859.1], [535.8, 903.1], [511.8, 897.0], [489.8, 882.3]], lines: [[[488.6, 839.5], [492.2, 890.9]], [[486.1, 841.5], [532.6, 859.1], [535.8, 903.1]], [[487.3, 880.6], [511.8, 897.0], [535.8, 903.1]], [[492.2, 855.4], [537.5, 863.9]], [[492.2, 865.2], [547.3, 881.6]], [[492.2, 857.8], [500.1, 871.3], [502.0, 860.3], [509.4, 873.7], [517.9, 854.2], [527.7, 878.6], [532.6, 860.3]]] },
  ];
  const GUYS = {
    green: { speed: 380, line: "Grön är farligast. En BOMB-tunna spränger loss bomberna runt omkring, men en explosion kastar iväg den och tar 3 sekunder." },
    brown: { speed: 380, line: "Brun är snällast. Bomberna slocknar i stället för att explodera, så inget kan skada den." },
  };

  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const INK = css("--ink"), PENCIL = css("--pencil"), PAPER = css("--paper");
  const GREEN = css("--green"), BROWN = css("--brown"), RED = css("--red"), SPARK = css("--spark");
  const HAND = '"Patrick Hand", "Comic Sans MS", cursive';
  const STILL = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const $ = s => document.querySelector(s);
  const ctx = $("#c").getContext("2d");
  ctx.scale(RES, RES);

  function rng(seed) {
    return () => {
      seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  let R = rng(1);

  // Coordinates are read off the photo of the drawing, then mapped to the stage.
  const S = ([x, y]) => [(x - 100) * .776, (y - 60) * .776];

  function spline(pts, step = 12) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, pts.length - 1)];
      const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
      for (let k = 0; k < n; k++) {
        const t = k / n, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map(a => .5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t3)));
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }

  const hill = spline([[0, 698], [78, 675], [194, 661], [326, 698], [466, 717], [621, 729], [776, 725], [931, 698], [1086, 656], [1280, 658]], 6);
  const groundTable = new Float32Array(W + 2);
  for (let x = 0, i = 0; x <= W + 1; x++) {
    while (i < hill.length - 2 && hill[i + 1][0] < x) i++;
    const a = hill[i], b = hill[i + 1];
    groundTable[x] = a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0] || 1)));
  }
  const groundY = x => groundTable[Math.max(0, Math.min(W, Math.round(x)))];

  // Every stroke shifts along a slow wave, so a redraw with a new seed looks like a redrawn pencil line.
  function sk(c, pts, { w = 2.4, col = INK, j = 1, a = 1 } = {}) {
    const a1 = R() * 6.28, a2 = R() * 6.28, b1 = R() * 6.28, b2 = R() * 6.28;
    let s = 0;
    const off = () => [
      j * (Math.sin(s * .035 + a1) + .5 * Math.sin(s * .09 + a2)),
      j * (Math.sin(s * .04 + b1) + .5 * Math.sin(s * .1 + b2)),
    ];
    c.beginPath();
    let o = off();
    c.moveTo(pts[0][0] + o[0], pts[0][1] + o[1]);
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(len / 12));
      for (let k = 1; k <= n; k++) {
        s += len / n;
        o = off();
        c.lineTo(x0 + (x1 - x0) * k / n + o[0], y0 + (y1 - y0) * k / n + o[1]);
      }
    }
    c.save();
    c.globalAlpha *= a;
    c.strokeStyle = col;
    c.lineWidth = w;
    c.lineCap = c.lineJoin = "round";
    c.stroke();
    c.restore();
  }

  function ring(cx, cy, rx, ry = rx, rot = 0, over = .1) {
    const pts = [], start = R() * 6.28, n = 26;
    for (let i = 0; i <= n * (1 + over); i++) {
      const t = start + i / n * 6.283;
      const x = rx * Math.cos(t), y = ry * Math.sin(t);
      pts.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
    }
    return pts;
  }

  function hatch(c, poly, col, gap = 6, ang = -1, w = 2.4, a = .8) {
    const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const rad = Math.hypot(Math.max(...xs) - cx, Math.max(...ys) - cy) + 4;
    c.save();
    c.beginPath();
    poly.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
    c.closePath();
    c.clip();
    const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
    for (let d = -rad; d < rad; d += gap) {
      const ox = cx + nx * d, oy = cy + ny * d;
      sk(c, [[ox - dx * rad, oy - dy * rad], [ox + dx * rad, oy + dy * rad]], { col, w, j: .7, a });
    }
    c.restore();
  }

  function blob(c, cx, cy, r, col = INK) {
    c.fillStyle = col;
    c.beginPath();
    ring(cx, cy, r, r, 0, 0).forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
    c.closePath();
    c.fill();
  }

  function text(c, s, x, y, size, col = INK, align = "center", rot = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.font = size + "px " + HAND;
    c.fillStyle = col;
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillText(s, 0, 0);
    c.restore();
  }

  function paintSheet(c, seed) {
    R = rng(seed);
    c.fillStyle = PAPER;
    c.fillRect(0, 0, W, H);
    const light = c.createRadialGradient(760, 300, 80, 640, 458, 900);
    light.addColorStop(0, "rgba(255,252,225,.5)");
    light.addColorStop(1, "rgba(150,120,70,.16)");
    c.fillStyle = light;
    c.fillRect(0, 0, W, H);
    const grain = rng(7);
    c.fillStyle = "rgba(80,60,30,.05)";
    for (let i = 0; i < 2600; i++) c.fillRect(grain() * W, grain() * H, 1.4, 1.4);

    const scribbleA = [[660, 225], [695, 350], [820, 110], [835, 300], [680, 372], [985, 115], [1012, 285], [1105, 362], [1262, 182], [1292, 345], [1058, 402], [1400, 312], [1502, 252], [1542, 472], [1292, 512], [1472, 322], [1592, 402], [1562, 562], [1400, 520], [1262, 280], [1140, 180], [800, 340], [650, 345], [900, 210], [1150, 180]];
    const scribbleB = [[1250, 245], [1420, 330], [1390, 540], [1525, 250], [1530, 490], [1395, 455], [1300, 375]];
    const wave1 = [[390, 600], [430, 470], [470, 605], [600, 440], [760, 545], [900, 470], [1010, 530], [1150, 440], [1280, 500], [1420, 420], [1530, 490], [1590, 610], [1640, 610]];
    const wave2 = [[410, 600], [560, 590], [660, 525], [800, 590], [960, 510], [1100, 560], [1250, 505], [1400, 570], [1500, 540]];
    const wave3 = [[470, 650], [540, 615], [610, 690], [700, 640], [830, 575], [960, 640], [1120, 625], [1270, 720], [1370, 650], [1460, 730], [1500, 660]];
    [scribbleA, scribbleB, wave1, wave2, wave3].forEach(line => sk(c, spline(line.map(S), 9), { col: PENCIL, w: 1.3, j: 1.6, a: .62 }));

    for (let x = 96; x < W; x += 8) {
      if (Math.sin(x * .017) + Math.sin(x * .049) + R() * 1.1 < -.35) continue;
      const g = groundY(x);
      sk(c, [[x, g - 3], [x + 8 + R() * 8, g - 14 - R() * 46]], { col: GREEN, w: 1.8, j: .6, a: .5 });
    }
    sk(c, hill, { w: 2.2, j: 1.2 });

    sk(c, [[151, 0], [70, 674]], { w: 2.3 });
    sk(c, [[3, 0], [3, 94]], { w: 2 });
    sk(c, [[3, 53], [146, 53]], { w: 2 });
    sk(c, [[3, 93], [141, 93]], { w: 2 });
    sk(c, [[74, 0], [74, 93]], { w: 2 });
    sk(c, [[31, 640], [27, 109], [128, 128], [62, 636]], { w: 2.3 });
    sk(c, spline([[0, 746], [120, 738], [240, 731], [262, 732], [292, 800], [322, 916]], 10), { w: 2.2 });

  }

  const sheets = [0, 1, 2].map(i => {
    const cv = document.createElement("canvas");
    cv.width = W * RES;
    cv.height = H * RES;
    const c = cv.getContext("2d");
    c.scale(RES, RES);
    paintSheet(c, 40 + i * 13);
    return cv;
  });

  const RING = { x: 96, y: 158, r: 24 };
  const METER_BOTTOM = 640, METER_TOP = 109;
  const meterLeft = y => 27 + (y - 109) * .0075;
  const meterRight = y => 128 - (y - 128) * .13;

  // Digits are traced from the drawing. Mirrored digits stay mirrored.
  const GLYPHS = [
    [{ curve: true, pts: [[52.0, 136.9], [50.5, 164.5], [47.3, 198.4]] }, { curve: true, pts: [[52.6, 146.5], [57.9, 148.6], [63.2, 157.1], [67.5, 164.5]] }],
    [{ curve: true, pts: [[38.8, 226.0], [33.5, 232.3], [32.1, 242.9], [36.7, 253.5], [45.2, 259.9], [53.7, 256.7]] }, { curve: false, pts: [[53.7, 256.7], [73.2, 267.3], [32.5, 276.4]] }, { curve: false, pts: [[55.8, 257.4], [59.0, 272.2]] }],
    [{ curve: false, pts: [[59.0, 294.9], [43.1, 295.5]] }, { curve: true, pts: [[43.1, 295.5], [39.9, 304.4], [42.0, 312.9], [49.4, 317.1], [59.0, 321.4]] }, { curve: true, pts: [[59.0, 321.4], [47.3, 317.6], [39.9, 323.5], [38.3, 327.4], [44.8, 339.2], [61.1, 345.2]] }],
    [{ curve: false, pts: [[40.3, 384.6], [63.4, 387.2], [28.5, 401.4]] }, { curve: false, pts: [[44.8, 379.2], [47.2, 423.1]] }],
    [{ curve: false, pts: [[59.6, 457.7], [40.9, 459.8], [42.7, 477.0]] }, { curve: true, pts: [[42.7, 477.0], [56.6, 474.0], [62.6, 482.9], [46.3, 486.5]] }],
    [{ curve: true, pts: [[59.6, 493.3], [46.3, 493.3], [35.9, 509.6], [41.8, 522.9], [52.2, 527.3], [58.1, 518.4], [49.2, 506.6], [38.9, 510.1]] }],
    [{ curve: false, pts: [[34.4, 563.8], [36.2, 533.8], [43.9, 554.6]] }],
    [{ curve: true, pts: [[46.3, 577.7], [35.9, 577.7], [37.4, 588.0], [50.7, 596.9], [44.8, 604.3], [37.4, 601.4], [37.4, 592.5], [50.7, 585.1], [49.2, 577.7], [41.8, 576.2]] }],
  ];

  function drawTimer(c, frac, t) {
    const level = METER_BOTTOM - (1 - frac) * (METER_BOTTOM - METER_TOP);
    const hurry = frac * ROUND <= 10;
    if (frac < 1) {
      const fill = [[meterLeft(level), level], [meterRight(level), level], [62, 636], [31, METER_BOTTOM]];
      c.save();
      c.beginPath();
      [[27, 109], [128, 128], [62, 636], [31, METER_BOTTOM]].forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
      c.closePath();
      c.clip();
      hatch(c, fill, hurry ? RED : INK, 4, -.7, 2.4, .6);
      sk(c, [[meterLeft(level), level], [meterRight(level), level]], { w: 2.6, j: .6, col: hurry ? RED : INK });
      c.restore();
    }
    GLYPHS.forEach(g => g.forEach(st => {
      const path = st.curve ? spline(st.pts, 4) : st.pts;
      if (level < Math.max(...st.pts.map(p => p[1]))) sk(c, path, { w: 7, j: 0, col: PAPER });
      sk(c, path, { w: 2.6, j: .35 });
    }));
    blob(c, 43, 621, 15);
    hatch(c, ring(43, 621, 17, 17, 0, 0), INK, 3, .5, 2);

    const sway = STILL ? 0 : Math.sin(t * 3.1) * (hurry ? 3 : 1);
    const bx = RING.x + sway;
    sk(c, [[RING.x, 120], [bx, RING.y - RING.r]], { w: 2 });
    blob(c, bx, RING.y, RING.r, PAPER);
    sk(c, ring(bx, RING.y, RING.r), { w: 2.4, j: .6, col: hurry ? RED : INK });
    blob(c, bx, RING.y + RING.r + 6, 4.5);
    text(c, Math.max(0, Math.ceil(frac * ROUND)), bx, RING.y + 1, RING.r * 1.3, hurry ? RED : INK);
  }

  function drawSun(c, t, flash) {
    const cx = 188, cy = 80, rot = -.3;
    const reach = 1 + flash * .35 + (STILL ? 0 : Math.sin(t * 1.4) * .05);
    [[.1, 62, 112], [.45, 66, 118], [.85, 70, 122], [1.2, 74, 126], [1.55, 80, 138], [1.9, 88, 142], [2.2, 92, 136]].forEach(([a, from, to]) => {
      const steps = [];
      for (let i = 0; i <= 5; i++) {
        const d = from + (to - from) * reach * i / 5;
        const wob = Math.sin(i * 1.9) * 3;
        steps.push([cx + Math.cos(a) * d - Math.sin(a) * wob, cy + Math.sin(a) * d + Math.cos(a) * wob]);
      }
      sk(c, spline(steps, 5), { col: GREEN, w: 2.1, j: .4, a: .85 });
    });
    const outer = ring(cx, cy, 30, 60, rot, 0);
    hatch(c, outer, GREEN, 7, .4, 2, .6);
    sk(c, ring(cx, cy, 30, 60, rot), { w: 2.8, j: .8 });
    sk(c, ring(cx, cy, 24, 50, rot), { w: 2.2, j: .7 });
    const dia = [[cx + 4, cy - 28], [cx + 13, cy - 2], [cx - 4, cy + 28], [cx - 13, cy + 2], [cx + 4, cy - 28]];
    sk(c, dia, { w: 2.8, j: .6 });
  }

  function drawGuy(c, x, feet, kind, o = {}) {
    const { face = 0, phase = 0, moving = 0, scale = 1, airborne = false, wave = 0, stunned = false } = o;
    const r = 30 * scale, leg = 40 * scale;
    const col = kind === "green" ? GREEN : BROWN;
    const swing = Math.sin(phase) * 12 * moving * scale;
    const hipY = feet - leg, cy = hipY - r * .8;
    [-1, 1].forEach(side => {
      const fx = x + side * 9 * scale + (airborne ? side * 6 : side * swing);
      const lift = airborne ? 8 * scale : Math.max(0, side * Math.cos(phase)) * 5 * moving;
      sk(c, [[x + side * 7 * scale, cy + r * .9], [fx, feet - lift], [fx + side * 14 * scale, feet - lift]], { w: 2.4, j: .5 });
    });
    const body = ring(x, cy, r, r, 0, 0);
    blob(c, x, cy, r, PAPER);
    hatch(c, body, col, kind === "green" ? 5 : 3.6, kind === "green" ? 1.5 : .1, 2.3, .85);
    if (kind === "brown") hatch(c, body, col, 7, 1.4, 2, .7);
    sk(c, ring(x, cy, r), { w: 2.5, j: .7 });
    blob(c, x + face * r * .34, cy + r * .08, r * .3);

    for (let i = -2; i <= 2; i++) {
      const hx = x + i * 7 * scale;
      const top = cy - Math.sqrt(Math.max(1, r * r - (i * 7 * scale) ** 2));
      sk(c, [[hx, top + 2], [hx + i * 2.5 * scale + moving * -face * 4, top - (20 + (i % 2) * 5) * scale]], { w: 2, j: .4 });
    }

    [-1, 1].forEach(side => {
      const bob = stunned ? -22 : (airborne ? -16 : Math.sin(phase + side * 1.6) * 7 * moving);
      const raise = side === 1 ? wave : 0;
      const hx = x + side * (r + 36 * scale), hy = cy + 2 * scale + bob * scale - raise;
      sk(c, [[x + side * r * .96, cy + 4 * scale], [hx, hy]], { w: 2.5, j: .5 });
      sk(c, [[hx - 3 * side, hy - 15 * scale], [hx + 3 * side, hy + 15 * scale]], { w: 2.5, j: .4 });
    });
  }

  function drawBomb(c, x, y, r, fuse, t) {
    const len = 8 + 22 * fuse;
    const tipX = x + r * .72 + len * .55, tipY = y - r * .72 - len * .7;
    sk(c, spline([[x + r * .55, y - r * .78], [x + r * .72 + len * .25, y - r * .9 - len * .25], [tipX, tipY]], 5), { w: 2.6, j: .3 });
    blob(c, x, y, r);
    sk(c, ring(x, y, r - 1), { w: 3, j: .8 });
    sk(c, spline([[x - r * .55, y - r * .1], [x - r * .3, y - r * .55], [x + r * .05, y - r * .62]], 5), { col: PAPER, w: 1.6, j: .3, a: .55 });
    const flick = 7 + (STILL ? 0 : Math.sin(t * 30) * 2) + (fuse < .3 ? 4 : 0);
    const star = [];
    for (let i = 0; i <= 10; i++) {
      const ang = i / 10 * 6.283 + t * 2, rad = i % 2 ? flick * .45 : flick;
      star.push([tipX + Math.cos(ang) * rad, tipY + Math.sin(ang) * rad]);
    }
    c.fillStyle = fuse < .3 ? RED : SPARK;
    c.beginPath();
    star.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
    c.fill();
  }

  function drawCrate(c, x, y, w = 72, h = 96) {
    const l = x - w / 2, b = y + h / 2, top = y - h / 2;
    const box = [[l, b], [l + 3, top + 9], [l + w - 4, top], [l + w, b]];
    hatch(c, box, RED, 3.6, -.25, 2.8, .9);
    sk(c, [...box, box[0]], { w: 2.6, j: .7 });
    const band = h * .2, midY = y + 2;
    c.fillStyle = PAPER;
    c.fillRect(l - 1, midY - band / 2, w + 2, band);
    sk(c, [[l - 9, midY - band / 2], [l + w + 9, midY - band / 2]], { w: 2.2, j: .5 });
    sk(c, [[l - 9, midY + band / 2], [l + w + 9, midY + band / 2]], { w: 2.2, j: .5 });
    text(c, "BOMB", x, midY + 1, h * .22);
  }

  const hits = [...document.querySelectorAll(".cell")];
  const guyHits = [...document.querySelectorAll(".guy")];
  const nameEl = $("#name");

  const store = {
    read() { try { return JSON.parse(localStorage.getItem("bombjakten-2")); } catch (e) { return null; } },
    write(v) { try { localStorage.setItem("bombjakten-2", JSON.stringify(v)); } catch (e) { /* the game works without saved names */ } },
  };
  const saved = store.read() || {};

  const G = {
    mode: "menu",
    names: Array.isArray(saved.names) && saved.names.length === 4 ? saved.names : ["PIA", "TEBE", "MAM", "LM"],
    active: saved.active >= 0 && saved.active < 4 ? saved.active : 0,
    kind: GUYS[saved.kind] ? saved.kind : "green",
    time: ROUND, score: 0, barrels: 0, t: 0, flash: 0, shake: 0,
    spawn: 0, crateIn: 0, items: [], bits: [], pops: [],
    p: { x: 300, y: 660, vx: 0, vy: 0, on: true, face: 1, phase: 0, stun: 0 },
    blown: false,
  };
  const input = { left: false, right: false, jump: false };

  function reset() {
    Object.assign(G, { time: ROUND, score: 0, barrels: 0, flash: 0, shake: 0, spawn: .3, crateIn: 6, items: [], bits: [], pops: [], blown: false });
    Object.assign(G.p, { x: 300, y: groundY(300), vx: 0, vy: 0, on: true, face: 1, phase: 0, stun: 0 });
    input.left = input.right = input.jump = false;
  }

  function syncUI() {
    $("#menu").hidden = G.mode !== "menu";
    $("#end").hidden = G.mode !== "end";
    const choosing = G.mode === "menu";
    [...hits, ...guyHits].forEach(b => { b.disabled = !choosing; });
    hits.forEach((b, i) => {
      b.setAttribute("aria-label", "Spelare " + (i + 1) + ": " + (G.names[i] || "tom"));
      b.setAttribute("aria-pressed", i === G.active);
    });
    guyHits.forEach(b => b.setAttribute("aria-pressed", b.dataset.kind === G.kind));
    $("#who").textContent = GUYS[G.kind].line;
    if (nameEl.value !== G.names[G.active]) nameEl.value = G.names[G.active];
    store.write({ names: G.names, active: G.active, kind: G.kind });
  }

  let audio = null, soundOn = true;
  function wakeAudio() {
    if (audio || !window.AudioContext) return;
    try { audio = new AudioContext(); } catch (e) { audio = null; }
  }
  function beep(freq, dur, type = "square", vol = .05, slide = 1.6) {
    if (!audio || !soundOn) return;
    const o = audio.createOscillator(), g = audio.createGain(), now = audio.currentTime;
    o.type = type;
    o.frequency.setValueAtTime(freq, now);
    o.frequency.exponentialRampToValueAtTime(freq * slide, now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(.0001, now + dur);
    o.connect(g).connect(audio.destination);
    o.start(now);
    o.stop(now + dur);
  }
  function boom(big) {
    if (!audio || !soundOn) return;
    const len = big ? 1 : .4, now = audio.currentTime;
    const buf = audio.createBuffer(1, audio.sampleRate * len, audio.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
    const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
    s.buffer = buf;
    f.type = "lowpass";
    f.frequency.value = big ? 600 : 1100;
    g.gain.value = big ? .5 : .28;
    s.connect(f).connect(g).connect(audio.destination);
    s.start(now);
  }

  function burst(x, y, big) {
    const n = big ? 34 : 16;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, sp = 90 + Math.random() * (big ? 520 : 300);
      G.bits.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, life: .5 + Math.random() * .5, age: 0, col: [INK, RED, SPARK][i % 3] });
    }
    G.pops.push({ x, y: y - 20, s: "PANG!", size: big ? 96 : 44, col: RED, age: 0, life: big ? 1.3 : .7 });
    G.shake = big ? 18 : 7;
    boom(big);
  }

  function gain(n, x, y) {
    G.score = Math.min(GOAL, G.score + n);
    G.pops.push({ x, y: y - 40, s: "+" + n, size: 40, col: INK, age: 0, life: .7 });
    beep(n > 1 ? 520 : 660, .12);
  }

  function finish(won) {
    G.mode = "end";
    G.endAt = G.t;
    const name = G.names[G.active];
    if (won) {
      $("#endTitle").textContent = name + " klarade det!";
      $("#endText").textContent = GOAL + " bomber och " + BARRELS + " tunnor med " + Math.ceil(G.time) + " sekunder kvar.";
      beep(520, .5, "triangle", .1, 2);
    } else {
      burst(RING.x, RING.y, true);
      G.blown = true;
      $("#endTitle").textContent = "PANG! Tiden tog slut.";
      $("#endText").textContent = name + " samlade " + G.score + " av " + GOAL + " bomber och " + G.barrels + " av " + BARRELS + " tunnor.";
    }
    syncUI();
  }

  function throwItem(type) {
    let tx = 0;
    for (let tries = 0; tries < 8; tries++) {
      tx = 170 + Math.random() * 1070;
      if (!G.items.some(i => Math.abs(i.x - tx) < 80) && Math.abs(tx - G.p.x) > 90) break;
    }
    const sx = 205, sy = 130, T = 1.15 + Math.random() * .25, g = 900;
    const ty = groundY(tx) - (type === "crate" ? 48 : 22);
    G.items.push({ type, x: sx, y: sy, vx: (tx - sx) / T, vy: (ty - sy) / T - .5 * g * T, flying: true, fuse: type === "crate" ? 9 : 7, fuseMax: type === "crate" ? 9 : 7, id: Math.random() * 1e6 | 0 });
    G.flash = 1;
    beep(240, .1, "sawtooth", .02, .7);
  }

  function update(dt) {
    G.flash = Math.max(0, G.flash - dt * 3);
    G.shake = Math.max(0, G.shake - dt * 40);
    G.bits = G.bits.filter(b => (b.age += dt) < b.life);
    G.bits.forEach(b => { b.vy += 700 * dt; b.x += b.vx * dt; b.y += b.vy * dt; });
    G.pops = G.pops.filter(p => (p.age += dt) < p.life);
    if (G.mode !== "play") return;

    G.time = Math.max(0, G.time - dt);
    const p = G.p, guy = GUYS[G.kind];
    p.stun = Math.max(0, p.stun - dt);
    const dir = p.stun ? 0 : (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (dir) p.face = dir;
    if (!p.stun) p.vx += (dir * guy.speed - p.vx) * Math.min(1, dt * 12);
    p.x += p.vx * dt;
    if (p.x < 118) { p.x = 118; p.vx = Math.max(0, p.vx); }
    if (p.x > 1240) { p.x = 1240; p.vx = Math.min(0, p.vx); }
    if (input.jump && p.on && !p.stun) { p.vy = -620; p.on = false; beep(300, .14, "square", .03, 2); }
    const gy = groundY(p.x);
    if (p.on) {
      p.y = gy;
    } else {
      p.vy += 1500 * dt;
      p.y += p.vy * dt;
      if (p.y >= gy) { p.y = gy; p.vy = 0; p.on = true; }
    }
    p.phase += Math.abs(p.vx) * dt * .035;

    G.spawn -= dt;
    G.crateIn -= dt;
    const waiting = G.items.filter(i => i.type === "bomb").length;
    if (G.spawn <= 0 && waiting < 8) { throwItem("bomb"); G.spawn = 1.5 - (1 - G.time / ROUND) * .4; }
    if (G.crateIn <= 0 && G.barrels < BARRELS) { throwItem("crate"); G.crateIn = 10; }

    const bodyX = p.x, bodyY = p.y - 64;
    G.items = G.items.filter(it => {
      // A bomb a barrel already blew loose this frame is scored and gone.
      if (it.gone) return false;
      const crate = it.type === "crate";
      if (it.flying) {
        it.vy += 900 * dt;
        it.x += it.vx * dt;
        it.y += it.vy * dt;
        const rest = groundY(it.x) - (crate ? 48 : 22);
        if (it.y >= rest && it.vy > 0) {
          it.y = rest;
          if (it.vy > 220) { it.vy *= -.32; it.vx *= .5; } else it.flying = false;
        }
      } else {
        it.fuse -= dt;
      }
      if (Math.hypot(it.x - bodyX, it.y - bodyY) < (crate ? 84 : 66)) {
        it.gone = true;
        if (crate) {
          G.barrels = Math.min(BARRELS, G.barrels + 1);
          G.pops.push({ x: it.x, y: it.y - 60, s: "+1 tunna", size: 40, col: RED, age: 0, life: .9 });
          beep(392, .25, "triangle", .1, 1.5);
        } else {
          gain(1, it.x, it.y);
        }
        if (crate && G.kind === "green") {
          burst(it.x, it.y, false);
          G.items.forEach(o => {
            if (!o.gone && o.type === "bomb" && Math.hypot(o.x - it.x, o.y - it.y) < 340) {
              gain(1, o.x, o.y);
              o.gone = true;
            }
          });
        }
        return false;
      }
      if (it.fuse <= 0) {
        if (crate) return false;
        if (G.kind === "brown") {
          G.pops.push({ x: it.x, y: it.y - 20, s: "pys", size: 34, col: PENCIL, age: 0, life: .8 });
          return false;
        }
        burst(it.x, it.y, false);
        if (Math.hypot(it.x - bodyX, it.y - bodyY) < 130) {
          G.time = Math.max(0, G.time - 3);
          p.stun = .55;
          p.vx = (bodyX > it.x ? 1 : -1) * 420;
          p.vy = -420;
          p.on = false;
          G.pops.push({ x: bodyX, y: bodyY - 70, s: "-3 sek", size: 42, col: RED, age: 0, life: 1 });
        }
        return false;
      }
      return true;
    }).filter(it => !it.gone);

    if (G.score >= GOAL && G.barrels >= BARRELS) finish(true);
    else if (G.time <= 0) finish(false);
  }

  function nameCell(i, x, y, maxW, h) {
    const n = G.names[i] || "";
    const size = Math.min(h, maxW / Math.max(1, n.length * .5));
    if (i === G.active) {
      const cell = i === 0 ? [[6, 3], [71, 3], [71, 50], [6, 50]] : i === 1 ? [[77, 3], [147, 3], [141, 50], [77, 50]] : i === 2 ? [[6, 56], [71, 56], [71, 90], [6, 90]] : [[77, 56], [141, 56], [138, 90], [77, 90]];
      hatch(ctx, cell, SPARK, 7, -.9, 2.4, .5);
    }
    text(ctx, n, x, y, size, INK, "center", i === 1 ? .08 : 0);
  }

  function draw() {
    const c = ctx;
    const boil = STILL ? 0 : Math.floor(G.t * 7);
    c.save();
    if (G.shake && !STILL) c.translate((Math.random() - .5) * G.shake, (Math.random() - .5) * G.shake);
    c.drawImage(sheets[boil % 3], 0, 0, W, H);

    const seed = id => { R = rng(boil * 977 + id); };

    seed(1);
    drawSun(c, G.t, G.flash);
    seed(2);
    nameCell(0, 38, 28, 58, 36);
    nameCell(1, 110, 30, 58, 32);
    nameCell(2, 38, 74, 58, 30);
    nameCell(3, 108, 74, 54, 30);
    seed(3);
    drawTimer(c, G.time / ROUND, G.t);
    if (G.blown) { seed(4); hatch(c, ring(RING.x, RING.y, RING.r + 10, RING.r + 10, 0, 0), RED, 5, .7, 3, .9); }

    seed(5);
    const hop = kind => (G.mode === "menu" && G.kind === kind && !STILL ? Math.abs(Math.sin(G.t * 4)) * 10 : 0);
    drawGuy(c, 70, 870 - hop("green"), "green", { scale: .92, wave: G.kind === "green" ? 18 : 6, face: .2 });
    seed(6);
    drawGuy(c, 212, 896 - hop("brown"), "brown", { scale: 1.08, wave: G.kind === "brown" ? 18 : 6, face: -.1 });
    if (G.mode === "menu") {
      seed(7);
      const sx = G.kind === "green" ? 70 : 212, sy = G.kind === "green" ? 880 : 906;
      sk(c, ring(sx, sy, 58, 9), { col: SPARK, w: 3, j: .8 });
    }

    seed(8);
    SLOTS.forEach((slot, i) => {
      if (i < G.barrels) hatch(c, slot.fill, RED, 3.6, -.3, 2.6, .9);
      slot.lines.forEach(line => sk(c, line, { w: 2.5, j: .5 }));
    });
    text(c, G.score + " av " + GOAL + " bomber", 590, 818, 34, INK, "left");
    text(c, G.barrels + " av " + BARRELS + " tunnor", 590, 860, 34, INK, "left");

    if (G.mode === "menu") {
      seed(10);
      drawBomb(c, 621, groundY(621) - 22, 23, 1, G.t);
      drawCrate(c, 760, groundY(760) - 48);
      drawGuy(c, 330, groundY(330), G.kind, { face: 1 });
    } else {
      G.items.forEach(it => {
        seed(100 + it.id);
        if (it.type === "crate") {
          if (it.fuse > 2 || Math.floor(G.t * 8) % 2) drawCrate(c, it.x, it.y);
        } else {
          drawBomb(c, it.x, it.y, 23, Math.max(0, it.fuse / it.fuseMax), G.t);
        }
      });
      seed(9);
      const p = G.p;
      const moving = Math.min(1, Math.abs(p.vx) / 200);
      drawGuy(c, p.x, p.y, G.kind, { face: p.face, phase: p.phase, moving, airborne: !p.on, stunned: !!p.stun });
    }

    G.bits.forEach((b, i) => {
      seed(500 + i);
      c.globalAlpha = 1 - b.age / b.life;
      sk(c, [[b.x - 6, b.y - 4], [b.x + 6, b.y + 4]], { col: b.col, w: 3, j: .5 });
      sk(c, [[b.x - 4, b.y + 6], [b.x + 4, b.y - 6]], { col: b.col, w: 3, j: .5 });
      c.globalAlpha = 1;
    });
    G.pops.forEach(p => {
      c.globalAlpha = 1 - (p.age / p.life) ** 3;
      text(c, p.s, Math.max(p.size * 1.4, p.x), p.y - p.age * 40, p.size, p.col);
      c.globalAlpha = 1;
    });
    c.restore();
  }

  let last = 0;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0);
    last = now;
    G.t += dt;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  function start() {
    const n = nameEl.value.trim().toUpperCase();
    if (!n) {
      nameEl.classList.add("miss");
      $("#hint").textContent = "Skriv ditt namn först.";
      nameEl.focus();
      return;
    }
    G.names[G.active] = n;
    nameEl.classList.remove("miss");
    $("#hint").textContent = "";
    wakeAudio();
    if (audio && audio.state === "suspended") audio.resume();
    reset();
    G.mode = "play";
    if (document.activeElement) document.activeElement.blur();
    syncUI();
  }

  $("#menu").addEventListener("submit", e => { e.preventDefault(); start(); });
  nameEl.addEventListener("input", () => {
    G.names[G.active] = nameEl.value.toUpperCase();
    if (nameEl.value.trim()) { nameEl.classList.remove("miss"); $("#hint").textContent = ""; }
    store.write({ names: G.names, active: G.active, kind: G.kind });
  });
  hits.forEach((b, i) => b.addEventListener("click", () => { G.active = i; syncUI(); nameEl.focus(); nameEl.select(); }));
  guyHits.forEach(b => b.addEventListener("click", () => { G.kind = b.dataset.kind; beep(440, .08); syncUI(); }));
  $("#again").addEventListener("click", start);
  $("#toMenu").addEventListener("click", () => { G.mode = "menu"; reset(); syncUI(); });
  $("#sound").addEventListener("click", e => {
    soundOn = !soundOn;
    e.currentTarget.textContent = "Ljud: " + (soundOn ? "på" : "av");
    e.currentTarget.setAttribute("aria-pressed", soundOn);
    e.currentTarget.blur();
  });

  const KEYS = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "jump", KeyW: "jump", Space: "jump" };
  addEventListener("keydown", e => {
    if (G.mode === "end" && e.code === "Enter" && G.t - G.endAt > .6) { start(); return; }
    if (G.mode !== "play" || !KEYS[e.code]) return;
    e.preventDefault();
    input[KEYS[e.code]] = true;
  });
  addEventListener("keyup", e => { if (KEYS[e.code]) input[KEYS[e.code]] = false; });
  addEventListener("blur", () => { input.left = input.right = input.jump = false; });

  document.querySelectorAll("#pad button").forEach(b => {
    const k = b.dataset.k;
    b.addEventListener("pointerdown", e => { e.preventDefault(); input[k] = true; });
    ["pointerup", "pointercancel", "pointerleave"].forEach(ev => b.addEventListener(ev, () => { input[k] = false; }));
    b.addEventListener("contextmenu", e => e.preventDefault());
  });

  const fitEl = $("#fit"), stage = $("#stage");
  function fit() {
    const w = fitEl.clientWidth, h = fitEl.clientHeight;
    const s = Math.min(w / W, h / H) * .94;
    stage.style.transform = "scale(" + s + ")";
    stage.style.left = (w - W * s) / 2 + "px";
    stage.style.top = (h - H * s) / 2 + "px";
  }
  new ResizeObserver(fit).observe(fitEl);
  fit();

  if (document.fonts && document.fonts.load) document.fonts.load('30px "Patrick Hand"');
  syncUI();
  reset();
  requestAnimationFrame(frame);
  // A handle for the tests to set up exact situations; absent in the real page.
  if (window.__bombjaktenTest) window.__bombjaktenTest = { G, update, groundY };
})();
