// Build tab: the whole character on one page, for play. Everything comes from the other tabs' numbers (computeView);
// here it's laid out compactly, with a small d20 to roll and a small + for Details (the same popups as the other tabs),
// daily uses to check off (a running total beside each; the popup marks them and starts a new day), and the player's
// notes. Sections show only when the character has something for them; Actions holds the attacks, spells and class abilities.
import { $, esc, signed, paragraphs } from './dom.js';
import { rollButton } from './roll-ui.js';
import { ABILITIES, formatBab, combatManeuvers, initiative, currentHp, channelEnergy, layOnHands, smite, SIZE_AC, xpProgress, spellsPerDay } from './rules.js';
import { moneyNow } from './tab-equipment.js';
import { formatGp, maxCharges } from './equipment.js';
import { MAX_BOXES } from './consumables.js';
import { hpLogWords } from './hp-log.js';
import { powerByKind } from './custom-items.js';
const customPowerText = p => powerByKind.get(p.kind)?.text(p) || '';
import { weaponSummaries } from './tab-weapons.js';
import { kiWeaponsCost, kiWeaponsText } from './talented-monk.js';
import { bondCost, bondText } from './weapon-bonds.js';
import { weaponLabel } from './weapons.js';
import { magicPrefix } from './crafting.js';
import { spellNumbersHtml, itemSpellNumbersHtml, freeSpellsFor } from './tab-spells.js';
import { intensifiable } from './spell-math.js';
import { ownedSources, itemRowHtml } from './item-rows.js';
import { defenseSwitchesHtml } from './tab-armor.js';
import { defenseOn, defenseSwitches } from './defense.js';
import { dailyUses, usesLeft } from './daily.js';
import { companionStats } from './companion.js';
import { familiarStats } from './familiar.js';
import { eidolonStats } from './eidolon.js';
import { featureHandling, HANDLING } from './feature-coverage.js';
import { offTableFeatures } from './archetypes.js';
import { buffById, missChance, effectDr, effectResist, speedWithEffects, negativeLevels } from './effects.js';
import { abilityHurtWarnings } from './ability-damage.js';
import { buffRounds } from './rounds.js';
import { featShort, traitShort, firstSentence } from './short-rules.js';
import { raceResistances, raceFlySpeed } from './race-options.js';
import { sizeBonusText } from './burn.js';

// Cards that open larger when tapped (data-big): their title and contents as last drawn, for the popup.
const bigCards = {};
export const bigCard = key => bigCards[key] || null;

const NAMES = { str: 'Str', dex: 'Dex', con: 'Con', int: 'Int', wis: 'Wis', cha: 'Cha' };
const ORD = n => `${n}${['th', 'st', 'nd', 'rd'][n % 10 > 3 || Math.floor(n / 10) === 1 ? 0 : n % 10]}`;
// The d20 Roll button and the ? Details button (shared look with the other tabs).
const roll = spec => rollButton(spec);
// The Character tab's spell numbers by "class|spell", for each spell's popup (app.js popCastSpell).
const castNumbers = new Map();
export const castSpellNumbers = key => castNumbers.get(key) || '';
const plus = (kind, arg = '', what = '') => `<button type="button" class="skill-details q-details b-plus" data-b-detail="${esc(kind)}" data-arg="${esc(arg)}" aria-label="Details${what ? `: ${esc(what)}` : ''}" title="Details">?</button>`;
// extra: put after the heading (a ? that opens the card larger).
const card = (title, body, cls = '', extra = '') => (body ? `<section class="b-card${cls}"><h3>${esc(title)}${extra}</h3>${body}</section>` : '');
const check = (title, n) => ({ title, check: title, plain: true, groups: [{ attacks: [n] }] });

