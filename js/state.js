/* ============================================================================
   5. STATE, PERSISTENCE, TOOLTIP & TOUCH INSPECTOR
   ============================================================================ */
const SAVE_KEY = 'vaults_p2_save', ACH_KEY = 'vaults_p2_ach';
let state = null, selectedDiff = 'standard';
let draft = { classId: 'knight', finalClassId: 'knight', raceId: 'human', humanBonus: 'str', step: 'class' };
let mobileCombatTab = 'hand';

const isTouchDevice = () => window.matchMedia('(pointer: coarse)').matches || ('ontouchstart' in window && window.innerWidth <= 900);

const loadAch = () => { try { return JSON.parse(localStorage.getItem(ACH_KEY) || '[]'); } catch { return []; } };
function unlockAch(id) {
  const l = loadAch();
  if (!l.includes(id)) {
    l.push(id); localStorage.setItem(ACH_KEY, JSON.stringify(l));
    const d = ACH_DEF.find(a => a.id === id); if (d) showToast(`🏆 Achievement: ${d.name}`);
  }
}
function saveCampaign(silent = false) {
  if (!state) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); if (!silent) showToast('💾 Saved.'); } catch {}
}
function migrateState(s) {
  if (!s || !s.hero || !s.hero.equip) return s;
  // Clean out any unknown item ids from older versions & enforce 2H off-hand invariant
  Object.keys(s.hero.equip).forEach(k => {
    if (s.hero.equip[k] && !ITEMS[s.hero.equip[k]]) s.hero.equip[k] = null;
  });
  if (s.hero.equip.mainHand && ITEMS[s.hero.equip.mainHand]?.twoHanded && s.hero.equip.offHand) {
    s.inventory = s.inventory || [];
    s.inventory.push(s.hero.equip.offHand);
    s.hero.equip.offHand = null;
  }
  if (Array.isArray(s.inventory)) s.inventory = s.inventory.filter(id => !!ITEMS[id]);
  if (s.companions) {
    ['ted', 'gregory'].forEach(cid => {
      if (s.companions[cid] && typeof s.companions[cid].arcStage !== 'number') {
        s.companions[cid].arcStage = s.companions[cid].romanced ? 3 : (s.companions[cid].bonded ? 2 : (s.companions[cid].bond > 0 ? 1 : 0));
      }
    });
  }
  if (typeof s.stashedScraps !== 'number') s.stashedScraps = 0;
  if (typeof s.chapter !== 'number') s.chapter = 1;
  if (!s.materials) s.materials = { raw_iron: 0, sun_brass: 0, singing_stone: 0, crawler_chitin: 0, spitter_bile: 0, ogre_tallow: 0 };
  if (!s.dilemmas) s.dilemmas = {};
  if (!Array.isArray(s.seenReactions)) s.seenReactions = [];
  if (!Array.isArray(s.reflections)) s.reflections = [];
  if (typeof s.classTier !== 'number') s.classTier = 1;
  if (typeof s.tutorialDone !== 'boolean') s.tutorialDone = true;
  if (!Array.isArray(s.afflictions)) s.afflictions = [];
  if (s.mossBag && typeof s.mossBag.rot !== 'number') s.mossBag.rot = 0;
  if (typeof s.sparedCount !== 'number') s.sparedCount = 0;
  if (typeof s.shatterKills !== 'number') s.shatterKills = 0;
  if (!s.currentDistrict || (typeof getDistrictById === 'function' && !getDistrictById(s.currentDistrict))) s.currentDistrict = (s.chapter >= 2 ? 'square' : 'sluices');
  if (typeof s.districtSteps !== 'number') s.districtSteps = 0;
  if (typeof s.roomsSinceCamp !== 'number') s.roomsSinceCamp = 0;
  if (typeof s.lastRoomHadTrap !== 'boolean') s.lastRoomHadTrap = false;
  if (!Array.isArray(s.secretsFound)) s.secretsFound = [];
  if (typeof s.campSharpFights !== 'number') s.campSharpFights = 0;
  if (typeof s.humanGrit !== 'boolean') s.humanGrit = !!s.humanReroll || (s.hero?.raceId === 'human');
  if (s.hero?.baseStats && 'luck' in s.hero.baseStats) delete s.hero.baseStats.luck;
  if (s.hero && !Array.isArray(s.hero.perks)) s.hero.perks = [];
  if (typeof s.chapter !== 'number') s.chapter = 1;
  if (!Array.isArray(s.unlockedDistricts) || !s.unlockedDistricts.length) s.unlockedDistricts = ['sluices'];
  if (!s.chainData || typeof s.chainData !== 'object') s.chainData = {};
  if (!('activeChain' in s)) s.activeChain = null;
  if (!s.telemetry || typeof s.telemetry !== 'object') s.telemetry = { sparedUnits: [], challengedCount: 0, stolenCount: 0, cellPatrolWon: false };
  if (!Array.isArray(s.telemetry.sparedUnits)) s.telemetry.sparedUnits = [];
  if (!s.forgeUpgrades || typeof s.forgeUpgrades !== 'object') s.forgeUpgrades = {};
  if (!Array.isArray(s.seenTerrainTutorials)) s.seenTerrainTutorials = [];
  if (s.hero && typeof s.hero.pendingStatPts !== 'number') s.hero.pendingStatPts = 0;
  return s;
}
const _modalQueue = [];
let _modalObsInit = false;
function _ensureModalObserver() {
  if (_modalObsInit) return;
  const mb = document.getElementById('modal-backdrop');
  if (!mb || typeof MutationObserver === 'undefined') return;
  _modalObsInit = true;
  const obs = new MutationObserver(() => {
    if (!mb.classList.contains('active') && _modalQueue.length > 0) {
      const next = _modalQueue.shift();
      setTimeout(() => {
        if (!mb.classList.contains('active') && typeof openModal === 'function') {
          if (typeof next.onShow === 'function') next.onShow();
          else openModal(next.title, next.tabs, next.html);
        }
      }, 60);
    }
  });
  obs.observe(mb, { attributes: true, attributeFilter: ['class'] });
}
function openModalQueued(title, tabs, html, opts = {}) {
  _ensureModalObserver();
  const mb = document.getElementById('modal-backdrop');
  if (!opts.replace && mb && mb.classList.contains('active')) {
    if (opts.key && _modalQueue.some(q => q.key === opts.key)) return;
    _modalQueue.push({ title, tabs, html, key: opts.key || null, onShow: opts.onShow || null });
    return;
  }
  if (typeof opts.onShow === 'function') { opts.onShow(); return; }
  openModal(title, tabs, html);
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg; el.style.display = 'block';
  clearTimeout(el._t); el._t = setTimeout(() => el.style.display = 'none', 2600);
}

const ttEl = document.getElementById('tooltip');
function showTT(e, title, sub, body, flv = '') {
  if (isTouchDevice()) return;
  ttEl.innerHTML = `<h5>${title}</h5>${sub ? `<div class="tt-sub">${sub}</div>` : ''}<div>${body}</div>${flv ? `<div class="tt-flv">${flv}</div>` : ''}`;
  ttEl.style.display = 'block'; posTT(e);
}
function posTT(e) {
  let x = e.clientX + 14, y = e.clientY + 14;
  const r = ttEl.getBoundingClientRect();
  if (x + r.width > window.innerWidth - 8) x = e.clientX - r.width - 14;
  if (y + r.height > window.innerHeight - 8) y = e.clientY - r.height - 14;
  ttEl.style.left = Math.max(8, x) + 'px'; ttEl.style.top = Math.max(8, y) + 'px';
}
function hideTT() { if (ttEl) ttEl.style.display = 'none'; }

function showTouchInspector(title, sub, body) {
  const ti = document.getElementById('touch-inspector');
  if (!ti) return;
  ti.innerHTML = `<div class="ti-head"><h5>${title}</h5><span style="font-size:11px; color:var(--muted);">✕ Tap to dismiss</span></div>${sub ? `<div class="ti-sub">${sub}</div>` : ''}<div>${body}</div>`;
  ti.classList.add('active');
  clearTimeout(ti._t);
  ti._t = setTimeout(() => ti.classList.remove('active'), 5500);
}
function hideTouchInspector() {
  const ti = document.getElementById('touch-inspector');
  if (ti) ti.classList.remove('active');
}

document.addEventListener('mousemove', e => { if (ttEl && ttEl.style.display === 'block') posTT(e); });
document.addEventListener('mouseover', e => {
  if (isTouchDevice()) return;
  const t = e.target.closest('[data-tt-title]');
  if (t) showTT(e, t.dataset.ttTitle, t.dataset.ttSub || '', t.dataset.ttBody || '', t.dataset.ttFlv || '');
});
document.addEventListener('mouseout', e => { if (e.target.closest('[data-tt-title]')) hideTT(); });
document.addEventListener('click', e => {
  if (!isTouchDevice()) return;
  if (e.target.closest('#touch-inspector')) { hideTouchInspector(); return; }
  if (e.target.closest('.game-card, button, .bag-tile, .equip-slot, .arch-hotspot')) return;
  const t = e.target.closest('[data-tt-title]');
  if (t) showTouchInspector(t.dataset.ttTitle, t.dataset.ttSub || '', t.dataset.ttBody || '');
});

