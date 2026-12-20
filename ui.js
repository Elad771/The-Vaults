/* ============================================================================
   8. CHARACTER CREATION (2-STEP PORTRAIT WIZARD), TRIAL CUTSCENE & MONOLOGUE
   ============================================================================ */
function previewStats() {
  const cls = CLASSES[draft.classId === 'priest' ? 'true_priest' : 'knight'];
  const r = RACES[draft.raceId];
  const st = { str: 2, dex: 2, wis: 2, cha: 2, luck: 2 };
  Object.entries(cls.mods).forEach(([k, v]) => st[k] += v);
  Object.entries(r.mods).forEach(([k, v]) => st[k] += v);
  if (draft.raceId === 'human') st[draft.humanBonus] += 1;
  return st;
}

function showCreate() {
  switchScreen('create');
  const st = previewStats();
  const pClsId = draft.classId === 'priest' ? 'true_priest' : 'knight';
  const pCls = CLASSES[pClsId];
  const eq = { mainHand: pCls.starterWeapon, offHand: pCls.starterOffhand };
  const step = draft.step || 'class';

  document.getElementById('create-content').innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
      <h2 class="display" style="color:var(--gold); font-size:16px;">Create Your Detainee</h2>
      <button class="btn btn-sm" onclick="switchScreen('title')">&larr; Title</button>
    </div>

    <div class="wizard-steps">
      <button class="wizard-tab ${step === 'class' ? 'active' : ''}" onclick="setDraftStep('class')">1. Choose Class</button>
      <button class="wizard-tab ${step === 'race' ? 'active' : ''}" onclick="setDraftStep('race')">2. Choose Race</button>
    </div>

    <div class="create-grid">
      <div class="preview-card">
        <div class="preview-svg">${svgHero(pClsId, draft.raceId, eq)}</div>
        <div class="preview-stats-col">
          <div class="display" style="color:var(--gold); font-size:13px; margin-bottom:2px;">${RACES[draft.raceId].name} ${draft.classId === 'priest' ? 'Priest' : 'Knight'}</div>
          ${['str','dex','wis','cha','luck'].map(k => `
            <div class="stat-row" data-tt-title="${STAT_META[k].name}" data-tt-body="${STAT_META[k].desc}">
              <span style="width:62px; font-weight:700; display:inline-flex; align-items:center; gap:5px;">${statIcon(k, 14)} ${k.toUpperCase()}</span>
              <div class="stat-bar"><div style="width:${Math.min(100, st[k]*16)}%;"></div></div>
              <strong style="width:16px; text-align:right;">${st[k]}</strong>
            </div>
          `).join('')}
        </div>
        <div class="ability-box">
          <h5>CLASS ABILITIES</h5>
          ${(draft.classId === 'priest'
            ? [{ name: '✚ Heal / 🔥 Torture', desc: 'Chosen during Solitary Confinement: restore HP or shatter Enemy Manergy.' }, { name: '✝ Bury / ☠ Burn Corpses', desc: 'Forgo corpse loot to refill Manergy or Health plus bonus XP.' }]
            : pCls.abilityList
          ).map(a => `<div class="ab-row"><strong>${a.name}</strong><span>${a.desc}</span></div>`).join('')}
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:11px;">
        <div class="create-panel-step ${step === 'class' ? 'step-active' : ''}">
          <div class="create-section-lbl">Step 1 • Class</div>
          <div class="opt-grid-2">
            <div class="opt-card ${draft.classId === 'knight' ? 'selected' : ''}" onclick="setDraft('classId','knight')">
              <h4>⚔ Knight</h4>
              <ul class="perk-list">${CLASSES.knight.perks.map(p => `<li>• ${p}</li>`).join('')}</ul>
            </div>
            <div class="opt-card ${draft.classId === 'priest' ? 'selected' : ''}" onclick="setDraft('classId','priest')">
              <h4>✝ Priest (Solitary Fork)</h4>
              <ul class="perk-list">
                <li>• +2 WIS, -1 DEX</li>
                <li>• True Priest: Heal & Bury the Fallen</li>
                <li>• Anti-Priest: Torture & Sacred Pyre</li>
              </ul>
            </div>
          </div>
        </div>

        <div class="create-panel-step ${step === 'race' ? 'step-active' : ''}">
          <div class="create-section-lbl">Step 2 • Race</div>
          <div class="opt-grid-4">
            ${Object.values(RACES).map(r => `
              <div class="opt-card ${draft.raceId === r.id ? 'selected' : ''}" onclick="setDraft('raceId','${r.id}')">
                <h4>${r.name}</h4>
                <ul class="perk-list">${r.perks.map(p => `<li>• ${p}</li>`).join('')}</ul>
              </div>
            `).join('')}
          </div>

          ${draft.raceId === 'human' ? `
            <div class="panel-2" style="padding:7px 10px; margin-top:8px; display:flex; align-items:center; gap:7px; flex-wrap:wrap;">
              <span style="color:var(--gold); font-weight:600;">Human Bonus (+1):</span>
              ${['str','dex','wis','cha','luck'].map(s => `<button class="btn btn-sm ${draft.humanBonus===s?'btn-moss':''}" onclick="setDraft('humanBonus','${s}')">${statIcon(s, 13)} ${s.toUpperCase()}</button>`).join('')}
            </div>
          ` : ''}
        </div>
      </div>
    </div>

    <div class="create-footer">
      <div class="create-summary-pill">Build: <strong>${RACES[draft.raceId].name} ${draft.classId === 'priest' ? 'Priest' : 'Knight'}</strong></div>
      <div style="display:flex; gap:8px;">
        ${step === 'class' && window.innerWidth <= 780 && window.innerHeight > 540
          ? `<button class="btn btn-gold" onclick="setDraftStep('race')">Next: Choose Race &rarr;</button>`
          : `<button class="btn btn-moss" style="font-size:13.5px; padding:7px 16px;" onclick="nextCreate()">${draft.classId === 'priest' ? 'Solitary Confinement' : 'Face Judgement'} &rarr;</button>`}
      </div>
    </div>
  `;
}
window.setDraft = (k, v) => { AudioEngine.sfx.click(); draft[k] = v; showCreate(); };
window.setDraftStep = (s) => { AudioEngine.sfx.click(); draft.step = s; showCreate(); };
window.nextCreate = () => { AudioEngine.sfx.click(); if (draft.classId === 'priest') showPriestFork(); else showTrial('knight'); };

function showPriestFork() {
  document.getElementById('create-content').innerHTML = `
    <h2 class="display" style="color:var(--violet); font-size:17px;">Solitary Confinement: The Confession</h2>
    <p>After the church burned your beloved Angela, you were locked in a pitch-black cell until you confessed. Stepping into daylight, what settles in your heart?</p>
    <div class="opt-grid-2">
      <div class="opt-card" onclick="showTrial('true_priest')">
        <h4>"I'm thankful it's all over." (True Priest)</h4>
        <ul class="perk-list">${CLASSES.true_priest.perks.map(p => `<li>• ${p}</li>`).join('')}</ul>
      </div>
      <div class="opt-card" onclick="showTrial('anti_priest')">
        <h4>"I'm thankful God forgave my sins." (Anti-Priest)</h4>
        <ul class="perk-list">${CLASSES.anti_priest.perks.map(p => `<li>• ${p}</li>`).join('')}</ul>
      </div>
    </div>
  `;
}

window.showTrial = (finalClassId) => {
  AudioEngine.sfx.click(); AudioEngine.startMusic('court');
  draft.finalClassId = finalClassId;
  const cls = CLASSES[finalClassId], race = RACES[draft.raceId];
  const eq = { mainHand: cls.starterWeapon, offHand: cls.starterOffhand };

  document.getElementById('create-content').innerHTML = `
    <h2 class="display" style="color:var(--gold); font-size:17px;">The Court of His Round Highness</h2>
    <div class="trial-stage">
      <svg viewBox="0 0 800 325" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style="overflow:visible;">
        <rect x="-800" y="-100" width="2400" height="525" fill="#151b26"/>
        <rect x="-800" y="240" width="2400" height="200" fill="#26201c"/>
        <rect x="530" y="60" width="160" height="180" rx="5" fill="#3b2226" stroke="#0b1017" stroke-width="3"/>
        <ellipse cx="610" cy="182" rx="68" ry="56" fill="#9e2a2b" stroke="#0b1017" stroke-width="3"/>
        <circle cx="610" cy="112" r="26" fill="#e0b494" stroke="#0b1017" stroke-width="3"/>
        <polygon points="588,92 594,74 604,84 610,70 616,84 626,74 632,92" fill="#e0a84b" stroke="#0b1017" stroke-width="2"/>
        <g id="chute-lever" transform="rotate(-25 465 240)">
          <line x1="465" y1="240" x2="465" y2="175" stroke="#64748b" stroke-width="6" stroke-linecap="round"/>
          <circle cx="465" cy="170" r="11" fill="#dc4c4c" stroke="#0b1017" stroke-width="2.5"/>
        </g>
        <rect id="trapdoor" x="180" y="240" width="130" height="11" fill="#e0a84b" stroke="#0b1017" stroke-width="2.5"/>
        <rect x="190" y="251" width="110" height="74" fill="#080c12"/>
        <g id="trial-hero" transform="translate(245, 185)">${svgHero(finalClassId, draft.raceId, eq).replace('<svg','<g').replace('</svg>','</g>')}</g>
      </svg>
    </div>
    <div class="speech-box"><strong style="color:var(--gold);">The Fat Monarch:</strong> ${cls.trialLine} <span style="color:#f5bdbd;">${race.kicker}</span></div>
    <div style="text-align:right;"><button class="btn btn-gold" id="btn-drop" style="font-size:14.5px; padding:8px 20px;" onclick="dropIntoVault()">⬇ Face Judgement</button></div>
  `;
};

window.dropIntoVault = () => {
  const b = document.getElementById('btn-drop'); if (b) b.disabled = true;
  AudioEngine.ensure(); AudioEngine.sfx.thud();
  document.getElementById('chute-lever')?.setAttribute('transform', 'rotate(35 465 240)');
  document.getElementById('trapdoor')?.setAttribute('transform', 'rotate(78 180 245)');
  setTimeout(() => {
    AudioEngine.sfx.whoosh();
    let y = 185, rot = 0; const h = document.getElementById('trial-hero');
    const iv = setInterval(() => {
      y += 15; rot += 20;
      if (h) h.setAttribute('transform', `translate(245, ${y}) rotate(${rot})`);
      if (y > 390) { clearInterval(iv); startNewRun(); }
    }, 28);
  }, 280);
};

function startNewRun() {
  const cls = CLASSES[draft.finalClassId], race = RACES[draft.raceId];
  const baseStats = { str: 2, dex: 2, wis: 2, cha: 2, luck: 2 };
  Object.entries(cls.mods).forEach(([k, v]) => baseStats[k] += v);
  Object.entries(race.mods).forEach(([k, v]) => baseStats[k] += v);
  if (race.id === 'human') baseStats[draft.humanBonus] += 1;

  let maxHp = 24;
  if (race.id === 'elf') maxHp = Math.round(maxHp * 0.85);
  if (race.id === 'orc') maxHp = Math.round(maxHp * 1.2);

  state = {
    difficulty: selectedDiff,
    maxStrikes: selectedDiff === 'ironman' ? 1 : (selectedDiff === 'hardcore' ? 2 : 3),
    strikes: 0, satiety: 10, slowHunger: 0, trueSight: 0, hallucinate: 0,
    leads: 0, discoveredLeads: [], scraps: 15, stashedScraps: 0,
    mossBag: { blue: 2, sludge: 0, gorge: 0, neon: 0 },
    knownMosses: ['blue'],
    hero: {
      classId: cls.id, raceId: race.id, level: 1, xp: 0,
      hp: maxHp, maxHp, mn: 16, maxMn: 16, baseStats,
      equip: { head: null, body: null, pants: null, boots: null, ring1: null, ring2: null, amulet: null, mainHand: cls.starterWeapon, offHand: cls.starterOffhand, belt: 'holy_grease' }
    },
    inventory: ['stale_hardtack', 'pocket_sand'],
    vialCharges: { holy_grease: 1 },
    humanReroll: race.id === 'human',
    companions: {
      ted: { bond: cls.id === 'knight' ? 1 : 0, bonded: false, gear: null, romanced: false },
      gregory: { bond: cls.id === 'knight' ? 1 : 0, bonded: false, gear: null, romanced: false }
    },
    activeCompanion: null, flags: {},
    recentEvents: [], eventVisits: {}, enemyEncounters: {},
    quests: [{ id: 'main', title: 'The Unfathomable Truth', desc: 'Gather 5 Leads in Chapter I to unlock The Drainage Auditor.', done: false }],
    understanding: 'I was dropped down a royal garbage chute into a damp, glowing sewer. I have no idea how deep this goes.',
    inSanctuary: false, currentPathways: [], combat: null
  };
  saveCampaign(true);
  switchScreen('game');
  renderStageBg();
  AudioEngine.sfx.moss();
  AudioEngine.startMusic('explore');
  updateHUD();
  showOpeningMonologue();
}

function showOpeningMonologue() {
  const cls = CLASSES[state.hero.classId];
  renderVisualIntersection([]);
  setEventUI('Waking Up in The Vaults', 'Opening Monologue',
    `${cls.monologue}<br><br><em>How do you make sense of this place?</em>`,
    [
      { text: '👁 Inspect the glowing blue moss on the walls.', fn: () => { state.understanding = 'The moss glows in a steady rhythm. This place feels older than the palace above.'; presentPathways('You pocket a handful of moss and peer into the dark.'); } },
      { text: '⚔ Test your grip and listen for guards.', fn: () => { state.understanding = 'If the Fat Monarch dumps his problems down here, I\'ll have to fight or talk my way out.'; presentPathways('You steady your stance and scan the corridors ahead.'); } },
      { text: '💬 Shout "Hello?!" into the drainage pipe.', fn: () => { state.understanding = 'Something shouted back about "unfiled forms." This dungeon has bureaucracy.'; presentPathways('An echo fades into the damp pipes. Time to move.'); } }
    ]);
}

/* ============================================================================
   12. PAPER-DOLL GEAR (DRAG + TAP-TO-EQUIP) & 5-TAB JOURNAL
   ============================================================================ */
let dragData = null;
let selectedGear = null;

function itemTT(id) {
  const it = ITEMS[id]; if (!it) return '';
  const req = it.req ? Object.entries(it.req).map(([k, v]) => `${k.toUpperCase()} ${v}`).join(', ') : 'None';
  return `data-tt-title="${it.name}" data-tt-sub="${it.rarity.toUpperCase()} • ${it.slot} • Req: ${req}" data-tt-body="${it.desc}${it.card ? ' | Card: ' + it.card.desc : ''}"`;
}

function renderGearActionBar() {
  if (!selectedGear || !ITEMS[selectedGear.id]) return '';
  const it = ITEMS[selectedGear.id];
  const req = it.req ? Object.entries(it.req).map(([k, v]) => `${k.toUpperCase()} ${v}`).join(', ') : 'None';
  const chk = canEquip(selectedGear.id);
  let actionBtn = '';
  if (selectedGear.src === 'bag') {
    if (it.slot === 'consumable') {
      actionBtn = `<span class="pill" style="border-color:var(--amber); color:var(--amber);">Combat Belt Item</span>`;
    } else if (!chk.ok) {
      actionBtn = `<button class="btn btn-sm" disabled>Requires ${chk.reason}</button>`;
    } else {
      actionBtn = `<button class="btn btn-sm btn-moss" onclick="tryEquip(${selectedGear.idx})">✓ Equip</button>`;
    }
  } else if (selectedGear.src === 'slot') {
    actionBtn = `<button class="btn btn-sm btn-gold" onclick="unequipSlot('${selectedGear.slot}')">↩ Unequip</button>`;
  } else if (selectedGear.src === 'compGear') {
    actionBtn = `<button class="btn btn-sm btn-gold" onclick="unequipCompGear()">↩ Unequip</button>`;
  }
  return `
    <div class="gear-action-bar">
      <div class="gear-action-meta">
        <div class="gear-action-ico">${svgIcon(it.icon)}</div>
        <div>
          <strong class="display" style="color:var(--gold); font-size:12.5px;">${it.name}</strong>
          <div style="font-size:11px; color:var(--moss);">${it.rarity.toUpperCase()} • ${it.slot} • Req: ${req}</div>
          <div style="font-size:11.5px; color:var(--text);">${it.desc}${it.card ? ` <span style="color:var(--gold);">• Card: ${it.card.name}</span>` : ''}</div>
        </div>
      </div>
      <div style="display:flex; gap:6px; align-items:center;">
        ${actionBtn}
        <button class="btn btn-sm" onclick="clearGearSel()">✕</button>
      </div>
    </div>
  `;
}

function openGearDrawer() {
  const L = [['head','Head','helm'],['body','Body','armor'],['pants','Pants','pants'],['boots','Boots','boots'],['belt','Belt','vial']];
  const R = [['mainHand','Main','sword'],['offHand','Off','shield'],['ring1','Ring 1','ring'],['ring2','Ring 2','ring'],['amulet','Amulet','amulet']];
  const slotHtml = ([k, lbl, def]) => {
    const id = state.hero.equip[k], it = id ? ITEMS[id] : null;
    const isSel = selectedGear?.src === 'slot' && selectedGear.slot === k;
    return `<div class="equip-slot ${it ? it.rarity : ''} ${isSel ? 'selected-tile' : ''}" data-slot="${k}"
      ${it ? `draggable="true" ondragstart="onDragSlot(event,'${k}','${id}')" onclick="selectGearItem('slot','${k}','${id}')" ondblclick="unequipSlot('${k}')" ${itemTT(id)}` : `data-tt-title="${lbl} Slot" data-tt-body="Drag or tap an item to equip."`}
      ondragover="event.preventDefault()" ondrop="onDropSlot(event,'${k}')">
      ${it ? svgIcon(it.icon) : `<div style="opacity:0.22;">${svgIcon(def)}</div>`}<span class="slot-lbl">${lbl}</span>
    </div>`;
  };
  const cid = state.activeCompanion, cdef = cid ? COMPANIONS[cid] : null, cg = cid ? state.companions[cid].gear : null;

  openModal('GEAR & PARTY', [], `
    ${renderGearActionBar()}
    <div class="doll-layout">
      <div class="panel-2" style="padding:10px; display:flex; flex-direction:column; gap:8px;">
        <div style="display:flex; justify-content:space-between; font-size:11.5px; color:var(--muted);">
          <span>DEF <strong>${getDef()}</strong> • DODGE <strong style="color:var(--moss);">${getDodge()}%</strong> • CRIT <strong style="color:var(--gold);">${getCrit()}%</strong></span>
          <span>Tap or Drag</span>
        </div>
        <div class="doll-grid">
          <div class="doll-col">${L.map(slotHtml).join('')}</div>
          <div class="doll-svg">${svgHero(state.hero.classId, state.hero.raceId, state.hero.equip)}</div>
          <div class="doll-col">${R.map(slotHtml).join('')}</div>
        </div>
        <div class="panel" style="padding:7px 9px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <div>
            <div class="display" style="font-size:11.5px; color:var(--gold);">${cdef ? `★ ${cdef.name}` : 'No Active Companion'}</div>
            <div style="margin-top:4px; display:flex; gap:4px; flex-wrap:wrap;">
              ${Object.values(COMPANIONS).map(cd => {
                const cs = state.companions[cd.id];
                if (!cs.bonded) return `<span class="pill">${cd.name} (${cs.bond}/2)</span>`;
                if (state.activeCompanion === cd.id) return `<span class="pill" style="border-color:var(--gold); color:var(--gold);">${cd.name} (Active)</span>`;
                return state.inSanctuary ? `<button class="btn btn-sm btn-gold" onclick="swapComp('${cd.id}')">Swap ${cd.name}</button>` : `<span class="pill">${cd.name} (Sanctuary Only)</span>`;
              }).join('')}
            </div>
          </div>
          ${cdef ? `<div class="equip-slot ${cg ? 'rare' : ''} ${selectedGear?.src==='compGear'?'selected-tile':''}" data-slot="compGear" ${cg ? `onclick="selectGearItem('compGear','compGear','${cg}')" ${itemTT(cg)}` : `data-tt-title="Companion Gear" data-tt-body="Drag or equip ${cdef.name}'s gear here."`} ondragover="event.preventDefault()" ondrop="onDropSlot(event,'compGear')">${cg ? svgIcon(ITEMS[cg].icon) : `<div style="opacity:0.22;">${svgIcon('gun')}</div>`}<span class="slot-lbl">Comp</span></div>` : ''}
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:10px;">
        <div>
          <div class="display" style="font-size:11.5px; color:var(--moss); margin-bottom:4px;">BAG (Tap to Inspect/Equip or Drag)</div>
          <div class="bag-grid" ondragover="event.preventDefault()" ondrop="onDropBag(event)">
            ${state.inventory.length ? state.inventory.map((id, idx) => {
              const isSel = selectedGear?.src === 'bag' && selectedGear.idx === idx;
              return `<div class="bag-tile ${ITEMS[id].rarity} ${isSel ? 'selected-tile' : ''}" draggable="true" ondragstart="onDragBag(event,${idx},'${id}')" onclick="selectGearItem('bag',${idx},'${id}')" ondblclick="tryEquip(${idx})" ${itemTT(id)}>${svgIcon(ITEMS[id].icon)}<span class="tile-sub">${ITEMS[id].name.split(' ')[0]}</span></div>`;
            }).join('') : '<div style="color:var(--muted); font-size:12px;">Empty.</div>'}
          </div>
        </div>
        <div>
          <div class="display" style="font-size:11.5px; color:var(--moss); margin-bottom:4px;">MOSS POUCH (Tap to Eat Outside Combat)</div>
          <div class="bag-grid" style="min-height:74px;">
            ${Object.values(MOSSES).map(m => {
              const q = state.mossBag[m.id] || 0, kn = state.knownMosses.includes(m.id);
              return `<div class="bag-tile" style="opacity:${q?1:0.35}; border-color:${q?m.color:'var(--border)'}; cursor:${q&&!state.combat?'pointer':'default'};" data-tt-title="${m.name}" data-tt-body="${kn?m.known:m.unknown}" ${q&&!state.combat?`onclick="consumeMoss('${m.id}'); openGearDrawer();"`:''}>${svgIcon('moss')}<span class="tile-qty">x${q}</span><span class="tile-sub">${m.name.split(' ')[0]}</span></div>`;
            }).join('')}
          </div>
        </div>
      </div>
    </div>
  `);
}

window.selectGearItem = (src, keyOrIdx, id) => {
  AudioEngine.sfx.click();
  if (src === 'bag') selectedGear = { src: 'bag', idx: keyOrIdx, id };
  else if (src === 'slot') selectedGear = { src: 'slot', slot: keyOrIdx, id };
  else selectedGear = { src: 'compGear', id };
  openGearDrawer();
};
window.clearGearSel = () => { selectedGear = null; openGearDrawer(); };
window.onDragBag = (e, idx, id) => { dragData = { src: 'bag', idx, id }; };
window.onDragSlot = (e, slot, id) => { dragData = { src: 'slot', slot, id }; };
window.onDropSlot = (e, tgt) => {
  e.preventDefault(); if (!dragData || dragData.src !== 'bag') return;
  const it = ITEMS[dragData.id];
  if (it.slot === tgt || (it.slot.startsWith('ring') && tgt.startsWith('ring'))) tryEquip(dragData.idx, tgt);
  else showToast(`${it.name} fits in ${it.slot}, not ${tgt}.`);
};
window.onDropBag = (e) => { e.preventDefault(); if (dragData?.src === 'slot') unequipSlot(dragData.slot); };
window.tryEquip = (idx, forced = null) => {
  const id = state.inventory[idx], it = ITEMS[id];
  if (!it || it.slot === 'consumable') { showToast('Consumables appear in your Belt during combat!'); return; }
  const chk = canEquip(id); if (!chk.ok) { showToast(`Requires ${chk.reason}`); return; }
  if (it.slot === 'compGear') {
    const cid = it.forComp; if (state.companions[cid].gear) state.inventory.push(state.companions[cid].gear);
    state.companions[cid].gear = id; state.inventory.splice(idx, 1);
  } else {
    const sl = forced || it.slot; if (state.hero.equip[sl]) state.inventory.push(state.hero.equip[sl]);
    state.hero.equip[sl] = id; state.inventory.splice(idx, 1);
  }
  selectedGear = null;
  AudioEngine.sfx.equip(); updateHUD(); openGearDrawer();
};
window.unequipSlot = (sl) => { if (!state.hero.equip[sl]) return; state.inventory.push(state.hero.equip[sl]); state.hero.equip[sl] = null; selectedGear = null; AudioEngine.sfx.click(); updateHUD(); openGearDrawer(); };
window.unequipCompGear = () => {
  const cid = state.activeCompanion;
  if (!cid || !state.companions[cid].gear) return;
  state.inventory.push(state.companions[cid].gear); state.companions[cid].gear = null;
  selectedGear = null; AudioEngine.sfx.click(); updateHUD(); openGearDrawer();
};
window.swapComp = (id) => { state.activeCompanion = id; AudioEngine.sfx.equip(); updateHUD(); openGearDrawer(); };

function openJournal(tab = 'story') {
  const achs = loadAch();
  let html = '';
  if (tab === 'story') {
    const bondedCount = Object.values(state.companions).filter(c => c.bonded).length;
    const evolved = state.leads >= 4 ? 'The Vaults are an ancient cosmic filtration engine, and the Fat Monarch is merely a noisy tenant sitting on top.'
      : (state.leads >= 2 ? 'Paperwork, blue moss, and old blueprints all point to something older and far stranger than a royal dungeon.' : state.understanding);
    html = `<div class="panel-2" style="padding:9px 11px; margin-bottom:10px; border-color:var(--moss);">
        <div class="display" style="font-size:11.5px; color:var(--moss); margin-bottom:3px;">VAULT UNDERSTANDING (Leads: ${state.leads}/5 • Allies: ${bondedCount}/2)</div>
        <p style="font-style:italic;">"${evolved}"</p>
      </div>
      <h4 class="display" style="color:var(--gold); margin-bottom:6px;">Quests</h4>` +
      state.quests.map(q => `<div class="panel-2" style="padding:7px 9px; margin-bottom:6px;"><strong>${q.done?'✅ ':'📜 '}${q.title}</strong><div style="font-size:12px; color:var(--muted);">${q.desc}</div></div>`).join('') +
      `<h4 class="display" style="color:var(--violet); margin:10px 0 6px;">Discovered Lead Artifacts (${state.discoveredLeads.length}/5)</h4>` +
      (state.discoveredLeads.length ? `<div style="display:grid; grid-template-columns:repeat(auto-fill,minmax(230px,1fr)); gap:8px;">
        ${state.discoveredLeads.map(id => { const a = LEAD_ARTIFACTS.find(x => x.id === id); return `<div class="panel-2" style="padding:8px; display:flex; gap:8px; align-items:center;"><div style="width:48px; height:48px; flex-shrink:0;">${a.svg}</div><div><strong style="color:var(--gold); font-size:12px;">${a.title}</strong><div style="font-size:11px; color:var(--muted);">${a.insight}</div></div></div>`; }).join('')}
      </div>` : '<p style="color:var(--muted);">No Lead artifacts discovered yet.</p>');
  } else if (tab === 'moss') {
    html = Object.values(MOSSES).map(m => `<div class="panel-2" style="padding:7px 9px; margin-bottom:6px;"><strong style="color:${m.color};">${m.name}</strong>: ${state.knownMosses.includes(m.id)?m.known:'???'}</div>`).join('');
  } else if (tab === 'deck') {
    html = `<div style="display:grid; grid-template-columns:repeat(auto-fill,minmax(180px,1fr)); gap:8px;">${buildDeck().map(c => `<div class="panel-2" style="padding:8px;"><strong style="color:var(--gold);">${c.name} (${c.ap} AP • ${c.scope})</strong><p style="font-size:11.5px; color:var(--muted); margin-top:3px;">${c.desc}</p></div>`).join('')}</div>`;
  } else if (tab === 'ach') {
    html = ACH_DEF.map(a => `<div class="panel-2" style="padding:7px 9px; margin-bottom:6px; border-color:${achs.includes(a.id)?'var(--gold)':'var(--border)'};"><strong>${achs.includes(a.id)?'🏆 ':'🔒 '}${a.name}</strong> — <span style="color:var(--muted);">${a.desc}</span></div>`).join('');
  } else {
    html = `<div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:8px;"><button class="btn btn-moss" onclick="saveCampaign()">💾 Save</button><button class="btn btn-gold" onclick="copySave('j-s')">📋 Copy JSON</button><button class="btn btn-crimson" onclick="closeModal(); switchScreen('title');">🏠 Title</button></div><textarea class="save-json" id="j-s">${JSON.stringify(state)}</textarea><button class="btn btn-sm" style="margin-top:6px;" onclick="loadSave('j-s')">Load JSON</button>`;
  }
  openModal('JOURNAL', [
    { label: 'Story & Leads', active: tab === 'story', fn: () => openJournal('story') },
    { label: 'Moss Guide', active: tab === 'moss', fn: () => openJournal('moss') },
    { label: 'Combat Deck', active: tab === 'deck', fn: () => openJournal('deck') },
    { label: 'Achievements', active: tab === 'ach', fn: () => openJournal('ach') },
    { label: 'Save / Load', active: tab === 'save', fn: () => openJournal('save') }
  ], html);
}
window.copySave = id => { const el = document.getElementById(id); if (el) { el.select(); document.execCommand('copy'); showToast('Copied JSON!'); } };
window.loadSave = id => {
  try {
    const p = JSON.parse(document.getElementById(id).value); if (!p?.hero) throw 0;
    state = p; saveCampaign(true); closeModal(); switchScreen('game'); renderStageBg(); updateHUD();
    AudioEngine.startMusic('explore'); presentPathways('Campaign restored.');
  } catch { showToast('Invalid Save JSON!'); }
};
