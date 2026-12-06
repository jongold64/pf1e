// The update-ready banner: when a new version of the app is put on the site, a note says so with Reload, so nobody has
// to remember to reload. The site stamps its files when they change (GitHub Pages: every file, with the time of the
// update), so the app notes the page's stamp when it opens and asks again now and then: when the app comes back on
// screen, every few minutes while it's open, and when the internet comes back. Offline, nothing is asked.

// How often to ask while the app stays open (milliseconds).
const EVERY = 5 * 60 * 1000;

// The stamp from a response's headers: when it was last changed, else its tag; '' when neither.
export const stampOf = headers => headers.get('last-modified') || headers.get('etag') || '';

// Whether the site has changed since the app opened (both stamps known and different).
export const isNewer = (start, now) => !!start && !!now && start !== now;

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
    if (isNewer(start, now)) { shown = true; show(); }
  };
  setInterval(check, EVERY);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  addEventListener('online', check);
}
