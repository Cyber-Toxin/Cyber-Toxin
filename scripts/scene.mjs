import { createCanvas, Path2D } from '@napi-rs/canvas';
import { makeDisplay } from './days.mjs';

export const width = 960,
  height = 300,
  seconds = 8;
const { PI, sin, cos, min, max, round, floor, pow } = Math,
  tau = PI * 2;
const clamp = (x, a = 0, b = 1) => max(a, min(b, x));
const mix = (a, b, t) => a + (b - a) * t;
const monthNames = [
  'ЯНВАРЬ',
  'ФЕВРАЛЬ',
  'МАРТ',
  'АПРЕЛЬ',
  'МАЙ',
  'ИЮНЬ',
  'ИЮЛЬ',
  'АВГУСТ',
  'СЕНТЯБРЬ',
  'ОКТЯБРЬ',
  'НОЯБРЬ',
  'ДЕКАБРЬ',
];
const months = ['ЯНВ', 'ФЕВ', 'МАР', 'АПР', 'МАЙ', 'ИЮН', 'ИЮЛ', 'АВГ', 'СЕН', 'ОКТ', 'НОЯ', 'ДЕК'];
const ru = (n, a, b, c) =>
  n % 100 >= 11 && n % 100 <= 14 ? c : n % 10 === 1 ? a : n % 10 >= 2 && n % 10 <= 4 ? b : c;
const count = (n) => n + ' ' + ru(n, 'вклад', 'вклада', 'вкладов');
const colors = ['#382032', '#bb384c', '#d74330', '#ff7921', '#ffd051'];
const level = (n) => (!n ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : n <= 9 ? 3 : 4);

const sum = (days) => days.reduce((v, day) => v + day.n, 0);

