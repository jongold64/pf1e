// Check boxes for consumables on the Character tab (pure functions, no page code): a box for each potion, scroll,
// alchemical item or piece of ammunition (a wand: each charge), checked as they're used. Using one takes it off what's
// left and counts it as used, so its box stays checked; unchecking a box puts it back.

// More boxes than this and the popup shows the count with Use instead.
export const MAX_BOXES = 200;

// Box n (1 = the first) checked (on) or unchecked: on means n are used, off means n - 1 are. left: how many are left;
// used: how many boxes are checked now. Returns the new left and used, and delta: how many more are used (less if negative).
export function tickUsed(left, used, n, on) {
  const want = on ? n : n - 1;
  const delta = Math.max(-used, Math.min(left, want - used));
  return { left: left - delta, used: used + delta, delta };
}

// The boxes split into groups the way they're sold (20 arrows to a quiver, 10 bolts...), or rows of 10 when there's no
// such size: 45 arrows -> [20, 20, 5].
export function boxGroups(total, per = 10) {
  const size = Number.isInteger(per) && per > 1 ? per : 10;
  const out = [];
  for (let left = total; left > 0; left -= size) out.push(Math.min(size, left));
  return out;
}
