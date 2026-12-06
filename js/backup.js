// The backup reminder (pure functions, no page code): Safari can erase a website's saved data when the site hasn't been
// used for a while, and clearing the browser's history deletes it too, so a character changed since its last copy left
// the device (Export, Send, or Import from a file) gets a gentle note after two weeks, with Send, Export and Later.

// Where each character's last backup (and Later) is saved: { [id]: { at (ms), later (ms)? } }.
export const BACKUP_KEY = 'pf1e-builder-backups';
const DAY = 864e5;
// How long after the last copy the note shows, and how long Later hides it.
export const BACKUP_AFTER_DAYS = 14;
export const LATER_DAYS = 7;

// Saved backups, tidied: only characters still on the list, only real times.
export function tidyBackups(saved, ids) {
  const out = {};
  if (!saved || typeof saved !== 'object') return out;
  for (const id of ids) {
    const b = saved[id];
    if (!b || !Number.isFinite(b.at)) continue;
    out[id] = { at: b.at, ...(Number.isFinite(b.later) ? { later: b.later } : {}) };
  }
  return out;
}

// Whether to show the note: changed since the last copy (or never copied), the last copy (or, never copied, the day the
// character was made) at least two weeks back, and not put off with Later in the last week. changed and made: ms (made
// null when unknown counts as long ago); backup: { at, later? } or undefined.
export function needsBackup({ changed, made, backup, now }) {
  if (backup?.later && now - backup.later < LATER_DAYS * DAY) return false;
  const since = backup?.at ?? made ?? 0;
  if (backup && changed <= backup.at) return false;
  return now - since >= BACKUP_AFTER_DAYS * DAY;
}

// How long ago, in words: "3 days", "2 weeks", "4 months".
export function agoWords(ms) {
  const days = Math.floor(ms / DAY);
  const n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;
  if (days < 14) return n(Math.max(1, days), 'day');
  if (days < 60) return n(Math.floor(days / 7), 'week');
  return n(Math.floor(days / 30), 'month');
}
