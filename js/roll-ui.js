// The Roll buttons: any element with data-roll (a JSON spec for rollSpec in dice.js) rolls when clicked, and the
// result shows in a panel at the bottom of the screen that keeps the last few rolls.
import { esc } from './dom.js';
import { rollSpec } from './dice.js';

const KEEP = 6;
const history = [];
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
    ${older.length ? `<details class="roll-older"><summary>Earlier rolls</summary>${older.map(r =>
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
      history.unshift({ ...rollSpec(spec, undefined, options), spec });
      history.length = Math.min(history.length, KEEP);
      render(panel);
      return;
    }
    // Close, or a tap anywhere outside the panel.
    if (e.target.closest?.('[data-roll-close]') || !panel.contains(e.target)) panel.hidden = true;
  });
}
