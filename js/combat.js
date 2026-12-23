/* ============================================================================
   9. MULTI-ENEMY COMBAT + MANERGY OVERFLOW SHATTER + PACED VFX ENGINE
   ============================================================================ */
let previewCardIdx = null;
let swipeState = null;
let combatSessionId = 0;

function setCombatBanner(text, kind = '') {
  const el = document.getElementById('combat-banner');
  if (!el) return;
  if (!text) { el.className = 'combat-banner'; el.textContent = ''; return; }
  el.textContent = text;
  el.className = `combat-banner active ${kind}`;
  clearTimeout(el._t);
  el._t = setTimeout(() => { el.classList.remove('active'); }, 2200);
}

function queueUnitAnim(targetKey, animCls) {
  if (!state?.combat) return;
  state.combat.pendingAnims = state.combat.pendingAnims || [];
  state.combat.pendingAnims.push({ targetKey, animCls });
}

function flushPendingUnitAnims() {
  const c = state?.combat;
  if (!c || !c.pendingAnims?.length) return;
  const list = c.pendingAnims.splice(0);
  list.forEach(({ targetKey, animCls }) => {
    const el = targetKey === 'hero'
      ? document.getElementById('combat-hero-sprite')
      : document.querySelector(`.enemy-unit[data-uid="${targetKey}"]`);
    if (!el) return;
    el.classList.remove(animCls);
    void el.offsetWidth;
    el.classList.add(animCls);
  });
}

function clearCombatOverlays() {
  combatSessionId++;
  previewCardIdx = null;
  hideCardPreview();
  cleanupSwipePortal();
  hideTouchInspector();
  hideTT();
  setCombatBanner('');
}

function hideCardPreview() {
  previewCardIdx = null;
  const bar = document.getElementById('card-preview-bar');
  if (bar) { bar.classList.remove('active'); bar.innerHTML = ''; }
  document.querySelectorAll('.game-card.selected-preview').forEach(el => el.classList.remove('selected-preview'));
}

function showCardPreview(idx) {
  const c = state?.combat;
  if (!c || !c.hand[idx]) { hideCardPreview(); return; }
  const card = c.hand[idx];
  const canPlay = c.ap >= card.ap && !c.resolving && !c.turnLocked;
  previewCardIdx = idx;
  document.querySelectorAll('.game-card').forEach((el, i) => el.classList.toggle('selected-preview', i === idx));

  const bar = document.getElementById('card-preview-bar');
  if (!bar) return;
  const isHeld = c.heldUid === card.uid;
  const blkNote = card.blockDmg ? ` <strong style="color:var(--moss);">(Current Block: +${Math.round((c.block || 0) * card.blockDmg)} dmg)</strong>` : '';
  bar.innerHTML = `
    <div class="cpb-info">
      <div class="cpb-title">
        <span>${card.name}</span>
        <span class="pill" style="border-color:var(--gold); color:var(--gold);">⚡ ${card.ap} AP</span>
        <span class="pill">${card.scope}</span>
        ${card.sourceName ? `<span class="pill cpb-source-pill" style="border-color:${card.isBare ? 'var(--muted)' : 'var(--moss)'}; color:${card.isBare ? 'var(--muted)' : 'var(--moss)'};">${slotBadgeIcon(card.sourceSlot, 12)} ${card.sourceName}</span>` : ''}
      </div>
      <div class="cpb-desc">${card.desc}${blkNote}</div>
      <div class="cpb-hint">${canPlay ? '▲ Swipe card up onto the stage (or tap Play) to cast. Pin 1 card to Hold it for next turn.' : (c.turnLocked ? 'Enemy turn in progress...' : 'Not enough AP this turn (you can still Pin it to Hold for next turn).')}</div>
    </div>
    <div class="cpb-actions">
      <button class="btn btn-sm ${isHeld ? 'btn-moss' : ''}" ${c.turnLocked ? 'disabled' : ''} onclick="toggleHoldCard(${idx}, event)">${isHeld ? '📌 Held' : '📌 Hold'}</button>
      <button class="btn btn-sm btn-gold" ${canPlay ? '' : 'disabled'} onclick="playPreviewedCard()">▶ Play</button>
      <button class="btn btn-sm" onclick="hideCardPreview()">✕</button>
    </div>
  `;
  bar.classList.add('active');
}

window.playPreviewedCard = () => {
  if (previewCardIdx === null) return;
  const idx = previewCardIdx;
  hideCardPreview();
  playCard(idx);
};

function cleanupSwipePortal() {
  const portal = document.getElementById('drag-portal');
  if (portal) {
    portal.classList.remove('active');
    portal.querySelectorAll('.drag-ghost').forEach(n => n.remove());
  }
  const line = document.getElementById('play-threshold-line');
  if (line) { line.classList.remove('armed'); line.textContent = '▲ SWIPE UP TO PLAY ▲'; }
  document.querySelectorAll('.enemy-unit.drop-hover').forEach(n => n.classList.remove('drop-hover'));
  document.querySelectorAll('.game-card.is-dragging').forEach(n => n.classList.remove('is-dragging'));
  swipeState = null;
}

function attachCardSwipe(el, idx, canPlay) {
  el.addEventListener('pointerdown', e => {
    if (e.target.closest('.card-hold-btn')) return;
    if (e.button && e.button !== 0) return;
    if (!state?.combat || state.combat.resolving || state.combat.turnLocked) return;
    e.preventDefault();
    const rect = el.getBoundingClientRect();
    swipeState = {
      pointerId: e.pointerId,
      idx, canPlay, el,
      startX: e.clientX, startY: e.clientY,
      offsetX: e.clientX - rect.left, offsetY: e.clientY - rect.top,
      width: rect.width, height: rect.height,
      dragging: false, armed: false, hoverEnemyUid: null, ghost: null
    };
    try { el.setPointerCapture(e.pointerId); } catch {}
  });

  el.addEventListener('pointermove', e => {
    if (!swipeState || swipeState.pointerId !== e.pointerId) return;
    const dx = e.clientX - swipeState.startX;
    const dy = e.clientY - swipeState.startY;
    const dist = Math.hypot(dx, dy);

    if (!swipeState.dragging && dist > 10) {
      if (!swipeState.canPlay) return;
      swipeState.dragging = true;
      hideCardPreview();
      hideTT();
      el.classList.add('is-dragging');

      const portal = document.getElementById('drag-portal');
      const dockRect = document.getElementById('bottom-dock').getBoundingClientRect();
      const isShortLand = window.innerHeight <= 540 && window.innerWidth > window.innerHeight;
      const lineY = Math.max(46, dockRect.top - (isShortLand ? 16 : 28));
      const line = document.getElementById('play-threshold-line');
      line.style.top = lineY + 'px';
      swipeState.thresholdY = lineY + 18;

      const ghost = el.cloneNode(true);
      ghost.classList.remove('is-dragging', 'selected-preview');
      ghost.classList.add('drag-ghost');
      ghost.style.width = swipeState.width + 'px';
      ghost.style.height = swipeState.height + 'px';
      portal.appendChild(ghost);
      portal.classList.add('active');
      swipeState.ghost = ghost;
    }

    if (swipeState.dragging && swipeState.ghost) {
      const gx = e.clientX - swipeState.offsetX;
      const gy = e.clientY - swipeState.offsetY;
      const tilt = Math.max(-14, Math.min(14, dx * 0.08));
      swipeState.ghost.style.left = gx + 'px';
      swipeState.ghost.style.top = gy + 'px';
      swipeState.ghost.style.transform = `scale(1.06) rotate(${tilt}deg)`;

      const isShortLand = window.innerHeight <= 540 && window.innerWidth > window.innerHeight;
      const minSwipeUp = isShortLand ? 30 : 48;
      const pastLine = (swipeState.startY - e.clientY >= minSwipeUp) || (e.clientY <= swipeState.thresholdY);

      let hitUid = null;
      document.querySelectorAll('.enemy-unit.drop-hover').forEach(n => n.classList.remove('drop-hover'));
      const card = state?.combat?.hand?.[swipeState.idx];
      if (card && (card.scope === 'FRONT' || card.scope === 'ANY')) {
        const under = document.elementsFromPoint(e.clientX, e.clientY);
        const enemyEl = under.find(n => n.classList && n.classList.contains('enemy-unit') && !n.classList.contains('dead'));
        if (enemyEl && enemyEl.dataset.uid) {
          hitUid = enemyEl.dataset.uid;
          enemyEl.classList.add('drop-hover');
        }
      }
      swipeState.hoverEnemyUid = hitUid;
      swipeState.armed = pastLine || !!hitUid;

      swipeState.ghost.classList.toggle('armed', swipeState.armed);
      const line = document.getElementById('play-threshold-line');
      line.classList.toggle('armed', swipeState.armed);
      line.textContent = hitUid ? '🎯 RELEASE TO TARGET ENEMY' : (swipeState.armed ? '★ RELEASE TO PLAY ★' : '▲ SWIPE UP TO PLAY ▲');
    }
  });

  const finishSwipe = (e, cancelled = false) => {
    if (!swipeState || swipeState.pointerId !== e.pointerId) return;
    const s = swipeState;
    try { el.releasePointerCapture(e.pointerId); } catch {}
    cleanupSwipePortal();
    if (cancelled) return;

    if (s.dragging) {
      if (s.armed && s.canPlay) {
        if (s.hoverEnemyUid && state?.combat) state.combat.targetUid = s.hoverEnemyUid;
        playCard(s.idx);
      }
    } else {
      if (e.pointerType === 'touch' || isTouchDevice()) {
        if (previewCardIdx === s.idx) hideCardPreview();
        else { AudioEngine.sfx.click(); showCardPreview(s.idx); }
      } else {
        if (s.canPlay) playCard(s.idx);
        else showCardPreview(s.idx);
      }
    }
  };

  el.addEventListener('pointerup', e => finishSwipe(e, false));
  el.addEventListener('pointercancel', e => finishSwipe(e, true));
}

