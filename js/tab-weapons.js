// Weapons tab: the character's weapons with attack bonus and damage, and every weapon (by category) with a
// side panel for the weapon being looked at.
import { fitLines, $, esc, signed, paragraphs, facts, sourceText } from './dom.js';
import { SIZE_AC, MONK_IDS, smite, combatManeuvers, babList } from './rules.js';
import { armorAttackPenalty } from './armor.js';
import { abilityPicker, chosenAbility } from './tab-crafting.js';
import { abilityOptions } from './crafting.js';
import { bondCost, bondEntry, bondText, bondProblems, fitBond } from './weapon-bonds.js';
import { proficiencyTest, weaponAttack, weaponCost, weaponCostRows, weaponLabel, isComposite, compositeRating, ratingPrice, abilityDamage, damageWithExtras, twoWeaponAttack, flurryBabs, isDouble, isMonkWeapon,
         powerAttackStep, unarmedForSize, improvedCritical, attackBreakdown, sizedWeapon, bigWeaponRules, WEAPON_SIZES } from './weapons.js';
import { activeBonuses, hasteAttack } from './effects.js';
import { weaponTraining, classWeaponDice, kiStrike, unarmedStyleDamage, linnormRows } from './class-features.js';
import { traitWeaponRows, heirloomFor } from './traits.js';
import { styleWeapon, deadlyStrikesDie, simpleCritical, tmFlurryBabs, kiWeaponsEntry, kiWeaponsCost, kiWeaponsText, KI_WEAPONS_MAX } from './talented-monk.js';
import { defenseSwitches } from './defense.js';
import { DICE as CW_DICE, TYPES as CW_TYPES, GROUPS as CW_GROUPS, sizeDice as cwSizeDice } from './custom-weapons.js';
import { bladeStrikeBonus, blackBladePowers } from './archetype-choices.js';
import { maxDamage } from './dice.js';
import { setCombatSwitch, showDefenseWhy } from './tab-armor.js';
import { launcherOf, ammoFor, AMMO_MATERIALS, ammoPiecePrice, laceFits, LACE_PRICE, graceRow } from './weapons.js';
import { spellStrikeRules, strikeKinds, spellCombatAttacks, WEAPON_KINDS } from './spell-strike.js';
import { pickList } from './pick-list.js';
import { spellContext, spellLines, spellstrikeRoll } from './spell-math.js';

// A launcher's ammunition (bows, crossbows, slings...): which kind, how many, a special material and a magic bonus. The
// ammunition's enhancement and the launcher's don't stack (the higher counts); its material's effects show under it.
function ammoControls(app, w, e, i) {
  const kinds = ammoFor(w);
  if (!launcherOf(w) || !kinds.length) return '';
  const a = e.ammo || {};
  const ammo = kinds.find(k => k.id === a.id);
  const mat = weaponMaterialById.get(a.material);
  return `<div class="ammo-controls"><label>Ammunition <select data-ammo="${i}" data-field="id"><option value="">None</option>${kinds.map(k =>
      `<option value="${esc(k.id)}"${k.id === a.id ? ' selected' : ''}>${esc(k.name)}${k.per > 1 ? ` (${formatGp(k.price_gp)} for ${k.per})` : ` (${formatGp(k.price_gp)} each)`}</option>`).join('')}</select></label>
    ${ammo ? `<label>How many <input type="number" min="0" max="9999" value="${a.count ?? ammo.per}" data-ammo="${i}" data-field="count" style="width:5em"></label>
      ${launcherOf(w) === 'firearm' ? '' : `<label>Material <select data-ammo="${i}" data-field="material"><option value="">Normal</option>${Object.keys(AMMO_MATERIALS).map(id =>
        `<option value="${esc(id)}"${id === a.material ? ' selected' : ''}>${esc(weaponMaterialById.get(id)?.name || id)}</option>`).join('')}</select></label>`}
      <label>Magic <select data-ammo="${i}" data-field="enh">${[0, 1, 2, 3, 4, 5].map(n => `<option value="${n}"${n === (a.enh || 0) ? ' selected' : ''}>${n ? `+${n}` : 'none'}</option>`).join('')}</select></label>
      <p class="hint">${esc(formatGp(Math.round(ammoPiecePrice(ammo, a) * 100) / 100))} a piece${a.count ? `, ${esc(formatGp(Math.round(ammoPiecePrice(ammo, a) * a.count * 100) / 100))} in all (in the weapon's cost)` : ''}.
        ${ammo.powder ? 'Each shot includes a dose of black powder (10 gp). ' : launcherOf(w) === 'firearm' ? 'A cartridge holds its own powder. ' : ''}${mat ? `${esc(mat.name)}: ${esc(mat.notes)}` : ''}${a.enh ? ` Magic ammunition doesn’t add to the weapon’s own bonus: the higher counts.` : ''}</p>
      ${ammo.description ? `<details class="rules"><summary>About ${esc(ammo.name.toLowerCase())}</summary>${paragraphs(ammo.description)}</details>` : ''}` : ''}</div>`;
}
import { weaponMaterialsFor, weaponMaterialById } from './materials.js';
import { formatGp, formatLbs, priceChange, upgradeDiscount } from './equipment.js';
import { sellButton, sellItem } from './tab-equipment.js';
import { rollButton } from './roll-ui.js';


const WEAPON_FEATS = [
  ['focus', 'Weapon Focus', '+1 attack'],
  ['greaterFocus', 'Greater Weapon Focus', '+1 attack'],
  ['spec', 'Weapon Specialization', '+2 damage'],
  ['greaterSpec', 'Greater Weapon Specialization', '+2 damage'],
  ['impCrit', 'Improved Critical', 'double threat range'],
];
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const GROUP_TEXT = { unarmed: 'unarmed', light: 'light melee', 'one-handed': 'one-handed melee', 'two-handed': 'two-handed melee', ranged: 'ranged' };

function weaponDetails(w, withButton = true) {
  return `<h3>${esc(w.name)}</h3>
    <p class="hint">${esc(w.category)} · ${esc(GROUP_TEXT[w.group] || w.group || '')} · ${esc(sourceText(w))}</p>
    ${facts([
      ['Damage (Small / Medium / Large)', [w.damage.s, w.damage.m, w.damage.l].map(x => x || '—').join(' / ')],
      ['Critical', w.critical],
      ['Range', w.range_ft ? `${w.range_ft} ft.${w.thrown ? ' (thrown)' : ''}` : null],
      ['Type', w.type],
      ['Special', w.special.length ? w.special.join(', ') : null],
      ['Price', w.price_gp !== null ? formatGp(w.price_gp) : w.price],
      ['Weight', w.weight_lbs !== null ? formatLbs(w.weight_lbs) : null],
      ['Weapon Finesse', w.finesse ? 'can be used' : null],
    ])}
    ${withButton ? `<div class="slot-buttons"><button type="button" class="primary" data-add-weapon="${esc(w.id)}">Add to my weapons</button></div>` : ''}
    ${paragraphs(w.description) || '<p class="hint">The source has no description for this weapon.</p>'}`;
}

// A weapon in a popup, with Add to my weapons. back: reopens the Add a weapon list (after adding, and from Back to the list).
function popWeapon(app, id, back = null) {
  const w = app.data.weaponsById.get(id);
  if (!w) return;
  app.openDetail(w.name, weaponDetails(w, false), [
    { label: 'Add to my weapons', primary: true, run: () => { app.update({ weapons: [...app.state.weapons, newEntry(app, w)] }); if (back) back(); } },
    ...(back ? [{ label: 'Back to the list', run: back }] : [])]);
}
// Add a weapon: every weapon A to Z (simple, martial or exotic, how it's held, damage and price under the name), and Make
// a custom weapon.
function popWeaponPicker(app) {
  const have = new Set(app.state.weapons.map(e => e.id));
  const kind = c => String(c || '').replace(/ Weapons$/, '').replace(/s$/, '');
  pickList(app, { key: 'weapon', title: 'Add a weapon', placeholder: 'Search weapons by name', noun: 'weapons', limit: 500,
    items: () => app.data.weapons, mark: w => have.has(w.id),
    line: w => [kind(w.category), GROUP_TEXT[w.group] || w.group || '', w.damage.m ? `${w.damage.m} ${w.critical || ''}`.trim() : '', w.price_gp !== null ? formatGp(w.price_gp) : (w.price || '')].filter(Boolean).join(' · '),
    onPick: (id, back) => popWeapon(app, id, back),
    foot: '<p class="hint">Tap a weapon to read it and add it to My weapons. Not here? Make your own:</p>',
    actions: [{ label: 'Make a custom weapon', run: () => { wDraft = freshWeapon(); weaponCustomOpen = true; renderWeaponButtons(app); $('weapon-add-card').scrollIntoView({ block: 'start' }); } }] });
}

// The Add weapons card: Add a weapon (the list popup), and the Custom weapon builder when it's open.
let weaponCustomOpen = false;
let wDraft = null;  // the custom weapon being made or changed
const freshWeapon = () => ({ id: '', name: '', proficiency: 'martial', group: 'one-handed', damage: '1d8', threat: 20, multiplier: 2, type: 'S',
  range: 0, thrown: false, finesse: false, price: 0, weight: 0, notes: '', proficientMe: false, free: false });
