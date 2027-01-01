/* ============================================================================
   9. 5-TILE TACTICAL CORRIDOR COMBAT + RANGE BANDS + VAULT-SWAP + COLLISION BONKS
   ============================================================================ */
let previewCardIdx = null;
let swipeState = null;
let combatSessionId = 0;
let pendingMoveCardIdx = null;
let hoveredCardIdx = null;
let stowSelectMode = false;

function setCombatBanner(text, kind = '') {
  const el = document.getElementById('combat-banner');
  if (!el) return;
  if (!text) { el.className = 'combat-banner'; el.textContent = ''; return; }
  el.textContent = text;
  el.className = `combat-banner active ${kind}`;
  clearTimeout(el._t);
  el._t = setTimeout(() => { el.classList.remove('active'); }, 2300);
}

let _heroPoseTimer = null;

function getHeroRestingPose() {
  const h = state?.hero, c = state?.combat;
  if (!h || !c) return 'idle';
  if (h.mn <= 0 || (h.maxHp > 0 && h.hp / h.maxHp <= 0.25)) return 'exhausted';
  if (c.braced || (c.block || 0) >= 8) return 'guard';
  return 'idle';
}

function getHeroActivePose() {
  const c = state?.combat;
  if (c && c.heroPose && c.heroPoseUntil && Date.now() < c.heroPoseUntil) return c.heroPose;
  return getHeroRestingPose();
}

function triggerHeroPose(pose, durationMs = 480) {
  const c = state?.combat, h = state?.hero;
  if (!c || !h) return;
  c.heroPose = pose;
  c.heroPoseUntil = Date.now() + durationMs;
  const el = document.getElementById('combat-hero-sprite');
  if (el && typeof svgHero === 'function') {
    el.innerHTML = svgHero(h.classId, h.raceId, h.equip, pose);
  }
  if (_heroPoseTimer) clearTimeout(_heroPoseTimer);
  _heroPoseTimer = setTimeout(() => {
    if (!state?.combat) return;
    if (Date.now() + 10 >= (state.combat.heroPoseUntil || 0)) {
      state.combat.heroPose = null;
      const box = document.getElementById('combat-hero-sprite');
      if (box && state.hero && typeof svgHero === 'function') {
        box.innerHTML = svgHero(state.hero.classId, state.hero.raceId, state.hero.equip, getHeroRestingPose());
      }
    }
  }, durationMs + 15);
}

function resolveHeroAttackPose(anim, label) {
  const mhId = state?.hero?.equip?.mainHand;
  const mhItem = mhId && typeof ITEMS !== 'undefined' ? ITEMS[mhId] : null;
  const meta = mhId && typeof GEAR_ANCHOR_META !== 'undefined' ? GEAR_ANCHOR_META[mhId] : null;
  if (anim === 'projectile' || anim === 'shockwave' || meta?.rangedStyle) return 'attack_ranged';
  if (mhItem?.twoHanded || meta?.twoHanded || anim === 'slam') return 'attack_heavy';
  return 'attack_melee';
}

function queueUnitAnim(targetKey, animCls) {
  if (!state?.combat) return;
  state.combat.pendingAnims = state.combat.pendingAnims || [];
  state.combat.pendingAnims.push({ targetKey, animCls });
  if (targetKey === 'hero') {
    if (animCls === 'anim-hit-shake') triggerHeroPose('hurt', 520);
    else if (animCls === 'anim-vault-left' || animCls === 'anim-vault-right' || animCls === 'anim-swap-left' || animCls === 'anim-swap-right' || animCls === 'anim-dodge-hop') triggerHeroPose('vault_leap', 480);
    else if (animCls === 'anim-guard-pulse' && !(state.combat.heroPoseUntil > Date.now())) triggerHeroPose('guard', 500);
  }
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
  pendingMoveCardIdx = null;
  stowSelectMode = false;
  hoveredCardIdx = null;
  stowSelectMode = false;
  hideCardPreview();
  cleanupSwipePortal();
  hideTouchInspector();
  hideTT();
  setCombatBanner('');
}

function safeAffSum(prop) {
  return (typeof getAfflictionSum === 'function') ? getAfflictionSum(prop) : 0;
}

/* ==================== RANGE BANDS & SPATIAL HELPERS ==================== */
function getCardRange(card) {
  if (!card) return null;
  if (Array.isArray(card.range)) return card.range;
  if (card.scope === 'SELF') return null;
  if (card.scope === 'FRONT') return [1, 1];
  if (card.scope === 'ALL') return [1, 4];
  if (card.bar === 'ranged') return [2, 3];
  return [1, 4];
}

function formatRangeBadge(card) {
  const r = getCardRange(card);
  if (!r) return card.moveChoice ? 'MOVE' : 'SELF';
  if (card.scope === 'ALL') return (r[0] === 1 && r[1] === 4) ? 'ALL' : `ALL D${r[0]}-${r[1]}`;
  if (r[0] === r[1]) return `D${r[0]}`;
  return `D${r[0]}-${r[1]}`;
}

function tileDist(t1, t2) { return Math.abs((t1 || 1) - (t2 || 1)); }

function getTileTerrain(tile) {
  return state?.combat?.terrain?.[tile] || null;
}

function getTileElevation(tile) {
  const t = getTileTerrain(tile);
  return (t && typeof TERRAIN_TYPES !== 'undefined' && TERRAIN_TYPES[t]) ? (TERRAIN_TYPES[t].elev || 0) : 0;
}

function getEffectiveRange(baseRange, fromTile, toTile) {
  if (!baseRange) return null;
  const minR = baseRange[0], baseMax = baseRange[1];
  if (baseMax <= 1) return [minR, baseMax];
  const elevDiff = getTileElevation(fromTile) - getTileElevation(toTile);
  const effMax = Math.max(minR, Math.min(4, baseMax + elevDiff));
  return [minR, effMax];
}

function rollEncounterTerrain(enc, heroTile, distIdOverride = null) {
  if (enc?.terrainPreset) return { ...enc.terrainPreset };
  const distId = distIdOverride || state?.currentDistrict || 'sluices';
  const pool = (typeof DISTRICT_TERRAIN_POOLS !== 'undefined' && DISTRICT_TERRAIN_POOLS[distId])
    ? [...DISTRICT_TERRAIN_POOLS[distId]]
    : ['grease', 'vent_hp'];
  const tiles = [1, 2, 3, 4, 5].sort(() => Math.random() - 0.5);
  const out = {};
  const picks = pool.length >= 2 ? [pool[0], pool[1]] : [pool[0], pool[0]];
  let pIdx = 0;
  for (const tNum of tiles) {
    if (pIdx >= picks.length) break;
    const pick = picks[pIdx];
    if (tNum === heroTile && (pick === 'spikes' || pick === 'grease' || pick === 'scorched')) continue;
    out[tNum] = pick;
    pIdx++;
  }
  return out;
}

function hasLivingBoss() {
  return !!state?.combat?.enemies?.some(e => e.hp > 0 && e.isBoss);
}

function addWardenSound(amt, reason = '') {
  const c = state?.combat;
  if (!c || !hasLivingBoss()) return;
  const before = c.wardenSound || 0;
  c.wardenSound = Math.max(0, Math.min(3, before + amt));
  if (c.wardenSound !== before && amt > 0) {
    logC(`🔊 Warden Sound Lock ${c.wardenSound}/3${reason ? ` (${reason})` : ''}!`, c.wardenSound >= 3 ? 'enemy' : 'gold');
  }
}

function triggerTerrainEntryForHero(dir, alreadySlid = false, fromVaultSwap = false) {
  const c = state?.combat;
  if (!c || state.hero.hp <= 0) return;
  const t = getTileTerrain(c.heroTile);
  if (!t) return;
  const hPos = getHeroFXPos();

  if (t === 'spikes') {
    const spikeDmg = 4;
    damageHero(spikeDmg);
    AudioEngine.sfx.thud();
    queueUnitAnim('hero', 'anim-hit-shake');
    spawnFloat(hPos.x, hPos.y - 26, `▲ SPIKES -${spikeDmg}!`, '#dc4c4c');
    logC(`▲ SPIKED GRATE (Tile ${c.heroTile}): Pierced for -${spikeDmg} HP (ignores Block)!`, 'enemy');
    return;
  }

  if (t === 'grease' && !alreadySlid && dir) {
    const nextTile = c.heroTile + dir;
    if (nextTile < 1 || nextTile > 5) {
      if (!fromVaultSwap) applyCollisionBonkToHero('Slid on Grease into the corridor wall');
      return;
    }
    const occ = getOccupantAt(nextTile);
    if (occ === null) {
      c.heroTile = nextTile;
      AudioEngine.sfx.whoosh();
      queueUnitAnim('hero', dir > 0 ? 'anim-step-right' : 'anim-step-left');
      spawnFloat(hPos.x, hPos.y - 34, '🛢 SLIP!', '#e0a84b');
      logC(`🛢 GREASE SLICK: You skid +1 tile onto Tile ${nextTile}!`, 'gold');
      triggerTerrainEntryForHero(dir, true, false);
    } else if (!fromVaultSwap && occ !== 'hero' && occ !== 'wall') {
      applyCollisionBonkToHero(`Skidded on Grease into ${occ.name}`);
      applyCollisionBonkToEnemy(occ, 'GREASE BONK!');
    }
  }
}

function triggerTerrainEntryForEnemy(e, dir, alreadySlid = false, fromPlayerPush = false) {
  const c = state?.combat;
  if (!c || !e || e.hp <= 0) return;
  const t = getTileTerrain(e.tile);
  if (!t) return;
  const pos = getEnemyFXPos(e.uid, e.tile);

  if (t === 'spikes') {
    const perkB = (fromPlayerPush && hasPerk('impact_master')) ? 3 : 0;
    const spikeDmg = 4 + perkB;
    e.hp = Math.max(0, e.hp - spikeDmg);
    AudioEngine.sfx.thud();
    queueUnitAnim(e.uid, 'anim-hit-shake');
    spawnFloat(pos.x, pos.y - 28, `▲ SPIKES -${spikeDmg}!`, '#dc4c4c');
    logC(`▲ SPIKED GRATE (Tile ${e.tile}): ${e.name} takes ${spikeDmg} PIERCING dmg${perkB ? ' (Impact Master!)' : ''}!`, 'gold');
    return;
  }

  if (t === 'grease' && !alreadySlid && dir) {
    const nextTile = e.tile + dir;
    if (nextTile < 1 || nextTile > 5) {
      applyCollisionBonkToEnemy(e, 'GREASE SLAM!');
      if (e.hp > 0) addEnemyBuff(e, 'rattled', 'Rattled', '🐸', 'violet', 2);
      logC(`🛢 GREASE WALL SLAM! ${e.name} skids into the wall!`, 'gold');
      return;
    }
    const occ = getOccupantAt(nextTile);
    if (occ === null) {
      e.tile = nextTile;
      AudioEngine.sfx.whoosh();
      queueUnitAnim(e.uid, dir > 0 ? 'anim-row-push' : 'anim-row-pull');
      spawnFloat(pos.x, pos.y - 32, '🛢 SLIP!', '#e0a84b');
      logC(`🛢 GREASE SLICK: ${e.name} skids +1 tile onto Tile ${nextTile}!`, 'gold');
      triggerTerrainEntryForEnemy(e, dir, true, fromPlayerPush);
    } else if (occ === 'hero') {
      applyCollisionBonkToEnemy(e, 'GREASE BONK!');
      applyCollisionBonkToHero(`${e.name} skidded on Grease into you`);
    } else if (occ && occ !== 'wall') {
      applyCollisionBonkToEnemy(e, 'GREASE BONK!');
      applyCollisionBonkToEnemy(occ, 'GREASE BONK!');
      logC(`🛢 GREASE BONK! ${e.name} skids straight into ${occ.name}!`, 'gold');
    }
  }
}

function isEnemyInCardRange(card, e) {
  const c = state?.combat;
  if (!c || !e || e.hp <= 0) return false;
  const baseR = getCardRange(card);
  if (!baseR) return true;
  const r = getEffectiveRange(baseR, c.heroTile, e.tile);
  const d = tileDist(c.heroTile, e.tile);
  return d >= r[0] && d <= r[1];
}

function getValidTargetsForCard(card) {
  const c = state?.combat;
  if (!c || !card) return [];
  const living = c.enemies.filter(e => e.hp > 0);
  if (card.scope === 'SELF') return [];
  return living.filter(e => isEnemyInCardRange(card, e));
}

function getOccupantAt(tile) {
  const c = state?.combat;
  if (!c || tile < 1 || tile > 5) return 'wall';
  if (c.heroTile === tile) return 'hero';
  const en = c.enemies.find(e => e.hp > 0 && e.tile === tile);
  return en || null;
}

function updateHeroFacing() {
  const c = state?.combat;
  if (!c) return;
  const t = c.enemies.find(e => e.uid === c.targetUid && e.hp > 0) || c.enemies.find(e => e.hp > 0);
  if (t && t.tile !== c.heroTile) {
    c.heroFacing = t.tile < c.heroTile ? 'left' : 'right';
  }
}

function applyTileRangeHighlights(card = null) {
  const c = state?.combat;
  const tiles = document.querySelectorAll('#combat-lane .lane-tile');
  tiles.forEach(tEl => {
    tEl.classList.remove('tile-in-range', 'tile-step-opt', 'tile-swap-opt');
    if (!c || c.turnLocked || c.resolving) return;
    const tNum = Number(tEl.dataset.tile);
    const d = tileDist(c.heroTile, tNum);
    if (card) {
      if (card.moveChoice) {
        if (d === 1) {
          const occ = getOccupantAt(tNum);
          tEl.classList.add(occ && occ !== 'hero' ? 'tile-swap-opt' : 'tile-step-opt');
        }
      } else {
        const baseR = getCardRange(card);
        const r = getEffectiveRange(baseR, c.heroTile, tNum);
        if (r && d >= r[0] && d <= r[1]) tEl.classList.add('tile-in-range');
      }
    } else if (pendingMoveCardIdx !== null) {
      if (d === 1) {
        const occ = getOccupantAt(tNum);
        tEl.classList.add(occ && occ !== 'hero' ? 'tile-swap-opt' : 'tile-step-opt');
      }
    }
  });
}

/* ==================== CARD PREVIEW & MOVE DIRECTION PICKER ==================== */
function hideCardPreview() {
  previewCardIdx = null;
  pendingMoveCardIdx = null;
  const bar = document.getElementById('card-preview-bar');
  if (bar) { bar.classList.remove('active'); bar.innerHTML = ''; }
  document.querySelectorAll('.game-card.selected-preview').forEach(el => el.classList.remove('selected-preview'));
  applyTileRangeHighlights(null);
}

function showMoveChoiceBar(idx) {
  const c = state?.combat;
  if (!c || !c.hand[idx] || c.turnLocked) return;
  const card = c.hand[idx];
  pendingMoveCardIdx = idx;
  previewCardIdx = idx;
  document.querySelectorAll('.game-card').forEach((el, i) => el.classList.toggle('selected-preview', i === idx));
  applyTileRangeHighlights(card);

  const leftTile = c.heroTile - 1, rightTile = c.heroTile + 1;
  const leftOcc = leftTile >= 1 ? getOccupantAt(leftTile) : 'wall';
  const rightOcc = rightTile <= 5 ? getOccupantAt(rightTile) : 'wall';
  const leftLbl = leftTile < 1 ? 'Wall' : (leftOcc && leftOcc !== 'hero' ? `◄ Vault-Swap T${leftTile}` : `◄ Step to T${leftTile}`);
  const rightLbl = rightTile > 5 ? 'Wall' : (rightOcc && rightOcc !== 'hero' ? `► Vault-Swap T${rightTile}` : `► Step to T${rightTile}`);

  const bar = document.getElementById('card-preview-bar');
  if (!bar) return;
  bar.innerHTML = `
    <div class="cpb-info">
      <div class="cpb-title">
        <span>👣 ${card.name}</span>
        <span class="pill" style="border-color:var(--moss); color:var(--moss);">⚡ ${card.ap} AP</span>
      </div>
      <div class="cpb-desc">${card.desc}</div>
      <div class="cpb-hint">Pick a direction below — or click an adjacent highlighted tile on the floor!</div>
    </div>
    <div class="cpb-actions">
      <button class="btn btn-sm btn-moss" ${leftTile < 1 ? 'disabled' : ''} onclick="resolveMoveCard(${idx}, -1)">${leftLbl}</button>
      <button class="btn btn-sm btn-moss" ${rightTile > 5 ? 'disabled' : ''} onclick="resolveMoveCard(${idx}, 1)">${rightLbl}</button>
      <button class="btn btn-sm" onclick="hideCardPreview()">✕</button>
    </div>
  `;
  bar.classList.add('active');
}

function showCardPreview(idx) {
  const c = state?.combat;
  if (!c || !c.hand[idx]) { hideCardPreview(); return; }
  const card = c.hand[idx];
  const validTargets = getValidTargetsForCard(card);
  const needsTarget = card.scope !== 'SELF';
  const hasRange = !needsTarget || validTargets.length > 0;
  const canPlay = c.ap >= card.ap && !c.resolving && !c.turnLocked && hasRange;
  previewCardIdx = idx;
  document.querySelectorAll('.game-card').forEach((el, i) => el.classList.toggle('selected-preview', i === idx));
  applyTileRangeHighlights(card);

  const bar = document.getElementById('card-preview-bar');
  if (!bar) return;
  const isHeld = (c.heldUids || []).includes(card.uid);
  const blkNote = card.blockDmg ? ` <strong style="color:var(--moss);">(Current Block: +${Math.round((c.block || 0) * card.blockDmg)} dmg)</strong>` : '';
  const rNote = needsTarget && !hasRange ? ` <strong style="color:var(--crimson);">(Out of range — Step, Swap, or Pin for next turn!)</strong>` : '';
  bar.innerHTML = `
    <div class="cpb-info">
      <div class="cpb-title">
        <span>${card.name}</span>
        <span class="pill" style="border-color:var(--gold); color:var(--gold);">⚡ ${card.ap} AP</span>
        <span class="pill" style="border-color:var(--moss); color:var(--moss);">${formatRangeBadge(card)}</span>
        ${card.sourceName ? `<span class="pill cpb-source-pill" style="border-color:${card.isBare ? 'var(--muted)' : 'var(--moss)'}; color:${card.isBare ? 'var(--muted)' : 'var(--moss)'};">${slotBadgeIcon(card.sourceSlot, 12)} ${card.sourceName}</span>` : ''}
      </div>
      <div class="cpb-desc">${card.desc}${blkNote}${rNote}</div>
      <div class="cpb-hint">${canPlay ? '▲ Swipe card up onto the stage (or tap Play). Use Stow (0 AP) in Anchors to carry 1 card into next turn.' : (c.turnLocked ? 'Enemy turn in progress...' : (!hasRange ? 'Reposition or Pin this card for next turn.' : 'Not enough AP this turn (you can still Pin it to Hold).'))}</div>
    </div>
    <div class="cpb-actions">
      <button class="btn btn-sm ${isHeld ? 'btn-moss' : ''}" ${c.turnLocked ? 'disabled' : ''} onclick="stowCardByIdx(${idx})">${isHeld ? '🎒 Stowed' : '🎒 Stow (0 AP)'}</button>
      <button class="btn btn-sm btn-gold" ${canPlay ? '' : 'disabled'} onclick="playPreviewedCard()">▶ Play</button>
      <button class="btn btn-sm" onclick="hideCardPreview()">✕</button>
    </div>
  `;
  bar.classList.add('active');
}