function startCombat(encId, opts = {}) {
  combatSessionId++;
  const enc = ENCOUNTERS[encId];
  const mult = state.strikes >= 1 ? 1.15 : 1;
  renderVisualIntersection([]);
  if (typeof DialogueEngine !== 'undefined') DialogueEngine.clear();
  const enemies = enc.units.map((uKey, idx) => {
    const t = ENEMY_TEMPLATES[uKey];
    state.enemyEncounters[uKey] = (state.enemyEncounters[uKey] || 0) + 1;
    const mnDrop = opts.enemyMnPenalty || 0;
    const startMn = Math.max(0, t.maxMn - mnDrop);
    const buffs = [];
    if (opts.startRattled) buffs.push({ id: 'rattled', name: 'Rattled', icon: '🐸', kind: 'violet', turns: 2, val: 0 });
    if (startMn <= 0) buffs.push({ id: 'demoralized', name: 'Demoralized', icon: '💧', kind: 'moss', turns: 99, val: 0 });
    return {
      uid: 'e_' + idx, tKey: uKey, ...t,
      hp: t.maxHp, mn: startMn, block: 0,
      dmg: Math.round(t.dmg * mult), specDmg: Math.round(t.specDmg * mult),
      row: t.role, buffs
    };
  });
  if (!enemies.some(e => e.row === 'front') && enemies.length > 0) enemies[0].row = 'front';

  state.combat = {
    sessionId: combatSessionId,
    encId, enc, enemies, resolving: false, turnLocked: false, actingUid: null, pendingAnims: [],
    targetUid: enemies.find(e => e.row === 'front')?.uid || enemies[0].uid,
    turn: 1, ap: 3, maxAp: 3, block: 0, tempDodge: 0, openingBlock: opts.startBlock || 0,
    anchorCd: 0, usedAnchors: { class: false, guard: false, moss: false },
    orcSurgeUsed: false, orcSurgeTurns: 0, bonusNextDmg: 0, auditedTurns: 0,
    heldUid: null, deck: shuffle(buildDeck()), hand: [], discard: [], log: []
  };
  AudioEngine.startMusic('battle');
  setDockMode('combat');
  logC(`Battle started: ${enc.title}!`, 'sys');
  if (opts.openerNote) logC(`★ ${opts.openerNote}`, 'gold');
  setCombatBanner(opts.openerNote ? `★ ${opts.openerNote}` : `⚔ ${enc.title}`, opts.openerNote ? 'gold' : 'sys');
  startPlayerTurn();
  if (!enc.isTutorial && typeof Reactions !== 'undefined') {
    if (enemies.some(e => e.row === 'back')) Reactions.trigger('dirty_ambush_first');
    else Reactions.trigger('race_ambush');
  }
}

function getEnemyNextMove(e, turn) {
  const dem = e.mn <= 0;
  if (e.isBoss) {
    if (dem) return { type: 'atk', name: 'Weakened Strike', dmg: Math.round(e.dmg * 0.65), drain: 0, desc: 'DEMORALIZED: Reduced strike. Excess MN drain shatters HP!' };
    if (turn % 3 === 0) return { type: 'guard', name: 'Iron Ward', block: 10, desc: 'Boss gains 10 Block & bolsters Pit Guard (+2 dmg).' };
    if (turn % 2 === 0 && e.mn >= 6) return { type: 'drain', name: 'Soul Toll', dmg: e.dmg, drain: 6, mnCost: 6, desc: `Deals ${e.dmg} dmg & drains 6 Hero Manergy!` };
    return { type: 'special', name: 'Warden\'s Seal', dmg: e.specDmg, audit: true, desc: `Heavy ${e.specDmg} dmg + MARKED debuff (+2 incoming dmg for 2T).` };
  }
  const isSpec = !dem && e.mn >= 6 && turn % 2 === 0;
  if (dem) return { type: 'atk', name: e.basicMove, dmg: Math.round(e.dmg * 0.65), drain: 0, desc: 'DEMORALIZED: Specials disabled, -35% dmg. Excess MN drain shatters HP!' };
  if (isSpec) return { type: e.drainAtk ? 'drain' : 'special', name: e.specMove, dmg: e.specDmg, drain: e.drainAtk || 0, mnCost: 6, desc: `${e.specMove}: ${e.specDmg} dmg${e.drainAtk ? ` & -${e.drainAtk} Manergy` : ''}.` };
  return { type: e.drainAtk ? 'drain' : 'atk', name: e.basicMove, dmg: e.dmg, drain: e.drainAtk || 0, desc: `${e.basicMove}: ${e.dmg} dmg${e.drainAtk ? ` & -${e.drainAtk} Manergy` : ''}.` };
}

function shuffle(a) { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }
function drawCards(n) {
  const c = state.combat;
  for (let i = 0; i < n; i++) {
    if (!c.deck.length) { if (!c.discard.length) break; c.deck = shuffle(c.discard); c.discard = []; }
    if (c.deck.length) c.hand.push(c.deck.pop());
  }
}

function checkFrontlineAdvance() {
  const c = state.combat; if (!c) return;
  if (!c.enemies.some(e => e.hp > 0 && e.row === 'front')) {
    let adv = false;
    c.enemies.forEach(e => { if (e.hp > 0 && e.row === 'back') { e.row = 'front'; adv = true; } });
    if (adv) logC('Frontline cleared! Backline enemies advance.', 'sys');
  }
  const cur = c.enemies.find(e => e.uid === c.targetUid);
  if (!cur || cur.hp <= 0) {
    const next = c.enemies.find(e => e.hp > 0 && e.row === 'front') || c.enemies.find(e => e.hp > 0);
    c.targetUid = next ? next.uid : null;
  }
}

function startPlayerTurn() {
  const c = state.combat; if (!c || c.resolving) return;
  c.turnLocked = false;
  c.actingUid = null;
  hideCardPreview();
  c.block = (c.turn === 1 && c.openingBlock) ? c.openingBlock : 0;
  c.openingBlock = 0;
  c.tempDodge = 0;
  if (c.anchorCd > 0) c.anchorCd--;
  if (c.orcSurgeTurns > 0) c.orcSurgeTurns--;
  if (c.auditedTurns > 0) c.auditedTurns--;
  c.usedAnchors = { class: false, guard: false, moss: false };

  const wisRegen = Math.floor(getStat('wis') / 3);
  if (c.turn > 1 && wisRegen > 0 && state.hero.mn > 0) state.hero.mn = Math.min(state.hero.maxMn, state.hero.mn + wisRegen);

  let ap = 3;
  if (state.hero.mn / state.hero.maxMn >= 0.8) { ap += 1; logC('CHARGED (≥80% MN): +1 AP (4 AP)!', 'gold'); }
  else if (state.hero.mn <= 0) { ap = 1; logC('EXHAUSTED (0 MN): 1 AP, -2 rolls, WIS regen disabled!', 'enemy'); }
  c.ap = ap; c.maxAp = ap;

  const kept = [];
  c.hand.forEach(card => {
    if (c.heldUid && card.uid === c.heldUid && kept.length === 0) kept.push(card);
    else c.discard.push(card);
  });
  c.hand = kept;
  if (kept.length) logC(`📌 Held "${kept[0].name}" into Turn ${c.turn}!`, 'gold');
  c.heldUid = null;
  drawCards(Math.max(0, 3 - c.hand.length));
  checkFrontlineAdvance();
  renderCombatUI();
}