/* ============================================================================
   6. STATS, SECONDARY COMBAT STATS & GEAR-DRIVEN DECK BUILDER
   ============================================================================ */
function getStat(s) {
  let v = state.hero.baseStats[s] || 2;
  // Strict Slot-to-Role: ONLY Jewelry slots grant Main Stat bonuses
  JEWELRY_SLOTS.forEach(slot => {
    const id = state.hero.equip[slot];
    if (id && ITEMS[id]?.bonuses?.[s]) v += ITEMS[id].bonuses[s];
  });
  return Math.max(1, v);
}
function getEquipBonus(key) {
  let total = 0;
  Object.values(state.hero.equip).forEach(id => {
    if (id && ITEMS[id]?.bonuses?.[key]) total += ITEMS[id].bonuses[key];
  });
  return total;
}
function getForgeLevel(itemId) {
  return (itemId && state?.forgeUpgrades?.[itemId]) ? state.forgeUpgrades[itemId] : 0;
}
function getDef() {
  let d = getEquipBonus('def');
  if (state?.hero?.equip) {
    ['head', 'body', 'pants', 'boots', 'offHand'].forEach(sl => {
      const id = state.hero.equip[sl];
      if (id && getForgeLevel(id) > 0) d += getForgeLevel(id);
    });
  }
  return d;
}
function getGuardBonus() { return getEquipBonus('guardBonus'); }

function getAfflictionSum(prop) {
  if (!state?.afflictions?.length) return 0;
  return state.afflictions.reduce((sum, a) => sum + ((AFFLICTIONS[a.id]?.[prop]) || 0), 0);
}
function addAffliction(id, customRooms = null) {
  const def = AFFLICTIONS[id];
  if (!def || !state) return;
  state.afflictions = state.afflictions || [];
  const gregTrim = (state.activeCompanion === 'gregory' && state.companions?.gregory?.bonded) ? 1 : 0;
  const rooms = Math.max(1, (customRooms || def.rooms || 2) - gregTrim);
  const ex = state.afflictions.find(a => a.id === id);
  if (ex) ex.rooms = Math.max(ex.rooms, rooms);
  else state.afflictions.push({ id, rooms });
  showToast(`${def.icon} Afflicted: ${def.name} (${rooms} rooms)!`);
  updateHUD();
}
function clearAllAfflictions(silent = false, maxCount = 99) {
  if (!state?.afflictions?.length || maxCount <= 0) return 0;
  const before = state.afflictions.length;
  if (maxCount >= before) state.afflictions = [];
  else state.afflictions.splice(0, maxCount);
  const cured = before - state.afflictions.length;
  if (!silent && cured > 0) showToast(cured === before ? '✨ Cured all afflictions!' : `✨ Cured ${cured} affliction(s)!`);
  updateHUD();
  return cured;
}
function tickAfflictionsOnTravel() {
  if (!state?.afflictions?.length) return;
  const walkDmg = getAfflictionSum('walkDmg');
  if (walkDmg > 0) {
    damageHero(walkDmg);
    showToast(`🩸 Torn Ankle bleeds as you walk (-${walkDmg} HP)!`);
  }
  state.afflictions = state.afflictions
    .map(a => ({ ...a, rooms: a.rooms - 1 }))
    .filter(a => a.rooms > 0);
  updateHUD();
}
function hasJewelrySynergy(synKey) {
  if (!state?.hero?.equip) return false;
  return JEWELRY_SLOTS.some(sl => {
    const id = state.hero.equip[sl];
    return id && ITEMS[id]?.synergy === synKey;
  });
}
function getStartingSidesteps() {
  if (!state?.hero) return 0;
  let n = 0;
  if (state.hero.classId === 'rogue') n += 1;
  if (getStat('dex') >= 4) n += 1;
  return n;
}
function hasPerk(perkId) {
  return !!(state?.hero?.perks && state.hero.perks.includes(perkId));
}
function getCritMult() {
  return state?.hero?.raceId === 'elf' ? 1.75 : 1.5;
}
function getDiffCfg() {
  const k = state?.difficulty || 'standard';
  return (typeof DIFFICULTY_CONFIG !== 'undefined' && DIFFICULTY_CONFIG[k])
    ? DIFFICULTY_CONFIG[k]
    : { id: 'standard', label: 'Easy', maxStrikes: 3, baseMaxSat: 11, dcBump: 0, highDcBump: 0, strainMult: 2, lvlHealPct: 0.60, campCureCount: 99, campHealMult: 1.0, enemyDmgBonus: 0, vendorMult: 1.0, trapSecBump: 0 };
}

function hasExpeditionPack() {
  if (!state?.hero?.equip) return false;
  return Object.values(state.hero.equip).some(id => id && ITEMS[id]?.packPassive);
}

function getMaxSatiety() {
  const cfg = getDiffCfg();
  const ch = state?.chapter || 1;
  const gearMaxSat = typeof getEquipBonus === 'function' ? getEquipBonus('maxSat') : 0;
  return Math.max(4, cfg.baseMaxSat - (ch - 1) + gearMaxSat);
}

function getHungerState() {
  const ch = state?.chapter || 1;
  const maxSat = getMaxSatiety();
  const sat = Math.max(0, Math.min(maxSat, state?.satiety ?? maxSat));
  const hollowMax = Math.min(maxSat, 2 + ch);
  const wellFedMin = Math.max(1, maxSat - 2);
  const isHollow = sat >= 1 && sat <= hollowMax;
  const isWellFed = sat >= wellFedMin && sat <= maxSat;
  const isSweetSpot = isHollow && isWellFed;
  const hasOverlap = hollowMax >= wellFedMin;
  const wellFedBlock = 1 + ch;
  const hollowPierce = ch;
  const brittleDmg = (isHollow && !isWellFed) ? (ch >= 3 ? 2 : 1) : 0;
  return { sat, maxSat, hollowMax, wellFedMin, isHollow, isWellFed, isSweetSpot, hasOverlap, wellFedBlock, hollowPierce, brittleDmg };
}

function getHollowBonus() {
  const hs = getHungerState();
  return hs.isHollow ? hs.hollowPierce : 0;
}

function showChapterHungerShift(newCh, atmosLine) {
  const hs = getHungerState();
  const sweetTxt = hs.hasOverlap
    ? `✨ Sweet Spot Unlocked at Satiety <strong>${hs.wellFedMin}${hs.wellFedMin === hs.hollowMax ? '' : '–' + hs.hollowMax}</strong> (Both bonuses active &amp; Brittle canceled!)`
    : `Hollow (1–${hs.hollowMax}) and Well-Fed (${hs.wellFedMin}–${hs.maxSat}) are drawing closer...`;
  openModalQueued(`CHAPTER ${newCh} • THE VAULTS TIGHTEN`, [], `
    <p style="font-style:italic; color:var(--moss); border-left:3px solid var(--moss); padding-left:9px; margin-bottom:10px;">"${atmosLine}"</p>
    <div class="panel-2" style="padding:10px 12px; display:flex; flex-direction:column; gap:6px;">
      <div><strong>Max Satiety:</strong> <span style="color:var(--gold);">${hs.maxSat}</span> (-1 from deeper descent)</div>
      <div><strong>🍖 Well-Fed (${hs.wellFedMin}–${hs.maxSat}):</strong> +${hs.wellFedBlock} Block at the start of every turn.</div>
      <div><strong>🦴 Hollow (1–${hs.hollowMax}):</strong> +${hs.hollowPierce} Piercing dmg (Brittle: +${newCh >= 3 ? 2 : 1} dmg taken unless Sweet Spot).</div>
      <div style="color:var(--gold); margin-top:4px;">${sweetTxt}</div>
    </div>
    <div style="text-align:right; margin-top:10px;"><button class="btn btn-gold" onclick="closeModal()">Descend →</button></div>
  `);
}
function getDistrictProgress(chOverride = null) {
  if (typeof getDistrictMap !== 'function' || typeof EVENTS === 'undefined' || !state) return {};
  const dMap = getDistrictMap(chOverride);
  const visits = state.eventVisits || {};
  const deadLegacyIds = new Set(['pipe_heist', 'paperwork', 'filing_sluice', 'reliquary']);
  const out = {};
  Object.keys(dMap).forEach(dId => {
    const evs = EVENTS.filter(e =>
      e.id !== 'auditor_boss' && e.id !== 'class_discovery' &&
      !deadLegacyIds.has(e.id) &&
      e.districts?.includes(dId)
    );
    let seen = evs.filter(e => (visits[e.id] || 0) > 0).length;
    let total = evs.length;

    if (typeof CHAIN_DEFS !== 'undefined') {
      Object.values(CHAIN_DEFS).forEach(cdDef => {
        if (cdDef.district !== dId) return;
        const cState = state.chainData?.[cdDef.id];
        if (cdDef.kind === 'main' || cdDef.kind === 'side') {
          total += 1;
          if (cState?.started || cState?.completed) seen += 1;
        } else if (cdDef.kind === 'reactive' && (cState?.started || cState?.completed)) {
          total += 1;
          seen += 1;
        }
      });
    }

    total = Math.max(1, total);
    out[dId] = { seen, total, pct: Math.min(100, Math.round((seen / total) * 100)) };
  });
  return out;
}

