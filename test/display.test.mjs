import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeDisplay } from '../scripts/days.mjs';
import { createScene, seconds } from '../scripts/scene.mjs';

function ending(end) {
  return Array.from({ length: 365 }, (_, i) => ({
    date: new Date(Date.parse(end) - (364 - i) * 86400000).toISOString().slice(0, 10),
    count: i % 14,
  }));
}

test('Days occupy distinct cells and their rows start on Monday', () => {
  for (let day = 1; day <= 7; day++) {
    const rows = ending('2027-01-0' + day);
    const { data } = makeDisplay(rows);
    assert.equal(new Set(data.map((d) => d.col * 7 + d.r)).size, 365);
    for (const entry of data) {
      assert.ok(entry.col >= 0 && entry.col < 53);
      assert.equal(entry.r, (entry.date.getUTCDay() + 6) % 7);
    }
  }
});

test('Calendar months cross the year boundary, future slots stay empty', () => {
  for (const [end, months, sizes, filled] of [
    ['2027-01-01', [11, 0], [31, 31], [31, 1]],
    ['2028-02-29', [0, 1], [31, 29], [31, 29]],
    ['2028-03-01', [1, 2], [29, 31], [29, 1]],
    ['2027-03-07', [1, 2], [28, 31], [28, 7]],
    ['2026-12-25', [10, 11], [30, 31], [30, 25]],
  ]) {
    const { dials, data } = makeDisplay(ending(end));
    assert.deepEqual(
      dials.map((d) => d.month),
      months,
    );
    assert.deepEqual(
      dials.map((d) => d.length),
      sizes,
    );
    assert.deepEqual(
      dials.map((d) => d.entries.length),
      filled,
    );
    assert.deepEqual(
      dials.flatMap((d) => d.entries),
      data.slice(-filled[0] - filled[1]),
    );
  }
});

test('An interrupted calendar is rejected before rendering', () => {
  const rows = ending('2027-01-01');
  assert.throws(() => makeDisplay(rows.slice(1)), /365/);
  rows[22] = rows[21];
  assert.throws(() => makeDisplay(rows), /Invalid/);
});

test('The smoke moves and loops without changing the annual heatmap', () => {
  assert.equal(seconds, 12);
  const sample = createScene(ending('2027-01-01'));
  const read = (t) => Buffer.from(sample(t).data());
  const a = read(0),
    b = read(2);
  assert.notDeepEqual(a, b);
  assert.deepEqual(a, read(seconds));
  const heatmap = (t) => Buffer.from(sample(t).getContext('2d').getImageData(165, 40, 630, 130).data);
  assert.deepEqual(heatmap(0), heatmap(2));
});

test('Both filters retain a visible mist on the in-breath', () => {
  const sample = createScene(ending('2027-01-01').map((day) => ({ ...day, count: 0 })));
  function coverage(t) {
    const ctx = sample(t).getContext('2d');
    return [50, 825].map((x) => {
      const { data } = ctx.getImageData(x, 173, 85, 32);
      let lit = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i] > 115) lit++;
      return lit;
    });
  }
  const low = coverage(0);
  const high = coverage(seconds / 2);
  for (const side of [0, 1]) {
    assert.ok(low[side] > 300);
    assert.ok(high[side] > low[side] * 1.25);
  }
});
