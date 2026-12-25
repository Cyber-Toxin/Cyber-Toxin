import { createCanvas } from '@napi-rs/canvas';

const { sin, cos, floor, exp, abs, min, max, sqrt } = Math;
const clamp = (x) => max(0, min(1, x));
const fade = (x) => x * x * (3 - 2 * x);
const ramp = (a, b, x) => fade(clamp((x - a) / (b - a)));
const mix = (a, b, p) => a + (b - a) * p;

// Reuse a seeded field for the whole loop. Motion comes from transport,
// not from introducing a new pattern of random values on every frame.
function turbulence() {
  let seed = 89461;
  const table = Float32Array.from({ length: 65536 }, () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 1073741824 - 1;
  });
  return function noise(x, y) {
    const ix = floor(x),
      iy = floor(y);
    const u = fade(x - ix),
      v = fade(y - iy);
    const i = ix & 255,
      j = (ix + 1) & 255,
      k = (iy & 255) << 8,
      l = ((iy + 1) & 255) << 8;
    return mix(mix(table[k + i], table[k + j], u), mix(table[l + i], table[l + j], u), v);
  };
}

export function createVapour() {
  const scale = 1.5,
    width = 216 * scale,
    height = 152 * scale;
  const patch = createCanvas(width, height);
  const surface = patch.getContext('2d');
  const noise = turbulence();
  const field = new Float32Array(width * height);
  const pixels = surface.createImageData(width, height);

  return function vapour(ctx, side, phase) {
    const stroke = (1 - cos(phase)) * 0.5;
    const eddy = sin(phase);
    const offset = side * 98.35;
    const travel = stroke * 76;
    for (let j = 0; j < height; j++) {
      const y = j / scale - 16;
      const spread = ramp(5, 96, y);
      const core =
        0.1 * y + spread * (14 + 21 * stroke + eddy * 5) + 6 * sin(phase - y * 0.085 + side) * spread;
      const radius = 14 + spread * (15 + stroke * 16) + 4 * stroke;
      const down = (y - travel) / 22 + offset;
      const source = ramp(-10, 22, y) * (1 - ramp(75 + 21 * stroke, 124 + 13 * stroke, y));
      for (let i = 0; i < width; i++) {
        const index = j * width + i,
          x = i / scale - 76;
        const across = (x - core) / 20 + offset;
        const bend = noise(across * 0.86 + eddy * 0.41, down * 0.76 + 6.78);
        const roll = noise(across * 0.87 + 4.25, down * 0.82 + eddy * 0.56);
        const u = across + 0.92 * roll + 0.26 * noise(2.1 * across + 2, 1.8 * down - eddy);
        const v = down + 0.85 * bend + 0.29 * noise(across * 2 + eddy, down * 1.9 + 7);
        const f =
          noise(u, v) +
          0.45 * noise(1.98 * u + 3.46, 2.1 * v) +
          0.19 * noise(4.1 * u, 4.2 * v - 8) +
          0.065 * noise(8 * u - 26, 8.2 * v);
        const dx = (x - core + roll * (6 + 12 * spread)) / radius;
        const density = exp(-dx * dx * 0.94) * source;
        const wisps = clamp((density * (0.9 + 0.56 * f + 0.18 * bend) - 0.055) * 1.21);
        field[index] = wisps * (0.67 + 0.33 * stroke);
      }
    }

    // Light from the slots is scattered by each billow. Use a short
    // directional derivative of density for the glowing edges of the folds.
    for (let j = 0; j < height; j++) {
      const y = j / scale - 16;
      const heat = 1 - ramp(8, 94, y - 11 * stroke);
      for (let i = 0; i < width; i++) {
        const index = j * width + i,
          p = index * 4,
          d = field[index];
        const shade = field[max(0, j - 6) * width + min(width - 1, i + 3)];
        const rim = clamp(0.19 + 1.22 * (d - shade));
        const lit = clamp(0.69 * heat + 0.32 * d + 0.39 * rim);
        pixels.data[p] = min(255, 104 + 207 * lit);
        pixels.data[p + 1] = 20 + 127 * lit * lit + 55 * rim;
        pixels.data[p + 2] = 60 - 39 * lit + 33 * rim;
        pixels.data[p + 3] = 255 * clamp(0.88 * d + rim * d * 0.2);
      }
    }
    surface.putImageData(pixels, 0, 0);
    ctx.drawImage(patch, -76, -16, width / scale, height / scale);
  };
}
