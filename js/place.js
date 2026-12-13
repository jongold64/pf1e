// Pick up where you left off (pure functions, no page code): for each character, the tab that was open and how far down
// the page was scrolled, so reopening the app (or switching back to that character) lands in the same place.

// Where the places are saved in the browser.
export const PLACE_KEY = 'pf1e-builder-place';

// The saved places, tidied: only characters still on the list (ids), only real tabs, a whole number of pixels.
// Returns { [id]: { tab, scroll } }. (Older saves marked play mode, which showed the Character tab: that tab, 'build'.)
export function tidyPlaces(saved, ids, tabs) {
  const out = {};
  if (!saved || typeof saved !== 'object') return out;
  for (const id of ids) {
    const p = saved[id];
    const tab = p?.play === true && tabs.includes('build') ? 'build' : p?.tab;
    if (!p || !tabs.includes(tab)) continue;
    out[id] = { tab, scroll: Number.isFinite(p.scroll) && p.scroll > 0 ? Math.round(p.scroll) : 0 };
  }
  return out;
}

// Where to open a character: { tab, scroll }, or null to use the usual start (the Character tab for a finished
// character). hashTab: a tab named in the address (a reload or a link), which wins over the saved tab; the saved
// scroll only counts when it's for that same tab.
export function placeToOpen(place, hashTab = '') {
  if (hashTab && (!place || place.tab !== hashTab)) return { tab: hashTab, scroll: 0 };
  return place || null;
}
