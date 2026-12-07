// Press-and-hold help: on a touch screen, holding a finger on a button (or anything with an explanation for the mouse,
// its tooltip) shows that explanation in a small bubble, since there's no mouse to point with. Pure helpers; app.js
// listens for the touches and draws the bubble.

export const HOLD_MS = 500;      // how long a finger must stay down
export const HOLD_SLOP = 10;     // how far (CSS pixels) it may wander and still count as holding

// What the bubble says for an element: its tooltip (or its spoken label, aria-label, when that's the tooltip and more:
// "Details" → "Details: Str"); else the spoken label when it says more than the words on it (an icon-only button);
// else nothing.
export function holdText({ title, ariaLabel, text } = {}) {
  const t = String(title || '').trim();
  const label = String(ariaLabel || '').trim();
  if (t) return label.length > t.length && label.toLowerCase().includes(t.toLowerCase()) ? label : t;
  const shown = String(text || '').replace(/\s+/g, ' ').trim();
  return label && label.toLowerCase() !== shown.toLowerCase() ? label : '';
}

// Where the bubble goes: above the element when there's room, else below it; kept inside the screen with a margin.
// rect: the element's box; tip: { width, height }; view: { width, height }. Returns { left, top, below }.
export function tipPlace(rect, tip, view, gap = 8, margin = 8) {
  const below = rect.top - gap - tip.height < margin;
  const top = below ? Math.min(rect.bottom + gap, view.height - tip.height - margin) : rect.top - gap - tip.height;
  const center = rect.left + rect.width / 2 - tip.width / 2;
  const left = Math.max(margin, Math.min(center, view.width - tip.width - margin));
  return { left: Math.round(left), top: Math.round(Math.max(margin, top)), below };
}