/* ==================== M8.7.2 STORY-FIRST RELAY, SIDEQUESTS & EVIDENCE ENGINE ==================== */
function upsertQuest(id, title, desc, kind = 'side', done = false) {
  if (!state) return;
  state.quests = state.quests || [];
  const ex = state.quests.find(q => q.id === id);
  if (ex) {
    ex.title = title;
    ex.desc = desc;
    ex.kind = kind || ex.kind || 'side';
    if (done) ex.done = true;
  } else {
    state.quests.push({ id, title, desc, kind, done });
    if (kind === 'side') showToast(`📜 New Sidequest: ${title}`);
  }
}

function completeQuest(id, doneDesc = null) {
  if (!state?.quests) return;
  const q = state.quests.find(x => x.id === id);
  if (q && !q.done) {
    q.done = true;
    if (doneDesc) q.desc = doneDesc;
    showToast(`✅ Quest Complete: ${q.title}!`);
  }
}

function isDistrictUnlocked(distId) {
  if (distId === 'sluices') return true;
  return !!(state?.unlockedDistricts && state.unlockedDistricts.includes(distId));
}

function getMainQuestStatus() {
  if (!state) return { stage: 0, pill: '📜 The Way Down', title: 'The Way Down', body: '', targetDistrict: 'cellblocks', gateOpen: false };
  const f = state.flags || {};
  if ((state.chapter || 1) >= 2) {
    const cw = (f.ch2_cw_square ? 1 : 0) + (f.ch2_cw_foundry ? 1 : 0);
    if (cw >= 2) {
      return {
        stage: 6, pill: '⚙ Aqueduct Lift Ready!', title: 'The Grand Aqueduct Lift',
        body: 'Both Brass Counterweights are recovered! Visit the Grand Aqueduct Lift in The Brass Foundry to prepare for Chapter III: The Starvation Ring.',
        targetDistrict: 'foundry', gateOpen: true
      };
    }
    return {
      stage: 5,
      pill: isDistrictUnlocked('foundry') ? `⚙ Ch. II Counterweights (${cw}/2)` : '🪧 Cross → Brass Foundry',
      title: `The Buried Streets (${cw}/2 Counterweights)`,
      body: 'Gort & Magister Pindle say the Grand Aqueduct Lift down to The Starvation Ring needs 2 Brass Counterweights — one from The Sunken Square, one from The Brass Foundry.',
      targetDistrict: f.ch2_cw_square ? 'foundry' : 'square', gateOpen: false
    };
  }
  if (f.ch1_cleared) {
    return {
      stage: 4, pill: '⬇ Descend to Ch. II!', title: 'Descend to The Buried Streets',
      body: 'The Blind Warden\'s Gate stands unsealed! Take the humming stairs at any crossroads to descend into Chapter II: The Buried Streets.',
      targetDistrict: null, gateOpen: true
    };
  }
  if (f.has_brass_seal && f.has_singing_chime) {
    return {
      stage: 3, pill: '⚔ Warden\'s Gate Ready!', title: 'Confront The Blind Warden',
      body: 'You hold both Gregory\'s Warden\'s Brass Seal and Singing Chime! Step through The Blind Warden\'s Gate at any crossroads (or gather optional Evidence for boss leverage).',
      targetDistrict: null, gateOpen: true
    };
  }
  if (f.has_singing_chime && !f.has_brass_seal) {
    return {
      stage: 2,
      pill: isDistrictUnlocked('cellblocks') ? '🔑 Cellblocks: Sealed Vault' : '🪧 Cross → Cellblocks',
      title: 'Retrieve the Confiscated Brass Seal',
      body: isDistrictUnlocked('cellblocks')
        ? 'You already hold Gregory\'s Singing Chime! Complete The Confiscated Seal chain in The Old Cellblocks to reclaim his Brass Seal.'
        : 'You stumbled onto Brother Gregory early and got his Singing Chime! Brave The Iron Sluice-Gate border crossing into The Old Cellblocks to reclaim his Brass Seal.',
      targetDistrict: 'cellblocks', gateOpen: false
    };
  }
  if (f.has_brass_seal && !f.has_singing_chime) {
    return {
      stage: 2,
      pill: isDistrictUnlocked('crypts') ? '📜 Crypts: Find Gregory' : '🪧 Cross → Crypts',
      title: 'Find Brother Gregory in The Sunken Crypts',
      body: isDistrictUnlocked('crypts')
        ? 'You recovered the Warden\'s Brass Seal! Find Brother Gregory in The Sunken Crypts to complete The Barrel Monk\'s Chime.'
        : 'You recovered the Warden\'s Brass Seal! Brave The Singing Culvert border crossing into The Sunken Crypts to find Brother Gregory.',
      targetDistrict: 'crypts', gateOpen: false
    };
  }
  if (isDistrictUnlocked('cellblocks')) {
    return {
      stage: 1, pill: '📜 Cellblocks: Track Gregory', title: 'Track Gregory at The Gatekeeper\'s Toll',
      body: 'You crossed into The Old Cellblocks! Follow The Confiscated Seal chain starting at The Gatekeeper\'s Toll to recover Gregory\'s Brass Seal.',
      targetDistrict: 'cellblocks', gateOpen: false
    };
  }
  return {
    stage: 0, pill: '🪧 Cross → Cellblocks', title: 'Cross The Iron Sluice-Gate to Cellblocks',
    body: 'Old Mags says Brother Gregory marched into The Old Cellblocks with a brass seal and a pickle barrel. Look for the Iron Sluice-Gate signpost in Kitchen Sluices to cross the border!',
    targetDistrict: 'cellblocks', gateOpen: false
  };
}

function syncMainQuestEntry() {
  if (!state) return;
  const qs = getMainQuestStatus();
  upsertQuest('main', `Main: ${qs.title}`, qs.body, 'main', qs.stage >= 4);
}

function getWardenEvidence() {
  const disc = state?.discoveredLeads || [];
  const has = ids => ids.some(id => disc.includes(id));
  return {
    kitchen: has(['lead_larder', 'lead_dumbwaiter']),
    cellblocks: has(['lead_form42b', 'lead_seal', 'lead_cell_tally']),
    crypts: has(['lead_root', 'lead_incense_manifest', 'lead_rubbing', 'lead_weast_chime'])
  };
}
function isRingItem(it) {
  return !!it && (it.slot === 'ring' || it.slot === 'ring1' || it.slot === 'ring2');
}
function isHandItem(it) {
  return !!it && (it.slot === 'mainHand' || it.slot === 'offHand');
}
function canFitInSlot(itemId, tgtSlot) {
  const it = ITEMS[itemId];
  if (!it) return false;
  if (isRingItem(it)) return tgtSlot === 'ring1' || tgtSlot === 'ring2';
  if (it.light) return tgtSlot === 'mainHand' || tgtSlot === 'offHand';
  return it.slot === tgtSlot;
}
function getMerchantDiscount(isBlackMarket = false) {
  const bardBonus = state?.hero?.classId === 'bard' ? 10 : 0;
  const haggleBonus = (isBlackMarket && state?.flags?.fence_haggled) ? 8 : 0;
  return Math.min(45, getStat('cha') * 2 + bardBonus + haggleBonus);
}
function getRoomIntel(ev) {
  const secrecy = ev.secrecy || 3;
  const visits = state.eventVisits[ev.id] || 0;
  const familiarity = Math.min(3, Math.floor(visits / 2));
  const effWis = Math.max(1, getStat('wis') + (state.trueSight > 0 ? 4 : 0) + familiarity - getAfflictionSum('sensePen'));
  const margin = effWis - secrecy;
  const tier = margin >= 4 ? 3 : (margin >= 2 ? 2 : (margin >= 0 ? 1 : 0));
  return { secrecy, effWis, margin, tier, visits };
}
function getTrapSense() {
  let bonus = 0;
  if (state.hero.classId === 'rogue') bonus += 2;
  if (state.hero.raceId === 'elf') bonus += 1;
  if (state.trueSight > 0) bonus += 4;
  if (state.activeCompanion === 'ted' && state.companions?.ted?.bonded) bonus += 1;
  return getStat('wis') + bonus;
}
function canSpotTrap(trap) {
  if (!trap) return false;
  return getTrapSense() >= ((trap.secrecy || 3) + getDiffCfg().trapSecBump);
}
function isMossIdentified(mossId) {
  const m = MOSSES[mossId];
  if (!m) return false;
  if (state.knownMosses.includes(mossId)) return true;
  return (getStat('wis') + (state.trueSight > 0 ? 4 : 0)) >= (m.rarity || 3);
}
function getEnemyIntentIntel(e) {
  const cunning = e.cunning || 3;
  const seen = state.enemyEncounters[e.tKey] || 1;
  const familiarity = Math.min(2, Math.floor(Math.max(0, seen - 1) / 2));
  const bardBonus = state.hero.classId === 'bard' ? 2 : 0;
  const effCha = Math.max(1, getStat('cha') + bardBonus + familiarity - getAfflictionSum('sensePen'));
  const margin = effCha - cunning;
  const tier = margin >= 4 ? 3 : (margin >= 2 ? 2 : (margin >= 0 ? 1 : 0));
  return { cunning, effCha, margin, tier, seen };
}
function wisTierLabel(w) { return `Aura ≤ Secrecy ${w} • Exact ≤ ${Math.max(0, w - 2)}`; }
function chaTierLabel(c) {
  const eff = c + (state?.hero?.classId === 'bard' ? 2 : 0);
  return `Type ≤ Cunning ${eff} • Exact ≤ ${Math.max(0, eff - 2)}`;
}