window.playPreviewedCard = () => {
  if (previewCardIdx === null) return;
  const idx = previewCardIdx;
  const card = state?.combat?.hand?.[idx];
  if (card?.moveChoice) { showMoveChoiceBar(idx); return; }
  hideCardPreview();
  playCard(idx);
};

/* ==================== SWIPE PORTAL ==================== */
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
  document.querySelectorAll('#combat-lane .lane-tile.tile-drop-target').forEach(n => n.classList.remove('tile-drop-target'));
  swipeState = null;
}

function attachCardSwipe(el, idx, canPlay) {
  el.addEventListener('mouseenter', () => {
    if (!state?.combat || state.combat.turnLocked) return;
    hoveredCardIdx = idx;
    applyTileRangeHighlights(state.combat.hand[idx]);
  });
  el.addEventListener('mouseleave', () => {
    if (hoveredCardIdx === idx) hoveredCardIdx = null;
    if (previewCardIdx !== null && state?.combat?.hand?.[previewCardIdx]) applyTileRangeHighlights(state.combat.hand[previewCardIdx]);
    else applyTileRangeHighlights(null);
  });

  el.addEventListener('pointerdown', e => {
    if (e.button && e.button !== 0) return;
    if (!state?.combat || state.combat.resolving || state.combat.turnLocked) return;
    if (stowSelectMode) {
      e.preventDefault();
      stowCardByIdx(idx);
      return;
    }
    e.preventDefault();
    const rect = el.getBoundingClientRect();
    swipeState = {
      pointerId: e.pointerId,
      idx, canPlay, el,
      startX: e.clientX, startY: e.clientY,
      offsetX: e.clientX - rect.left, offsetY: e.clientY - rect.top,
      width: rect.width, height: rect.height,
      dragging: false, armed: false, hoverEnemyUid: null, hoverMoveDir: 0, ghost: null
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
      applyTileRangeHighlights(state?.combat?.hand?.[swipeState.idx]);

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
      const line = document.getElementById('play-threshold-line');
      const card = state?.combat?.hand?.[swipeState.idx];

      document.querySelectorAll('.enemy-unit.drop-hover').forEach(n => n.classList.remove('drop-hover'));
      document.querySelectorAll('#combat-lane .lane-tile.tile-drop-target').forEach(n => n.classList.remove('tile-drop-target'));

      // DIRECT DRAG-TO-MOVE FOR MOVEMENT CARDS (Quick Step, Squeaky Vault, etc.)
      if (card?.moveChoice && state?.combat) {
        const c = state.combat;
        let moveDir = 0;
        const under = document.elementsFromPoint(e.clientX, e.clientY);
        const tileEl = under.find(n => n.classList && n.classList.contains('lane-tile') && n.dataset.tile);

        if (tileEl) {
          const tNum = Number(tileEl.dataset.tile);
          if (tNum < c.heroTile) moveDir = -1;
          else if (tNum > c.heroTile) moveDir = 1;
        } else if (pastLine || (Math.abs(dx) >= 34 && (swipeState.startY - e.clientY) >= 12)) {
          // If dragged onto stage above dock, compare pointer X to Hero's tile center; otherwise use drag direction
          const heroTileEl = document.querySelector(`#combat-lane .lane-tile[data-tile="${c.heroTile}"]`);
          if (pastLine && heroTileEl) {
            const hr = heroTileEl.getBoundingClientRect();
            const heroCenterX = hr.left + hr.width * 0.5;
            if (Math.abs(e.clientX - heroCenterX) >= 14) moveDir = e.clientX < heroCenterX ? -1 : 1;
            else if (Math.abs(dx) >= 16) moveDir = dx < 0 ? -1 : 1;
          } else {
            moveDir = dx < 0 ? -1 : 1;
          }
        }

        const dest = moveDir ? c.heroTile + moveDir : 0;
        if (moveDir && dest >= 1 && dest <= 5) {
          swipeState.hoverMoveDir = moveDir;
          swipeState.armed = true;
          const destTileEl = document.querySelector(`#combat-lane .lane-tile[data-tile="${dest}"]`);
          if (destTileEl) destTileEl.classList.add('tile-drop-target');
          const occ = getOccupantAt(dest);
          const isSwap = !!(occ && occ !== 'hero' && occ !== 'wall');
          line.textContent = isSwap
            ? `🤸 RELEASE TO VAULT-SWAP ONTO TILE ${dest}`
            : (moveDir < 0 ? `◄ RELEASE TO STEP LEFT TO TILE ${dest}` : `► RELEASE TO STEP RIGHT TO TILE ${dest}`);
        } else if (moveDir && (dest < 1 || dest > 5)) {
          swipeState.hoverMoveDir = 0;
          swipeState.armed = false;
          line.textContent = dest < 1 ? '🧱 WALL ON LEFT — DRAG RIGHT ►' : '🧱 WALL ON RIGHT — DRAG LEFT ◄';
        } else {
          swipeState.hoverMoveDir = 0;
          swipeState.armed = false;
          line.textContent = '◄ DRAG TOWARD A TILE (LEFT OR RIGHT) TO MOVE ►';
        }

        swipeState.hoverEnemyUid = null;
        swipeState.ghost.classList.toggle('armed', swipeState.armed);
        line.classList.toggle('armed', swipeState.armed);
        return;
      }

      // STANDARD ATTACK / SELF CARDS
      let hitUid = null;
      if (card && card.scope !== 'SELF' && card.scope !== 'ALL') {
        const under = document.elementsFromPoint(e.clientX, e.clientY);
        const enemyEl = under.find(n => n.classList && n.classList.contains('enemy-unit') && !n.classList.contains('dead'));
        if (enemyEl && enemyEl.dataset.uid) {
          const enObj = state.combat.enemies.find(x => x.uid === enemyEl.dataset.uid && x.hp > 0);
          if (enObj && isEnemyInCardRange(card, enObj)) {
            hitUid = enemyEl.dataset.uid;
            enemyEl.classList.add('drop-hover');
          }
        }
      }
      swipeState.hoverMoveDir = 0;
      swipeState.hoverEnemyUid = hitUid;
      swipeState.armed = pastLine || !!hitUid;

      swipeState.ghost.classList.toggle('armed', swipeState.armed);
      line.classList.toggle('armed', swipeState.armed);
      line.textContent = hitUid ? '🎯 RELEASE TO TARGET ENEMY' : (swipeState.armed ? '★ RELEASE TO PLAY ★' : '▲ SWIPE UP TO PLAY ▲');
    }
  });

  const finishSwipe = (e, cancelled = false) => {
    if (!swipeState || swipeState.pointerId !== e.pointerId) return;
    const s = swipeState;
    try { el.releasePointerCapture(e.pointerId); } catch {}
    cleanupSwipePortal();
    applyTileRangeHighlights(null);
    if (cancelled) return;

    const card = state?.combat?.hand?.[s.idx];
    if (s.dragging) {
      if (s.armed && s.canPlay) {
        if (card?.moveChoice && s.hoverMoveDir) {
          resolveMoveCard(s.idx, s.hoverMoveDir);
          return;
        }
        if (s.hoverEnemyUid && state?.combat) state.combat.targetUid = s.hoverEnemyUid;
        playCard(s.idx);
      }
    } else {
      if (card?.moveChoice && s.canPlay) {
        AudioEngine.sfx.click();
        showMoveChoiceBar(s.idx);
        return;
      }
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

/* ==================== COMBAT INITIALIZATION & 5-TILE SETUP ==================== */
function startCombat(encId, opts = {}) {
  combatSessionId++;
  const enc = ENCOUNTERS[encId];
  const mult = state.strikes >= 1 ? 1.15 : 1;
  renderVisualIntersection([]);
  if (typeof renderStageBg === 'function') renderStageBg();
  if (typeof DialogueEngine !== 'undefined') DialogueEngine.clear();

  const heroTile = enc.heroTile || 2;
  const defaultEnemyTiles = enc.units.length === 1 ? [3] : [3, 5];
  const enemyTiles = enc.enemyTiles || defaultEnemyTiles;

  const distId = opts.forceDistrictRule || state?.currentDistrict || 'sluices';
  const distObj = typeof getDistrictById === 'function' ? getDistrictById(distId) : null;
  const distDmgMult = (!enc.isTutorial && !enc.isBoss && distObj?.dmgMult) ? distObj.dmgMult : 1.0;
  const diffDmgB = (!enc.isTutorial) ? (getDiffCfg().enemyDmgBonus || 0) : 0;
  const unitList = (opts.soloBoss && enc.isBoss) ? enc.units.filter(u => ENEMY_TEMPLATES[u]?.isBoss) : enc.units;
  const enemies = unitList.map((uKey, idx) => {
    const t = ENEMY_TEMPLATES[uKey];
    state.enemyEncounters[uKey] = (state.enemyEncounters[uKey] || 0) + 1;
    const mnDrop = opts.enemyMnPenalty || 0;
    const startMn = Math.max(0, t.maxMn - mnDrop);
    const openBlk = (!enc.isTutorial && !enc.isBoss) ? (distId === 'foundry' ? 5 : (distId === 'cellblocks' ? 4 : 0)) : 0;
    const buffs = [];
    if (opts.startRattled) buffs.push({ id: 'rattled', name: 'Rattled', icon: '🐸', kind: 'violet', turns: 2, val: 0 });
    if (startMn <= 0) buffs.push({ id: 'demoralized', name: 'Demoralized', icon: '💧', kind: 'moss', turns: 99, val: 0 });
    const tile = (opts.soloBoss && enc.isBoss) ? 4 : (enemyTiles[idx] || Math.min(5, heroTile + idx + 1));
    return {
      uid: 'e_' + idx, tKey: uKey, ...t,
      hp: t.maxHp, mn: startMn, block: openBlk,
      dmg: Math.round(t.dmg * mult * distDmgMult) + diffDmgB,
      specDmg: Math.round(t.specDmg * mult * distDmgMult) + diffDmgB,
      tile, row: t.role, buffs
    };
  });

  // Auto-target nearest enemy
  const nearest = [...enemies].sort((a, b) => tileDist(heroTile, a.tile) - tileDist(heroTile, b.tile))[0];

  state.combat = {
    sessionId: combatSessionId,
    encId, enc, enemies, resolving: false, turnLocked: false, actingUid: null, pendingAnims: [],
    heroTile, heroFacing: nearest && nearest.tile < heroTile ? 'left' : 'right', braced: false,
    targetUid: nearest ? nearest.uid : null,
    turn: 1, ap: 3, maxAp: 3, block: 0, sidestep: getStartingSidesteps() + (opts.startSidestep || 0), flankReady: false, swapSidestepUsed: false,
    openingBlock: (opts.startBlock || 0) + (hasPerk('deep_reserves') ? 4 : 0),
    terrain: (() => { const tr = rollEncounterTerrain(enc, heroTile, distId); if (opts.addGreaseTile) tr[2] = 'grease'; return tr; })(),
    wardenSound: enc.isBoss ? (opts.bossSoundZero ? 0 : 1) : 0, freeStrideUsed: false,
    fragilePillarTile: enc.fragilePillarTile || null, pillarBroken: false, pulsingCatacomb: !!enc.pulsingCatacomb,
    anchorCd: 0, usedAnchors: { class: false, guard: false, moss: false, flee: false },
    orcSurgeUsed: false, orcSurgeTurns: 0, bonusNextDmg: 0, auditedTurns: 0,
    heldUids: [], districtRule: (!enc.isTutorial && !enc.isBoss) ? distId : null, sparedEnemies: [], shatterBonusXp: 0, shatterBonusScraps: 0, deck: shuffle(buildDeck()), hand: [], discard: [], log: []
  };
  AudioEngine.startMusic('battle');
  setDockMode('combat');
  logC(`Battle started: ${enc.title}!`, 'sys');
  if (opts.openerNote) logC(`★ ${opts.openerNote}`, 'gold');
  if (hasJewelrySynergy('singing_bell')) {
    healHero(0, 3);
    if (enc.isBoss && state.combat.wardenSound > 0) state.combat.wardenSound = Math.max(0, state.combat.wardenSound - 1);
    logC('🔔 Singing Brass Bell: +3 Opening Manergy' + (enc.isBoss ? ' & Warden Sound -1!' : '!'), 'gold');
  }
  const activeTileSummary = Object.entries(state.combat.terrain || {}).map(([tN, tK]) => {
    const td = TERRAIN_TYPES[tK];
    return td ? `T${tN} ${td.icon}${td.name}` : '';
  }).filter(Boolean).join(' • ');
  if (activeTileSummary) logC(`🗺 Floor Tiles (${distObj?.shortName || 'Vaults'}): ${activeTileSummary}`, 'sys');
  if (!enc.isTutorial && !enc.isBoss && distId === 'cellblocks') logC('🛡 OLD CELLBLOCKS (Iron Discipline): Foes start with +4 Opening Block!', 'enemy');
  if (!enc.isTutorial && !enc.isBoss && distId === 'crypts') logC('💧 SUNKEN CRYPTS (The 4/4 Hum): Foes resonate +2 MN on Turn 2!', 'enemy');
  if (!enc.isTutorial && !enc.isBoss && distId === 'sluices') logC('🛢 KITCHEN SLUICES: Victory pays +3 bonus Sluice Scraps!', 'gold');
  if (enc.isTutorial) {
    const ahaMap = {
      knight: '💡 AHA COMBO: ★ Challenge (1 AP) → Heavy Slash! (Bonus STR dmg & Duel Crit at D1!)',
      rogue: '💡 AHA COMBO: Quick Step (0 AP) onto T3 → Vault-Swap Flank Crit Quick Nick (Pierces & Bleeds!)',
      true_priest: '💡 AHA COMBO: Censer Wave → Chanted Rebuke (0 MN!) → 🕊 Spare (1 AP) for Mercy\'s Grace!',
      anti_priest: '💡 AHA COMBO: Torture → Censer Wave past 0 MN for 💥 Manergy Shatter (heals 50%!)',
      bard: '💡 AHA COMBO: ★ Sound of Frogs (1 AP) → Mocking Chord past 0 MN for 💥 Shatter or 🕊 Spare!'
    };
    const ahaLine = ahaMap[state.hero.classId] || ahaMap.knight;
    logC(ahaLine, 'gold');
    setCombatBanner(ahaLine, 'gold');
  }
  if (state.combat.fragilePillarTile) logC(`🏛 CRACKED PILLAR (Tile ${state.combat.fragilePillarTile}): Push/Pull any foe onto T${state.combat.fragilePillarTile} to drop the column (+8 dmg, -3 MN)!`, 'gold');
  if (state.combat.pulsingCatacomb) logC('🔊 4/4 PULSING CATACOMB: On EVEN turns (2, 4...), Glowing Moss surges +4 MN while Low Ground pulses 2 shockwave dmg!', 'gold');
  const startMnLoss = safeAffSum('combatStartMnLoss');
  if (startMnLoss > 0) {
    state.hero.mn = Math.max(0, state.hero.mn - startMnLoss);
    logC(`🔔 Ringing Ears: started battle -${startMnLoss} Manergy!`, 'enemy');
  }
  setCombatBanner(opts.openerNote ? `★ ${opts.openerNote}` : `⚔ ${enc.title}`, opts.openerNote ? 'gold' : 'sys');
  startPlayerTurn();
  if (!enc.isBoss && distId && typeof showDistrictTerrainTutorial === 'function') {
    showDistrictTerrainTutorial(distId);
  }
  if (!enc.isTutorial && typeof Reactions !== 'undefined') {
    if (enemies.some(e => tileDist(heroTile, e.tile) >= 2)) Reactions.trigger('dirty_ambush_first');
    else Reactions.trigger('race_ambush');
  }
}

/* ==================== UNIFORM ENEMY MANERGY -> AP + MULTI-ACTION PLANNER ==================== */
function getEnemyTurnAp(e) {
  const base = e.baseAp || 2;
  if (e.mn <= 0) return { ap: 1, state: 'exhausted' };
  if (e.maxMn > 0 && (e.mn / e.maxMn) >= 0.8) return { ap: base + 1, state: 'charged' };
  return { ap: base, state: 'normal' };
}

function planEnemyTurn(e, turn) {
  const c = state?.combat;
  const { ap: maxAp, state: mnState } = getEnemyTurnAp(e);
  let remAp = maxAp;
  let simTile = e.tile;
  let simHeroTile = c ? c.heroTile : 2;
  let simMn = e.mn;
  const minR = e.minR || 1;
  const baseMaxR = e.maxR || (e.role === 'back' ? 3 : 1);
  const maxR = getEffectiveRange([minR, baseMaxR], simTile, simHeroTile)[1];
  const dem = simMn <= 0;
  const actions = [];
  let usedSpecial = false;

  while (remAp > 0 && actions.length < 4) {
    const dist = tileDist(simHeroTile, simTile);

    if (e.isBoss) {
      if (!dem && !usedSpecial && turn % 3 === 0 && remAp >= 1 && actions.length === 0) {
        actions.push({ type: 'guard', apCost: 1, name: 'Iron Ward', block: 10, desc: 'Boss gains 10 Block & bolsters allies (+2 dmg).' });
        usedSpecial = true; remAp -= 1; continue;
      }
      if (!dem && !usedSpecial && remAp >= 2 && simMn >= 6) {
        if (turn % 2 === 0) {
          actions.push({ type: 'drain', apCost: 2, name: 'Soul Toll', dmg: e.dmg + 2, drain: 6, mnCost: 6, desc: `2 AP: Deals ${e.dmg + 2} dmg & drains 6 Hero MN!` });
        } else {
          actions.push({ type: 'special', apCost: 2, name: 'Warden\'s Seal', dmg: e.specDmg, audit: true, pushHero: dist === 1, desc: `2 AP: Heavy ${e.specDmg} dmg + MARKED${dist === 1 ? ' & Push' : ''}!` });
        }
        usedSpecial = true; simMn -= 6; remAp -= 2; continue;
      }
      const bDmg = dem ? Math.max(1, Math.round(e.dmg * 0.65)) : e.dmg;
      actions.push({ type: 'atk', apCost: 1, name: dem ? 'Weakened Strike' : e.basicMove, dmg: bDmg, drain: 0, desc: `1 AP: ${bDmg} dmg.` });
      remAp -= 1; continue;
    }

    // 1. Strictly too far (dist > maxR) -> MUST Advance 1 tile closer (1 AP)
    if (dist > maxR) {
      const toward = simHeroTile > simTile ? 1 : -1;
      const nextT = simTile + toward;
      if (nextT >= 1 && nextT <= 5 && nextT !== simHeroTile) {
        actions.push({ type: 'move', apCost: 1, name: 'Advance', moveDir: 'toward', dmg: 0, desc: `1 AP: Out of range (needs D${minR}${maxR !== minR ? '-' + maxR : ''}), advances 1 tile closer.` });
        simTile = nextT;
        remAp -= 1;
        continue;
      }
      break;
    }

    // 2. Strictly too close (dist < minR, e.g. Crossbow Rat at Dist 1) -> NEVER attacks at illegal range!
    if (dist < minR) {
      const away = simTile > simHeroTile ? 1 : -1;
      const nextT = simTile + away;
      // Can backpedal 1 tile away (even ally-swapping past a friendly unit!)
      if (nextT >= 1 && nextT <= 5 && nextT !== simHeroTile) {
        actions.push({ type: 'move', apCost: 1, name: 'Backpedal', moveDir: 'away', dmg: 0, desc: `1 AP: Too close for D${minR}-${maxR} weapon — steps 1 tile back!` });
        simTile = nextT;
        remAp -= 1;
        continue;
      }
      // Cornered against corridor wall (Tile 1 or Tile 5) at Dist 1!
      if (remAp >= 2) {
        // Scramble (Vault-Swap) past Hero onto Hero's tile so next AP can Backpedal into firing range!
        actions.push({ type: 'scramble', apCost: 1, name: 'Scramble', dmg: 0, desc: `1 AP: Cornered at Dist ${dist} — Vault-Swaps past you to escape the wall!` });
        const oldE = simTile;
        simTile = simHeroTile;
        simHeroTile = oldE;
        remAp -= 1;
        continue;
      }
      // Only 1 AP left while pinned at Dist 1 against wall -> Take Cover (+4 Block), cannot fire!
      actions.push({ type: 'cover', apCost: 1, name: 'Take Cover', block: 4, dmg: 0, desc: `1 AP: Pinned too close to fire (needs D${minR}-${maxR}) — braces for +4 Block!` });
      remAp -= 1;
      continue;
    }

    // 3. In strict legal weapon range (minR <= dist <= maxR)!
    if (!dem && !usedSpecial && remAp >= 2 && simMn >= 6 && (turn % 2 === 0 || mnState === 'charged')) {
      actions.push({
        type: e.drainAtk ? 'drain' : 'special', apCost: 2, name: e.specMove,
        dmg: e.specDmg, drain: e.drainAtk || 0, mnCost: 6,
        pushHero: !!e.pushSpec && dist === 1,
        desc: `2 AP: ${e.specMove} (${e.specDmg} dmg${e.drainAtk ? `, -${e.drainAtk} MN` : ''}${e.pushSpec && dist === 1 ? ', Push!' : ''})`
      });
      usedSpecial = true; simMn -= 6; remAp -= 2;
      continue;
    }

    const bDmg = dem ? Math.max(1, Math.round(e.dmg * 0.65)) : e.dmg;
    actions.push({
      type: e.drainAtk && !dem ? 'drain' : 'atk', apCost: 1, name: e.basicMove,
      dmg: bDmg, drain: dem ? 0 : (e.drainAtk || 0),
      desc: `1 AP: ${e.basicMove} (${bDmg} dmg${!dem && e.drainAtk ? `, -${e.drainAtk} MN` : ''})`
    });
    remAp -= 1;
  }

  const primary = actions[0] || { type: 'cover', name: 'Hold', block: 0, dmg: 0, apCost: 1, desc: 'Holds position.' };
  const totalDmg = actions.reduce((s, a) => s + (a.dmg || 0), 0);
  const summaryNames = actions.map(a => {
    if (a.type === 'move') return a.moveDir === 'away' ? '◄Back' : '👣Adv';
    if (a.type === 'scramble') return '🤸Swap';
    if (a.type === 'cover') return '🛡Cover';
    if (a.type === 'guard') return '🛡Ward';
    return `${a.name}(${a.dmg})`;
  }).join(' → ');
  const shortIcons = actions.map(a => {
    if (a.type === 'move') return '👣';
    if (a.type === 'scramble') return '🤸';
    if (a.type === 'cover' || a.type === 'guard') return '🛡';
    if (a.type === 'special') return '⚠';
    if (a.type === 'drain') return '💧';
    return '⚔';
  }).join('→');
  return { ap: maxAp, mnState, actions, primary, totalDmg, summaryNames, shortIcons };
}

function getEnemyNextMove(e, turn) {
  return planEnemyTurn(e, turn).primary;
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
  const cur = c.enemies.find(e => e.uid === c.targetUid && e.hp > 0);
  if (!cur) {
    const living = c.enemies.filter(e => e.hp > 0);
    if (living.length) {
      living.sort((a, b) => tileDist(c.heroTile, a.tile) - tileDist(c.heroTile, b.tile));
      c.targetUid = living[0].uid;
    } else {
      c.targetUid = null;
    }
  }
  updateHeroFacing();
}

function startPlayerTurn() {
  const c = state.combat; if (!c || c.resolving) return;
  c.turnLocked = false;
  c.actingUid = null;
  c.braced = false;
  hideCardPreview();
  c.block = (c.turn === 1 && c.openingBlock) ? c.openingBlock : 0;
  c.openingBlock = 0;
  const hSt = getHungerState();
  if (hSt.isWellFed) {
    c.block += hSt.wellFedBlock;
    logC(`${hSt.isSweetSpot ? '✨ Sweet Spot' : '🍖 Well-Fed'}: +${hSt.wellFedBlock} Block this turn!`, 'gold');
  }
  if (c.turn > 1) c.sidestep = 0;
  c.swapSidestepUsed = false;
  if (c.anchorCd > 0) c.anchorCd--;
  if (c.orcSurgeTurns > 0) c.orcSurgeTurns--;
  if (c.auditedTurns > 0) c.auditedTurns--;
  c.usedAnchors = { class: false, guard: false, moss: false, flee: false };
  if (c.enemies.some(e => e.hp > 0 && getEnemyIntentIntel(e).tier >= 3)) {
    c.block += 2;
    logC('★ Telegraphed Read (CHA Tier 3): +2 Auto-Block!', 'gold');
  }

  if (c.pulsingCatacomb && c.turn % 2 === 0) {
    AudioEngine.sfx.chime();
    FX.shake = Math.max(FX.shake, 5);
    logC('🔊 4/4 CATACOMB PULSE! Glowing Moss surges +4 MN • Low Ground shocks for 2 dmg!', 'gold');
    setCombatBanner('🔊 4/4 PULSE! Moss +4 MN • Low Ground -2 HP!', 'gold');
    if (getTileTerrain(c.heroTile) === 'moss_mn') healHero(0, 4);
    else if (getTileTerrain(c.heroTile) === 'low_ground') damageHero(2);
    c.enemies.filter(e => e.hp > 0).forEach(e => {
      const et = getTileTerrain(e.tile);
      const ep = getEnemyFXPos(e.uid, e.tile);
      if (et === 'moss_mn') { e.mn = Math.min(e.maxMn, e.mn + 4); spawnFloat(ep.x, ep.y - 30, '🔊 +4 MN', '#38bdf8'); }
      else if (et === 'low_ground') { e.hp = Math.max(0, e.hp - 2); spawnFloat(ep.x, ep.y - 30, '🔊 -2 HP', '#a774e8'); }
    });
  }
    const hTerr = getTileTerrain(c.heroTile);
  if (hTerr === 'moss_mn') {
    healHero(0, 3);
    logC(`🌿 Glowing Moss (Tile ${c.heroTile}): Restored +3 Manergy!`, 'player');
  } else if (hTerr === 'vent_hp') {
    healHero(3, 0);
    logC(`♨ Warm Seep (Tile ${c.heroTile}): Restored +3 HP!`, 'player');
  } else if (hTerr === 'brass_vent') {
    healHero(0, 2); c.block += 3;
    logC(`⚙ Brass Vent (Tile ${c.heroTile}): +2 Manergy & +3 Block!`, 'gold');
  }
  const wisRegen = Math.floor(getStat('wis') / 3);
  const gregRegen = (state.activeCompanion === 'gregory' && state.companions?.gregory?.bonded) ? 1 : 0;
  if (c.turn > 1 && (wisRegen + gregRegen) > 0 && state.hero.mn > 0) {
    state.hero.mn = Math.min(state.hero.maxMn, state.hero.mn + wisRegen + gregRegen);
    if (gregRegen) logC('✝ Brother Gregory: +1 passive Manergy.', 'player');
  }

  let ap = 3;
  if (state.hero.mn / state.hero.maxMn >= 0.8) { ap += 1; logC('CHARGED (≥80% MN): +1 AP (4 AP)!', 'gold'); }
  else if (state.hero.mn <= 0) { ap = 1; logC('EXHAUSTED (0 MN): 1 AP, -2 rolls, WIS regen disabled!', 'enemy'); }
  if (c.turn === 1) {
    const dazeLoss = safeAffSum('turn1ApLoss');
    if (dazeLoss > 0) { ap = Math.max(1, ap - dazeLoss); logC(`🌀 Spore-Dazed: -${dazeLoss} AP on Turn 1!`, 'enemy'); }
  }
  const sickDmg = safeAffSum('turnHpLoss');
  if (sickDmg > 0 && state.hero.hp > 1) {
    damageHero(Math.min(sickDmg, state.hero.hp - 1));
    logC(`☠ Spore-Sick saps -${sickDmg} HP!`, 'enemy');
  }
  c.ap = ap; c.maxAp = ap;

  const kept = [];
  const heldSet = new Set(c.heldUids || []);
  const maxStow = hasExpeditionPack() ? 99 : 1;
  c.hand.forEach(card => {
    if (heldSet.has(card.uid) && kept.length < maxStow) {
      kept.push(card);
    } else {
      if (card._origAp !== undefined) { card.ap = card._origAp; delete card._origAp; }
      c.discard.push(card);
    }
  });
  c.hand = kept;
  if (kept.length) {
    const ringOn = hasJewelrySynergy('stow_discount');
    kept.forEach(kc => {
      if (ringOn && kc._origAp === undefined && kc.ap > 0) {
        kc._origAp = kc.ap;
        kc.ap = Math.max(0, kc.ap - 1);
      }
    });
    const names = kept.map(k => `"${k.name}"`).join(', ');
    logC(ringOn ? `💍 Swallowed Brass Ring: Stowed ${names} (-1 AP each)!` : `🎒 Stowed ${names} into Turn ${c.turn}!`, 'gold');
  }
  c.heldUids = [];
  drawCards(Math.max(0, 3 - c.hand.length));
  checkFrontlineAdvance();
  renderCombatUI();
}

window.selectEnemy = (uid) => {
  const c = state.combat; if (!c || c.resolving || c.turnLocked) return;
  const e = c.enemies.find(x => x.uid === uid && x.hp > 0);
  if (e) {
    c.targetUid = uid;
    updateHeroFacing();
    AudioEngine.sfx.click();
    renderCombatUI();
  }
};

/* ==================== MOVEMENT, VAULT-SWAP & COLLISION BONKS ==================== */
function applyCollisionBonkToEnemy(e, label = 'BONK!') {
  if (!e || e.hp <= 0) return;
  const dmg = 4 + (hasPerk('impact_master') ? 3 : 0);
  addWardenSound(1, 'Loud Collision');
  e.hp = Math.max(0, e.hp - dmg);
  const pos = getEnemyFXPos(e.uid, e.tile);
  AudioEngine.sfx.thud();
  FX.shake = Math.max(FX.shake, 7);
  queueUnitAnim(e.uid, 'anim-hit-shake');
  spawnFloat(pos.x, pos.y - 32, `💥 ${label} -${dmg}`, '#e0a84b');
  if (hasJewelrySynergy('bonk_mn')) {
    healHero(0, 3);
    const hPos = getHeroFXPos();
    spawnFloat(hPos.x, hPos.y - 34, '💍 +3 MN', '#38bdf8');
    logC("💍 Ironworker's Band: Collision Bonk restored +3 Manergy!", 'gold');
  }
  if (e.hp > 0) drainEnemyMn(e, 2);
}

function applyCollisionBonkToHero(reason = 'COLLISION BONK!') {
  const c = state?.combat;
  if (!c) return;
  let raw = c.braced ? 2 : 4;
  const blk = Math.min(c.block, raw);
  c.block -= blk;
  raw -= blk;
  const hPos = getHeroFXPos();
  AudioEngine.sfx.thud();
  queueUnitAnim('hero', 'anim-hit-shake');
  if (raw > 0) {
    damageHero(raw);
    spawnFloat(hPos.x, hPos.y - 28, `💥 BONK -${raw}`, '#dc4c4c');
    logC(`💥 ${reason}: You take ${raw} impact dmg${blk ? ` (${blk} blocked)` : ''}!`, 'enemy');
  } else {
    spawnFloat(hPos.x, hPos.y - 28, '🛡 BONK BLOCKED!', '#45b572');
    logC(`🛡 ${reason}: Your Block absorbs the impact!`, 'player');
  }
}

function moveHeroTile(dir, apCost = 1, sourceLabel = null) {
  const c = state?.combat;
  if (!c || c.resolving || c.turnLocked) return false;
  const usedFreeStride = (!sourceLabel && apCost > 0 && hasPerk('momentum_stride') && !c.freeStrideUsed);
  const effCost = usedFreeStride ? 0 : apCost;
  if (c.ap < effCost) { showToast(`Need ${effCost} AP to move!`); return false; }
  const dest = c.heroTile + dir;
  if (dest < 1 || dest > 5) { showToast('Corridor wall blocks that way!'); return false; }

  const occ = getOccupantAt(dest);
  c.ap -= effCost;
  if (usedFreeStride) { c.freeStrideUsed = true; logC('🦶 Momentum Stride: Free 0-AP move!', 'gold'); }
  AudioEngine.sfx.whoosh();
  addWardenSound(1, occ && occ !== 'hero' ? 'Vault-Swap' : 'Footsteps');

  if (occ && occ !== 'hero' && occ !== 'wall') {
    // VAULT-SWAP! Smooth parabolic hop over adjacent enemy
    const oldHeroTile = c.heroTile;
    c.heroTile = dest;
    occ.tile = oldHeroTile;
    c.heroFacing = dir > 0 ? 'right' : 'left';
    queueUnitAnim('hero', dir > 0 ? 'anim-vault-right' : 'anim-vault-left');
    queueUnitAnim(occ.uid, dir > 0 ? 'anim-swap-left' : 'anim-swap-right');
    const hPos = getHeroFXPos();
    spawnFloat(hPos.x, hPos.y - 34, '🤸 VAULT-SWAP!', '#38bdf8');
    c.flankReady = true;
    let swapExtra = ' • ⚡ FLANK CRIT READY!';
    if (hasJewelrySynergy('swap_sidestep') && !c.swapSidestepUsed) {
      c.swapSidestepUsed = true;
      c.sidestep = (c.sidestep || 0) + 1;
      swapExtra += ' • 💍 +1 Sidestep!';
    }
    logC(`🤸 ${sourceLabel || 'Vault-Swap'}: Leaped over ${occ.name} (Hero → T${dest})${swapExtra}`, 'gold');
    setCombatBanner(`🤸 Vault-Swap!${swapExtra}`, 'gold');
  } else {
    c.heroTile = dest;
    c.heroFacing = dir > 0 ? 'right' : 'left';
    queueUnitAnim('hero', dir > 0 ? 'anim-step-right' : 'anim-step-left');
    logC(`👣 ${sourceLabel || 'Stepped'} to Tile ${dest}.`, 'player');
    setCombatBanner(`👣 Moved to Tile ${dest}`, 'sys');
  }
  const wasSwap = !!(occ && occ !== 'hero' && occ !== 'wall');
  triggerTerrainEntryForHero(dir, false, wasSwap);
  if (wasSwap && occ.hp > 0) triggerTerrainEntryForEnemy(occ, -dir, true, true);
  updateHeroFacing();
  hideTT(); hideCardPreview();
  if (!sourceLabel) { checkFrontlineAdvance(); checkCombatEnd(); if (state.combat) renderCombatUI(); }
  return true;
}

window.stepHero = (dir) => { moveHeroTile(dir, 1, null); };

window.onLaneTileClick = (tileNum) => {
  const c = state?.combat;
  if (!c || c.resolving || c.turnLocked) return;
  const diff = tileNum - c.heroTile;
  if (Math.abs(diff) !== 1) return;
  if (pendingMoveCardIdx !== null) {
    resolveMoveCard(pendingMoveCardIdx, diff);
    return;
  }
  // Clicking an empty adjacent floor tile steps there for 1 AP
  if (getOccupantAt(tileNum) === null) {
    moveHeroTile(diff, 1, null);
  }
};

window.resolveMoveCard = (idx, dir) => {
  const c = state?.combat;
  if (!c || c.resolving || c.turnLocked) return;
  const card = c.hand[idx];
  if (!card || c.ap < card.ap) return;
  const dest = c.heroTile + dir;
  if (dest < 1 || dest > 5) { showToast('Corridor wall blocks that way!'); return; }

  const apCost = card.ap || 0;
  c.hand.splice(idx, 1);
  c.heldUids = (c.heldUids || []).filter(id => id !== card.uid);
  pendingMoveCardIdx = null;
  hideCardPreview();

  moveHeroTile(dir, apCost, card.name);

  // Apply any riders on upgraded movement boots (e.g., Squeaky Vault)
  const hPos = getHeroFXPos();
  if (card.sidestep) {
    c.sidestep = (c.sidestep || 0) + card.sidestep;
    spawnFloat(hPos.x, hPos.y - 44, `+${card.sidestep} 💨 SIDESTEP`, '#38bdf8');
  }
  if (card.block) {
    const blk = Math.max(1, card.block - safeAffSum('blockPen'));
    c.block += blk;
    spawnFloat(hPos.x, hPos.y - 20, `+${blk} BLK`, '#45b572');
  }
  if (card.draw) drawCards(card.draw);

  if (card._origAp !== undefined) { card.ap = card._origAp; delete card._origAp; }
  c.discard.push(card);
  checkCombatEnd();
  if (state.combat) renderCombatUI();
};

function getFleeInfo() {
  const c = state?.combat;
  if (!c || c.enc?.isBoss || c.enc?.isTutorial) {
    return { allowed: false, atWall: false, apCost: 2, canBolt: false, reason: 'Cannot flee this encounter.' };
  }
  const atWall = (c.heroTile === 1 || c.heroTile === 5);
  const living = c.enemies.filter(e => e.hp > 0);
  const adjacent = living.some(e => tileDist(c.heroTile, e.tile) === 1);
  const dex = getStat('dex');
  const hasGravy = hasJewelrySynergy('gravy_boat');
  const apCost = (hasGravy || (!adjacent && dex >= 4)) ? 1 : 2;
  const slipPastPinned = !adjacent || dex >= 4 || (c.sidestep || 0) > 0;
  const canBolt = atWall && slipPastPinned;

  let reason = '';
  if (!atWall) reason = `Step to a corridor wall (Tile 1 or Tile 5) to Flee (${apCost} AP, -1 Satiety).`;
  else if (!adjacent) reason = `✓ CLEAR EXIT (${apCost} AP): No foe adjacent — guaranteed escape (-1 Satiety, 0 Strikes)!`;
  else if (dex >= 4) reason = `✓ NIMBLE ESCAPE (${apCost} AP): DEX ${dex} slips cleanly past adjacent foe (-1 Satiety)!`;
  else if ((c.sidestep || 0) > 0) reason = `✓ SIDESTEP ESCAPE (${apCost} AP): Spend 1 💨 Sidestep to slip past adjacent foe (-1 Satiety)!`;
  else reason = `⚠ PINNED AT WALL: An enemy is adjacent (Dist 1)! Shove/Swap them away, gain 💨 Sidestep, or reach DEX 4+ to escape.`;

  return { allowed: true, atWall, apCost, canBolt, adjacent, reason };
}

window.attemptFlee = () => {
  const c = state?.combat;
  if (!c || c.resolving || c.turnLocked) return;
  const info = getFleeInfo();
  if (!info.allowed) { showToast('You cannot flee from this battle!'); return; }
  if (!info.atWall) { showToast('Move to a corridor exit wall (Tile 1 or Tile 5) to Flee!'); return; }
  if (!info.canBolt) { showToast('Pinned by an adjacent enemy! Push/Swap them or gain Sidestep first.'); return; }
  if (c.ap < info.apCost) { showToast(`Need ${info.apCost} AP to Flee!`); return; }

  c.ap -= info.apCost;
  if (info.adjacent && getStat('dex') < 4 && (c.sidestep || 0) > 0) c.sidestep -= 1;

  c.resolving = true;
  const title = c.enc.title;
  state.satiety = Math.max(1, state.satiety - 1);
  AudioEngine.sfx.whoosh();
  state.combat = null;
  clearCombatOverlays();
  setDockMode('explore');
  AudioEngine.startMusic('explore');
  updateHUD();
  const fledChain = !!state.activeChain;
  if (fledChain) state.activeChain = null;
  showToast(`🏃 Escaped ${title}! (-1 Satiety, 0 Strikes)`);
  presentPathways(`You slipped cleanly out of the corridor and escaped <strong>${title}</strong> (-1 Satiety, no loot gained).${fledChain ? ' <em>(Left the active trail — any Bivouac checkpoint &amp; committed choices remain saved!)</em>' : ''}`);
};

function displaceEnemy(e, dir, kind = 'push') {
  const c = state?.combat;
  if (!c || !e || e.hp <= 0 || !dir) return false;
  const dest = e.tile + dir;

  // Hit Corridor Wall (Tile 1 or Tile 5 edge) -> WALL SLAM!
  if (dest < 1 || dest > 5) {
    applyCollisionBonkToEnemy(e, 'WALL SLAM!');
    if (e.hp > 0) addEnemyBuff(e, 'rattled', 'Rattled', '🐸', 'violet', 2);
    logC(`💥 WALL SLAM! ${e.name} crushed into the corridor wall (-4 dmg, -2 MN, Rattled 2T)!`, 'gold');
    return true;
  }

  const occ = getOccupantAt(dest);
  if (occ === 'hero') {
    // COLLISION BONK WITH PLAYER!
    applyCollisionBonkToEnemy(e, 'BONK!');
    applyCollisionBonkToHero(`${e.name} slammed into you`);
    logC(`💥 COLLISION BONK! ${e.name} crashed into you on Tile ${c.heroTile}!`, 'gold');
    return true;
  }
  if (occ && occ !== 'wall') {
    // COLLISION BONK WITH ANOTHER ENEMY!
    applyCollisionBonkToEnemy(e, 'BONK!');
    applyCollisionBonkToEnemy(occ, 'BONK!');
    logC(`💥 COLLISION BONK! ${e.name} slammed straight into ${occ.name} (-4 dmg & -2 MN to BOTH)!`, 'gold');
    return true;
  }

  // Empty tile -> slide smoothly!
  e.tile = dest;
  AudioEngine.sfx.whoosh();
  queueUnitAnim(e.uid, dir > 0 ? 'anim-row-push' : 'anim-row-pull');
  const pos = getEnemyFXPos(e.uid, dest);
  spawnFloat(pos.x, pos.y - 34, kind === 'pull' ? '◄ PULLED!' : '► SHOVED!', kind === 'pull' ? '#38bdf8' : '#e0a84b');
  logC(`${kind === 'pull' ? '◄ Pulled' : '► Pushed'} ${e.name} to Tile ${dest}!`, 'gold');
  if (c.fragilePillarTile && !c.pillarBroken && dest === c.fragilePillarTile) {
    c.pillarBroken = true;
    const pDmg = 8 + (hasPerk('impact_master') ? 3 : 0);
    e.hp = Math.max(0, e.hp - pDmg);
    AudioEngine.sfx.thud(); AudioEngine.sfx.chime();
    FX.shake = Math.max(FX.shake, 12);
    queueUnitAnim(e.uid, 'anim-shatter-shake');
    spawnFloat(pos.x, pos.y - 38, `🏛 PILLAR CRUSH -${pDmg}!`, '#fde047');
    logC(`🏛 CRACKED PILLAR COLLAPSES on ${e.name} (-${pDmg} dmg, -3 MN, Rattled 2T)! Far below, bronze scales chime in answer.`, 'gold');
    if (e.hp > 0) { drainEnemyMn(e, 3); addEnemyBuff(e, 'rattled', 'Rattled', '🐸', 'violet', 2); }
  }
  triggerTerrainEntryForEnemy(e, dir, false, true);
  return true;
}

function pullEnemy(e) {
  const c = state?.combat;
  if (!c || !e || e.hp <= 0) return false;
  const dir = e.tile > c.heroTile ? -1 : 1;
  return displaceEnemy(e, dir, 'pull');
}

function pushEnemy(e) {
  const c = state?.combat;
  if (!c || !e || e.hp <= 0) return false;
  const dir = e.tile >= c.heroTile ? 1 : -1;
  return displaceEnemy(e, dir, 'push');
}

function pushHeroByEnemy(e) {
  const c = state?.combat;
  if (!c || !e) return;
  if (c.braced) {
    const hPos = getHeroFXPos();
    spawnFloat(hPos.x, hPos.y - 32, '🛡 BRACED!', '#45b572');
    logC(`🛡 BRACED! You hold Tile ${c.heroTile} against ${e.name}'s shove!`, 'player');
    return;
  }
  const dir = c.heroTile <= e.tile ? -1 : 1;
  const dest = c.heroTile + dir;
  if (dest < 1 || dest > 5) {
    applyCollisionBonkToHero('Slammed against the corridor wall');
    return;
  }
  const occ = getOccupantAt(dest);
  if (occ && occ !== 'hero' && occ !== 'wall') {
    applyCollisionBonkToHero(`Shoved into ${occ.name}`);
    applyCollisionBonkToEnemy(occ, 'BONK!');
    return;
  }
  c.heroTile = dest;
  queueUnitAnim('hero', dir > 0 ? 'anim-step-right' : 'anim-step-left');
  logC(`► ${e.name} shoves you back to Tile ${dest}!`, 'enemy');
  triggerTerrainEntryForHero(dir, false, false);
}

/* ==================== DAMAGE, MANERGY, ANCHORS & BELT ==================== */
function addEnemyBuff(e, id, name, icon, kind, turns, val = 0) {
  const ex = e.buffs.find(b => b.id === id);
  if (ex) { ex.turns = Math.max(ex.turns, turns); ex.val = val; }
  else e.buffs.push({ id, name, icon, kind, turns, val });
}

function hitEnemy(e, baseDmg, drain, label, anim = 'slash', piercing = false, heavyBreak = false) {
  const c = state.combat;
  const exhPen = state.hero.mn <= 0 ? -2 : 0;
  const sharpB = (state.campSharpFights > 0) ? 2 : 0;
  const hollowB = getHollowBonus();
  const isD1 = tileDist(c.heroTile, e.tile) === 1;
  const larderB = (hasJewelrySynergy('hollow_edge') && state.satiety <= 4 && isD1) ? 3 : 0;
  const isChallenged = e.buffs.some(b => b.id === 'challenged');
  const signetB = (isChallenged && hasJewelrySynergy('margaret_signet')) ? 2 : 0;
  const effectivePiercing = piercing || hollowB > 0 || larderB > 0 || signetB > 0;

  const heroElev = getTileElevation(c.heroTile);
  const enElev = getTileElevation(e.tile);
  const elevDmgB = (heroElev > enElev) ? 2 : 0;
  let dmg = Math.max(1, baseDmg + sharpB + hollowB + larderB + signetB + elevDmgB + exhPen - safeAffSum('dmgPen') + (isChallenged ? Math.floor(getStat('str') / 2) : 0));
  if (c.orcSurgeTurns > 0) dmg = Math.round(dmg * 1.3);

  let critReason = '';
  if (c.flankReady) {
    critReason = 'FLANK CRIT';
    c.flankReady = false;
  } else if (heroElev === 1 && enElev === -1) {
    critReason = 'HIGH-GROUND CRIT';
  } else if (isChallenged && isD1) {
    critReason = 'DUEL CRIT';
  } else if (e.mn <= 0 && (heavyBreak || piercing)) {
    critReason = 'BREAK CRIT';
  }
  const crit = !!critReason;
  if (crit) dmg = Math.round(dmg * getCritMult());

  const blk = effectivePiercing ? 0 : Math.min(e.block || 0, dmg);
  e.block = (e.block || 0) - blk; dmg -= blk;
  e.hp = Math.max(0, e.hp - dmg);
  const pos = getEnemyFXPos(e.uid, e.tile);
  spawnWeaponAnim(anim, pos.x, pos.y);
  triggerHeroPose(resolveHeroAttackPose(anim, label), 500);
  queueUnitAnim('hero', e.tile < c.heroTile ? 'anim-lunge-left' : 'anim-lunge-right');
  queueUnitAnim(e.uid, 'anim-hit-shake');
  if (anim === 'slam') AudioEngine.sfx.thud(); else if (anim === 'projectile') AudioEngine.sfx.gun(); else if (anim === 'shockwave') AudioEngine.sfx.chime(); else AudioEngine.sfx.slash();
  spawnFloat(pos.x, pos.y - 22, `${effectivePiercing ? '🗡 ' : ''}${crit ? critReason + ' ' : ''}-${dmg}`, crit ? '#e0a84b' : (effectivePiercing ? '#f87171' : '#dc4c4c'));
  logC(`${label}${effectivePiercing ? ' [PIERCE]' : ''}${crit ? ` [${critReason} ${getCritMult()}×]` : ''} → ${e.name}: ${dmg} dmg${blk ? ` (${blk} blk)` : ''}`, crit ? 'gold' : 'player');
  let shatTxt = '';
  if (drain > 0 && e.hp > 0) {
    const res = drainEnemyMn(e, drain);
    if (res.overflow > 0) shatTxt = ` + ${res.overflow} Shatter!`;
  }
  setCombatBanner(`${label} → ${e.name}: ${crit ? critReason + ' ' : ''}-${dmg} dmg${shatTxt}`, crit ? 'gold' : 'player');
}

function drainEnemyMn(e, amt) {
  const c = state.combat;
  if (!c || !e || e.hp <= 0 || amt <= 0) return { drained: 0, overflow: 0 };
  const was = e.mn > 0;
  const drained = Math.min(e.mn, amt);
  const overflow = Math.max(0, amt - e.mn);
  e.mn = Math.max(0, e.mn - drained);
  const pos = getEnemyFXPos(e.uid, e.tile);

  if (drained > 0) {
    AudioEngine.sfx.drain();
    spawnFloat(pos.x, pos.y + 8, `-${drained} MN`, '#38bdf8');
  }
  if (was && e.mn <= 0) {
    addEnemyBuff(e, 'demoralized', 'Demoralized', '💧', 'moss', 99);
    logC(`${e.name} DEMORALIZED (0 MN)! Excess drain now shatters HP!`, 'gold');
    if (hasJewelrySynergy('martyr_ring')) {
      c.ap += 1; drawCards(1);
      logC('💍 Ring of the Blind Martyr: +1 AP & Draw 1!', 'gold');
    }
    if (hasJewelrySynergy('spare_heal')) {
      healHero(3, 3);
      logC("💍 Warden's Seal Amulet: Demoralize restored +3 HP & +3 MN!", 'gold');
    }
  }
  if (overflow > 0 && e.hp > 0) {
    const shatTotal = overflow + (hasPerk('quiet_resolve') ? 3 : 0);
    e.hp = Math.max(0, e.hp - shatTotal);
    AudioEngine.sfx.shatter();
    spawnWeaponAnim('shatter', pos.x, pos.y);
    queueUnitAnim(e.uid, 'anim-shatter-shake');
    spawnFloat(pos.x, pos.y - 28, `-${shatTotal} SHATTER!`, '#c084fc');
    logC(`💥 Manergy Overflow! ${e.name} shatters for ${shatTotal} direct dmg!`, 'gold');
    if (e.hp <= 0) {
      state.shatterKills = (state.shatterKills || 0) + 1;
      c.shatterFinishKeys = c.shatterFinishKeys || [];
      c.shatterFinishKeys.push(e.tKey);
    }
    if (state.hero.classId === 'anti_priest') {
      const zHeal = Math.min(6, Math.max(2, Math.round(shatTotal * 0.5)));
      healHero(zHeal, 0);
      const hPos = getHeroFXPos();
      spawnFloat(hPos.x, hPos.y - 28, `🔥 +${zHeal} HP`, '#dc4c4c');
      logC(`🔥 Zealot's Torment: Siphoned +${zHeal} HP from Shatter!`, 'gold');
      if (e.hp <= 0) {
        c.shatterBonusXp = (c.shatterBonusXp || 0) + 15;
        c.shatterBonusScraps = (c.shatterBonusScraps || 0) + 6;
        logC(`💥 Zealot's Torment Finish! +15 Bonus XP & +6 Offering Scraps!`, 'gold');
      }
    }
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
      state.telemetry = state.telemetry || { sparedUnits: [], challengedCount: 0, stolenCount: 0, cellPatrolWon: false };
      state.telemetry.challengedCount = (state.telemetry.challengedCount || 0) + 1;
      addEnemyBuff(target, 'challenged', 'Challenged', '⚔', 'gold', 99);
      if (hasJewelrySynergy('margaret_signet')) { c.block += 4; logC("💍 Margaret's Lost Signet: +4 Block on Challenge!", 'gold'); }
      triggerHeroPose('attack_melee', 480);
      queueUnitAnim('hero', c.heroFacing === 'left' ? 'anim-lunge-left' : 'anim-lunge-right');
      setCombatBanner(`⚔ Challenged ${target.name}!`, 'gold');
      logC(`Challenged ${target.name}!`, 'player');
    } else if (a.id === 'heal') {
      AudioEngine.sfx.chime();
      let h = getStat('wis') * 2 + 2;
      if (c.orcSurgeTurns > 0) h = Math.round(h*1.3);
      healHero(h, 0);
      spawnWeaponAnim('heal', hPos.x, hPos.y);
      queueUnitAnim('hero', 'anim-guard-pulse');
      spawnFloat(hPos.x, hPos.y - 20, `+${h} HP`, '#45b572');
      setCombatBanner(`✚ Heal: +${h} HP`, 'player');
      logC(`Heal: +${h} HP`, 'player');
    } else if (a.id === 'torture') {
      AudioEngine.sfx.chime();
      const d = getStat('wis') * 2 + 1;
      hitEnemy(target, d, 5, 'Torture', 'shockwave', false, true);
    } else if (a.id === 'slice_of_pie') {
      const d = getStat('dex') * 2 + 1;
      addEnemyBuff(target, 'bleed', 'Bleeding', '🩸', 'bad', 2, 2);
      hitEnemy(target, d, 0, 'Slice of Pie', 'slash', true, false);
      state.scraps += 5; state.telemetry = state.telemetry || { sparedUnits: [], challengedCount: 0, stolenCount: 0, cellPatrolWon: false }; state.telemetry.stolenCount = (state.telemetry.stolenCount || 0) + 1; AudioEngine.sfx.coin();
      spawnFloat(hPos.x, hPos.y - 34, '+5 🪙', '#e0a84b');
      logC(`Picked 5 Scraps off ${target.name}!`, 'gold');
    } else if (a.id === 'sound_of_frogs') {
      AudioEngine.sfx.frog();
      triggerHeroPose('attack_ranged', 520);
      queueUnitAnim('hero', c.heroFacing === 'left' ? 'anim-lunge-left' : 'anim-lunge-right');
      const dr = 4 + Math.floor(getStat('cha') / 2);
      let totalShatter = 0;
      c.enemies.filter(e => e.hp > 0).forEach(e => {
        const pos = getEnemyFXPos(e.uid, e.tile);
        spawnWeaponAnim('shockwave', pos.x, pos.y);
        addEnemyBuff(e, 'rattled', 'Rattled', '🐸', 'violet', 2);
        const res = drainEnemyMn(e, dr);
        totalShatter += res.overflow;
      });
      setCombatBanner(`🐸 Sound of Frogs: ALL -${dr} MN & Rattled!${totalShatter ? ` (+${totalShatter} Shatter!)` : ''}`, totalShatter ? 'gold' : 'player');
      logC(`Sound of Frogs: Drained ${dr} MN & Rattled ALL foes!`, 'gold');
    }
  } else if (type === 'guard') {
    if (c.ap < 1) return;
    c.ap -= 1; c.usedAnchors.guard = true;
    const blk = Math.max(1, 5 + Math.floor(getStat('str')/2) + getGuardBonus() - safeAffSum('blockPen'));
    c.block += blk;
    c.braced = true;
    AudioEngine.sfx.block();
    spawnWeaponAnim('guard', hPos.x, hPos.y);
    triggerHeroPose('guard', 540);
    queueUnitAnim('hero', 'anim-guard-pulse');
    spawnFloat(hPos.x, hPos.y - 20, `+${blk} BLK • BRACED`, '#45b572');
    setCombatBanner(`🛡 Guard: +${blk} Block & BRACED (Push-Immune!)`, 'player');
    logC(`Guard: +${blk} Block & BRACED (immune to Pushes).`, 'player');
  } else if (type === 'moss') {
    const avail = Object.keys(state.mossBag).filter(k => state.mossBag[k] > 0);
    if (c.ap < 1 || !avail.length) return;
    if (avail.length === 1) {
      c.ap -= 1; c.usedAnchors.moss = true; consumeMoss(avail[0]);
      setCombatBanner(`🌿 Ate ${MOSSES[avail[0]].name}!`, 'player');
      logC(`Ate ${MOSSES[avail[0]].name}!`, 'player');
    } else {
      openModal('EAT MOSS IN COMBAT (1 AP)', [], `<div style="display:flex; flex-direction:column; gap:7px;">` +
        avail.map(k => `<button class="btn btn-moss" onclick="combatEatMoss('${k}')">🌿 ${MOSSES[k].name} (x${state.mossBag[k]}) — ${state.knownMosses.includes(k) ? MOSSES[k].known : MOSSES[k].unknown}</button>`).join('') + `</div>`);
      return;
    }
  }
  hideTT(); hideCardPreview(); checkFrontlineAdvance(); checkCombatEnd(); if (state.combat) renderCombatUI();
};

window.combatEatMoss = (k) => {
  closeModal();
  const c = state.combat; if (!c || c.ap < 1 || c.usedAnchors.moss) return;
  c.ap -= 1; c.usedAnchors.moss = true; consumeMoss(k);
  setCombatBanner(`🌿 Ate ${MOSSES[k].name}!`, 'player');
  logC(`Ate ${MOSSES[k].name}!`, 'player');
  renderCombatUI();
};

window.useBeltItem = (kind, id) => {
  const c = state.combat; if (!c || c.resolving || c.turnLocked) return;
  const apCost = (kind === 'cons' && ITEMS[id]?.ap === 0) ? 0 : 1;
  if (c.ap < apCost) return;
  const target = c.enemies.find(e => e.uid === c.targetUid && e.hp > 0);
  const hPos = getHeroFXPos();
  if (kind === 'vial') {
    if ((state.vialCharges[id] || 0) <= 0) return;
    c.ap -= 1; state.vialCharges[id]--; healHero(8, 6); AudioEngine.sfx.chime();
    spawnWeaponAnim('heal', hPos.x, hPos.y); queueUnitAnim('hero', 'anim-guard-pulse');
    spawnFloat(hPos.x, hPos.y - 22, '+8 HP / +6 MN', '#45b572');
    setCombatBanner('🧪 Holy Grease: +8 HP & +6 Manergy!', 'player');
    logC('Drank Holy Grease: +8 HP & +6 Manergy!', 'player');
  } else {
    const idx = state.inventory.indexOf(id); if (idx === -1) return;
    if ((id === 'pocket_sand' || id === 'rusted_shiv' || id === 'bile_vial') && !target) return;
    c.ap -= apCost; state.inventory.splice(idx, 1);
    if (id === 'guard_whistle') {
      AudioEngine.sfx.chime();
      if (hasLivingBoss()) c.wardenSound = 0;
      c.enemies.filter(e => e.hp > 0).forEach(e => addEnemyBuff(e, 'rattled', 'Rattled', '🐸', 'violet', 2));
      spawnFloat(hPos.x, hPos.y - 30, '📯 TURNKEY CODE!', '#38bdf8');
      setCombatBanner("📯 Guard's Whistle: All foes Rattled (2T)" + (hasLivingBoss() ? " & Warden Sound 0/3!" : "!"), 'gold');
      logC("📯 Off-Duty Guard's Whistle (0 AP): All foes Rattled 2T" + (hasLivingBoss() ? " & Blind Warden Sound Lock reset to 0/3!" : "!"), 'gold');
    } else if (id === 'stale_hardtack') {
      healHero(8, 0); state.satiety = Math.min(getMaxSatiety(), state.satiety + 2); AudioEngine.sfx.moss();
      spawnWeaponAnim('heal', hPos.x, hPos.y); spawnFloat(hPos.x, hPos.y - 22, '+8 HP / +2 SAT', '#df8538');
      setCombatBanner('🍞 Stale Hardtack: +8 HP & +2 Satiety!', 'player');
      logC('Stale Hardtack: +8 HP, +2 Satiety.', 'player');
    } else if (id === 'pocket_sand') {
      addEnemyBuff(target, 'blind', 'Blinded', '💨', 'bad', 2);
      hitEnemy(target, 4, 5, 'Pocket Sand', 'projectile');
    } else if (id === 'rusted_shiv') {
      addEnemyBuff(target, 'bleed', 'Bleeding', '🩸', 'bad', 2, 2);
      hitEnemy(target, 8, 0, 'Rusted Shiv', 'projectile', true);
    } else if (id === 'chitin_brew') {
      c.block += 12; c.braced = true; AudioEngine.sfx.block();
      spawnWeaponAnim('guard', hPos.x, hPos.y); spawnFloat(hPos.x, hPos.y - 24, '+12 BLK • BRACED', '#45b572');
      setCombatBanner('🧪 Chitin Bark-Brew: +12 Block & BRACED!', 'gold');
      logC('🧪 Chitin Bark-Brew: +12 Block & BRACED!', 'player');
    } else if (id === 'bile_vial') {
      hitEnemy(target, 6, 8, 'Spitter-Bile Sap', 'projectile', true);
    } else if (id === 'tallow_draught') {
      healHero(10, 0); state.satiety = Math.min(getMaxSatiety(), state.satiety + 3); state.slowHunger = (state.slowHunger || 0) + 1; AudioEngine.sfx.moss();
      spawnWeaponAnim('heal', hPos.x, hPos.y); spawnFloat(hPos.x, hPos.y - 24, '+10 HP / +3 SAT', '#e0a84b');
      setCombatBanner('🧪 Tallow Ration-Draught: +10 HP, +3 Satiety & +1 Slow-Hunger!', 'gold');
      logC('🧪 Tallow Ration-Draught: +10 HP, +3 Satiety & +1 Slow-Hunger!', 'player');
    }
  }
  hideTT(); hideCardPreview(); checkFrontlineAdvance(); checkCombatEnd(); if (state.combat) renderCombatUI();
};

window.toggleStowMode = () => {
  const c = state.combat;
  if (!c || c.resolving || c.turnLocked) return;
  if (!c.hand.length) { showToast('No cards in hand to Stow!'); return; }
  AudioEngine.sfx.click();
  if (stowSelectMode) {
    stowSelectMode = false;
    hideCardPreview();
    renderCombatUI();
    return;
  }
  hideCardPreview();
  stowSelectMode = true;
  renderCombatUI();
  renderStowPreviewBar();
};

function renderStowPreviewBar() {
  const c = state?.combat;
  const bar = document.getElementById('card-preview-bar');
  if (!c || !bar) return;
  const unlim = hasExpeditionPack();
  const heldCards = c.hand.filter(x => (c.heldUids || []).includes(x.uid));
  const freshDraw = Math.max(0, 3 - heldCards.length);
  bar.innerHTML = `
    <div class="cpb-info">
      <div class="cpb-title">
        <span>🎒 ${unlim ? 'Expedition Pack: Stow Any Cards' : 'Stow 1 Card'} (0 AP)</span>
        <span class="pill" style="border-color:var(--emerald); color:#bbf7d0;">Draw ${freshDraw} Fresh Next Turn</span>
      </div>
      <div class="cpb-desc">${heldCards.length ? `Stowing: <strong>${heldCards.map(x => x.name).join(', ')}</strong>. Click cards to toggle.` : (unlim ? 'Click as many cards in hand as you want to carry into next turn!' : 'Click 1 card in your hand below to carry it into next turn.')}</div>
    </div>
    <div class="cpb-actions">
      ${heldCards.length ? '<button class="btn btn-sm" onclick="clearStowedCard()">Unstow All</button>' : ''}
      <button class="btn btn-sm btn-moss" onclick="toggleStowMode()">Done</button>
    </div>
  `;
  bar.classList.add('active');
}

window.stowCardByIdx = (idx) => {
  const c = state.combat;
  if (!c || c.resolving || c.turnLocked) return;
  const card = c.hand[idx];
  if (!card) return;
  AudioEngine.sfx.click();
  c.heldUids = c.heldUids || [];
  const unlim = hasExpeditionPack();
  const pos = c.heldUids.indexOf(card.uid);
  if (pos !== -1) {
    c.heldUids.splice(pos, 1);
    showToast(`Unstowed "${card.name}".`);
  } else if (unlim) {
    c.heldUids.push(card.uid);
    showToast(`🎒 Expedition Pack: Stowed "${card.name}" (${c.heldUids.length} stowed)!`);
  } else {
    c.heldUids = [card.uid];
    stowSelectMode = false;
    hideCardPreview();
    showToast(`🎒 Stowed "${card.name}" for next turn (draws 2 fresh cards).`);
  }
  renderCombatUI();
  if (stowSelectMode) renderStowPreviewBar();
};

window.clearStowedCard = () => {
  const c = state.combat;
  if (!c) return;
  c.heldUids = [];
  stowSelectMode = false;
  hideCardPreview();
  showToast('Cleared all stowed cards (will draw 3 fresh cards).');
  renderCombatUI();
};

window.spareEnemy = (uid, ev) => {
  if (ev) { ev.stopPropagation(); ev.preventDefault(); }
  const c = state.combat;
  if (!c || c.resolving || c.turnLocked) return;
  if (c.ap < 1) { showToast('Need 1 AP to Spare!'); return; }
  const e = c.enemies.find(x => x.uid === uid && x.hp > 0);
  if (!e) return;
  if (e.mn > 0) { showToast('Drain enemy Manergy to 0 (Demoralized) before Sparing!'); return; }

  c.ap -= 1;
  e.spared = true;
  e.hp = 0;
  state.sparedCount = (state.sparedCount || 0) + 1;
  c.sparedEnemies = c.sparedEnemies || [];
  c.sparedEnemies.push(e.name);
  c.sparedUnitKeys = c.sparedUnitKeys || [];
  c.sparedUnitKeys.push(e.tKey);
  state.telemetry = state.telemetry || { sparedUnits: [], challengedCount: 0, stolenCount: 0, cellPatrolWon: false };
  if (!state.telemetry.sparedUnits.includes(e.tKey)) state.telemetry.sparedUnits.push(e.tKey);

  const pos = getEnemyFXPos(e.uid, e.tile);
  AudioEngine.sfx.chime();
  spawnWeaponAnim('heal', pos.x, pos.y);
  spawnFloat(pos.x, pos.y - 28, '🕊 SPARED!', '#45b572');
  const line = e.spareLine || `${e.name} yields peacefully and steps aside!`;
  logC(`🕊 SPARED ${e.name}: ${line}`, 'gold');
  setCombatBanner(`🕊 Spared ${e.name}!`, 'gold');

  if (hasJewelrySynergy('spare_heal')) {
    healHero(3, 3);
    logC("💍 Warden's Seal Amulet: Spare restored +3 HP & +3 MN!", 'gold');
  }
  if (hasJewelrySynergy('peace_beads')) {
    healHero(0, 3); c.block += 4;
    logC("💍 Penitent's Peace Beads: Spare restored +3 MN & +4 Block!", 'gold');
  }
  if (hasPerk('quiet_resolve')) {
    healHero(4, 4);
    logC('🕊 Quiet Resolve: Spare restored +4 HP & +4 MN!', 'gold');
  }
  if (state.hero.classId === 'true_priest') {
    healHero(4, 6);
    c.shatterBonusXp = (c.shatterBonusXp || 0) + 15;
    c.shatterBonusScraps = (c.shatterBonusScraps || 0) + 6;
    const hPos = getHeroFXPos();
    spawnFloat(hPos.x, hPos.y - 30, '🕊 +4 HP / +6 MN', '#38bdf8');
    logC(`🕊 Mercy's Grace: +4 HP, +6 MN, +15 Bonus XP & +6 Peace Offering Scraps!`, 'gold');
  }

  hideTT(); hideCardPreview();
  checkFrontlineAdvance();
  checkCombatEnd();
  if (state.combat) renderCombatUI();
};

/* ==================== PLAY CARD (RANGE-VALIDATED + LUNGE / HOP / PUSH / PULL) ==================== */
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

  if (card.moveChoice) { showMoveChoiceBar(idx); return; }

  let target = c.enemies.find(e => e.uid === c.targetUid && e.hp > 0);
  const validTargets = getValidTargetsForCard(card);
  const r = getCardRange(card);

  if (card.scope !== 'SELF') {
    if (card.scope === 'ALL') {
      if (!validTargets.length) {
        showToast(`🎯 No enemies in range (${formatRangeBadge(card)})!`);
        return;
      }
    } else {
      if (!target || !isEnemyInCardRange(card, target)) {
        if (validTargets.length === 1) {
          target = validTargets[0];
          c.targetUid = target.uid;
          updateHeroFacing();
        } else if (validTargets.length > 1) {
          showToast(`🎯 Target is out of range! Click an enemy in ${formatRangeBadge(card)} first.`);
          showCardPreview(idx);
          return;
        } else {
          showToast(`🎯 Out of range! Needs ${formatRangeBadge(card)} — Step, Swap, or Hold this card.`);
          return;
        }
      }
    }
  }

  c.ap -= card.ap; c.hand.splice(idx, 1); c.heldUids = (c.heldUids || []).filter(id => id !== card.uid);
  if ((card._origAp ?? card.ap) >= 2) addWardenSound(1, card.name);
  AudioEngine.sfx.card(); hideTT(); hideCardPreview();

  // Optional Lunge toward target before melee hit (e.g., Low Lunge at Dist 2)
  if (card.lunge && target && tileDist(c.heroTile, target.tile) > 1) {
    const dir = target.tile > c.heroTile ? 1 : -1;
    const dest = c.heroTile + dir;
    if (dest >= 1 && dest <= 5 && getOccupantAt(dest) === null) {
      c.heroTile = dest;
      c.heroFacing = dir > 0 ? 'right' : 'left';
      queueUnitAnim('hero', dir > 0 ? 'anim-step-right' : 'anim-step-left');
      logC(`► Lunged onto Tile ${dest}!`, 'player');
      triggerTerrainEntryForHero(dir, false, false);
    }
  }

  const anim = card.anim || 'slash';
  const hasAttack = !!(card.dmg || card.dice);
  const targets = card.scope === 'ALL' ? validTargets : (card.scope !== 'SELF' && target ? [target] : []);
  const hPos = getHeroFXPos();

  if (targets.length && (hasAttack || card.drain || card.bleed || card.blind || card.rattle || card.pull || card.push || card.wildWeast)) {
    const consumeBonus = hasAttack && c.bonusNextDmg > 0;
    if (card.rattle) AudioEngine.sfx.frog();
    targets.forEach(e => {
      if (card.bleed) addEnemyBuff(e, 'bleed', 'Bleeding', '🩸', 'bad', 2, card.bleed);
      if (card.blind) addEnemyBuff(e, 'blind', 'Blinded', '💨', 'bad', card.blind);
      if (card.rattle) addEnemyBuff(e, 'rattled', 'Rattled', '🐸', 'violet', card.rattle);
      if (hasAttack) {
        const dmgVal = calcCardDamage(card, e);
        hitEnemy(e, dmgVal, card.drain || 0, card.name, anim, !!card.piercing, (card._origAp ?? card.ap) >= 2);
      } else if (card.drain) {
        const res = drainEnemyMn(e, card.drain);
        logC(`${card.name} → ${e.name}: -${res.drained} MN${res.overflow ? ` (+${res.overflow} Shatter)` : ''}`, 'player');
        setCombatBanner(`${card.name} → ${e.name}: -${card.drain} MN${res.overflow ? ` • ${res.overflow} Shatter!` : ''}`, res.overflow ? 'gold' : 'player');
      }
      if (e.hp > 0 && card.pull) pullEnemy(e);
      if (e.hp > 0 && card.push) pushEnemy(e);
      if (card.wildWeast) {
        const ch = getStat('cha');
        const roll = Math.floor(Math.random() * 4);
        if (roll === 0) {
          state.scraps += 6; AudioEngine.sfx.coin();
          if (e.hp > 0) hitEnemy(e, ch + 2, 0, 'Weast Jackpot!', 'slam', true);
          spawnFloat(hPos.x, hPos.y - 34, '🎲 WEAST +6🪙', '#e0a84b');
          logC(`🎲 Weast Quirk (Jackpot!): +6 Scraps & piercing bonus hit!`, 'gold');
        } else if (roll === 1) {
          const b = 6 + ch; c.block += b; AudioEngine.sfx.block();
          spawnFloat(hPos.x, hPos.y - 24, `🎲 +${b} BLK`, '#45b572');
          logC(`🎲 Weast Quirk (Sideways Ward!): +${b} Block!`, 'gold');
        } else if (roll === 2) {
          if (e.hp > 0) { addEnemyBuff(e, 'blind', 'Blinded', '💨', 'bad', 2); drainEnemyMn(e, 5 + ch); }
          logC(`🎲 Weast Quirk (Bent Sight!): -${5 + ch} MN & Blind 2T!`, 'gold');
        } else {
          c.ap += 1; drawCards(1); AudioEngine.sfx.chime();
          spawnFloat(hPos.x, hPos.y - 28, '🎲 +1 AP & DRAW!', '#38bdf8');
          logC(`🎲 Weast Quirk (Borrowed Second!): +1 AP & Draw 1 card!`, 'gold');
        }
      }
    });
    if (consumeBonus) c.bonusNextDmg = 0;
  }

  // Hop Back after shot (or Wall-Kick enemy away if hero's back is against Tile 1 / Tile 5!)
  if (card.hopBack && target) {
    const awayDir = c.heroTile < target.tile ? -1 : 1;
    const dest = c.heroTile + awayDir;
    if (dest >= 1 && dest <= 5 && getOccupantAt(dest) === null) {
      c.heroTile = dest;
      queueUnitAnim('hero', awayDir > 0 ? 'anim-step-right' : 'anim-step-left');
      logC(`◄ Hopped back to Tile ${dest}!`, 'player');
    } else if (target.hp > 0) {
      logC(`⚡ Wall-Kick! Cornered on Tile ${c.heroTile}, recoil shoves ${target.name} back!`, 'gold');
      pushEnemy(target);
    }
  }

  const selfParts = [];
  if (card.block) {
    const blk = Math.max(1, card.block + (card.blockScale ? Math.floor(getStat(card.blockScale) / 2) : 0) - safeAffSum('blockPen'));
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
  if (card.sidestep) {
    c.sidestep = (c.sidestep || 0) + card.sidestep;
    selfParts.push(`+${card.sidestep} 💨 Sidestep`);
    queueUnitAnim('hero', 'anim-dodge-hop');
    spawnFloat(hPos.x, hPos.y - 36, `+${card.sidestep} 💨 SIDESTEP`, '#38bdf8');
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

  if (card._origAp !== undefined) { card.ap = card._origAp; delete card._origAp; }
  c.discard.push(card);
  checkFrontlineAdvance();
  checkCombatEnd();
  if (state.combat) renderCombatUI();
}

/* ==================== ENEMY TURN (SPATIAL MOVEMENT + ATTACKS) ==================== */
function moveEnemyOneStep(e, mode) {
  const c = state?.combat;
  if (!c || !e || e.hp <= 0) return false;
  const towardDir = c.heroTile > e.tile ? 1 : -1;
  const dir = mode === 'away' ? -towardDir : towardDir;
  const dest = e.tile + dir;
  if (dest < 1 || dest > 5) return false;
  const occ = getOccupantAt(dest);
  if (occ === 'hero' || occ === 'wall') return false;
  if (occ) {
    // Ally-Swap so melee monsters never traffic-jam behind their own ranged ally!
    const oldTile = e.tile;
    e.tile = dest;
    occ.tile = oldTile;
    queueUnitAnim(e.uid, dir > 0 ? 'anim-row-push' : 'anim-row-pull');
    queueUnitAnim(occ.uid, dir > 0 ? 'anim-row-pull' : 'anim-row-push');
    return true;
  }
  e.tile = dest;
  queueUnitAnim(e.uid, dir > 0 ? 'anim-row-push' : 'anim-row-pull');
  triggerTerrainEntryForEnemy(e, dir, false, false);
  return true;
}

function vaultSwapEnemyWithHero(e) {
  const c = state?.combat;
  if (!c || !e || e.hp <= 0) return false;
  if (tileDist(c.heroTile, e.tile) !== 1) return false;
  const oldEnemyTile = e.tile;
  const dir = c.heroTile > e.tile ? 1 : -1;
  e.tile = c.heroTile;
  c.heroTile = oldEnemyTile;
  updateHeroFacing();
  queueUnitAnim(e.uid, dir > 0 ? 'anim-vault-right' : 'anim-vault-left');
  queueUnitAnim('hero', dir > 0 ? 'anim-swap-left' : 'anim-swap-right');
  return true;
}

function endPlayerTurn() {
  const c = state.combat; if (!c || c.resolving || c.turnLocked) return;
  hideCardPreview();
  stowSelectMode = false;
  c.turnLocked = true;
  if (getTileTerrain(c.heroTile) === 'scorched') {
    damageHero(4);
    const hp2 = getHeroFXPos();
    AudioEngine.sfx.thud();
    spawnFloat(hp2.x, hp2.y - 28, '🔥 SCORCHED -4!', '#f97316');
    logC(`🔥 Scorched Grate (Tile ${c.heroTile}): Ended turn on hot bronze (-4 Piercing HP)!`, 'enemy');
  }
  const sid = c.sessionId;
  const actingList = c.enemies.filter(x => x.hp > 0).sort((a, b) => tileDist(c.heroTile, a.tile) - tileDist(c.heroTile, b.tile));
  renderCombatUI();

  let eIdx = 0;

  const finishEnemyPhase = () => {
    const cur = state?.combat;
    if (!cur || cur.resolving || cur.sessionId !== sid) return;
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
  };

  const stepEnemy = () => {
    const cur = state?.combat;
    if (!cur || cur.resolving || cur.sessionId !== sid) return;
    while (eIdx < actingList.length && actingList[eIdx].hp <= 0) eIdx++;
    if (eIdx >= actingList.length || state.hero.hp <= 0) { finishEnemyPhase(); return; }

    const e = actingList[eIdx++];
    cur.actingUid = e.uid;
    const ePos = getEnemyFXPos(e.uid, e.tile);

    if (cur.districtRule === 'crypts' && cur.turn === 2 && e.mn > 0 && e.mn < e.maxMn) {
      e.mn = Math.min(e.maxMn, e.mn + 2);
      spawnFloat(ePos.x, ePos.y - 34, '💧 HUM +2 MN', '#a774e8');
      logC(`💧 The 4/4 Hum: ${e.name} resonates (+2 MN)!`, 'enemy');
    }
    const enTerr = getTileTerrain(e.tile);
    if (enTerr === 'moss_mn' && e.mn < e.maxMn) {
      e.mn = Math.min(e.maxMn, e.mn + 3);
      spawnFloat(ePos.x, ePos.y - 26, '🌿 +3 MN', '#38bdf8');
      logC(`🌿 Glowing Moss (Tile ${e.tile}): ${e.name} restores +3 MN!`, 'enemy');
    } else if (enTerr === 'vent_hp' && e.hp < e.maxHp) {
      e.hp = Math.min(e.maxHp, e.hp + 3);
      spawnFloat(ePos.x, ePos.y - 26, '♨ +3 HP', '#45b572');
      logC(`♨ Warm Seep (Tile ${e.tile}): ${e.name} restores +3 HP!`, 'enemy');
    } else if (enTerr === 'brass_vent') {
      e.mn = Math.min(e.maxMn, e.mn + 2); e.block = (e.block || 0) + 3;
      spawnFloat(ePos.x, ePos.y - 26, '⚙ +2MN/+3B', '#e0a84b');
      logC(`⚙ Brass Vent (Tile ${e.tile}): ${e.name} gains +2 MN & +3 Block!`, 'enemy');
    }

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
        setTimeout(stepEnemy, 340);
        return;
      }
    }

    const plan = planEnemyTurn(e, cur.turn);
    const actions = plan.actions;
    let aIdx = 0;

    const runAction = () => {
      const live = state?.combat;
      if (!live || live.resolving || live.sessionId !== sid) return;
      if (e.hp <= 0 || state.hero.hp <= 0 || aIdx >= actions.length) {
        if (e.isBoss && live.wardenSound > 0) {
          live.wardenSound = Math.max(0, live.wardenSound - 1);
          logC(`🔇 Blind Warden listens in the dark (Sound Lock decayed to ${live.wardenSound}/3).`, 'player');
        }
        if (e.hp > 0 && getTileTerrain(e.tile) === 'scorched') {
          e.hp = Math.max(0, e.hp - 4);
          const ep2 = getEnemyFXPos(e.uid, e.tile);
          spawnFloat(ep2.x, ep2.y - 28, '🔥 SCORCHED -4!', '#f97316');
          logC(`🔥 Scorched Grate (Tile ${e.tile}): ${e.name} burns for 4 Piercing dmg!`, 'gold');
        }
        e.buffs = e.buffs.filter(b => { if (b.turns < 90) b.turns--; return b.turns > 0; });
        renderCombatUI();
        setTimeout(stepEnemy, state.hero.hp <= 0 ? 440 : 340);
        return;
      }

      const mv = actions[aIdx++];
      const hPos = getHeroFXPos();
      const curEPos = getEnemyFXPos(e.uid, e.tile);
      if (mv.mnCost) e.mn = Math.max(0, e.mn - mv.mnCost);

      if (mv.type === 'move') {
        const moved = moveEnemyOneStep(e, mv.moveDir || 'toward');
        AudioEngine.sfx.whoosh();
        setCombatBanner(moved ? `👣 ${e.name} ${mv.name}s to Tile ${e.tile}!` : `👣 ${e.name} holds Tile ${e.tile}.`, 'enemy');
        logC(moved ? `${e.name} ${mv.name}s to Tile ${e.tile}.` : `${e.name} cannot move.`, 'enemy');
      } else if (mv.type === 'scramble') {
        const swapped = vaultSwapEnemyWithHero(e);
        AudioEngine.sfx.whoosh();
        if (swapped) {
          spawnFloat(curEPos.x, curEPos.y - 28, '🤸 SCRAMBLE!', '#e0a84b');
          setCombatBanner(`🤸 ${e.name} scrambles past you onto Tile ${e.tile}!`, 'enemy');
          logC(`🤸 ${e.name} Vault-Swaps past you onto Tile ${e.tile} to escape the corner!`, 'enemy');
        } else {
          e.block = (e.block || 0) + 4;
          logC(`${e.name} takes cover (+4 Block).`, 'enemy');
        }
      } else if (mv.type === 'cover') {
        const blkGain = mv.block || 4;
        e.block = (e.block || 0) + blkGain;
        AudioEngine.sfx.block();
        spawnFloat(curEPos.x, curEPos.y - 20, `🛡 +${blkGain} BLK`, '#45b572');
        queueUnitAnim(e.uid, 'anim-guard-pulse');
        setCombatBanner(`🛡 ${e.name} is pinned too close — Takes Cover (+${blkGain} Block)!`, 'enemy');
        logC(`🛡 ${e.name} cannot fire at Dist ${tileDist(live.heroTile, e.tile)} — Takes Cover (+${blkGain} Block)!`, 'enemy');
      } else if (mv.type === 'guard') {
        e.block = (e.block || 0) + mv.block;
        live.enemies.forEach(ally => { if (ally.uid !== e.uid && ally.hp > 0) ally.dmg += 2; });
        AudioEngine.sfx.block();
        spawnFloat(curEPos.x, curEPos.y - 20, `+${mv.block} BLK`, '#45b572');
        queueUnitAnim(e.uid, 'anim-guard-pulse');
        setCombatBanner(`🛡 ${e.name}: ${mv.name} (+${mv.block} Block)`, 'enemy');
        logC(`${e.name} uses ${mv.name}: +${mv.block} Block & bolsters allies!`, 'enemy');
      } else {
        const nowDist = tileDist(live.heroTile, e.tile);
        const minR = e.minR || 1;
        const baseMaxR = e.maxR || (e.role === 'back' ? 3 : 1);
        const maxR = getEffectiveRange([minR, baseMaxR], e.tile, live.heroTile)[1];
        if (!e.isBoss && nowDist > maxR) {
          moveEnemyOneStep(e, 'toward');
          AudioEngine.sfx.whoosh();
          setCombatBanner(`👣 ${e.name} advances to Tile ${e.tile}!`, 'enemy');
          logC(`${e.name} out of range (D${nowDist} > D${maxR}) — steps closer to Tile ${e.tile}.`, 'enemy');
        } else if (!e.isBoss && nowDist < minR) {
          const backed = moveEnemyOneStep(e, 'away');
          if (backed) {
            AudioEngine.sfx.whoosh();
            setCombatBanner(`◄ ${e.name} backpedals to Tile ${e.tile}!`, 'enemy');
            logC(`${e.name} too close (D${nowDist} < D${minR}) — backpedals to Tile ${e.tile}.`, 'enemy');
          } else {
            e.block = (e.block || 0) + 4;
            AudioEngine.sfx.block();
            spawnFloat(curEPos.x, curEPos.y - 20, '🛡 +4 BLK', '#45b572');
            setCombatBanner(`🛡 ${e.name} pinned too close to fire (+4 Block)!`, 'enemy');
            logC(`${e.name} pinned at Dist ${nowDist} (needs D${minR}-${maxR}) — takes cover (+4 Block)!`, 'enemy');
          }
        } else {
          queueUnitAnim(e.uid, live.heroTile < e.tile ? 'anim-lunge-left' : 'anim-lunge-right');
          const enElevBonus = (getTileElevation(e.tile) > getTileElevation(live.heroTile)) ? 2 : 0;
          const wardenMod = e.isBoss ? ((live.wardenSound || 0) >= 3 ? 3 : ((live.wardenSound || 0) <= 0 ? -3 : 0)) : 0;
          const brittlePen = getHungerState().brittleDmg;
          let raw = Math.max(1, mv.dmg + enElevBonus + wardenMod + brittlePen + (live.auditedTurns > 0 ? 2 : 0) + safeAffSum('incomingDmg'));
          if (e.buffs.some(b => b.id === 'blind')) raw = Math.round(raw * 0.65);
          if (e.buffs.some(b => b.id === 'rattled')) raw = Math.round(raw * 0.8);
          if ((live.sidestep || 0) > 0) {
            live.sidestep -= 1;
            live.flankReady = true;
            AudioEngine.sfx.dodge();
            const awayDir = live.heroTile < e.tile ? -1 : 1;
            const hopDest = live.heroTile + awayDir;
            let moveNote = '';
            if (hopDest >= 1 && hopDest <= 5 && getOccupantAt(hopDest) === null) {
              live.heroTile = hopDest;
              queueUnitAnim('hero', awayDir > 0 ? 'anim-step-right' : 'anim-step-left');
              moveNote = ` & hopped to T${hopDest}`;
            } else if (tileDist(live.heroTile, e.tile) === 1) {
              const oldH = live.heroTile;
              live.heroTile = e.tile;
              e.tile = oldH;
              queueUnitAnim('hero', awayDir < 0 ? 'anim-vault-right' : 'anim-vault-left');
              queueUnitAnim(e.uid, awayDir < 0 ? 'anim-swap-left' : 'anim-swap-right');
              moveNote = ` & Vault-Swapped to T${live.heroTile}`;
            } else {
              queueUnitAnim('hero', 'anim-dodge-hop');
            }
            updateHeroFacing();
            spawnFloat(hPos.x, hPos.y - 24, '💨 SIDESTEP!', '#38bdf8');
            setCombatBanner(`💨 Sidestepped ${e.name}'s ${mv.name}${moveNote} (⚡ FLANK CRIT next turn)!`, 'gold');
            logC(`💨 SIDESTEPPED ${e.name} (${mv.name})${moveNote} — ⚡ FLANK CRIT primed!`, 'gold');
          } else {
            let dmg = Math.max(1, raw - getDef());
            if (state.hero.raceId === 'dwarf') dmg = Math.max(1, Math.round(dmg * 0.85));
            const blk = Math.min(live.block, dmg); live.block -= blk; dmg -= blk;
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
            if (mv.audit && (!e.isBoss || (live.wardenSound || 0) > 0)) { live.auditedTurns = 2; logC('You are MARKED by the Warden (+2 incoming dmg, 2T)!', 'enemy'); }
            else if (mv.audit && e.isBoss && (live.wardenSound || 0) <= 0) { logC('🔇 Quiet Stance! The Blind Warden swings wide and fails to MARK you!', 'gold'); }
            if (mv.drain > 0) {
              const dr = Math.max(1, mv.drain - Math.floor(getStat('wis')/2));
              state.hero.mn = Math.max(0, state.hero.mn - dr);
              AudioEngine.sfx.drain();
              spawnFloat(hPos.x, hPos.y + 8, `-${dr} MN`, '#38bdf8');
              logC(`${e.name} drains ${dr} Manergy!`, 'enemy');
            }
            if (mv.pushHero && state.hero.hp > 0) pushHeroByEnemy(e);
          }
        }
      }

      renderCombatUI();
      setTimeout(runAction, state.hero.hp <= 0 ? 400 : 310);
    };

    runAction();
  };

  setTimeout(stepEnemy, 120);
}

/* ==================== LOOT, VICTORY & CHAPTER I SUMMARY ==================== */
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
  const sparedNames = c.sparedEnemies || [];
  const bossSpared = enc.isBoss && c.enemies.some(e => e.isBoss && e.spared);
  const bonusXp = c.shatterBonusXp || 0;
  const bonusScraps = c.shatterBonusScraps || 0;

  state.combat = null;
  clearCombatOverlays();
  setDockMode('explore');
  AudioEngine.startMusic('explore'); AudioEngine.sfx.victory();
  if (state.hallucinate > 0) { state.hallucinate--; gainXP(20); showToast('🌀 Neon Spore Vision: +20 Bonus XP!'); }

  if (enc.isTutorial) {
    const tutScraps = enc.scraps + bonusScraps;
    const tutXp = enc.xp + bonusXp;
    state.scraps += tutScraps;
    const dropId = (state.hero.classId === 'rogue' || state.hero.classId === 'bard') ? 'squeaky_boots' : 'soup_pot';
    state.inventory.push(dropId);
    gainXP(tutXp);
    finishOpeningTutorial(dropId);
    if (typeof showLootShowcase === 'function') {
      showLootShowcase({
        kind: sparedNames.length ? 'spare' : 'victory',
        title: sparedNames.length ? '🕊 FIRST PEACEFUL VICTORY!' : '⚔ FIRST VICTORY: The Chute Scavenger',
        subtitle: 'Equip your new gear right here or via Gear & Party',
        xpGain: tutXp,
        scraps: tutScraps,
        items: [dropId],
        sparedNames
      });
    }
    return;
  }

  if (enc.isBoss) {
    if (state.campSharpFights > 0) state.campSharpFights--;
    unlockAch('ch1_clear'); if (state.difficulty !== 'standard') unlockAch('ironman_clear');
    const q = state.quests.find(x => x.id === 'main'); if (q) q.done = true;
    state.materials = state.materials || { raw_iron: 0, sun_brass: 0, singing_stone: 0, crawler_chitin: 0, spitter_bile: 0, ogre_tallow: 0 };
    state.materials.raw_iron += 2;
    state.materials.sun_brass += 1;
    state.scraps += enc.scraps + bonusScraps;
    state.flags.ch1_cleared = true;
    if (typeof syncMainQuestEntry === 'function') syncMainQuestEntry();
    if (bossSpared) state.flags.spared_warden = true;
    gainXP(enc.xp + bonusXp);
    const showCh1Summary = (opt) => {
      saveCampaign(true);
      const m = state.materials;
      const bondedNames = Object.keys(COMPANIONS).filter(k => state.companions[k]?.bonded).map(k => COMPANIONS[k].name);
      const matSummary = Object.values(MATERIALS)
        .filter(mt => (m[mt.id] || 0) > 0)
        .map(mt => `<span class="pill" style="border-color:var(--moss); color:#dff6ff;">${mt.name} x${m[mt.id]}</span>`).join(' ') || '<span style="color:var(--muted);">None gathered yet</span>';
      const dilTxt = opt ? `<strong>${opt.choiceKey ? opt.choiceKey.toUpperCase() : (opt.choice || '').toUpperCase()}</strong> — ${opt.summary}` : 'Unresolved';
      const wardenLine = bossSpared
        ? `The Blind Warden bows its blindfolded head in eerie stillness and steps aside, unsealing the stone stairs descending into <strong>Chapter II: The Buried Streets</strong>. <em>(Pacifist Clear!)</em>`
        : `The Blind Warden collapses into ancient brass dust, unsealing the wide stone stairs descending into <strong>Chapter II: The Buried Streets</strong>.`;
      setEventUI('Chapter I Complete: Descent to The Buried Streets', bossSpared ? '🕊 Pacifist Clear • Auto-Saved' : 'Auto-Saved • Chapter II Ready',
        `<div class="ch1-summary-card">
          <p>${wardenLine} (+2 Raw Iron, +1 Sun-Brass, +${enc.scraps + bonusScraps} Scraps)</p>
          <div class="ch1-sum-grid">
            <div><span class="ch1-lbl">Hero:</span> Lv ${state.hero.level} ${CLASSES[state.hero.classId].name} (${RACES[state.hero.raceId].name})</div>
            <div><span class="ch1-lbl">Evidence &amp; Spared:</span> ${state.discoveredLeads.length} Proofs • ${state.sparedCount || 0} Spared</div>
            <div><span class="ch1-lbl">Allies:</span> ${bondedNames.length ? bondedNames.join(', ') : 'Solo'}</div>
            <div><span class="ch1-lbl">Scraps:</span> ${state.scraps} Carried • ${state.stashedScraps} Banked</div>
          </div>
          <div style="font-size:12px;"><span class="ch1-lbl">Dilemma I:</span> ${dilTxt}</div>
          <div style="display:flex; gap:5px; flex-wrap:wrap; align-items:center; font-size:11.5px;"><span class="ch1-lbl">Stockpiled for Ch. II Forge &amp; Witch:</span> ${matSummary}</div>
        </div>`,
        [
          { text: "⬇ Descend to Chapter II: The Buried Streets! (Gort's Forge, Marrow & Hunger Shift)", fn: () => { hideLootShowcase(); enterChapterTwo(); } },
                    { text: "🧭 Continue Exploring The King's Pit (Prepare & Gather for Ch. II)", fn: () => { hideLootShowcase(); presentPathways('The upper Vaults are quieter now, while the humming stairs to The Buried Streets await.'); } },
          { text: '💾 Save & Open Journal (Copy Save JSON)', fn: () => { hideLootShowcase(); saveCampaign(true); openJournal('save'); } },
          { text: '🏠 Save & Return to Title', fn: () => { hideLootShowcase(); saveCampaign(true); switchScreen('title'); } }
        ]);
      if (typeof showLootShowcase === 'function') {
        showLootShowcase({
          kind: bossSpared ? 'spare' : 'victory',
          title: bossSpared ? '🕊 CHAPTER I CLEARED (PACIFIST)' : '🏆 CHAPTER I BOSS DEFEATED!',
          subtitle: "The Blind Warden's Gate Unsealed",
          xpGain: enc.xp + bonusXp,
          scraps: enc.scraps + bonusScraps,
          materials: [{ id: 'raw_iron', qty: 2 }, { id: 'sun_brass', qty: 1 }],
          sparedNames
        });
      }
    };
    if (typeof Reactions !== 'undefined' && !state.dilemmas?.scent_in_moss) {
      Reactions.showDilemma1(showCh1Summary);
    } else {
      showCh1Summary(state.dilemmas?.scent_in_moss);
    }
    return;
  }

  if (state.campSharpFights > 0) state.campSharpFights--;
  const cls = state.hero.classId;
  let scrapMult = cls === 'rogue' ? 1.25 : 1;
  const roccoActive = (state.activeCompanion === 'ted' && state.companions?.ted?.bonded);
  if (roccoActive) scrapMult += 0.2;
  const gravyScraps = hasJewelrySynergy('gravy_boat') ? 4 : 0;
  const sluiceScraps = (state.currentDistrict === 'sluices') ? 3 : 0;
  const totalScraps = Math.round(enc.scraps * scrapMult) + bonusScraps + gravyScraps + sluiceScraps;
  const totalXp = enc.xp + bonusXp;
  state.scraps += totalScraps;

  const lootedItems = [];
  const dropId = pickEncounterDrop(enc);
  if (dropId && (dropId === 'ted_barrel' || dropId === 'relic_censer' || sparedNames.length > 0 || Math.random() < 0.85)) {
    state.inventory.push(dropId);
    lootedItems.push(dropId);
  }

  const harvestList = [];
  enc.units.forEach(uKey => {
    const mId = ENEMY_TEMPLATES[uKey]?.scavengeMat;
    if (mId && MATERIALS[mId]) harvestList.push(mId);
  });
  if (typeof pendingHarvestMats !== 'undefined') pendingHarvestMats = [...harvestList];

  const extraBadges = [];
  if (cls === 'rogue') extraBadges.push('🥧 Slippery Fingers +25% 🪙');
  if (roccoActive) extraBadges.push('🐀 Rocco Scrap Hound +20% 🪙');
  if (gravyScraps) extraBadges.push('🏺 Gravy-Boat +4 🪙');
  if (sluiceScraps) extraBadges.push('🛢 Sluices Contraband +3 🪙');
  if (cls === 'true_priest' && sparedNames.length > 0) extraBadges.push(`🕊 Mercy's Grace (+${bonusXp} XP, +${bonusScraps} 🪙)`);
  if (cls === 'anti_priest' && bonusXp > 0) extraBadges.push(`💥 Zealot's Torment (+${bonusXp} XP, +${bonusScraps} 🪙)`);

  if (c.encId === 'cellblock_patrol') {
    state.telemetry = state.telemetry || { sparedUnits: [], challengedCount: 0, stolenCount: 0, cellPatrolWon: false };
    state.telemetry.cellPatrolWon = true;
  }
  if (c.encId === 'heist_guards') {
    state.flags.heist_done = true;
    const cdS1 = typeof getChainData === 'function' ? getChainData('s1_heist') : null;
    if (cdS1) cdS1.completed = true;
    state.activeChain = null;
    if (typeof bondComp === 'function') bondComp('ted', 1);
    if (typeof completeQuest === 'function') completeQuest('side_rocco', 'Raided the contraband cache and claimed Rocco\'s Sawed-Off Brass Barrel (+1 Rocco Bond)!');
    if ((c.sparedUnitKeys || []).includes('sniper')) {
      state.vialCharges.holy_grease = 1;
      state.scraps += 10;
      extraBadges.push('🕊 Spared Rat: Vial Refilled & +10 🪙!');
    }
  }
  if (c.encId === 'reliquary_boss') {
    state.flags.reliquary_done = true;
    const cdS3 = typeof getChainData === 'function' ? getChainData('s3_reliquary') : null;
    if (cdS3) cdS3.completed = true;
    state.activeChain = null;
    if (typeof completeQuest === 'function') completeQuest('side_reliquary', 'Cleared the Soot-Stained Reliquary and uncovered the Church\'s cellar incense!');
    if (!state.discoveredLeads.includes('lead_incense_manifest')) awardNextLead('lead_incense_manifest');
    if ((c.sparedUnitKeys || []).includes('zealot')) {
      if (!state.inventory.includes('peace_beads')) { state.inventory.push('peace_beads'); lootedItems.push('peace_beads'); }
      if (typeof bondComp === 'function') bondComp('gregory', 1);
      extraBadges.push('🕊 Spared Zealot: Peace Beads & +1 Gregory Bond!');
    }
    if ((c.shatterFinishKeys || []).includes('zealot')) {
      state.materials = state.materials || {};
      state.materials.sun_brass = (state.materials.sun_brass || 0) + 1;
      extraBadges.push('💥 Shatter Finish: +1 Sun-Brass!');
    }
  }
  if (c.encId === 'r4_veteran_duel') {
    const cdR4 = typeof getChainData === 'function' ? getChainData('r4_cellblock_code') : null;
    if (cdR4) cdR4.completed = true;
    state.activeChain = null;
    if ((c.sparedUnitKeys || []).includes('brute')) {
      state.flags.m1_step4_bypass = true;
      extraBadges.push('🕊 Spared Veteran: Vouched for Vault Bypass!');
    }
  }
  if (c.encId === 'm2_harvester_check') {
    if (!state.discoveredLeads.includes('lead_incense_manifest')) awardNextLead('lead_incense_manifest');
    extraBadges.push('🌿 Crypt Proof Recovered!');
  }
  gainXP(totalXp);

  const inChain = !!state.activeChain;
  const dropTxt = lootedItems.length ? ` Looted: <strong>${ITEMS[lootedItems[0]].name}</strong>!` : '';
  const spareTxt = sparedNames.length ? ` <em>(Spared: ${sparedNames.join(', ')})</em>` : '';
  const harvTxt = harvestList.length ? ' Use the <strong>Harvest</strong> buttons above to extract monster parts!' : '';
  setEventUI(`Victory: ${enc.title}`, sparedNames.length ? '🕊 Mercy Shown' : 'Spoils Claimed',
    `Gained <strong>${totalXp} XP</strong> & <strong>${totalScraps} Scraps</strong>.${dropTxt}${spareTxt}${harvTxt}`,
    [{
      text: inChain ? '▲ Press Deeper Along Trail →' : '🚪 Continue Exploring →',
      fn: () => {
        if (typeof pendingHarvestMats !== 'undefined') pendingHarvestMats = [];
        hideLootShowcase();
        if (state.activeChain && typeof advanceActiveChain === 'function') advanceActiveChain();
        else presentPathways('You scan the corridors ahead.');
      }
    }]);

  if (typeof showLootShowcase === 'function') {
    showLootShowcase({
      kind: sparedNames.length === enc.units.length ? 'spare' : 'victory',
      title: sparedNames.length === enc.units.length ? `🕊 PEACEFUL VICTORY: ${enc.title}` : `⚔ VICTORY: ${enc.title}`,
      subtitle: sparedNames.length ? 'Peace Offerings & Salvage Claimed' : 'Spoils & Monster-Part Harvest',
      xpGain: totalXp,
      scraps: totalScraps,
      items: lootedItems,
      harvestMats: harvestList,
      sparedNames,
      extraBadges
    });
  }
}