window.selectEnemy = (uid) => {
  const c = state.combat; if (!c || c.resolving || c.turnLocked) return;
  const e = c.enemies.find(x => x.uid === uid && x.hp > 0);
  if (e) { c.targetUid = uid; AudioEngine.sfx.click(); renderCombatUI(); }
};

function addEnemyBuff(e, id, name, icon, kind, turns, val = 0) {
  const ex = e.buffs.find(b => b.id === id);
  if (ex) { ex.turns = Math.max(ex.turns, turns); ex.val = val; }
  else e.buffs.push({ id, name, icon, kind, turns, val });
}

function hitEnemy(e, baseDmg, drain, label, anim = 'slash') {
  const c = state.combat; AudioEngine.sfx.dice();
  const d20 = Math.floor(Math.random() * 20) + 1;
  const exhPen = state.hero.mn <= 0 ? -2 : 0;
  let dmg = Math.max(1, baseDmg + exhPen + (e.buffs.some(b => b.id === 'challenged') ? Math.floor(getStat('str') / 2) : 0));
  if (c.orcSurgeTurns > 0) dmg = Math.round(dmg * 1.3);
  const crit = Math.random() * 100 < getCrit() || d20 === 20;
  if (crit) dmg = Math.round(dmg * 1.75);

  const blk = Math.min(e.block || 0, dmg); e.block = (e.block || 0) - blk; dmg -= blk;
  e.hp = Math.max(0, e.hp - dmg);
  const pos = getEnemyFXPos(e.uid, e.row);
  spawnWeaponAnim(anim, pos.x, pos.y);
  queueUnitAnim('hero', 'anim-lunge-right');
  queueUnitAnim(e.uid, 'anim-hit-shake');
  if (anim === 'slam') AudioEngine.sfx.thud(); else if (anim === 'projectile') AudioEngine.sfx.gun(); else if (anim === 'shockwave') AudioEngine.sfx.chime(); else AudioEngine.sfx.slash();
  spawnFloat(pos.x, pos.y - 22, `${crit ? 'CRIT ' : ''}-${dmg}`, crit ? '#e0a84b' : '#dc4c4c');
  logC(`[1d20:${d20}] ${label} → ${e.name}: ${dmg} dmg${blk ? ` (${blk} blk)` : ''}`, 'player');
  let shatTxt = '';
  if (drain > 0 && e.hp > 0) {
    const res = drainEnemyMn(e, drain);
    if (res.overflow > 0) shatTxt = ` + ${res.overflow} Shatter!`;
  }
  setCombatBanner(`${label} → ${e.name}: ${crit ? 'CRIT ' : ''}-${dmg} dmg${shatTxt}`, crit ? 'gold' : 'player');
}

function drainEnemyMn(e, amt) {
  const c = state.combat;
  if (!c || !e || e.hp <= 0 || amt <= 0) return { drained: 0, overflow: 0 };
  const was = e.mn > 0;
  const drained = Math.min(e.mn, amt);
  const overflow = Math.max(0, amt - e.mn);
  e.mn = Math.max(0, e.mn - drained);
  const pos = getEnemyFXPos(e.uid, e.row);

  if (drained > 0) {
    AudioEngine.sfx.drain();
    spawnFloat(pos.x, pos.y + 8, `-${drained} MN`, '#38bdf8');
  }
  if (was && e.mn <= 0) {
    addEnemyBuff(e, 'demoralized', 'Demoralized', '💧', 'moss', 99);
    logC(`${e.name} DEMORALIZED (0 MN)! Excess drain now shatters HP!`, 'gold');
    if (state.hero.equip.ring1 === 'martyr_ring' || state.hero.equip.ring2 === 'martyr_ring') {
      c.ap += 1; drawCards(1);
      logC('Blind Martyr Ring: +1 AP & Draw 1!', 'gold');
    }
  }
  // Manergy Overflow Shatter: excess drain below 0 deals direct HP damage (bypasses Block!)
  if (overflow > 0 && e.hp > 0) {
    e.hp = Math.max(0, e.hp - overflow);
    AudioEngine.sfx.shatter();
    spawnWeaponAnim('shatter', pos.x, pos.y);
    queueUnitAnim(e.uid, 'anim-shatter-shake');
    spawnFloat(pos.x, pos.y - 28, `-${overflow} SHATTER!`, '#c084fc');
    logC(`💥 Manergy Overflow! ${e.name} shatters for ${overflow} direct dmg!`, 'gold');
    if (typeof Reactions !== 'undefined') Reactions.trigger('shatter_kill_first');
  }
  return { drained, overflow };
}

window.playAnchor = (type) => {
  const c = state.combat; if (!c || c.resolving || c.turnLocked || c.usedAnchors[type]) return;
  const cls = CLASSES[state.hero.classId];
  const target = c.enemies.find(e => e.uid === c.targetUid && e.hp > 0);
  const hPos = getHeroFXPos();

  if (type === 'class') {
    const a = cls.anchor;
    if (c.ap < a.ap || state.hero.mn < a.mn || c.anchorCd > 0) return;
    if ((a.id === 'challenge' || a.id === 'torture' || a.id === 'slice_of_pie') && !target) return;
    c.ap -= a.ap; state.hero.mn -= a.mn; c.anchorCd = a.cd; c.usedAnchors.class = true;
    if (a.id === 'challenge') {
      AudioEngine.sfx.chime();
      addEnemyBuff(target, 'challenged', 'Challenged', '⚔', 'gold', 99);
      queueUnitAnim('hero', 'anim-lunge-right');
      setCombatBanner(`⚔ Challenged ${target.name}!`, 'gold');
      logC(`Challenged ${target.name}!`, 'player');
    } else if (a.id === 'heal') {
      AudioEngine.sfx.chime();
      const w = getStat('wis'); let h = 0; for (let i = 0; i < w; i++) h += Math.floor(Math.random()*3)+1;
      if (c.orcSurgeTurns > 0) h = Math.round(h*1.3);
      healHero(h, 0);
      spawnWeaponAnim('heal', hPos.x, hPos.y);
      queueUnitAnim('hero', 'anim-guard-pulse');
      spawnFloat(hPos.x, hPos.y - 20, `+${h} HP`, '#45b572');
      setCombatBanner(`✚ Heal: +${h} HP`, 'player');
      logC(`Heal: +${h} HP`, 'player');
    } else if (a.id === 'torture') {
      AudioEngine.sfx.chime();
      const w = getStat('wis'); let d = 0; for (let i = 0; i < w; i++) d += Math.floor(Math.random()*3)+1;
      hitEnemy(target, d, 5, 'Torture', 'shockwave');
    } else if (a.id === 'slice_of_pie') {
      const dx = getStat('dex'); let d = 0; for (let i = 0; i < dx; i++) d += Math.floor(Math.random()*3)+1;
      addEnemyBuff(target, 'bleed', 'Bleeding', '🩸', 'bad', 2, 2);
      hitEnemy(target, d, 0, 'Slice of Pie', 'slash');
      state.scraps += 5; AudioEngine.sfx.coin();
      spawnFloat(hPos.x, hPos.y - 34, '+5 🪙', '#e0a84b');
      logC(`Picked 5 Scraps off ${target.name}!`, 'gold');
    } else if (a.id === 'sound_of_frogs') {
      AudioEngine.sfx.frog();
      queueUnitAnim('hero', 'anim-lunge-right');
      const dr = 4 + Math.floor(getStat('cha') / 2);
      let totalShatter = 0;
      c.enemies.filter(e => e.hp > 0).forEach(e => {
        const pos = getEnemyFXPos(e.uid, e.row);
        spawnWeaponAnim('shockwave', pos.x, pos.y);
        const res = drainEnemyMn(e, dr);
        totalShatter += res.overflow;
        if (e.hp > 0) addEnemyBuff(e, 'rattled', 'Rattled', '🐸', 'violet', 2);
      });
      const shatMsg = totalShatter > 0 ? ` • ${totalShatter} Shatter dmg!` : '';
      setCombatBanner(`🐸 Sound of Frogs! -${dr} MN & Rattled ALL${shatMsg}`, 'gold');
      logC(`Sound of Frogs! Drained ${dr} MN & Rattled all foes${shatMsg}`, 'gold');
    }
  } else if (type === 'guard') {
    if (c.ap < 1) return; c.ap -= 1; c.usedAnchors.guard = true;
    const blk = 5 + Math.floor(getStat('str')/2) + getGuardBonus();
    c.block += blk; AudioEngine.sfx.block();
    spawnWeaponAnim('guard', hPos.x, hPos.y);
    queueUnitAnim('hero', 'anim-guard-pulse');
    spawnFloat(hPos.x, hPos.y - 20, `+${blk} BLK`, '#45b572');
    setCombatBanner(`🛡 Guard: +${blk} Block`, 'player');
    logC(`Guard: +${blk} Block`, 'player');
  } else if (type === 'moss') { if (c.ap < 1) return; openCombatMoss(); return; }

  hideTT(); hideCardPreview(); checkFrontlineAdvance(); checkCombatEnd();
  if (state.combat) renderCombatUI();
};