function renderWeaponButtons(app) {
  $('weapon-add-buttons').innerHTML = '<button type="button" class="primary" data-weapon-choose>Add a weapon</button>';
  $('weapon-custom-wrap').hidden = !weaponCustomOpen;
  if (weaponCustomOpen) renderWeaponCustom();
}
function renderWeaponCustom() {
  wDraft ??= freshWeapon();
  const d = wDraft;
  const opt = (list, v) => list.map(([k, l]) => `<option value="${esc(String(k))}"${String(k) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('');
  $('weapon-custom-wrap').innerHTML = `<div class="custom-builder">
    <div class="custom-grid">
      <label>Name <input type="text" data-cw="name" value="${esc(d.name)}" placeholder="e.g. Moon blade" maxlength="60"></label>
      <label>Proficiency <select data-cw="proficiency">${opt([['simple', 'Simple'], ['martial', 'Martial'], ['exotic', 'Exotic']], d.proficiency)}</select></label>
      <label>Kind <select data-cw="group">${opt(CW_GROUPS, d.group)}</select></label>
      <label>Damage (Medium) <select data-cw="damage">${opt(CW_DICE.map(x => [x, x]), d.damage)}</select></label>
      <label>Threat <select data-cw="threat">${opt([[20, '20'], [19, '19–20'], [18, '18–20']], d.threat)}</select></label>
      <label>Critical <select data-cw="multiplier">${opt([[2, '×2'], [3, '×3'], [4, '×4']], d.multiplier)}</select></label>
      <label>Damage type <select data-cw="type">${opt(CW_TYPES.map(x => [x, x]), d.type)}</select></label>
      ${d.group === 'ranged' || d.thrown ? `<label>Range increment (ft.) <input type="number" data-cw="range" value="${d.range || 10}" min="5" step="5" inputmode="numeric"></label>` : ''}
      <label>Price (gp) <input type="number" data-cw="price" value="${d.price}" min="0" step="0.01" inputmode="decimal"></label>
      <label>Weight (lbs.) <input type="number" data-cw="weight" value="${d.weight}" min="0" step="0.5" inputmode="decimal"></label>
    </div>
    <div class="custom-grid">
      ${d.group !== 'ranged' ? `<label class="check-row"><input type="checkbox" data-cw="thrown"${d.thrown ? ' checked' : ''}> Can be thrown</label>` : ''}
      ${d.group !== 'ranged' ? `<label class="check-row"><input type="checkbox" data-cw="finesse"${d.finesse ? ' checked' : ''}> Weapon Finesse works with it</label>` : ''}
      ${d.id ? '' : `<label class="check-row"><input type="checkbox" data-cw="proficientMe"${d.proficientMe ? ' checked' : ''}> I'm proficient with it</label>
      <label class="check-row"><input type="checkbox" data-cw="free"${d.free ? ' checked' : ''}> Free (found or a gift: no gold)</label>`}
    </div>
    <label>Notes <textarea data-cw="notes" rows="2" maxlength="500" placeholder="What it looks like, special rules...">${esc(d.notes)}</textarea></label>
    <p class="hint">Medium damage ${esc(d.damage)}; Small ${esc(cwSizeDice(d.damage).s)}, Large ${esc(cwSizeDice(d.damage).l)}. ${d.id ? 'Changes apply to every one you have.' : 'It joins My weapons and the Custom Weapons list.'}</p>
    <div class="line-controls"><button type="button" class="primary" data-cw-save>${d.id ? 'Save changes' : 'Add to my weapons'}</button>
      <button type="button" data-cw-clear>${d.id ? 'Stop changing it' : 'Clear'}</button>
      ${d.id ? '<button type="button" data-cw-delete>Delete this weapon</button>' : ''}
      <button type="button" data-cw-cancel>Cancel</button></div></div>`;
}


const attackText = a => a.attacks.map(signed).join('/');

// Threat range and multiplier for the Roll buttons ("19-20/×2" -> 19, 2), with Improved Critical doubling the range.
// Threat range and multiplier, plus the extra damage dice the weapon's special abilities add. Keen and Improved
// Critical each double the threat range; they don't stack.
// end: which end of a double weapon (1 = the other end, which can have its own multiplier: "×3/×4").
function critOf(w, flags, have, entry = {}, end = 0) {
  const fx = abilityDamage(entry?.abilities || []);
  const doubled = (flags.impCrit && have.has('Improved Critical')) || fx.keen || flags.swashCrit;
  const threat = w.threat ? (doubled ? 21 - 2 * (21 - w.threat) : w.threat) : 20;
  const ends = [...String(w.critical || '').matchAll(/[x×]\s*(\d)/g)].map(m => Number(m[1]));
  const mult = (end && ends[1]) || w.multiplier || ends[0] || 2;
  return { threat, mult, extra: fx.hit, burst: fx.burst, doubled, fx };
}
const critText = (w, crit) => (crit.doubled ? improvedCritical(w) : w.critical) || '—';
const rollGroup = (label, a, crit) => ({ label, attacks: a.attacks, damage: a.damage, threat: crit.threat, mult: crit.mult,
                                         extra: crit.extra, burst: crit.burst });
const usedText = a => (a.used.length ? ` <span class="muted">(${esc(a.used.join(', '))})</span>` : '');

// Everything weaponAttack needs that comes from the character rather than the weapon.
function combatContext(app, view) {
  const proficient = proficiencyTest(view.classes, view.race);
  // Unarmed strike damage from the monk or brawler table (the higher class level).
  const unarmedFrom = view.counts.filter(e => [...MONK_IDS, 'brawler'].includes(e.cls.id)).sort((a, b) => b.level - a.level)[0];
  const unarmed = unarmedFrom
    ? unarmedForSize(unarmedFrom.cls.progression[unarmedFrom.level - 1]?.other?.['Unarmed Damage'], view.size) : null;
  // Flurry of blows: monk (from 1st level) or brawler's flurry (from 2nd). Monk levels count as BAB for it.
  const flurryFrom = view.counts.find(e => MONK_IDS.includes(e.cls.id)) || view.counts.find(e => e.cls.id === 'brawler' && e.level >= 2);
  // Talented monk (third-party): its fighting style weapons use the specialty attack bonus, and its flurry of blows edge
  // adds attacks with them (all at -2).
  const tm = view.tm;
  const tmStyle = w => !!tm && styleWeapon(tm.picks, w, view.archFx?.picks?.adaptive || []);
  const tmBab = babList(view.stats.bab[0] + (tm?.specialty || 0));
  const tmFlurry = tm && tm.picks.some(p => p.name === 'Flurry of Blows')
    ? { kind: 'talented-monk', name: 'Flurry of blows', penalty: -2, babs: tmFlurryBabs(tmBab, tm.level), weapons: tmStyle } : null;
  const flurry = !flurryFrom ? tmFlurry : flurryFrom ? {
    kind: flurryFrom.cls.id,
    name: flurryFrom.cls.id === 'brawler' ? "Brawler's flurry" : 'Flurry of blows',
    // The unchained monk's flurry has no attack penalty.
    penalty: flurryFrom.cls.id === 'monk-unchained' ? 0 : -2,
    babs: flurryBabs(flurryFrom.cls.id, flurryFrom.level, flurryFrom.cls.progression[flurryFrom.level - 1].bab[0], view.stats.bab[0]),
  } : null;
  // Weapon feats taken for a weapon on the Feats tab ("Weapon Focus (longsword)"). Once a feat has a weapon chosen,
  // it applies to that weapon automatically; the check boxes stay for feats with no weapon chosen.
  const weaponChoices = view.featChoices.filter(c => c.kind === 'weapon' && c.value);
  const chosenFor = feat => new Set(weaponChoices.filter(c => c.feat === feat).map(c => c.value));
  // A swashbuckler's weapon training (5th) gives the Improved Critical benefit with light or one-handed piercing weapons.
  const swash = view.counts.find(c => c.cls.id === 'swashbuckler')?.level || 0;
  const flagsFor = (e, w) => ({ ...Object.fromEntries(WEAPON_FEATS.map(([key, feat]) =>
    [key, chosenFor(feat).size ? chosenFor(feat).has(w.id) : !!e[key]])),
    swashCrit: swash >= 5 && ['light', 'one-handed'].includes(w.group) && /P/.test(w.type || '') });
  const byFeat = w => chosenFor('Exotic Weapon Proficiency').has(w.id) || chosenFor('Martial Weapon Proficiency').has(w.id);
  // A kensai's chosen weapon (archetype-choices.js).
  const byArchetype = w => (view.archFx?.proficient || []).includes(w.id) || (view.deityWeapons || []).includes(w.id);
  // Heirloom Weapon (trait), with proficiency chosen as its benefit.
  const byTrait = w => heirloomFor(view.traits, app.state.traitPicks, w.id).proficient;
  // Ki: extra attack switched on (Character tab): one more attack at the highest bonus in a full attack.
  const kiExtra = !!(app.state.combat.kiFlurry && (view.defenseOpts?.monk?.kiPool || view.defenseOpts?.ninja));
  // Haste (or blessing of fervor's extra attack, or a speed weapon: entry): one more at the highest bonus too.
  const withKi = (babs, entry) => {
    const more = (kiExtra ? 1 : 0) + (hasteAttack(view.buffs, entry?.abilities) ? 1 : 0);
    return more ? [...Array(more).fill(babs[0]), ...babs] : babs;
  };
  // Spell combat and spellstrike (magus and its archetypes, phantom blade, arrowsong minstrel: spell-strike.js): a row
  // under each weapon they can use (spellCombatFor), with the spell chosen for them (popSpellstrike) and its damage.
  const ssRules = strikeRules(app, view);
  const ss = ssRules ? strikeSpell(app, view, ssRules) : null;
  const closeRange = hasCloseRange(app);
  const spellCombatFor = (a, weapon, title, crit) => {
    if (!ssRules) return null;
    const combat = !!ssRules.combat && WEAPON_KINDS[ssRules.combat.weapons](weapon);
    const kinds = strikeKinds(ssRules, weapon, closeRange);
    const sc = spellCombatAttacks(a, { combat, on: !!app.state.combat.spellCombat, kinds, spellKind: ss?.kind || '', ranged: weapon.group === 'ranged' });
    if (!sc) return null;
    const sName = ss?.spell.name || '';
    const ranged = weapon.group === 'ranged';
    const strikeGroup = sc.spellstrike
      ? { ...spellstrikeRoll('', rollGroup('', { ...a, attacks: [sc.spell] }, crit), ss?.damage, sName).groups[0], label: `Spellstrike${sName ? `: ${sName}` : ' (plus the spell)'}` }
      : { label: `Touch spell${sName ? `: ${sName}` : ''}`, attacks: [sc.spell], damage: ss?.damage || '', ...(ss?.damage ? { critMult: 2 } : {}) };
    const spellWord = sc.spellstrike ? 'spellstrike' : `${ranged ? 'ranged' : 'melee'} touch`;
    return { ...sc, spellName: sName, spellDamage: ss?.damage || '',
      label: sc.combat ? 'Spell combat' : 'Spellstrike',
      text: sc.combat ? `${sc.attacks.map(signed).join('/')}, ${spellWord} ${signed(sc.spell)}` : `${signed(sc.spell)}`,
      // The damage: the weapon's, and on the spellstrike the spell's too.
      damage: sc.combat || !sc.spellstrike ? `${a.damage}${ss?.damage ? `, ${sc.spellstrike ? 'spellstrike' : 'spell'} +${ss.damage}` : ''}`
        : `${a.damage}${ss?.damage ? ` + ${ss.damage}` : ''}`,
      note: sc.combat ? (sc.spellstrike ? 'every attack −2, plus one more with the weapon to deliver the spell (its damage and the spell’s)'
        : `every attack −2, plus a ${ranged ? 'ranged' : 'melee'} touch attack to deliver the spell`)
        : 'cast the spell, then its free attack is made with this weapon at its highest bonus (its damage and the spell’s)',
      spec: { title: `${title}: ${sc.combat ? 'spell combat' : 'spellstrike'}${sName ? ` with ${sName}` : ''}`,
        groups: [...(sc.combat ? [rollGroup('Weapon', { ...a, attacks: sc.attacks }, crit)] : []), strikeGroup] } };
  };
  return { proficient: w => proficient(w) || byFeat(w) || byArchetype(w) || byTrait(w) || tmStyle(w), unarmed, flurry, chosenFor, flagsFor, smites: smite(view.stats), withKi,
           tmStyle, tmBab, spellCombatFor,
           armorPenalty: armorAttackPenalty(view.gear, view.haveFeats) };
}
// Spell combat and spellstrike (spell-strike.js): who has them and with what; null for a character without them.
const strikeRules = (app, view) => spellStrikeRules(view.counts, app.state.archetypes || {});
const hasCloseRange = app => Object.entries(app.state.talents || {}).some(([slot, id]) => slot.startsWith('magus|') && id === 'close-range');
// A spell's attack for spellstrike: its touch line ('melee touch' or 'ranged touch'), or 'curse' for a curse spell
// without one (a hexcrafter's accursed strike); with its damage at the caster level ('' with no damage roll).
// (A spell that hits on its own, as magic missile, has no attack to deliver.)
function spellStrikeLine(spell, ctx, rules) {
  const rolled = (spell.actions || []).some(a => (a.kind === 'melee touch' || a.kind === 'ranged touch') && !a.auto_hit);
  const l = rolled && spellLines(spell, ctx).find(x => x.kind === 'melee touch' || x.kind === 'ranged touch');
  if (l) return { kind: l.kind, damage: l.spellDamage || '' };
  return rules?.curse && /curse/i.test(spell.descriptors || '') ? { kind: 'curse', damage: '' } : null;
}
// The spell chosen for them (state.spellstrike, a spell id): { spell, kind, damage }, or null with none chosen.
function strikeSpell(app, view, rules) {
  const id = app.state.spellstrike;
  const c = view.casting?.casting?.find(x => x.cls.id === rules.cls);
  const spell = id && c && app.data.spells?.find(s => s.id === id);
  if (!spell) return null;
  const l = spellStrikeLine(spell, casterSpellContext(view, c), rules);
  return l && { spell, ...l };
}
const casterSpellContext = (view, c) => spellContext({ cls: c.cls, effectiveLevel: c.effectiveLevel, stats: view.stats, size: view.size,
  featChoices: view.featChoices, flawMelee: view.flawFx?.melee || 0, flawRanged: view.flawFx?.ranged || 0, haveFeats: view.haveFeats,
  schoolBonus: view.schoolBonus, intensified: view.intensified });

// Choose the spell for spell combat and spellstrike (Character tab Actions, or the Weapons tab): the spells of that class
// (magus, spiritualist, bard) with an attack its weapons can deliver (melee touch; ranged touch for ranged spellstrike or
// the Close Range arcana; curse spells for a hexcrafter), from those chosen and today's prepared ones, lowest level first,
// each with its damage at the caster level. back: a function that opens the Actions popup again.
export async function popSpellstrike(app, back = null) {
  if (!app.data.spells) await app.loadSpells();
  const view = app.view;
  const rules = strikeRules(app, view);
  const c = rules && view.casting?.casting?.find(x => x.cls.id === rules.cls);
  if (!c) return;
  const cid = rules.cls;
  const ctx = casterSpellContext(view, c);
  const closeRange = hasCloseRange(app);
  // Every spell attack any of their weapons can deliver (or a plain touch attack, in spell combat before spellstrike).
  const kinds = new Set(rules.strikes.flatMap(x => x.kinds));
  if (closeRange && rules.strikes.some(x => x.weapons === 'melee')) kinds.add('ranged touch');
  if (rules.combat) kinds.add(rules.combat.weapons === 'ranged' ? 'ranged touch' : 'melee touch');
  if (rules.curse) kinds.add('curse');
  const prepared = Object.values(app.state.prepared?.[cid] || {}).flat().map(x => x.id).filter(Boolean);
  const ids = new Set([...(app.state.spells || []), ...prepared]);
  const list = app.data.spells.filter(s => ids.has(s.id) && s.levels?.[cid] !== undefined).map(s => {
    const l = spellStrikeLine(s, ctx, rules);
    return l && kinds.has(l.kind) && { s, ...l };
  }).filter(Boolean).sort((x, y) => x.s.levels[cid] - y.s.levels[cid] || x.s.name.localeCompare(y.s.name));
  const now = app.state.spellstrike;
  const kindText = { 'melee touch': 'melee touch', 'ranged touch': 'ranged touch', curse: 'curse (accursed strike)' };
  const rows = list.map(({ s, kind, damage }) => `<button type="button" data-ss-spell="${esc(s.id)}" aria-pressed="${s.id === now}">
    <b>${s.id === now ? '✓ ' : ''}${esc(s.name)}</b><small>${s.levels[cid] ? `${s.levels[cid]}${['th', 'st', 'nd', 'rd'][s.levels[cid]] || 'th'} level` : 'cantrip'} · ${esc(kindText[kind])}${damage ? ` · ${esc(damage)}` : ''}</small></button>`).join('');
  app.openDetail(rules.combat ? 'Spell for spell combat' : 'Spell for spellstrike', `<p class="hint">The spell you deliver with your weapon. Its damage is added to
      ${rules.strikes.length ? 'the spellstrike (made with your weapon; on a confirmed critical the spell’s damage is doubled)' : 'the touch attack'}
      on the ${rules.combat ? 'Spell combat' : 'Spellstrike'} row under each weapon that can deliver it, and to its roll.</p>
    ${rows ? `<div class="pick-column">${rows}</div>` : `<p class="hint">No spells it can deliver among your ${esc(c.cls.name.toLowerCase())} spells yet (Spells tab).</p>`}
    ${now ? '<p><button type="button" data-ss-spell="">No spell chosen</button></p>' : ''}`,
    back ? [{ label: 'Back to actions', run: back }] : []);
  const body = $('detail-body');
  body.querySelectorAll('[data-ss-spell]').forEach(b => b.addEventListener('click', () => {
    app.update({ spellstrike: b.dataset.ssSpell });
    if (back) back(); else $('detail-dialog').close();
  }));
}

// Levels in the classes holding the Titan Mauler (barbarian) and Titan Fighter archetypes, for big weapons.
function titanLevels(app, view) {
  const levelWith = id => view.counts.filter(c => (app.state.archetypes[c.cls.id] || []).includes(id)).reduce((n, c) => n + c.level, 0);
  return bigWeaponRules({ titanMauler: levelWith('barbarian-titan-mauler'), titanFighter: levelWith('fighter-titan-fighter') });
}

// The highest trait bonus on attack and on damage already counted with this weapon from Active effects' trait switches
// (Giant Slayer switched on): a weapon trait's bonus doesn't stack with it.
function switchedTraitBonus(view, w) {
  const melee = w.group !== 'ranged';
  const best = targets => Math.max(0, ...(view.traitSwitches || []).filter(s => s.on)
    .flatMap(s => [s.effect, ...s.effect.more]).filter(p => targets.includes(p.target)).map(p => p.value));
  return { attack: best(['attack', melee ? 'melee-attack' : 'ranged-attack']), damage: best(['damage', ...(melee ? ['melee-damage'] : [])]) };
}

// Ki weapons applies to this weapon: a talented monk with the talent, switched on, and an unarmed strike or a weapon of
// its fighting styles.
function kiWeaponsOn(app, view, w) {
  return !!app.state.kiWeapons?.on && !!view.tm?.picks.some(p => p.name === 'Ki Weapons')
    && (w.id === 'unarmed-strike' || styleWeapon(view.tm.picks, w, view.archFx?.picks?.adaptive || []));
}

// The weapon bonds switched on for this weapon entry (the one chosen in the bond's popup, or any of the same weapon).
function bondsOn(app, view, e) {
  return (view.bonds || []).filter(b => {
    const c = app.state.weaponBonds?.[b.id];
    const target = c?.on && app.state.weapons[c.weapon];
    return target && (target === e || target.id === e.id);
  });
}

function attackArgs(app, view, ctx, e) {
  const w = app.data.weaponsById.get(e.id);
  // A weapon made for another size: its own damage dice, -2 per size step, and its handedness shifted (with the Titan
  // Mauler's and Titan Fighter's rules for big weapons).
  const sized = sizedWeapon(w, e.size, view.size, titanLevels(app, view), !!e.jotungrip, !!e.lace);
  // Ki weapons switched on (talented monk, Character tab): its enhancement and abilities on unarmed strikes and style weapons.
  if (kiWeaponsOn(app, view, w)) e = kiWeaponsEntry(e, app.state.kiWeapons);
  // Arcane pool, divine bond, fiendish boon, sacred weapon switched on for this weapon (Character tab).
  for (const b of bondsOn(app, view, e)) e = bondEntry(e, app.state.weaponBonds[b.id]);
  return {
    // Arcane archer enhance arrows: arrows fired from a bow are +1 at least.
    weapon: sized.weapon, entry: { ...e, ...ctx.flagsFor(e, w),
      ...(view.counts.some(c => c.cls.id === 'arcane-archer') && launcherOf(w) === 'bow' ? { ammo: { ...(e.ammo || { id: 'enhance-arrows' }), enh: Math.max(1, e.ammo?.enh || 0) } } : {}) }, bab: ctx.withKi(ctx.tmStyle(w) ? ctx.tmBab : view.stats.bab, e), mod: view.stats.mod, sizeAttack: SIZE_AC[view.size] ?? 0,
    size: sized.diceSize, misfit: sized.penalty, sized, haveFeats: view.haveFeats, proficient: ctx.proficient(w) || !!e.proficient,
    armorPenalty: ctx.armorPenalty, unarmedDamage: w.id === 'unarmed-strike' && ctx.unarmed ? ctx.unarmed : null,
    options: app.state.combat,
    // Weapon training: the fighter's groups (picked at 5th, 9th, 13th, 17th, in that order) and the swashbuckler's.
    // Slashing Grace / Fencing Grace: Dexterity instead of Strength on damage with that weapon.
    training: [...weaponTraining(view.counts, w, [5, 9, 13, 17].map(lv => app.state.talents[`fighter|weapon-training|${lv}`] || ''),
      { mod: view.stats.mod, picks: view.archFx?.picks }),
      ...[graceRow(sized.weapon, view.haveFeats, view.featChoices.filter(c => c.feat === 'Slashing Grace').map(c => c.value), view.stats.mod)].filter(Boolean),
      // Traits' bonuses with this weapon (River Rat: +1 damage with a dagger), less a trait bonus already switched on.
      ...traitWeaponRows(view.traits, w, e, view.size, switchedTraitBonus(view, w), app.state.traitPicks),
      // Linnorm Style switched on (Combat options): Wisdom on unarmed damage.
      ...(w.id === 'unarmed-strike' && app.state.combat.linnormStyle ? linnormRows(view.haveFeats, view.stats.mod) : [])],
    // Warpriest sacred weapon / brawler close weapon mastery dice.
    // Talented monk deadly strikes: its table's die with fighting style weapons, if better.
    minDice: classWeaponDice(view.counts, w, { focus: view.archFx?.picks?.focus, size: view.size })?.dice
      || (ctx.tmStyle(w) && view.tm.picks.some(p => p.name === 'Deadly Strikes') ? deadlyStrikesDie(view.tm.level, view.size, simpleCritical(w)) : null),
    // Power Attack / Deadly Aim grow with the real BAB, even in a flurry (where monk levels count as BAB).
    powerBab: view.stats.bab[0],
    // Active effects' bonuses on attack and damage rolls (bless, divine favor...).
    // Flaws: Noncombatant (melee) and Shaky (ranged) attack penalties.
    // Melee-only effects (an unchained barbarian's rage) on melee weapons.
    effectAttack: view.stats.fx.attack + (w.group === 'ranged' ? view.flawFx.ranged + (view.stats.fx['ranged-attack'] || 0) : view.flawFx.melee + (view.stats.fx['melee-attack'] || 0)),
    effectDamage: view.stats.fx.damage + (w.group === 'ranged' ? 0 : view.stats.fx['melee-damage'] || 0) + bladeStrikeOn(app, view, e),
  };
}

// A bladebound magus's magus level (0 without the archetype), and a kensai's.
const archLevel = (app, view, arch) => ((app.state.archetypes.magus || []).includes(arch) ? view.counts.find(c => c.cls.id === 'magus')?.level || 0 : 0);
const isBlackBlade = e => e?.classGear === 'magus-bladebound:blade';
// Black blade strike switched on (Character tab): its damage bonus on the black blade.
const bladeStrikeOn = (app, view, e) => (app.state.bladeStrike && isBlackBlade(e) ? bladeStrikeBonus(archLevel(app, view, 'magus-bladebound')) : 0);

// Rolls a trait adds with one weapon (Heirloom Weapon, or Bullied with unarmed strikes): an attack of opportunity with
// it (one attack at your highest bonus, +1 trait bonus) or the combat maneuver chosen for it (CMB, with Improved feats,
// +2 trait bonus). A trait bonus already counted (a trait switch on, River Rat...) doesn't stack: only the higher one
// counts. Also a monk's unarmed extras: ki strike (the damage reduction it overcomes, no roll), Jabbing Style's extra
// damage, and a talented monk's ki weapons (up to +3 enhancement for 3 ki).
// [{ label, text, damage, note, spec (null: nothing to roll) }] for the Weapons tab and the Character tab's Actions.
function traitRolls(app, view, w, args, crit, weaponName) {
  const h = heirloomFor(view.traits, app.state.traitPicks, w.id);
  const bullied = w.id === 'unarmed-strike' && view.traits.some(t => t?.id === 'bullied') ? 1 : 0;
  const out = [];
  const aoo = Math.max(h.aoo, bullied);
  if (aoo) {
    const already = Math.max(switchedTraitBonus(view, w).attack, ...args.training.filter(t => /^Trait:/.test(t.label) && t.on !== 'damage').map(t => t.value));
    const add = Math.max(0, aoo - already);
    const a = weaponAttack({ ...args, bab: [args.bab[0]], penalty: (args.penalty || 0) + add });
    out.push({ label: 'Attack of opportunity', text: attackText(a), damage: a.damage, note: `${h.aoo >= bullied ? 'Heirloom Weapon' : 'Bullied'}: +${aoo} trait bonus${add < aoo ? ', not stacking with your other trait bonus' : ''}`,
      spec: { title: `${weaponName}: attack of opportunity`, groups: [rollGroup('', a, crit)] } });
  }
  const unarmed = w.id === 'unarmed-strike';
  const ki = kiStrike(view.counts, { alignment: app.state.alignment, kiPool: !!view.tm?.picks.some(p => p.name === 'Ki Pool') });
  if (ki && (unarmed || (ki.allAttacks && view.tm && styleWeapon(view.tm.picks, w, view.archFx?.picks?.adaptive || [])))) {
    out.push({ label: 'Ki strike', text: '', damage: '', note: `overcomes DR/${ki.kinds.join(', ')} while you have ki · ${ki.from}`, spec: null });
  }
  if (unarmed) {
    for (const j of unarmedStyleDamage(view.haveFeats)) {
      out.push({ label: j.label, text: '', damage: `+${j.dice}`, note: j.note, spec: { title: `${weaponName}: ${j.label}`, groups: [{ attacks: [], damage: j.dice, word: 'extra damage' }] } });
    }
  }
  if (unarmed && (view.buffs || []).some(b => b.id === 'ethereal-fists' && b.on !== false)) {
    out.push({ label: 'Ethereal fists', text: '', damage: '', note: 'hits ethereal creatures normally (no miss chance from etherealness)', spec: null });
  }
  if (kiWeaponsOn(app, view, w)) {
    out.push({ label: 'Ki weapons on', text: '', damage: '', note: `${kiWeaponsText(app.state.kiWeapons)}: counted in this weapon's numbers this round`, spec: null });
  }
  // Kensai perfect strike (4th) with the chosen weapon: on a hit, 1 arcane pool point for its most damage; on a
  // confirmed critical, 2 points for 1 more on the multiplier. Use takes a point (tap it twice for the critical).
  if (archLevel(app, view, 'magus-kensai') >= 4 && app.state.archChoices['magus-kensai:weapon'] === w.id) {
    const most = maxDamage(weaponAttack(args).damage);
    out.push({ label: 'Perfect strike', text: '', damage: '', spec: null, use: 'Arcane pool',
      note: `on a hit, 1 arcane pool point: ${most !== null ? `${most} damage, ` : ''}the weapon's dice maximized (not extra dice, spellstrike or a critical) · on a confirmed critical, 2 points: ×${crit.mult + 1} instead of ×${crit.mult}` });
  }
  // The black blade's powers (bladebound): black blade strike as a switch (on: counted in the numbers), the others with Use.
  const blade = archLevel(app, view, 'magus-bladebound');
  if (isBlackBlade(args.entry)) {
    for (const p of blackBladePowers(blade)) {
      const on = p.id === 'strike' && !!app.state.bladeStrike;
      out.push({ label: p.name, text: '', damage: '', spec: null, ...(p.id === 'strike' ? { toggle: { key: 'bladeStrike', on } } : { use: 'Black blade arcane pool' }),
        note: on ? `on: +${bladeStrikeBonus(blade)} damage, counted in this weapon's numbers (1 minute)` : p.note });
    }
  }
  for (const b of bondsOn(app, view, args.entry || {})) {
    out.push({ label: `${b.name} on`, text: '', damage: '', note: `${bondText(app.state.weaponBonds[b.id])}: counted in this weapon's numbers`, spec: null });
  }
  if (h.maneuver) {
    const m = combatManeuvers(view.stats, view.size, view.haveFeats);
    const name = h.maneuver.name;
    const base = (name && m.maneuvers.find(x => x.name.toLowerCase() === name)?.cmb) ?? m.cmb;
    const already = Math.max(0, ...(view.traitSwitches || []).filter(s => s.on).flatMap(s => [s.effect, ...s.effect.more]).filter(p => p.target === 'cmb').map(p => p.value));
    const total = base + Math.max(0, h.maneuver.bonus - already);
    const label = name ? `${name[0].toUpperCase()}${name.slice(1)} with it` : 'Combat maneuver with it';
    out.push({ label, text: total >= 0 ? `+${total}` : String(total), damage: '', note: `CMB, Heirloom Weapon +${h.maneuver.bonus}${name ? '' : ': choose the maneuver in the trait slot'}`,
      spec: { title: `${weaponName}: ${name || 'combat maneuver'}`, check: name ? `${label} (CMB)` : 'CMB', groups: [{ attacks: [total] }] } });
  }
  return out;
}

