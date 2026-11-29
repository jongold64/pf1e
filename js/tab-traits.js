// Traits card on the Feats tab: a slot for each trait the character gets (2, or 3 with the Extra Campaign Trait
// house rule), and a picker with every published trait, searchable and filtered by category. A trait from a category
// another slot already has can't be chosen: the rules allow one trait from each category (unless the Open Traits house
// rule is on).
import { $, esc, paragraphs } from './dom.js';
import { traitSlotCount, traitSlotLabels, TRAIT_PICKS, MANEUVERS, pickableWeapon } from './traits.js';

let pickerSlot = null;

function effectText(t) {
  const e = t.effects || {};
  const parts = [];
  for (const [save, n] of Object.entries(e.saves || {})) parts.push(`+${n} ${{ fort: 'Fortitude', ref: 'Reflex', will: 'Will' }[save]}`);
  if (e.initiative) parts.push(`+${e.initiative} initiative`);
  for (const [skill, n] of Object.entries(e.skills || {})) parts.push(`+${n} ${skill}`);
  if ((e.class_skills || []).length) parts.push(`class skill: ${e.class_skills.join(', ')}`);
  if (e.gold) parts.push(goldText(e.gold));
  const sw = (e.combat || []).filter(c => !c.weapon), wpn = (e.combat || []).filter(c => c.weapon);
  if (sw.length) parts.push(`${combatText(sw)} (a switch in Active effects)`);
  if (wpn.length) parts.push(`${combatText(wpn)} (with its weapons)`);
  return parts.join(', ');
}

// A trait's combat bonuses, in short: "+1 attack, +1 damage".
const COMBAT_NAMES = { attack: 'attack', 'melee-attack': 'melee attack', 'ranged-attack': 'ranged attack', damage: 'damage',
  'melee-damage': 'melee damage', ac: 'AC', cmb: 'CMB', cmd: 'CMD' };
function combatText(combat) {
  return [...new Set(combat.flatMap(c => c.bonuses.map(x => `+${x.value} ${COMBAT_NAMES[x.target] || x.target}`)))].join(', ');
}

// A trait's starting gold change, in words: "starting gold 900 gp", "+100 gp starting gold", "double starting gold".
function goldText(g) {
  return g.to ? `starting gold ${g.to.toLocaleString()} gp` : g.add ? `+${g.add.toLocaleString()} gp starting gold` : 'double starting gold';
}