function canEquip(id) {
  const it = ITEMS[id]; if (!it?.req) return { ok: true };
  if (it.req.level && state.hero.level < it.req.level) return { ok: false, reason: `Lv ${it.req.level}` };
  for (const s of ['str','dex','wis','cha']) if (it.req[s] && getStat(s) < it.req[s]) return { ok: false, reason: `${s.toUpperCase()} ${it.req[s]}` };
  return { ok: true };
}

function getSlotCards(slot) {
  const eq = state.hero.equip;
  const mh = eq.mainHand ? ITEMS[eq.mainHand] : null;
  if (slot === 'offHand' && mh?.twoHanded) return [];
  const itemId = eq[slot];
  if (itemId && ITEMS[itemId]?.cards?.length) {
    const flv = getForgeLevel(itemId);
    const fTag = flv > 0 ? ` +${flv}` : '';
    return ITEMS[itemId].cards.map((c, i) => {
      const upgraded = { ...c };
      if (flv > 0) {
        if (upgraded.dmg) upgraded.dmg += flv * 2;
        if (upgraded.block) upgraded.block += flv * 2;
        if (upgraded.pills) upgraded.pills = [...upgraded.pills, `⚒+${flv}`];
      }
      return {
        ...upgraded,
        name: c.name + fTag,
        uid: `${slot}_${i}`,
        sourceSlot: slot,
        sourceName: ITEMS[itemId].name + fTag,
        sourceItemId: itemId,
        isBare: false
      };
    });
  }
  return (BARE_SLOT_CARDS[slot] || []).map((c, i) => ({
    ...c,
    uid: `bare_${slot}_${i}`,
    sourceSlot: slot,
    sourceName: 'Bare',
    sourceItemId: null,
    isBare: true
  }));
}

function buildDeck() {
  const d = [];
  DECK_SLOTS.forEach(slot => {
    d.push(...getSlotCards(slot));
  });
  if (state.activeCompanion && state.companions[state.activeCompanion]?.bonded) {
    const cd = COMPANIONS[state.activeCompanion];
    const up = !!state.companions[state.activeCompanion].gear && cd.upgradedCard;
    d.push({
      ...(up ? cd.upgradedCard : cd.card),
      uid: 'comp_0',
      sourceSlot: 'compGear',
      sourceName: cd.name,
      sourceItemId: state.companions[state.activeCompanion].gear || null,
      isBare: false
    });
  }
  return d;
}

function getDeckSummary(deck = buildDeck()) {
  const count = deck.length;
  const avgAp = count ? (deck.reduce((s, c) => s + (c.ap || 1), 0) / count).toFixed(1) : '0.0';
  let melee = 0, ranged = 0, aoe = 0, defense = 0, bare = 0;
  deck.forEach(c => {
    if (c.bar === 'melee') melee++;
    else if (c.bar === 'ranged') ranged++;
    else if (c.bar === 'aoe') aoe++;
    else defense++;
    if (c.isBare) bare++;
  });
  return { count, avgAp, melee, ranged, aoe, defense, bare };
}

function annotateCards(cards, slot, name, isBare = false, itemId = null) {
  return (cards || []).map((c, i) => ({
    ...c,
    uid: c.uid || `prev_${slot}_${i}`,
    sourceSlot: c.sourceSlot || slot,
    sourceName: c.sourceName || name,
    sourceItemId: itemId,
    isBare
  }));
}

function getEquipCardDiff(itemId, forcedSlot = null) {
  const it = ITEMS[itemId];
  if (!it) return null;
  if (isRingItem(it) || it.slot === 'amulet' || it.slot === 'belt' || it.slot === 'consumable') return null;

  if (it.slot === 'compGear') {
    const cd = COMPANIONS[it.forComp];
    if (!cd || !cd.upgradedCard) return null;
    const compActive = state.activeCompanion === it.forComp && state.companions[it.forComp]?.bonded;
    const replaces = compActive ? [{ ...cd.card, uid: 'comp_0', sourceSlot: 'compGear', sourceName: cd.name, isBare: false }] : [];
    const adds = [{ ...cd.upgradedCard, uid: 'prev_comp_0', sourceSlot: 'compGear', sourceName: cd.name, isBare: false }];
    return { replaces, adds, note: `Upgrades ${cd.name}'s signature card.` };
  }

  const tgtSlot = forcedSlot || it.slot;
  const eq = state.hero.equip;
  const curMh = eq.mainHand ? ITEMS[eq.mainHand] : null;
  let replaces = [];
  let adds = annotateCards(it.cards, tgtSlot, it.name, false, itemId);
  let note = '';

  if (it.twoHanded) {
    replaces = [...getSlotCards('mainHand'), ...getSlotCards('offHand')];
    note = eq.offHand
      ? `2-Handed: moves ${ITEMS[eq.offHand].name} to Bag and replaces both hand slots with 3 heavy cards.`
      : `2-Handed: occupies both Main & Off-Hand (replaces 4 hand cards with 3 stronger cards).`;
  } else if (tgtSlot === 'offHand' && curMh?.twoHanded) {
    replaces = [...getSlotCards('mainHand')];
    adds = [
      ...annotateCards(BARE_SLOT_CARDS.mainHand, 'mainHand', 'Bare', true),
      ...annotateCards(it.cards, 'offHand', it.name, false, itemId)
    ];
    note = `Unequips 2-Handed ${curMh.name} back to Bag (Main Hand reverts to Bare until re-equipped).`;
  } else {
    replaces = getSlotCards(tgtSlot);
    if (tgtSlot === 'mainHand' && curMh?.twoHanded) {
      adds = [
        ...annotateCards(it.cards, 'mainHand', it.name, false, itemId),
        ...annotateCards(BARE_SLOT_CARDS.offHand, 'offHand', 'Bare', true)
      ];
      note = `Replaces 2H ${curMh.name} (frees Off-Hand slot).`;
    }
  }
  return { replaces, adds, note };
}

function formatBonusesShort(bonuses) {
  if (!bonuses) return '';
  const map = { str: 'STR', dex: 'DEX', wis: 'WIS', cha: 'CHA', def: 'Def', guardBonus: ' Guard' };
  return Object.entries(bonuses).map(([k, v]) => {
    const sign = v > 0 ? '+' : '';
    if (k === 'dodge' || k === 'crit') return `${sign}${v}${map[k]}`;
    return `${sign}${v} ${map[k] || k}`;
  }).join(' • ');
}

/* ============================================================================
   11. HEALTH, MOSS, LEVEL-UP MODAL (WITH FULL STATS & DERIVED PREVIEWS)
   ============================================================================ */