function openCombatMoss() {
  const avail = Object.values(MOSSES).filter(m => state.mossBag[m.id] > 0);
  if (!avail.length) { showToast('No moss in pouch!'); return; }
  openModal('EAT MOSS (1 AP • 1x/Turn)', [], `<div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(190px,1fr)); gap:8px;">
    ${avail.map(m => `<div class="opt-card" onclick="eatCombatMoss('${m.id}')"><h4 style="color:${m.color};">${m.name} (x${state.mossBag[m.id]})</h4><p style="font-size:12px; color:var(--muted);">${state.knownMosses.includes(m.id)?m.known:m.unknown}</p></div>`).join('')}
  </div>`);
}
window.eatCombatMoss = (id) => {
  closeModal(); const c = state.combat; if (!c || c.resolving || c.turnLocked || c.ap < 1 || c.usedAnchors.moss) return;
  c.ap -= 1; c.usedAnchors.moss = true; consumeMoss(id);
  const hPos = getHeroFXPos(); spawnWeaponAnim('heal', hPos.x, hPos.y); queueUnitAnim('hero', 'anim-guard-pulse');
  setCombatBanner(`🌿 Ate ${MOSSES[id].name}`, 'player');
  logC(`Ate ${MOSSES[id].name}!`, 'player'); renderCombatUI();
};

window.useBeltItem = (kind, id) => {
  const c = state.combat; if (!c || c.resolving || c.turnLocked || c.ap < 1) return;
  const target = c.enemies.find(e => e.uid === c.targetUid && e.hp > 0);
  const hPos = getHeroFXPos();
  if (kind === 'vial') {
    if ((state.vialCharges[id] || 0) <= 0) return;
    c.ap -= 1; state.vialCharges[id] = 0; AudioEngine.sfx.chime(); healHero(8, 6);
    spawnWeaponAnim('heal', hPos.x, hPos.y); queueUnitAnim('hero', 'anim-guard-pulse');
    spawnFloat(hPos.x, hPos.y - 20, '+8 HP / +6 MN', '#45b572');
    setCombatBanner('🧪 Vial of Holy Grease: +8 HP, +6 MN', 'gold');
    logC('Vial of Holy Grease: +8 HP, +6 MN!', 'gold');
  } else {
    const idx = state.inventory.indexOf(id); if (idx === -1) return;
    if ((id === 'pocket_sand' || id === 'rusted_shiv') && !target) return;
    c.ap -= 1; state.inventory.splice(idx, 1);
    if (id === 'stale_hardtack') {
      AudioEngine.sfx.moss(); healHero(8, 0); state.satiety = Math.min(10, state.satiety + 2);
      spawnWeaponAnim('heal', hPos.x, hPos.y);
      setCombatBanner('🍞 Stale Hardtack: +8 HP, +2 Satiety', 'player');
      logC('Stale Hardtack: +8 HP, +2 Satiety.', 'player');
    } else if (id === 'pocket_sand') {
      addEnemyBuff(target, 'blind', 'Blinded', '💨', 'bad', 2);
      hitEnemy(target, 4, 5, 'Pocket Sand', 'projectile');
    } else if (id === 'rusted_shiv') {
      addEnemyBuff(target, 'bleed', 'Bleeding', '🩸', 'bad', 2, 2);
      hitEnemy(target, 8, 0, 'Rusted Shiv', 'projectile');
    }
  }
  hideTT(); hideCardPreview(); checkFrontlineAdvance(); checkCombatEnd(); if (state.combat) renderCombatUI();
};


window.toggleHoldCard = (idx, ev) => {
  if (ev) { ev.stopPropagation(); ev.preventDefault(); }
  const c = state.combat;
  if (!c || c.resolving || c.turnLocked) return;
  const card = c.hand[idx];
  if (!card) return;
  AudioEngine.sfx.click();
  c.heldUid = (c.heldUid === card.uid) ? null : card.uid;
  if (c.heldUid) showToast(`📌 Holding "${card.name}" for next turn (draws 2 fresh cards).`);
  renderCombatUI();
  if (previewCardIdx === idx) showCardPreview(idx);
};

function pullEnemy(e) {
  const c = state.combat;
  if (!c || !e || e.hp <= 0) return false;
  if (e.row === 'back') {
    e.row = 'front';
    const pos = getEnemyFXPos(e.uid, 'front');
    AudioEngine.sfx.whoosh();
    queueUnitAnim(e.uid, 'anim-row-pull');
    spawnFloat(pos.x, pos.y - 34, '◄ PULLED!', '#38bdf8');
    logC(`◄ ${e.name} yanked into the FRONTLINE!`, 'gold');
    return true;
  }
  return false;
}

function pushEnemy(e) {
  const c = state.combat;
  if (!c || !e || e.hp <= 0) return false;
  if (e.row === 'front') {
    const backAllies = c.enemies.filter(x => x.hp > 0 && x.uid !== e.uid && x.row === 'back');
    const otherFront = c.enemies.filter(x => x.hp > 0 && x.uid !== e.uid && x.row === 'front');
    if (backAllies.length > 0 || otherFront.length > 0) {
      e.row = 'back';
      queueUnitAnim(e.uid, 'anim-row-push');
      if (otherFront.length === 0 && backAllies.length > 0) {
        backAllies[0].row = 'front';
        queueUnitAnim(backAllies[0].uid, 'anim-row-pull');
        logC(`► Shoved ${e.name} to Backline — ${backAllies[0].name} exposed in FRONTLINE!`, 'gold');
      } else {
        logC(`► Shoved ${e.name} into the BACKLINE!`, 'gold');
      }
      const pos = getEnemyFXPos(e.uid, 'back');
      spawnFloat(pos.x, pos.y - 34, '► SHOVED!', '#e0a84b');
      return true;
    }
    addEnemyBuff(e, 'rattled', 'Rattled', '🐸', 'violet', 2);
    drainEnemyMn(e, 3);
    const pos = getEnemyFXPos(e.uid, e.row);
    queueUnitAnim(e.uid, 'anim-hit-shake');
    spawnFloat(pos.x, pos.y - 34, '💥 WALL SLAM!', '#e0a84b');
    logC(`💥 ${e.name} slammed into the back wall (Rattled 2T & -3 MN)!`, 'gold');
    return true;
  }
  return false;
}

function calcCardDamage(card, target) {
  const c = state.combat;
  let total = 0;
  if (card.dice) {
    for (let i = 0; i < card.dice.count; i++) total += Math.floor(Math.random() * card.dice.sides) + 1;
    total += (card.dice.flat || 0);
  } else if (card.dmg) {
    total += card.dmg;
    if (card.scale) {
      const statKey = card.scale === 'main' ? (ITEMS[state.hero.equip.mainHand]?.scaleStat || 'str') : card.scale;
      total += Math.round(getStat(statKey) * (card.scaleMult || 1));
    }
  }
  if (card.blockDmg) total += Math.round((c.block || 0) * card.blockDmg);
  if (card.challengedBonus && target?.buffs?.some(b => b.id === 'challenged')) total += card.challengedBonus;
  return total + (c.bonusNextDmg || 0);
}

