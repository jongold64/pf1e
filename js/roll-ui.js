// The Roll buttons: any element with data-roll (a JSON spec for rollSpec in dice.js) rolls when clicked, and the
// result shows in a panel at the bottom of the screen that keeps the last few rolls. The roll history keeps the last
// 20 on this device (with when and who rolled), saved so it's still there after a reload; Rolls shows it.
import { esc } from './dom.js';
import { rollSpec } from './dice.js';

// How many rolls the history keeps, and how many the panel lists under Earlier rolls.
export const ROLLS_KEPT = 20;
const PANEL_EARLIER = 5;
const ROLLS_KEY = 'pf1e-builder-rolls';
// Saved rolls, tidied (newest first): { title, lines (strings), at (ms), who, spec? }.
export function tidyRolls(saved) {
  return (Array.isArray(saved) ? saved : [])
    .filter(r => r && typeof r.title === 'string' && Array.isArray(r.lines) && Number.isFinite(r.at))
    .map(r => ({ title: r.title.slice(0, 120), lines: r.lines.filter(l => typeof l === 'string').slice(0, 40), at: r.at,
      who: typeof r.who === 'string' ? r.who.slice(0, 60) : '', ...(r.spec && typeof r.spec === 'object' ? { spec: r.spec } : {}) }))
    .slice(0, ROLLS_KEPT);
}
// When a roll was made, short: "2:05 pm" today, "Yesterday 9:40 pm", or "Dec 3, 8:15 pm".
export function rollWhen(at, now = Date.now()) {
  const d = new Date(at), today = new Date(now);
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase();
  const day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((day(today) - day(d)) / 864e5);
  if (days === 0) return time;
  if (days === 1) return `Yesterday ${time}`;
  return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${time}`;
}
let history = [];
try { history = tidyRolls(JSON.parse(localStorage.getItem(ROLLS_KEY))); } catch { history = []; }
const saveRolls = () => { try { localStorage.setItem(ROLLS_KEY, JSON.stringify(history)); } catch { /* not saved */ } };
// Who is rolling (the open character's name), set by the page.
let who = () => '';
export function setRollWho(f) {
  who = f;
}
// The roll history, newest first, and clearing it.
export const rollHistory = () => history;
export function clearRolls() {
  history = [];
  saveRolls();
}
// One roll's lines as a list (the panel's look).
export const rollLinesHtml = r => `<ul class="roll-lines">${r.lines.map(line).join('') || '<li>Nothing to roll.</li>'}</ul>`;
// House rule options that change how rolls are made ({ maxHealing, autoCrit }).
let options = {};
export function setRollOptions(o) {
  options = o;
}

// The attribute value for a Roll button: data-roll="${rollAttr(spec)}".
export function rollAttr(spec) {
  return esc(JSON.stringify(spec));
}

// A small 20-sided die: the Roll buttons' picture (alone for a plain Roll, before the words for "Roll damage" and the like).
export const D20 = `<svg class="d20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5 21.6 7v10L12 22.5 2.4 17V7z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 1.5 7 9.5h10zM7 9.5 2.4 17M17 9.5l4.6 7.5M7 9.5l5 9 5-9M12 18.5v4" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/></svg>`;

export function rollButton(spec, label = 'Roll') {
  const plain = !label || label === 'Roll';
  return `<button type="button" class="roll-button${plain ? ' roll-icon' : ''}" data-roll="${rollAttr(spec)}" title="${esc(plain ? `Roll: ${spec.title}` : label)}" aria-label="${esc(`${label || 'Roll'}: ${spec.title}`)}">${D20}${plain ? '' : ` ${esc(label)}`}</button>`;
}

// One rolled line; a line starting with a tab (an attack's damage, confirmation roll) sits indented under the attack,
// and one starting with "!" (after the tab, if any) is critical damage, highlighted.
const line = l => {
  const under = l.startsWith('	');
  const t = under ? l.slice(1) : l;
  const crit = t.startsWith('!');
  // A total over several rolls (magic missile) is bold.
  const total = /^(?:[^:]*: )?Total /.test(crit ? t.slice(1) : t);
  const cls = [under ? 'roll-under' : '', crit ? 'roll-crit' : '', total ? 'roll-total' : ''].filter(Boolean).join(' ');
  return `<li${cls ? ` class="${cls}"` : ''}>${esc(crit ? t.slice(1) : t)}</li>`;
};

function render(panel) {
  const [latest, ...older] = history;
  panel.hidden = !latest;
  if (!latest) return;
  // Rolled from inside a popup window: show the result in that window (on top), not behind it; otherwise on the page.
  const host = [...document.querySelectorAll('dialog[open]')].at(-1) || document.body;
  if (panel.parentElement !== host) host.append(panel);
  // Roll again: the same roll once more (it becomes the latest; this one moves to Earlier rolls).
  panel.innerHTML = `<div class="roll-head"><b>${esc(latest.title)}</b>
      <span class="roll-head-buttons">${latest.spec ? rollButton(latest.spec, 'Roll again') : ''}<button type="button" data-roll-close>Close</button></span></div>
    <ul class="roll-lines">${latest.lines.map(line).join('') || '<li>Nothing to roll.</li>'}</ul>
    ${older.length ? `<details class="roll-older"><summary>Earlier rolls</summary>${older.slice(0, PANEL_EARLIER).map(r =>
      `<div class="roll-earlier"><b>${esc(r.title)}</b><ul class="roll-lines">${r.lines.map(line).join('')}</ul></div>`).join('')}</details>` : ''}`;
}

export function initRolls() {
  const panel = document.createElement('div');
  panel.id = 'roll-panel';
  panel.className = 'roll-panel';
  panel.setAttribute('role', 'status');
  panel.setAttribute('aria-live', 'polite');
  panel.hidden = true;
  document.body.append(panel);
  document.addEventListener('click', e => {
    const btn = e.target.closest?.('[data-roll]');
    if (btn) {
      e.preventDefault();
      const spec = JSON.parse(btn.dataset.roll);
      history.unshift({ ...rollSpec(spec, undefined, options), spec, at: Date.now(), who: who() });
      history.length = Math.min(history.length, ROLLS_KEPT);
      saveRolls();
      render(panel);
      return;
    }
    // Close, or a tap anywhere outside the panel.
    if (e.target.closest?.('[data-roll-close]') || !panel.contains(e.target)) panel.hidden = true;
  });
}