function healHero(hp, mn) { state.hero.hp = Math.min(state.hero.maxHp, state.hero.hp + hp); state.hero.mn = Math.min(state.hero.maxMn, state.hero.mn + mn); updateHUD(); }
function damageHero(amt) { state.hero.hp = Math.max(0, state.hero.hp - amt); updateHUD(); }
function consumeMoss(id) {
  if (!state.mossBag[id]) return;
  const wasKnown = isMossIdentified(id);
  state.mossBag[id]--; AudioEngine.sfx.moss(); discoverMoss(id);
  const m = MOSSES[id], hm = state.hero.raceId === 'human' ? 1.3 : 1;

  if (m.satiety) state.satiety = Math.min(getMaxSatiety(), state.satiety + m.satiety);
  if (m.hp) healHero(Math.round((m.hp + Math.floor(getStat('str')/2)*2) * hm), 0);
  if (m.mn) healHero(0, Math.round((m.mn + Math.floor(getStat('wis')/2)*2) * hm));

  const pctCost = (m.hpPctCost || 0) + (!wasKnown && m.blindExtraHpPct ? m.blindExtraHpPct : 0);
  if (pctCost > 0) damageHero(Math.max(2, Math.round(state.hero.maxHp * pctCost)));
  if (m.rawHpCost) damageHero(m.rawHpCost);
  if (!wasKnown && m.blindHpCost) damageHero(m.blindHpCost);
  if (!wasKnown && m.blindMnCost) state.hero.mn = Math.max(0, state.hero.mn - m.blindMnCost);

  if (m.slowHunger) state.slowHunger += m.slowHunger;
  if (m.trueSight) state.trueSight += m.trueSight;
  if (m.hallucinate) state.hallucinate += m.hallucinate;

  let badToast = '';
  if (m.alwaysAffliction) {
    AudioEngine.sfx.thud();
    addAffliction(m.alwaysAffliction);
    badToast = `☠ Toxic ${m.name}! (-${(m.rawHpCost || 0) + (!wasKnown ? (m.blindHpCost || 0) : 0)} HP & Spore-Sick!)`;
  } else if (!wasKnown && m.blindAffliction) {
    AudioEngine.sfx.drain();
    addAffliction(m.blindAffliction);
    badToast = `🤢 Ate unidentified ${m.name} raw — ${AFFLICTIONS[m.blindAffliction].name}!`;
  }

  showToast(badToast || `Ate ${m.name}!`);
  updateHUD();
  if (typeof Reactions !== 'undefined') {
    if (id === 'neon') Reactions.trigger('moss_neon_first');
    else Reactions.checkSatiety(true);
  }
  if (state.hero.hp <= 0 && !state.combat) {
    triggerStrike(`Poisoned by ${m.name}!`);
  }
}
function xpForNext(lv) { return lv === 1 ? 100 : (lv === 2 ? 220 : (lv === 3 ? 380 : 600)); }
function gainXP(amt) {
  state.hero.xp += amt;
  let gainedLevels = 0;
  while (state.hero.xp >= xpForNext(state.hero.level)) {
    state.hero.xp -= xpForNext(state.hero.level);
    state.hero.level++;
    gainedLevels++;
    const cls = CLASSES[state.hero.classId];
    state.hero.maxHp += cls.hpPerLvl; state.hero.maxMn += cls.mnPerLvl;
    const pct = getDiffCfg().lvlHealPct || 0.6;
    state.hero.hp = Math.min(state.hero.maxHp, state.hero.hp + Math.max(3, Math.round(state.hero.maxHp * pct)));
    state.hero.mn = Math.min(state.hero.maxMn, state.hero.mn + Math.max(3, Math.round(state.hero.maxMn * pct)));
  }
  if (gainedLevels > 0) {
    state.hero.pendingStatPts = (state.hero.pendingStatPts || 0) + gainedLevels * 2;
    AudioEngine.sfx.victory();
    openLevelUp(state.hero.pendingStatPts, false);
  }
  updateHUD();
}
function openLevelUp(pts, replaceOpen = false) {
  const rem = typeof state?.hero?.pendingStatPts === 'number' ? state.hero.pendingStatPts : pts;
  if (rem <= 0) { if (replaceOpen) closeModal(); return; }
  const renderNow = () => {
    const livePts = state?.hero?.pendingStatPts || 0;
    if (livePts <= 0) { closeModal(); return; }
    const s = { str: getStat('str'), dex: getStat('dex'), wis: getStat('wis'), cha: getStat('cha') };
    const derived = [
      `HP Moss/Rest Bonus: +${Math.floor(s.str/2)*2} HP • Guard: +${Math.floor(s.str/2)} Blk`,
      `Starting 💨 Sidesteps: ${getStartingSidesteps()} (DEX 4+ grants +1)`,
      `WIS Pathway Tier: ${wisTierLabel(s.wis)}`,
      `CHA Intent Read: ${chaTierLabel(s.cha)}`,
      `Earned Spatial Crit: ${getCritMult()}× (Vault-Swap / Challenged / Break)`
    ];
    openModal(`LEVEL UP! (Lv ${state.hero.level})`, [], `
      <p style="margin-bottom:10px; color:var(--moss);">Allocate <strong>${livePts}</strong> Stat Point(s) (Deterministic — every point unlocks exact thresholds!):</p>
      <div class="lvl-grid">
        <div style="display:flex; flex-direction:column; gap:7px;">
          ${['str','dex','wis','cha'].map(k => `
            <div class="lvl-stat-card" data-tt-title="${STAT_META[k].name}" data-tt-body="${STAT_META[k].desc}">
              <span style="display:inline-flex; align-items:center; gap:6px; font-weight:700;">${statIcon(k, 16)} ${k.toUpperCase()}: <strong style="color:var(--gold); font-size:14px;">${s[k]}</strong></span>
              <button class="btn btn-sm btn-gold" onclick="allocStat('${k}')">+1 ${k.toUpperCase()}</button>
            </div>
          `).join('')}
        </div>
        <div class="panel-2" style="padding:10px 12px; display:flex; flex-direction:column; gap:6px;">
          <h4 class="display" style="color:var(--gold); font-size:12.5px; border-bottom:1px solid var(--border); padding-bottom:4px;">LIVE DERIVED BONUSES</h4>
          ${derived.map(d => `<div style="font-size:12.5px; color:var(--text);">• ${d}</div>`).join('')}
        </div>
      </div>
    `);
  };
  if (replaceOpen) { renderNow(); return; }
  openModalQueued(`LEVEL UP! (Lv ${state.hero.level})`, [], '', { key: 'level_up', onShow: renderNow });
}
function openPerkChoice(lv, replaceOpen = false) {
  const opts = (typeof MILESTONE_PERKS !== 'undefined' && MILESTONE_PERKS[lv]) ? MILESTONE_PERKS[lv] : null;
  if (!opts) { closeModal(); return; }
  const html = `
    <p style="margin-bottom:10px; color:var(--moss);">Choose <strong>1 permanent build-defining perk</strong>:</p>
    <div class="opt-grid-2">
      ${opts.map(p => `
        <div class="opt-card perk-pick-card" onclick="pickMilestonePerk('${p.id}')">
          <h4 style="color:var(--gold); margin-bottom:4px;">${p.name}</h4>
          <p style="font-size:12.5px; color:var(--text);">${p.desc}</p>
        </div>
      `).join('')}
    </div>
  `;
  if (replaceOpen) { openModal(`MILESTONE PERK (LEVEL ${lv})`, [], html); return; }
  openModalQueued(`MILESTONE PERK (LEVEL ${lv})`, [], html, { key: `perk_${lv}` });
}
window.pickMilestonePerk = (perkId) => {
  state.hero.perks = state.hero.perks || [];
  if (state.hero.perks.includes(perkId)) { closeModal(); return; }
  state.hero.perks.push(perkId);
  if (perkId === 'deep_reserves') {
    state.hero.maxMn += 4;
    state.hero.mn = Math.min(state.hero.maxMn, state.hero.mn + 4);
  }
  AudioEngine.sfx.victory();
  updateHUD();
  closeModal();
  const allP = Object.values(MILESTONE_PERKS || {}).flat();
  const pDef = allP.find(x => x.id === perkId);
  showToast(`★ Unlocked Perk: ${pDef ? pDef.name : perkId}!`);
};
window.allocStat = (s) => {
  if (!state?.hero || (state.hero.pendingStatPts || 0) <= 0) { closeModal(); return; }
  AudioEngine.sfx.click();
  state.hero.baseStats[s]++;
  state.hero.pendingStatPts = Math.max(0, (state.hero.pendingStatPts || 1) - 1);
  updateHUD();
  if (state.hero.pendingStatPts > 0) {
    openLevelUp(state.hero.pendingStatPts, true);
  } else {
    const lv = state.hero.level;
    const neededPerkLv = (lv >= 3 && !(state.hero.perks || []).some(p => ['momentum_stride','deep_reserves'].includes(p))) ? 3
      : ((lv >= 5 && !(state.hero.perks || []).some(p => ['impact_master','quiet_resolve'].includes(p))) ? 5 : null);
    if (neededPerkLv) openPerkChoice(neededPerkLv, true);
    else { closeModal(); showToast('Stats updated!'); }
  }
};

function triggerStrike(reason) {
  setDockMode('explore');
  if (state) state.activeChain = null;
  state.strikes++;
  if (state.strikes >= state.maxStrikes) {
    if (state.difficulty !== 'standard') {
      localStorage.removeItem(SAVE_KEY);
      openModal('IRONMAN TERMINATED', [], `<p style="color:var(--crimson); margin-bottom:10px;">${reason}</p><button class="btn btn-crimson" onclick="closeModal(); switchScreen('title');">Title Screen</button>`);
      state = null; return;
    }
    state.strikes = 0; state.leads = 0; state.discoveredLeads = []; state.satiety = getMaxSatiety(); state.hero.hp = state.hero.maxHp; state.hero.mn = state.hero.maxMn;
    openModal('STRIKE 3 — CHAPTER RESET', [], `<p style="color:var(--crimson); margin-bottom:10px;">${reason}</p><button class="btn btn-gold" onclick="closeModal(); EVENTS.find(e=>e.id==='sanctuary').run();">Wake at Exiles' Camp</button>`);
    return;
  }
  const lost = Math.floor(state.scraps / 2); state.scraps -= lost;
  state.hero.hp = Math.round(state.hero.maxHp * 0.7); state.hero.mn = Math.round(state.hero.maxMn * 0.7); state.satiety = Math.max(5, state.satiety); state.afflictions = [];
  openModal(`STRIKE ${state.strikes}/${state.maxStrikes}`, [], `<p style="color:var(--crimson); margin-bottom:8px;">${reason}</p><p style="margin-bottom:10px;">Lost ${lost} unbanked Scraps.</p><button class="btn btn-moss" onclick="closeModal(); EVENTS.find(e=>e.id==='sanctuary').run();">Recover at Exiles' Camp</button>`);
}

function setMobileCombatTab(tab) {
  mobileCombatTab = tab;
  const dock = document.getElementById('bottom-dock');
  if (dock) dock.dataset.mobileTab = tab;
  document.querySelectorAll('.m-tab-btn').forEach(b => b.classList.toggle('active', b.dataset.ctab === tab));
}

function setDockMode(mode) {
  const isC = mode === 'combat';
  if (typeof clearCombatOverlays === 'function') clearCombatOverlays();
  if (isC && typeof DialogueEngine !== 'undefined') DialogueEngine.clear();
  if (isC && typeof SceneEngine !== 'undefined') SceneEngine.clear();
  if (isC && typeof hideLootShowcase === 'function') hideLootShowcase();
  const dock = document.getElementById('bottom-dock');
  dock.className = `bottom-dock ${isC ? 'mode-combat' : 'mode-explore'}`;
  const mTabs = document.getElementById('mobile-combat-tabs');
  if (mTabs) mTabs.classList.toggle('visible', isC);
  if (isC) setMobileCombatTab('hand');
  document.getElementById('combat-arena').classList.toggle('active', isC);
  document.getElementById('explore-hero-badge').style.display = isC ? 'none' : 'flex';
  ['dock-exp-left','dock-exp-right'].forEach(id => document.getElementById(id).style.display = isC ? 'none' : 'flex');
  ['dock-c-anchors','dock-c-belt','dock-c-hand','dock-c-feed'].forEach(id => document.getElementById(id).style.display = isC ? 'flex' : 'none');
}