function playCard(idx) {
  const c = state.combat; if (!c || c.resolving || c.turnLocked) return;
  const card = c.hand[idx]; if (!card || c.ap < card.ap) return;
  const target = c.enemies.find(e => e.uid === c.targetUid && e.hp > 0);
  const living = c.enemies.filter(e => e.hp > 0);

  if (card.scope === 'FRONT') {
    if (!target) return;
    if (target.row === 'back' && c.enemies.some(e => e.hp > 0 && e.row === 'front')) {
      showToast('⚔ Melee blocked! Target a FRONTLINE enemy first.');
      return;
    }
  }
  if (card.scope === 'ANY' && !target) return;

  c.ap -= card.ap; c.hand.splice(idx, 1); if (c.heldUid === card.uid) c.heldUid = null; AudioEngine.sfx.card(); hideTT(); hideCardPreview();
  const anim = card.anim || 'slash';
  const hasAttack = !!(card.dmg || card.dice);
  const targets = card.scope === 'ALL' ? living : ((card.scope === 'FRONT' || card.scope === 'ANY') && target ? [target] : []);
  const hPos = getHeroFXPos();

  if (targets.length && (hasAttack || card.drain || card.bleed || card.blind || card.rattle || card.pull || card.push || card.wildLuck)) {
    const consumeBonus = hasAttack && c.bonusNextDmg > 0;
    if (card.rattle) AudioEngine.sfx.frog();
    targets.forEach(e => {
      if (card.bleed) addEnemyBuff(e, 'bleed', 'Bleeding', '🩸', 'bad', 2, card.bleed);
      if (card.blind) addEnemyBuff(e, 'blind', 'Blinded', '💨', 'bad', card.blind);
      if (card.rattle) addEnemyBuff(e, 'rattled', 'Rattled', '🐸', 'violet', card.rattle);
      if (hasAttack) {
        const dmgVal = calcCardDamage(card, e);
        hitEnemy(e, dmgVal, card.drain || 0, card.name, anim);
      } else if (card.drain) {
        const res = drainEnemyMn(e, card.drain);
        logC(`${card.name} → ${e.name}: -${res.drained} MN${res.overflow ? ` (+${res.overflow} Shatter)` : ''}`, 'player');
        setCombatBanner(`${card.name} → ${e.name}: -${card.drain} MN${res.overflow ? ` • ${res.overflow} Shatter!` : ''}`, res.overflow ? 'gold' : 'player');
      }
      if (e.hp > 0 && card.pull) pullEnemy(e);
      if (e.hp > 0 && card.push) pushEnemy(e);
      if (card.wildLuck) {
        const lk = getStat('luck');
        const roll = Math.floor(Math.random() * 4);
        if (roll === 0) {
          state.scraps += 6; AudioEngine.sfx.coin();
          if (e.hp > 0) hitEnemy(e, lk + 2, 0, 'Jackpot!', 'slam');
          spawnFloat(hPos.x, hPos.y - 34, '🎲 JACKPOT +6🪙', '#e0a84b');
          logC(`🎲 Wild LUCK (Jackpot!): +6 Scraps & bonus hit!`, 'gold');
        } else if (roll === 1) {
          const b = 6 + lk; c.block += b; AudioEngine.sfx.block();
          spawnFloat(hPos.x, hPos.y - 24, `🎲 +${b} BLK`, '#45b572');
          logC(`🎲 Wild LUCK (Fool's Guard!): +${b} Block!`, 'gold');
        } else if (roll === 2) {
          if (e.hp > 0) { addEnemyBuff(e, 'blind', 'Blinded', '💨', 'bad', 2); drainEnemyMn(e, 5 + lk); }
          logC(`🎲 Wild LUCK (Jester's Hex!): -${5 + lk} MN & Blind 2T!`, 'gold');
        } else {
          c.ap += 1; drawCards(1); AudioEngine.sfx.chime();
          spawnFloat(hPos.x, hPos.y - 28, '🎲 +1 AP & DRAW!', '#38bdf8');
          logC(`🎲 Wild LUCK (Hot Streak!): +1 AP & Draw 1 card!`, 'gold');
        }
      }
    });
    if (consumeBonus) c.bonusNextDmg = 0;
  }

  const selfParts = [];
  if (card.block) {
    const blk = card.block + (card.blockScale ? Math.floor(getStat(card.blockScale) / 2) : 0);
    c.block += blk;
    selfParts.push(`+${blk} Blk`);
    if (!hasAttack) { AudioEngine.sfx.block(); spawnWeaponAnim('guard', hPos.x, hPos.y); queueUnitAnim('hero', 'anim-guard-pulse'); }
    spawnFloat(hPos.x, hPos.y - 18, `+${blk} BLK`, '#45b572');
  }
  if (card.healHp || card.gainMn) {
    const hp = (card.healHp || 0) + (card.healScale ? getStat(card.healScale) : 0);
    const mn = (card.gainMn || 0) + (card.mnScale ? getStat(card.mnScale) : 0);
    healHero(hp, mn);
    if (hp) { selfParts.push(`+${hp} HP`); spawnFloat(hPos.x - 10, hPos.y - 32, `+${hp} HP`, '#45b572'); }
    if (mn) { selfParts.push(`+${mn} MN`); spawnFloat(hPos.x + 12, hPos.y - 8, `+${mn} MN`, '#38bdf8'); }
    if (!hasAttack) { AudioEngine.sfx.chime(); spawnWeaponAnim('heal', hPos.x, hPos.y); queueUnitAnim('hero', 'anim-guard-pulse'); }
  }
  if (card.dodgeBuff) {
    c.tempDodge += card.dodgeBuff;
    selfParts.push(`+${card.dodgeBuff}% Dodge`);
    queueUnitAnim('hero', 'anim-dodge-hop');
    spawnFloat(hPos.x, hPos.y - 36, `+${card.dodgeBuff}% DDG`, '#38bdf8');
  }
  if (card.nextDmg) {
    c.bonusNextDmg += card.nextDmg;
    selfParts.push(`+${card.nextDmg} Next Atk`);
  }
  if (card.draw) {
    drawCards(card.draw);
    selfParts.push(`Draw ${card.draw}`);
  }
  if (selfParts.length) {
    logC(`${card.name}: ${selfParts.join(', ')}`, card.sourceSlot === 'compGear' ? 'gold' : 'player');
    if (!hasAttack) setCombatBanner(`${card.name}: ${selfParts.join(', ')}`, 'player');
  }

  c.discard.push(card);
  checkFrontlineAdvance();
  checkCombatEnd();
  if (state.combat) renderCombatUI();
}