// Draw static geometry once at 2x. Return a sampler for a seamless eight-second loop.
export function createScene(rows) {
  const { data, dials } = makeDisplay(rows);
  const total = sum(data),
    active = data.filter((d) => d.n).length;
  const W = width,
    H = height,
    S = W / 1000,
    D = 2;
  const R = W * 0.071,
    X = W * 0.087,
    ray = 21 * S;
  const chartY = ray + 49 * S,
    rowPitch = W * 0.01365;
  const filterY = chartY + 3 * rowPitch + 33 * S;
  const legendY = chartY + 6 * rowPitch + 23 * S,
    bedY = H - 64 * S;
  const pad = X + R + 15,
    step = (W - 2 * pad - 23) / 53,
    chartX = pad + 22 + step * 0.5;

  const base = createCanvas(W * D, H * D),
    bg = base.getContext('2d');
  const canvas = createCanvas(W * D, H * D),
    ctx = canvas.getContext('2d');
  const mist = createCanvas(W + 40, H + 30),
    fog = mist.getContext('2d');
  const frame = createCanvas(W, H),
    out = frame.getContext('2d');
  out.imageSmoothingQuality = 'high';
  let C = bg;
  const font = '"Liberation Mono",Consolas,monospace';
  function fill(p, col) {
    C.fillStyle = col;
    C.fill(p);
  }
  function line(p, col, width = 1) {
    C.strokeStyle = col;
    C.lineWidth = width;
    C.stroke(p);
  }
  function shape(a, col, stroke, width = 1) {
    const p = new Path2D();
    p.moveTo(a[0], a[1]);
    for (let i = 2; i < a.length; i += 2) p.lineTo(a[i], a[i + 1]);
    if (col) {
      p.closePath();
      fill(p, col);
    }
    if (stroke) line(p, stroke, width);
  }
  function grad(x1, y1, x2, y2, stops) {
    const g = C.createLinearGradient(x1, y1, x2, y2);
    stops.forEach(([f, c]) => g.addColorStop(f, c));
    return g;
  }
  function halo(x, y, w, h, col) {
    C.save();
    C.translate(x, y);
    C.scale(w, h);
    const g = C.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, col);
    g.addColorStop(1, '#00000000');
    C.fillStyle = g;
    C.fillRect(-1, -1, 2, 2);
    C.restore();
  }
  function disk(x, y, r, col, stroke, lw = 1) {
    const p = new Path2D();
    p.arc(x, y, r, 0, tau);
    if (col) fill(p, col);
    if (stroke) line(p, stroke, lw);
  }
  function bar(x, y, w, h, r, col) {
    const p = new Path2D();
    p.roundRect(x, y, w, h, r);
    fill(p, col);
  }
  function text(s, x, y, size, color, align = 'center', weight = 400, family = font) {
    C.font = weight + ' ' + size + 'px ' + family;
    C.textAlign = align;
    C.fillStyle = color;
    C.textBaseline = 'middle';
    C.fillText(s, x, y);
  }
  function housing() {
    C.fillStyle = grad(0, 0, 0, H, [
      [0, '#180f1b'],
      [0.46, '#0e0912'],
      [0.74, '#1c0c18'],
      [1, '#54162b'],
    ]);
    C.fillRect(0, 0, W, H);
    halo(W * 0.45, -H * 0.05, W * 0.6, H * 0.66, '#77344360');
    for (let side = 0; side < 2; side++) {
      C.save();
      if (side) {
        C.translate(W, 0);
        C.scale(-1, 1);
      }
      halo(0, H * 0.68, W * 0.26, H * 0.73, '#9b2b3788');
      const ox = X + R * 1.16,
        oy = 0;
      shape(
        [0, oy, ox * 0.8, oy, ox, oy + 30, ox, filterY + R * 0.75, ox * 0.32, H, 0, H],
        grad(0, oy, ox, filterY, [
          [0, '#421e30'],
          [0.36, '#261323'],
          [0.78, '#140c17'],
          [1, '#482032'],
        ]),
      );
      shape(
        [0, oy, ox * 0.5, oy, ox * 0.72, oy + 29, ox * 0.36, filterY - R * 0.77, 0, filterY - R * 0.47],
        '#180d19',
      );
      shape([0, oy, ox * 0.55, oy, ox * 0.43, oy + 6, ox * 0.27, oy + 6, 0, oy + ox * 0.33], '#7a3140');
      shape([0, oy, ox * 0.4, oy, ox * 0.33, oy + 3, ox * 0.26, oy + 3, 0, oy + ox * 0.29], '#f97624');
      shape(
        [
          0,
          oy + ox * 0.46,
          ox * 0.18,
          oy + ox * 0.25,
          ox * 0.09,
          filterY - R * 0.44,
          0,
          filterY - R * 0.05,
        ],
        '#37192b',
      );
      shape(
        [
          0,
          filterY - R * 0.25,
          X * 0.48,
          filterY - R * 0.95,
          X,
          filterY - R * 1.18,
          X + R * 0.62,
          filterY - R,
          ox,
          filterY - R * 0.28,
          ox + 0.2 * R,
          filterY + R * 0.65,
          ox,
          filterY + R * 0.76,
          0,
          H,
        ],
        '#150c16',
        '#491d2d',
        1,
      );
      for (let y = oy + 2; y < H; y += 4)
        for (let x = y % 8 > 3 ? 1 : 3; x < ox; x += 4) {
          let r = clamp(0.65 + 0.6 * sin(y / 31 + x / 42) - (x / ox) * 0.44, 0, 1.1);
          if (r > 0.1) disk(x, y, r, '#ba534327');
        }
      {
        for (let i = 0; i < 3; i++) {
          const u = X + R + 4 + i * 4;
          shape(
            [
              u,
              filterY + R * 0.38,
              u + 13,
              filterY + R * 0.67,
              u + 15,
              filterY + R * 0.67,
              u + 2,
              filterY + R * 0.38,
            ],
            i === 0 ? '#ab422c' : '#593042',
          );
        }
      }
      C.restore();
    }

    const x = X + R * 0.76,
      mid = W / 2,
      lens = 9 * S;
    halo(mid, ray + 6, W * 0.46, 30, '#ff520237');
    const edge = [
      x - 6,
      ray - 5,
      mid,
      ray + 1,
      W - x + 6,
      ray - 5,
      W - x - 18,
      ray + lens + 6,
      mid,
      ray + lens + 11,
      x + 18,
      ray + lens + 6,
    ];
    shape(edge, '#100911', '#733043', 1);
    const visor = [
      x,
      ray,
      mid,
      ray + 5,
      W - x,
      ray,
      W - x - 21,
      ray + lens + 1,
      mid,
      ray + lens + 6,
      x + 21,
      ray + lens + 1,
    ];
    C.save();
    C.shadowColor = '#ff5a14';
    C.shadowBlur = 10 * D;
    shape(
      visor,
      grad(x, 0, W - x, 0, [
        [0, '#fa4c15'],
        [0.2, '#ff9b0c'],
        [0.52, '#ffce36'],
        [0.8, '#ffae14'],
        [1, '#ff4c11'],
      ]),
    );
    C.restore();
    shape([x + 6, ray + 0.9, mid, ray + 6, W - x - 6, ray + 0.9], null, '#ffed7d', 1);
    for (let s = 0; s < 2; s++) {
      C.save();
      if (s) {
        C.translate(W, 0);
        C.scale(-1, 1);
      }
      for (let i = 0; i < 18; i++)
        for (let j = 0; j < 3; j++) {
          let r = 0.94 - i * 0.05;
          disk(x + 12 + i * 3.1 + j * 4, ray + 2.6 + j * 2.35 + i * 0.035, r, '#78221cb3');
        }
      C.restore();
    }
  }
  function slotPath(n) {
    let p = new Path2D();
    p.roundRect(n * 17 - 4, -23, 8, 46, 4);
    return p;
  }
  function direction() {
    const ink = '#09070e',
      graphite = '#55565b',
      r = 77.5;
    const p = new Path2D();
    p.arc(0, 0, r, -PI / 2 + 0.088, -PI / 2 + 0.845);
    C.save();
    C.lineCap = 'round';
    line(p, ink, 6.3);
    line(p, graphite, 3.4);
    C.save();
    C.rotate(0.836);
    shape([-3, -r - 6.1, 10, -r, -3, -r + 6.1], graphite, ink, 1.3);
    shape([-5, -r - 1.42, 2, -r - 1.42, 2, -r + 1.42, -5, -r + 1.42], graphite);
    C.restore();
    bar(-3.45, -85, 6.9, 22.2, 1.45, ink);
    bar(-1.9, -84, 3.8, 20.25, 1, graphite);
    bar(-0.92, -63.9, 1.84, 12.85, 0.65, graphite);
    C.restore();
  }
  function dial(side) {
    const { entries: arr, length: N, month } = dials[side];
    C.save();
    C.translate(side ? W - X : X, filterY);
    C.scale(R / 70, R / 70);
    const metal = grad(-36, -68, 37, 61, [
      [0, '#c45b33'],
      [0.095, '#52253b'],
      [0.24, '#1c111c'],
      [0.59, '#542238'],
      [0.7, '#250f1d'],
      [1, '#0e0811'],
    ]);
    disk(0, 2, 71, '#09060d', '#100710', 3);
    disk(0, 0, 69, metal, '#6f3449', 1.25);
    disk(0, 0, 65, '#110912', '#09060b', 1.8);
    for (let i = 0; i < N; i++) {
      C.save();
      C.rotate(((i + 0.5) * tau) / N);
      const v = arr[i];
      bar(-4.15, -62.2, 8.3, 10.6, 1.4, v ? colors[level(v.n)] : '#21151e');
      C.restore();
    }
    disk(0, 0, 48.6, metal, '#7d3443', 1.3);
    disk(0, 0, 43.2, '#0d0710', '#0d060a', 2);
    disk(0, 0, 40.5, '#190f19', '#572737', 1.15);
    C.save();
    C.rotate(side ? 0.275 : -0.275);
    for (let y = -39; y <= 39; y += 4)
      for (let x = -38 + ((y + 39) % 8 ? 2 : 0); x < 39; x += 4)
        if (x * x + y * y < 1490) disk(x, y, 1.39, '#07040b');
    for (let i = -1; i <= 1; i++) {
      bar(i * 17 - 5.8, -25, 11.6, 50, 5.8, '#08050b');
      C.save();
      C.shadowColor = '#ff5300';
      C.shadowBlur = 9 * D;
      fill(slotPath(i), '#fb5b0c');
      C.restore();
      bar(i * 17 - 3.25, -22.3, 6.5, 44.6, 3.2, '#ffac1d');
      bar(i * 17 - 1.6, -21, 3.2, 42, 1.6, '#ffe464');
    }
    C.restore();
    const p = new Path2D();
    p.arc(0, 0, 67.1, 3.57, 4.59);
    line(p, '#ff8624', 1.5);
    direction();
    C.restore();
    const x = side ? W - X : X;
    text(monthNames[month], x, 18 * S, 13 * S, '#e7b6ac', 'center', 600);
    text(sum(arr), x, 40 * S, 25 * S, '#ffbb4a', 'center', 800, '"Liberation Sans",Arial,sans-serif');
  }
  function cell(x, y, w, h, col) {
    C.save();
    C.translate(x, y);
    C.transform(1, 0, -0.115, 1, 0, 0);
    bar(-w * 0.5, -h * 0.5, w, h, min(w * 0.17, 1.4), col);
    C.restore();
  }
  function heat() {
    const fs = max(11, 12.4 * S),
      box = X + R + 9;
    const y = chartY - 23;
    const xEnd = W - box;
    const xBegin = chartX - step * 0.5 - 1.5;
    const panelY = legendY + 16;
    shape(
      [
        box - 1,
        y - 4,
        xEnd + 1,
        y - 4,
        xEnd + 7,
        y + 6,
        xEnd + 7,
        panelY - 9,
        xEnd - 7,
        panelY + 3,
        box + 7,
        panelY + 3,
        box - 7,
        panelY - 9,
        box - 7,
        y + 6,
      ],
      '#100b13',
      '#35192b',
      1,
    );
    const gap = clamp(step * 0.218, 1.1, 3),
      cw = step - gap,
      ch = rowPitch - clamp(rowPitch * 0.2, 1.6, 3);
    for (const { date, n, col, r } of data) {
      const x = chartX + step * col,
        y0 = chartY + r * rowPitch;
      if (date.getUTCDate() === 1)
        text(
          months[date.getUTCMonth()],
          min(x - step * 0.42, xEnd - 24),
          y + 5,
          fs,
          '#d7adab',
          'left',
          500,
        );
      cell(x, y0, cw, ch, colors[level(n)]);
    }
    for (let i = 0; i < 7; i += 2)
      text(['Пн', 'Ср', 'Пт', 'Вс'][i / 2], xBegin - 5, chartY + i * rowPitch, fs, '#ce9e9f', 'right');
    const diff = max(11, 12.6 * S);
    {
      text(count(total) + ' за год', box + 9, legendY, diff, '#ffebc9', 'left', 600);
      text(
        active + ' ' + ru(active, 'активный день', 'активных дня', 'активных дней'),
        W / 2,
        legendY,
        diff,
        '#d2a5a2',
      );
    }
    const spacing = clamp(step + 1, 11, 15),
      l0 = W - box - 4 * spacing - 54;
    text('0', l0 - 12, legendY, fs, '#d6b3ad', 'right');
    for (let i = 0; i < 5; i++) cell(l0 + spacing * i, legendY, spacing * 0.74, 8, colors[i]);
    text('10+', l0 + spacing * 4 + 10, legendY, fs, '#ffe4be', 'left');
  }
  function spline(points) {
    const p = new Path2D();
    p.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) {
      const a = points[max(0, i - 2)],
        b = points[i - 1],
        c = points[i],
        d = points[min(points.length - 1, i + 1)];
      p.bezierCurveTo(
        b[0] + (c[0] - a[0]) / 6,
        b[1] + (c[1] - a[1]) / 6,
        c[0] - (d[0] - b[0]) / 6,
        c[1] - (d[1] - b[1]) / 6,
        c[0],
        c[1],
      );
    }
    return p;
  }
  // The same crests travel down the slots during exhalation and return during
  // inhalation. Both filters follow one pressure cycle, with independent eddies.
  function plume(side, t) {
    const q = R / 70,
      exhaust = bedY - filterY,
      beat = (t * tau) / seconds,
      phase = beat * 2;
    const stroke = 0.5 - 0.5 * cos(phase),
      velocity = sin(phase);
    const a = side * 2.9,
      reach = 0.36 + 0.64 * stroke;
    C.save();
    if (side) {
      C.translate(W, 0);
      C.scale(-1, 1);
    }
    C.translate(X, filterY);
    C.globalAlpha = 0.55 + 0.35 * stroke;
    halo(0, 5, q * 55, q * 45, '#ff69006a');
    halo(12 * q, 46 * q, 38 * q, 49 * q, '#f344134a');
    C.globalAlpha = 1;
    function center(u, j) {
      const s = clamp(u),
        rip = sin(s * 10.4 - 8 * stroke + a) + 0.43 * sin(14 * s - 10 * stroke + a * 1.31 + beat);
      return [
        q *
          (16.35 * j * (1 - s * 0.42) +
            20 * s +
            85 * pow(s, 3.55) +
            s * (9.6 * rip + 5 * sin(beat - 3 * s) + 3 * sin(7 * s + j))),
        mix(q * (-6 - 4.6 * j), exhaust + 25 * q, s) + q * s * 3.1 * sin(8 * s - 6 * stroke + j + a),
      ];
    }
    function stream(j, dx, width, ink) {
      const l = [],
        r = [];
      for (let i = 0; i <= 36; i++) {
        const u = i / 36,
          s = u * reach,
          [x, y] = center(s, j);
        const k =
          q *
          (3.25 + s * 5 + s * s * 14.8) *
          (1 + 0.23 * sin(15 * s - 13 * stroke + j) * s + 0.08 * sin(21 * s - 18 * stroke + j)) *
          (1 - 0.98 * pow(u, 5));
        const bend = s * s * 0.86,
          off = dx + 0.18 * s * sin(17 * s - 15 * stroke + j);
        l.push([x + (off - width) * k, y - (off - width) * k * bend]);
        r.push([x + (off + width) * k, y - (off + width) * k * bend]);
      }
      const path = spline(l.concat(r.reverse()));
      path.closePath();
      fill(path, ink);
    }
    for (let j = 1; j >= -1; j--) {
      const end = (exhaust + 23 * q) * reach;
      const main = grad(0, -13 * q, 0, end, [
        [0, '#ffea5e05'],
        [0.14, '#ffcd3f99'],
        [0.27, '#ff811ece'],
        [0.4, '#ec4429'],
        [0.59, j === 0 ? '#a82740' : '#8c2343'],
        [0.78, '#9b2b39cd'],
        [1, '#bf422600'],
      ]);
      stream(j, 0, 1.14, main);
      stream(
        j,
        -0.41,
        0.27,
        grad(0, -5, 0, end, [
          [0, '#ffef8805'],
          [0.22, '#fff78aa6'],
          [0.41, '#ffa22b'],
          [0.67, '#f9583277'],
          [0.92, '#d33f3500'],
        ]),
      );
      stream(
        j,
        0.58,
        0.23,
        grad(0, 0, 0, end, [
          [0, '#ff841200'],
          [0.27, '#f6552a35'],
          [0.67, '#5e0e35a6'],
          [1, '#51112f00'],
        ]),
      );
      for (let i = 0; i < 4; i++) {
        const s = stroke * 0.87 - 0.19 * i + 0.025 * j;
        if (s <= 0) continue;
        const [x, y] = center(s, j),
          w = q * (2.5 + 7 * s);
        C.globalAlpha = clamp(s * 12) * clamp((reach - s) * 8) * (0.48 + 0.25 * Math.abs(velocity));
        halo(x - w * 0.25, y, w * 1.4, w * 2.4, s < 0.42 ? '#ffed80f0' : '#ff922cef');
      }
      C.globalAlpha = 1;
    }
    C.restore();
  }
  const swirl = new Path2D(
    'M-1.59 .63C-1.11 .44 -.89 .25 -.93 -.13C-.95 -.48 -.68 -.69 -.4 -.65C-.17 -1.17 .64 -1.09 .78 -.57C1.22 -.46 1.12 .09 1.58 .29C1.08 .88 .33 1.14 -.46 .82Q-1.08 .68 -1.59 .63Z',
  );
  const fold = new Path2D(
    'M-1.23 .45C-.98 .29 -.9 .15 -.93 -.13C-.95 -.48 -.68 -.69 -.4 -.65C-.17 -1.17 .64 -1.09 .78 -.57C.53 -.83 .16 -.81 .03 -.57C-.11 -.32 .13 -.16 .26 -.3C.36 -.41 .24 -.53 .15 -.47C.34 -.69 .63 -.35 .3 -.13C-.02 .04 -.34 -.1 -.46 .16C-.57 .38 -.97 .48 -1.23 .45Z',
  );
  const curl = new Path2D(
    'M-1.03 .26C-.8 .1 -.83 -.42 -.5 -.48C-.13 -.58 -.02 .04 .3 -.13C.08 .12 -.27 -.04 -.44 -.13C-.68 -.24 -.73 .17 -1.03 .26Z',
  );
  const lightEdge = new Path2D('M-.48 -.22C-.51 -1.05 .56 -1.28 .78 -.57C.45 -1.08 -.29 -.93 -.48 -.22Z');
  const groove = new Path2D(
    'M-.53 .24C-.19 -.28 .07 .15 .4 -.2C.63 -.44 .33 -.69 .15 -.47C.32 -.56 .46 -.34 .28 -.24C.12 -.16 -.08 -.34 .04 -.55C.25 -.96 .91 -.61 .67 -.13C.43 .32 -.14 -.1 -.53 .24Z',
  );
  const trace = new Path2D(
    'M-.89 -.11C-.85 -.57 -.44 -.65 -.35 -.46C-.48 -.52 -.7 -.42 -.89 -.11ZM.05 -.59C.29 -.93 .65 -.74 .8 -.45C.64 -.63 .33 -.8 .05 -.59Z',
  );
  const fold2 = new Path2D(
    'M-1.34 .46C-.84 .3 -1.02 -.14 -.85 -.4C-.72 -.64 -.58 -.64 -.4 -.65C-.17 -1.17 .64 -1.09 .78 -.57Q.97 -.52 1.09 -.24C.85 -.52 .61 -.4 .45 -.51C.17 -.72 -.07 -.57 -.2 -.27C-.49 .1 -.56 .41 -1.34 .46Z',
  );
  function billow(x, y, w, h, ang, k, flip, layer, opacity, twist) {
    C.save();
    C.translate(x, y);
    C.rotate(ang);
    C.scale(w * flip, h);
    C.globalAlpha = opacity;
    const pal =
      layer === 0
        ? ['#9e2a2a', '#f95f16', '#ff9e24', '#df4828', '#ffbd4c']
        : layer === 1
          ? ['#701b32', '#d53b21', '#ff7517', '#b42b26', '#ff952b']
          : ['#44142c', '#982239', '#e24a29', '#7f1a33', '#ed5728'];
    const p = grad(0, -0.92, 0, 0.91, [
      [0, pal[2]],
      [0.32, pal[1]],
      [0.9, pal[0]],
    ]);
    fill(swirl, p);
    C.save();
    C.clip(swirl);
    C.translate(k * 0.04, 0);
    C.rotate(k * 0.1);
    C.globalAlpha = opacity * 0.35;
    fill(
      twist ? fold : fold2,
      grad(0, -0.91, 0, 0.29, [
        [0, pal[2]],
        [0.96, pal[1]],
      ]),
    );
    C.globalAlpha = opacity * 0.17;
    fill(lightEdge, pal[4]);
    fill(twist ? groove : curl, pal[3]);
    fill(trace, pal[4]);
    C.restore();
    C.restore();
  }
  function drift(t, layer) {
    const s = S,
      ybase = bedY + s * [-1, 27, 64][layer],
      h = [36, 46, 53][layer] * s;
    const age = (t * tau) / 8;
    const top = [];
    for (let i = 0; i <= 100; i++) {
      const x = i * 0.01 * W,
        xx = min(x, W - x),
        ph = xx / (45 * s) + 0.85 * cos(age * 2);
      const y = ybase + h * (0.15 * cos(ph + layer) + 0.08 * cos(3 * ph + age) + 0.14 * sin(ph * 2 + 1.17));
      top.push([x, y]);
    }
    const path = spline(top);
    path.lineTo(W, H);
    path.lineTo(0, H);
    path.closePath();
    const main = [
      ['#dd471d', '#9d2c20'],
      ['#bb3424', '#73152a'],
      ['#9f2031', '#581329'],
    ][layer];
    fill(
      path,
      grad(0, ybase - 14 * s, 0, H + 5, [
        [0, main[0]],
        [1, main[1]],
      ]),
    );
    for (let side = 0; side < 2; side++) {
      C.save();
      if (side) {
        C.translate(W, 0);
        C.scale(-1, 1);
      }
      const spread = W * 0.55,
        qty = [12, 8, 8][layer];
      const group = Array.from({ length: qty }, (_, i) => ({
        id: i % 4,
        u: ((i + 4 * (0.5 - 0.5 * cos(age * 2)) * 0.41) / qty + side * 0.33 + layer * 0.14) % 1,
      })).sort((a, b) => a.u - b.u);
      for (const { id: i, u } of group) {
        const start = i * 1.68 + layer * 3.42 + side * 2.19 + u * 2.18;
        const x = -s * 51 + (spread + 68 * s) * u;
        const alpha = clamp((1 - u) * 7) * clamp(u * 11);
        const wind = age + start,
          sz = 1 + 0.21 * sin(start * 3.11) + 0.13 * sin(wind * 2);
        const amp = 0.84 + 0.18 * sin((0.015 * x) / s - age * 2 + layer + side);
        const w = s * [39, 52, 68][layer] * sz;
        const height = h * sz * amp * (0.95 + 0.19 * cos(start + 2.6)) * (0.98 + 0.1 * sin(wind));
        const gap = max(0, 1 - pow((x - X) / (R * 1.85), 2));
        const y = max(
          legendY + 24 + height,
          ybase + s * (sin(wind) * 7 + cos(start) * 7 + sin(2.23 * start + age) * 6),
          filterY + R + 7 * s + (height + 6 * s) * gap,
        );
        billow(
          x,
          y,
          w,
          height,
          -0.13 + 0.25 * sin(wind),
          cos(wind),
          i % 3 === 0 ? -1 : 1,
          layer,
          alpha,
          !!(i % 2),
        );
        if (i % 3 === 0)
          billow(
            x - w * 0.66,
            y - height * 0.14,
            w * 0.58,
            height * 0.7,
            0.34 * sin(wind),
            sin(wind),
            -1,
            layer,
            alpha * 0.93,
            i % 4 === 0,
          );
      }
      C.restore();
    }
  }
  function softLayer(t, index, s) {
    C = fog;
    C.setTransform(1, 0, 0, 1, 0, 0);
    C.clearRect(0, 0, mist.width, mist.height);
    C.translate(20, 0);
    drift(t, index);
    C.save();
    C.globalCompositeOperation = 'destination-out';
    for (const x of [X, W - X]) {
      const fade = C.createRadialGradient(x, filterY, R + 3 * s, x, filterY, R + 16 * s);
      fade.addColorStop(0, '#000');
      fade.addColorStop(1, '#0000');
      C.fillStyle = fade;
      C.fillRect(x - R - 17 * s, filterY, 2 * R + 34 * s, R + 18 * s);
    }
    C.restore();
    C = ctx;
    C.save();
    const start = floor(bedY - 78 * s);
    C.filter = 'blur(' + [1.12, 1.72, 3.15][index] * s * D + 'px)';
    C.drawImage(
      mist,
      0,
      start,
      mist.width,
      mist.height - start,
      -20,
      start,
      mist.width,
      mist.height - start,
    );
    C.restore();
  }
  function render(t) {
    if (!W) return;
    C = ctx;
    C.setTransform(1, 0, 0, 1, 0, 0);
    C.drawImage(base, 0, 0);
    C.setTransform(D, 0, 0, D, 0, 0);
    const s = S;
    halo(W * 0.5, H, W * 0.73, 124 * s, '#fc5112ac');
    softLayer(t, 0, s);
    plume(0, t);
    plume(1, t);
    softLayer(t, 1, s);
    softLayer(t, 2, s);
    C.fillStyle = grad(0, bedY - 17 * s, 0, H, [
      [0, '#45112800'],
      [0.68, '#5a132144'],
      [1, '#27092099'],
    ]);
    C.fillRect(0, bedY - 17 * s, W, H - bedY + 18 * s);
    for (let i = 0; i < 26; i++) {
      let k = i * 77.39,
        u = (t / 8 + i * 0.381966) % 1;
      const x = W * (0.5 + 0.51 * sin(k * 2)) + s * 11 * sin(5 * u + k),
        y = H - u * 77 * s;
      const alpha = sin(PI * u) * (0.4 + 0.33 * sin(k + (t * tau) / 4));
      C.globalAlpha = alpha;
      disk(x, y, 0.76 + 0.47 * cos(k), '#ffb341');
      C.globalAlpha = 1;
    }
  }

  bg.setTransform(D, 0, 0, D, 0, 0);
  housing();
  heat();
  dial(0);
  dial(1);
  return function sample(t) {
    render(((t % seconds) + seconds) % seconds);
    out.drawImage(canvas, 0, 0, W, H);
    return frame;
  };
}
