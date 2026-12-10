// The update-ready banner: when a new version of the app is put on the site, a note says so with Reload, so nobody has
// to remember to reload. The site stamps its files when they change (GitHub Pages: every file, with the time of the
// update), so the app notes the page's stamp when it opens and asks again now and then: when the app comes back on
// screen, every few minutes while it's open, and when the internet comes back. Offline, nothing is asked.

// How often to ask while the app stays open (milliseconds).
const EVERY = 5 * 60 * 1000;

// The app version shown in the Guide: when the running copy of the page was put on the site, from
// document.lastModified ("12/10/2026 13:01:20", local time), as "Dec 10, 2026, 1:01 pm". A page sent without that
// stamp gets the time it was opened instead, so a time within 2 seconds of openedAt (ms) means unknown: ''.
export function versionText(lastModified, openedAt) {
  const t = Date.parse(lastModified);
  if (Number.isNaN(t) || Math.abs(t - openedAt) < 2000) return '';
  const d = new Date(t);
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase();
  return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}, ${time}`;
}

// The stamp from a response's headers: when it was last changed, else its tag; '' when neither.
export const stampOf = headers => headers.get('last-modified') || headers.get('etag') || '';

// Whether the site has changed since the app opened: both stamps known, and the new one later in time (the site is
// served from many servers, and for a few minutes after an update some still hand out the old copy: an older or equal
// time isn't an update). Tags (no time) just have to differ.
export function isNewer(start, now) {
  if (!start || !now) return false;
  const a = Date.parse(start), b = Date.parse(now);
  return Number.isNaN(a) || Number.isNaN(b) ? start !== now : b > a;
}

// How long to wait before asking a second time, to be sure a newer stamp wasn't one server's passing answer.
const CONFIRM = 60 * 1000;

// Asks the site for the page's stamp, past every saved copy; '' when it can't be reached.
async function stampNow() {
  try {
    const res = await fetch('./', { method: 'HEAD', cache: 'no-store' });
    return res.ok ? stampOf(res.headers) : '';
  } catch {
    return '';
  }
}

// Starts watching; show() is called once, the first time a newer version is found.
export async function watchForUpdates(show) {
  let start = await stampNow();
  let shown = false;
  const check = async () => {
    if (shown || document.hidden || !navigator.onLine) return;
    const now = await stampNow();
    if (!start) { start = now; return; }  // (opened offline: the first stamp found counts as the opening one)
    if (!isNewer(start, now)) return;
    // Seen newer once: ask again a minute later, and show the note only if the site still says so.
    shown = true;
    setTimeout(async () => {
      if (isNewer(start, await stampNow())) show();
      else shown = false;
    }, CONFIRM);
  };
  setInterval(check, EVERY);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  addEventListener('online', check);
}
