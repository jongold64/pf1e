// The printable character sheet: everything on one page flow, black on white, built from the same numbers the
// tabs show. app.js fills #print-sheet with buildSheet() just before printing.
import { esc, signed, paragraphs } from './dom.js';
import { ABILITIES, formatBab, spellsPerDay, combatManeuvers, initiative, channelEnergy, layOnHands, smite } from './rules.js';
import { spellContext, spellLines, rangeAt } from './spell-math.js';
import { favoredOption, favoredOptionTotal } from './race-options.js';
import { magicPrefix } from './crafting.js';
import { buffById } from './effects.js';
import { companionStats } from './companion.js';

const ABILITY_NAMES = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
const ORDINAL = ['0', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'];

const section = (title, body) => (body ? `<section class="sheet-section"><h2>${esc(title)}</h2>${body}</section>` : '');
const facts = rows => `<dl class="sheet-facts">${rows.filter(([, v]) => v !== null && v !== undefined && v !== '')
  .map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
const table = (head, rows) => (rows.length ? `<table class="sheet-table"><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '');

// parts: { app, view, name, weapons (weaponSummaries), skills ([{ name, ranks, total }]), moneyRows ([[label, value]]),
//          featLabel(slot) -> "Weapon Focus (longsword)" or null, extraSlotOn(clsId) }
export function buildSheet({ app, view, name, weapons, skills, moneyRows, featLabel, extraSlotOn, domainLines = () => [], talentLines = () => [],
                            knownChange = () => 0, diminished = () => false, cardSpells = [], parts = 'both' }) {
  const { state, data } = app;
  const { race, stats } = view;
  const classes = view.counts.map(e => `${e.cls.name} ${e.level}`).join(' / ');
  const { cmb, cmd, maneuvers } = combatManeuvers(stats, view.size, view.haveFeats);
  const init = initiative(stats, view.haveFeats, view.traitFx.initiative);

  const header = `<header class="sheet-header"><h1>${esc(name)}</h1>
    <p>${esc(race.name)} ${esc(classes)} · level ${view.level} · ${esc(race.size)} ${esc(race.type || '')}${state.alignment ? ` · ${esc(state.alignment)}` : ''}${data.deitiesById?.get(state.deity) ? ` · ${esc(data.deitiesById.get(state.deity).name)}` : ''}</p></header>`;

  const abilities = table(['Ability', 'Score', 'Modifier'],
    ABILITIES.map(a => [ABILITY_NAMES[a], stats.scores[a], signed(stats.mod[a])]));

  const worn = [[view.gear.armor, state.armorEnh, state.armorMw, state.armorAbilities],
                [view.gear.shield, state.shieldEnh, state.shieldMw, state.shieldAbilities]].filter(([a]) => a)
    .map(([a, enh, mw, abilities]) => [magicPrefix(enh, mw && !a.mw_included, abilities || []), a.name].filter(Boolean).join(' ')
      + (a.material_notes ? ` (${a.material_notes})` : '')).join(', ');
  const activeEffects = [...state.buffs.filter(x => x.on !== false).map(x => buffById.get(x.id)?.name).filter(Boolean),
    ...(view.fromItems || []).map(x => x.label), ...(view.gearMagic || []),
    ...state.customEffects.filter(c => c.on && c.value).map(c => `${c.name || 'custom'} (${c.value > 0 ? '+' : ''}${c.value} ${c.type})`)];
  const defense = facts([
    ['Hit points', stats.hp], ['Armor Class', stats.ac], ['Touch', stats.touch], ['Flat-footed', stats.flatFooted],
    ['Fortitude', signed(stats.fort)], ['Reflex', signed(stats.ref)], ['Will', signed(stats.will)], ['CMD', cmd],
    ['Armor', worn || 'none'],
    // Damage reduction from armor (adamantine) and class levels (barbarian, monk...).
    ...((view.gear.dr || view.classDr?.length) ? [['Damage reduction', [...(view.gear.dr ? [`${view.gear.dr}/— (adamantine)`] : []),
      ...(view.classDr || []).map(d => `${d.value}/${d.against} (${d.source})`)].join(', ')]] : []),
    // Active effects counted in these numbers (Active effects card).
    ...(activeEffects.length ? [['Active effects', activeEffects.join(', ')]] : []),
    // Action Points house rule: hero points now, or none for an antihero.
    ...(state.houseRules.actionPoints ? [['Hero points', state.antihero ? 'none (antihero)' : String(state.heroPoints ?? 1)]] : []),
  ]);
  const offense = facts([
    ['Speed', view.speed === null || view.speed === undefined ? '—' : `${view.speed} ft.`], ['Initiative', signed(init)],
    ['Base attack', formatBab(stats.bab)], ['CMB', signed(cmb)],
    ...maneuvers.map(m => [m.name, `CMB ${signed(m.cmb)}, CMD ${m.cmd}`]),
    ...channelEnergy(stats, view.haveFeats).map(c => [`Channel energy${c.source !== 'Cleric' ? ` (${c.source})` : ''}`,
      `${c.dice} ${c.energy}, DC ${c.dc}, ${c.uses}/day${c.items.length ? ` (${c.items.join('; ')})` : ''}`]),
    ...layOnHands(stats).map(l => [l.name, `${l.dice}, ${l.uses}/day`]),
    ...smite(stats).map(sm => [sm.name, `+${sm.attack} attack, +${sm.damage} damage, +${sm.deflection} deflection AC, ${sm.uses}/day`]),
  ]) + table(['Weapon', 'Attack', 'Damage', 'Critical', 'Range'],
    weapons.map(w => [w.name + (w.proficient ? '' : ' (not proficient, −4)'), w.attack, w.damage, w.critical, w.range]))
    + (weapons.some(w => w.extra.length) ? `<ul class="sheet-list">${weapons.flatMap(w => w.extra.map(x => `<li>${esc(w.name)}: ${esc(x)}</li>`)).join('')}</ul>` : '');

  // Two side-by-side halves, so the long skill list takes half the height.
  const skillRows = skills.map(s => [s.name, s.ranks || '', s.total]);
  const half = Math.ceil(skillRows.length / 2);
  const skillTable = skillRows.length ? `<div class="sheet-columns even">${table(['Skill', 'Ranks', 'Total'], skillRows.slice(0, half))}
    ${table(['Skill', 'Ranks', 'Total'], skillRows.slice(half))}</div>` : '';

  const feats = view.slots.map(s => featLabel(s)).filter(Boolean);
  const featList = `<ul class="sheet-list">${[...feats, ...view.granted.map(n => `${n} (class)`)].map(n => `<li>${esc(n)}</li>`).join('')
    || '<li>None</li>'}</ul>` + (view.traits.length ? `<p><b>Traits:</b> ${esc(view.traits.map(t => t.name).join(', '))}</p>` : '');

  const traits = (race.traits || []).filter(t => !t.kind).map(t => t.name);
  // Favored class bonus: how many levels went to HP, skill ranks and the race's option (with its text).
  const fav = view.classes.find(c => c.id === view.favoredClassId);
  const option = favoredOption(race, fav);
  const n = k => view.favoredPicks.filter(p => p === k).length;
  const favored = [n('hp') && `+${n('hp')} HP`, n('skill') && `+${n('skill')} skill ranks`,
                   n('option') && option && `${option.text} (×${n('option')}${favoredOptionTotal(option, n('option')) ? `, ${favoredOptionTotal(option, n('option'))} in all` : ''})`]
    .filter(Boolean).join('; ');
  const racial = `<p>${esc(traits.join(', ') || '—')}</p>
    <p><b>Favored class:</b> ${esc(fav?.name || "—")}${favored ? ` — ${esc(favored)}` : ''}</p>`;
  const features = view.counts.map(e => {
    // The class's own features (minus any an archetype replaced) and the archetypes' features, by level.
    const specials = e.cls.progression.slice(0, e.level).flatMap(r =>
      [...(r.special || []), ...(r.archetype_features || []).map(f => f.name)].map(s => `${s} (${r.level})`));
    const arch = e.cls.archetypes?.length ? ` (${e.cls.archetypes.join(', ')})` : '';
    return `<p><b>${esc(e.cls.name)}${esc(arch)} ${e.level}:</b> ${esc(specials.join(', ') || '—')}</p>`
      + domainLines(e.cls.id).map(l => `<p class="small">${esc(l)}</p>`).join('')
      + talentLines(e.cls.id, e.level).map(l => `<p class="small">${esc(l)}</p>`).join('');
  }).join('');

  // Spells per day for each casting class, then the chosen spells by spell level.
  const spellTables = view.casting.casting.map(c => {
    const t = spellsPerDay({ cls: c.cls, level: c.effectiveLevel, scores: stats.scores, extraSlot: extraSlotOn(c.cls.id), knownChange: knownChange(c.cls.id), diminished: diminished(c.cls.id) });
    if (!t || !t.rows.length) return '';
    const showKnown = t.rows.some(r => r.known !== null);
    const showPrepared = t.rows.some(r => r.prepared !== null);
    const neg = stats.fx?.negLevels || 0;
    return `<h3>${esc(c.cls.name)} (caster level ${Math.max(0, c.effectiveLevel - neg)}${neg ? `, with ${neg} negative level${neg === 1 ? '' : 's'}` : ''})</h3>` + table(
      ['Level', 'Per day', ...(showKnown ? ['Known'] : []), ...(showPrepared ? ['Prepared'] : [])],
      t.rows.map(r => [ORDINAL[r.spellLevel], !r.canCast ? '—' : r.spellLevel === 0 && r.base === null ? 'at will' : (r.total ?? '—'),
        ...(showKnown ? [r.known ?? '—'] : []), ...(showPrepared ? [r.prepared ?? '—'] : [])]));
  }).join('');
  // Chosen spells by level, each with its attack, damage and save DC as cast by the class it's on the list of.
  const contexts = view.casting.casting.map(c => spellContext({ cls: c.cls, effectiveLevel: c.effectiveLevel, stats,
                                                                size: view.size, featChoices: view.featChoices,
                                                                flawMelee: view.flawFx.melee, flawRanged: view.flawFx.ranged, schoolBonus: view.schoolBonus }));
  const chosen = (data.spells ? state.spells.map(id => data.spells.find(s => s.id === id)).filter(Boolean) : []).map(s => {
    const ctx = contexts.filter(c => s.levels[c.cls.id] !== undefined).sort((a, b) => s.levels[a.cls.id] - s.levels[b.cls.id])[0];
    return { name: s.name, level: ctx ? s.levels[ctx.cls.id] : null,
             lines: ctx ? spellLines(s, ctx).map(l => (l.label ? `${l.label}: ` : '') + l.text) : [] };
  });
  const byLevel = [...new Set(chosen.map(s => s.level))].sort((a, b) => (a ?? 99) - (b ?? 99)).map(lv => {
    const here = chosen.filter(s => s.level === lv).sort((a, b) => a.name.localeCompare(b.name));
    const plain = here.filter(s => !s.lines.length).map(s => s.name);
    return `<p><b>${lv === null ? 'Other' : ORDINAL[lv]}:</b> ${esc(plain.join(', '))}</p>` +
      (here.some(s => s.lines.length) ? `<ul class="sheet-spell-lines">${here.filter(s => s.lines.length)
        .map(s => `<li><b>${esc(s.name)}</b>: ${esc(s.lines.join('; '))}</li>`).join('')}</ul>` : '');
  }).join('');

  const inventory = state.inventory.map(e => {
    const item = data.gearById?.get(e.id);
    return item ? `${item.name}${e.variant && e.variant !== 'Common' ? ` (${e.variant.toLowerCase()})` : ''}${e.qty > 1 ? ` ×${e.qty}` : ''}` : null;
  }).filter(Boolean);
  const magic = state.magicItems.map(e => {
    const item = data.itemsById?.get(e.id);
    return item ? `${item.name}${e.option ? ` (${e.option})` : ''}${e.qty > 1 ? ` ×${e.qty}` : ''}` : null;
  }).filter(Boolean);
  const gear = (magic.length ? `<p><b>Magic items:</b> ${esc(magic.join(', '))}</p>` : '')
    + `<p><b>Equipment:</b> ${esc(inventory.join(', ') || 'none')}</p>` + facts(moneyRows);

  // Animal companion: its main numbers in a few lines.
  let companion = '';
  const animal = view.companion.level && data.companions.animals.find(a => a.id === state.companion.animal);
  if (animal) {
    const c = companionStats(animal, view.companion.level, data.companions.progression, state.companion);
    const skills = c.skills.filter(k => k.ranks).map(k => `${k.name} ${signed(k.total)}`);
    companion = `<p><b>${esc(state.companion.name || animal.name)}</b> (${esc(animal.name)}, ${esc(c.size)}, effective druid level ${c.level})</p>`
      + facts([
        ['HP', `${c.hp} (${c.hd}d8)`], ['AC', `${c.ac}, touch ${c.touch}, flat-footed ${c.flatFooted}`],
        ['Saves', `Fort ${signed(c.fort)}, Ref ${signed(c.ref)}, Will ${signed(c.will)}`], ['Init', signed(c.init)],
        ['Speed', c.speed || '—'], ['CMB / CMD', `${signed(c.cmb)} / ${c.cmd}`],
        ['Attacks', c.attacks.map(x => `${x.count > 1 ? `${x.count} ` : ''}${x.name} ${signed(x.bonus)}${x.damage ? ` (${x.damage}${x.rider ? ` plus ${x.rider}` : ''})` : ''}`).join(', ')],
        ['Scores', Object.entries(c.scores).map(([a, v]) => `${a[0].toUpperCase()}${a.slice(1)} ${v ?? '—'}`).join(', ')],
        ['Skills', skills.join(', ')], ['Feats', state.companion.feats.filter(Boolean).join(', ')],
        ['Tricks', state.companion.tricks.join(', ')],
        ['Special', [...new Set(c.specials), c.qualities, c.specialAttacks].filter(Boolean).join(', ')],
      ]);
  }

  const footer = `<p class="sheet-footer">Pathfinder RPG rules content is Open Game Content under the Open Game License 1.0a. Printed ${esc(new Date().toLocaleDateString())}.</p>`;
  // parts: 'sheet' (no spell cards), 'cards' (the spell cards alone, starting on the first page) or 'both'.
  if (parts === 'cards') {
    const cards = spellCards(cardSpells, contexts).replace('sheet-cards"', 'sheet-cards sheet-cards-only"');
    return header + (cards || '<p>No spells chosen or prepared yet.</p>') + footer;
  }
  return header
    + `<div class="sheet-columns">
        <div>${section('Ability scores', abilities)}${section('Defense', defense)}</div>
        <div>${section('Offense', offense)}</div>
      </div>`
    + section('Skills', skillTable)
    + section('Feats', featList)
    + section('Racial traits', racial)
    + section('Class features', features)
    + section('Spells', spellTables + byLevel)
    + section('Animal companion', companion)
    + section('Gear', gear)
    + (parts === 'sheet' ? '' : spellCards(cardSpells, contexts))
    + footer;
}