function updateHUD() {
  if (!state) return;
  const h = state.hero, totMoss = Object.values(state.mossBag).reduce((s, v) => s + v, 0);
  const mq = getMainQuestStatus();
  const chLbl = document.getElementById('hud-chapter-lbl');
  if (chLbl) chLbl.textContent = (state.chapter || 1) >= 2 ? 'Ch. II: The Buried Streets' : "Ch. I: The King's Pit";
  const hl = document.getElementById('hud-leads');
  if (hl) {
    hl.textContent = mq.pill;
    hl.style.color = mq.gateOpen ? 'var(--emerald)' : 'var(--gold)';
    hl.dataset.ttTitle = mq.title;
    hl.dataset.ttBody = `${mq.body} (Click to open Journal)`;
  }
  document.getElementById('hud-hp-fill').style.width = `${(h.hp/h.maxHp)*100}%`;
  document.getElementById('hud-hp-val').textContent = `${h.hp}/${h.maxHp}`;
  document.getElementById('hud-mn-fill').style.width = `${(h.mn/h.maxMn)*100}%`;
  document.getElementById('hud-mn-val').textContent = `${h.mn}/${h.maxMn}`;
  const hs = getHungerState();
  state.satiety = hs.sat;
  document.getElementById('hud-sat-fill').style.width = `${(hs.sat / hs.maxSat) * 100}%`;
  document.getElementById('hud-sat-val').textContent = `${hs.sat}/${hs.maxSat}`;
  const hAura = document.getElementById('hud-sat-hollow-aura');
  const fAura = document.getElementById('hud-sat-fed-aura');
  const sAura = document.getElementById('hud-sat-sweet-aura');
  const ticksEl = document.getElementById('hud-sat-ticks');
  const satWrap = document.getElementById('hud-sat-wrap');
  const satIco = document.getElementById('hud-sat-ico');
  if (hAura) {
    hAura.style.left = '0%';
    hAura.style.width = `${(hs.hollowMax / hs.maxSat) * 100}%`;
    hAura.classList.toggle('aura-active', hs.isHollow);
  }
  if (fAura) {
    const fStartPct = ((hs.wellFedMin - 1) / hs.maxSat) * 100;
    fAura.style.left = `${fStartPct}%`;
    fAura.style.width = `${100 - fStartPct}%`;
    fAura.classList.toggle('aura-active', hs.isWellFed);
  }
  if (sAura) {
    if (hs.hasOverlap) {
      const oL = ((hs.wellFedMin - 1) / hs.maxSat) * 100;
      const oR = (hs.hollowMax / hs.maxSat) * 100;
      sAura.style.display = 'block';
      sAura.style.left = `${oL}%`;
      sAura.style.width = `${Math.max(4, oR - oL)}%`;
      sAura.classList.toggle('aura-active', hs.isSweetSpot);
    } else {
      sAura.style.display = 'none';
    }
  }
  if (ticksEl && Number(ticksEl.dataset.max) !== hs.maxSat) {
    ticksEl.dataset.max = hs.maxSat;
    ticksEl.innerHTML = Array.from({ length: hs.maxSat - 1 }, (_, idx) => `<span style="left:${((idx + 1) / hs.maxSat) * 100}%"></span>`).join('');
  }
  if (satIco) satIco.textContent = hs.isSweetSpot ? '✨' : (hs.isHollow ? '🦴' : '🍖');
  const zTag = document.getElementById('hud-sat-zone-tag');
  if (zTag) {
    if (hs.isSweetSpot) { zTag.textContent = `✨ +${hs.wellFedBlock}B/+${hs.hollowPierce}P`; zTag.className = 'sat-zone-tag sweet'; }
    else if (hs.isWellFed) { zTag.textContent = `FED +${hs.wellFedBlock}B`; zTag.className = 'sat-zone-tag fed'; }
    else if (hs.isHollow) { zTag.textContent = `HOLLOW +${hs.hollowPierce}P`; zTag.className = 'sat-zone-tag hollow'; }
    else { zTag.textContent = 'NEUTRAL'; zTag.className = 'sat-zone-tag'; }
  }
  if (satWrap) {
    const modeLbl = hs.isSweetSpot
      ? `✨ SWEET SPOT! (+${hs.wellFedBlock} Blk/T & +${hs.hollowPierce} Pierce, Brittle Canceled!)`
      : (hs.isWellFed ? `🍖 WELL-FED (+${hs.wellFedBlock} Block start of every turn)`
      : (hs.isHollow ? `🦴 HOLLOW (+${hs.hollowPierce} Piercing dmg, Brittle +${hs.brittleDmg} dmg taken)` : 'Neutral Hunger'));
    satWrap.dataset.ttTitle = `Satiety ${hs.sat}/${hs.maxSat} — ${modeLbl}`;
    satWrap.dataset.ttBody = `Left Aura (1–${hs.hollowMax}): Hollow (+${hs.hollowPierce} Pierce, +${state.chapter >= 3 ? 2 : 1} Brittle taken) • Right Aura (${hs.wellFedMin}–${hs.maxSat}): Well-Fed (+${hs.wellFedBlock} Block/turn)${hs.hasOverlap ? ` • ✨ Overlap (${hs.wellFedMin}–${hs.hollowMax}): Both bonuses, NO Brittle!` : ''}${state.slowHunger > 0 ? ` • 🛢 Slow-Hunger active (${state.slowHunger} rooms)!` : ''}`;
  }
  document.getElementById('hud-moss').textContent = `🌿 ${totMoss}`;
  document.getElementById('hud-scraps').textContent = `🪙 ${state.scraps}`;
  document.getElementById('hud-strikes').textContent = `☠ ${state.strikes}/${state.maxStrikes}`;
  const hudLvlEl = document.getElementById('hud-level'); if (hudLvlEl) hudLvlEl.textContent = `Lv ${h.level}`;

  const affHtml = (state.afflictions?.length)
    ? `<div class="buff-tray" style="margin-top:2px;">${state.afflictions.map(a => {
        const d = AFFLICTIONS[a.id]; if (!d) return '';
        return `<span class="buff-pill bad" data-tt-title="${d.icon} ${d.name} (${a.rooms} rooms)" data-tt-body="${d.desc} Rest at Exiles' Camp or visit The Weeping Shrine to cure.">${d.icon} ${d.name} (${a.rooms})</span>`;
      }).join('')}</div>`
    : '';
  const reqXp = xpForNext(h.level);
  const xpPct = Math.min(100, Math.round((h.xp / Math.max(1, reqXp)) * 100));
  document.getElementById('explore-hero-badge').innerHTML = `
    <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; flex-wrap:wrap;">
      <strong class="display" style="color:var(--gold); font-size:12px; cursor:help;" data-tt-title="${CLASSES[h.classId].name} (${RACES[h.raceId].name}) — Passives" data-tt-sub="Click ★ Passives to inspect" data-tt-body="${CLASSES[h.classId].abilityList.map(a => a.name + ': ' + a.desc).join(' | ')} | Race: ${RACES[h.raceId].perks.join(' • ')}">Lv ${h.level} ${CLASSES[h.classId].name} (${RACES[h.raceId].name})</strong>
      <button type="button" class="mini-passive-btn" onclick="openJournal('hero')" title="View Class &amp; Race Passive Abilities">★ Passives</button>
    </div>
    <div class="hero-xp-row" data-tt-title="Experience (Lv ${h.level})" data-tt-body="${h.xp} / ${reqXp} XP to Level ${h.level + 1} (+2 Stat Points).">
      <span class="hero-xp-lbl">XP</span>
      <div class="hero-xp-bar"><div style="width:${xpPct}%;"></div></div>
      <span class="hero-xp-val">${h.xp}/${reqXp}</span>
    </div>
    <div style="display:flex; gap:7px; font-size:11.5px; color:var(--text);">
      ${['str','dex','wis','cha'].map(k => `<span style="display:inline-flex; align-items:center; gap:3px; cursor:help;" data-tt-title="${STAT_META[k].name}" data-tt-body="${STAT_META[k].desc}">${statIcon(k, 13)}${getStat(k)}</span>`).join('')}
    </div>
    <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap;">
      ${(() => {
        const d = typeof getDistrictById === 'function' ? getDistrictById(state.currentDistrict) : null;
        if (!d) return '';
        const prog = getDistrictProgress()[d.id];
        const pTxt = prog ? ` ${prog.pct}%` : '';
        return `<span class="buff-pill" style="border-color:${d.accent}; color:${d.accent};" data-tt-title="${d.name} (${pTxt.trim()} Explored)" data-tt-body="${d.desc}">📍 ${d.shortName}${pTxt}</span>`;
      })()}
      ${(() => {
        const hs2 = getHungerState();
        if (hs2.isSweetSpot) return `<span class="buff-pill gold" data-tt-title="✨ Sweet Spot (Satiety ${hs2.sat}/${hs2.maxSat})" data-tt-body="+${hs2.wellFedBlock} Block/turn & +${hs2.hollowPierce} Piercing dmg (Brittle canceled!)">✨ SWEET SPOT</span>`;
        if (hs2.isWellFed) return `<span class="buff-pill good" data-tt-title="🍖 Well-Fed (${hs2.wellFedMin}–${hs2.maxSat})" data-tt-body="Gain +${hs2.wellFedBlock} Block at the start of every combat turn!">🍖 FED +${hs2.wellFedBlock}B/T</span>`;
        if (hs2.isHollow) return `<span class="buff-pill violet" data-tt-title="🦴 Hollow (1–${hs2.hollowMax})" data-tt-body="+${hs2.hollowPierce} Piercing dmg on attacks, but Brittle (+${hs2.brittleDmg} incoming dmg)!">🦴 HOLLOW +${hs2.hollowPierce}P/-${hs2.brittleDmg}</span>`;
        return '';
      })()}
      ${state.slowHunger > 0 ? `<span class="buff-pill moss" data-tt-title="Slow-Hunger Active" data-tt-body="Next ${state.slowHunger} room(s) cost 0 Satiety!">🛢 SLOW-HUNGER (${state.slowHunger})</span>` : ''}
      ${state.hero.raceId === 'human' && state.humanGrit ? `<span class="buff-pill good" data-tt-title="Human Grit Ready" data-tt-body="Automatically passes 1 stat check up to 1 point below requirement (resets at Sanctuaries).">★ Grit Ready</span>` : ''}
      ${state.campSharpFights > 0 ? `<span class="buff-pill gold" data-tt-title="Camp Whetstone" data-tt-body="+2 bonus attack damage in your next combat!">🗡 +2 Dmg Next Fight</span>` : ''}
    </div>
    ${affHtml}
  `;
}