// parts (from app.js): { name, skills: [{ name, ranks, total }], choices: (cid, level) => [lines],
//   classAttacks: [{ name, note, attack, dice }], spontaneous: [{ cls, table }], bladebound }
export function renderBuild(app, view, parts) {
  const { state, data } = app;
  const { stats, race } = view;
  const box = $('build');
  const notesFocused = document.activeElement?.id === 'b-notes';
  const { cmb, cmd } = combatManeuvers(stats, view.size, view.haveFeats);
  const init = initiative(stats, view.haveFeats, view.traitFx.initiative);
  const hp = currentHp(state.hpCurrent, stats.hp);
  const temp = (state.tempHp || []).reduce((n, t) => n + t.amount, 0);

  // Header, with XP and Wealth at its end: each opens its popup (app.js popXp, popWealth) to change it.
  const xp = xpProgress(state.xp, state.level, state.xpTrack);
  const money = moneyNow(app, view);
  // Wealth needs the equipment data: loaded once, then drawn again.
  if (!money && !data.gear) app.loadGear().then(() => app.update({}));
  // Negative levels first (app.js popNegLevels: − / + and what they do), highlighted while there are any.
  const neg = negativeLevels(state.buffs);
  const negChip = `<button type="button" class="b-chip${neg ? ' b-neg-on' : ''}" data-b-neg title="Negative levels"><small>Negative levels</small> ${neg}</button>`;
  // The fight's round, before Negative levels: Next round counts every timed effect down (one that runs out switches
  // off and is named here), End fight, and Timers to change how many rounds each has left.
  const ended = app.roundEnded?.() || [];
  const bannerRound = `<span class="b-round"><b>${state.round ? `Round ${state.round}` : 'Fight'}</b>
    <button type="button" class="primary" data-b-next-round>${state.round ? 'Next round' : 'Start round 1'}</button>
    ${state.round ? '<button type="button" data-b-end-fight>End fight</button>' : ''}
    <button type="button" data-b-timers>Timers</button>
    <button type="button" data-b-turn-help>Turn help</button>
    <button type="button" data-b-rolls>Rolls</button>
    ${ended.length && state.round ? `<span class="b-ended">Ended: ${esc(ended.join(', '))}</span>` : ''}</span>`;
  const headMoney = `<span class="b-head-money">${bannerRound}${negChip}<button type="button" class="b-chip" data-b-xp title="Experience"><small>XP</small> ${xp.xp.toLocaleString('en-US')}${xp.next !== null
      ? `<small class="muted"> / ${xp.next.toLocaleString('en-US')}</small>` : ''}${xp.ready ? ' <small class="b-ready">level up</small>' : ''}</button>
    <button type="button" class="b-chip" data-b-wealth title="Wealth"><small>Wealth</small> ${money ? esc(formatGp(money.left)) : '…'}</button></span>`;
  const deity = data.deitiesById?.get(state.deity);
  const head = `<div class="b-head">${state.name ? `<b class="b-name">${esc(state.name)}</b>` : ''}
      <span>${esc(race.name)} ${esc(view.counts.map(e => `${e.cls.name}${e.cls.archetypes?.length ? ` (${e.cls.archetypes.join(', ')})` : ''} ${e.level}`).join(' / '))}</span>
      <span class="muted">${esc([race.size, state.alignment, deity ? `${deity.name} (${deity.alignment})` : '',
        (view.senses || race.senses || []).join(', ')].filter(Boolean).join(' · '))}</span>${headMoney}</div>`;

  // Core numbers.
  // One row of the numbers card: label, value, d20, ?, then a note (CMD); an empty cell keeps the columns lined up.
  // A long value (a DR or Resist list) takes the rest of the row and may wrap (b-long), so it doesn't run off a narrow card.
  const stat = (label, value, rollHtml = '', plusHtml = '', note = '') => `<div class="b-stat"><span>${label}</span><b${String(value).replace(/<[^>]*>|&[a-z]+;/g, 'x').length > 12 ? ' class="b-long"' : ''}>${value}</b>${rollHtml || '<span></span>'}${plusHtml || '<span></span>'}${note ? `<span class="muted">${note}</span>` : ''}</div>`;
  const dr = [...(view.gear.dr ? [`${view.gear.dr}/—`] : []), ...(view.classDr || []).map(d => `${d.value}/${d.against}`),
    ...effectDr(view.buffs).map(d => `${d.value}/${d.against} (${d.from})`)];
  // Energy resistance from active effects (resist energy, a ring of energy resistance); protection from energy absorbs.
  // A race's fly speed (strix, syrinx, wyvaran...), shown beside the land speed.
  // (Haste adds to it too.)
  const raceFly = raceFlySpeed(view.race);
  const fly = raceFly && { ...raceFly, speed: speedWithEffects(raceFly.speed, view.buffs, view.customAll, false) };
  // Racial resistance too (race-options.js raceResistances); for each energy the highest counts.
  const raceResist = raceResistances(view.race);
  const fromFx = effectResist(view.buffs);
  const bestResist = new Map();
  for (const r of [...raceResist.filter(x => x.type), ...fromFx.filter(x => !x.absorb)]) if (!(bestResist.get(r.type)?.value >= r.value)) bestResist.set(r.type, r);
  const resist = [...[...bestResist.values()].sort((a, b) => a.type.localeCompare(b.type)).map(r => `${r.type} ${r.value} (${r.from})`),
    ...raceResist.filter(x => x.choice).map(r => `${r.choice.join(', ').replace(/, (?=[^,]*$)/, ' or ')} ${r.value} (${r.from}: one, your choice)`),
    ...fromFx.filter(x => x.absorb).map(r => `${r.type}: absorbs 12/caster level (max 120) (${r.from})`)];
  // AC and HP: in the highlighted row at the top, beside who the character is.
  // HP first and biggest (the most used number in a fight): Damage and Heal ask for the amount; Full restores it.
  // Its color warns when it's low (half or less) and when it's 0 or below.
  const hpState = hp <= 0 ? ' b-hp-down' : hp * 2 <= stats.hp ? ' b-hp-low' : '';
  // A kineticist's burn deals nonlethal damage (character level per point) that can't be healed until the burn goes:
  // shown under the number, staggered when it equals the hit points left and unconscious when it's more.
  const nl = parts.burn?.nonlethal || 0;
  const nlNote = nl ? `<span class="muted b-hp-nl">${nl} nonlethal (burn)${nl > hp ? ' · unconscious' : nl === hp ? ' · staggered' : ''}</span>` : '';
  // The last damage or healing (the hit point log), under the number: tap Log for the rest and to take one back.
  const last = state.hpLog?.[0];
  const lastHp = last ? `<span class="muted b-hp-last">Last: ${esc(hpLogWords(last))}${last.note ? ` (${esc(last.note)})` : ''}</span>` : '';
  const hpBox = `<div class="b-hp b-hp-big${hpState}" data-big="hp"><span>HP</span><b>${hp}</b><span class="muted">/ ${stats.hp}${temp ? ` +${temp} temp` : ''}</span>${nlNote}
          <button type="button" class="b-hp-damage" data-b-hp="damage">Damage</button><button type="button" class="b-hp-heal" data-b-hp="heal">Heal</button>
          <button type="button" data-b-hp="full">Full</button>${state.hpLog?.length ? '<button type="button" data-b-hp="log">Log</button>' : ''}${plus('result', 'hp', 'hit points')}${lastHp}</div>`;
  // Languages under the numbers: tap to choose them (app.js popLanguages); how many are still to choose, or too many.
  const L = view.languages;
  const toChoose = L ? L.slots - L.picks.length : 0;
  const langLine = L ? `<p class="b-langs"><button type="button" class="link" data-b-langs><b>Languages</b></button> ${esc(L.known.join(', ') || 'none yet')}${toChoose > 0
    ? ` <small class="muted">(${toChoose} more to choose)</small>` : ''}${L.problems.length ? ' <small class="warning">⚠ too many</small>' : ''}</p>` : '';
  // AC in a white box like Init's, beside it.
  const acBox = `<div class="b-hp-big b-ac b-ac-big" data-big="ac"><span>AC</span><b>${stats.ac}</b><span class="muted b-ac-sub"><span>touch ${stats.touch}</span> <span>flat-footed ${stats.flatFooted}</span></span>${plus('ac', '', 'AC')}</div>`;
  // The banner's row of numbers (under AC): saves, BAB, CMB with CMD, speed (and a fly speed), each with its d20 and ?.
  const num = (label, value, rollHtml = '', plusHtml = '', note = '') => `<span class="b-num"><span>${label}</span><b>${value}</b>${note ? `<span class="muted">${note}</span>` : ''}${rollHtml}${plusHtml}</span>`;
  const bSave = (label, key) => num(label, signed(stats[key]), roll(check(label, stats[key]), label), plus('save', { fort: 'Fortitude', ref: 'Reflex', will: 'Will' }[key], label));
  const numsRow = `<div class="b-nums">${bSave('Fort', 'fort')}${bSave('Ref', 'ref')}${bSave('Will', 'will')}
      ${num('BAB', esc(formatBab(stats.bab)), roll({ title: 'Base attack bonus', check: 'BAB', groups: [{ attacks: stats.bab }] }, 'BAB'))}
      ${num('CMB', signed(cmb), roll({ title: 'Combat maneuver check', check: 'CMB', groups: [{ attacks: [cmb] }] }, 'CMB'), plus('cmb', '', 'CMB and CMD'))}${num('CMD', cmd)}
      ${num('Speed', view.speed ? `${view.speed} ft.` : '—', '', plus('result', 'speed', 'speed'), fly ? `fly&nbsp;${fly.speed}&nbsp;ft.${fly.maneuverability ? ` (${fly.maneuverability})` : ''}` : '')}</div>`;
  // The Abilities card: the ability scores in a column on the left; damage reduction, resistances and SR (when any) on the right.
  const defStats = `${dr.length ? stat('DR', esc(dr.join(', '))) : ''}
          ${resist.length ? stat('Resist', esc(resist.join(', '))) : ''}
          ${view.sr && (view.sr.value || view.sr.notes.length) ? stat('SR', view.sr.value ? String(view.sr.value) : '—', '', '', esc([view.sr.from, ...view.sr.notes].filter(Boolean).join(' · '))) : ''}`.trim();
  // The ability scores: on the banner, in a column under the portrait (and in the big view with the defenses).
  // A damaged or drained ability is marked (b-ab-hurt), with the points named under the scores.
  const hurtWords = a => [stats.damage[a] ? `${stats.damage[a]} damage` : '', stats.drain[a] ? `${stats.drain[a]} drain` : ''].filter(Boolean).join(', ');
  const abilityRows = `<div class="b-abilities">${ABILITIES.map(a => `<div class="b-ab${hurtWords(a) ? ' b-ab-hurt' : ''}"${hurtWords(a) ? ` title="${esc(hurtWords(a))}"` : ''}><span>${NAMES[a]}</span><b>${stats.scores[a]}</b><span class="muted">${signed(stats.mod[a])}</span>${roll(check(`${NAMES[a]} check`, stats.mod[a] + (stats.fx.checks || 0) + (view.flawFx?.checks?.[a] || 0)), `${NAMES[a]} check`)}${plus('ability', a, NAMES[a])}</div>`).join('')}</div>`;
  const hurtList = ABILITIES.filter(a => hurtWords(a)).map(a => `${NAMES[a]} ${hurtWords(a)}`);
  const warnings = abilityHurtWarnings(stats.scores, state.abilityHurt);
  const hurtNote = hurtList.length || warnings.length ? `<p class="b-hurt-note">${esc(hurtList.join(' · '))}${warnings.map(w => `<br><span class="warning">⚠ ${esc(`${NAMES[w.ability]}: ${w.text}`)}</span>`).join('')}</p>` : '';
  // In the larger card: damage and drain for each ability, with − / + (app.js changeHurt).
  const step = (a, kind, n, d) => `<button type="button" class="b-step" data-b-hurt="${a}|${kind}|${d}"${d < 0 && !n ? ' disabled' : ''} aria-label="${d < 0 ? 'Less' : 'More'} ${NAMES[a]} ${kind}">${d < 0 ? '−' : '+'}</button>`;
  const hurtCell = (a, kind) => { const n = state.abilityHurt[a]?.[kind] || 0; return `<span class="b-hurt-cell">${step(a, kind, n, -1)}<b${n ? ' class="warning"' : ''}>${n}</b>${step(a, kind, n, 1)}</span>`; };
  const hurtTable = `<h4 class="b-sub">Ability damage and drain</h4>
    <table class="b-hurt"><thead><tr><th></th><th>Damage</th><th>Drain</th></tr></thead><tbody>
      ${ABILITIES.map(a => `<tr><th>${NAMES[a]}</th><td>${hurtCell(a, 'damage')}</td><td>${hurtCell(a, 'drain')}</td></tr>`).join('')}</tbody></table>
    ${warnings.map(w => `<p class="warning">⚠ ${esc(`${NAMES[w.ability]}: ${w.text}`)}</p>`).join('')}
    <p class="hint"><b>Damage</b> (poison, disease, shadows...) leaves the score but gives −1 for every 2 points on everything that
      ability counts for; Rest heals 1 point of each a night (2 after a full day of bed rest). Damage equal to the score
      knocks you out (Constitution: you die). <b>Drain</b> lowers the score itself until magic (restoration) brings it back.</p>`;
  const core = `<div class="b-split${defStats ? '' : ' b-solo'}">
        ${abilityRows}
        ${defStats ? `<div class="b-grid">${defStats}</div>` : ''}
      </div>`;
  const resLine = [dr.length ? `DR ${dr.join(', ')}` : '', ...resist,
    view.sr && view.sr.value ? `SR ${view.sr.value}${view.sr.from ? ` (${view.sr.from})` : ''}` : ''].filter(Boolean);
  // (A tap on it opens your ability scores and defenses larger.)
  const bannerRes = resLine.length ? `<p class="b-res" data-big="abilities"><b>Resistances</b> ${esc(resLine.join(' · '))}</p>` : '';

  // On now: effects counting, each with a switch-off.
  // (Conditions have their own row, so they aren't listed here too.)
  const isCondition = id => buffById.get(id)?.group === 'condition' && !buffById.get(id)?.levels;
  // (An effect counting down shows its rounds left: "Haste · 4 rounds".)
  const roundsText = x => { const r = buffRounds(x, buffById.get(x.id), data.spells); return Number.isInteger(r) ? ` · ${r} round${r === 1 ? '' : 's'}` : ''; };
  const onNow = [...state.buffs.filter(x => x.on !== false && !isCondition(x.id)).map(x => ({ name: buffById.get(x.id)?.name && buffById.get(x.id).name + roundsText(x), off: `buff:${x.id}` })).filter(x => x.name),
    ...(view.fromItems || []).map(x => ({ name: x.label })),
    ...(view.gearMagic || []).map(name => ({ name })),
    ...state.customEffects.map((c, i) => ({ name: c.name || 'Custom effect', off: `custom:${i}`, on: c.on && c.value })).filter(x => x.on),
    ...(view.traitSwitches || []).filter(s => s.on).map(s => ({ name: s.name, off: s.always ? '' : `trait:${s.key}` })),
    ...defenseOn(state.combat, view.defenseOpts).map(x => ({ name: x.label, off: `combat:${x.key}` }))];
  const effects = onNow.length ? `<ul class="b-chips">${onNow.map(x => `<li>${esc(x.name)}${x.off ? `<button type="button" class="link" data-b-off="${esc(x.off)}" aria-label="Switch off ${esc(x.name)}">×</button>` : ''}</li>`).join('')}</ul>`
    : '<p class="muted">Nothing on. Tap here to add spells, abilities, conditions and your own effects.</p>';
  // On the banner: Active effects (chips with ×; a tap, or + Add effects, opens them larger to add more) and, when there
  // are any, Resistances in one line (damage reduction, energy resistance, spell resistance).
  const bannerFx = `<div class="b-banner-fx b-onnow"><span class="b-fx-title">Active effects</span>${onNow.length
      ? `<ul class="b-chips">${onNow.map(x => `<li>${esc(x.name)}${x.off ? `<button type="button" class="link" data-b-off="${esc(x.off)}" aria-label="Switch off ${esc(x.name)}">×</button>` : ''}</li>`).join('')}</ul>`
      : '<span class="muted">nothing on</span>'}<button type="button" class="b-addfx">+ Add effects</button></div>`;
  // Conditions, in a box like Active effects: only the ones on, each with × to switch it off; a tap, or + Conditions,
  // opens them all (app.js popConditions) to switch on with one tap.
  const condOn = state.buffs.filter(x => x.on !== false && isCondition(x.id)).map(x => x.id);
  const bannerCond = `<div class="b-banner-fx b-condbox"><span class="b-fx-title">Conditions</span>${condOn.length
      ? `<ul class="b-chips">${condOn.map(id => `<li>${esc(buffById.get(id).name)}<button type="button" class="link" data-b-cond="${esc(id)}" aria-label="Switch off ${esc(buffById.get(id).name)}">×</button></li>`).join('')}</ul>`
      : '<span class="muted">none</span>'}<button type="button" class="b-addfx" data-b-cond-more>+ Conditions</button></div>`;

  // Daily uses: a running total beside each; tapping opens the popup to check them off.
  const daily = dailyUses(view, { spellTables: parts.spontaneous, bladebound: parts.bladebound, powers: parts.powers, items: parts.itemUses });
  // An ability's uses: a box to check for each one (up to 12), or for a bigger pool its uses left and a Use button (one
  // use, round or point spent). The count opens Daily uses to change it.
  const useDaily = name => {
    const d = daily.find(x => x.name === name);
    if (!d) return '';
    const left = usesLeft(d, state.daily);
    if (d.max <= 12) {
      const used = d.max - left;
      return `<span class="b-use-left b-ticks-line">${Array.from({ length: d.max }, (_, i) => `<input type="checkbox" data-b-tick-line="${esc(d.key)}" data-n="${i + 1}"${i < used ? ' checked' : ''} aria-label="${esc(d.name)}: use ${i + 1}">`).join('')}
        <button type="button" class="link" data-b-uses="${esc(d.key)}"><b>${left}</b>/${d.max} left</button></span>`;
    }
    return `<span class="b-use-left"><button type="button" class="link" data-b-uses="${esc(d.key)}"><b>${left}</b> / ${d.max}${d.unit === 'uses' ? '' : ` ${esc(d.unit)}`} left</button>
      <button type="button" data-b-use-daily="${esc(d.key)}"${left ? '' : ' disabled'}>Use</button></span>`;
  };
  const channelName = c => `Channel ${c.energy} energy${c.source !== 'Cleric' ? ` (${c.source})` : ''}`;

  // Actions: weapons with attack, damage and critical rolls; class attacks; channel energy, lay on hands, smite and
  // the other abilities with daily uses (each with a Use button); then the spells.
  const weapons = weaponSummaries(app, view);
  // Each number stays on one line with its d20 (b-rc).
  // (In a popup a long one may wrap after a slash: +8/+8/+8/ +3/+3.)
  const rc = (text, rollHtml) => `<span class="b-rc"><span>${esc(text).replaceAll('/', '/<wbr>')}</span>${rollHtml}</span>`;
  const atk = weapons.map(w => `<tr><td><span class="b-wname">${esc(w.name)}${w.proficient ? '' : ' <span class="warning" title="Not proficient: −4">⚠</span>'}</span>${w.range ? `<small class="muted b-range">${esc(w.range)}</small>` : ''}</td>
      <td>${rc(w.attack, roll(w.rolls.attack, `${w.name} attack`))}</td>
      <td>${rc(w.damage, roll(w.rolls.damage, `${w.name} damage`))}</td>
      <td class="b-crit">${rc(w.critical, w.rolls.crit ? roll(w.rolls.crit, `${w.name} critical damage`) : '')}</td>
      <td>${plus('weapon', `${w.index}`, w.name)}</td></tr>`
    // Under it: an attack of opportunity or a combat maneuver a trait adds with it (Heirloom Weapon).
    + (w.traitRolls || []).map(r => `<tr class="b-subrow"><td><small class="muted">↳ ${esc(r.label)}</small></td>
      ${r.spec ? `<td>${rc(r.text, roll(r.spec, `${w.name}: ${r.label}`))}</td><td>${r.damage ? esc(r.damage) : ''}</td><td class="b-crit"></td><td></td>`
        // A note with nothing to roll (ki strike, ki weapons on) spans the other columns and wraps, so it doesn't widen the table.
        // Perfect strike, energy attunement...: Use takes a point from the pool; black blade strike switches on or off.
        : `<td colspan="4" class="b-subnote"><small class="muted">${esc(r.note)}</small>${r.use ? useDaily(r.use) : ''}${r.toggle
          ? ` <button type="button" data-b-toggle="${esc(r.toggle.key)}">${r.toggle.on ? 'Switch off' : 'Switch on'}</button>` : ''}</td>`}</tr>`).join('')).join('');
  const combat = app.state.combat || {};
  const switches = [['powerAttack', 'Power Attack'], ['deadlyAim', 'Deadly Aim'], ['rapidShot', 'Rapid Shot'], ['pointBlank', 'Point-Blank Shot']]
    .filter(([, f]) => view.haveFeats.includes(f))
    .map(([k, f]) => `<label class="b-switch"><input type="checkbox" data-b-combat="${k}"${combat[k] ? ' checked' : ''}> ${esc(f)}</label>${plus('combatswitch', k, f)}`).join('')
    // Class attack switches (spell combat, mounted charge): counted as effects in every number.
    + defenseSwitches(view.defenseOpts).filter(s => s.attack)
      .map(s => `<label class="b-switch"><input type="checkbox" data-b-combat="${esc(s.key)}"${combat[s.key] ? ' checked' : ''}> ${esc(s.label)}</label>${plus('defense', s.key, s.label)}`).join('');
  // A kinetic blast row has Infuse (tab-blast.js): its infusions, metakinesis and gather power, shown under its name.
  const classAtk = parts.classAttacks.map((c, i) => `<tr><td>${esc(c.name)}${c.blast ? `<br><button type="button" class="b-infuse" data-b-infuse="${esc(c.name)}">Infuse</button>${c.planText
        ? ` <small class="b-plan">${esc(c.planText)}</small>` : ''}` : ''}</td><td>${c.attack !== null ? esc(signed(c.attack)) : ''}</td><td>${esc(c.dice || c.dc || '')}${c.scale > 1 ? ` <small>×${c.scale}</small>` : ''}${!c.dice ? '' : roll(c.attack !== null
      ? { title: c.name, check: c.name, groups: [{ attacks: Array(c.count || 1).fill(c.attack), damage: c.dice, threat: 20, mult: 2, scale: c.scale || 1 }] }
      : { title: c.name, groups: [{ attacks: [], damage: c.dice, word: c.word || 'extra damage', scale: c.scale || 1 }] }, c.name)}</td><td class="muted">${esc(c.note)}</td><td>${plus('classattack', String(i), c.name)}</td></tr>`).join('');
  // Powers with a roll (force missile, grave touch, fire bolt, a healing touch, extra damage on your attacks...): the
  // touch attack and damage or healing, the save, and their uses left; Details shows the power's text.
  const powerAtk = (parts.powerAttacks || []).map(p => {
    const d = daily.find(x => x.name === p.name);
    const spec = p.attack !== null
      ? { title: p.name, check: p.check, groups: [{ attacks: [p.attack], damage: p.dice, threat: 20, mult: 2 }] }
      : { title: p.name, groups: [{ attacks: [], damage: p.dice, ...(p.heal ? { heal: true } : p.extra ? { word: 'extra damage' } : {}) }] };
    return `<tr><td>${esc(p.name)}</td><td>${p.attack !== null ? esc(signed(p.attack)) : ''}</td><td>${esc(p.dice)}${roll(spec, p.name)}</td>
      <td class="muted">${esc(p.note)}${useDaily(p.name)}</td><td>${d ? plus('daily', d.key, p.name) : ''}</td></tr>`;
  }).join('');
  // Channel energy, lay on hands / touch of corruption (melee touch) and smite (Character tab rows), here too.
  const touch = stats.bab[0] + stats.mod.str + (SIZE_AC[view.size] ?? 0) + stats.fx.attack + (stats.fx['melee-attack'] || 0);
  const powers = [
    ...channelEnergy(stats, view.haveFeats).map(c => `<tr><td>Channel ${esc(c.energy)}${c.source !== 'Cleric' ? ` <small class="muted">(${esc(c.source)})</small>` : ''}</td><td></td><td>${esc(c.dice)}${roll({ title: `Channel ${c.energy} energy`, groups: [{ attacks: [], damage: c.dice, word: 'heals or harms', heal: true }] }, 'channel')}</td><td class="muted">DC ${c.dc} Will half${c.itemTags.length ? ` · <span title="${esc(c.items.join('; '))}">${esc(c.itemTags.join(', '))}</span>` : ''}${useDaily(channelName(c))}</td><td>${plus('classfeat', `Channel ${c.energy} energy`, 'channel energy')}</td></tr>`),
    ...layOnHands(stats).map(l => `<tr><td>${esc(l.name)}</td><td>${l.heals ? '' : esc(signed(touch))}</td><td>${esc(l.dice)}${roll(l.heals ? { title: l.name, groups: [{ attacks: [], damage: l.dice, heal: true }] }
        : { title: l.name, check: 'Melee touch', groups: [{ attacks: [touch], damage: l.dice, threat: 20, mult: 2 }] }, l.name)}</td><td class="muted">${useDaily(l.name)}</td><td>${plus('classfeat', l.name, l.name)}</td></tr>`),
    ...smite(stats).map(sm => `<tr><td>${esc(sm.name)}</td><td>+${sm.attack}</td><td>+${sm.damage}</td><td class="muted">+${sm.deflection} deflection AC · switch it on in Active effects${useDaily(sm.name)}</td><td>${plus('classfeat', sm.name, sm.name)}</td></tr>`),
  ].join('');
  // Every other ability with daily uses (rage, bardic performance, ki, domain and school powers...): uses left and Use.
  const shown = new Set([...channelEnergy(stats, view.haveFeats).map(channelName), ...layOnHands(stats).map(l => l.name), ...smite(stats).map(s => s.name),
    ...(parts.powerAttacks || []).map(p => p.name)]);
  const abilities = daily.filter(d => d.unit !== 'spells' && !d.item && !shown.has(d.name))
    .map(d => `<div class="b-feat b-action"><span>${esc(d.name)}${d.note ? ` <small class="muted">${esc(d.note)}</small>` : ''}</span>${useDaily(d.name)}${plus('daily', d.key, d.name)}</div>`).join('')
    // Class numbers to know in play (slow fall, wholeness of body...), with the feature's text in its ?.
    + (view.classNumbers || []).map(c => `<div class="b-feat b-action"><span>${esc(c.name)} <small class="muted">${esc(c.text)}</small></span>${plus('feature', `monk|${c.name}`, c.name)}</div>`).join('');
  // A kineticist's burn: − / + to change it and Rest to clear it, with what it costs (nonlethal damage) and what
  // elemental overflow gives for it (already added to the kinetic blast rows above).
  const bs = parts.burn;
  const burnHtml = bs ? `<h4 class="b-sub">Burn</h4><div class="b-feats"><div class="b-feat b-burn">
      <span class="b-burn-count"><button type="button" data-b-burn="less" aria-label="One less burn"${bs.burn ? '' : ' disabled'}>−</button>
        <b>${bs.burn}</b> <span class="muted">/ ${bs.max}</span>
        <button type="button" class="primary" data-b-burn="more">+ Accept burn</button>
        <button type="button" data-b-burn="rest"${bs.burn ? '' : ' disabled'}>Rest</button></span>${plus('feature', 'kineticist|Burn', 'Burn')}
      <small class="muted b-burn-note">${esc([`up to ${bs.perRound} a round`,
        bs.burn ? `${bs.nonlethal} nonlethal damage (burn × character level)` : '',
        bs.overflow.attack ? `elemental overflow +${bs.overflow.attack} attack, +${bs.overflow.damage} damage on kinetic blasts` : bs.overflow.max ? `elemental overflow up to +${bs.overflow.max}` : '',
        `gather power: a move action takes ${bs.gather.move} off a blast's burn, a full round ${bs.gather.full}${bs.gather.move > 1 ? ' (supercharge)' : ' (and a move action on your next turn, 3 in all)'}`,
        bs.metakinesis.length ? `metakinesis: ${bs.metakinesis.map(m => `${m.name} ${m.burn} burn`).join(', ')}` : '',
        bs.compositeCut ? `composite blasts cost ${bs.compositeCut} less burn (composite specialization)` : '',
        bs.infusionCut ? `infusions on one blast cost ${bs.infusionCut} less burn in all (infusion specialization)${(bs.infusions || []).length
          ? `: ${bs.infusions.map(i => `${i.name} ${i.after}${i.after !== i.burn ? ` (was ${i.burn})` : ''}`).join(', ')}` : ''}` : '',
        sizeBonusText(bs.sizeBonus), bs.ignoreCrit ? `${bs.ignoreCrit}% to ignore a critical hit or sneak attack` : ''].filter(Boolean).join(' · '))}</small>
      ${bs.bufferMax ? `<span class="b-burn-count b-buffer">Internal buffer <b>${bs.buffer}</b> <span class="muted">/ ${bs.bufferMax}</span>
        <button type="button" data-b-buffer="fill"${bs.buffer < bs.bufferMax ? '' : ' disabled'}>+ Store 1 (accept 1 burn)</button>
        <button type="button" data-b-buffer="spend"${bs.buffer ? '' : ' disabled'}>Spend 1 (instead of burn)</button></span>` : ''}
      ${bs.defense ? `<span class="b-burn-count b-defense"><span><b>${esc(bs.defense.name)}</b> <small class="muted">${esc(bs.defense.text)}${bs.defense.extra
          ? ` · ${bs.defense.extra} burn in it` : ''}</small></span>
        <button type="button" data-b-burn="defense"${bs.defense.extra < bs.defense.maxExtra ? '' : ' disabled'}>+ Accept 1 burn for it</button>${bs.defense.name === 'Force ward'
          ? ` <button type="button" data-b-burn="ward"${(state.tempHp || []).find(t => t.id === 'force-ward')?.amount >= bs.defense.tempMax ? ' disabled' : ''}>Fill force ward</button>` : ''}</span>` : ''}
      ${bs.burn > bs.max ? `<small class="warning b-burn-note">More than 3 + Con modifier (${bs.max}): only burn forced on you counts past that.</small>` : ''}
    </div></div>` : '';
  // A talented monk's ki weapons: what's chosen and whether it's on this round; Choose opens the popup (tab-weapons.js).
  const kiw = app.state.kiWeapons;
  const kiWeaponsHtml = view.tm?.picks.some(p => p.name === 'Ki Weapons') ? `<p class="b-kiw"><b>Ki weapons</b>
      <span class="${kiw.on ? '' : 'muted'}">${kiWeaponsCost(kiw) ? `${esc(kiWeaponsText(kiw))}${kiw.on ? ' · on this round' : ' · off'}` : 'nothing chosen'}</span>
      <button type="button" data-b-kiw>Choose</button>${kiw.on ? ' <button type="button" data-b-kiw-off>Switch off</button>' : ''}</p>` : '';
  // Arcane pool, divine bond, fiendish boon, sacred weapon (weapon-bonds.js): the same kind of line, each its own popup.
  const bondsHtml = (view.bonds || []).map(b => {
    const c = app.state.weaponBonds[b.id] || {};
    const wname = app.data.weaponsById.get(app.state.weapons[c.weapon]?.id)?.name;
    return `<p class="b-kiw"><b>${esc(b.name)}</b>
      <span class="${c.on ? '' : 'muted'}">${bondCost(c) ? `${esc(bondText(c))}${wname ? ` on ${esc(wname)}` : ''}${c.on ? ' · on' : ' · off'}` : `up to +${b.budget}: nothing chosen`}</span>
      <button type="button" data-b-bond="${b.id}">Choose</button>${c.on ? ` <button type="button" data-b-bond-off="${b.id}">Switch off</button>` : ''}</p>`;
  }).join('');
  const noWeapons = atk ? '' : '<p class="hint">No weapons yet: add them on the Weapons tab and they show here with their attack and damage rolls.</p>';
  // Weapons and class abilities in two tables, so a class ability's long note doesn't widen the weapons' columns.
  const attacks = noWeapons + (switches && (atk || classAtk || powerAtk || powers) ? `<div class="b-switches">${switches}</div>` : '')
    + (atk ? `<table class="b-table"><thead><tr><th>Weapon</th><th>Attack</th><th>Damage</th><th>Critical</th><th></th></tr></thead><tbody>${atk}</tbody></table>` : '')
    + kiWeaponsHtml + bondsHtml
    + (classAtk || powerAtk || powers ? `<table class="b-table b-class-table"><tbody class="b-class-attacks">${classAtk}${powerAtk}${powers}</tbody></table>` : '')
    + burnHtml;
  // (Class abilities come after the spells: Actions is ordered by how often each part is used at the table.)
  const abilitiesHtml = abilities ? `<h4 class="b-sub">Class abilities</h4><div class="b-feats">${abilities}</div>` : '';

  // Defense: the defensive switches, armor a class feature gives, and situational notes (the worn armor's numbers are
  // on the Armor tab; AC is in the highlighted row).
  const sit = view.situational || {};
  const notes = [...(sit.ac || []), ...(sit.fort || []), ...(sit.ref || []), ...(sit.will || [])];
  const classArmor = parts.classGear.map((g, i) => [g, i]).filter(([g]) => g.kind === 'armor')
    .map(([g, i]) => `<div class="b-feat"><span>${esc(g.name)} <small class="muted">${esc(g.note)}</small></span>${plus('classgear', String(i), g.name)}</div>`).join('');
  const defenseSw = `<div class="b-switches b-defense-sw">${defenseSwitchesHtml(view, state.combat, s => plus('defense', s.key, s.label))}</div>`;
  // Concealment from active effects (blur, displacement...): the miss chance on attacks against you.
  const miss = missChance(view.buffs);
  const missHtml = miss ? `<div class="b-feats"><div class="b-feat"><span><b>Miss chance ${miss.chance}%</b> <small class="muted">(${esc(miss.from.join(', '))}):
      attacks against you miss on a d100 roll of ${miss.chance} or less${miss.chance >= 50 ? '; total concealment' : '; concealment'}</small></span></div></div>` : '';
  const defense = `${defenseSw}${missHtml}${classArmor ? `<h4 class="b-sub">From your class</h4><div class="b-feats">${classArmor}</div>` : ''}
      ${notes.length ? `<h4 class="b-sub">Situational</h4><div class="b-feats">${[...new Set(notes)].map(n => {
        // "Trap sense: +1 on Reflex saves against traps." -> a ? with the Trap sense class feature.
        const name = n.split(':')[0].replace(/\s*\(.*\)$/, '').trim();
        return `<div class="b-feat"><span>${esc(n)}</span>${plus('classfeat', name, name)}</div>`;
      }).join('')}</div>` : ''}`;

  // Spellcasting: prepared spells with cast boxes; spontaneous casters' spells known by level.
  const spells = renderSpells(app, view, parts, useDaily);

  // A feature and its later steps share a key, so only the latest shows: "sneak attack +3d6", "trap sense +1",
  // "damage reduction 2/-", "metakinesis (maximize)", "2nd favored enemy", "+2 save bonus against poison".
  const featureStepKey = n => n.replace(/^(?:\d+(?:st|nd|rd|th)|[+-]\d+)\s+/i, '').replace(/\s*\([^)]*\)\s*$/, '')
    .replace(/[\s+\-]*\d.*$/, '').replace(/s$/i, '').toLowerCase();
  // Class choices and features.
  // On the card, a short line per class (its features and choices by name); the full list with each ? opens larger.
  const featureSummary = view.counts.map(e => {
    const all = e.cls.progression.slice(0, e.level).flatMap(r => [...(r.special || []), ...(r.archetype_features || []).map(f => f.name)]);
    const names = [...new Map(all.map(n => [featureStepKey(n), n])).values()]
      .map(n => n[0].toUpperCase() + n.slice(1));
    const picks = parts.choices(e.cls.id, e.level).map(c => c.name);
    const also = offTableFeatures(e.cls).map(f => f.name);
    return `<p class="b-summary"><b>${esc(e.cls.name)} ${e.level}:</b> ${esc([...also, ...names, ...picks].join(' · ') || '—')}</p>`;
  }).join('');
  const features = view.counts.map(e => {
    const all = e.cls.progression.slice(0, e.level).flatMap(r => [...(r.special || []), ...(r.archetype_features || []).map(f => f.name)]);
    // One line a feature: a feature that grows ("sneak attack +1d6", "+2d6"; "trap sense +1") shows only its latest step.
    const latest = new Map(all.map(n => [featureStepKey(n), n]));
    const tagged = [...latest.values()].map(n => {
      const how = featureHandling(e.cls.id, n);
      const short = firstSentence(parts.featureText?.(e.cls.id, n));
      return `<div class="b-feat"><span>${esc(n[0].toUpperCase() + n.slice(1))}${how !== 'text' ? ` <span class="how how-${how}" title="${esc(HANDLING[how])}"></span>` : ''}${short ? `<small class="muted b-short">${esc(short)}</small>` : ''}</span>${plus('feature', `${e.cls.id}|${n}`, n)}</div>`;
    }).join('');
    // First, the features the level table doesn't name (weapon and armor proficiency, bonus languages...).
    const also = offTableFeatures(e.cls).map(f => `<div class="b-feat"><span>${esc(f.name)}</span>${plus('feature', `${e.cls.id}|${f.name}`, f.name)}</div>`).join('');
    // Each choice (archetype, bloodline, domain, rage power...) on its own line with a ?.
    const choices = parts.choices(e.cls.id, e.level).map((c, i) => `<div class="b-feat"><span><small class="muted">${esc(c.label)}:</small> ${esc(c.name)}${c.note ? ` <small class="muted">(${esc(c.note)})</small>` : ''}</span>
      ${c.pop ? plus('choice', `${e.cls.id}|${i}`, c.name) : ''}</div>`).join('');
    return `<div class="b-class"><b>${esc(e.cls.name)} ${e.level}</b><div class="b-feats">${also}${tagged}</div>
      ${choices ? `<h4 class="b-sub">Choices</h4><div class="b-feats">${choices}</div>` : ''}</div>`;
  }).join('');

  // Feats and traits.
  // Each feat, trait and racial trait on its own line with a ? for its rules text.
  const row = (name, tag, kind, arg) => `<div class="b-feat"><span>${esc(name)}${tag ? ` <small class="muted">${esc(tag)}</small>` : ''}</span>${arg ? plus(kind, arg, name) : ''}</div>`;
  const featRows = [...view.chosen.map(f => row(f.name, '', 'chosenfeat', f.id)),
    ...view.granted.map(n => row(n, 'from your class', 'feat', data.feats.find(f => f.name === n)?.id))];
  const racial = (race.traits || []).filter(t => !t.kind);
  // The Feats and traits card under Skills, in the same look: a line each (with what it is, small) and a ? for its text.
  // Under each name, its rules in short (short-rules.js); the ? has the full text.
  const skillLike = (name, tag, kind, arg, short = '') => `<div class="b-has"><span>${esc(name)}${tag ? ` <small class="muted">${esc(tag)}</small>` : ''}${short ? `<small class="muted b-short">${esc(short)}</small>` : ''}</span>${arg ? plus(kind, arg, name) : '<span></span>'}</div>`;
  const featList = [
    ['Feats', [...view.chosen.map(f => skillLike(f.name, '', 'chosenfeat', f.id, featShort(data.featsById.get(f.id)))),
      ...view.granted.map(n => { const f = data.feats.find(x => x.name === n); return skillLike(n, 'from your class', 'feat', f?.id, featShort(f)); })]],
    ['Traits', view.traits.map(t => skillLike(t.name, t.category ? `${t.category}` : '', 'trait', t.id, traitShort(t)))],
    ['Racial traits', racial.map(t => skillLike(t.name, '', 'racial', t.name, firstSentence(t.text)))],
  ].filter(([, rows]) => rows.length).map(([h, rows]) => `<h4 class="b-sub">${h}</h4><div class="b-skills b-featlist">${rows.join('')}</div>`).join('')
    || '<p class="muted">None yet.</p>';
  const feats = `<h4 class="b-sub">Feats</h4><div class="b-feats">${featRows.join('') || '<span class="muted">None</span>'}</div>
    ${view.traits.length ? `<h4 class="b-sub">Traits</h4><div class="b-feats">${view.traits.map(t => row(t.name, t.category ? `${t.category} trait` : '', 'trait', t.id)).join('')}</div>` : ''}
    ${racial.length ? `<h4 class="b-sub">Racial traits</h4><div class="b-feats">${racial.map(t => row(t.name, '', 'racial', t.name)).join('')}</div>` : ''}`;

  // Skills: every skill you can use, in its own column on the right (no scrolling); ones with ranks or a bonus beyond the
  // ability modifier stand out, the rest are grayed.
  // Trained-only skills without ranks (Knowledge, Handle Animal, Profession...) are left out, even the ones with a small
  // untrained use (Knowledge checks of DC 10 or less); a class feature that opens them (bardic knowledge...) keeps them.
  const usable = parts.skills.filter(s => s.usable && !s.limited);
  const hidden = parts.skills.length - usable.length;
  const skills = parts.skills.length ? `<div class="b-skills">${usable.map(s => `<div class="${s.ranks > 0 || s.bonus !== 0 ? 'b-has' : 'b-plain'}">
      <span>${esc(s.name)}</span><b>${signed(s.total)}</b>${roll(check(s.name, s.total), s.name)}${plus('skill', s.name, s.name)}</div>`).join('')}</div>
    <p class="hint">${parts.skills.filter(s => s.ranks > 0).length} with ranks.${hidden ? ` ${hidden} trained-only skill${hidden === 1 ? '' : 's'} without ranks left out (they're on the Skills tab).` : ''}</p>` : '';

  // Companions.
  const comps = renderCompanions(app, view);

  // Gear: what class features make, magic items, potions, scrolls and wands made, the rest of the inventory (each on its
  // own line with a ?), then money and load.
  const gearRow = (name, note, kind, arg) => `<div class="b-feat"><span>${esc(name)}${note ? ` <small class="muted">${esc(note)}</small>` : ''}</span>${kind ? plus(kind, arg, name) : ''}</div>`;
  const list = (title, rows) => (rows.length ? `<h4 class="b-sub">${title}</h4><div class="b-feats">${rows.join('')}</div>` : '');
  const fromClass = parts.classGear.map((g, i) => gearRow(g.name, g.note, 'classgear', String(i)));
  // Magic items: worn or not (check), what each gives, its sometimes-bonuses and Details, as in Active effects.
  // Under each: a box for each of its uses a day (item-uses.js; New day clears them) and for each charge it has that
  // doesn't come back (a staff's, a ring of the ram's: checked as they're spent, unchecked to put one back).
  const itemUsesHtml = src => {
    const e = src.entry;
    const pre = `item-${e.id}${e.option ? `-${e.option}` : ''}-`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const uses = daily.filter(d => d.item && d.key.startsWith(pre) && /^\d+$/.test(d.key.slice(pre.length)));
    const unit = d => (d.unit === 'uses' ? '/day' : ` ${d.unit} a day`);
    const lines = uses.map(d => `<div class="item-use"><small class="muted">${d.max}${unit(d)}${d.power ? ` · ${esc(d.power)}` : ''}</small>${useDaily(d.name)}</div>`);
    const max = maxCharges(src.item);
    if (max) {
      const left = Math.min(max, e.charges ?? max);
      const i = src.ref.slice(2);
      lines.push(`<div class="item-use"><small class="muted">Charges</small>${max <= MAX_BOXES
        ? `<span class="b-use-left b-ticks-line">${Array.from({ length: max }, (_, n) => `<input type="checkbox" data-b-item-charge="${i}" data-n="${n + 1}"${n < max - left ? ' checked' : ''} aria-label="Charge ${n + 1}">`).join('')}<span class="item-left"><b>${left}</b>/${max} left</span></span>`
        : `<span class="b-use-left"><b>${left}</b>/${max} left</span>`}</div>`);
    }
    return lines.join('');
  };
  const magic = [...ownedSources(state, data).filter(src => src.ref.startsWith('m:')).map(src => itemRowHtml(src, { extra: itemUsesHtml(src) })),
    // Custom magic items (Magic Items tab, Custom): name, what they do, worn or not.
    ...(state.customItems || []).map(it => `<li><span>${esc(it.name)}${it.qty > 1 ? ` ×${it.qty}` : ''} <small class="muted">${esc(it.slot)} · custom${it.off ? ' · not worn' : ''}
      · ${esc((it.powers || []).map(p => customPowerText(p)).filter(Boolean).join('; '))}</small></span></li>`)];
  // Potions, scrolls and wands: the spell's numbers and rolls at the item's caster level, and Use (one used up, or a
  // wand charge: 50 to a wand).
  const spellsById = data.spells ? new Map(data.spells.map(s => [s.id, s])) : null;
  if (!spellsById && state.craftedItems.length) app.loadSpells().then(() => app.update({}));
  // Consumables in columns (potions, scrolls, wands, alchemical items), each name opening its popup (app.js
  // popConsumable) with how many are left, Use, its numbers and rolls, and its text. arg: "c|index" for a potion, scroll
  // or wand, "g|index" for an inventory item.
  const consName = (label, arg, note) => `<div class="b-feat"><button type="button" class="link item-link b-spell-name" data-b-detail="consumable" data-arg="${esc(arg)}">${esc(label)}</button>${note ? ` <small class="muted">${esc(note)}</small>` : ''}</div>`;
  const consCols = { potion: [], scroll: [], wand: [], alchemical: [], ammo: [] };
  state.craftedItems.forEach((e, i) => {
    const spell = spellsById?.get(e.spellId);
    const nums = spell ? itemSpellNumbersHtml(view, data.classes, spell, e.cl) : '';
    castNumbers.set(`item|${i}`, nums ? `<div class="b-spell-nums">${nums}</div>` : '');
    consCols[e.kind]?.push(consName(`${e.spellName}${e.qty > 1 ? ` ×${e.qty}` : ''}`, `c|${i}`, e.kind === 'wand' ? `${e.charges ?? 50} charges` : ''));
  });
  if (state.inventory.length && !data.gearById) app.loadGear().then(() => app.update({}));
  if (data.gearById) state.inventory.forEach((e, i) => {
    const item = data.gearById.get(e.id);
    if (item?.category === 'Alchemical Items') consCols.alchemical.push(consName(`${item.name}${e.qty > 1 ? ` ×${e.qty}` : ''}`, `g|${i}`, ''));
  });
  // A launcher's ammunition (arrows, bolts...), "a|weapon index".
  if (data.ammo) state.weapons.forEach((w, i) => {
    const a = w.ammo?.count && data.ammo.find(x => x.id === w.ammo.id);
    if (a) consCols.ammo.push(consName(`${a.name}${w.ammo.enh ? ` +${w.ammo.enh}` : ''} ×${w.ammo.count}`, `a|${i}`, ''));
  });
  const consTitles = { potion: 'Potions', scroll: 'Scrolls', wand: 'Wands', alchemical: 'Alchemical items', ammo: 'Ammunition' };
  const consCount = Object.values(consCols).reduce((n, l) => n + l.length, 0);
  const consumables = consCount ? `<div class="spell-cols b-consumables">${Object.entries(consCols).filter(([, l]) => l.length)
    .map(([k, l]) => `<div class="b-spell-level"><h4 class="b-sub">${consTitles[k]}</h4><div class="b-spell-list">${l.join('')}</div></div>`).join('')}</div>` : '';
  // Armor and shield worn, and weapons: magic or not, with what makes each one special.
  const worn = [['armor', view.gear.armor, state.armorEnh, state.armorMw, state.armorAbilities],
                ['shield', view.gear.shield, state.shieldEnh, state.shieldMw, state.shieldAbilities]]
    .filter(([, a]) => a).map(([what, a, enh, mw, abilities]) => {
      const prefix = magicPrefix(enh || 0, mw && !a.mw_included, abilities || []);
      // "+1 shadow mithral chain shirt" (a material's name starts the armor's: lower it after a prefix).
      const name = prefix ? `${prefix} ${a.material ? a.name.replace(/^./, c => c.toLowerCase()) : a.name}` : a.name;
      const bonus = (a.bonus || 0) + (enh || 0);
      const note = [`+${bonus} ${what} bonus`, a.material_notes || ''].filter(Boolean).join(' · ');
      return gearRow(name.replace(/^[a-z]/, c => c.toUpperCase()), note, 'armor', a.id);
    });
  const weaponRows = data.weaponsById ? state.weapons.map((e, i) => {
    const w = data.weaponsById.get(e.id);
    return w ? gearRow(weaponLabel(w, e) + (e.qty > 1 ? ` ×${e.qty}` : ''), '', 'weapon', String(i)) : '';
  }).filter(Boolean) : [];
  // Everything else carried (data/equipment.json; loaded on first need, then drawn again).
  // (Alchemical items are with the consumables.)
  const carried = data.gearById ? state.inventory.map(e => {
    const item = data.gearById.get(e.id);
    return item && item.category !== 'Alchemical Items' ? gearRow(`${item.name}${e.qty > 1 ? ` ×${e.qty}` : ''}`, e.variant && e.variant !== 'Common' ? e.variant.toLowerCase() : '', 'gear', item.id) : '';
  }).filter(Boolean).concat((state.customGear || []).map(g => gearRow(`${g.name}${g.qty > 1 ? ` ×${g.qty}` : ''}`, `custom${g.notes ? `: ${g.notes}` : ''}`, '', ''))) : [];
  const gearHtml = `${list('Armor and shield', worn)}${list('Weapons', weaponRows)}${list('From your class', fromClass)}${magic.length ? `<h4 class="b-sub">Magic items</h4><ul class="b-item-list">${magic.join('')}</ul>` : ''}${consumables ? `<h4 class="b-sub">Consumables</h4>${consumables}` : ''}${list('Equipment', carried)}`
    || '<p class="muted">Nothing yet: buy gear on the Equipment, Armor, Weapons and Magic Items tabs.</p>';

  // Actions, in the order they're used most at the table: the attacks, the spells, the other class abilities with daily
  // uses, then the consumables.
  const actions = attacks + (spells ? `<h4 class="b-sub">Spells</h4>${spells}` : '') + abilitiesHtml
    + (consumables ? `<h4 class="b-sub">Consumables</h4>${consumables}` : '');
  // Tap anywhere on a card (not on a roll, ? or switch) to open it larger.
  bigCards.abilities = { title: 'Abilities', html: core + hurtTable };
  bigCards.actions = { title: 'Actions', html: actions };
  bigCards.defense = { title: 'Defense', html: defense };
  bigCards.gear = { title: 'Gear', html: gearHtml };
  bigCards.features = { title: 'Class features and choices', html: features };
  bigCards.feats = { title: 'Feats and traits', html: feats };
  bigCards.skills = { title: 'Skills', html: skills };
  // Notes: a bigger box to write in (it saves as you type, like the card's).
  bigCards.notes = { title: 'Notes', html: `<textarea class="b-notes-big" data-big-notes rows="16" placeholder="Anything to remember: allies, quests, loot...">${esc(state.notes || '')}</textarea>` };
  const tap = key => ` b-tapcard" data-big="${key}`;
  // (Actions and Skills open from their buttons under the ability scores, so they aren't cards on the page.)
  const left = ['', '', card('Defense', defense, tap('defense'))];
  // About: the details from the Build tab's Character card (only the ones filled in).
  const det = state.details || {};
  const genderWords = det.gender === 'other' ? det.genderText || 'Other' : det.gender ? det.gender[0].toUpperCase() + det.gender.slice(1) : '';
  const detRows = [['Player', det.player], ['Campaign', det.campaign], ['Gender', genderWords], ['Age', det.age],
    ['Height', det.heightIn ? `${Math.floor(det.heightIn / 12)} ft. ${det.heightIn % 12} in.` : ''], ['Weight', det.weightLb ? `${det.weightLb} lbs.` : ''],
    ['Hair', det.hair], ['Eyes', det.eyes], ['Skin', det.skin], ['Homeland', det.homeland]].filter(([, v]) => v);
  const aboutCard = detRows.length || det.story ? `<section class="b-card b-details"><h3>About</h3>
    ${detRows.length ? `<dl>${detRows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
    ${det.story ? paragraphs(det.story) : ''}</section>` : '';
  const notesCard = aboutCard + card('Notes', `<textarea id="b-notes" rows="5" placeholder="Anything to remember: allies, quests, loot...">${esc(state.notes || '')}</textarea>`, tap('notes'));
  // On the left, by how often each is used at the table: Actions, companions, Defense, class features, then About and
  // Notes; on the right every skill, in full (no scrolling), then feats and traits, then Gear.
  // The highlighted row's extras: initiative, hero points, the class's main pools (what's left; tap to check them off),
  // each caster's spell DC and concentration, and the Daily uses popup / New day.
  const MAIN_POOL = /^(Rage|Bloodrage|Bardic performance|Raging song|Ki pool|Grit|Panache|Arcane pool|Arcane reservoir|Phrenic pool|Inspiration|Bombs|Blessings|Fervor|Channel|Lay on hands|Touch of corruption|Smite|Judgment|Challenge|Wild shape)/i;
  const pools = daily.filter(d => MAIN_POOL.test(d.name)).map(d => `<span class="b-pool"><button type="button" class="link" data-b-uses="${esc(d.key)}">${esc(d.name)}</button>
      <b>${usesLeft(d, state.daily)}</b><span class="muted">/ ${d.max}${d.unit === 'uses' ? '' : ` ${esc(d.unit)}`}</span>${plus('daily', d.key, d.name)}</span>`).join('');
  const heroPts = state.houseRules.actionPoints && !state.antihero
    ? `<div class="b-hp-big b-hero-big" role="button" tabindex="0" title="Spend a hero point"><span>Hero<br>points</span><b>${state.heroPoints ?? 1}</b>${plus('hero', '', 'hero points')}</div>` : '';
  // Initiative in a box like HP's, beside it (the two things every fight starts with).
  const initBox = `<div class="b-hp-big b-init-big" data-big="init"><span>Init</span><b>${signed(init)}</b>${roll(check('Initiative', init), 'initiative')}${plus('init', '', 'initiative')}</div>`;
  // HP, Init and AC open larger on a tap (app.js popVital adds what makes up each number).
  bigCards.hp = { title: 'Hit points', html: hpBox };
  bigCards.init = { title: 'Initiative', html: initBox };
  bigCards.ac = { title: 'Armor Class', html: acBox };
  const extras = `${pools}
    ${daily.length ? '<span class="b-pool"><button type="button" data-b-uses="">Daily uses…</button><button type="button" data-b-newday>New day</button></span>' : ''}`;
  // A portrait beside HP and Init.
  const initials = (state.name || `${race.name} ${view.counts[0]?.cls.name || ''}`).split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
  // The character's picture, or a silhouette with the initials; tap to choose (or remove) a picture.
  const portrait = state.portrait
    ? `<button type="button" class="b-portrait b-has-pic" data-b-portrait aria-label="Character portrait: tap to change it" title="Change the portrait"><img src="${state.portrait}" alt=""></button>`
    : `<button type="button" class="b-portrait" data-b-portrait aria-label="Add a character portrait" title="Add a portrait">
      <svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="23" r="12"/><path d="M10 60c2-14 11-21 22-21s20 7 22 21z"/></svg>
      <span>${esc(initials)}</span></button>`;
  // Under the ability scores: Actions, Skills, Feats (with Look up a feat) and Class (features and level tables), each
  // opening that card larger (app.js openBigCard).
  const picButtons = `<div class="b-pic-btns"><button type="button" data-b-big-open="actions">Actions</button><button type="button" data-b-big-open="skills">Skills</button>
    <button type="button" data-b-big-open="feats">Feats</button><button type="button" data-b-big-open="features">Class</button></div>`;
  box.innerHTML = `<div class="b-banner">${head}<div class="b-vitals"><div class="b-pic-col">${portrait}<div class="b-banner-ab" data-big="abilities" title="Tap for ability damage and drain">${abilityRows}${hurtNote}</div>${picButtons}</div><div class="b-vitals-col"><div class="b-vitals-row">${hpBox}${initBox}${acBox}${heroPts}</div>${numsRow}${langLine}<div class="b-extras">${extras}</div>${bannerFx}${bannerCond}${bannerRes}</div></div></div>
    <div class="b-main">
      <div>${left[1]}${comps}${left[2]}
        ${features ? card('Class features and choices', featureSummary, tap('features')) : ''}${notesCard}</div>
      <div>${card('Feats and traits', featList, tap('feats'))}${card('Gear', gearHtml, tap('gear'))}</div>
    </div>`;
  fitCards(box, true);
  // Fit them again when the screen turns or the window changes width.
  if (!box.dataset.fitWatch) {
    box.dataset.fitWatch = '1';
    new ResizeObserver(() => fitCards(box)).observe(box);
  }
  if (notesFocused) { const n = $('b-notes'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }
}

// Every card uses the room it has: it's scaled up (CSS zoom, 1 to 1.45) as far as its rows still fit on one line:
// the Actions card's weapons, ability scores and saves, skills, switches, gear, feats and features (while measuring,
// .b-fitting keeps those rows from wrapping). Notes in small type, summaries, hints, class abilities' notes and spell
// lines may wrap, so they don't hold a card back; a card with nothing that must stay on one line (Notes, On now, the
// summaries) takes the smallest size of the other cards in its column. When even 1 doesn't fit, rows wrap as before.
const ZOOMS = [1.45, 1.4, 1.35, 1.3, 1.25, 1.2, 1.15, 1.1, 1.05, 1];
const ONE_LINE = '.b-table, .b-ab, .b-stat, .b-skills > div, .b-feat, .b-switch';
let fittedWidth = 0;
function fitCards(box, force = false) {
  const width = box.clientWidth;
  // (Drawn while the tab is hidden: fit when it's shown.)
  if (!width) { fittedWidth = 0; return; }
  if (!force && width === fittedWidth) return;
  fittedWidth = width;
  for (const col of box.querySelectorAll('.b-main > div')) {
    const cards = [...col.querySelectorAll(':scope > .b-card')];
    const fits = cards.map(c => {
      c.style.zoom = '';
      if (!c.querySelector(ONE_LINE)) return null;
      c.classList.add('b-fitting');
      const z = ZOOMS.find(n => { c.style.zoom = n; return c.scrollWidth <= c.clientWidth + 1; }) || 1;
      c.classList.remove('b-fitting');
      return z;
    });
    const least = Math.min(...fits.filter(Boolean), ZOOMS[0]);
    cards.forEach((c, i) => { c.style.zoom = fits[i] ?? least; });
  }
}

// Spells: for each casting class, its caster level, concentration and DCs, then each spell level: a preparer's slots
// with a cast box, or a spontaneous caster's spells known (spells a day are in Daily uses).
// useDaily: the check boxes for a daily use by name (a spontaneous caster's spells of each level).
function renderSpells(app, view, parts, useDaily = () => '') {
  const { state, data } = app;
  if (!view.casting.casting.length) return '';
  if (!data.spells) { app.loadSpells().then(() => app.update({})); return '<p class="muted">Loading spells…</p>'; }
  const byId = new Map(data.spells.map(s => [s.id, s]));
  return view.casting.casting.map(c => {
    const cid = c.cls.id;
    const ability = parts.castingAbility(cid);
    const mod = view.stats.mod[ability] ?? 0;
    // Each spell's numbers with their rolls (attack, save DC, damage or healing, SR check), as on the Spells tab.
    // Spellstrike (magus, 2nd level): touch spells through the main-hand weapon (Combat options), else the black blade or
    // kensai's weapon, else the first melee weapon.
    const strike = cid === 'magus' && c.classLevel >= 2 ? (list => {
      const w = list.find(x => String(x.index) === String(state.combat.main)) || list.find(x => x.favored) || list[0];
      return w && { name: w.name, group: w.rolls.attack.groups[0],
        // Close Range (magus arcana): ray spells by spellstrike too.
        closeRange: Object.entries(state.talents).some(([slot, id]) => slot.startsWith('magus|') && id === 'close-range') };
    })(weaponSummaries(app, view).filter(x => x.melee)) : null;
    // Intensified Spell: a box on each spell it can raise; the slot it uses (one higher, or its own level with Magical Lineage).
    const intenseBox = spell => {
      if (!spell || !view.haveFeats.includes('Intensified Spell') || !intensifiable(spell)) return '';
      const lv = spell.levels?.[cid] ?? 0;
      const slot = Math.max(lv, lv + 1 - (view.lineageSpell === spell.id ? 1 : 0));
      const on = !!state.metamagic[spell.id]?.intensified;
      return `<label class="check-row b-intense"><input type="checkbox" data-b-intensify="${esc(spell.id)}"${on ? ' checked' : ''}> Intensified
        <small class="muted">(+5 caster levels on its dice cap; uses a ${ORD(slot)}-level slot${view.lineageSpell === spell.id ? ': Magical Lineage' : ''})</small></label>`;
    };
    // Each spell's numbers go in its popup (app.js popCastSpell), saved here as the card is drawn.
    const nums = spell => {
      const h = spell ? spellNumbersHtml(view, c.cls, c.effectiveLevel, spell, strike) + intenseBox(spell) : '';
      if (spell) castNumbers.set(`${cid}|${spell.id}`, h ? `<div class="b-spell-nums">${h}</div>` : '');
      return '';
    };
    // A spell's name: tapping it opens its popup with its numbers and rolls, and Use (arg: class|spell|level|spontaneous).
    const name = (s, lv, extra = '', spont = false) => `${nums(s)}<button type="button" class="link item-link b-spell-name" data-b-detail="cast" data-arg="${esc(`${cid}|${s.id}|${lv}${spont ? '|s' : ''}`)}">${esc(s.name)}</button>${extra}`;
    // Spells the class gets for free (an oracle's cure or inflict and mystery spells) and spontaneous ones (a cleric's
    // or warpriest's cure or inflict spells), up to the highest level it can cast.
    const rows = spellsPerDay({ cls: c.cls, level: c.effectiveLevel, scores: view.stats.scores })?.rows || [];
    const castable = rows.filter(r => r.canCast && ((r.total ?? 0) > 0 || (r.known ?? 0) > 0));
    const { heal, free, spontaneous, freeIds } = freeSpellsFor(app, view, c.cls, castable.length ? Math.max(...castable.map(r => r.spellLevel)) : -1);
    const spontLine = spontaneous.length ? `<div class="b-spell-level"><h4 class="b-sub">Spontaneous ${esc(heal.kind)} spells <small class="muted">(lose a prepared spell of the same level or higher)</small></h4>
      <div class="b-spell-list spell-flow">${spontaneous.map(s => `<div class="b-feat">${name(s, s.levels[cid], ` <small class="muted">${ORD(s.levels[cid])}</small>`, true)}</div>`).join('')}</div></div>` : '';
    // Negative levels take 1 each off caster level (and so concentration).
    const neg = view.stats.fx.negLevels || 0;
    const cl = Math.max(0, c.effectiveLevel - neg);
    const head = `<p><b>${esc(c.cls.name)}</b> · caster level ${cl}${neg ? ` <small class="warning">(−${neg} negative level${neg === 1 ? '' : 's'})</small>` : ''} · concentration ${signed(cl + mod)}${roll(check(`${c.cls.name} concentration`, cl + mod), 'concentration')} · save DC 10 + spell level ${signed(mod)}</p>`;
    const prep = parts.prepared(cid);
    if (prep) {
      // Each prepared spell on its own line: a box to check when cast, its name, and a ? for its details.
      // One column per spell level: each prepared spell with its box to check when cast.
      const levels = prep.map(({ lv, slots }) => `<div class="b-spell-level"><h4 class="b-sub">${lv === 0 ? 'Cantrips' : `${ORD(lv)} level`}</h4>
        <div class="b-spell-list">${slots.map((x, i) => (x.id ? `<div class="b-feat${x.cast ? ' b-spent' : ''}"><span class="b-cast"><input type="checkbox" data-b-cast="${esc(`${cid}|${lv}|${i}`)}"${x.cast ? ' checked' : ''}${lv === 0 ? ' disabled' : ''} aria-label="${esc(byId.get(x.id)?.name || 'spell')} cast">
          ${byId.get(x.id) ? name(byId.get(x.id), lv) : esc(x.id)}</span></div>` : '<div class="b-feat"><span class="muted">(empty)</span></div>')).join('')}</div></div>`).join('');
      return head + (levels ? `<div class="spell-cols">${levels}</div>` :'<p class="muted">Nothing prepared yet: prepare today\'s spells on the Spells tab.</p>') + spontLine;
    }
    // Spells known (chosen, and an oracle's free ones at the level she casts them): each on its own line with a ?.
    const known = [...state.spells.filter(id => !freeIds.has(id)).map(id => byId.get(id)).filter(s => s && s.levels[cid] !== undefined).map(s => ({ s, lv: s.levels[cid] })),
      ...free.map(f => ({ s: f.spell, lv: f.level, free: true }))];
    const lvls = [...new Set(known.map(k => k.lv))].sort((a, b) => a - b);
    // One column per spell level, cantrips at the far left: the day's check boxes under the heading, then the spells.
    const cols = lvls.map(lv => `<div class="b-spell-level"><h4 class="b-sub">${lv === 0 ? 'Cantrips' : `${ORD(lv)} level`}</h4>${lv ? useDaily(`${c.cls.name} ${ORD(lv)}-level spells`) : ''}<div class="b-spell-list">${known.filter(k => k.lv === lv)
      .sort((a, b) => a.s.name.localeCompare(b.s.name)).map(({ s, free: f }) => `<div class="b-feat">${name(s, lv, f ? ' <small class="muted">free</small>' : '')}</div>`).join('')}</div></div>`).join('');
    return head + (cols ? `<div class="spell-cols">${cols}</div>` : '<p class="muted">No spells chosen yet (Spells tab).</p>') + spontLine;
  }).join('');
}

// Animal companion, familiar and eidolon: a compact block each.
function renderCompanions(app, view) {
  const { state, data } = app;
  const out = [];
  const line = (k, v) => (v ? `<span><b>${esc(k)}</b> ${esc(String(v))}</span>` : '');
  const animal = view.companion?.level && data.companions?.animals.find(a => a.id === state.companion.animal);
  if (animal) {
    const c = companionStats(animal, view.companion.level, data.companions.progression, state.companion);
    out.push(card(`${state.companion.name || animal.name} (animal companion)`, `<div class="b-mini">${[line('HP', c.hp), line('AC', `${c.ac} (T ${c.touch}, FF ${c.flatFooted})`),
      line('Saves', `F ${signed(c.fort)} R ${signed(c.ref)} W ${signed(c.will)}`), line('Init', signed(c.init)), line('Speed', c.speed), line('CMB/CMD', `${signed(c.cmb)}/${c.cmd}`)].join('')}</div>
      <ul class="b-notes">${c.attacks.map(x => `<li>${x.count > 1 ? `${x.count} ` : ''}${esc(x.name)} ${esc(signed(x.bonus))}${x.damage ? ` (${esc(x.damage)})` : ''}
        ${roll({ title: `${state.companion.name || animal.name}: ${x.name}`, check: x.name, groups: [{ attacks: Array(x.count || 1).fill(x.bonus), damage: x.damage, threat: 20, mult: 2 }] }, x.name)}</li>`).join('')}</ul>`, ' b-wide'));
  }
  const f = view.familiar;
  if (f?.path?.stats) {
    const s = familiarStats(f.path.stats, f.master);
    out.push(card(`${f.path.name} (familiar)`, `<div class="b-mini">${[line('HP', s.hp), line('AC', `${s.ac} (T ${s.touch}, FF ${s.flat})`),
      line('Saves', `F ${signed(s.saves.fort)} R ${signed(s.saves.ref)} W ${signed(s.saves.will)}`), line('Speed', f.path.stats.speed),
      line('Melee', s.melee), line('Abilities', s.abilities.join(', '))].join('')}</div>`, ' b-wide'));
  }
  const e = view.eidolon;
  if (e?.form && data.eidolons) {
    const s = eidolonStats({ level: e.level, form: e.form, chosen: state.eidolon.evolutions, increases: state.eidolon.increases,
                             table: data.eidolons.tables[e.cls], evolutions: data.eidolons.evolutions[e.cls] });
    const name = state.eidolon.name || 'Eidolon';
    out.push(card(`${name} (eidolon)`, `<div class="b-mini">${[line('HP', s.hp), line('AC', `${s.ac} (T ${s.touch}, FF ${s.flat})`),
      line('Saves', `F ${signed(s.saves.fort)} R ${signed(s.saves.ref)} W ${signed(s.saves.will)}`), line('Speed', s.speed), line('CMB/CMD', `${signed(s.cmb)}/${s.cmd}`),
      line('Evolutions', s.taken.map(x => x.name).join(', '))].join('')}</div>
      <ul class="b-notes">${s.attacks.map(x => `<li>${x.count > 1 ? `${x.count} ` : ''}${esc(x.name)} ${esc(signed(x.bonus))} (${esc(x.damage)})
        ${roll({ title: `${name}: ${x.name}`, check: x.name, groups: [{ attacks: Array(x.count).fill(x.bonus), damage: x.damage, threat: 20, mult: 2 }] }, x.name)}</li>`).join('')}</ul>`, ' b-wide'));
  }
  return out.join('');
}

// The daily uses popup: each ability with a box per use (or −/+ for long lists), and New day.
export function popDailyUses(app, view, parts, focus = '') {
  const { state } = app;
  const list = dailyUses(view, { spellTables: parts.spontaneous, bladebound: parts.bladebound, powers: parts.powers, items: parts.itemUses });
  const rows = list.map(d => {
    const used = Math.min(d.max, state.daily[d.key] || 0);
    const control = d.max <= 12
      ? Array.from({ length: d.max }, (_, i) => `<input type="checkbox" data-b-tick="${esc(d.key)}" data-n="${i + 1}"${i < used ? ' checked' : ''} aria-label="${esc(d.name)} use ${i + 1}">`).join('')
      : `<button type="button" data-b-step="${esc(d.key)}" data-n="-1" aria-label="One less used">−</button> <b>${used}</b> used <button type="button" data-b-step="${esc(d.key)}" data-n="1" aria-label="One more used">+</button>`;
    return `<tr${d.key === focus ? ' class="b-focus"' : ''}><td><b>${esc(d.name)}</b>${d.note ? `<br><small class="muted">${esc(d.note)}</small>` : ''}</td>
      <td class="b-ticks">${control}</td><td class="num"><b>${d.max - used}</b> of ${d.max} ${esc(d.unit)} left</td></tr>`;
  }).join('');
  app.openDetail('Daily uses', `<div class="b-daily"><table class="skill-why"><tbody>${rows || '<tr><td>No limited abilities.</td></tr>'}</tbody></table>
    <p class="hint">Check a box for each use (rounds of rage or performance, points from a pool, spells cast). New day clears them all,
      and the cast boxes of prepared spells, after a rest that heals and ends effects that have run out.</p></div>`,
    [{ label: 'New day…', run: () => app.popRest() }]);
}

// Prepared spells with every cast box cleared.
export const newDayPrepared = prepared => Object.fromEntries(Object.entries(prepared || {}).map(([cid, lv]) =>
  [cid, Object.fromEntries(Object.entries(lv).map(([l, slots]) => [l, slots.map(x => ({ ...x, cast: false }))]))]));
