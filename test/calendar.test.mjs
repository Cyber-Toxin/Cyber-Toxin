import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getCalendar } from '../calendar.mjs';

const now = Date.parse('2024-12-29T22:15:00Z');
const rows = Array.from({ length: 365 }, (_, i) => ({
  date: new Date(now - (364 - i) * 86400000).toISOString().slice(0, 10),
  count: i === 20 ? 1234 : i % 4,
}));

function payload(arr) {
  const weeks = [];
  for (let i = 0; i < arr.length; i += 7) {
    weeks.push({
      contributionDays: arr.slice(i, i + 7).map(({ date, count }) => ({ date, contributionCount: count })),
    });
  }
  return { data: { user: { contributionsCollection: { contributionCalendar: { weeks } } } } };
}

test('GraphQL sends UTC range, retains zeroes and leap day and resolves dates in order', async (t) => {
  t.mock.method(Date, 'now', () => now);
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    assert.equal(url, 'https://api.github.com/graphql');
    assert.equal(opts.headers.Authorization, 'Bearer fixture');
    const body = JSON.parse(opts.body);
    assert.deepEqual(body.variables, {
      login: 'Cyber-Toxin',
      from: '2023-12-31T00:00:00.000Z',
      to: '2024-12-29T22:15:00.000Z',
    });
    return Response.json(payload([...rows].reverse()));
  });
  assert.deepEqual(await getCalendar('Cyber-Toxin', 'fixture'), rows);
});

test('HTML counts come from tooltip text, not the shade. Extra day outside range ignored', async (t) => {
  t.mock.method(Date, 'now', () => now);
  const all = [{ date: '2023-12-30', count: 0 }, ...rows];
  const cells = all.map(
    ({ date }, i) => '<td id="id' + i + '" data-date="' + date + '" data-level="4"></td>',
  );
  const tips = all.map(
    ({ count }, i) =>
      '<tool-tip for="id' +
      i +
      '">' +
      (count ? count.toLocaleString('en-US') : 'No') +
      ' contribution' +
      (count === 1 ? '' : 's') +
      ' on January 1st.</tool-tip>',
  );
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    assert.equal(url, 'https://github.com/users/Cyber-Toxin/contributions');
    assert.equal(opts.headers.Authorization, undefined);
    return new Response(cells.join('') + tips.reverse().join(''));
  });
  assert.deepEqual(await getCalendar('Cyber-Toxin'), rows);
});

test('Reject HTTP failures, GraphQL errors, missing, duplicate and invalid counts', async (t) => {
  t.mock.method(Date, 'now', () => now);
  const responses = [
    new Response('', { status: 403 }),
    Response.json({ errors: [{}], ...payload(rows) }),
    Response.json(payload(rows.slice(1))),
    Response.json(payload([...rows, rows[0]])),
    ...[-1, 0.5, null, '3'].map((count) =>
      Response.json(payload([{ ...rows[0], count }, ...rows.slice(1)])),
    ),
  ];
  t.mock.method(globalThis, 'fetch', async () => responses.shift());
  for (const error of [
    /HTTP 403/,
    /complete/,
    /missing/,
    /duplicate/,
    /Invalid/,
    /Invalid/,
    /Invalid/,
    /Invalid/,
  ]) {
    await assert.rejects(getCalendar('Cyber-Toxin', 'fixture'), error);
  }
  await assert.rejects(getCalendar('../wrong'), /username/);
});
