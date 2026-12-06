// Armor tab: choose worn armor and a shield, with an optional magic bonus, and see what they do.
import { magicPrefix, magicPart } from './crafting.js';
import { openLines, $, esc, signed, paragraphs, facts, sourceText } from './dom.js';
import { ENHANCEMENT_MAX, proficiencyWarnings, druidMetalWarnings, spellFailureByClass, speedInArmor } from './armor.js';
import { MONK_IDS, slowedSpeed } from './rules.js';
import { materialsFor, withMaterial, materialById } from './materials.js';
import { openMagicArmor } from './tab-crafting.js';
import { armorCost, formatGp, priceChange, wornPaid, upgradeDiscount } from './equipment.js';
import { defenseSwitches } from './defense.js';
import { CATEGORIES as CA_CATEGORIES } from './custom-armor.js';
import { pickList } from './pick-list.js';

// What makes up each number on the tab, by key, for its Details popup (filled when the tab is drawn).
const armorWhy = new Map();
const whyButton = (key, what) => ` <button type="button" class="skill-details q-details" data-armor-why="${esc(key)}" aria-label="How ${esc(what)} is worked out" title="Details">?</button>`;

// Rows for one worn item's price: the item (with its material), masterwork, enhancement and special abilities.
function priceRows(item, enh, mw, abilities, crafted) {
  const rows = [{ label: item.material ? `${item.name} (${item.material.toLowerCase()} price, masterwork included)` : item.name,
                  text: formatGp(item.price_gp || 0) }];
  if ((enh > 0 || mw || abilities.length) && !item.mw_included) rows.push({ label: 'Masterwork', text: '+150 gp' });
  const magic = magicPart(enh, abilities, 1000);
  if (magic) {
    const bonus = enh + abilities.reduce((n, a) => n + (a.bonus || 0), 0);
    if (bonus) rows.push({ label: `Magic: total bonus +${bonus} (+${enh} enhancement${abilities.filter(a => a.bonus).map(a => `, ${a.name} +${a.bonus}`).join('')}), squared × 1,000 gp`,
                           text: `+${formatGp(bonus * bonus * 1000)}` });
    for (const a of abilities.filter(x => x.gp)) rows.push({ label: a.name, text: `+${formatGp(a.gp)}` });
    if (crafted) rows.push({ label: 'Crafted: the magic costs half', text: `−${formatGp(magic / 2)}` });
  }
  return rows;
}

const GROUPS = [['light', 'Light armor'], ['medium', 'Medium armor'], ['heavy', 'Heavy armor']];

// "20%", or per class when the character casts arcane spells ("Bard none, Wizard 20%").
function spellFailureText(gear, counts) {
  if (!gear.spellFailure) return 'none';
  const byClass = spellFailureByClass(gear, counts);
  if (!byClass.length) return `${gear.spellFailure}% (doesn't matter: only arcane spells are affected)`;
  return byClass.map(e => `${e.cls.name} spells ${e.chance ? `${e.chance}%` : 'none'}`).join(', ') +
    (byClass.some(e => e.chance < gear.spellFailure) ? ' (some classes can cast in some armor, see their class features)' : '');
}

// Stats and rules text for one armor or shield (also used by search results).
export function armorDetails(a) {
  const pct = n => `${n}%`;
  return `<p class="hint">${esc(a.category === 'shield' ? 'Shield' : `${a.category[0].toUpperCase()}${a.category.slice(1)} armor`)}
      · ${esc(sourceText(a))}</p>
    ${facts([
      [a.category === 'shield' ? 'Shield bonus' : 'Armor bonus', signed(a.bonus)],
      ['Max Dex bonus', a.max_dex === null ? 'no limit' : signed(a.max_dex)],
      ['Armor check penalty', a.check_penalty],
      ['Arcane spell failure', pct(a.spell_failure)],
      ['Speed (30 ft. / 20 ft.)', a.speed_30 ? `${a.speed_30} ft. / ${a.speed_20} ft.` : null],
      ['Price', a.price_gp !== null ? `${a.price_gp.toLocaleString()} gp` : null],
      ['Weight', a.weight_lbs !== null ? `${a.weight_lbs} lbs.` : null],
      ['Material', a.material ? [a.material + (a.mw_included ? ' (masterwork, included in the price)' : ''),
        a.move_category && a.move_category !== a.category ? `counts as ${a.move_category} armor for speed and limits` : '',
        a.material_notes, a.metal === false ? 'not metal (druids can wear it)' : ''].filter(Boolean).join('; ') : null],
    ])}
    ${a.description ? `<details class="rules"><summary>Rules text</summary>${paragraphs(a.description)}</details>` : ''}`;
}

// A Details popup (the AC one is the same as on the Race card).
export function showArmorWhy(app, key) {
  if (key === 'ac') { app.showAcDetails(); return; }
  if (key === 'touch' || key === 'flat') { app.showAcDetails(key); return; }
  const d = armorWhy.get(key);
  if (!d) return;
  app.openDetail(d.title, `<table class="skill-why"><tbody>${d.rows.map(r => `<tr><td>${esc(r.label)}</td><td class="num">${esc(r.text)}</td></tr>`).join('')}</tbody>
    <tfoot><tr><td><b>Total</b></td><td class="num"><b>${esc(d.total)}</b></td></tr></tfoot></table>${d.note ? `<p class="hint">${esc(d.note)}</p>` : ''}`);
}

// Wearing an armor or shield (or taking it off): a different one doesn't keep the old one's abilities or material.
export function wearArmor(app, a) {
  const k = a.category === 'shield' ? 'shield' : 'armor';
  const off = app.state[`${k}Id`] === a.id;
  app.update({ [`${k}Id`]: off ? '' : a.id, [`${k}Abilities`]: [], [`${k}Crafted`]: false, [`${k}Material`]: '' });
}

