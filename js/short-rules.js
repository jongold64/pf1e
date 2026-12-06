// Short rules (pure functions): a one-line summary of a feat, trait, spell, racial trait or class feature, shown beside
// its name and at the top of its popup, with the full rules text one tap away.
import { esc } from './dom.js';

const MAX = 140;
const blank = s => !s || /^\s*(none|—|-)?\s*$/i.test(s);

// Cut to MAX characters at a word, with an ellipsis.
const clip = s => (s.length > MAX ? `${s.slice(0, MAX - 1).replace(/\s+\S*$/, '')}…` : s);

// The first sentence of a text: up to the first . ! or ? followed by a space and a capital (so "10 ft. radius" and
// "e.g. a dagger" don't end it), or the first line. "(Ex)" / "(Su)" at the start is left off.
export function firstSentence(text) {
  const t = String(text || '').replace(/^\s*\((?:Ex|Su|Sp)\)\s*:?\s*/i, '').split(/\n/).map(s => s.trim()).find(Boolean) || '';
  const m = t.match(/^.*?[.!?](?=\s+[A-Z(“"]|$)/);
  return clip((m ? m[0] : t).trim());
}

// A feat: its short description from the book's feat table, else the first sentence of its benefit.
export const featShort = f => (!f ? '' : !blank(f.description) && f.description !== f.benefit ? clip(f.description.trim()) : firstSentence(f.benefit));

// A trait: the first sentence of its benefit (the text after "Benefit(s)"), else of its text.
export function traitShort(t) {
  const text = String(t?.text || '');
  const m = text.match(/\bBenefits?(?:\(s\))?\s*:?\s*([\s\S]+)/);
  return firstSentence(m ? m[1] : text);
}

// A spell: its summary line, else the first sentence of its description.
export const spellShort = s => (!s ? '' : !blank(s.summary) ? clip(s.summary.trim()) : firstSentence(s.description));

// A popup's body: the short line on top, then the full rules text folded under "Full rules text" (open when there's no
// short line). fullHtml: the full text, already HTML.
export function shortThenFull(short, fullHtml) {
  if (!fullHtml) return short ? `<p class="short-rule">${esc(short)}</p>` : '';
  if (!short) return fullHtml;
  return `<p class="short-rule">${esc(short)}</p><details class="full-rule"><summary>Full rules text</summary>${fullHtml}</details>`;
}
