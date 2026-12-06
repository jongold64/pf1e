// Text size (pure functions, no page code): A− and A+ step the size of all the app's text, kept on this device (the
// page's styles size text relative to the page's base size, so changing that one number changes it all).

// Where the size is saved, and the steps (1 = normal).
export const TEXT_KEY = 'pf1e-builder-text';
export const TEXT_SIZES = [0.85, 1, 1.15, 1.3, 1.5];

// A saved size, made one of the steps (normal when it isn't).
export const tidyTextSize = v => (TEXT_SIZES.includes(Number(v)) ? Number(v) : 1);

// One step smaller (dir -1) or bigger (dir 1), staying within the steps.
export function stepTextSize(size, dir) {
  const i = TEXT_SIZES.indexOf(tidyTextSize(size));
  return TEXT_SIZES[Math.max(0, Math.min(TEXT_SIZES.length - 1, i + dir))];
}