function endPlayerTurn() {
  const c = state.combat; if (!c || c.resolving || c.turnLocked) return;
  hideCardPreview();
  c.turnLocked = true;
  const sid = c.sessionId;
  const actingList = c.enemies.filter(x => x.hp > 0);
  renderCombatUI();

  let idx = 0;
  const stepEnemy = () => {
    const cur = state?.combat;
    if (!cur || cur.resolving || cur.sessionId !== sid) return;

    // Skip any enemy that died from bleed or earlier triggers
    while (idx < actingList.length && actingList[idx].hp <= 0) idx++;

    if (idx >= actingList.length || state.hero.hp <= 0) {
      cur.actingUid = null;
      if (state.hero.raceId === 'orc' && !cur.orcSurgeUsed && state.hero.hp > 0 && state.hero.hp <= state.hero.maxHp * 0.35) {
        cur.orcSurgeUsed = true; cur.orcSurgeTurns = 2; healHero(0, 6);
        setCombatBanner('🔥 ORC SURGE! +6 MN & +30% dmg (2T)', 'gold');
        logC('ORC SURGE! +6 MN & +30% dmg (2T)', 'gold');
      }
      if (state.hero.hp <= 0) {
        cur.resolving = true;
        const title = cur.enc.title;
        state.combat = null;
        clearCombatOverlays();
        setDockMode('explore');
        AudioEngine.startMusic('explore');
        triggerStrike(`Defeated in ${title}!`);
        return;
      }
      checkFrontlineAdvance();
      checkCombatEnd();
      if (state.combat && state.combat.sessionId === sid) {
        cur.turn++;
        startPlayerTurn();
      }
      return;
    }

    const e = actingList[idx++];
    cur.actingUid = e.uid;
    const hPos = getHeroFXPos();
    const ePos = getEnemyFXPos(e.uid, e.row);

    const bleed = e.buffs.find(b => b.id === 'bleed');
    if (bleed) {
      const bVal = bleed.val || 2;
      e.hp = Math.max(0, e.hp - bVal);
      spawnFloat(ePos.x, ePos.y - 24, `🩸 -${bVal}`, '#dc4c4c');
      logC(`${e.name} bleeds (-${bVal}).`, 'player');
      if (e.hp <= 0) {
        e.buffs = [];
        setCombatBanner(`${e.name} succumbed to Bleeding!`, 'player');
        renderCombatUI();
        setTimeout(stepEnemy, 360);
        return;
      }
    }

    const mv = getEnemyNextMove(e, cur.turn);
    if (mv.mnCost) e.mn = Math.max(0, e.mn - mv.mnCost);

    if (mv.type === 'guard') {
      e.block = (e.block || 0) + mv.block;
      cur.enemies.forEach(ally => { if (ally.uid !== e.uid && ally.hp > 0) ally.dmg += 2; });
      AudioEngine.sfx.block();
      spawnFloat(ePos.x, ePos.y - 20, `+${mv.block} BLK`, '#45b572');
      queueUnitAnim(e.uid, 'anim-guard-pulse');
      setCombatBanner(`🛡 ${e.name}: ${mv.name} (+${mv.block} Block)`, 'enemy');
      logC(`${e.name} uses ${mv.name}: +${mv.block} Block & bolsters allies!`, 'enemy');
    } else {
      queueUnitAnim(e.uid, 'anim-lunge-left');
      let raw = mv.dmg + (cur.auditedTurns > 0 ? 2 : 0);
      if (e.buffs.some(b => b.id === 'blind')) raw = Math.round(raw * 0.65);
      if (e.buffs.some(b => b.id === 'rattled')) raw = Math.round(raw * 0.8);
      const chaRead = getEnemyIntentIntel(e);
      const dodgeChance = Math.min(80, getDodge() + (chaRead.tier >= 3 ? 10 : 0));

      if (Math.random() * 100 < dodgeChance) {
        AudioEngine.sfx.dodge();
        queueUnitAnim('hero', 'anim-dodge-hop');
        spawnFloat(hPos.x, hPos.y - 24, 'DODGE!', '#38bdf8');
        setCombatBanner(`💨 Dodged ${e.name}'s ${mv.name}!`, 'player');
        logC(`${e.name} (${mv.name}) — DODGED!`, 'player');
      } else {
        let dmg = Math.max(1, raw - getDef());
        if (state.hero.raceId === 'dwarf') dmg = Math.max(1, Math.round(dmg * 0.85));
        const blk = Math.min(cur.block, dmg); cur.block -= blk; dmg -= blk;
        if (dmg > 0) {
          damageHero(dmg);
          AudioEngine.sfx.thud();
          spawnWeaponAnim('enemy_hit', hPos.x, hPos.y);
          queueUnitAnim('hero', 'anim-hit-shake');
          spawnFloat(hPos.x, hPos.y - 22, `-${dmg}`, '#dc4c4c');
          setCombatBanner(`${e.name} uses ${mv.name} (-${dmg} HP)`, 'enemy');
          logC(`${e.name} (${mv.name}): ${dmg} dmg`, 'enemy');
        } else {
          AudioEngine.sfx.block();
          spawnWeaponAnim('guard', hPos.x, hPos.y);
          queueUnitAnim('hero', 'anim-guard-pulse');
          spawnFloat(hPos.x, hPos.y - 22, 'BLOCKED!', '#45b572');
          setCombatBanner(`🛡 Blocked ${e.name}'s ${mv.name}!`, 'player');
          logC(`${e.name} — BLOCKED!`, 'player');
        }
        if (mv.audit) { cur.auditedTurns = 2; logC('You are MARKED by the Warden (+2 incoming dmg, 2T)!', 'enemy'); }
        if (mv.drain > 0) {
          const dr = Math.max(1, mv.drain - Math.floor(getStat('wis')/2));
          state.hero.mn = Math.max(0, state.hero.mn - dr);
          AudioEngine.sfx.drain();
          spawnFloat(hPos.x, hPos.y + 8, `-${dr} MN`, '#38bdf8');
          logC(`${e.name} drains ${dr} Manergy!`, 'enemy');
        }
      }
    }

    e.buffs = e.buffs.filter(b => { if (b.turns < 90) b.turns--; return b.turns > 0; });
    renderCombatUI();
    setTimeout(stepEnemy, state.hero.hp <= 0 ? 480 : 420);
  };

  setTimeout(stepEnemy, 120);
}

function pickEncounterDrop(enc) {
  const owned = new Set([...state.inventory, ...Object.values(state.hero.equip).filter(Boolean)]);
  if (enc.drop && (!owned.has(enc.drop) || enc.drop === 'ted_barrel' || enc.drop === 'relic_censer')) return enc.drop;
  if (enc.altDrops?.length) {
    const freshAlt = enc.altDrops.find(id => !owned.has(id));
    if (freshAlt) return freshAlt;
  }
  const freshPool = CH1_LOOT_POOL.filter(id => !owned.has(id));
  if (freshPool.length) return freshPool[Math.floor(Math.random() * freshPool.length)];
  return enc.drop || null;
}

function checkCombatEnd() {
  const c = state.combat; if (!c || c.resolving || c.enemies.some(e => e.hp > 0)) return;
  c.resolving = true;
  const enc = c.enc;
  state.combat = null;
  clearCombatOverlays();
  setDockMode('explore');
  AudioEngine.startMusic('explore'); AudioEngine.sfx.victory();
  if (state.hallucinate > 0) { state.hallucinate--; if (Math.random()*100 < 35 + getStat('luck')*8) awardNextLead(); }

  if (enc.isTutorial) {
    state.scraps += enc.scraps;
    const dropId = (state.hero.classId === 'rogue' || state.hero.classId === 'bard') ? 'squeaky_boots' : 'soup_pot';
    state.inventory.push(dropId);
    gainXP(enc.xp);
    finishOpeningTutorial(dropId);
    return;
  }

  if (enc.isBoss) {
    unlockAch('ch1_clear'); if (state.difficulty !== 'standard') unlockAch('ironman_clear');
    const q = state.quests.find(x => x.id === 'main'); if (q) q.done = true;
    state.materials = state.materials || { raw_iron: 0, sun_brass: 0, singing_stone: 0, crawler_chitin: 0, spitter_bile: 0, ogre_tallow: 0 };
    state.materials.raw_iron += 2;
    state.materials.sun_brass += 1;
    state.scraps += enc.scraps;
    state.flags.ch1_cleared = true;
    gainXP(enc.xp);
    const showCh1Summary = (opt) => {
      saveCampaign(true);
      const m = state.materials;
      const bondedNames = Object.keys(COMPANIONS).filter(k => state.companions[k]?.bonded).map(k => COMPANIONS[k].name);
      const matSummary = Object.values(MATERIALS)
        .filter(mt => (m[mt.id] || 0) > 0)
        .map(mt => `<span class="pill" style="border-color:var(--moss); color:#dff6ff;">${mt.name} x${m[mt.id]}</span>`).join(' ') || '<span style="color:var(--muted);">None gathered yet</span>';
      const dilTxt = opt ? `<strong>${opt.choiceKey ? opt.choiceKey.toUpperCase() : (opt.choice || '').toUpperCase()}</strong> — ${opt.summary}` : 'Unresolved';
      setEventUI('Chapter I Complete: Descent to The Buried Streets', 'Auto-Saved • Chapter II Ready',
        `<div class="ch1-summary-card">
          <p>The Blind Warden collapses into ancient brass dust, unsealing the wide stone stairs descending into <strong>Chapter II: The Buried Streets</strong>. (+2 Raw Iron, +1 Sun-Brass, +${enc.scraps} Scraps)</p>
          <div class="ch1-sum-grid">
            <div><span class="ch1-lbl">Hero:</span> Lv ${state.hero.level} ${CLASSES[state.hero.classId].name} (${RACES[state.hero.raceId].name})</div>
            <div><span class="ch1-lbl">Leads & Strikes:</span> ${state.leads}/5 Leads • ${state.strikes}/${state.maxStrikes} Strikes</div>
            <div><span class="ch1-lbl">Allies:</span> ${bondedNames.length ? bondedNames.join(', ') : 'Solo'}</div>
            <div><span class="ch1-lbl">Scraps:</span> ${state.scraps} Carried • ${state.stashedScraps} Banked</div>
          </div>
          <div style="font-size:12px;"><span class="ch1-lbl">Dilemma I:</span> ${dilTxt}</div>
          <div style="display:flex; gap:5px; flex-wrap:wrap; align-items:center; font-size:11.5px;"><span class="ch1-lbl">Stockpiled for Ch. II Forge & Witch:</span> ${matSummary}</div>
        </div>`,
        [
          { text: "🧭 Continue Exploring The King's Pit (Prepare & Gather for Ch. II)", fn: () => presentPathways('The upper Vaults are quieter now, while the humming stairs to The Buried Streets await.') },
          { text: '💾 Save & Open Journal (Copy Save JSON)', fn: () => { saveCampaign(true); openJournal('save'); } },
          { text: '🏠 Save & Return to Title', fn: () => { saveCampaign(true); switchScreen('title'); } }
        ]);
    };
    if (typeof Reactions !== 'undefined' && !state.dilemmas?.scent_in_moss) {
      Reactions.showDilemma1(showCh1Summary);
    } else {
      showCh1Summary(state.dilemmas?.scent_in_moss);
    }
    return;
  }

  const cls = state.hero.classId;
  if (cls === 'true_priest') {
    const mn = 10 * state.hero.level, xpB = 15 * state.hero.level;
    setEventUI(`Victory: ${enc.title}`, 'Bury the Fallen', `Gained ${enc.xp} XP. Bury the fallen instead of looting.`,
      [{ text: `✝ Bury Corpses (+${mn} MN, +${xpB} Bonus XP)`, fn: () => { healHero(0, mn); gainXP(xpB); presentPathways('You lay the fallen to rest.'); } }]);
  } else if (cls === 'anti_priest') {
    const hp = 10 * state.hero.level, xpB = 15 * state.hero.level;
    setEventUI(`Victory: ${enc.title}`, 'Sacred Pyre', `Gained ${enc.xp} XP. Burn the fallen instead of looting.`,
      [{ text: `🔥 Burn Corpses (+${hp} HP, +${xpB} Bonus XP)`, fn: () => { healHero(hp, 0); gainXP(xpB); presentPathways('Sacred smoke curls into the vents.'); } }]);
  } else {
    const scrapGain = cls === 'rogue' ? Math.round(enc.scraps * 1.25) : enc.scraps;
    state.scraps += scrapGain;
    let dropTxt = '';
    const dropId = pickEncounterDrop(enc);
    if (dropId && (dropId === 'ted_barrel' || dropId === 'relic_censer' || Math.random() < 0.78 + getStat('luck') * 0.04)) {
      state.inventory.push(dropId);
      dropTxt = ` Looted: <strong>${ITEMS[dropId].name}</strong> (${SLOT_LABELS[ITEMS[dropId].slot]})!`;
    }
    state.materials = state.materials || { raw_iron: 0, sun_brass: 0, singing_stone: 0, crawler_chitin: 0, spitter_bile: 0, ogre_tallow: 0 };
    const scavChance = Math.min(0.95, 0.50 + getStat('dex') * 0.05 + getStat('luck') * 0.04);
    const scavFound = [];
    enc.units.forEach(uKey => {
      const mId = ENEMY_TEMPLATES[uKey]?.scavengeMat;
      if (mId && MATERIALS[mId] && Math.random() < scavChance) {
        state.materials[mId] = (state.materials[mId] || 0) + 1;
        scavFound.push(MATERIALS[mId].name);
      }
    });
    const scavTxt = scavFound.length ? ` Scavenged: <strong style="color:var(--moss);">${scavFound.join(', ')}</strong>!` : '';
    setEventUI(`Victory: ${enc.title}`, 'Looted', `Gained ${enc.xp} XP & ${scrapGain} Scraps${cls === 'rogue' ? ' (Slippery Fingers +25%)' : ''}.${dropTxt}${scavTxt}`,
      [{ text: 'Continue Exploring', fn: () => presentPathways('You scan the corridors ahead.') }]);
  }
  gainXP(enc.xp);
}

