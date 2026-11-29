// Selection wheels: a short list that scrolls and stops with one value in the middle band (like a phone's date picker).
// wheelHtml draws one; startWheels scrolls each to its value and reports the value it stops on.

const ROW = 40; // px: each value's height (css .wheel li)

// key: what the wheel sets ('heightFt'); values: [[value, label]]; current: the chosen value.
export function wheelHtml(key, label, values, current) {
  return `<div class="wheel-wrap"><span class="wheel-label">${label}</span>
    <div class="wheel" data-wheel="${key}" data-value="${current ?? ''}" tabindex="0" role="listbox" aria-label="${label}">
      <ul>${values.map(([v, l]) => `<li data-v="${v}" role="option"${String(v) === String(current) ? ' aria-selected="true"' : ''}>${l}</li>`).join('')}</ul>
    </div></div>`;
}

// Scrolls each wheel in box back to its value (after the box moved: moving it resets its scroll to the top).
export function syncWheels(box) {
  for (const w of box.querySelectorAll('[data-wheel]')) {
    const items = [...w.querySelectorAll('li')];
    w.scrollTop = Math.max(0, items.findIndex(li => li.dataset.v === w.dataset.value)) * ROW;
  }
}

// How long after a touch, a mouse wheel turn or a key a scroll still counts as the person's (a flick keeps turning).
const USER_MS = 4000;

// Scrolls every wheel in box to its value; onPick(key, value) when the person turns one to another value. Arrow keys
// move one row. A scroll nobody made (the card moved into a popup and its wheels jumped to the top) changes nothing:
// the wheel goes back to its value.
export function startWheels(box, onPick) {
  for (const w of box.querySelectorAll('[data-wheel]')) {
    const items = [...w.querySelectorAll('li')];
    const at = Math.max(0, items.findIndex(li => li.dataset.v === w.dataset.value));
    w.scrollTop = at * ROW;
    let timer = null;
    let lastUser = 0;
    const mark = () => { lastUser = Date.now(); };
    for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'wheel', 'keydown']) w.addEventListener(ev, mark, { passive: true });
    const settle = () => {
      if (Date.now() - lastUser > USER_MS) {
        w.scrollTop = Math.max(0, items.findIndex(li => li.dataset.v === w.dataset.value)) * ROW;
        return;
      }
      const i = Math.min(items.length - 1, Math.max(0, Math.round(w.scrollTop / ROW)));
      items.forEach((li, j) => li.toggleAttribute('aria-selected', j === i));
      if (items[i] && items[i].dataset.v !== w.dataset.value) { w.dataset.value = items[i].dataset.v; onPick(w.dataset.wheel, items[i].dataset.v); }
    };
    w.addEventListener('scroll', () => { clearTimeout(timer); timer = setTimeout(settle, 180); }, { passive: true });
    w.addEventListener('click', e => { const li = e.target.closest('li'); if (li) { mark(); w.scrollTo({ top: items.indexOf(li) * ROW, behavior: 'smooth' }); } });
    w.addEventListener('keydown', e => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      w.scrollBy({ top: e.key === 'ArrowDown' ? ROW : -ROW, behavior: 'smooth' });
    });
  }
}