// The effect bonuses on a weapon's attack and damage rolls, named, for Details popups: active effects plus a flaw's
// penalty (Noncombatant on melee attacks, Shaky on ranged ones).
function weaponEffects(app, w) {
  const v = app.view;
  const flaw = w.group === 'ranged' ? v.flawFx.ranged : v.flawFx.melee;
  const melee = w.group !== 'ranged';
  return [...activeBonuses(v.buffs, v.customAll).filter(x => x.target === 'attack' || x.target === 'damage'
            || (melee && (x.target === 'melee-attack' || x.target === 'melee-damage')) || (!melee && x.target === 'ranged-attack'))
          .map(x => ({ ...x, target: x.target.replace(/^(melee|ranged)-/, '') })),
          ...(flaw ? [{ target: 'attack', source: w.group === 'ranged' ? 'Shaky (flaw)' : 'Noncombatant (flaw)', type: 'untyped', value: flaw }] : [])];
}

// What the Combat options card's Details buttons show, filled when it's drawn.
const combatWhy = new Map();

function showCombatWhy(app, key) {
  const d = combatWhy.get(key);
  if (!d) return;
  const table = (rows, total) => `<table class="skill-why"><tbody>${rows.map(r => `<tr><td>${esc(r.label)}</td><td class="num">${esc(r.text)}</td></tr>`).join('')}</tbody>
    ${total !== undefined ? `<tfoot><tr><td><b>Total</b></td><td class="num"><b>${esc(total)}</b></td></tr></tfoot>` : ''}</table>`;
  const body = d.sections ? d.sections.map(([h, rows, total]) => `<h3>${esc(h)}</h3>${table(rows, total)}`).join('') : table(d.rows, d.total);
  app.openDetail(d.title, body + (d.note ? `<p class="hint">${esc(d.note)}</p>` : ''));
}