function logC(msg, cls = '') { if (!state.combat) return; state.combat.log.unshift({ msg, cls }); if (state.combat.log.length > 25) state.combat.log.pop(); }

function renderCombatUI() {
  const c = state.combat; if (!c) return;
  updateHUD();
  const h = state.hero, locked = !!c.turnLocked;
  const hBuffs = [];
  if (h.mn / h.maxMn >= 0.8) hBuffs.push({ t: '⚡ CHARGED', cls: 'gold', desc: '≥80% Manergy: +1 AP.' });
  if (h.mn <= 0) hBuffs.push({ t: '☠ EXHAUSTED', cls: 'bad', desc: '0 MN: 1 AP, -2 rolls, NO passive WIS regen!' });
  if (c.block > 0) hBuffs.push({ t: `🛡 BLK ${c.block}`, cls: 'good', desc: `Blocks ${c.block} damage.` });
  if (c.tempDodge > 0) hBuffs.push({ t: `💨 +${c.tempDodge}% DDG`, cls: 'moss', desc: `Total Dodge this turn: ${getDodge()}%.` });
  if (c.bonusNextDmg > 0) hBuffs.push({ t: `⚔ +${c.bonusNextDmg} NEXT`, cls: 'gold', desc: `+${c.bonusNextDmg} damage on your next attack.` });
  if (c.auditedTurns > 0) hBuffs.push({ t: `👁 MARKED ${c.auditedTurns}T`, cls: 'bad', desc: '+2 incoming damage.' });
  if (c.orcSurgeTurns > 0) hBuffs.push({ t: `🔥 SURGE ${c.orcSurgeTurns}T`, cls: 'gold', desc: '+30% dmg & healing.' });

  document.getElementById('combat-hero-hud').innerHTML = `
    <div style="display:flex; justify-content:space-between; font-size:12px;">
      <strong class="display" style="color:var(--gold);">Lv ${h.level} ${CLASSES[h.classId].name}</strong>
      <span style="color:var(--muted);">${RACES[h.raceId].name}</span>
    </div>
    <div class="buff-tray">${hBuffs.map(b => `<span class="buff-pill ${b.cls}" data-tt-title="${b.t}" data-tt-body="${b.desc}">${b.t}</span>`).join('') || '<span style="font-size:10px; color:var(--muted);">No active statuses</span>'}</div>
  `;
  document.getElementById('combat-hero-sprite').innerHTML = svgHero(h.classId, h.raceId, h.equip);
  document.getElementById('combat-comp-sprite').innerHTML = (state.activeCompanion && state.companions[state.activeCompanion]?.bonded) ? svgCompanion(state.activeCompanion) : '';

  const renderCol = (row, title) => {
    const units = c.enemies.filter(e => e.row === row);
    return `<div class="col-label">${title}</div>` + units.map(e => {
      const dead = e.hp <= 0, isT = c.targetUid === e.uid && !dead, isAct = c.actingUid === e.uid && !dead;
      const mv = getEnemyNextMove(e, c.turn);
      const nextMv = getEnemyNextMove(e, c.turn + 1);
      const intel = getEnemyIntentIntel(e);
      let intTxt = '?', intCls = 'cryptic';
      let intBody = `CHA ${intel.effCha} vs Cunning ${intel.cunning} (Need CHA ${intel.cunning}+ for Move Type).`;
      if (intel.tier >= 3) {
        intTxt = mv.type === 'guard' ? `★ 🛡 ${mv.name}` : `★ ⚔ ${mv.name} • ${mv.dmg}`;
        intCls = mv.type;
        intBody = `${mv.desc} | ★ Telegraphed (CHA ${intel.effCha} vs Cunning ${intel.cunning}): Next turn → ${nextMv.name}. (+10% Dodge vs this foe!)`;
      } else if (intel.tier >= 2) {
        intTxt = mv.type === 'guard' ? `🛡 ${mv.name}` : `⚔ ${mv.name} • ${mv.dmg}`;
        intCls = mv.type;
        intBody = `${mv.desc} (CHA ${intel.effCha} vs Cunning ${intel.cunning} • Need +${4 - intel.margin} CHA for Next-Turn Read & +10% Dodge).`;
      } else if (intel.tier >= 1) {
        const typeIcons = { atk: '⚔ Attack', special: '⚠ Heavy', drain: '💧 Drain', guard: '🛡 Guard' };
        intTxt = typeIcons[mv.type] || '⚔ Attack';
        intCls = mv.type;
        intBody = `Move Type Read (CHA ${intel.effCha} vs Cunning ${intel.cunning}). Reach CHA ${intel.cunning + 2}+ for exact move & damage.`;
      }
      return `<div class="enemy-unit ${isT ? 'targeted' : ''} ${isAct ? 'acting-enemy' : ''} ${dead ? 'dead' : ''}" data-uid="${e.uid}" onclick="selectEnemy('${e.uid}')">
        ${isT ? '<span class="target-reticle">🎯 TARGET</span>' : ''}
        <div class="enemy-top-row">
          <span class="enemy-name">${e.name}</span>
          <span class="intent-badge ${intCls}" data-tt-title="Upcoming Move" data-tt-body="${intBody}">${intTxt}</span>
        </div>
        <div class="enemy-mid-row">
          <div class="enemy-sprite-mini">${svgEnemy(e.sprite)}</div>
          <div class="enemy-bars">
            <div class="mini-bar-wrap"><span style="color:var(--crimson); font-size:10px; width:18px;">HP</span><div class="mini-bar" style="flex:1;"><div style="background:var(--crimson); width:${(e.hp/e.maxHp)*100}%;"></div></div><span style="font-size:10.5px;">${e.hp}/${e.maxHp}</span></div>
            <div class="mini-bar-wrap" data-tt-title="Enemy Manergy" data-tt-body="At 0 MN, enemy is Demoralized and excess Manergy drain deals direct Shatter HP damage!"><span style="color:var(--moss); font-size:10px; width:18px;">MN</span><div class="mini-bar" style="flex:1;"><div style="background:var(--moss); width:${(e.mn/e.maxMn)*100}%;"></div></div><span style="font-size:10.5px;">${e.mn}/${e.maxMn}</span></div>
          </div>
        </div>
        <div class="buff-tray">${e.block > 0 ? `<span class="buff-pill good">🛡 ${e.block}</span>` : ''}${e.buffs.map(b => {
          const bDesc = b.id === 'demoralized' ? '0 MN: Specials disabled, -35% dmg. Excess MN drain deals direct Shatter HP damage!' : (b.id === 'rattled' ? `-20% outgoing damage (${b.turns}T left).` : (b.turns < 90 ? b.turns + 'T left' : 'Active'));
          return `<span class="buff-pill ${b.kind}" data-tt-title="${b.name}" data-tt-body="${bDesc}">${b.icon} ${b.name}</span>`;
        }).join('')}</div>
      </div>`;
    }).join('');
  };
  document.getElementById('col-frontline').innerHTML = renderCol('front', 'FRONTLINE (MELEE)');
  document.getElementById('col-backline').innerHTML = renderCol('back', 'BACKLINE (RANGED)');

  const a = CLASSES[h.classId].anchor, totMoss = Object.values(state.mossBag).reduce((s, v) => s + v, 0);
  const cDis = locked || c.usedAnchors.class || c.anchorCd > 0 || c.ap < a.ap || h.mn < a.mn;
  const cTag = c.anchorCd > 0 ? `<span class="status-tag cd">CD ${c.anchorCd}T</span>` : (c.usedAnchors.class ? `<span class="status-tag used">USED</span>` : `<span class="status-tag">${a.ap}AP/${a.mn}M</span>`);
  document.getElementById('ui-anchors-list').innerHTML = `
    <button class="btn anchor-btn btn-gold" onclick="playAnchor('class')" ${cDis ? 'disabled' : ''} data-tt-title="${a.name}" data-tt-sub="${a.ap} AP • ${a.mn} MN • ${a.cd}T CD" data-tt-body="${a.desc}"><span>★ ${a.name}</span>${cTag}</button>
    <button class="btn anchor-btn" onclick="playAnchor('guard')" ${locked || c.usedAnchors.guard || c.ap < 1 ? 'disabled' : ''} data-tt-title="Guard" data-tt-sub="1 AP • 1x/Turn" data-tt-body="Gain ${5 + Math.floor(getStat('str')/2) + getGuardBonus()} Block (5 + STR/2 + gear bonus)."><span>🛡 Guard</span>${c.usedAnchors.guard ? '<span class="status-tag used">USED</span>' : '<span class="status-tag">1 AP</span>'}</button>
    <button class="btn anchor-btn btn-moss" onclick="playAnchor('moss')" ${locked || c.usedAnchors.moss || c.ap < 1 || totMoss <= 0 ? 'disabled' : ''} data-tt-title="Eat Moss" data-tt-sub="1 AP • 1x/Turn" data-tt-body="Eat carried moss (breaks Exhaustion!)."><span>🌿 Moss (${totMoss})</span>${c.usedAnchors.moss ? '<span class="status-tag used">USED</span>' : '<span class="status-tag">1 AP</span>'}</button>
  `;

  const beltItems = [];
  if (h.equip.belt && ITEMS[h.equip.belt]?.refillable) {
    const ch = state.vialCharges[h.equip.belt] || 0;
    beltItems.push(`<button class="btn belt-btn vial" onclick="useBeltItem('vial','${h.equip.belt}')" ${locked || c.ap < 1 || ch <= 0 ? 'disabled' : ''} data-tt-title="${ITEMS[h.equip.belt].name}" data-tt-sub="1 AP • ${ch}/1" data-tt-body="${ITEMS[h.equip.belt].desc}"><span>🧪 Grease</span><span class="status-tag">${ch}/1</span></button>`);
  }
  const consCounts = {};
  state.inventory.forEach(id => { if (ITEMS[id]?.slot === 'consumable') consCounts[id] = (consCounts[id] || 0) + 1; });
  Object.entries(consCounts).forEach(([id, qty]) => {
    const it = ITEMS[id];
    beltItems.push(`<button class="btn belt-btn" onclick="useBeltItem('cons','${id}')" ${locked || c.ap < 1 ? 'disabled' : ''} data-tt-title="${it.name}" data-tt-sub="1 AP • x${qty}" data-tt-body="${it.desc}"><span>${it.name.split(' ')[1] || it.name}</span><span class="status-tag">x${qty}</span></button>`);
  });
  document.getElementById('ui-belt-list').innerHTML = beltItems.join('') || '<div style="font-size:11.5px; color:var(--muted);">No belt items.</div>';

  const endBtn = document.getElementById('btn-end-turn');
  if (endBtn) {
    endBtn.disabled = locked;
    endBtn.textContent = locked ? 'Enemy Turn...' : 'End Turn »';
  }

  let pips = `<span style="color:var(--gold); margin-right:3px;">AP ${c.ap}/${c.maxAp}</span>`;
  for (let i = 0; i < c.maxAp; i++) pips += `<span class="ap-pip ${i < c.ap ? 'filled' : ''}"></span>`;
  document.getElementById('ui-ap-pips').innerHTML = pips;
  document.getElementById('ui-deck-info').textContent = `Deck: ${c.deck.length} • Disc: ${c.discard.length}`;

  const handEl = document.getElementById('ui-hand-row'); handEl.innerHTML = '';
  c.hand.forEach((card, idx) => {
    const canPlay = !locked && c.ap >= card.ap;
    const isHeld = c.heldUid === card.uid;
    const blkHint = card.blockDmg ? ` [Current Block: +${Math.round((c.block || 0) * card.blockDmg)}]` : '';
    const el = document.createElement('div');
    el.className = `game-card ${canPlay ? '' : 'disabled'} ${isHeld ? 'is-held' : ''}`;
    el.dataset.ttTitle = card.name;
    el.dataset.ttSub = `${card.ap} AP • ${card.scope}${card.sourceName ? ' • ' + card.sourceName : ''}`;
    el.dataset.ttBody = card.desc + blkHint;
    el.innerHTML = `
      <div class="card-bar bar-${card.bar}">
        <span>⚡ ${card.ap} AP</span>
        <span style="display:inline-flex; align-items:center; gap:4px;">
          <span>${card.scope}</span>
          <button class="card-hold-btn ${isHeld ? 'held' : ''}" ${locked ? 'disabled' : ''} onclick="toggleHoldCard(${idx}, event)" title="${isHeld ? 'Unpin card' : 'Hold this card for next turn (keeps 3-card hand)'}">📌</button>
        </span>
      </div>
      <div class="card-name">${card.name}</div>
      <div class="card-icon">${svgIcon(card.icon)}</div>
      <div class="card-pills">${(card.pills||[]).map(p=>`<span class="pill">${p}</span>`).join('')}</div>
      <div class="card-source-foot ${card.isBare ? 'bare' : ''}">${slotBadgeIcon(card.sourceSlot, 11)}<span>${isHeld ? 'HELD • ' : ''}${card.sourceName || ''}</span></div>`;
    attachCardSwipe(el, idx, canPlay);
    handEl.appendChild(el);
  });
  document.getElementById('ui-combat-feed').innerHTML = c.log.map(l => `<div class="feed-item ${l.cls}">${l.msg}</div>`).join('');
  flushPendingUnitAnims();
}
