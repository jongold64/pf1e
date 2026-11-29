// Custom traits (Feats tab, the trait list's "Make a custom trait"): traits the list doesn't have (a third-party one, a GM's
// own), made into trait records like the list's (data/traits.json) so they go in trait slots, with an optional trait
// bonus and class skill that count while the trait is chosen. No page code here.
//
// state.customTraits = [{ id ('ct-...'), name, category, text, bonus: { target, value } | null, classSkill: '' }].
// bonus.target: 'fort', 'ref', 'will', 'initiative' or a skill name.

export const TRAIT_CATEGORIES = ['Combat', 'Faith', 'Magic', 'Social', 'Campaign', 'Race', 'Regional', 'Religion', 'Equipment',
  'Family', 'Mount', 'Custom'];
export const SAVE_TARGETS = [['fort', 'Fortitude saves'], ['ref', 'Reflex saves'], ['will', 'Will saves'], ['initiative', 'Initiative']];

// The trait record, with its bonus and class skill as `effects` (what traits.js counts for the list's traits).
export function customTraitRecord(d) {
  const effects = {};
  const b = d.bonus;
  if (b && b.value) {
    if (['fort', 'ref', 'will'].includes(b.target)) effects.saves = { [b.target]: b.value };
    else if (b.target === 'initiative') effects.initiative = b.value;
    else effects.skills = { [b.target]: b.value };
  }
  if (d.classSkill) effects.class_skills = [d.classSkill];
  return { id: d.id, name: d.name, category: d.category, source: 'Custom', text: d.text || 'A custom trait.', effects, custom: true };
}

// Saved definitions tidied (at most 40). skills: the skill names a bonus or class skill can name.
export function tidyCustomTraits(saved, skills = []) {
  const targets = new Set([...SAVE_TARGETS.map(([k]) => k), ...skills]);
  return (Array.isArray(saved) ? saved : []).filter(d => d && typeof d === 'object').slice(0, 40).map((d, i) => ({
    id: typeof d.id === 'string' && d.id.startsWith('ct-') ? d.id.slice(0, 40) : `ct-${i}`,
    name: String(d.name || 'Custom trait').slice(0, 60),
    category: TRAIT_CATEGORIES.includes(d.category) ? d.category : 'Custom',
    text: String(d.text || '').slice(0, 2000),
    bonus: d.bonus && targets.has(d.bonus.target) && Number.isInteger(d.bonus.value) && d.bonus.value
      ? { target: d.bonus.target, value: Math.max(-10, Math.min(10, d.bonus.value)) } : null,
    classSkill: skills.includes(d.classSkill) ? d.classSkill : '',
  }));
}