// Upgrade for free checked (in a card or the popup): a new quality or material costs nothing; the worn item keeps counting
// at what it cost. Kept while the page is open.
const freeUpgrade = { armor: { quality: false, material: false }, shield: { quality: false, material: false } };
// The worn armor (k 'armor') or shield changed to another quality or material: changes are state keys ({ armorEnh, ... }).
// Upgraded for free, the change comes off its price (armorPaid.off); paid for, you pay the difference.
// which: 'quality' or 'material', whose Upgrade for free applies.
function upgradeArmor(app, k, changes, which) {
  app.update(armorUpgrade(app, k, app.state, changes, which));
}
// The state changes for one upgrade from state s (a popup's quality and material are applied one after the other).
function armorUpgrade(app, k, s, changes, which) {
  const state = s;
  const base = app.data.armorById.get(state[`${k}Id`]);
  if (!base) return changes;
  const abilities = state[`${k}Abilities`] || [], crafted = state[`${k}Crafted`];
  const market = s => armorCost(withMaterial(base, s[`${k}Material`]), s[`${k}Enh`], s[`${k}Mw`], abilities, crafted);
  const before = market(state), after = market({ ...state, ...changes });
  const id = state[`${k}Id`], paid = state[`${k}Paid`];
  const off = upgradeDiscount({ off: paid && paid.id === id ? paid.off : 0, before, after, free: freeUpgrade[k][which] && !state[`${k}Free`] });
  return { ...changes, [`${k}Paid`]: off > 0 ? { id, off } : null };
}

// An armor or shield in a popup: its stats, a quality (masterwork or +1 to +5) and material to wear it with, and buttons
// to wear it, to go on and add special abilities (bought, or crafted), or to take it off.
export function popArmor(app, id, back = null) {
  const a = app.data.armorById.get(id);
  if (!a) return;
  const { state } = app;
  const k = a.category === 'shield' ? 'shield' : 'armor';
  const worn = state[`${k}Id`] === a.id;
  const enh = worn ? state[`${k}Enh`] : 0;
  const quality = worn && !enh && state[`${k}Mw`] ? 'mw' : String(enh);
  const mats = materialsFor(a);
  // Each choice's price change from what's worn now (or from the plain item, when it isn't worn).
  const abilities = worn ? state[`${k}Abilities`] || [] : [], crafted = worn && state[`${k}Crafted`];
  const material = worn ? state[`${k}Material`] : '';
  const cost = (m, e, mw) => armorCost(withMaterial(a, m), e, mw, abilities, crafted);
  const now = cost(material, enh, worn && state[`${k}Mw`]);
  const controls = `<div class="pop-armor-choices">
      <span class="pop-quality"><label>Quality <select data-pop-armor="enh"><option value="0">None${priceChange(now, cost(material, 0, false))}</option><option value="mw">Masterwork${priceChange(now, cost(material, 0, true))}</option>
        ${Array.from({ length: ENHANCEMENT_MAX }, (_, i) => `<option value="${i + 1}">+${i + 1}${priceChange(now, cost(material, i + 1, false))}</option>`).join('')}</select></label>
        ${worn && !state[`${k}Free`] ? `<label class="check-row free-upgrade" title="A gift, or the GM's say-so: no gold"><input type="checkbox" data-pop-free-upgrade="quality"${freeUpgrade[k].quality ? ' checked' : ''}> Upgrade for free</label>` : ''}</span>
      ${mats.length ? `<span class="pop-quality"><label>Material <select data-pop-armor="material"><option value="">Usual${priceChange(now, cost('', enh, worn && state[`${k}Mw`]))}</option>${mats.map(m =>
        `<option value="${esc(m.id)}"${material === m.id ? ' selected' : ''}>${esc(m.name)}${priceChange(now, cost(m.id, enh, worn && state[`${k}Mw`]))}</option>`).join('')}</select></label>
        ${worn && !state[`${k}Free`] ? `<label class="check-row free-upgrade" title="A gift, or the GM's say-so: no gold"><input type="checkbox" data-pop-free-upgrade="material"${freeUpgrade[k].material ? ' checked' : ''}> Upgrade for free</label>` : ''}</span>` : ''}
    </div>
    <p class="hint">${worn ? `Now ${esc(formatGp(now))}. Beside each choice: what it adds to the price (you pay the difference) or takes off.` : `Beside each choice: what it adds to the ${esc(formatGp(a.price_gp))} price.`}</p>
    ${worn && state[`${k}Abilities`]?.length ? `<p class="hint">Special abilities on it now: ${esc(state[`${k}Abilities`].map(x => x.name).join(', '))}.</p>` : ''}`;
  // The choices in the popup, applied when a button is pressed.
  const choose = () => {
    const box = document.getElementById('detail-body');
    const q = box.querySelector('[data-pop-armor="enh"]').value;
    const material = box.querySelector('[data-pop-armor="material"]')?.value || '';
    const keep = worn ? { [`${k}Abilities`]: state[`${k}Abilities`], [`${k}Crafted`]: state[`${k}Crafted`] } : { [`${k}Abilities`]: [], [`${k}Crafted`]: false };
    const changes = { [`${k}Enh`]: q === 'mw' ? 0 : Number(q), [`${k}Mw`]: q === 'mw', [`${k}Material`]: material };
    if (worn) {
      for (const which of ['quality', 'material']) freeUpgrade[k][which] = !!box.querySelector(`[data-pop-free-upgrade="${which}"]`)?.checked;
      // The quality first, then the material, each with its own Upgrade for free.
      const q1 = armorUpgrade(app, k, state, { [`${k}Enh`]: changes[`${k}Enh`], [`${k}Mw`]: changes[`${k}Mw`] }, 'quality');
      const q2 = armorUpgrade(app, k, { ...state, ...q1 }, { [`${k}Material`]: material }, 'material');
      app.update({ ...q1, ...q2 });
    } else app.update({ [`${k}Id`]: a.id, ...changes, ...keep, [`${k}Paid`]: null });
  };
  const wear = k === 'shield' ? 'Use this shield' : 'Wear this armor';
  app.openDetail(a.name, armorDetails(a) + controls, [
    { label: worn ? 'Update it' : wear, primary: true, run: () => { choose(); app.showTab('armor'); } },
    { label: 'Add special abilities (buy)', run: () => { choose(); openMagicArmor(app, k, 'buy'); } },
    { label: 'Craft it magic', run: () => { choose(); openMagicArmor(app, k, 'craft'); } },
    ...(worn ? [{ label: 'Take it off', run: () => { wearArmor(app, a); app.showTab('armor'); } }] : []),
    ...(back ? [{ label: 'Back to the list', run: back }] : []),
    ...(a.custom ? [{ label: 'Change this custom armor', run: () => {
      const d = (state.customArmor || []).find(x => x.id === a.id);
      if (!d) return;
      aDraft = { ...freshArmor(), ...d }; armorCustomOpen = true;
      app.showTab('armor'); renderArmorButtons(app); $('armor-add-card').scrollIntoView({ block: 'start' });
    } }] : []),
  ]);
  const sel = document.querySelector('#detail-body [data-pop-armor="enh"]');
  if (sel) sel.value = quality;
}

