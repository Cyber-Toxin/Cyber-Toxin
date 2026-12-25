import { pathToFileURL } from 'node:url';

const DAY = 86_400_000;
const iso = (ms) => new Date(ms).toISOString();

async function request(url, options) {
  const response = await fetch(url, {
    ...options,
    redirect: 'error',
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error('GitHub calendar HTTP ' + response.status);
  return response;
}

async function graphql(login, token, from, to) {
  const query = `
    query Calendar($login: String!, $from: DateTime!, $to: DateTime!) {
      user(login: $login) {
        contributionsCollection(from: $from, to: $to) {
          contributionCalendar {
            weeks { contributionDays { date contributionCount } }
          }
        }
      }
    }`;
  const response = await request('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
      'User-Agent': 'github-profile-calendar',
    },
    body: JSON.stringify({ query, variables: { login, from: iso(from), to: iso(to) } }),
  });
  const { data, errors } = await response.json();
  const calendar = data?.user?.contributionsCollection?.contributionCalendar;
  if (errors?.length || !calendar?.weeks) throw new Error('GitHub did not return a complete calendar');
  return calendar.weeks.flatMap((week) =>
    week.contributionDays.map((day) => ({
      date: day.date,
      count: day.contributionCount,
    })),
  );
}

// For previews and fallback, GitHub exposes counts in the English
// tooltips. A cell's data-level is a relative shade and is not a count.
async function publicCalendar(login) {
  const response = await request('https://github.com/users/' + login + '/contributions', {
    headers: { 'Accept-Language': 'en-US', Accept: 'text/html' },
  });
  const html = await response.text();
  const labels = new Map();
  for (const [, attrs, text] of html.matchAll(/<tool-tip\b([^>]*)>([^<]*)<\/tool-tip>/gi)) {
    const ref = attrs.match(/\sfor="([^"]+)"/)?.[1];
    if (ref) labels.set(ref, text.trim());
  }
  const days = [];
  for (const [td] of html.matchAll(/<td\b[^>]*\sdata-date="[^"]+"[^>]*>/gi)) {
    const date = td.match(/\sdata-date="([^"]+)"/)[1];
    const id = td.match(/\sid="([^"]+)"/)?.[1];
    const value = labels.get(id)?.match(/^(No|\d+|\d{1,3}(?:,\d{3})+) contributions? on /)?.[1];
    if (!value) throw new Error('Missing contribution count on ' + date);
    days.push({ date, count: value === 'No' ? 0 : Number(value.replaceAll(',', '')) });
  }
  return days;
}

/** Return 365 consecutive UTC days, ending today. Missing data must never look like a quiet day. */
export async function getCalendar(login, token, now = Date.now()) {
  if (!/^[a-z0-9][a-z0-9-]{0,38}$/i.test(login)) throw new Error('Invalid GitHub username');
  const start = Math.floor(now / DAY) * DAY - 364 * DAY;
  const rows = token ? await graphql(login, token, start, now) : await publicCalendar(login);
  const counts = new Map();
  for (const { date, count } of rows) {
    if (counts.has(date) || !Number.isSafeInteger(count) || count < 0) {
      throw new Error('Invalid or duplicate contribution count on ' + date);
    }
    counts.set(date, count);
  }
  return Array.from({ length: 365 }, (_, i) => {
    const date = iso(start + i * DAY).slice(0, 10);
    if (!counts.has(date)) throw new Error('Incomplete GitHub calendar, missing ' + date);
    return { date, count: counts.get(date) };
  });
}

// Keep stdout strictly JSON. Pin both requests to the same calendar window
// even if a failed API request straddles midnight UTC.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const token = process.env.GITHUB_TOKEN;
  const now = Date.now();
  let calendar;
  try {
    calendar = await getCalendar('Cyber-Toxin', token, now);
  } catch (error) {
    if (!token) throw error;
    console.error(
      '::warning::GitHub GraphQL calendar unavailable or incomplete. Trying the public contribution calendar.',
    );
    calendar = await getCalendar('Cyber-Toxin', undefined, now);
  }
  process.stdout.write(JSON.stringify(calendar) + '\n');
}