/* ==================== VISUAL VICTORY & CHEST LOOT SHOWCASE ==================== */
function hideLootShowcase() {
  const el = document.getElementById('loot-showcase');
  if (el) { el.classList.remove('active'); el.innerHTML = ''; }
}

window.quickEquipFromShowcase = (itemId, btnId) => {
  const idx = state?.inventory?.indexOf(itemId);
  if (idx === undefined || idx < 0) { showToast('Already equipped or not in bag.'); return; }
  const it = ITEMS[itemId];
  if (!it || it.slot === 'consumable') { showToast('Consumables appear in your Belt during combat!'); return; }
  const chk = canEquip(itemId);
  if (!chk.ok) { showToast(`Requires ${chk.reason}`); return; }

  if (it.slot === 'compGear') {
    const cid = it.forComp;
    if (state.companions[cid].gear) state.inventory.push(state.companions[cid].gear);
    state.companions[cid].gear = itemId;
    state.inventory.splice(idx, 1);
  } else {
    let sl = (it.slot === 'ring') ? (state.hero.equip.ring1 && !state.hero.equip.ring2 ? 'ring2' : 'ring1') : it.slot;
    if (it.light && !state.hero.equip.offHand && state.hero.equip.mainHand && !ITEMS[state.hero.equip.mainHand]?.twoHanded) sl = 'offHand';
    state.inventory.splice(idx, 1);
    if (it.twoHanded && state.hero.equip.offHand) { state.inventory.push(state.hero.equip.offHand); state.hero.equip.offHand = null; }
    if (sl === 'offHand' && state.hero.equip.mainHand && ITEMS[state.hero.equip.mainHand]?.twoHanded) { state.inventory.push(state.hero.equip.mainHand); state.hero.equip.mainHand = null; }
    if (state.hero.equip[sl]) state.inventory.push(state.hero.equip[sl]);
    state.hero.equip[sl] = itemId;
  }
  const wasTutDrop = (state.tutorialDropId === itemId);
  if (wasTutDrop) state.tutorialDropId = null;
  AudioEngine.sfx.equip();
  updateHUD();
  if (state.combat && typeof renderCombatUI === 'function') renderCombatUI();
  if (typeof refreshHeroVisuals === 'function') refreshHeroVisuals();
  const btn = document.getElementById(btnId);
  if (btn) { btn.textContent = '✓ Equipped!'; btn.disabled = true; btn.classList.remove('btn-gold'); btn.classList.add('btn-moss'); }
  if (wasTutDrop && typeof finishOpeningTutorial === 'function') {
    finishOpeningTutorial(itemId);
  }
  showToast(`Equipped ${it.name}!`);
};