// What each combat switch (Power Attack, Deadly Aim, Point-Blank Shot, Rapid Shot) does at the character's base attack
// bonus, for its Details popup.
function fillCombatWhy(view) {
  const step = powerAttackStep(view.stats.bab[0]);
  const bab = view.stats.bab[0];
  const stepRow = { label: `Your base attack bonus +${bab}: 1 step, +1 more at +4 and every 4 after`, text: `${step} step${step === 1 ? '' : 's'}` };
  combatWhy.set('powerAttack', { title: 'Power Attack', rows: [stepRow,
    { label: 'Melee attack rolls', text: `−${step}` }, { label: 'Damage, one-handed or light weapon', text: `+${2 * step}` },
    { label: 'Damage, weapon in two hands (× 1½)', text: `+${3 * step}` }, { label: 'Damage, off-hand weapon (× ½)', text: `+${step}` }],
    note: 'Melee only. It applies to every melee attack until your next turn; switch it off for attacks you need to land.' });
  combatWhy.set('deadlyAim', { title: 'Deadly Aim', rows: [stepRow,
    { label: 'Ranged attack rolls', text: `−${step}` }, { label: 'Damage', text: `+${2 * step}` }],
    note: 'Ranged only; it doesn\u2019t apply to touch attacks or effects that don\u2019t deal hit point damage.' });
  combatWhy.set('pointBlank', { title: 'Point-Blank Shot', rows: [{ label: 'Ranged attack rolls', text: '+1' }, { label: 'Ranged damage', text: '+1' }],
    note: 'Only against a target within 30 feet: switch it on for those shots.' });
  combatWhy.set('rapidShot', { title: 'Rapid Shot', rows: [{ label: 'One more ranged attack at your highest bonus', text: '+1 attack' },
    { label: 'Every ranged attack this round', text: '−2' }], note: 'Only as part of a full attack with a ranged weapon.' });
}

// A combat switch's Details from another tab (the Character tab's Attacks card).
export function showCombatSwitch(app, key) {
  fillCombatWhy(app.view);
  showCombatWhy(app, key);
}

