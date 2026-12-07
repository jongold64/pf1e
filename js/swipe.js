// Swipe between tabs: a quick sideways finger stroke goes to the next tab (swipe left) or the one before (swipe
// right), in the order of the tab bar. Pure checks; app.js listens for the touches.

// How far (in CSS pixels) and how fast a stroke must go to count, and how much more sideways than up-and-down.
export const SWIPE_MIN = 70;
export const SWIPE_MAX_MS = 700;
export const SWIPE_SLANT = 2;

// 1 for a swipe to the left (the next tab), -1 for one to the right (the tab before), 0 for anything else: too short,
// too slow, or more of a scroll up or down.
export function swipeDir({ dx, dy, ms }) {
  if (!(Math.abs(dx) >= SWIPE_MIN) || !(ms <= SWIPE_MAX_MS)) return 0;
  if (Math.abs(dx) < SWIPE_SLANT * Math.abs(dy)) return 0;
  return dx < 0 ? 1 : -1;
}

// The tab beside `current` in `order` (the tabs shown, left to right), or null at either end (no wrapping round) or
// when the current tab isn't in the bar (the Guide).
export function tabBeside(order, current, dir) {
  const i = order.indexOf(current);
  if (i < 0 || !dir) return null;
  return order[i + dir] ?? null;
}
