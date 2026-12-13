// The notes log (pure functions, no page code): the Notes box is for writing; Log notes saves what's in it as a dated
// entry and empties the box. Entries are { at, text }: when it was logged (ms) and what was written, newest first.

export const NOTE_MAX = 5000;     // characters in one note (the box's limit)
export const NOTES_KEPT = 300;    // entries kept; the oldest give way

// A saved list, tidied: real entries only (a time, some text), newest first, at most NOTES_KEPT.
export function tidyNotesLog(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter(n => n && Number.isFinite(n.at) && n.at > 0 && typeof n.text === 'string' && n.text.trim())
    .map(n => ({ at: Math.round(n.at), text: n.text.slice(0, NOTE_MAX) }))
    .sort((a, b) => b.at - a.at)
    .slice(0, NOTES_KEPT);
}

// The log with the box's text added at time at (two entries never share a time); unchanged when the box is empty.
export function logNote(list, text, at = Date.now()) {
  const t = String(text || '').trim().slice(0, NOTE_MAX);
  if (!t) return tidyNotesLog(list);
  const taken = new Set(tidyNotesLog(list).map(n => n.at));
  let when = Math.round(at);
  while (taken.has(when)) when++;
  return tidyNotesLog([{ at: when, text: t }, ...(list || [])]);
}

// The log without the entry logged at time at.
export const removeNote = (list, at) => tidyNotesLog(list).filter(n => n.at !== at);

// A note's line in the list: its first line, cut to about 80 characters.
export function noteTitle(text) {
  const first = String(text || '').trim().split('\n')[0].trim();
  return first.length > 80 ? `${first.slice(0, 79).trimEnd()}…` : first;
}

// A character saved before the log: its notes become the first entry (at time at) and the box starts empty.
// saved: the character as saved; returns { notes, notesLog }.
export function migrateNotes(saved, at = Date.now()) {
  if (Array.isArray(saved?.notesLog)) return { notes: typeof saved.notes === 'string' ? saved.notes.slice(0, NOTE_MAX) : '', notesLog: tidyNotesLog(saved.notesLog) };
  return { notes: '', notesLog: logNote([], typeof saved?.notes === 'string' ? saved.notes : '', at) };
}