// The Combat options card: Power Attack, Deadly Aim and Rapid Shot switches (only for feats the character has)
// and two-weapon fighting with the weapons chosen for each hand.
function renderCombat(app, view, ctx) {
  const { state, data } = app;
  const have = new Set(view.haveFeats);
  const step = powerAttackStep(view.stats.bab[0]);
  const switches = [
    ['powerAttack', 'Power Attack', `−${step} melee attack, +${2 * step} damage (+${3 * step} two-handed, +${step} off-hand)`],
    ['deadlyAim', 'Deadly Aim', `−${step} ranged attack, +${2 * step} damage`],
    ['rapidShot', 'Rapid Shot', 'one more ranged attack, −2 on all of them'],
    ['pointBlank', 'Point-Blank Shot', 'target within 30 ft.: +1 ranged attack and damage'],
  ].filter(([, feat]) => have.has(feat));
  fillCombatWhy(view);
  $('combat-switches').innerHTML = switches.map(([key, feat, what]) =>
    `<label class="check-row"><input type="checkbox" data-combat="${key}" ${state.combat[key] ? 'checked' : ''}> Use ${esc(feat)} <span class="muted">(${esc(what)})</span>
      <button type="button" class="skill-details q-details" data-combat-why="${key}" aria-label="What ${esc(feat)} does" title="Details">?</button></label>`).join('')
    // Class attack switches (a magus's spell combat, a cavalier's mounted charge), the same ones as on the Character tab.
    + defenseSwitches(view.defenseOpts).filter(s => s.attack).map(s =>
    `<label class="check-row"><input type="checkbox" data-combat="${esc(s.key)}" data-class-switch="1" ${state.combat[s.key] ? 'checked' : ''}> Use ${esc(s.feat ? s.label : s.label.toLowerCase())} <span class="muted">(${esc(s.what)})</span>
      <button type="button" class="skill-details q-details" data-defense-why="${esc(s.key)}" aria-label="What ${esc(s.label)} does" title="Details">?</button></label>`).join('')
    || '<p class="hint">Power Attack, Deadly Aim, Rapid Shot and Point-Blank Shot switches appear here once you have those feats (spell combat and mounted charge with the magus and cavalier classes).</p>';

  // Hands: every carried weapon except ranged ones; the off hand can also be the other end of a double weapon.
  const melee = state.weapons.map((e, i) => [i, e, data.weaponsById.get(e.id)]).filter(([, , w]) => w && w.group !== 'ranged');
  const name = (e, w) => weaponLabel(w, e);
  const mainOpts = melee.map(([i, e, w]) => [String(i), name(e, w)]);
  const mainIndex = state.combat.main === '' ? null : Number(state.combat.main);
  const mainEntry = mainIndex !== null ? state.weapons[mainIndex] : null;
  const mainWeapon = mainEntry && data.weaponsById.get(mainEntry.id);
  const offOpts = [
    ...(mainWeapon && isDouble(mainWeapon) ? [[`${mainIndex}:1`, `Other end of the ${mainWeapon.name}`]] : []),
    ...melee.filter(([i, e, w]) => i !== mainIndex && sizedWeapon(w, e.size, view.size).weapon.group !== 'two-handed').map(([i, e, w]) => [String(i), name(e, w)]),
  ];
  const select = (id, opts, value) => `<select id="${id}"><option value="">—</option>${opts.map(([v, t]) =>
    `<option value="${v}"${v === value ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  $('twf-hands').innerHTML = melee.length
    ? `<label>Main hand ${select('twf-main', mainOpts, state.combat.main)}</label>
       <label>Off hand ${select('twf-off', offOpts, state.combat.off)}</label>`
    : '<p class="hint">Add melee weapons below to fight with two.</p>';

  const offValue = offOpts.some(([v]) => v === state.combat.off) ? state.combat.off : '';
  if (!mainWeapon || !offValue) { $('twf-result').innerHTML = ''; return; }
  const [offIndex, offEnd] = offValue.split(':').map(Number);
  const offEntry = state.weapons[offIndex];
  // Each hand keeps its own proficiency and unarmed damage.
  const offArgs = attackArgs(app, view, ctx, offEntry);
  const mainArgs = attackArgs(app, view, ctx, mainEntry);
  const r = twoWeaponAttack({
    ...mainArgs,
    main: { weapon: mainArgs.weapon, entry: mainArgs.entry, end: 0 },
    off: { weapon: offArgs.weapon, entry: offArgs.entry, end: offEnd || 0, proficient: offArgs.proficient,
           unarmedDamage: offArgs.unarmedDamage },
  });
  const off = r.off;
  const spec = { title: 'Two-weapon full attack', groups: [
    rollGroup('Main hand', r.main, critOf(mainWeapon, ctx.flagsFor(mainEntry, mainWeapon), have, mainArgs.entry)),
    rollGroup('Off hand', off, critOf(offArgs.weapon, ctx.flagsFor(offEntry, offArgs.weapon), have, offArgs.entry, offEnd || 0)),
  ] };
  // The two hands' attacks in pieces, for their Details popups.
  const effects = weaponEffects(app, mainArgs.weapon);
  const hasTwf = have.has('Two-Weapon Fighting');
  for (const [key, hand, label, offWeapon] of [['main', r.main, 'Main hand', false], ['off', off, 'Off hand', true]]) {
    const b = attackBreakdown(hand, { penaltyLabel: 'Two-weapon fighting penalty', effects });
    combatWhy.set(key, { title: `${label}: ${attackText(hand)}, ${hand.damage}`, sections: [
      ['Attack roll', b.attackRows.map(x => ({ label: x.label, text: x.text ?? signed(x.value) })), signed(b.attackTotal)],
      ['Damage', [{ label: 'Weapon dice', text: hand.parts.dice || '—' }, ...b.damageRows.map(x => ({ label: x.label, text: x.text ?? signed(x.value) }))], hand.damage]],
      note: offWeapon ? `Off-hand attacks: one, a second at −5 with Improved Two-Weapon Fighting and a third at −10 with Greater. Off-hand damage adds ${have.has('Double Slice') ? 'full Strength (Double Slice)' : 'half Strength'}.` : '' });
  }
  combatWhy.set('penalties', { title: 'Two-weapon fighting penalties', rows: [
    { label: 'Normal: main hand / off hand', text: '−6 / −10' },
    { label: `Off-hand weapon is light${r.offLight ? ' (yes)' : ' (no)'}: 2 less each`, text: r.offLight ? '−4 / −8' : '—' },
    { label: `Two-Weapon Fighting feat${hasTwf ? ' (you have it)' : ' (you don\u2019t have it)'}: main hand 2 less, off hand 6 less`, text: hasTwf ? 'applied' : '—' },
  ], total: `${r.penalties.main} / ${r.penalties.off}`, note: 'A double weapon\u2019s other end counts as a light off-hand weapon.' });
  const whyBtn = (key, what) => ` <button type="button" class="skill-details q-details" data-combat-why="${key}" aria-label="${esc(what)}" title="Details">?</button>`;
  $('twf-result').innerHTML = `<dl class="facts attack-line">
      <dt>Main hand</dt><dd><b>${esc(attackText(r.main))}</b>, ${esc(r.main.damage)}${usedText(r.main)}${whyBtn('main', 'What adds to the main-hand attack')}</dd>
      <dt>Off hand</dt><dd><b>${esc(attackText(off))}</b>, ${esc(off.damage)}${usedText(off)}${whyBtn('off', 'What adds to the off-hand attack')}</dd>
    </dl>
    <div class="slot-buttons">${rollButton(spec, 'Roll full attack')}</div>
    <p class="hint">Penalties ${r.penalties.main} main hand, ${r.penalties.off} off hand
      (${r.offLight ? 'light off-hand weapon' : 'off-hand weapon isn\'t light'}${have.has('Two-Weapon Fighting') ? ', Two-Weapon Fighting' : ', no Two-Weapon Fighting feat'}).
      Off-hand damage adds ${have.has('Double Slice') ? 'full Strength (Double Slice)' : 'half Strength'}.${whyBtn('penalties', 'How the two-weapon penalties are worked out')}</p>`;
}

// The character's weapons, each with its quality, feats, proficiency, attack bonus and damage.
// A Details button for one part of a weapon card (its popup is popWeaponPart).
const wpart = (i, part, label) => ` <button type="button" class="skill-details q-details" data-wpart="${i}|${part}" aria-label="${esc(label)}" title="Details">?</button>`;

// The popups behind a weapon card's Size, Quality, Strength rating, Range and Cost Details.
export function popWeaponPart(app, i, part) {
  const view = app.view;
  const e = app.state.weapons[i];
  const w = e && app.data.weaponsById.get(e.id);
  if (!w) return;
  const name = weaponLabel(w, e);
  const table = (head, rows) => `<table class="skill-why">${head ? `<thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>` : ''}
    <tbody>${rows.map(r => `<tr>${r.map((c, k) => `<td${k && k === r.length - 1 ? ' class="num"' : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  if (part === 'cost') {
    const rows = weaponCostRows(w, e);
    app.openDetail(`Price: ${name}`, `${table(null, rows.map(r => [r.label, `${r.gp < 0 ? '−' : ''}${formatGp(Math.abs(r.gp))}`]))}
      ${e.free ? `<p>Worth ${esc(formatGp(rows.reduce((n, r) => n + r.gp, 0)))}, but <b>free</b>${e.gearTag ? ` (your ${esc(e.gearTag)})` : ' (found, a gift or a class feature)'}: no gold is spent on it.</p>` : ''}
      <p><b>Total: ${esc(formatGp(weaponCost(w, e)))}</b></p>
      <p class="hint">Magic weapons are always masterwork (300 gp). A weapon's magic price is its total bonus (enhancement plus
        special abilities' bonuses) squared × 2,000 gp. This price counts on the Equipment tab.</p>`);
  }
  if (part === 'quality') {
    const rows = [['Normal', '—', '—', '—'], ['Masterwork', '+1', '—', '+300 gp'],
      ...[1, 2, 3, 4, 5].map(n => [`+${n}`, `+${n}`, `+${n}`, `+${formatGp(300 + n * n * 2000)}`])];
    app.openDetail(`Quality: ${name}`, `${table(['Quality', 'Attack', 'Damage', 'Adds to the price'], rows)}
      <p class="hint">Masterwork gives +1 on attack rolls only. An enhancement bonus adds to attack and damage rolls and lets the
        weapon hurt creatures with damage reduction (+3 counts as cold iron and silver, +4 adamantine, +5 alignment). Special
        abilities need at least +1, and the total bonus can't go above +10.</p>`);
  }
  if (part === 'size') {
    const ctx = combatContext(app, view);
    const s = attackArgs(app, view, ctx, e).sized;
    const dice = sz => w.damage?.[{ Small: 's', Medium: 'm', Large: 'l' }[sz]] || '—';
    const rows = [['You are', view.size], ['Made for', e.size || `${view.size} (your size)`], ['Damage dice', dice(s.diceSize)],
      ['Held as', s.unusable ? 'too big to use' : s.weapon.group === w.group ? w.group : `${s.weapon.group} (it\u2019s ${w.group} for its own size)`],
      ...s.rows.map(r => [r.label, signed(r.value)]),
      ['Price and weight', e.size === 'Large' ? 'twice the price, twice the weight' : e.size === 'Small' ? 'the same price, half the weight' : 'as listed']];
    app.openDetail(`Size: ${name}`, `${table(null, rows)}${s.notes.length ? `<p>${esc(s.notes.join(' '))}</p>` : ''}
      <p class="hint">A weapon made for a bigger or smaller creature gives −2 on attacks per size step, uses that size's damage
        dice, and takes one more hand per step larger (a light weapon becomes one-handed, then two-handed). Small: ${esc(dice('Small'))},
        Medium: ${esc(dice('Medium'))}, Large: ${esc(dice('Large'))}.</p>`);
  }
  if (part === 'rating') {
    const str = view.stats.mod.str;
    const rating = compositeRating(w, e, str);
    app.openDetail(`Strength rating: ${name}`, `${table(null, [['Your Strength bonus', signed(str)], ['Its strength rating', `+${rating}`],
        ['Added to damage', signed(str < 0 ? str : Math.min(str, rating))], ['Attack penalty', str < rating ? '−2 (your Strength is below its rating)' : 'none'],
        ['Price of the rating', `${ratingPrice(w)} gp a point`]])}
      <p class="hint">A composite bow is made for a set Strength bonus. It adds your Strength bonus to damage up to that rating
        (a Strength penalty always applies), and you take −2 on attacks if your Strength bonus is lower. An adaptive bow always
        matches your Strength.</p>`);
  }
  if (part === 'range') {
    const thrown = w.group !== 'ranged' || w.thrown;
    const max = thrown ? 5 : 10;
    const rows = Array.from({ length: max }, (_, k) => [`${k * w.range_ft + 1}–${(k + 1) * w.range_ft} ft.`, k ? `−${2 * k}` : '0']);
    app.openDetail(`Range: ${name}`, `${table(['Distance', 'Attack'], rows)}
      <p class="hint">Each full range increment (${w.range_ft} ft.) past the first gives −2 on the attack. A thrown weapon reaches at
        most 5 increments, a projectile weapon 10.</p>`);
  }
}

export function renderMyWeapons(app, view) {
  const { state, data } = app;
  if (!data.weaponsById) return;
  const ctx = combatContext(app, view);
  const have = new Set(view.haveFeats);
  const armorPenalty = ctx.armorPenalty;
  $('my-weapons-count').textContent = state.weapons.length ? `${state.weapons.length}` : '';
  const notes = [];
  if (armorPenalty) notes.push(`Your armor or shield gives ${armorPenalty} on attack rolls (see the Armor tab).`);
  if (view.race.size === 'Small') notes.push('Small characters use Small weapon damage and get +1 on attack rolls.');
  $('my-weapons-note').textContent = notes.join(' ');
  renderCombat(app, view, ctx);

  $('my-weapons').innerHTML = state.weapons.map((e, i) => {
    const w = data.weaponsById.get(e.id);
    if (!w) return '';
    const byRules = ctx.proficient(w);
    const isProficient = byRules || !!e.proficient;
    const args = attackArgs(app, view, ctx, e);
    const a = weaponAttack(args);
    const flags = ctx.flagsFor(e, w);
    const crit = critOf(w, flags, have, args.entry);
    const weaponName = weaponLabel(w, e);
    // Extra lines: situational ability damage (holy vs evil foes, bane vs its chosen type) with a roll of its own,
    // a flurry with monk weapons, and a double weapon used as two weapons.
    const extra = crit.fx.vs.map(v => `<dt>${esc(v.name)}</dt><dd>+${esc(v.dice)} against ${esc(v.vs)}
        ${rollButton({ title: `${weaponName}: ${v.name.toLowerCase()} damage`, groups: [{ attacks: [], damage: v.dice, word: `${v.name.toLowerCase()} damage` }] }, `Roll +${v.dice}`)}</dd>`);
    if (ctx.flurry?.babs && (ctx.flurry.weapons ? ctx.flurry.weapons(w) : isMonkWeapon(w))) {
      const f = weaponAttack({ ...args, bab: ctx.withKi(ctx.flurry.babs, args.entry), hand: 'flurry', penalty: ctx.flurry.penalty });
      extra.push(`<dt>${esc(ctx.flurry.name)}</dt><dd><b>${esc(attackText(f))}</b>, ${esc(f.damage)}${usedText(f)}
        ${rollButton({ title: `${weaponName}: ${ctx.flurry.name.toLowerCase()}`, groups: [rollGroup('', f, crit)] })}</dd>`);
    }
    // Spell combat (magus): the weapon's attacks at -2 and the spell's attack.
    const sc = ctx.spellCombatFor(a, args.sized.weapon, weaponName, crit);
    if (sc) extra.push(`<dt>${sc.label}</dt><dd><b>${esc(sc.text)}</b>, ${esc(sc.damage)} <span class="muted">(${esc(sc.note)})</span>
        ${rollButton(sc.spec, `Roll ${sc.label.toLowerCase()}`)} <button type="button" data-b-sc-spell>${sc.spellName ? `Spell: ${esc(sc.spellName)}` : 'Choose spell'}</button></dd>`);
    // Smite evil / smite good: the same attacks with +Cha to hit and +class level to damage.
    for (const sm of ctx.smites) {
      const sa = weaponAttack({ ...args, penalty: sm.attack, bonusDamage: sm.damage });
      extra.push(`<dt>${esc(sm.name)}</dt><dd><b>${esc(attackText(sa))}</b>, ${esc(sa.damage)}
        ${rollButton({ title: `${weaponName}: ${sm.name.toLowerCase()}`, groups: [rollGroup('', sa, crit)] }, sm.name)}</dd>`);
    }
    // Heirloom Weapon (trait): an attack of opportunity, or the chosen combat maneuver, with this weapon.
    for (const r of traitRolls(app, view, w, args, crit, weaponName)) {
      extra.push(`<dt>${esc(r.label)}</dt><dd>${r.text ? `<b>${esc(r.text)}</b>` : ''}${r.damage ? `${r.text ? ', ' : ''}${esc(r.damage)}` : ''} <span class="muted">(${esc(r.note)})</span>
        ${r.spec ? rollButton(r.spec, r.label) : ''}</dd>`);
    }
    if (isDouble(w)) {
      const d2 = twoWeaponAttack({ ...args, main: { weapon: w, entry: args.entry, end: 0 }, off: { weapon: w, entry: args.entry, end: 1 } });
      extra.push(`<dt>As two weapons</dt><dd><b>${esc(attackText(d2.main))}</b>, ${esc(d2.main.damage)} and
        <b>${esc(attackText(d2.off))}</b>, ${esc(d2.off.damage)}
        ${rollButton({ title: `${weaponName} as two weapons`, groups: [rollGroup('First end', d2.main, crit), rollGroup('Other end', d2.off, critOf(w, flags, have, args.entry, 1))] })}</dd>`);
    }
    const quality = e.enh > 0 ? `+${e.enh}` : e.masterwork ? 'mw' : '0';
    // A choice's price change from this weapon as it is (market price, free or not).
    const market = x => weaponCostRows(w, x).reduce((n, r) => n + r.gp, 0);
    const up = change => priceChange(market(e), market({ ...e, ...change }));
    const featBoxes = WEAPON_FEATS.filter(([, feat]) => have.has(feat) && !ctx.chosenFor(feat).size).map(([key, feat, what]) =>
      `<label class="check-row small"><input type="checkbox" data-weapon-flag="${key}" data-index="${i}" ${e[key] ? 'checked' : ''}> ${esc(feat)} (${what})</label>`).join('');
    const fromFeats = WEAPON_FEATS.filter(([key, feat]) => flags[key] && have.has(feat) && ctx.chosenFor(feat).size).map(([, feat]) => feat);
    // One line: the weapon, its attack, damage and critical with a Roll button each, and Details to open everything else.
    const open = openWeapons.has(i);
    const warn = !isProficient || args.sized.unusable ? ` <span class="warning" title="${esc(args.sized.unusable ? 'Too big for you to wield' : 'Not proficient: −4 on attack rolls')}">⚠</span>` : '';
    return `<div class="weapon-card">
      <div class="weapon-line fit-line">
        <button type="button" class="link item-link weapon-name" data-show-weapon="${esc(w.id)}">${esc(weaponLabel(w, e))}</button>${warn}
        <span class="wl-part"><span class="wl-k">Attack</span> <b>${esc(attackText(a))}</b>
          ${rollButton({ title: weaponName, groups: [rollGroup('', a, crit)] })}</span>
        <span class="wl-part"><span class="wl-k">Damage</span> <b>${esc(damageWithExtras(a.damage, crit.fx))}</b>
          ${rollButton({ title: `${weaponName} damage`, groups: [{ attacks: [], damage: a.damage, extra: crit.extra }] })}</span>
        <span class="wl-part"><span class="wl-k">Critical</span> <b>${esc(critText(w, crit))}</b>
          ${w.critical ? rollButton({ title: `${weaponName} critical damage`, groups: [{ attacks: [], damage: a.damage, critMult: crit.mult, extra: crit.extra, burst: crit.burst }] }) : ''}</span>
        <button type="button" class="skill-details q-details wl-more${open ? ' on' : ''}" data-weapon-more="${i}" aria-expanded="${open}" aria-label="Everything about ${esc(w.name)}" title="Details">?</button>
        ${e.classGear ? '' : `${weaponCostRows(w, e).reduce((n, r) => n + r.gp, 0) ? sellButton(`data-sell-weapon="${i}"`, weaponName) : ''}<button type="button" class="wl-remove" data-remove-weapon="${i}" aria-label="Remove ${esc(w.name)}">Remove</button>`}
      </div>
      <div class="weapon-more"${open ? '' : ' hidden'}>
      <div class="weapon-head">
        <span class="weapon-title"><button type="button" class="skill-details" data-show-weapon="${esc(w.id)}" aria-label="${esc(w.name)} in a popup">About the ${esc(w.name.toLowerCase())}</button></span>
        ${e.classGear ? `<span class="muted small">your ${esc(e.gearTag || 'class weapon')}: change or remove it with its choice on the Classes tab</span>`
          : `${w.custom ? `<button type="button" class="link" data-cw-edit="${esc(w.id)}">change this custom weapon</button> ` : ''}<button type="button" class="link" data-remove-weapon="${i}">remove</button>`}
      </div>
      <dl class="facts attack-line">
        <dt>Attack</dt><dd><b>${esc(attackText(a))}</b> <span class="muted">(${a.abilityUsed === 'dex' ? 'Dex' : 'Str'}${a.used.length ? `, ${esc(a.used.join(', '))}` : ''})</span>
          ${rollButton({ title: weaponName, groups: [rollGroup('', a, crit)] })}
          <button type="button" class="skill-details q-details" data-attack-details="${i}" aria-label="What adds to this weapon's attack and damage" title="Details">?</button></dd>
        <dt>Damage</dt><dd><b>${esc(damageWithExtras(a.damage, crit.fx))}</b>
          ${rollButton({ title: `${weaponName} damage`, groups: [{ attacks: [], damage: a.damage, extra: crit.extra }] }, 'Roll damage')}
          <button type="button" class="skill-details q-details" data-attack-details="${i}" data-part="damage" aria-label="What adds to this weapon's damage" title="Details">?</button>
          ${crit.fx.notes.length ? `<div class="muted small">${esc(crit.fx.notes.join(' '))}</div>` : ''}</dd>
        ${extra.join('')}
        <dt>Critical</dt><dd>${esc(critText(w, crit))}${crit.fx.burst.length ? ` <span class="muted">(plus ${esc(crit.fx.burst.map(b => `${b.dice} ${b.type}`).join(', '))} per step above ×1)</span>` : ''}
          ${w.critical ? rollButton({ title: `${weaponName} critical damage`, groups: [{ attacks: [], damage: a.damage, critMult: crit.mult, extra: crit.extra, burst: crit.burst }] }, 'Roll crit damage') : ''}
          <button type="button" class="skill-details q-details" data-attack-details="${i}" data-part="critical" aria-label="How this weapon's criticals work" title="Details">?</button></dd>
        ${w.range_ft ? `<dt>Range</dt><dd>${w.range_ft} ft.${wpart(i, 'range', 'Range increments')}</dd>` : ''}
        <dt>Cost</dt><dd>${esc(formatGp(weaponCost(w, e)))}${wpart(i, 'cost', 'How the price adds up')}</dd>
      </dl>
      <div class="weapon-controls">
        <span class="control-with-details"><label>Size <select data-weapon-size="${i}">
          <option value="">Your size (${esc(view.size)})</option>
          ${WEAPON_SIZES.map(z => `<option value="${z}"${e.size === z ? ' selected' : ''}>${z}</option>`).join('')}
        </select></label>${wpart(i, 'size', 'What the weapon size changes')}</span>
        ${isComposite(w) ? (() => {
          // Composite bows: the strength rating (Str bonus added to damage, up to it; -2 attack if your Str is lower).
          const adaptive = (e.abilities || []).some(x => x.id === 'adaptive');
          const str = view.stats.mod.str;
          return adaptive ? `<p class="hint">Adaptive: its strength rating always matches your Strength bonus (+${Math.max(0, str)}).</p>`
            : `<label>Strength rating <select data-weapon-rating="${i}">
              ${Number.isInteger(e.strRating) ? '' : `<option value="" selected>Not set: matches your Strength (+${Math.max(0, str)})</option>`}
              ${Array.from({ length: 11 }, (_, n) => `<option value="${n}"${e.strRating === n ? ' selected' : ''}>+${n}${n ? ` (+${n * ratingPrice(w)} gp)` : ''}${n === Math.max(0, str) ? ' = your Strength' : ''}</option>`).join('')}
            </select></label>${wpart(i, 'rating', 'The strength rating')}${compositeRating(w, e, str) > str ? '<p class="warning small">Your Strength bonus is below its rating: −2 on attacks with it.</p>' : ''}`;
        })() : ''}
        <span class="control-with-details"><label>Quality <select data-weapon-quality="${i}">
          <option value="0"${quality === '0' ? ' selected' : ''}>Normal${up({ enh: 0, masterwork: false })}</option>
          <option value="mw"${quality === 'mw' ? ' selected' : ''}>Masterwork (+1 attack)${up({ enh: 0, masterwork: true })}</option>
          ${[1, 2, 3, 4, 5].map(n => `<option value="+${n}"${quality === `+${n}` ? ' selected' : ''}>+${n}${up({ enh: n, masterwork: false })}</option>`).join('')}
        </select></label>${wpart(i, 'quality', 'What masterwork and magic do')}
          ${e.classGear || e.free ? '' : `<label class="check-row small free-upgrade" title="A gift, or the GM's say-so: a new quality or material costs no gold"><input type="checkbox" data-weapon-free-upgrade="quality"${freeWeaponUpgrade.quality ? ' checked' : ''}> Upgrade for free</label>`}</span>
        ${weaponMaterialsFor(w).length ? `<span class="control-with-details"><label>Material <select data-weapon-material="${i}">
          <option value="">Normal (steel or wood)${up({ material: undefined })}</option>${weaponMaterialsFor(w).map(m => `<option value="${esc(m.id)}"${e.material === m.id ? ' selected' : ''}>${esc(m.name)}${up({ material: m.id })}</option>`).join('')}
        </select></label>
          ${e.classGear || e.free ? '' : `<label class="check-row small free-upgrade" title="A gift, or the GM's say-so: a new material costs no gold"><input type="checkbox" data-weapon-free-upgrade="material"${freeWeaponUpgrade.material ? ' checked' : ''}> Upgrade for free</label>`}</span>` : ''}
        ${e.classGear ? '' : `<p class="hint">Beside each quality and material: what it adds to the price (you pay the difference) or takes off.${e.free ? ' This one is marked Free, so changes to it cost no gold: uncheck Free to pay for an upgrade.' : ''}
          ${Number.isFinite(e.off) && !e.free ? `Upgraded for free: ${esc(formatGp(e.off))} comes off its price, so it counts at ${esc(formatGp(weaponCost(w, e)))}.` : ''}</p>`}
        ${weaponMaterialById.get(e.material) ? `<p class="hint">${esc(weaponMaterialById.get(e.material).name)}: ${esc(weaponMaterialById.get(e.material).notes)}${weaponMaterialById.get(e.material).mw ? ' Always masterwork (+1 on attacks).' : ''}</p>` : ''}
        ${ammoControls(app, w, e, i)}
        ${app.data.itemsById ? abilityPicker(app, 'Weapon Special Abilities', e.abilities || [], {
          option: `data-w="${i}" data-wab-option`, remove: `data-w="${i}" data-wab-remove`, add: `data-w="${i}" data-wab-add`,
          disabled: !(e.enh > 0) }) + (e.enh > 0 ? '' : '<p class="hint">Special abilities need at least a +1 weapon.</p>') : ''}
        ${fromFeats.length ? `<p class="hint">From your feats: ${esc(fromFeats.join(', '))}.</p>` : ''}
        ${titanLevels(app, view).jotungrip && w.group === 'two-handed' && !e.size ? `<label class="check-row small"><input type="checkbox" data-weapon-flag="jotungrip" data-index="${i}" ${e.jotungrip ? 'checked' : ''}>
          Jotungrip: hold it in one hand (−2 on attacks; one-handed for Strength and Power Attack)</label>` : ''}
        ${e.classGear ? `<p class="hint">${esc(e.gearNote || `Your ${e.gearTag}.`)} Free, from a class feature: change or remove it with its choice on the Classes tab.</p>`
          : `<label class="check-row small"><input type="checkbox" data-weapon-flag="free" data-index="${i}" ${e.free ? 'checked' : ''}>
          Free: found, a gift or from a class feature (costs no gold)</label>`}
        ${laceFits(w) ? `<label class="check-row small"><input type="checkbox" data-weapon-flag="lace" data-index="${i}" ${e.lace ? 'checked' : ''}>
          Effortless lace (${formatGp(LACE_PRICE)}): light for Weapon Finesse at your size; a too-big weapon's penalty 2 less</label>` : ''}
        ${featBoxes}
        ${byRules ? '' : `<label class="check-row small"><input type="checkbox" data-weapon-flag="proficient" data-index="${i}" ${e.proficient ? 'checked' : ''}>
          Proficient anyway (e.g. from a feat or trait)</label>`}
      </div>
      ${isProficient ? '' : '<p class="warning">Not proficient: −4 on attack rolls.</p>'}
      ${args.sized.steps ? `<p class="${args.sized.unusable ? 'warning' : 'hint'}">${args.sized.unusable
        ? `Made for a ${esc(e.size)} creature: too big for you to wield (it would be more than two-handed).`
        : `Made for a ${esc(e.size)} creature: ${args.sized.penalty} on attack rolls, ${esc(e.size)} damage dice${args.sized.weapon.group !== w.group
          ? `, and it counts as ${esc(args.sized.weapon.group)} for you` : ''}.${args.sized.notes.length ? ` ${esc(args.sized.notes.join(' '))}` : ''}`}</p>` : ''}
      ${titanLevels(app, view).titanMauler ? '<p class="hint">Titan Mauler: Big Game Hunter gives +1 on attacks and +1 dodge AC in melee against larger creatures; Titanic Rage (14th) adds enlarge person when raging (switch it on under Active effects).</p>' : ''}
      </div>
    </div>`;
  }).join('') || '<p class="hint">No weapons yet. Choose one below and add it.</p>';
  fitWeaponLines();
}

// Weapons whose details are open (by their place in the list), kept across redraws.
const openWeapons = new Set();

// Each weapon's line stays on one line: its text shrinks (down to 55%) until it fits. Run after drawing and on resize;
// a hidden tab has no width, so it's run again when the Weapons tab opens.
export function fitWeaponLines() {
  fitLines($('my-weapons'));
}

// Details popup for one carried weapon: everything that adds to its attack roll and to its damage.
// part: 'damage' shows only the damage (with special abilities' extra dice and critical damage); otherwise attack and damage.
export function showAttackDetails(app, i, part = null) {
  const { state, data, view } = app;
  const e = state.weapons[i];
  const w = e && data.weaponsById.get(e.id);
  if (!w) return;
  const ctx = combatContext(app, view);
  const args = attackArgs(app, view, ctx, e);
  const a = weaponAttack(args);
  const crit = critOf(w, ctx.flagsFor(e, w), new Set(view.haveFeats), args.entry);
  const b = attackBreakdown(a, { effects: weaponEffects(app, w),
    ...(ctx.tmStyle(w) ? { babLabel: `Specialty attack bonus (talented monk; base attack bonus +${view.stats.bab[0]})` } : {}) });
  // The weapon-size penalty in its pieces (size steps, Giant Weapon Wielder, Massive Weapons, Incredible Heft, Jotungrip).
  const sizeAt = b.attackRows.findIndex(r => r.label === 'Weapon size (and archetype rules)');
  const sizeRows = args.sized.rows.filter(r => r.value);
  if (sizeAt >= 0) b.attackRows.splice(sizeAt, 1, ...sizeRows);
  else if (sizeRows.length) b.attackRows.splice(2, 0, ...sizeRows);  // they cancel out: still show them
  const table = (rows, totalLabel, totalText) => `<table class="skill-why"><tbody>${rows.map(r => `<tr><td>${esc(r.label)}${r.note
    ? ` <small class="muted">(${esc(r.note)})</small>` : ''}</td><td class="num">${esc(r.text ?? signed(r.value))}</td></tr>`).join('')}</tbody>
    <tfoot><tr><td><b>${esc(totalLabel)}</b></td><td class="num"><b>${esc(totalText)}</b></td></tr></tfoot></table>`;
  const dice = a.parts.dice || '—';
  if (part === 'critical') {
    const base = w.threat ? `${w.threat === 20 ? '20' : `${w.threat}-20`}` : '20';
    const hasImp = (view.haveFeats.includes('Improved Critical') && ctx.flagsFor(e, w).impCrit) || ctx.flagsFor(e, w).swashCrit;
    const keen = crit.fx.keen;
    const threatText = crit.threat === 20 ? '20' : `${crit.threat}-20`;
    const rows = [
      { label: `${w.name}: threat range`, text: base },
      ...(hasImp || keen ? [{ label: `${[hasImp ? (ctx.flagsFor(e, w).swashCrit && !(view.haveFeats.includes('Improved Critical') && ctx.flagsFor(e, w).impCrit) ? 'Improved Critical (swashbuckler weapon training)' : 'Improved Critical') : '', keen ? 'Keen' : ''].filter(Boolean).join(' and ')}: doubles the threat range${hasImp && keen ? ' (they don’t stack)' : ''}`, text: threatText }] : []),
      { label: 'Damage multiplier', text: `×${crit.mult}` },
      { label: app.state.houseRules.autoCrit ? 'Confirmation roll (same bonus as the attack); none on a natural 20 (Auto-Crit house rule)'
        : 'Confirmation roll (same bonus as the attack)', text: signed(a.attacks[0]) },
      { label: `Critical damage: the weapon dice and bonuses rolled ×${crit.mult}`, text: `${a.damage} ×${crit.mult}` },
      ...crit.fx.hit.map(x => ({ label: `${x.name || 'Special ability'}: not multiplied`, text: `+${x.dice}${x.type ? ` ${x.type}` : ''}` })),
      ...crit.fx.burst.map(x => ({ label: `${x.name || 'Burst'}: extra on a critical, per step above ×1`, text: `+${x.dice}${x.type ? ` ${x.type}` : ''} × ${crit.mult - 1}` })),
    ];
    app.openDetail(`${weaponLabel(w, e)} critical: ${critText(w, crit)}`, `${table(rows, 'Threat / multiplier', `${threatText}/×${crit.mult}`)}
      <p class="hint">A natural roll in the threat range threatens a critical; roll again to confirm (it must hit the AC). The Roll button
        does both and rolls the critical damage for you. A natural 20 always hits.</p>`);
    return;
  }
  if (part === 'damage') {
    const extras = [...crit.fx.hit.map(x => ({ label: `${x.name || 'Special ability'}: every hit`, text: `+${x.dice}${x.type ? ` ${x.type}` : ''}` })),
      ...crit.fx.vs.map(x => ({ label: `${x.name}: only against ${x.vs}`, text: `+${x.dice}` }))];
    app.openDetail(`${weaponLabel(w, e)} damage: ${damageWithExtras(a.damage, crit.fx)}`, `
      ${table([{ label: `Weapon dice (${args.size}${e.size ? ' weapon' : ''})`, text: dice }, ...b.damageRows, ...extras.filter(x => !x.label.includes('only against'))], 'Damage', damageWithExtras(a.damage, crit.fx))}
      ${extras.some(x => x.label.includes('only against')) ? `<h3>Sometimes</h3><ul class="plain-list">${extras.filter(x => x.label.includes('only against')).map(x => `<li>${esc(x.label)}: ${esc(x.text)}</li>`).join('')}</ul>` : ''}
      <h3>On a critical hit</h3><p>${esc(critText(w, crit))}: the weapon dice and bonuses are rolled ×${crit.mult}; extra dice from special abilities aren't multiplied${crit.fx.burst.length
        ? `, but ${esc(crit.fx.burst.map(x => `${x.name || 'burst'} adds ${x.dice} ${x.type || ''}`.trim()).join(' and '))} for each step above ×1` : ''}.</p>
      ${crit.fx.notes.length ? `<p class="hint">${esc(crit.fx.notes.join(' '))}</p>` : ''}
      <p class="hint">Damage is at least 1. Power Attack and two-weapon choices are on the Combat options card above.</p>`);
    return;
  }
  app.openDetail(`${weaponLabel(w, e)}: ${attackText(a)}`, `
    <h3>Attack roll</h3>${table(b.attackRows, a.attacks.length > 1 ? 'First attack' : 'Total', signed(b.attackTotal))}
    ${a.attacks.length > 1 ? `<p class="hint">${[
      hasteAttack(view.buffs, args.entry.abilities) && `${hasteAttack(view.buffs, args.entry.abilities)}: one more attack at your highest bonus in a full attack.`,
      app.state.combat.kiFlurry && (view.defenseOpts?.monk?.kiPool || view.defenseOpts?.ninja) && 'Ki: one more attack at your highest bonus.',
      'Each extra attack from a high base attack bonus is 5 lower'].filter(Boolean).map(esc).join(' ')}: ${esc(attackText(a))}.</p>` : ''}
    <h3>Damage</h3>${table([{ label: `Weapon dice (${args.size}${e.size ? ' weapon' : ''})`, text: dice }, ...b.damageRows], 'Damage', damageWithExtras(a.damage, crit.fx))}
    ${crit.fx.notes.length ? `<p class="hint">${esc(crit.fx.notes.join(' '))}</p>` : ''}
    <p class="hint">Power Attack, Rapid Shot and two-weapon choices are on the Combat options card above.</p>`);
}

// Plain-text attack lines for each carried weapon (for the printed sheet).
export function weaponSummaries(app, view) {
  if (!app.data.weaponsById) return [];
  const ctx = combatContext(app, view);
  const have = new Set(view.haveFeats);
  return app.state.weapons.map((e, index) => {
    const w = app.data.weaponsById.get(e.id);
    if (!w) return null;
    const args = attackArgs(app, view, ctx, e);
    const a = weaponAttack(args);
    const flags = ctx.flagsFor(e, w);
    const crit = critOf(w, flags, have, args.entry);
    const extra = crit.fx.vs.map(v => `${v.name} +${v.dice} against ${v.vs}`);
    // A flurry with this weapon: also a row of its own, with a roll, under the weapon on the Character tab.
    let flurryRow = null;
    if (ctx.flurry?.babs && (ctx.flurry.weapons ? ctx.flurry.weapons(w) : isMonkWeapon(w))) {
      const f = weaponAttack({ ...args, bab: ctx.withKi(ctx.flurry.babs, args.entry), hand: 'flurry', penalty: ctx.flurry.penalty });
      extra.push(`${ctx.flurry.name} ${attackText(f)} (${f.damage})`);
      flurryRow = { label: ctx.flurry.name, text: attackText(f), damage: f.damage,
        spec: { title: `${weaponLabel(w, e)}: ${ctx.flurry.name.toLowerCase()}`, groups: [rollGroup('', f, crit)] } };
    }
    if (isDouble(w)) {
      const d2 = twoWeaponAttack({ ...args, main: { weapon: w, entry: args.entry, end: 0 }, off: { weapon: w, entry: args.entry, end: 1 } });
      extra.push(`As two weapons ${attackText(d2.main)} (${d2.main.damage}) and ${attackText(d2.off)} (${d2.off.damage})`);
    }
    // Spell combat (magus): a row of its own under the weapon too.
    const sc = ctx.spellCombatFor(a, args.sized.weapon, weaponLabel(w, e), crit);
    if (sc) extra.push(`${sc.label} ${sc.text} (${sc.damage})`);
    const scRow = sc ? { label: sc.label, text: sc.text, damage: sc.damage, spec: sc.spec,
      pick: { attr: 'data-b-sc-spell', label: sc.spellName ? `Spell: ${sc.spellName}` : 'Choose spell' } } : null;
    return {
      name: weaponLabel(w, e),
      attack: attackText(a) + (a.used.length ? ` (${a.used.join(', ')})` : ''),
      damage: damageWithExtras(a.damage, crit.fx),
      critical: critText(w, crit) + (crit.fx.burst.length ? ` (plus ${crit.fx.burst.map(b => `${b.dice} ${b.type}`).join(', ')} per step above ×1)` : ''),
      range: w.range_ft ? `${w.range_ft} ft.` : '',
      extra,
      // Heirloom Weapon's attack of opportunity or combat maneuver with it (traitRolls), for the Character tab.
      traitRolls: [...(flurryRow ? [flurryRow] : []), ...(scRow ? [scRow] : []), ...traitRolls(app, view, w, args, crit, weaponLabel(w, e))],
      proficient: args.proficient,
      // A melee weapon (spellstrike can use it); made by a class feature or chosen by an archetype (black blade, kensai).
      melee: w.group !== 'ranged', favored: isBlackBlade(e) || app.state.archChoices['magus-kensai:weapon'] === w.id,
      // For the Build tab: its place in the list and the Roll setups the Weapons tab uses.
      index,
      rolls: { attack: { title: weaponLabel(w, e), groups: [rollGroup('', a, crit)] },
               damage: { title: `${weaponLabel(w, e)} damage`, groups: [{ attacks: [], damage: a.damage, extra: crit.extra }] },
               crit: w.critical ? { title: `${weaponLabel(w, e)} critical damage`, groups: [{ attacks: [], damage: a.damage, critMult: crit.mult, extra: crit.extra, burst: crit.burst }] } : null },
    };
  }).filter(Boolean);
}

// The Ki weapons popup (Character tab): enhancement bonus and special abilities for this round, up to 3 ki, then
// Switch on (spends the ki from the ki pool) or off.
let kiwBack = null;
export async function popKiWeapons(app, back = kiwBack) {
  kiwBack = back;
  if (!app.data.itemsById) await app.loadItems();
  const k = app.state.kiWeapons;
  const cost = kiWeaponsCost(k);
  const left = KI_WEAPONS_MAX - cost;
  const pool = app.dailyUses().find(d => d.key === 'ki-pool');
  const kiLeft = pool ? pool.max - (app.state.daily[pool.key] || 0) : null;
  const abilities = app.data.items.filter(i => i.category === 'Weapon Special Abilities')
    .map(i => ({ i, o: abilityOptions(i).find(o => o.bonus && o.bonus <= KI_WEAPONS_MAX) })).filter(x => x.o)
    .sort((a, b) => a.o.bonus - b.o.bonus || a.i.name.localeCompare(b.i.name));
  const rows = abilities.map(({ i, o }) => {
    const on = k.abilities.some(a => a.id === i.id);
    return `<li><label class="check-row"><input type="checkbox" data-kiw-ability="${esc(i.id)}" data-bonus="${o.bonus}"${on ? ' checked' : ''}${!on && o.bonus > left ? ' disabled' : ''}>
      ${esc(i.name)}${o.label ? ` (${esc(o.label)})` : ''} <small class="muted">${o.bonus} ki</small></label>
      <button type="button" class="skill-details q-details" data-ability-pop="${esc(i.id)}" aria-label="${esc(i.name)}: details" title="Details">?</button></li>`;
  }).join('');
  app.openDetail('Ki weapons', `<p class="hint">Talented monk: a free action, 1 ki per +1 for 1 round, up to ${KI_WEAPONS_MAX} ki at a time, on your unarmed
      strikes and fighting style weapons. An enhancement bonus doesn't stack with the weapon's own (the higher counts).</p>
    <p><b>Now: ${cost ? esc(kiWeaponsText(k)) : 'nothing chosen'}</b>${k.on ? ' · <b>on</b> this round' : ''}${kiLeft !== null ? ` · ki pool: ${kiLeft} of ${pool.max} left` : ''}</p>
    <label>Enhancement bonus <select data-kiw-enh>${[0, 1, 2, 3].map(n => `<option value="${n}"${n === k.enh ? ' selected' : ''}${n - k.enh > left ? ' disabled' : ''}>${n ? `+${n} (${n} ki)` : 'none'}</option>`).join('')}</select></label>
    <div class="line-controls">
      <button type="button" class="primary" data-kiw-on${cost ? '' : ' disabled'}>${k.on ? `Use again (spend ${cost} ki)` : `Switch on (spend ${cost} ki)`}</button>
      ${k.on ? '<button type="button" data-kiw-off>Switch off</button>' : ''}
      ${cost ? '<button type="button" data-kiw-clear>Clear choices</button>' : ''}</div>
    <h3>Special abilities <small class="muted">(${left} ki left to add)</small></h3>
    <ul class="plain-list kiw-list">${rows}</ul>`,
    back ? [{ label: 'Back to actions', run: back }] : []);
}
function initKiWeapons(app) {
  const body = $('detail-body');
  const set = (change, spend = 0) => {
    const k = { ...app.state.kiWeapons, ...change };
    const patch = { kiWeapons: k };
    if (spend) {
      const pool = app.dailyUses().find(d => d.key === 'ki-pool');
      if (pool) patch.daily = { ...app.state.daily, [pool.key]: Math.min(pool.max, (app.state.daily[pool.key] || 0) + spend) };
    }
    app.update(patch);
    popKiWeapons(app);
  };
  body.addEventListener('change', e => {
    const t = e.target;
    if (t.matches('[data-kiw-enh]')) set({ enh: Number(t.value) });
    else if (t.matches('[data-kiw-ability]')) {
      const a = app.data.itemsById.get(t.dataset.kiwAbility);
      const o = abilityOptions(a).find(x => x.bonus === Number(t.dataset.bonus));
      const list = app.state.kiWeapons.abilities.filter(x => x.id !== a.id);
      set({ abilities: t.checked ? [...list, { id: a.id, name: a.name, ...(o?.label ? { option: o.label } : {}), bonus: o.bonus }] : list });
    }
  });
  body.addEventListener('click', e => {
    if (e.target.closest('[data-kiw-on]')) {
      const cost = kiWeaponsCost(app.state.kiWeapons);
      const pool = app.dailyUses().find(d => d.key === 'ki-pool');
      const kiLeft = pool ? pool.max - (app.state.daily[pool.key] || 0) : 0;
      if (pool && kiLeft < cost && !confirm(`Only ${kiLeft} ki left in your ki pool. Switch it on anyway?`)) return;
      set({ on: true }, cost);
    } else if (e.target.closest('[data-kiw-off]')) set({ on: false });
    else if (e.target.closest('[data-kiw-clear]')) set({ enh: 0, abilities: [], on: false });
  });
}

// A weapon bond's popup (Character tab: arcane pool, divine bond, fiendish boon, sacred weapon): the weapon, its
// enhancement bonus and special abilities within the bond's budget, then Switch on (takes a point, use or round from
// Daily uses) or off. weapon-bonds.js has the rules.
let bondShown = '';
// back: opened from the Character tab's Actions popup, a function that opens it again (← Back to actions beside Close).
let bondBack = null;
const bondPool = (app, b) => app.dailyUses().find(d => b.pool.test(d.name));
export async function popBond(app, id, back = bondShown === id ? bondBack : null) {
  const b = (app.view.bonds || []).find(x => x.id === id);
  if (!b) return;
  if (!app.data.itemsById) await app.loadItems();
  bondShown = id;
  bondBack = back;
  const c = { enh: 0, abilities: [], weapon: -1, on: false, ...(app.state.weaponBonds[id] || {}) };
  const cost = bondCost(c);
  const left = b.budget - cost;
  const pool = bondPool(app, b);
  const poolLeft = pool ? pool.max - (app.state.daily[pool.key] || 0) : null;
  const weapons = app.state.weapons.map((e, i) => ({ i, e, w: app.data.weaponsById.get(e.id) })).filter(x => x.w);
  const target = app.state.weapons[c.weapon];
  const allowed = new Set(b.allowed);
  const abilities = b.abilities ? app.data.items.filter(i => i.category === 'Weapon Special Abilities' && allowed.has(i.name))
    .map(i => ({ i, o: abilityOptions(i).find(o => o.bonus) })).filter(x => x.o)
    .sort((x, y) => x.o.bonus - y.o.bonus || x.i.name.localeCompare(y.i.name)) : [];
  const rows = abilities.map(({ i, o }) => {
    const on = c.abilities.some(a => a.id === i.id);
    return `<li><label class="check-row"><input type="checkbox" data-bond-ability="${esc(i.id)}" data-bonus="${o.bonus}"${on ? ' checked' : ''}${!on && o.bonus > b.budget ? ' disabled' : ''}>
      ${esc(i.name)} <small class="muted">+${o.bonus}</small></label>
      <button type="button" class="skill-details q-details" data-ability-pop="${esc(i.id)}" aria-label="${esc(i.name)}: details" title="Details">?</button></li>`;
  }).join('');
  const problems = bondProblems(c, target?.enh || 0);
  const maxEnh = Math.min(5, b.budget);
  app.openDetail(b.name, `<p class="hint">${esc(b.how)}. Up to +${b.budget} at ${b.cls} level ${b.level}, spent on an enhancement bonus (it stacks
      with the weapon's own, to +5) or special abilities${b.abilities ? '' : ` (from ${b.cls} level ${b.abilitiesFrom})`}.</p>
    <p><b>Now: ${cost ? esc(bondText(c)) : 'nothing chosen'}</b>${c.on ? ' · <b>on</b>' : ''}${pool ? ` · ${esc(pool.name.toLowerCase())}: ${poolLeft} of ${pool.max} ${pool.unit} left` : ''}</p>
    <label>Weapon <select data-bond-weapon><option value="-1">choose a weapon</option>${weapons.map(x => `<option value="${x.i}"${x.i === c.weapon ? ' selected' : ''}>${esc(x.w.name)}${x.e.enh ? ` +${x.e.enh}` : ''}</option>`).join('')}</select></label>
    ${weapons.length ? '' : '<p class="hint">Add the weapon on the Weapons tab first.</p>'}
    <label>Enhancement bonus <select data-bond-enh>${Array.from({ length: maxEnh + 1 }, (_, n) => `<option value="${n}"${n === c.enh ? ' selected' : ''}>${n ? `+${n}` : 'none'}</option>`).join('')}</select></label>
    <p class="hint">A choice past what's left swaps out the others to fit (the special abilities first).</p>
    ${problems.map(x => `<p class="warning">${esc(x)}</p>`).join('')}
    <div class="line-controls">
      <button type="button" class="primary" data-bond-on${cost && target ? '' : ' disabled'}>${c.on ? 'Use again' : 'Switch on'}${pool ? ` (spend ${esc(b.spend)})` : ''}</button>
      ${c.on ? '<button type="button" data-bond-off>Switch off</button>' : ''}
      ${cost ? '<button type="button" data-bond-clear>Clear choices</button>' : ''}</div>
    ${b.abilities ? `<h3>Special abilities <small class="muted">(+${left} left to add)</small></h3><ul class="plain-list kiw-list">${rows}</ul>` : ''}`,
    back ? [{ label: 'Back to actions', run: back }] : []);
}
function initBonds(app) {
  const body = $('detail-body');
  const set = (change, spend = false, keep = null) => {
    const b = (app.view.bonds || []).find(x => x.id === bondShown);
    if (!b) return;
    const c = fitBond({ enh: 0, abilities: [], weapon: -1, on: false, ...(app.state.weaponBonds[b.id] || {}), ...change }, b.budget, keep);
    const patch = { weaponBonds: { ...app.state.weaponBonds, [b.id]: c } };
    const pool = spend && bondPool(app, b);
    if (pool) patch.daily = { ...app.state.daily, [pool.key]: Math.min(pool.max, (app.state.daily[pool.key] || 0) + 1) };
    app.update(patch);
    popBond(app, b.id);
  };
  body.addEventListener('change', e => {
    const t = e.target;
    if (!bondShown) return;
    if (t.matches('[data-bond-weapon]')) set({ weapon: Number(t.value) });
    else if (t.matches('[data-bond-enh]')) set({ enh: Number(t.value) }, false, 'enh');
    else if (t.matches('[data-bond-ability]')) {
      const a = app.data.itemsById.get(t.dataset.bondAbility);
      const list = (app.state.weaponBonds[bondShown]?.abilities || []).filter(x => x.id !== a.id);
      set({ abilities: t.checked ? [...list, { id: a.id, name: a.name, bonus: Number(t.dataset.bonus) }] : list }, false, a.id);
    }
  });
  body.addEventListener('click', e => {
    if (!bondShown) return;
    if (e.target.closest('[data-bond-on]')) {
      const b = (app.view.bonds || []).find(x => x.id === bondShown);
      const pool = b && bondPool(app, b);
      if (pool && pool.max - (app.state.daily[pool.key] || 0) < 1 && !confirm(`No ${pool.name.toLowerCase()} left today. Switch it on anyway?`)) return;
      set({ on: true }, true);
    } else if (e.target.closest('[data-bond-off]')) set({ on: false });
    else if (e.target.closest('[data-bond-clear]')) set({ enh: 0, abilities: [], on: false });
  });
}

// A weapon to add: a composite bow comes with a strength rating that matches your Strength bonus now.
function newEntry(app, w) {
  return { id: w.id, enh: 0, ...(isComposite(w) ? { strRating: Math.max(0, app.view.stats.mod.str) } : {}) };
}

// Upgrade for free checked: a weapon's new quality or material costs nothing; it keeps counting at what it cost.
const freeWeaponUpgrade = { quality: false, material: false };
// A weapon changed to another quality or material (changes: { enh, masterwork } or { material }; material '' for none).
// Upgraded for free, the change comes off its price (entry.off); paid for, you pay the difference.
// which: 'quality' or 'material', whose Upgrade for free applies.
function upgradeWeapon(app, index, changes, which) {
  const e = app.state.weapons[index];
  const w = app.data.weaponsById.get(e.id);
  const next = { ...e, ...changes };
  if (!next.material) delete next.material;
  if (w && !e.classGear) {
    const market = x => weaponCostRows(w, x).reduce((n, r) => n + r.gp, 0);
    const off = upgradeDiscount({ off: Number.isFinite(e.off) ? e.off : 0, before: market(e), after: market(next), free: freeWeaponUpgrade[which] && !e.free });
    if (off > 0) next.off = off; else delete next.off;
  }
  app.update({ weapons: app.state.weapons.map((x, i) => (i === index ? next : x)) });
}

function changeEntry(app, index, changes) {
  app.update({ weapons: app.state.weapons.map((e, i) => (i === index ? { ...e, ...changes } : e)) });
}

export function initWeaponsTab(app) {
  initKiWeapons(app);
  initBonds(app);
  initCombat(app);
  // Add a weapon opens the list popup.
  $('weapon-add-buttons').addEventListener('click', e => { if (e.target.closest('[data-weapon-choose]')) popWeaponPicker(app); });
  const cwBox = $('weapon-custom-wrap');
  cwBox.addEventListener('input', e => {
    const k = e.target.dataset.cw;
    if (['name', 'notes'].includes(k)) wDraft[k] = e.target.value;
    else if (['price', 'weight', 'range'].includes(k)) wDraft[k] = Math.max(0, Number(e.target.value) || 0);
  });
  cwBox.addEventListener('change', e => {
    const k = e.target.dataset.cw;
    if (!k || ['name', 'notes', 'price', 'weight', 'range'].includes(k)) return;
    wDraft[k] = e.target.type === 'checkbox' ? e.target.checked : ['threat', 'multiplier'].includes(k) ? Number(e.target.value) : e.target.value;
    if (k === 'group' && wDraft.group === 'ranged') { wDraft.thrown = false; wDraft.finesse = false; }
    renderWeaponCustom();
  });
  cwBox.addEventListener('click', e => {
    if (e.target.closest('[data-cw-clear]')) { wDraft = freshWeapon(); renderWeaponCustom(); return; }
    if (e.target.closest('[data-cw-cancel]')) { wDraft = freshWeapon(); weaponCustomOpen = false; renderWeaponButtons(app); return; }
    if (e.target.closest('[data-cw-delete]')) {
      const id = wDraft.id;
      const n = app.state.weapons.filter(x => x.id === id).length;
      if (!confirm(`Delete ${wDraft.name || 'this weapon'}${n ? ` (and the ${n} you have)` : ''}?`)) return;
      app.update({ customWeapons: app.state.customWeapons.filter(x => x.id !== id), weapons: app.state.weapons.filter(x => x.id !== id), combat: { ...app.state.combat, main: '', off: '' } });
      wDraft = freshWeapon(); weaponCustomOpen = false; renderWeaponButtons(app);
      return;
    }
    if (!e.target.closest('[data-cw-save]')) return;
    const { proficientMe, free, ...def } = { ...wDraft, name: wDraft.name.trim() || 'Custom weapon' };
    const list = app.state.customWeapons || [];
    if (def.id) {
      app.update({ customWeapons: list.map(x => (x.id === def.id ? def : x)) });
    } else {
      def.id = `cw-${Date.now().toString(36)}`;
      app.update({ customWeapons: [...list, def], weapons: [...app.state.weapons, { id: def.id, enh: 0, ...(proficientMe ? { proficient: true } : {}), ...(free ? { free: true } : {}) }] });
    }
    wDraft = freshWeapon();
    weaponCustomOpen = false;
    renderWeaponButtons(app);
    $('my-weapons').closest('section').scrollIntoView({ block: 'start' });
  });
  // Spell combat's Choose spell / Spell: button (magus).
  $('my-weapons').addEventListener('click', e => { if (e.target.closest('[data-b-sc-spell]')) popSpellstrike(app); });
  $('my-weapons').addEventListener('click', e => {
    const ed = e.target.closest('[data-cw-edit]');
    if (!ed) return;
    const d = (app.state.customWeapons || []).find(x => x.id === ed.dataset.cwEdit);
    if (!d) return;
    wDraft = { ...freshWeapon(), ...d };
    weaponCustomOpen = true;
    renderWeaponButtons(app);
    $('weapon-add-card').scrollIntoView({ block: 'start' });
  });
  $('my-weapons').addEventListener('click', e => {
    const more = e.target.closest('[data-weapon-more]');
    if (more) {
      const i = Number(more.dataset.weaponMore);
      const box = more.closest('.weapon-card').querySelector('.weapon-more');
      box.hidden = !box.hidden;
      if (box.hidden) openWeapons.delete(i); else openWeapons.add(i);
      more.classList.toggle('on', !box.hidden);
      more.setAttribute('aria-expanded', String(!box.hidden));
      return;
    }
    // Sell: half its price (with its enhancement and abilities) to gold, and off the list.
    const sell = e.target.closest('[data-sell-weapon]');
    if (sell) {
      const i = Number(sell.dataset.sellWeapon);
      const we = app.state.weapons[i];
      const ww = app.data.weaponsById.get(we.id);
      openWeapons.clear();
      sellItem(app, { name: weaponLabel(ww, we), value: weaponCostRows(ww, we).reduce((n, r) => n + r.gp, 0), paid: weaponCost(ww, we), kind: 'weapons' },
        { weapons: app.state.weapons.filter((_, j) => j !== i), combat: { ...app.state.combat, main: '', off: '' } });
      return;
    }
    const remove = e.target.closest('[data-remove-weapon]');
    // The list shifts up, so which details are open is forgotten.
    if (remove) openWeapons.clear();
    // Removing a weapon moves the others up the list, so the two-weapon choices are cleared.
    if (remove) app.update({ weapons: app.state.weapons.filter((_, i) => i !== Number(remove.dataset.removeWeapon)),
                             combat: { ...app.state.combat, main: '', off: '' } });
    const show = e.target.closest('[data-show-weapon]');
    if (show) showWeapon(app, show.dataset.showWeapon);
    const part = e.target.closest('[data-wpart]');
    if (part) {
      e.preventDefault();
      const [i, which] = part.dataset.wpart.split('|');
      popWeaponPart(app, Number(i), which);
    }
    const why = e.target.closest('[data-attack-details]');
    if (why) showAttackDetails(app, Number(why.dataset.attackDetails), why.dataset.part || null);
    // Special abilities (treasure or purchases, at market price): remove one.
    const rm = e.target.closest('[data-wab-remove]');
    if (rm) {
      const i = Number(rm.dataset.w);
      changeEntry(app, i, { abilities: (app.state.weapons[i].abilities || []).filter((_, j) => j !== Number(rm.dataset.wabRemove)) });
    }
  });
  $('my-weapons').addEventListener('change', e => {
    const sizeOf = e.target.dataset.weaponSize;
    if (sizeOf !== undefined) {
      const { size, ...rest } = app.state.weapons[Number(sizeOf)];
      const weapons = app.state.weapons.map((x, j) => (j === Number(sizeOf) ? (e.target.value ? { ...rest, size: e.target.value } : rest) : x));
      app.update({ weapons });
      return;
    }
    const rating = e.target.dataset.weaponRating;
    if (rating !== undefined && e.target.value !== '') { changeEntry(app, Number(rating), { strRating: Number(e.target.value) }); return; }
    // Ammunition: kind (a new kind starts at one bundle), how many, material, magic.
    if (e.target.dataset.ammo !== undefined) {
      const i = Number(e.target.dataset.ammo);
      const cur = app.state.weapons[i].ammo || {};
      const field = e.target.dataset.field;
      const v = e.target.value;
      const kind = field === 'id' ? ammoFor(app.data.weaponsById.get(app.state.weapons[i].id)).find(k => k.id === v) : null;
      const next = field === 'id' ? (v ? { id: v, count: kind?.per || 1, enh: 0 } : null)
        : { ...cur, [field]: field === 'material' ? v : Math.max(0, Math.floor(Number(v)) || 0) };
      if (next && !next.material) delete next.material;
      const { ammo: _old, ...rest } = app.state.weapons[i];
      app.update({ weapons: app.state.weapons.map((x, j) => (j === i ? (next ? { ...rest, ammo: next } : rest) : x)) });
      return;
    }
    if (e.target.dataset.weaponFreeUpgrade !== undefined) { freeWeaponUpgrade[e.target.dataset.weaponFreeUpgrade] = e.target.checked; renderMyWeapons(app, app.view); return; }
    const material = e.target.dataset.weaponMaterial;
    if (material !== undefined) {
      upgradeWeapon(app, Number(material), { material: e.target.value }, 'material');
      return;
    }
    const quality = e.target.dataset.weaponQuality;
    if (quality !== undefined) {
      const v = e.target.value;
      upgradeWeapon(app, Number(quality), { enh: v.startsWith('+') ? Number(v.slice(1)) : 0, masterwork: v === 'mw' }, 'quality');
    }
    const flag = e.target.dataset.weaponFlag;
    if (flag) changeEntry(app, Number(e.target.dataset.index), { [flag]: e.target.checked });
    // Special abilities: add one, or pick another version of one (fortification, spell resistance...).
    const t = e.target;
    if (t.dataset.wabAdd !== undefined && t.value) {
      const i = Number(t.dataset.w);
      const opts = abilityOptions(app.data.itemsById.get(t.value));
      const { cl, ...ability } = chosenAbility(app, { id: t.value, option: opts[0]?.label || '' }) || {};
      if (ability.id) changeEntry(app, i, { abilities: [...(app.state.weapons[i].abilities || []), ability] });
    }
    if (t.dataset.wabOption !== undefined) {
      const i = Number(t.dataset.w);
      const abilities = (app.state.weapons[i].abilities || []).map((a, j) => {
        if (j !== Number(t.dataset.wabOption)) return a;
        const { cl, ...b } = chosenAbility(app, { id: a.id, option: t.value }) || a;
        return b;
      });
      changeEntry(app, i, { abilities });
    }
  });
}

function initCombat(app) {
  for (const id of ['combat-switches', 'twf-result']) {
    $(id).addEventListener('click', e => {
      const d = e.target.closest('[data-defense-why]');
      if (d) { e.preventDefault(); showDefenseWhy(app, d.dataset.defenseWhy); return; }
      const b = e.target.closest('[data-combat-why]');
      if (!b) return;
      e.preventDefault();  // inside a label: don't check the box
      showCombatWhy(app, b.dataset.combatWhy);
    });
  }
  $('combat-switches').addEventListener('change', e => {
    const key = e.target.dataset.combat;
    // A class switch goes through setCombatSwitch (total defense and attacking don't go together).
    if (key) app.update({ combat: e.target.dataset.classSwitch ? setCombatSwitch(app.state.combat, key, e.target.checked) : { ...app.state.combat, [key]: e.target.checked } });
  });
  $('twf-hands').addEventListener('change', e => {
    if (e.target.id === 'twf-main') app.update({ combat: { ...app.state.combat, main: e.target.value, off: '' } });
    if (e.target.id === 'twf-off') app.update({ combat: { ...app.state.combat, off: e.target.value } });
  });
}

export async function renderWeaponsTab(app) {
  if (!app.data.weapons) {
    $('weapon-add-buttons').innerHTML = '<p class="hint">Loading weapons…</p>';
    await app.loadWeapons();
  }
  // Special abilities come from the magic item data.
  if (!app.data.itemsById) await app.loadItems();
  renderMyWeapons(app, app.view);
  renderWeaponButtons(app);
}

// Used by search: a weapon in a popup, with Add to my weapons.
export async function showWeapon(app, id) {
  if (!app.data.weapons) await app.loadWeapons();
  popWeapon(app, id);
}