// A trait's choice (TRAIT_PICKS): the weapon (yours first, then every one it allows) and, for Heirloom Weapon, which
// benefit (and which combat maneuver).
function pickControls(app, t) {
  const spec = TRAIT_PICKS[t.id];
  if (!spec) return '';
  const { state, data } = app;
  if (spec.spell) {
    // A spell of yours (My spells and prepared ones).
    if (!data.spells) { app.loadSpells().then(() => renderTraits(app)); return '<p class="hint">Loading spells…</p>'; }
    const pick = state.traitPicks[t.id] || {};
    const prepared = Object.values(state.prepared || {}).flatMap(byLv => Object.values(byLv).flat()).map(x => x?.id).filter(Boolean);
    const ids = [...new Set([...state.spells, ...prepared, pick.spell].filter(Boolean))];
    const byId = new Map(data.spells.map(s => [s.id, s]));
    const list = ids.map(id => byId.get(id)).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
    return `<div class="trait-pick"><label>${esc(spec.label)} <select data-trait-pick="${esc(t.id)}" data-field="spell"><option value="">Choose…</option>
      ${list.map(s => `<option value="${esc(s.id)}"${s.id === pick.spell ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
      <p class="hint">${pick.spell ? 'Metamagic on it uses a spell slot one level lower (never lower than the spell\u2019s own level): counted for Intensified Spell on the Character tab.' : 'Choose the spell (from your spells; add more on the Spells tab).'}</p></div>`;
  }
  if (!data.weaponsById) { app.loadWeapons().then(() => renderTraits(app)); return '<p class="hint">Loading weapons…</p>'; }
  const pick = state.traitPicks[t.id] || {};
  const ok = [...data.weaponsById.values()].filter(w => pickableWeapon(spec.weapons, w)).sort((a, b) => a.name.localeCompare(b.name));
  const mine = ok.filter(w => state.weapons.some(e => e.id === w.id));
  const opt = w => `<option value="${esc(w.id)}"${w.id === pick.weapon ? ' selected' : ''}>${esc(w.name)}</option>`;
  const weapon = `<label>${esc(spec.label)} <select data-trait-pick="${esc(t.id)}" data-field="weapon"><option value="">Choose…</option>
    ${mine.length ? `<optgroup label="Your weapons">${mine.map(opt).join('')}</optgroup>` : ''}<optgroup label="${spec.weapons === 'monk' ? 'Monk weapons' : 'Simple and martial weapons'}">${ok.map(opt).join('')}</optgroup></select></label>`;
  const benefit = spec.benefits ? `<label>Benefit <select data-trait-pick="${esc(t.id)}" data-field="benefit"><option value="">Choose…</option>
    ${spec.benefits.map(([v, n]) => `<option value="${v}"${v === pick.benefit ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>` : '';
  const maneuver = pick.benefit === 'maneuver' ? `<label>Maneuver <select data-trait-pick="${esc(t.id)}" data-field="maneuver"><option value="">Choose…</option>
    ${MANEUVERS.map(m => `<option value="${m}"${m === pick.maneuver ? ' selected' : ''}>${esc(m)}</option>`).join('')}</select></label>` : '';
  const how = spec.weapons === 'monk'
    ? (pick.weapon ? '+1 damage is counted on that weapon (Weapons tab and Actions). You must be proficient with it.' : 'Choose the monk weapon; its +1 damage is then counted on that weapon.')
    : !pick.weapon || !pick.benefit ? 'Choose the weapon and the benefit.'
    : pick.benefit === 'proficiency' ? 'You count as proficient with that weapon (no −4 on its attacks).'
    : pick.benefit === 'maneuver' && !pick.maneuver ? 'Choose the combat maneuver.'
    : `Its ${pick.benefit === 'aoo' ? 'attack of opportunity' : `${pick.maneuver} check`} has a roll of its own under that weapon (Weapons tab and the Character tab's Actions).`;
  return `<div class="trait-pick">${weapon}${benefit}${maneuver}<p class="hint">${esc(how)}</p></div>`;
}

function traitLabel(t) {
  return `${t.category}${t.requirement ? ` (${t.requirement})` : ''} · ${t.source}`;
}

export function renderTraits(app) {
  const { state, data } = app;
  const count = traitSlotCount(state.houseRules, state.drawback);
  const chosen = state.traits.map(id => data.traitsById.get(id));
  $('trait-count').textContent = `${chosen.slice(0, count).filter(Boolean).length} of ${count} chosen`;
  $('trait-slots').innerHTML = Array.from({ length: count }, (_, i) => {
    const t = chosen[i];
    const label = traitSlotLabels(state.houseRules, state.drawback)[i] || `Trait ${i + 1}`;
    // One row: the slot, the trait (tap to read it), what it counts and the buttons; a weapon or benefit pick below.
    const picks = pickControls(app, t || {});
    const body = t ? `<details class="chosen"><summary><span>${esc(t.name)} <small class="muted">${esc(t.category)}</small>${effectText(t) ? ` <small class="trait-counted">Counted: ${esc(effectText(t))}</small>` : ''}</span></summary>
        <p class="hint">${esc(traitLabel(t))}</p>${paragraphs(t.text)}</details>
        <div class="slot-buttons"><button type="button" data-trait-choose="${i}">Change</button>
          <button type="button" data-trait-remove="${i}">Remove</button>
          <button type="button" class="skill-details q-details" data-trait-details="${i}" aria-label="About this trait slot and what the trait does here" title="Details">?</button></div>`
      : `<div class="slot-buttons"><button type="button" class="primary" data-trait-choose="${i}">Choose a trait</button>
          <button type="button" class="skill-details q-details" data-trait-details="${i}" aria-label="About this trait slot" title="Details">?</button></div>`;
    return `<li class="slot trait-row"><div class="slot-label">${label}</div>${body}${t && picks ? `<div class="trait-picks">${picks}</div>` : ''}</li>`;
  }).join('');
  // Traits chosen beyond the slots (the house rule was switched off) are kept but not counted.
  const extra = chosen.slice(count).filter(Boolean);
  $('trait-note').textContent = extra.length ? `Not counted (no slot for it now): ${extra.map(t => t.name).join(', ')}.` : '';
}

// The traits in the other slots (not the one being chosen).
function otherTraits(app) {
  return app.state.traits.slice(0, traitSlotCount(app.state.houseRules, app.state.drawback)).filter((id, i) => id && i !== pickerSlot)
    .map(id => app.data.traitsById.get(id)).filter(Boolean);
}

// Why a trait can't go in the slot being chosen: another slot has a trait of its category. '' when it can (always with
// the Open Traits house rule).
function blockedBy(app, t) {
  if (app.state.houseRules.openTraits) return '';
  const same = otherTraits(app).find(o => o.category === t.category);
  return same ? `You already have a ${t.category} trait (${same.name}): the rules allow one trait from each category.` : '';
}

// The trait list: one trait per row, A to Z (names starting with the search words first), with its category,
// requirement and what it counts under the name. Tap one to read it and choose it. At most 150 rows.
const TRAIT_LIMIT = 150;
function renderPicker(app) {
  const search = $('trait-search').value.trim().toLowerCase();
  const list = app.data.traits.filter(t => !search || t.name.toLowerCase().includes(search) || t.category.toLowerCase().includes(search)
      || (t.requirement || '').toLowerCase().includes(search))
    .sort((a, b) => (search ? b.name.toLowerCase().startsWith(search) - a.name.toLowerCase().startsWith(search) : 0) || a.name.localeCompare(b.name));
  $('trait-picker-count').textContent = list.length > TRAIT_LIMIT ? `Showing ${TRAIT_LIMIT} of ${list.length} traits: search to narrow the list.`
    : `${list.length} trait${list.length === 1 ? '' : 's'}`;
  $('trait-list').innerHTML = list.slice(0, TRAIT_LIMIT).map(t => {
    const blocked = blockedBy(app, t);
    const line = [`${t.category}${t.requirement ? ` (${t.requirement})` : ''}`, effectText(t) ? `Counted: ${effectText(t)}` : '',
      blocked ? `you already have a ${t.category} trait` : ''].filter(Boolean).join(' · ');
    return `<button type="button" data-trait-pop="${esc(t.id)}"${blocked ? ' class="muted"' : ''}><b>${esc(t.name)}</b><small>${esc(line)}</small></button>`;
  }).join('') || '<p class="hint">No traits match.</p>';
}

// Details popup for a trait slot: where the slot comes from, the trait's category, requirement and book, and each
// bonus it gives, with whether it counts (trait bonuses don't stack: only the highest of each counts).
function showTraitDetails(app, i) {
  const { state, data } = app;
  const count = traitSlotCount(state.houseRules, state.drawback);
  const chosen = state.traits.slice(0, count).map(id => data.traitsById.get(id)).filter(Boolean);
  const t = data.traitsById.get(state.traits[i]);
  const label = traitSlotLabels(state.houseRules, state.drawback)[i] || '';
  const slotText = label === 'Extra campaign trait' ? 'The third trait from the Extra Campaign Trait house rule (it must be a campaign trait).'
    : label === 'Trait for your drawback' ? 'The extra trait your drawback gives (Drawbacks house rule).'
    : 'Every character starts with two traits. By the rules they should come from different categories (the app doesn\'t check this).';
  let html = `<h3>This slot</h3><p>${esc(slotText)}</p>`;
  if (t) {
    const rows = [];
    const best = (get, label) => {
      const mine = get(t);
      if (!mine) return;
      const top = Math.max(...chosen.map(x => get(x) || 0));
      const winner = chosen.find(x => (get(x) || 0) === top);
      rows.push(`<tr><td>${esc(label)}</td><td class="num">+${mine}</td><td>${mine >= top && winner === t ? 'counted'
        : `not counted: ${esc(winner.name)} gives +${top} (trait bonuses don't stack)`}</td></tr>`);
    };
    const e = t.effects || {};
    for (const [save, n] of Object.entries(e.saves || {})) best(x => x.effects?.saves?.[save], `${{ fort: 'Fortitude', ref: 'Reflex', will: 'Will' }[save]} saves`);
    if (e.initiative) best(x => x.effects?.initiative, 'Initiative');
    for (const skill of Object.keys(e.skills || {})) best(x => x.effects?.skills?.[skill], skill);
    const classSkills = e.class_skills || [];
    html += `<h3>${esc(t.name)}</h3><p class="hint">${esc(traitLabel(t))}</p>
      <h3>In the app</h3>${rows.length ? `<table class="skill-why"><tbody>${rows.join('')}</tbody></table>` : ''}
      ${classSkills.length ? `<p>Class skill: ${esc(classSkills.join(', '))} (counted on the Skills tab).</p>` : ''}
      ${e.gold ? `<p>${esc(goldText(e.gold)[0].toUpperCase() + goldText(e.gold).slice(1))}: counted in the starting gold on the Equipment tab.</p>` : ''}
      ${(e.combat || []).some(c => !c.weapon) ? `<p>${esc(combatText(e.combat.filter(c => !c.weapon)))}: only in the situation the trait names, so it's a switch in
        Active effects (Build tab or the Character tab's Active effects): tick it when it applies and it counts.</p>` : ''}
      ${(e.combat || []).some(c => c.weapon) ? `<p>${esc(combatText(e.combat.filter(c => c.weapon)))}: counted with the weapons it names, on the
        Weapons tab and the Character tab's Actions (Details on a weapon shows it).</p>` : ''}
      ${TRAIT_PICKS[t.id] ? `<p>Choose its weapon (and benefit) in the trait's slot on the Feats tab.</p>` : ''}
      ${!rows.length && !classSkills.length && !e.gold && !(e.combat || []).length && !TRAIT_PICKS[t.id] ? '<p>Not counted in the numbers automatically: read the trait and apply it in play (or add it as a custom effect on the Build tab).</p>' : ''}`;
  } else {
    html += '<p class="hint">No trait chosen yet: press Choose a trait.</p>';
  }
  app.openDetail(t ? t.name : (traitSlotLabels(state.houseRules, state.drawback)[i] || `Trait ${i + 1}`), html);
}

// Your traits in a popup: how many you get and why, each one with its category, a warning when two share a category
// (Advanced Player's Guide: no more than one trait from the same list), and what they add.
function popTraits(app) {
  const { state, data } = app;
  const count = traitSlotCount(state.houseRules, state.drawback);
  const labels = traitSlotLabels(state.houseRules, state.drawback);
  const chosen = state.traits.slice(0, count).map(id => data.traitsById.get(id));
  const cats = chosen.filter(Boolean).map(t => t.category);
  const open = !!state.houseRules.openTraits;
  const twice = open ? [] : [...new Set(cats.filter((c, i) => cats.indexOf(c) !== i))];
  const rows = labels.map((l, i) => `<tr><td>${esc(l)}</td><td>${chosen[i] ? `${esc(chosen[i].name)} <small class="muted">${esc(chosen[i].category)}</small>` : '<span class="hint">not chosen</span>'}</td>
      <td>${chosen[i] && effectText(chosen[i]) ? esc(effectText(chosen[i])) : ''}</td></tr>`).join('');
  app.openDetail(`Traits: ${chosen.filter(Boolean).length} of ${count} chosen`, `
    <table class="skill-why"><thead><tr><th>Slot</th><th>Trait</th><th>Counted</th></tr></thead><tbody>${rows}</tbody></table>
    <p>Every character starts with two traits.${state.houseRules.extraTrait ? ' The Extra Campaign Trait house rule adds a third.' : ''}${state.houseRules.drawbacks && state.drawback ? ' Your drawback adds one more.' : ''}
      The Additional Traits feat gives two more; the app has no slots for those yet, so note them yourself.</p>
    ${twice.length ? `<p class="warning">Two traits from the same category (${esc(twice.join(', '))}): the rules allow only one trait from each category.</p>`
      : open ? '<p class="hint">The Open Traits house rule is on: traits can share a category.</p>'
      : '<p class="hint">The rules allow only one trait from each category (combat, faith, magic, social, race, regional, campaign...).</p>'}
    <p class="hint">Trait bonuses are their own type: two trait bonuses to the same thing don\u2019t stack (the higher counts).
      Bonuses and class skills shown under Counted are added for you.</p>`);
}

export function initTraits(app) {
  $('trait-count-details').addEventListener('click', () => popTraits(app));
  // A trait's choice (Heirloom Weapon's weapon and benefit, Monk Weapon Skill's weapon).
  $('trait-slots').addEventListener('change', e => {
    const t = e.target.closest('[data-trait-pick]');
    if (!t) return;
    const id = t.dataset.traitPick;
    const now = { ...(app.state.traitPicks[id] || {}), [t.dataset.field]: t.value };
    app.update({ traitPicks: { ...app.state.traitPicks, [id]: now } });
  });
  $('trait-slots').addEventListener('click', e => {
    const why = e.target.closest('[data-trait-details]');
    if (why) { showTraitDetails(app, Number(why.dataset.traitDetails)); return; }
    const choose = e.target.closest('[data-trait-choose]');
    if (choose) {
      pickerSlot = Number(choose.dataset.traitChoose);
      $('trait-picker-title').textContent = traitSlotLabels(app.state.houseRules, app.state.drawback)[pickerSlot] || `Trait ${pickerSlot + 1}`;
      $('trait-search').value = '';
      renderPicker(app);
      $('trait-picker').showModal();
    }
    const remove = e.target.closest('[data-trait-remove]');
    if (remove) {
      const traits = [...app.state.traits];
      traits[Number(remove.dataset.traitRemove)] = null;
      app.update({ traits });
    }
  });
  $('trait-search').addEventListener('input', () => renderPicker(app));
  $('trait-picker-close').addEventListener('click', () => $('trait-picker').close());
  const choose = id => {
    const t = app.data.traitsById.get(id);
    if (!t || blockedBy(app, t)) return;
    const traits = [...app.state.traits];
    while (traits.length < pickerSlot) traits.push(null);
    traits[pickerSlot] = id;
    app.update({ traits });
    $('trait-picker').close();
  };
  $('trait-list').addEventListener('click', e => {
    // Details: the trait in a popup (over the list), with what it would count and Choose.
    const pop = e.target.closest('[data-trait-pop]');
    if (pop) {
      e.preventDefault();  // it sits in the row's summary: don't open or close the row
      const t = app.data.traitsById.get(pop.dataset.traitPop);
      if (!t) return;
      const others = otherTraits(app);
      const e2 = t.effects || {};
      const lines = [];
      const vs = (mine, get, what) => {
        const best = others.filter(o => (get(o) || 0) >= mine).sort((a, b) => get(b) - get(a))[0];
        lines.push(`+${mine} ${what}${best ? `: not counted while you keep ${best.name} (+${get(best)}; trait bonuses don't stack)` : ': counted'}`);
      };
      for (const [save, n] of Object.entries(e2.saves || {})) vs(n, o => o.effects?.saves?.[save], `${{ fort: 'Fortitude', ref: 'Reflex', will: 'Will' }[save]} saves`);
      if (e2.initiative) vs(e2.initiative, o => o.effects?.initiative, 'initiative');
      for (const [skill, n] of Object.entries(e2.skills || {})) vs(n, o => o.effects?.skills?.[skill], skill);
      if ((e2.class_skills || []).length) lines.push(`Class skill: ${e2.class_skills.join(', ')}`);
      const blocked = blockedBy(app, t);
      app.openDetail(t.name, `<p class="hint">${esc(traitLabel(t))}</p>${paragraphs(t.text)}
        <h3>In the app</h3>${lines.length ? `<ul class="plain-list">${lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>`
          : '<p>Not counted in the numbers automatically: apply it in play (or add it as a custom effect on the Build tab).</p>'}
        ${blocked ? `<p class="warning">${esc(blocked)}</p>` : ''}`,
        blocked ? [] : [{ label: `Choose ${t.name}`, primary: true, run: () => choose(t.id) }]);
      return;
    }
    const pick = e.target.closest('[data-trait-pick]');
    if (pick) choose(pick.dataset.traitPick);
  });
}