function logC(msg, cls = '') { if (!state.combat) return; state.combat.log.unshift({ msg, cls }); if (state.combat.log.length > 25) state.combat.log.pop(); }

/* ==================== RENDER 5-TILE CORRIDOR UI ==================== */
function renderCombatUI() {
  const c = state.combat; if (!c) return;
  updateHUD();
  const h = state.hero, locked = !!c.turnLocked;
  const hBuffs = [];
  if (h.mn / h.maxMn >= 0.8) hBuffs.push({ t: '⚡ CHARGED', cls: 'gold', desc: '≥80% Manergy: +1 AP.' });
  if (h.mn <= 0) hBuffs.push({ t: '☠ EXHAUSTED', cls: 'bad', desc: '0 MN: 1 AP, -2 rolls, NO passive WIS regen!' });
  if (c.block > 0) hBuffs.push({ t: `🛡 BLK ${c.block}`, cls: 'good', desc: `Blocks ${c.block} damage.` });
  if (c.braced) hBuffs.push({ t: '⚓ BRACED', cls: 'good', desc: 'Immune to enemy Push/Pull & halves Collision Bonk dmg until next turn.' });
  if ((c.sidestep || 0) > 0) hBuffs.push({ t: `💨 SIDESTEP ×${c.sidestep}`, cls: 'moss', desc: 'Automatically evades the next enemy hit, hops 1 tile, and primes ⚡ FLANK CRIT!' });
  if (c.flankReady) hBuffs.push({ t: `⚡ FLANK CRIT`, cls: 'gold', desc: `Your next attack is a guaranteed ${getCritMult()}× Spatial Crit!` });
  const chs = getHungerState();
  if (chs.isSweetSpot) hBuffs.push({ t: `✨ SWEET SPOT`, cls: 'gold', desc: `+${chs.wellFedBlock} Block/turn & +${chs.hollowPierce} Piercing dmg (Brittle canceled!).` });
  else if (chs.isWellFed) hBuffs.push({ t: `🍖 FED +${chs.wellFedBlock}B/T`, cls: 'good', desc: `Well-Fed: +${chs.wellFedBlock} Block at the start of every turn.` });
  else if (chs.isHollow) hBuffs.push({ t: `🦴 HOLLOW +${chs.hollowPierce}P/-${chs.brittleDmg}`, cls: 'bad', desc: `Hollow: +${chs.hollowPierce} Piercing dmg, but Brittle (+${chs.brittleDmg} incoming dmg).` });
  if (c.districtRule === 'cellblocks') hBuffs.push({ t: '🛡 CELLBLOCKS', cls: 'gold', desc: 'Iron Discipline: Foes start with +4 Opening Block!' });
  else if (c.districtRule === 'crypts') hBuffs.push({ t: '💧 4/4 HUM', cls: 'bad', desc: 'Sunken Crypts: Foes pulse +2 MN on Turn 2!' });
  if (hasLivingBoss()) {
    const ws = c.wardenSound || 0;
    const wsLbl = ws >= 3 ? `🔊 LOCKED (${ws}/3)` : (ws <= 0 ? `🔇 QUIET (0/3)` : `🔊 SOUND ${ws}/3`);
    hBuffs.push({ t: wsLbl, cls: ws >= 3 ? 'bad' : (ws <= 0 ? 'good' : 'gold'), desc: 'The Blind Warden hunts by sound! Steps, Vault-Swaps, 2-AP Heavy attacks & Bonks add +1 Sound. At 0: Warden deals -3 dmg & cannot MARK! At 3: +3 dmg!' });
  }
  if (c.bonusNextDmg > 0) hBuffs.push({ t: `⚔ +${c.bonusNextDmg} NEXT`, cls: 'gold', desc: `+${c.bonusNextDmg} damage on your next attack.` });
  if (c.auditedTurns > 0) hBuffs.push({ t: `👁 MARKED ${c.auditedTurns}T`, cls: 'bad', desc: '+2 incoming damage.' });
  if (c.orcSurgeTurns > 0) hBuffs.push({ t: `🔥 SURGE ${c.orcSurgeTurns}T`, cls: 'gold', desc: '+30% dmg & healing.' });
  if (typeof AFFLICTIONS !== 'undefined') {
    (state.afflictions || []).forEach(a => {
      const d = AFFLICTIONS[a.id];
      if (d) hBuffs.push({ t: `${d.icon} ${d.name.toUpperCase()}`, cls: 'bad', desc: `${d.desc} (${a.rooms} rooms left)` });
    });
  }

  const legEl = document.getElementById('combat-corridor-legend');
  if (legEl) {
    const activeD = (typeof getDistrictById === 'function' && getDistrictById(c.districtRule || state.currentDistrict)) || null;
    const sw = document.getElementById('stage-wrap'); if (sw) sw.dataset.district = c.districtRule || state.currentDistrict || 'sluices';
    const tBadges = Object.entries(c.terrain || {}).map(([tN, tK]) => {
      const td = typeof TERRAIN_TYPES !== 'undefined' ? TERRAIN_TYPES[tK] : null;
      if (!td) return '';
      const miniRule = tK === 'grease' ? 'Slide +1' : (tK === 'vent_hp' ? '+3 HP/T' : (tK === 'spikes' ? '4 Pierce' : (tK === 'high_ground' ? '+2 Dmg/+1R' : (tK === 'moss_mn' ? '+3 MN/T' : (tK === 'brass_vent' ? '+2MN/+3B' : (tK === 'scorched' ? '4 Burn End' : '-1R Uphill'))))));
      return `<span class="cl-tile-badge" style="border-color:${td.color}; color:${td.color};" data-tt-title="Tile ${tN}: ${td.icon} ${td.name}" data-tt-body="${td.desc}">T${tN} ${td.icon} ${td.short} (${miniRule})</span>`;
    }).join('');
    legEl.innerHTML = `${activeD ? `<strong style="color:${activeD.accent};">${activeD.shortName}:</strong>` : ''}${tBadges || '<span>Clear Stone Floor</span>'}`;
  }
  const cReqXp = xpForNext(h.level);
  const cXpPct = Math.min(100, Math.round((h.xp / Math.max(1, cReqXp)) * 100));
  document.getElementById('combat-hero-hud').innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; font-size:12px; flex-wrap:wrap;">
      <strong class="display" style="color:var(--gold); cursor:help;" data-tt-title="${CLASSES[h.classId].name} (${RACES[h.raceId].name}) Passives" data-tt-body="${CLASSES[h.classId].abilityList.map(ab => ab.name + ': ' + ab.desc).join(' | ')} | Race: ${RACES[h.raceId].perks.join(' • ')}">Lv ${h.level} ${CLASSES[h.classId].name}</strong>
      <span style="display:inline-flex; align-items:center; gap:4px;">
        <button type="button" class="mini-passive-btn" onclick="openJournal('hero')" title="View Class &amp; Race Passive Abilities">★ Passives</button>
        <span class="pill" style="border-color:var(--moss); color:var(--moss);">T${c.heroTile}/5</span>
      </span>
    </div>
    <div class="hero-xp-row" data-tt-title="Experience (Lv ${h.level})" data-tt-body="${h.xp} / ${cReqXp} XP to Level ${h.level + 1}.">
      <span class="hero-xp-lbl">XP</span>
      <div class="hero-xp-bar"><div style="width:${cXpPct}%;"></div></div>
      <span class="hero-xp-val">${h.xp}/${cReqXp}</span>
    </div>
    <div class="buff-tray">${hBuffs.map(b => `<span class="buff-pill ${b.cls}" data-tt-title="${b.t}" data-tt-body="${b.desc}">${b.t}</span>`).join('') || '<span style="font-size:10px; color:var(--muted);">No active statuses</span>'}</div>
  `;

  // Render the 5 Corridor Tiles
  for (let tNum = 1; tNum <= 5; tNum++) {
    const tileEl = document.querySelector(`#combat-lane .lane-tile[data-tile="${tNum}"]`);
    if (!tileEl) continue;
    const dFromHero = tileDist(c.heroTile, tNum);
    const isHero = c.heroTile === tNum;
    const en = c.enemies.find(e => e.hp > 0 && e.tile === tNum);

    const tType = getTileTerrain(tNum);
    const tDef = tType && typeof TERRAIN_TYPES !== 'undefined' ? TERRAIN_TYPES[tType] : null;
    tileEl.classList.toggle('is-hero-tile', isHero);
    tileEl.classList.toggle('has-enemy-tile', !!en);
    tileEl.classList.toggle('can-click-step', !locked && !en && dFromHero === 1 && (c.ap >= 1 || (hasPerk('momentum_stride') && !c.freeStrideUsed)));
    tileEl.classList.toggle('tile-elev-high', tType === 'high_ground');
    tileEl.classList.toggle('tile-elev-low', tType === 'low_ground');
    tileEl.dataset.terrain = tType || '';

    let unitHtml = '';
    if (isHero) {
      const hasComp = state.activeCompanion && state.companions[state.activeCompanion]?.bonded;
      const flipCls = c.heroFacing === 'left' ? 'face-left' : '';
      unitHtml = `
        <div class="lane-hero-wrap">
          <div class="lane-hero-tag">YOU • T${tNum}</div>
          <div class="lane-hero-actors">
            <div class="hero-sprite-box ${flipCls}" id="combat-hero-sprite">${svgHero(h.classId, h.raceId, h.equip, getHeroActivePose())}</div>
            ${hasComp ? `<div class="comp-sprite-mini">${svgCompanion(state.activeCompanion)}</div>` : ''}
          </div>
        </div>
      `;
    } else if (en) {
      const isT = c.targetUid === en.uid, isAct = c.actingUid === en.uid;
      const plan = planEnemyTurn(en, c.turn);
      const nextPlan = planEnemyTurn(en, c.turn + 1);
      const intel = getEnemyIntentIntel(en);
      let intTxt = '?', intCls = 'cryptic';
      let intBody = `CHA ${intel.effCha} vs Cunning ${intel.cunning} (Need CHA ${intel.cunning}+ for Move Type).`;
      if (intel.tier >= 3) {
        intTxt = `★ ${plan.summaryNames}`;
        intCls = plan.primary.type;
        intBody = `${plan.actions.map(a => a.desc).join(' | ')} | ★ Next turn: ${nextPlan.summaryNames} (+2 Auto-Block!)`;
      } else if (intel.tier >= 2) {
        intTxt = plan.summaryNames;
        intCls = plan.primary.type;
        intBody = `${plan.actions.map(a => a.desc).join(' | ')} (CHA ${intel.effCha} vs Cunning ${intel.cunning}).`;
      } else if (intel.tier >= 1) {
        intTxt = `${plan.shortIcons}${plan.totalDmg ? ` (${plan.totalDmg})` : ''}`;
        intCls = plan.primary.type;
        intBody = `Planned ${plan.ap} AP sequence (CHA ${intel.effCha} vs Cunning ${intel.cunning}).`;
      }

      const enemyFaceCls = en.tile < c.heroTile ? 'face-right' : '';
      const rSpan = `D${en.minR || 1}${en.maxR && en.maxR !== (en.minR || 1) ? '-' + en.maxR : ''}`;
      const apPipsHtml = Array.from({ length: plan.ap }, () => `<span class="e-ap-pip ${plan.mnState}"></span>`).join('');
      const apStateTip = plan.mnState === 'charged'
        ? `CHARGED (≥80% MN): ${plan.ap} AP (+1 bonus AP!). Drain Manergy to slow them down!`
        : (plan.mnState === 'exhausted' ? `EXHAUSTED (0 MN): Locked to 1 AP max! Excess MN drain Shatters HP, or click Spare (1 AP)!` : `Normal: ${plan.ap} AP/turn.`);
      const canSpareNow = en.mn <= 0 && !locked && c.ap >= 1;
      const spareBtnHtml = en.mn <= 0
        ? `<button type="button" class="btn btn-sm btn-moss spare-enemy-btn" ${canSpareNow ? '' : 'disabled'} onclick="spareEnemy('${en.uid}', event)" title="Spend 1 AP to Spare this Demoralized foe peacefully!">🕊 Spare (1 AP)</button>`
        : '';

      const szTier = typeof getEnemySizeTier === 'function' ? getEnemySizeTier(en.sprite) : (en.isBoss ? 'boss' : 'md');
      unitHtml = `
        <div class="enemy-unit enemy-stage-actor tier-${szTier} ${isT ? 'targeted' : ''} ${isAct ? 'acting-enemy' : ''} ${en.mn <= 0 ? 'demoralized-unit' : ''} ${en.isBoss ? 'is-boss-actor' : ''}" data-uid="${en.uid}" onclick="event.stopPropagation(); selectEnemy('${en.uid}')">
          <div class="enemy-above-plate">
            <div class="efp-top">
              <span class="enemy-name">${isT ? '🎯 ' : ''}${en.name}</span>
              <span class="dist-chip" data-tt-title="Distance &amp; Enemy Range" data-tt-body="Dist ${dFromHero} away. Attacks at ${rSpan}.">D${dFromHero}•${rSpan}</span>
            </div>
            <div class="enemy-ap-row" data-tt-title="Enemy AP (${plan.ap} AP)" data-tt-body="${apStateTip}">
              <span class="e-ap-lbl ${plan.mnState}">⚡${plan.ap}</span>
              <span class="intent-badge ${intCls}" data-tt-title="Upcoming Turn (Range ${rSpan})" data-tt-body="${intBody}">${intTxt}</span>
            </div>
            <div class="efp-bars">
              <div class="efp-bar-row"><div class="efp-bar"><div style="background:var(--crimson); width:${(en.hp/en.maxHp)*100}%;"></div></div><span class="efp-num">${en.hp}</span></div>
              <div class="efp-bar-row"><div class="efp-bar"><div style="background:var(--moss); width:${en.maxMn ? (en.mn/en.maxMn)*100 : 0}%;"></div></div><span class="efp-num mn">${en.mn}</span></div>
            </div>
            ${(en.block > 0 || en.buffs.length) ? `<div class="buff-tray efp-buffs">${en.block > 0 ? `<span class="buff-pill good">🛡${en.block}</span>` : ''}${en.buffs.map(b => `<span class="buff-pill ${b.kind}" data-tt-title="${b.name}" data-tt-body="${b.turns < 90 ? b.turns + 'T left' : 'Active'}">${b.icon}</span>`).join('')}</div>` : ''}
            ${spareBtnHtml}
          </div>
          <div class="enemy-sprite-stage ${enemyFaceCls}">
            ${isT ? '<span class="target-ring-floor"></span>' : ''}
            ${svgEnemy(en.sprite)}
          </div>
        </div>
      `;
    } else {
      const clickHint = (!locked && dFromHero === 1 && c.ap >= 1) ? '<span class="tile-empty-hint">Click: Step (1 AP)</span>' : '';
      unitHtml = `<div class="tile-empty">${clickHint}</div>`;
    }

    const isExitTile = !c.enc?.isBoss && !c.enc?.isTutorial && (tNum === 1 || tNum === 5);
    tileEl.classList.toggle('is-exit-tile', isExitTile);
    const terrHtml = tDef
      ? `${typeof svgTerrainPlate === 'function' ? svgTerrainPlate(tType) : ''}<span class="terrain-chip" style="border-color:${tDef.color}; color:${tDef.color};" data-tt-title="${tDef.icon} ${tDef.name} (Tile ${tNum})" data-tt-body="${tDef.desc}">${tDef.icon} ${tDef.short}</span>`
      : '';
    const pillarBadge = (c.fragilePillarTile && !c.pillarBroken && tNum === c.fragilePillarTile)
      ? `<span class="pillar-chip" data-tt-title="🏛 Cracked Pillar (Tile ${tNum})" data-tt-body="Push or Pull any enemy onto Tile ${tNum} to drop the column (+8 dmg, -3 MN, Rattled 2T)!">🏛 PILLAR</span>`
      : '';
    tileEl.innerHTML = `${terrHtml}${pillarBadge}${unitHtml}<div class="tile-floor-foot"><span>T${tNum}${isExitTile ? ' 🚪' : ''}</span>${!isHero ? `<span class="tile-d-lbl">Dist ${dFromHero}</span>` : '<span class="tile-d-lbl" style="color:var(--moss);">HERO</span>'}</div>`;
  }

  const a = CLASSES[h.classId].anchor, totMoss = Object.values(state.mossBag || {}).reduce((s, v) => s + (v || 0), 0);
  const cDis = locked || c.usedAnchors.class || c.anchorCd > 0 || c.ap < a.ap || h.mn < a.mn;
  const cTag = c.anchorCd > 0 ? `<span class="status-tag cd">CD ${c.anchorCd}T</span>` : (c.usedAnchors.class ? `<span class="status-tag used">USED</span>` : `<span class="status-tag">${a.ap}AP/${a.mn}M</span>`);

  const lTile = c.heroTile - 1, rTile = c.heroTile + 1;
  const lOcc = lTile >= 1 ? getOccupantAt(lTile) : 'wall';
  const rOcc = rTile <= 5 ? getOccupantAt(rTile) : 'wall';
  const lIsSwap = !!(lOcc && lOcc !== 'hero' && lOcc !== 'wall');
  const rIsSwap = !!(rOcc && rOcc !== 'hero' && rOcc !== 'wall');
  const stowedCount = c.hand.filter(x => (c.heldUids || []).includes(x.uid)).length;

  document.getElementById('ui-anchors-list').innerHTML = `
    <div class="step-btn-row">
      <button class="btn btn-sm ${lIsSwap ? 'btn-moss' : ''}" onclick="stepHero(-1)" ${locked || (c.ap < 1 && !(hasPerk('momentum_stride') && !c.freeStrideUsed)) || lTile < 1 ? 'disabled' : ''} data-tt-title="${lIsSwap ? 'Vault-Swap Left' : 'Step Left'} (1 AP)" data-tt-body="${lIsSwap ? 'Leapfrog over the enemy on Tile ' + lTile + ' and trade tiles!' : 'Move 1 tile left onto Tile ' + lTile + '.'}">
        ${lIsSwap ? '🤸 ◄ Swap' : '◄ Step'}
      </button>
      <button class="btn btn-sm ${rIsSwap ? 'btn-moss' : ''}" onclick="stepHero(1)" ${locked || (c.ap < 1 && !(hasPerk('momentum_stride') && !c.freeStrideUsed)) || rTile > 5 ? 'disabled' : ''} data-tt-title="${rIsSwap ? 'Vault-Swap Right' : 'Step Right'} (1 AP)" data-tt-body="${rIsSwap ? 'Leapfrog over the enemy on Tile ' + rTile + ' and trade tiles!' : 'Move 1 tile right onto Tile ' + rTile + '.'}">
        ${rIsSwap ? 'Swap ► 🤸' : 'Step ►'}
      </button>
    </div>
    <button class="btn anchor-btn btn-gold" onclick="playAnchor('class')" ${cDis ? 'disabled' : ''} data-tt-title="${a.name}" data-tt-sub="${a.ap} AP • ${a.mn} MN • ${a.cd}T CD" data-tt-body="${a.desc}"><span>★ ${a.name}</span>${cTag}</button>
    <div class="anchor-mini-grid">
      <button class="btn anchor-mini-btn" onclick="playAnchor('guard')" ${locked || c.usedAnchors.guard || c.ap < 1 ? 'disabled' : ''} data-tt-title="Guard + Braced (1 AP)" data-tt-body="Gain ${Math.max(1, 5 + Math.floor(getStat('str')/2) + getGuardBonus() - safeAffSum('blockPen'))} Block & BRACED (immune to Pushes).">🛡 Guard</button>
      <button class="btn anchor-mini-btn btn-moss" onclick="playAnchor('moss')" ${locked || c.usedAnchors.moss || c.ap < 1 || totMoss <= 0 ? 'disabled' : ''} data-tt-title="Eat Moss (1 AP)" data-tt-body="Eat carried moss (breaks Exhaustion!).">🌿 Moss (${totMoss})</button>
      <button class="btn anchor-mini-btn ${stowSelectMode || stowedCount ? 'btn-moss' : ''}" onclick="toggleStowMode()" ${locked || !c.hand.length ? 'disabled' : ''} data-tt-title="${hasExpeditionPack() ? 'Expedition Pack: Unlimited Stow (0 AP)' : 'Stow 1 Card (0 AP)'}" data-tt-body="Carry card(s) into next turn.">🎒 ${stowSelectMode ? 'Pick...' : (stowedCount ? 'Stow ✓' : 'Stow')}</button>
      ${(() => {
        const fi = getFleeInfo();
        if (!fi.allowed) return '<button class="btn anchor-mini-btn" disabled>🔒 No Flee</button>';
        const fDis = locked || !fi.canBolt || c.ap < fi.apCost;
        const fLabel = !fi.atWall ? '🏃 T1/T5' : (fi.canBolt ? `🏃 Flee (${fi.apCost})` : '🏃 Pinned');
        return `<button class="btn anchor-mini-btn ${fi.canBolt && !fDis ? 'btn-crimson' : ''}" onclick="attemptFlee()" ${fDis ? 'disabled' : ''} data-tt-title="Wall Flee (${fi.apCost} AP)" data-tt-body="${fi.reason}">${fLabel}</button>`;
      })()}
    </div>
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
    const cAp = it.ap === 0 ? 0 : 1;
    beltItems.push(`<button class="btn belt-btn" onclick="useBeltItem('cons','${id}')" ${locked || c.ap < cAp ? 'disabled' : ''} data-tt-title="${it.name}" data-tt-sub="${cAp} AP • x${qty}" data-tt-body="${it.desc}"><span>${it.id === 'guard_whistle' ? '📯 Whistle' : (it.name.split(' ')[1] || it.name)}</span><span class="status-tag">${cAp === 0 ? '0 AP' : 'x' + qty}</span></button>`);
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

  const keepChip = document.getElementById('ui-keep-status');
  if (keepChip) {
    const heldList = c.hand.filter(x => (c.heldUids || []).includes(x.uid));
    if (stowSelectMode) {
      keepChip.textContent = hasExpeditionPack() ? '🎒 Click cards to Stow (Unlimited!)' : '🎒 Pick 1 card to Stow';
      keepChip.className = 'keep-status-chip active';
    } else if (heldList.length) {
      keepChip.textContent = `🎒 Stowed (${heldList.length}): ${heldList.map(x => x.name).join(', ')}`;
      keepChip.className = 'keep-status-chip active';
    } else {
      keepChip.textContent = '';
      keepChip.className = 'keep-status-chip empty';
    }
  }

  const handEl = document.getElementById('ui-hand-row'); handEl.innerHTML = '';
  c.hand.forEach((card, idx) => {
    const needsTarget = card.scope !== 'SELF';
    const hasValidTarget = !needsTarget || getValidTargetsForCard(card).length > 0;
    const canPlay = !locked && c.ap >= card.ap && hasValidTarget;
    const isHeld = (c.heldUids || []).includes(card.uid);
    const rangeLbl = formatRangeBadge(card);
    const blkHint = card.blockDmg ? ` [Current Block: +${Math.round((c.block || 0) * card.blockDmg)}]` : '';
    const moveHint = card.moveChoice ? ' [Drag Left/Right onto a tile to move!]' : '';
    const oorHint = !hasValidTarget ? ' [OUT OF RANGE — Step, Swap, or use Stow (0 AP)!]' : '';

    const el = document.createElement('div');
    el.className = `game-card ${canPlay || stowSelectMode ? '' : 'disabled'} ${!hasValidTarget && !stowSelectMode ? 'out-of-range' : ''} ${isHeld ? 'is-held' : ''} ${stowSelectMode ? 'stow-mode-card' : ''}`;
    el.dataset.ttTitle = card.name;
    el.dataset.ttSub = `${card.ap} AP • ${rangeLbl}${card.sourceName ? ' • ' + card.sourceName : ''}`;
    el.dataset.ttBody = card.desc + blkHint + moveHint + oorHint;
    const barRight = (!hasValidTarget && !stowSelectMode)
      ? `<span class="bar-oor-tag">✕ ${rangeLbl}</span>`
      : `<span>${rangeLbl}</span>`;
    const footHtml = stowSelectMode
      ? `<div class="card-source-foot stow-pick">🎒 TAP TO STOW</div>`
      : (isHeld
        ? `<div class="card-source-foot stow-held">🎒 STOWED</div>`
        : (!hasValidTarget
          ? `<div class="card-source-foot oor-foot">OUT OF RANGE • ${card.sourceName || ''}</div>`
          : `<div class="card-source-foot ${card.isBare ? 'bare' : ''}">${slotBadgeIcon(card.sourceSlot, 11)}<span>${card.sourceName || ''}</span></div>`));

    el.innerHTML = `
      <div class="card-bar bar-${card.bar}">
        <span>⚡ ${card.ap} AP</span>
        ${barRight}
      </div>
      <div class="card-name">${card.name}</div>
      <div class="card-icon">${svgIcon(card.icon)}</div>
      <div class="card-pills">${(card.pills||[]).map(p=>`<span class="pill">${p}</span>`).join('')}</div>
      ${footHtml}`;
    attachCardSwipe(el, idx, canPlay);
    handEl.appendChild(el);
  });
  document.getElementById('ui-combat-feed').innerHTML = c.log.map(l => `<div class="feed-item ${l.cls}">${l.msg}</div>`).join('');
  flushPendingUnitAnims();
}
