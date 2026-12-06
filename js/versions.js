// Saved versions (pure functions, no page code): each character keeps a copy of itself as it was at the end of each day
// it was changed (taken just before the first change on a later day), the last 14 of them, so an older version can be
// restored: a level-up gone wrong, a mistake found days later. Portraits aren't copied (they stay as they are).

// How many copies each character keeps, and where they're saved.
export const VERSIONS_KEEP = 14;
export const versionsKey = id => `pf1e-builder-versions:${id}`;

// A day as "2026-12-06", on this device's calendar.
export function dayOf(t) {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// The saved copies, tidied: { day, at (ms), note?, data } with a character in data, newest first, at most 14 (plus).
export function tidyVersions(saved) {
  return (Array.isArray(saved) ? saved : [])
    .filter(v => v && typeof v.day === 'string' && Number.isFinite(v.at) && v.data && typeof v.data === 'object')
    .map(v => ({ day: v.day, at: v.at, ...(typeof v.note === 'string' && v.note ? { note: v.note.slice(0, 60) } : {}), data: v.data }))
    .sort((a, b) => b.at - a.at)
    .slice(0, VERSIONS_KEEP);
}

// The copies with one more: a day's copy replaces an earlier one of that day (one with a note, such as "Before
// restoring", is kept beside it); the oldest go past 14.
export function addVersion(list, v) {
  const rest = v.note ? list : list.filter(x => x.day !== v.day || x.note);
  return tidyVersions([{ ...v, data: withoutPortrait(v.data) }, ...rest]);
}

// A character without its portrait (a picture is large, and stays as it is when a version is restored).
export function withoutPortrait(data) {
  const { portrait: _, ...rest } = data || {};
  return rest;
}

// How a copy's day reads: "Today", "Yesterday", or "Saturday, Dec 5".
export function versionDay(day, now = Date.now()) {
  const today = dayOf(now);
  const yesterday = dayOf(new Date(now).setDate(new Date(now).getDate() - 1));
  if (day === today) return 'Today';
  if (day === yesterday) return 'Yesterday';
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
}