// Choose armor / Choose a shield: every armor (or shield) A to Z, with its kind, bonus, max Dex, check penalty and price
// under the name; tap one to read it and wear it with a quality and material. Make custom armor at the bottom.
const KIND_NAMES = { light: 'Light armor', medium: 'Medium armor', heavy: 'Heavy armor', shield: 'Shield' };
export function popArmorPicker(app, k) {
  const { state } = app;
  const worn = app.data.armorById.get(state[`${k}Id`]);
  pickList(app, { key: `armor-${k}`, title: k === 'shield' ? 'Choose a shield' : 'Choose armor', placeholder: k === 'shield' ? 'Search shields by name' : 'Search armor by name',
    noun: k === 'shield' ? 'shields' : 'armor',
    items: () => app.data.armor.filter(a => (a.category === 'shield') === (k === 'shield')),
    mark: a => state.armorId === a.id || state.shieldId === a.id,
    line: a => [KIND_NAMES[a.category] || a.category, signed(a.bonus), a.max_dex !== null && a.max_dex !== undefined ? `max Dex ${signed(a.max_dex)}` : '',
      a.check_penalty ? `check ${a.check_penalty}` : '', a.price_gp !== null ? formatGp(a.price_gp) : '', a.custom ? 'custom' : ''].filter(Boolean).join(' · '),
    onPick: (id, back) => popArmor(app, id, back),
    foot: `<p class="hint">Tap one to read it and ${k === 'shield' ? 'use it' : 'wear it'} (choose a quality and material there). Not here? Make your own:</p>`,
    actions: [...(worn ? [{ label: k === 'shield' ? `Put down ${worn.name}` : `Take off ${worn.name}`, run: () => wearArmor(app, worn) }] : []),
      { label: k === 'shield' ? 'Make a custom shield' : 'Make custom armor', run: () => {
        aDraft = { ...freshArmor(), category: k === 'shield' ? 'shield' : 'light' }; armorCustomOpen = true; renderArmorButtons(app);
        $('armor-add-card').scrollIntoView({ block: 'start' });
      } }] });
}

