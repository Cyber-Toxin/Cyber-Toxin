import { execFileSync } from 'node:child_process';
import { readFileSync, mkdtempSync, writeFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { getCalendar } from '../calendar.mjs';
import { createScene, width, height, seconds } from './scene.mjs';

const rows = process.argv[2]
  ? JSON.parse(readFileSync(process.argv[2], 'utf8'))
  : await getCalendar('Cyber-Toxin');
const sample = createScene(rows);
const output = resolve('activity.gif');
const dir = mkdtempSync(join(tmpdir(), 'visor-'));
const fps = 20,
  origin = 1.65;
const scale = 'scale=864:270:flags=lanczos';
const input = [
  '-framerate',
  String(fps),
  '-video_size',
  width + 'x' + height,
  '-pixel_format',
  'rgba',
  '-f',
  'rawvideo',
  '-i',
  'frames.rgba',
];

function ffmpeg(...args) {
  execFileSync(process.env.FFMPEG_PATH || 'ffmpeg', ['-v', 'error', '-nostdin', '-y', ...input, ...args], {
    cwd: dir,
    timeout: 120_000,
    stdio: 'inherit',
  });
}

try {
  const first = Buffer.from(sample(origin).data());
  if (!first.equals(sample(origin + seconds).data())) throw new Error('Loop mismatch');
  for (let i = 0; i < seconds * fps; i++) {
    const raw = sample(origin + i / fps).data();
    if (raw.length !== width * height * 4) throw new Error('Unexpected image dimensions');
    writeFileSync(join(dir, 'frames.rgba'), raw, { flag: 'a' });
  }
  // One palette for the entire loop keeps the heatmap stable as the smoke moves.
  ffmpeg('-vf', scale + ',palettegen=max_colors=224:stats_mode=full', '-frames:v', '1', 'palette.png');
  ffmpeg(
    '-i',
    'palette.png',
    '-filter_complex',
    '[0:v]' + scale + '[v];[v][1:v]paletteuse=dither=none:diff_mode=rectangle',
    '-loop',
    '0',
    output,
  );
  console.log(
    rows[0].date,
    'to',
    rows.at(-1).date,
    '·',
    rows.reduce((a, b) => a + b.count, 0),
    'contributions ·',
    seconds * fps,
    'frames ·',
    statSync(output).size,
    'bytes',
  );
} finally {
  rmSync(dir, { recursive: true, force: true });
}