// Spell cards, printed after the sheet on pages of their own: one for each spell the character can cast, with
// everything needed at the table: its level for the class that casts it (and why it's known, when it came free), school,
// casting time, components, range, area or target, duration, save and spell resistance, the numbers worked out for the
// character (save DC, attack, damage, caster level checks), and its whole description.
// entries: [{ spell, why }] (why: 'free: …', 'prepared'... or ''); contexts: spellContext for each casting class.
export function spellCards(entries, contexts) {
  const seen = new Set();
  const cards = entries.filter(e => e.spell && !seen.has(e.spell.id) && seen.add(e.spell.id)).map(({ spell: s, why = '' }) => {
    const ctx = contexts.filter(c => s.levels[c.cls.id] !== undefined).sort((a, b) => s.levels[a.cls.id] - s.levels[b.cls.id])[0];
    const level = ctx ? s.levels[ctx.cls.id] : null;
    return { s, why, ctx, level, sortLevel: level ?? 99 };
  }).sort((a, b) => a.sortLevel - b.sortLevel || a.s.name.localeCompare(b.s.name));
  if (!cards.length) return '';
  const row = (k, v) => (v ? `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>` : '');
  return `<section class="sheet-section sheet-cards"><h2>Spell cards</h2><div class="sheet-card-grid">${cards.map(({ s, why, ctx, level }) => {
    const lines = ctx ? spellLines(s, ctx) : [];
    const school = [s.school, s.subschool ? `(${s.subschool})` : '', s.descriptors ? `[${s.descriptors}]` : ''].filter(Boolean).join(' ');
    return `<article class="sheet-card">
      <h3>${esc(s.name)}<span>${ctx ? `${esc(ctx.cls.name)} ${level === 0 ? '0 (at will)' : ORDINAL[level]}` : 'not on your class list'}</span></h3>
      <p class="sheet-card-school">${esc([school, why, s.source].filter(Boolean).join(' · '))}</p>
      <dl>${row('Casting time', s.casting_time)}${row('Components', s.components)}${row('Range', ctx && rangeAt(s.range, ctx.cl) ? `${s.range}: ${rangeAt(s.range, ctx.cl)}` : s.range)}${(s.effects || []).map(([k, v]) => row(k, v)).join('')}${row('Duration', s.duration)}${row('Saving throw', s.saving_throw)}${row('Spell resistance', s.spell_resistance)}${ctx ? row('Caster level', String(ctx.cl)) : ''}</dl>
      ${lines.length ? `<ul class="sheet-card-nums">${lines.map(l => `<li>${l.label ? `<b>${esc(l.label)}:</b> ` : ''}${esc(l.text)}</li>`).join('')}</ul>` : ''}
      <div class="sheet-card-text">${paragraphs(s.description || s.summary || '')}</div>
    </article>`;
  }).join('')}</div></section>`;
}