// The Custom armor card, shown while the builder is open.
let armorCustomOpen = false;
let aDraft = null;   // the custom armor or shield being made or changed
const freshArmor = () => ({ id: '', name: '', category: 'light', bonus: 2, maxDex: 6, check: 0, spellFailure: 10, price: 0, weight: 0, notes: '', wear: true, free: false });
function renderArmorButtons(app) {
  $('armor-add-card').hidden = !armorCustomOpen;
  $('armor-custom-wrap').hidden = !armorCustomOpen;
  if (armorCustomOpen) renderArmorCustom();
}
function renderArmorCustom() {
  aDraft ??= freshArmor();
  const d = aDraft;
  const opt = (list, v) => list.map(([k, l]) => `<option value="${esc(String(k))}"${String(k) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('');
  const shield = d.category === 'shield';
  $('armor-custom-wrap').innerHTML = `<div class="custom-builder">
    <div class="custom-grid">
      <label>Name <input type="text" data-ca2="name" value="${esc(d.name)}" placeholder="e.g. Dragonhide coat" maxlength="60"></label>
      <label>Kind <select data-ca2="category">${opt(CA_CATEGORIES, d.category)}</select></label>
      <label>${shield ? 'Shield' : 'Armor'} bonus <input type="number" data-ca2="bonus" value="${d.bonus}" min="0" max="20" inputmode="numeric"></label>
      <label>Max Dex <select data-ca2="maxDex">${opt([['', 'no limit'], ...Array.from({ length: 11 }, (_, i) => [i, `+${i}`])], d.maxDex ?? '')}</select></label>
      <label>Check penalty <select data-ca2="check">${opt(Array.from({ length: 11 }, (_, i) => [-i, i ? `−${i}` : '0']), d.check)}</select></label>
      <label>Spell failure (%) <input type="number" data-ca2="spellFailure" value="${d.spellFailure}" min="0" max="100" step="5" inputmode="numeric"></label>
      <label>Price (gp) <input type="number" data-ca2="price" value="${d.price}" min="0" step="0.01" inputmode="decimal"></label>
      <label>Weight (lbs.) <input type="number" data-ca2="weight" value="${d.weight}" min="0" step="0.5" inputmode="decimal"></label>
    </div>
    ${d.id ? '' : `<div class="custom-grid"><label class="check-row"><input type="checkbox" data-ca2="wear"${d.wear ? ' checked' : ''}> ${shield ? 'Use it now' : 'Wear it now'}</label>
      <label class="check-row"><input type="checkbox" data-ca2="free"${d.free ? ' checked' : ''}> Free (found or a gift: no gold)</label></div>`}
    <label>Notes <textarea data-ca2="notes" rows="2" maxlength="500" placeholder="What it looks like, special rules...">${esc(d.notes)}</textarea></label>
    <p class="hint">${d.category === 'medium' || d.category === 'heavy' ? 'Medium and heavy armor slow you (30 ft. to 20, 20 ft. to 15). ' : ''}It joins the list (Custom) and works like any armor: quality, material, magic.</p>
    <div class="line-controls"><button type="button" class="primary" data-ca2-save>${d.id ? 'Save changes' : 'Add it'}</button>
      <button type="button" data-ca2-clear>${d.id ? 'Stop changing it' : 'Clear'}</button>
      ${d.id ? '<button type="button" data-ca2-delete>Delete it</button>' : ''}
      <button type="button" data-ca2-cancel>Cancel</button></div></div>`;
}


// The Details beside Quality: what masterwork and +1 to +5 do for this item and what each costs, and its price now.
function popQuality(app, k) {
  const { state } = app;
  const base = app.data.armorById.get(state[`${k}Id`]);
  if (!base) { app.openDetail(k === 'shield' ? 'No shield' : 'No armor', `<p>Choose ${k === 'shield' ? 'a shield' : 'armor'} first.</p>`); return; }
  const item = state[`${k}Material`] ? withMaterial(base, state[`${k}Material`]) : base;
  const what = k === 'shield' ? 'shield bonus' : 'armor bonus';
  const rows = [
    ['Masterwork', `armor check penalty 1 less${item.mw_included ? ' (already included with this material)' : ''}`, item.mw_included ? 'included' : '+150 gp'],
    ...Array.from({ length: ENHANCEMENT_MAX }, (_, i) => i + 1).map(n => [`+${n}`, `+${n} enhancement to its ${what}; masterwork, so penalty 1 less`,
      `+${formatGp(n * n * 1000 + (item.mw_included ? 0 : 150))}`]),
  ];
  const total = armorCost(item, state[`${k}Enh`], state[`${k}Mw`], state[`${k}Abilities`], state[`${k}Crafted`]);
  app.openDetail(`Quality: ${item.name}`, `
    <table class="skill-why"><thead><tr><th>Quality</th><th>What it does</th><th class="num">Adds to the price</th></tr></thead>
      <tbody>${rows.map(([q, w, p]) => `<tr><td>${esc(q)}</td><td>${esc(w)}</td><td class="num">${esc(p)}</td></tr>`).join('')}</tbody></table>
    <p class="hint">Magic armor and shields are always masterwork. The magic price is the total bonus (enhancement plus special
      abilities' bonuses) squared × 1,000 gp; a +1 enhancement is needed before special abilities can be added, and the total
      can't go above +10.</p>
    <p><b>This ${esc(k)} now:</b> ${esc(formatGp(total))} <span class="muted">(the Details beside its price on the card shows how it adds up)</span></p>`);
}

// The Details beside Material: the chosen material against the usual item (bonus, Dex limit, penalty, spell failure, speed,
// weight, price and its own effects), then every material this item can be made of.
function popMaterial(app, k) {
  const { state } = app;
  const base = app.data.armorById.get(state[`${k}Id`]);
  if (!base) { app.openDetail(k === 'shield' ? 'No shield' : 'No armor', `<p>Choose ${k === 'shield' ? 'a shield' : 'armor'} first.</p>`); return; }
  const list = materialsFor(base);
  const chosen = state[`${k}Material`] ? withMaterial(base, state[`${k}Material`]) : null;
  const dexText = v => (v === null || v === undefined ? 'no limit' : signed(v));
  const props = it => [[k === 'shield' ? 'Shield bonus' : 'Armor bonus', signed(it.bonus)], ['Max Dex bonus', dexText(it.max_dex)],
    ['Armor check penalty', String(it.check_penalty)], ['Arcane spell failure', `${it.spell_failure}%`],
    ...(k === 'shield' ? [] : [['Counts as (speed and limits)', `${it.move_category || it.category} armor`]]),
    ['Weight', it.weight_lbs === null ? '—' : `${it.weight_lbs} lbs.`], ['Price', it.price_gp === null ? '—' : formatGp(it.price_gp)],
    ['Masterwork', it.mw_included ? 'included' : 'no'],
    ...(chosen?.metal === false ? [['Metal', it === chosen ? 'no: druids can wear it' : 'yes']] : []),
    ['Its own effects', it.material_notes || '—']];
  const compare = chosen ? `<h3>${esc(chosen.material)} against the usual ${esc(base.name.toLowerCase())}</h3>
    <table class="skill-why"><thead><tr><th></th><th>Usual</th><th>${esc(chosen.material)}</th></tr></thead><tbody>${props(base).map(([l, v], i) => {
      const w = props(chosen)[i][1];
      return `<tr${v !== w ? ' class="changed"' : ''}><td>${esc(l)}</td><td>${esc(v)}</td><td>${v !== w ? `<b>${esc(w)}</b>` : esc(w)}</td></tr>`;
    }).join('')}</tbody></table>` : `<p>${esc(base.name)} is made of the usual material (steel, wood or leather).</p>`;
  const others = list.length ? `<h3>Materials it can be made of (${list.length})</h3>
    <table class="skill-why"><tbody>${list.map(m => {
      const it = withMaterial(base, m.id);
      const diff = (it.price_gp ?? 0) - (base.price_gp ?? 0);
      const changes = [it.max_dex !== base.max_dex ? `Dex ${dexText(it.max_dex)}` : '', it.check_penalty !== base.check_penalty ? `penalty ${it.check_penalty}` : '',
        it.spell_failure !== base.spell_failure ? `failure ${it.spell_failure}%` : '', it.move_category && it.move_category !== base.category ? `counts as ${it.move_category}` : '',
        it.weight_lbs !== base.weight_lbs ? `${it.weight_lbs} lbs.` : '', it.material_notes || ''].filter(Boolean).join(', ');
      return `<tr${m.id === state[`${k}Material`] ? ' class="mine"' : ''}><td><b>${esc(m.name)}</b>${m.id === state[`${k}Material`] ? ' ✓' : ''}<br><small class="muted">${esc(changes || 'no other changes')}</small></td>
        <td class="num">${diff >= 0 ? '+' : '−'}${esc(formatGp(Math.abs(diff)))}</td></tr>`;
    }).join('')}</tbody></table>` : '<p class="hint">No special material fits this item.</p>';
  app.openDetail(`Material: ${chosen ? chosen.name : base.name}`, compare + others
    + '<p class="hint">Choose the material in the list beside this button.</p>');
}

// Turning a defensive switch on or off (state.combat): "conjured:<id>" chooses that conjured armor; total defense can't
// be combined with fighting defensively or Combat Expertise, so turning one on turns the other off.
export function setCombatSwitch(combat, key, on) {
  const c = { ...combat };
  if (key.startsWith('conjured:')) {
    if (on) c.conjured = key.slice(9);
    else if (c.conjured === key.slice(9)) delete c.conjured;
    return c;
  }
  c[key] = on;
  // Total defense means no attacks: it switches off the attack-time switches, and they switch it off.
  if (on && key === 'totalDefense') { c.combatExpertise = false; c.fightingDefensively = false; c.spellCombat = false; c.mountedCharge = false; c.exploitWeakness = false; c.arcaneStrike = false; }
  if (on && ['combatExpertise', 'fightingDefensively', 'spellCombat', 'mountedCharge', 'exploitWeakness', 'kiFlurry'].includes(key)) c.totalDefense = false;
  // Iron limb defense: +2 or +4 (with ki), one at a time.
  if (on && key === 'ironLimbKi') c.ironLimb = false;
  if (on && key === 'ironLimb') c.ironLimbKi = false;
  return c;
}

// The defensive switches as check boxes (Armor tab, and the Character tab's Defense card): whether each is on, what it
// does, and a ? (detail: the attribute the ? uses; the Character tab's are its own Details buttons).
// A switch's value from its control: a check box (inverted for "shield in hand") or a choice (flowing dodge's count).
export const switchValue = t => (t.tagName === 'SELECT' ? Number(t.value) : t.dataset.invert ? !t.checked : t.checked);
const switchOn = (combat, s) => (s.key === 'shieldOff' ? !combat.shieldOff : s.key.startsWith('conjured:') ? combat.conjured === s.key.slice(9) : !!combat[s.key]);
// attacks: the class attack switches (spell combat, mounted charge) too; without it, only the defensive ones.
export function defenseSwitchesHtml(view, combat, why, attacks = false) {
  return defenseSwitches(view.defenseOpts).filter(s => attacks || !s.attack).map(s => (s.choices
    ? `<label class="check-row">${esc(s.label)} <select data-b-combat="${esc(s.key)}">${s.choices.map(([v, t]) => `<option value="${v}"${Number(combat[s.key] || 0) === v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>
      <span class="muted">(${esc(s.what)})</span>${why(s)}</label>`
    : `<label class="check-row"><input type="checkbox" data-b-combat="${esc(s.key)}"${s.inverted ? ' data-invert="1"' : ''}${switchOn(combat, s) ? ' checked' : ''}>
      ${esc(s.label)} <span class="muted">(${esc(s.what)})</span>${why(s)}</label>`)).join('');
}

// What a defensive switch does, in a popup.
export function showDefenseWhy(app, key) {
  const s = defenseSwitches(app.view.defenseOpts).find(x => x.key === key);
  if (!s) return;
  app.openDetail(s.label, `<table class="skill-why"><tbody>${s.rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td class="num">${esc(v)}</td></tr>`).join('')}</tbody></table>
    ${s.note ? `<p class="hint">${esc(s.note)}</p>` : ''}`);
}

export function initArmorTab(app) {
  // The worn armor's or shield's name: its details.
  for (const k of ['armor', 'shield']) {
    $(`${k}-line`).addEventListener('click', e => { const b = e.target.closest('[data-show-armor]'); if (b) popArmor(app, b.dataset.showArmor); });
  }
  // Defense options: the switches, and their Details.
  $('defense-switches').addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.bCombat) app.update({ combat: setCombatSwitch(app.state.combat, t.dataset.bCombat, switchValue(t)) });
  });
  $('defense-switches').addEventListener('click', e => {
    const b = e.target.closest('[data-defense-why]');
    if (b) { e.preventDefault(); showDefenseWhy(app, b.dataset.defenseWhy); }
  });
  // Details beside the armor / shield, its quality and its material.
  for (const card of ['armor-select', 'shield-select']) {
    $(card).closest('section').addEventListener('click', e => {
      const b = e.target.closest('[data-armor-part]');
      if (!b) return;
      e.preventDefault();
      const [k, part] = b.dataset.armorPart.split('|');
      if (part === 'item') {
        if (app.state[`${k}Id`]) popArmor(app, app.state[`${k}Id`]);
        else popArmorPicker(app, k);
      }
      if (part === 'quality') popQuality(app, k);
      if (part === 'material') popMaterial(app, k);
    });
  }
  // Choose armor / Choose a shield (in the Armor and Shield cards).
  for (const card of ['armor-select', 'shield-select']) {
    $(card).closest('section').addEventListener('click', e => {
      const b = e.target.closest('[data-armor-choose]');
      if (b) popArmorPicker(app, b.dataset.armorChoose);
    });
  }
  for (const id of ['armor-summary', 'armor-info', 'shield-info']) {
    $(id).addEventListener('click', e => {
      const b = e.target.closest('[data-armor-why]');
      if (b) showArmorWhy(app, b.dataset.armorWhy);
    });
  }
  fillArmorSelects(app);
  const caBox = $('armor-custom-wrap');
  caBox.addEventListener('input', e => {
    const k = e.target.dataset.ca2;
    if (k === 'name' || k === 'notes') aDraft[k] = e.target.value;
    else if (['bonus', 'spellFailure', 'price', 'weight'].includes(k)) aDraft[k] = Math.max(0, Number(e.target.value) || 0);
  });
  caBox.addEventListener('change', e => {
    const k = e.target.dataset.ca2;
    if (!['category', 'maxDex', 'check', 'wear', 'free'].includes(k)) return;
    if (k === 'wear' || k === 'free') aDraft[k] = e.target.checked;
    else if (k === 'maxDex') aDraft.maxDex = e.target.value === '' ? null : Number(e.target.value);
    else if (k === 'check') aDraft.check = Number(e.target.value);
    else aDraft.category = e.target.value;
    renderArmorCustom();
  });
  caBox.addEventListener('click', e => {
    const s = app.state;
    if (e.target.closest('[data-ca2-clear]')) { aDraft = freshArmor(); renderArmorCustom(); return; }
    if (e.target.closest('[data-ca2-cancel]')) { aDraft = freshArmor(); armorCustomOpen = false; renderArmorButtons(app); return; }
    if (e.target.closest('[data-ca2-delete]')) {
      const id = aDraft.id;
      if (!confirm(`Delete ${aDraft.name || 'this armor'}?${s.armorId === id || s.shieldId === id ? ' You take it off.' : ''}`)) return;
      app.update({ customArmor: s.customArmor.filter(x => x.id !== id), ...(s.armorId === id ? { armorId: '', armorEnh: 0, armorMw: false, armorAbilities: [], armorFree: false } : {}),
        ...(s.shieldId === id ? { shieldId: '', shieldEnh: 0, shieldMw: false, shieldAbilities: [], shieldFree: false } : {}) });
      aDraft = freshArmor(); armorCustomOpen = false; renderArmorButtons(app);
      return;
    }
    if (!e.target.closest('[data-ca2-save]')) return;
    const { wear, free, ...def } = { ...aDraft, name: aDraft.name.trim() || (aDraft.category === 'shield' ? 'Custom shield' : 'Custom armor') };
    const list = s.customArmor || [];
    if (def.id) app.update({ customArmor: list.map(x => (x.id === def.id ? def : x)) });
    else {
      def.id = `ca-${Date.now().toString(36)}`;
      const k = def.category === 'shield' ? 'shield' : 'armor';
      app.update({ customArmor: [...list, def], ...(wear ? { [`${k}Id`]: def.id, [`${k}Enh`]: 0, [`${k}Mw`]: false, [`${k}Abilities`]: [], [`${k}Material`]: '', [`${k}Crafted`]: false, [`${k}Free`]: !!free } : {}) });
    }
    aDraft = freshArmor();
    armorCustomOpen = false;
    renderArmorButtons(app);
    window.scrollTo({ top: 0 });
  });
  // None, Masterwork (-1 check penalty, +150 gp), then +1 to +5 (always masterwork).
  const enh = '<option value="0">None</option><option value="mw">Masterwork</option>' +
    Array.from({ length: ENHANCEMENT_MAX }, (_, i) => `<option value="${i + 1}">+${i + 1}</option>`).join('');
  $('armor-enh').innerHTML = enh;
  $('shield-enh').innerHTML = enh;

  // Another armor or shield doesn't keep the special abilities put on the old one.
  $('armor-select').addEventListener('change', e => app.update({ armorId: e.target.value, armorAbilities: [], armorCrafted: false, armorMaterial: '' }));
  $('shield-select').addEventListener('change', e => app.update({ shieldId: e.target.value, shieldAbilities: [], shieldCrafted: false, shieldMaterial: '' }));
  $('armor-material').addEventListener('change', e => upgradeArmor(app, 'armor', { armorMaterial: e.target.value }, 'material'));
  $('shield-material').addEventListener('change', e => upgradeArmor(app, 'shield', { shieldMaterial: e.target.value }, 'material'));
  const quality = v => (v === 'mw' ? { enh: 0, mw: true } : { enh: Number(v), mw: false });
  $('armor-enh').addEventListener('change', e => { const q = quality(e.target.value); upgradeArmor(app, 'armor', { armorEnh: q.enh, armorMw: q.mw }, 'quality'); });
  $('shield-enh').addEventListener('change', e => { const q = quality(e.target.value); upgradeArmor(app, 'shield', { shieldEnh: q.enh, shieldMw: q.mw }, 'quality'); });
  for (const k of ['armor', 'shield']) {
    $(`${k}-free-upgrade`).addEventListener('change', e => { freeUpgrade[k].quality = e.target.checked; });
    $(`${k}-free-material`).addEventListener('change', e => { freeUpgrade[k].material = e.target.checked; });
  }
}

// The armor and shield lists to wear from (custom ones too), kept as chosen.
function fillArmorSelects(app) {
  const { data } = app;
  const option = a => `<option value="${esc(a.id)}">${esc(a.name)} (${signed(a.bonus)})</option>`;
  const key = data.armor.length + data.armor.filter(a => a.custom).map(a => `${a.id}${a.name}${a.bonus}`).join('|');
  if ($('armor-select').dataset.key === key) return;
  $('armor-select').dataset.key = key;
  $('armor-select').innerHTML = '<option value="">No armor</option>' + [...GROUPS].map(([cat, label]) =>
    `<optgroup label="${label}">${data.armor.filter(a => a.category === cat).map(option).join('')}</optgroup>`).join('');
  $('shield-select').innerHTML = '<option value="">No shield</option>' +
    data.armor.filter(a => a.category === 'shield').map(option).join('');
}

export function renderArmorTab(app, view) {
  const { state } = app;
  const { gear, stats } = view;
  fillArmorSelects(app);
  $('defense-switches').innerHTML = `${defenseSwitchesHtml(view, state.combat, s => ` <button type="button" class="skill-details q-details" data-defense-why="${esc(s.key)}" aria-label="What ${esc(s.label)} does" title="Details">?</button>`)}
    <p class="hint">Like Power Attack on the Weapons tab: switch them on for the rounds you use them, and every number counts them. They show on the Character tab too.</p>
    ${state.combat.conjured === 'instant-armor' ? (view.situational?.ac || []).filter(n => /^Instant armor/.test(n)).map(n => `<p class="b-ready">Instant armor is on: it replaces your worn armor while it lasts (counted as proficient, no penalties). ${esc(n.replace(/^Instant armor \(force\): its/, 'Its'))}</p>`).join('') : ''}`;
  $('armor-select').value = state.armorId;
  $('shield-select').value = state.shieldId;
  $('armor-choose').textContent = gear.armor ? 'Change armor' : 'Choose armor';
  $('shield-choose').textContent = gear.shield ? 'Change shield' : 'Choose a shield';
  $('armor-enh').value = !state.armorEnh && state.armorMw ? 'mw' : state.armorEnh;
  $('shield-enh').value = !state.shieldEnh && state.shieldMw ? 'mw' : state.shieldEnh;
  $('armor-enh').disabled = !gear.armor;
  $('shield-enh').disabled = !gear.shield;
  for (const k of ['armor', 'shield']) {
    $(`${k}-free-upgrade`).checked = freeUpgrade[k].quality;
    $(`${k}-free-upgrade`).closest('label').hidden = !gear[k] || state[`${k}Free`];
    $(`${k}-free-material`).checked = freeUpgrade[k].material;
    $(`${k}-free-material`).closest('label').hidden = !gear[k] || state[`${k}Free`] || !materialsFor(app.data.armorById.get(state[`${k}Id`])).length;
  }
  // Materials the worn item can be made of (price changes shown); a material that includes masterwork hides "Masterwork".
  for (const k of ['armor', 'shield']) {
    const base = app.data.armorById.get(state[`${k}Id`]);
    const list = materialsFor(base);
    $(`${k}-material`).innerHTML = `<option value="">${list.length ? 'Usual (steel, wood or leather)' : 'Usual'}</option>`
      + list.map(m => `<option value="${esc(m.id)}">${esc(m.name)} (${esc((m.price(base) - base.price_gp >= 0 ? '+' : '') + (m.price(base) - base.price_gp).toLocaleString())} gp)</option>`).join('');
    $(`${k}-material`).value = state[`${k}Material`];
    $(`${k}-material`).disabled = !list.length;
    $(`${k}-enh`).querySelector('option[value="mw"]').textContent = gear[k]?.mw_included ? 'Masterwork (included)' : 'Masterwork';
    $(`${k}-enh`).querySelector('option[value="0"]').textContent = gear[k]?.mw_included ? 'Not magic' : 'None';
    // Upgrading what you wear: each choice says what it would add to (or take off) the price now.
    if (!base) for (const o of $(`${k}-enh`).options) o.textContent = o.value === 'mw' ? 'Masterwork' : o.value === '0' ? 'None' : `+${o.value}`;
    if (base) {
      const abilities = state[`${k}Abilities`] || [], crafted = state[`${k}Crafted`];
      const cost = (material, enh, mw) => armorCost(withMaterial(base, material), enh, mw, abilities, crafted);
      const now = cost(state[`${k}Material`], state[`${k}Enh`], state[`${k}Mw`]);
      for (const o of $(`${k}-enh`).options) {
        const q = o.value === 'mw' ? { enh: 0, mw: true } : { enh: Number(o.value), mw: false };
        const label = o.value === 'mw' ? (base.mw_included ? 'Masterwork (included)' : 'Masterwork') : o.value === '0' ? (base.mw_included ? 'Not magic' : 'None') : `+${o.value}`;
        o.textContent = label + priceChange(now, cost(state[`${k}Material`], q.enh, q.mw));
      }
      for (const o of $(`${k}-material`).options) {
        o.textContent = `${o.value ? materialById.get(o.value)?.name || o.value : list.length ? 'Usual (steel, wood or leather)' : 'Usual'}${priceChange(now, cost(o.value, state[`${k}Enh`], state[`${k}Mw`]))}`;
      }
    }
  }
  // Special abilities (added with the Crafting card on the Magic Items tab).
  const abilities = list => (list.length ? `<p><b>Special abilities:</b> ${esc(magicPrefix(0, false, list))}
    <small class="muted">(add or change them with the Crafting card on the Magic Items tab)</small></p>` : '');
  armorWhy.clear();
  // Each worn item's full price, with its Details.
  const price = k => {
    const item = gear[k];
    const args = [item, state[`${k}Enh`], state[`${k}Mw`], state[`${k}Abilities`], state[`${k}Crafted`]];
    const total = armorCost(...args);
    const counts = wornPaid(total, { free: state[`${k}Free`], paid: state[`${k}Paid`], id: state[`${k}Id`] });
    const upgraded = !state[`${k}Free`] && counts !== total;
    armorWhy.set(`price-${k}`, { title: `Price: ${formatGp(total)}`, rows: priceRows(...args), total: formatGp(total),
      note: upgraded ? `Upgraded for free: it counts at ${formatGp(counts)} on the Equipment tab (the free upgrades come off).` : 'This price counts on the Equipment tab.' });
    return `<p><b>Price with quality and abilities:</b> ${esc(formatGp(total))}${upgraded ? ` <span class="muted">(counts at ${esc(formatGp(counts))}: upgraded for free)</span>` : ''}${whyButton(`price-${k}`, 'the price')}</p>`;
  };
  // One line each for the armor and the shield (Details opens the choices and full stats; with nothing worn they stay open).
  for (const k of ['armor', 'shield']) {
    const item = gear[k];
    const enh = state[`${k}Enh`], mw = state[`${k}Mw`];
    const open = openLines.has(k) || !item;
    const penalty = item ? Math.min(0, item.check_penalty + ((enh > 0 || mw) && !item.mw_included ? 1 : 0)) : 0;
    // (Its name opens its details, like a weapon's on the Weapons tab.)
    $(`${k}-line`).innerHTML = (item ? `<button type="button" class="link item-link line-name" data-show-armor="${esc(item.id)}">${esc([magicPrefix(enh, mw, state[`${k}Abilities`]), item.name].filter(Boolean).join(' '))}</button>
        <span class="wl-part"><span class="wl-k">${k === 'shield' ? 'Shield' : 'Armor'}</span> <b>${esc(signed(item.bonus + enh))}</b></span>
        <span class="wl-part"><span class="wl-k">Max Dex</span> <b>${esc(item.max_dex === null || item.max_dex === undefined ? '—' : signed(item.max_dex))}</b></span>
        <span class="wl-part"><span class="wl-k">Check</span> <b>${penalty}</b></span>
        <span class="wl-part"><span class="wl-k">Spell failure</span> <b>${item.spell_failure}%</b></span>
        ${item.dr ? `<span class="wl-part"><span class="wl-k">DR</span> <b>${item.dr}/—</b></span>` : ''}`
      : `<span class="muted">No ${k === 'shield' ? 'shield' : 'armor'}: choose one below</span>`)
      + `<button type="button" class="skill-details q-details wl-more${open ? ' on' : ''}" data-line-more="${k}" aria-expanded="${open}" aria-label="Choose and see everything about it" title="Details">?</button>`;
    $(`${k}-more`).hidden = !open;
  }
  $('armor-info').innerHTML = gear.armor ? armorDetails(gear.armor) + abilities(state.armorAbilities) + price('armor') : '<p>Unarmored.</p>';
  $('shield-info').innerHTML = gear.shield ? armorDetails(gear.shield) + abilities(state.shieldAbilities) + price('shield') : '<p>No shield.</p>';

  const warnings = [...proficiencyWarnings(gear, view.haveFeats), ...druidMetalWarnings(gear, view.counts.map(e => e.cls.id))];
  if (gear.armor?.move_category && gear.armor.move_category !== gear.armor.category) {
    warnings.push(`${gear.armor.material} ${gear.armor.category} armor counts as ${gear.armor.move_category} armor for speed and other limits, but you still need ${gear.armor.category} armor proficiency.`);
  }
  if (gear.maxDex !== null && stats.mod.dex > gear.maxDex) {
    warnings.push(`Your Dex bonus (${signed(stats.mod.dex)}) is capped at ${signed(gear.maxDex)} in this armor.`);
  }
  if (view.counts.some(e => MONK_IDS.includes(e.cls.id)) && (gear.armor || gear.shield)) {
    warnings.push('Monks lose their Wisdom and monk AC bonus when wearing armor or using a shield.');
  }
  $('armor-warnings').innerHTML = warnings.map(w => `<p class="warning">${esc(w)}</p>`).join('');

  // Check penalty: each item's (masterwork and magic armor 1 less), and a heavy load's (the worse counts).
  const itemPenalty = item => (item ? Math.min(0, item.check_penalty + ((item === gear.armor ? state.armorEnh > 0 || state.armorMw
    : state.shieldEnh > 0 || state.shieldMw) && !item.mw_included ? 1 : 0)) : 0);
  const armorOnly = itemPenalty(gear.armor) + itemPenalty(gear.shield);
  armorWhy.set('acp', { title: `Armor check penalty: ${gear.checkPenalty || 'none'}`, total: String(gear.checkPenalty || 0), rows: [
    ...[gear.armor, gear.shield].filter(Boolean).map(item => ({ label: `${item.name}${item.check_penalty !== itemPenalty(item)
      ? ` (${item.check_penalty}, 1 less for masterwork or magic)` : item.mw_included ? ' (material and masterwork included)' : ''}`, text: String(itemPenalty(item)) })),
    ...(view.load && view.load.checkPenalty ? [{ label: `${view.load.load[0].toUpperCase()}${view.load.load.slice(1)} load: ${view.load.checkPenalty} (only the worse of armor and load counts)`,
                                                text: String(Math.min(armorOnly, view.load.checkPenalty) - armorOnly) }] : []),
  ], note: 'It applies to Str- and Dex-based skills, and to attack rolls with armor you are not proficient in.' });
  // Dex bonus to AC: Dex, capped by the armor's, the shield's and the load's limits.
  const caps = [[gear.armor?.max_dex, gear.armor && `${gear.armor.name}${gear.armor.racial_dex ? ` (${gear.armor.racial_dex})` : ''}`], [gear.shield?.max_dex, gear.shield?.name],
    [view.load?.maxDex, view.load ? `your ${view.load.load} load` : '']].filter(([v]) => v !== null && v !== undefined);
  armorWhy.set('dex', { title: `Dex bonus to AC: ${signed(stats.dexAc)}`, total: signed(stats.dexAc), rows: [
    { label: 'Dexterity modifier', text: signed(stats.mod.dex) },
    ...caps.map(([v, what]) => ({ label: `Limit from ${what}`, text: `at most ${signed(v)}` })),
  ], note: 'The lowest limit counts; a Dex penalty always applies.' });
  // Spell failure: each item's chance, and which arcane classes can ignore it.
  const byClass = spellFailureByClass(gear, view.counts);
  armorWhy.set('asf', { title: 'Arcane spell failure', total: `${gear.spellFailure}%`, rows: [
    ...[gear.armor, gear.shield].filter(Boolean).map(item => ({ label: item.name, text: `${item.spell_failure}%` })),
    ...byClass.map(e => ({ label: `${e.cls.name} spells`, text: e.chance ? `${e.chance}%` : 'none (class feature)' })),
  ], note: 'Only arcane spells with somatic components can fail; divine spells never do.' });
  // Speed: the race's, slowed by medium or heavy armor or load, plus effects.
  // The race's speed, plus fast movement (barbarian, monk...), before armor or load.
  const base = view.baseSpeed ?? view.race.base_speed;
  const armorSpeed = speedInArmor(base, gear, view.race);
  const loadSpeed = view.load?.slows && !(view.race.traits || []).some(t => t.name === 'Slow and Steady') ? slowedSpeed(base) : null;
  armorWhy.set('speed', { title: `Speed: ${view.speed ?? '—'} ft.`, total: view.speed === null || view.speed === undefined ? '—' : `${view.speed} ft.`, rows: [
    { label: `${view.race.name} base speed`, text: view.race.base_speed === null || view.race.base_speed === undefined ? '—' : `${view.race.base_speed} ft.` },
    ...(view.fastMove || []).map(x => ({ label: x.label, text: `+${x.value} ft.` })),
    ...(view.fastMove?.length ? [{ label: 'Base speed', text: `${base} ft.` }] : []),
    ...(gear.slows ? [{ label: armorSpeed === base ? 'Medium or heavy armor (does not slow this race)' : `In ${gear.armor.move_category || gear.armor.category} armor`, text: `${armorSpeed} ft.` }] : []),
    ...(loadSpeed !== null ? [{ label: `Your ${view.load.load} load (the slower of armor and load counts)`, text: `${loadSpeed} ft.` }] : []),
    ...(view.speedFx ? [{ label: 'Active effects (haste, at most doubling it; longstrider...)', text: `${view.speedFx > 0 ? '+' : ''}${view.speedFx} ft.` }] : []),
  ] });
  const rows = [
    ['Armor Class', stats.ac, 'ac'],
    ['Touch AC', stats.touch, 'touch'],
    ['Flat-footed AC', stats.flatFooted, 'flat'],
    ['Dex bonus to AC', signed(stats.dexAc), 'dex'],
    ['Armor check penalty', gear.checkPenalty ? `${gear.checkPenalty} on Str and Dex skills` : 'none', 'acp'],
    ['Arcane spell failure', spellFailureText(gear, view.counts), 'asf'],
    ...(gear.dr ? [['Damage reduction', `${gear.dr}/— (adamantine)`]] : []),
    // Class damage reduction (barbarian, bloodrager, fighter's armor mastery, monk's perfect self...).
    ...(view.classDr || []).map(d => [`Damage reduction (${d.source})`, `${d.value}/${d.against}`]),
    ...(gear.training ? [['Armor training (fighter)', `check penalty ${gear.training} lower, max Dex ${gear.training} higher${gear.armor ? '' : ' (when wearing armor)'}`]] : []),
    ...[gear.armor, gear.shield].filter(a => a?.material_notes).map(a => [a.material, a.material_notes]),
    ['Speed', view.speed === null || view.speed === undefined ? '—' : `${view.speed} ft.` +
      (gear.slows && view.speed === base && base ? ' (not slowed)' : ''), 'speed'],
  ];
  renderArmorButtons(app);
  $('armor-summary').innerHTML = rows.map(([k, v, key]) => `<dt>${esc(k)}</dt><dd>${esc(v)}${key ? whyButton(key, k) : ''}</dd>`).join('');
}