function lootShowcaseArt(kind = 'victory') {
  if (kind === 'chest') {
    return `<svg viewBox="0 0 84 64" class="ls-art-svg">
      <defs>
        <radialGradient id="lsGlowC" cx="50%" cy="45%" r="50%"><stop offset="0%" stop-color="#fde047" stop-opacity="0.75"/><stop offset="100%" stop-color="#fde047" stop-opacity="0"/></radialGradient>
      </defs>
      <ellipse cx="42" cy="30" rx="36" ry="24" fill="url(#lsGlowC)"/>
      <path d="M14 28 L18 12 Q42 5 66 12 L70 28 Z" fill="#5e3a1e" stroke="#e0a84b" stroke-width="2.2"/>
      <path d="M18 12 L22 28 M66 12 L62 28" stroke="#e0a84b" stroke-width="2"/>
      <rect x="14" y="28" width="56" height="28" rx="4" fill="#3f2614" stroke="#e0a84b" stroke-width="2.4"/>
      <rect x="14" y="28" width="56" height="7" fill="#fde047" opacity="0.28"/>
      <circle cx="30" cy="27" r="4.5" fill="#fde047" stroke="#78350f" stroke-width="1.3"/>
      <circle cx="42" cy="24" r="5" fill="#38bdf8" stroke="#0c4a6e" stroke-width="1.4"/>
      <circle cx="53" cy="27" r="4.5" fill="#fde047" stroke="#78350f" stroke-width="1.3"/>
      <rect x="37" y="34" width="10" height="12" rx="2" fill="#e0a84b" stroke="#0b1017" stroke-width="1.6"/>
      <circle cx="42" cy="40" r="2" fill="#0b1017"/>
    </svg>`;
  }
  if (kind === 'spare') {
    return `<svg viewBox="0 0 84 64" class="ls-art-svg">
      <ellipse cx="42" cy="32" rx="34" ry="24" fill="#38bdf8" opacity="0.22"/>
      <circle cx="42" cy="32" r="22" fill="#102436" stroke="#45b572" stroke-width="2.5"/>
      <path d="M25 36 Q34 18 54 20 Q47 29 58 34 Q44 42 32 42 Q26 42 25 36 Z" fill="#e0f2fe" stroke="#0c4a6e" stroke-width="1.8"/>
      <path d="M36 27 Q43 13 55 15 Q48 25 41 29" fill="#bae6fd" stroke="#0c4a6e" stroke-width="1.4"/>
      <circle cx="51" cy="24" r="1.6" fill="#0b1017"/>
    </svg>`;
  }
  if (kind === 'ore') {
    return `<svg viewBox="0 0 84 64" class="ls-art-svg">
      <ellipse cx="42" cy="36" rx="34" ry="20" fill="#38bdf8" opacity="0.18"/>
      <polygon points="16,52 28,24 44,28 52,52" fill="#475569" stroke="#0b1017" stroke-width="2.2"/>
      <polygon points="36,52 48,18 66,26 70,52" fill="#64748b" stroke="#0b1017" stroke-width="2.2"/>
      <polygon points="48,24 56,28 52,38 44,34" fill="#e0a84b"/>
      <polygon points="27,32 34,35 31,44 23,41" fill="#38bdf8"/>
      <line x1="20" y1="14" x2="54" y2="48" stroke="#87502c" stroke-width="4" stroke-linecap="round"/>
      <path d="M14 22 Q24 10 38 14" fill="none" stroke="#cbd5e1" stroke-width="4.5" stroke-linecap="round"/>
    </svg>`;
  }
  if (kind === 'trap') {
    return `<svg viewBox="0 0 84 64" class="ls-art-svg">
      <ellipse cx="42" cy="34" rx="32" ry="20" fill="#45b572" opacity="0.2"/>
      <path d="M18 42 Q42 16 66 42" fill="none" stroke="#94a3b8" stroke-width="4" stroke-dasharray="6 4"/>
      <circle cx="42" cy="34" r="15" fill="#182434" stroke="#45b572" stroke-width="2.4"/>
      <path d="M34 34 L40 40 L51 27" fill="none" stroke="#45b572" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 84 64" class="ls-art-svg">
    <ellipse cx="42" cy="32" rx="34" ry="24" fill="#e0a84b" opacity="0.22"/>
    <circle cx="42" cy="32" r="22" fill="#1b2432" stroke="#e0a84b" stroke-width="2.5"/>
    <line x1="26" y1="46" x2="58" y2="16" stroke="#e2e8f0" stroke-width="4" stroke-linecap="round"/>
    <line x1="58" y1="46" x2="26" y2="16" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round"/>
    <line x1="25" y1="39" x2="33" y2="47" stroke="#e0a84b" stroke-width="3.5" stroke-linecap="round"/>
    <line x1="59" y1="39" x2="51" y2="47" stroke="#e0a84b" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="42" cy="14" r="4" fill="#fde047"/>
  </svg>`;
}

function showLootShowcase(opts = {}) {
  const el = document.getElementById('loot-showcase');
  if (!el) return;
  const h = state.hero;
  const reqXp = xpForNext(h.level);
  const xpGain = opts.xpGain || 0;
  const leveledUp = !!opts.leveledUp || (xpGain > 0 && h.xp < xpGain);
  const startPct = leveledUp ? 0 : Math.max(0, Math.min(100, Math.round(((h.xp - xpGain) / reqXp) * 100)));
  const endPct = Math.min(100, Math.round((h.xp / reqXp) * 100));

  const kind = opts.kind || (opts.sparedNames?.length ? 'spare' : 'victory');
  const items = (opts.items || []).filter(id => !!ITEMS[id]);
  const mats = (opts.materials || []).filter(m => m && MATERIALS[m.id]);

  const spoilsTiles = [];
  if (xpGain > 0) {
    spoilsTiles.push(`<div class="ls-spoil-tile xp">
      <div class="ls-spoil-ico">★</div>
      <div class="ls-spoil-val">+${xpGain} XP</div>
      <div class="ls-spoil-lbl">${leveledUp ? 'LEVEL UP!' : 'Experience'}</div>
    </div>`);
  }
  if (opts.scraps > 0) {
    spoilsTiles.push(`<div class="ls-spoil-tile gold">
      <div class="ls-spoil-ico">🪙</div>
      <div class="ls-spoil-val">+${opts.scraps}</div>
      <div class="ls-spoil-lbl">Scraps</div>
    </div>`);
  }
  if (opts.leadAwarded) {
    spoilsTiles.push(`<div class="ls-spoil-tile moss">
      <div class="ls-spoil-ico">📜</div>
      <div class="ls-spoil-val">${opts.keyItemLabel || 'PROOF'}</div>
      <div class="ls-spoil-lbl">${opts.keyItemSub || 'Boss Leverage!'}</div>
    </div>`);
  }
  mats.forEach(m => {
    const md = MATERIALS[m.id];
    spoilsTiles.push(`<div class="ls-spoil-tile mat" data-tt-title="${md.name}" data-tt-body="${md.desc}">
      <div class="ls-spoil-ico">${svgIcon(md.kind === 'metal' ? 'ore' : 'part')}</div>
      <div class="ls-spoil-val">+${m.qty || 1}</div>
      <div class="ls-spoil-lbl">${md.name}</div>
    </div>`);
  });

  const badges = [];
  if (opts.sparedNames?.length) badges.push(`<span class="ls-chip spare">🕊 Spared: ${opts.sparedNames.join(', ')}</span>`);
  if (opts.extraBadges?.length) opts.extraBadges.forEach(b => badges.push(`<span class="ls-chip violet">${b}</span>`));

  const itemCards = items.map((id, i) => {
    const it = ITEMS[id];
    const rCol = it.rarity === 'rare' ? 'var(--gold)' : (it.rarity === 'uncommon' ? 'var(--moss)' : 'var(--border-hi)');
    const isEquipable = it.slot !== 'consumable';
    const chk = isEquipable ? canEquip(id) : { ok: false, reason: 'Belt Consumable' };
    const btnId = `ls-eq-${i}-${id}`;
    const sub = it.cards?.length
      ? `${SLOT_LABELS[it.slot]} • Cards: ${it.cards.map(c => c.name).join(', ')}`
      : `${SLOT_LABELS[it.slot]} • ${it.desc}`;
    return `
      <div class="ls-item-card" style="border-color:${rCol};" data-tt-title="${it.name} (${it.rarity.toUpperCase()})" data-tt-body="${it.desc}">
        <div class="ls-item-ico">${svgIcon(it.icon)}</div>
        <div class="ls-item-info">
          <div class="ls-item-name" style="color:${rCol};">${it.name} <span class="ls-rar-tag">${it.rarity.toUpperCase()}</span></div>
          <div class="ls-item-sub">${sub}</div>
        </div>
        ${isEquipable
          ? `<button id="${btnId}" class="btn btn-sm ${chk.ok ? 'btn-gold' : ''}" ${chk.ok ? '' : 'disabled'} onclick="quickEquipFromShowcase('${id}', '${btnId}')" title="${chk.ok ? 'Equip immediately' : 'Requires ' + chk.reason}">${chk.ok ? '⚔ Equip' : '🔒 ' + chk.reason}</button>`
          : '<span class="pill">Belt</span>'}
      </div>`;
  }).join('');

  el.innerHTML = `
    <div class="ls-panel">
      <div class="ls-top-banner">
        <div class="ls-art-box">${lootShowcaseArt(kind)}</div>
        <div class="ls-head-copy">
          <div class="display ls-title">${opts.title || 'REWARDS CLAIMED'}</div>
          ${opts.subtitle ? `<div class="ls-sub">${opts.subtitle}</div>` : ''}
          <div class="ls-xp-row">
            <span class="ls-lvl">Lv ${h.level}${leveledUp ? ' ▲' : ''}</span>
            <div class="ls-xp-bar"><div class="ls-xp-fill" id="ls-xp-fill-live" style="width:${startPct}%;"></div></div>
            <span class="ls-xp-txt">${h.xp}/${reqXp} XP</span>
          </div>
        </div>
        <button type="button" class="btn btn-sm" onclick="hideLootShowcase()" title="Close overlay">✕</button>
      </div>
      ${spoilsTiles.length ? `<div class="ls-spoils-grid">${spoilsTiles.join('')}</div>` : ''}
      ${badges.length ? `<div class="ls-chips">${badges.join('')}</div>` : ''}
      ${opts.harvestMats?.length ? `
        <div class="ls-harvest-box" id="ls-harvest-box">
          <div class="ls-harvest-head">🔪 HARVEST MONSTER PARTS (${opts.harvestMats.map(id => MATERIALS[id]?.name || id).join(', ')})</div>
          <div class="ls-harvest-btns">
            <button type="button" class="btn btn-sm btn-moss" onclick="resolveCombatHarvest('dex')">⚡ DEX 3+ Clean Cut (+1 Bonus)</button>
            <button type="button" class="btn btn-sm btn-gold" onclick="resolveCombatHarvest('wis')">👁 WIS 3+ Careful (+15 XP)</button>
            <button type="button" class="btn btn-sm" onclick="resolveCombatHarvest('quick')">⚔ Quick Scavenge (Safe)</button>
          </div>
        </div>` : ''}
      ${itemCards ? `<div class="ls-items">${itemCards}</div>` : ''}
    </div>
  `;
  el.classList.add('active');

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const fill = document.getElementById('ls-xp-fill-live');
      if (fill) fill.style.width = `${endPct}%`;
    });
  });
}

let pendingHarvestMats = [];
window.resolveCombatHarvest = (mode) => {
  if (!pendingHarvestMats.length) return;
  const list = pendingHarvestMats.splice(0);
  state.materials = state.materials || { raw_iron: 0, sun_brass: 0, singing_stone: 0, crawler_chitin: 0, spitter_bile: 0, ogre_tallow: 0 };
  const box = document.getElementById('ls-harvest-box');
  const gained = {};

  const awardList = (mult = 1, extraXp = 0) => {
    list.forEach(mId => {
      if (MATERIALS[mId]) {
        state.materials[mId] = (state.materials[mId] || 0) + mult;
        gained[mId] = (gained[mId] || 0) + mult;
      }
    });
    if (extraXp) gainXP(extraXp);
    AudioEngine.sfx.coin();
    updateHUD();
  };

  if (mode === 'dex') {
    statCheck('dex', 3, () => {
      awardList(2, 5);
      const txt = Object.entries(gained).map(([id, q]) => `${MATERIALS[id].name} +${q}`).join(', ');
      if (box) box.innerHTML = `<div class="ls-harvest-done">⚡ Clean Harvest! Gained <strong>${txt}</strong> (+5 XP)!</div>`;
    }, () => {
      awardList(1, 0);
      const txt = Object.entries(gained).map(([id, q]) => `${MATERIALS[id].name} +${q}`).join(', ');
      if (box) box.innerHTML = `<div class="ls-harvest-done">Slippery cut — still salvaged <strong>${txt}</strong>.</div>`;
    });
    return;
  }
  if (mode === 'wis') {
    statCheck('wis', 3, () => {
      awardList(1, 15);
      const txt = Object.entries(gained).map(([id, q]) => `${MATERIALS[id].name} +${q}`).join(', ');
      if (box) box.innerHTML = `<div class="ls-harvest-done">👁 Intact Extraction! Gained <strong>${txt}</strong> &amp; <strong>+15 XP</strong>!</div>`;
    }, () => {
      awardList(1, 5);
      const txt = Object.entries(gained).map(([id, q]) => `${MATERIALS[id].name} +${q}`).join(', ');
      if (box) box.innerHTML = `<div class="ls-harvest-done">Harvested <strong>${txt}</strong> (+5 XP).</div>`;
    });
    return;
  }
  awardList(1, 0);
  const txt = Object.entries(gained).map(([id, q]) => `${MATERIALS[id].name} +${q}`).join(', ');
  if (box) box.innerHTML = `<div class="ls-harvest-done">✓ Salvaged <strong>${txt}</strong> into Materials Pouch!</div>`;
};
