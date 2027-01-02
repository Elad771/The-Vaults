/* ============================================================================
   14. ACTIVITY-DEPENDENT INTERACTIVE SCENES (PNG-FIRST / SVG-FALLBACK)
   ============================================================================ */
const SceneEngine = (() => {
  let handlers = {};
  let activeShopInspect = null; // { shopId, slotKey, itemId, price, onBuy, restoreActionsFn }
  let buyingLock = false;

  function clear() {
    handlers = {};
    activeShopInspect = null;
    buyingLock = false;
    const layer = document.getElementById('scene-layer');
    if (layer) { layer.classList.remove('active', 'has-bubble'); layer.innerHTML = ''; }
  }

  function register(id, fn) {
    handlers[id] = fn;
    return id;
  }

  function invoke(id) {
    if (handlers[id]) {
      AudioEngine.sfx.click();
      hideTT();
      handlers[id]();
    }
  }

  function getSelectedShopSlot() {
    return activeShopInspect ? activeShopInspect.slotKey : null;
  }

  function mapSvgToLayer(x, y) {
    const layer = document.getElementById('scene-layer');
    const svgEl = layer?.querySelector('svg.scene-svg');
    if (!layer || !svgEl || !svgEl.getScreenCTM) {
      return { px: (x / 960) * (layer?.clientWidth || 960), py: (y / 360) * (layer?.clientHeight || 360), w: layer?.clientWidth || 960, h: layer?.clientHeight || 360 };
    }
    const ctm = svgEl.getScreenCTM();
    const pt = svgEl.createSVGPoint();
    pt.x = x; pt.y = y;
    const sp = pt.matrixTransform(ctm);
    const lr = layer.getBoundingClientRect();
    return { px: sp.x - lr.left, py: sp.y - lr.top, w: lr.width, h: lr.height };
  }

  // Anchors bottom edge of speech bubble ABOVE (x, y) so it never covers the speaker's face
  function showBubble(x, y, speaker, text) {
    const bEl = document.getElementById('scene-speech-bubble');
    if (!bEl) return;
    bEl.innerHTML = `<strong style="color:var(--gold);">${speaker}:</strong> ${text}`;
    bEl.classList.add('active');
    document.getElementById('scene-layer')?.classList.add('has-bubble');
    const { px, py, w } = mapSvgToLayer(x, y);
    const bw = Math.min(310, Math.max(180, bEl.offsetWidth || 260));
    const clampedX = Math.max(bw / 2 + 8, Math.min(w - bw / 2 - 8, px));
    const clampedY = Math.max(bEl.offsetHeight + 10, py);
    bEl.style.left = clampedX + 'px';
    bEl.style.top = clampedY + 'px';
    clearTimeout(bEl._t);
  }

  function hideBubble() {
    const bEl = document.getElementById('scene-speech-bubble');
    if (bEl) bEl.classList.remove('active');
    document.getElementById('scene-layer')?.classList.remove('has-bubble');
  }

  function closeShopInspect(restoreDock = true) {
    const restoreFn = activeShopInspect?.restoreActionsFn;
    activeShopInspect = null;
    document.querySelectorAll('.scene-hotspot.hs-selected').forEach(n => n.classList.remove('hs-selected'));
    if (restoreDock && typeof restoreFn === 'function') restoreFn();
  }

  // Renders full visual item cards + Buy button cleanly inside the Bottom Dock Right Panel (never covers merchandise!)
  function openShopInspect({ shopId, slotKey, itemId, price, onBuy, restoreActionsFn }) {
    const it = ITEMS[itemId];
    if (!it) return;
    if (isShopSlotSold(shopId, slotKey)) {
      showToast('Already sold out for this visit!');
      return;
    }

    activeShopInspect = { shopId, slotKey, itemId, price, onBuy, restoreActionsFn };
    document.querySelectorAll('.scene-hotspot.hs-selected').forEach(n => n.classList.remove('hs-selected'));
    const hsEl = document.querySelector(`.scene-hotspot[data-hid="${slotKey}"]`);
    if (hsEl) hsEl.classList.add('hs-selected');

    const headEl = document.getElementById('ui-right-head');
    const listEl = document.getElementById('ui-choices-list');
    if (!listEl) return;
    if (headEl) headEl.textContent = `SHOP PREVIEW • ${it.name.toUpperCase()}`;

    const canAfford = state.scraps >= price;
    const reqCheck = canEquip(itemId);
    const bonusesTxt = formatBonusesShort(it.bonuses);
    const reqTxt = it.req ? Object.entries(it.req).map(([k, v]) => `${k.toUpperCase()} ${v}`).join(', ') : '';
    const diff = (typeof getEquipCardDiff === 'function') ? getEquipCardDiff(itemId) : null;

    let bodyHtml = '';
    if (diff && diff.adds?.length) {
      const cardsGrid = diff.adds.map(c => renderMiniDeckCard(c, {
        stateClass: 'diff-added',
        tagHtml: '<span class="mdc-diff-tag add">+ CARD</span>',
        clickable: false
      })).join('');
      const repRow = diff.replaces?.length
        ? `<div class="shop-rep-line"><span class="diff-lbl">REPLACES IF EQUIPPED:</span> ${diff.replaces.map(c => `<span class="diff-chip rep">${c.name}</span>`).join(' ')}</div>`
        : '';
      bodyHtml = `
        <div class="shop-cards-grid">${cardsGrid}</div>
        ${repRow}
      `;
    } else if (isRingItem(it) || it.slot === 'amulet') {
      bodyHtml = `
        <div class="jewelry-detail-box" style="margin-top:4px;">
          ${it.synergy ? `<div class="jewelry-ability-callout">★ PASSIVE: ${it.desc}</div>` : `<div style="font-size:12px; color:var(--muted); font-style:italic;">${it.desc}</div>`}
        </div>
      `;
    } else {
      bodyHtml = `<div style="font-size:12px; color:var(--text); padding:4px 2px;">${it.desc}</div>`;
    }

    listEl.innerHTML = `
      <div class="shop-dock-inspector">
        <div class="sdi-head">
          <div class="sdi-ico">${svgIcon(it.icon)}</div>
          <div class="sdi-meta">
            <div class="sdi-title">
              <span>${it.name}</span>
              ${it.twoHanded ? '<span class="pill" style="border-color:var(--amber);color:var(--amber);">2H</span>' : (it.light ? '<span class="pill" style="border-color:var(--emerald);color:#bff2d2;">LT</span>' : '')}
              ${!reqCheck.ok ? `<span class="pill" style="border-color:var(--crimson);color:#fecaca;">Needs ${reqCheck.reason}</span>` : ''}
            </div>
            <div class="sdi-sub">
              ${slotBadgeIcon(it.slot, 12)} <span>${itemSlotLabel(it)}</span> • <span>${it.rarity.toUpperCase()}</span>${reqTxt ? ` • Req: ${reqTxt}` : ''}${bonusesTxt ? ` • <strong style="color:var(--gold);">${bonusesTxt}</strong>` : ''}
            </div>
          </div>
          <div class="sdi-actions">
            <button id="btn-shop-confirm-buy" class="btn btn-sm ${canAfford ? 'btn-gold' : ''}" ${canAfford ? '' : 'disabled'} onclick="SceneEngine.confirmShopBuy()">🪙 Buy (${price})</button>
            <button class="btn btn-sm" onclick="SceneEngine.closeShopInspect(true)">← Back</button>
          </div>
        </div>
        ${bodyHtml}
      </div>
    `;
  }

  function confirmShopBuy() {
    if (buyingLock || !activeShopInspect) return;
    const { shopId, slotKey, itemId, price, onBuy } = activeShopInspect;
    if (isShopSlotSold(shopId, slotKey)) {
      showToast('Already sold out for this visit!');
      closeShopInspect(true);
      return;
    }
    if (state.scraps < price) {
      showToast('Not enough Scraps!');
      return;
    }
    buyingLock = true;
    const btn = document.getElementById('btn-shop-confirm-buy');
    if (btn) btn.disabled = true;

    markShopSlotSold(shopId, slotKey);
    activeShopInspect = null;
    try {
      if (onBuy) onBuy(itemId, price);
    } finally {
      buyingLock = false;
    }
  }

  function escAttr(str) {
    return String(str || '').split('"').join('&quot;');
  }

  function render({ sceneId, title, bgSvg = '', fgSvg = '', hotspots = [] }) {
    renderVisualIntersection([]);
    handlers = {};
    const layer = document.getElementById('scene-layer');
    if (!layer) return;

    const hsMarkup = hotspots.map((h, i) => {
      const hid = h.id || `hs_${i}`;
      if (!h.disabled && h.onClick) register(hid, h.onClick);
      const ttTitle = escAttr(h.ttTitle || h.label);
      const ttSub = escAttr(h.ttSub);
      const ttBody = escAttr(h.ttBody);
      const lx = h.labelX ?? h.x;
      const _rawLy = h.labelY ?? (h.y + 40);
      const ly = Math.max(26, Math.min(342, (_rawLy >= 286 && _rawLy <= 302) ? (_rawLy + 26) : _rawLy));
      const pillW = Math.max(72, Math.min(180, (h.label || '').length * 7.0 + 18));
      const strokeCol = h.color || '#38bdf8';

      return `
        <g class="scene-hotspot ${h.disabled ? 'hs-disabled' : ''} ${h.selected ? 'hs-selected' : ''}"
           data-hid="${hid}"
           ${h.disabled ? '' : `onclick="SceneEngine.invoke('${hid}')"`}
           data-tt-title="${ttTitle}" data-tt-sub="${ttSub}" data-tt-body="${ttBody}">
          ${h.svg}
          ${h.label ? `
            <g class="hs-label-pill">
              <rect x="${lx - pillW/2}" y="${ly - 10}" width="${pillW}" height="20" rx="4" fill="rgba(14,20,29,0.94)" stroke="${strokeCol}" stroke-width="1.4"/>
              <text x="${lx}" y="${ly + 3.5}" text-anchor="middle" fill="${h.labelColor || '#e8e2d5'}" font-family="Inter,sans-serif" font-size="10.5" font-weight="700">${h.label}</text>
            </g>
          ` : ''}
        </g>`;
    }).join('');

    const sceneBgUrl = typeof getSceneBgUrl === 'function' ? getSceneBgUrl(sceneId) : null;
    layer.innerHTML = `
      ${sceneBgUrl ? `<img class="stage-bg-cover art-fade ${(typeof ArtPreloader !== 'undefined' && ArtPreloader.isReady(sceneBgUrl)) ? 'is-ready' : ''}" src="${sceneBgUrl}" decoding="async" fetchpriority="high" alt="" onload="this.classList.add('is-ready')" onerror="this.remove()">` : ''}
      <svg viewBox="0 0 960 360" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" class="scene-svg" style="position:relative; z-index:2; overflow:visible;">
        ${sceneBgUrl ? '' : `<g class="svg-fb">${bgSvg}</g>`}
        ${fgSvg}
        ${hsMarkup}
      </svg>
      <div id="scene-speech-bubble" class="scene-speech-bubble" onclick="SceneEngine.hideBubble()"></div>
    `;
    layer.classList.add('active');
  }

  function openStashPanel(restoreActionsFn, refreshSceneFn) {
    activeShopInspect = { restoreActionsFn };
    const headEl = document.getElementById('ui-right-head');
    const listEl = document.getElementById('ui-choices-list');
    if (!listEl) return;
    if (headEl) headEl.textContent = 'VAULT STASH CHEST • SAFE FROM STRIKES';

    const carried = state.scraps || 0;
    const banked = state.stashedScraps || 0;
    const depHalf = carried > 0 ? Math.max(1, Math.floor(carried / 2)) : 0;
    const depTen = Math.min(10, carried);
    const wdHalf = banked > 0 ? Math.max(1, Math.floor(banked / 2)) : 0;
    const wdTen = Math.min(10, banked);

    const doTransfer = (delta) => {
      // delta > 0: deposit from carried -> banked; delta < 0: withdraw from banked -> carried
      if (delta > 0) {
        const amt = Math.min(state.scraps, delta);
        if (amt <= 0) { showToast('No carried Scraps to deposit.'); return; }
        state.scraps -= amt;
        state.stashedScraps += amt;
        AudioEngine.sfx.coin();
        showToast(`📦 Deposited ${amt} Scraps (Banked: ${state.stashedScraps}).`);
      } else {
        const amt = Math.min(state.stashedScraps, -delta);
        if (amt <= 0) { showToast('No banked Scraps to withdraw.'); return; }
        state.stashedScraps -= amt;
        state.scraps += amt;
        AudioEngine.sfx.coin();
        showToast(`🪙 Withdrew ${amt} Scraps (Carried: ${state.scraps}).`);
      }
      saveCampaign(true);
      updateHUD();
      if (typeof refreshSceneFn === 'function') refreshSceneFn();
      openStashPanel(restoreActionsFn, refreshSceneFn);
    };

    SceneEngine._stashTransfer = doTransfer;
    listEl.innerHTML = `
      <div class="shop-dock-inspector">
        <div class="stash-balance-row">
          <span class="pill" style="border-color:var(--gold); color:var(--gold);">🪙 Carried: <strong>${carried}</strong></span>
          <span class="pill" style="border-color:var(--moss); color:var(--moss);">📦 Banked (Safe): <strong>${banked}</strong></span>
          <button class="btn btn-sm" style="margin-left:auto;" onclick="SceneEngine.closeShopInspect(true)">← Back to Camp</button>
        </div>
        <div class="stash-btn-grid">
          <button class="btn btn-sm btn-moss" ${carried < 1 ? 'disabled' : ''} onclick="SceneEngine._stashTransfer(${depTen})">⬇ Deposit ${depTen || 10}</button>
          <button class="btn btn-sm btn-moss" ${carried < 1 ? 'disabled' : ''} onclick="SceneEngine._stashTransfer(${depHalf})">⬇ Deposit Half (${depHalf})</button>
          <button class="btn btn-sm btn-moss" ${carried < 1 ? 'disabled' : ''} onclick="SceneEngine._stashTransfer(${carried})">⬇ Deposit All (${carried})</button>
          <button class="btn btn-sm btn-gold" ${banked < 1 ? 'disabled' : ''} onclick="SceneEngine._stashTransfer(${-wdTen})">⬆ Withdraw ${wdTen || 10}</button>
          <button class="btn btn-sm btn-gold" ${banked < 1 ? 'disabled' : ''} onclick="SceneEngine._stashTransfer(${-wdHalf})">⬆ Withdraw Half (${wdHalf})</button>
          <button class="btn btn-sm btn-gold" ${banked < 1 ? 'disabled' : ''} onclick="SceneEngine._stashTransfer(${-banked})">⬆ Withdraw All (${banked})</button>
        </div>
        <div style="font-size:11.5px; color:var(--muted);">Banked Scraps survive Collapse Strikes and Chapter Resets. Withdraw anytime at The Exiles' Camp to buy gear.</div>
      </div>
    `;
  }

  let sellingLock = false;

  function getSellPrice(itemId) {
    const it = ITEMS[itemId];
    if (!it) return 3;
    return Math.max(3, Math.floor((it.price || 10) * 0.5));
  }

  function openSellPanel(shopName, restoreActionsFn, refreshSceneFn) {
    activeShopInspect = { restoreActionsFn };
    const headEl = document.getElementById('ui-right-head');
    const listEl = document.getElementById('ui-choices-list');
    if (!listEl) return;
    if (headEl) headEl.textContent = `SELL TO ${shopName.toUpperCase()} (50% VALUE)`;

    const bagRows = state.inventory.map((id, idx) => {
      const it = ITEMS[id];
      if (!it) return '';
      const val = getSellPrice(id);
      return `
        <div class="sell-row">
          <div class="sell-ico">${svgIcon(it.icon)}</div>
          <div class="sell-info">
            <div class="sell-name">${it.name}</div>
            <div class="sell-sub">${itemSlotLabel(it)} • ${it.rarity.toUpperCase()}</div>
          </div>
          <button class="btn btn-sm btn-gold" onclick="SceneEngine._sellBag(${idx})">+🪙 ${val}</button>
        </div>`;
    }).join('');

    const mats = state.materials || {};
    const matRows = Object.values(MATERIALS)
      .filter(m => (mats[m.id] || 0) > 0)
      .map(m => `
        <div class="sell-row mat">
          <div class="sell-ico">${svgIcon(m.kind === 'metal' ? 'ore' : 'part')}</div>
          <div class="sell-info">
            <div class="sell-name">${m.name} <span style="color:var(--moss);">x${mats[m.id]}</span></div>
            <div class="sell-sub">${m.kind === 'metal' ? 'Forge Metal (Ch. II)' : 'Brew Ingredient (Ch. II)'}</div>
          </div>
          <button class="btn btn-sm btn-moss" onclick="SceneEngine._sellMat('${m.id}')">Sell 1 (+🪙 ${m.price})</button>
        </div>`).join('');

    SceneEngine._sellBag = (idx) => {
      if (sellingLock) return;
      const id = state.inventory[idx];
      if (!id || !ITEMS[id]) return;
      sellingLock = true;
      try {
        const val = getSellPrice(id);
        state.inventory.splice(idx, 1);
        state.scraps += val;
        AudioEngine.sfx.coin();
        showToast(`Sold ${ITEMS[id].name} for +${val} Scraps!`);
        updateHUD();
        if (typeof refreshSceneFn === 'function') refreshSceneFn();
        openSellPanel(shopName, restoreActionsFn, refreshSceneFn);
      } finally {
        sellingLock = false;
      }
    };

    SceneEngine._sellMat = (matId) => {
      if (sellingLock) return;
      const m = MATERIALS[matId];
      if (!m || !(state.materials?.[matId] > 0)) return;
      sellingLock = true;
      try {
        state.materials[matId]--;
        state.scraps += m.price;
        AudioEngine.sfx.coin();
        showToast(`Sold 1 ${m.name} for +${m.price} Scraps!`);
        updateHUD();
        if (typeof refreshSceneFn === 'function') refreshSceneFn();
        openSellPanel(shopName, restoreActionsFn, refreshSceneFn);
      } finally {
        sellingLock = false;
      }
    };

    listEl.innerHTML = `
      <div class="shop-dock-inspector">
        <div class="stash-balance-row">
          <span class="pill" style="border-color:var(--gold); color:var(--gold);">🪙 Scraps: <strong>${state.scraps}</strong></span>
          <span style="font-size:11px; color:var(--muted);">Sell spare bag items or hoard materials for Ch. II</span>
          <button class="btn btn-sm" style="margin-left:auto;" onclick="SceneEngine.closeShopInspect(true)">← Back</button>
        </div>
        <div class="sell-panel-list">
          ${bagRows || '<div style="font-size:12px; color:var(--muted); padding:4px 2px;">No unequipped items in your Bag to sell.</div>'}
          ${matRows ? `<div class="sell-divider">GATHERED MATERIALS (HOLD FOR CH. II FORGE/WITCH OR SELL NOW)</div>${matRows}` : ''}
        </div>
      </div>
    `;
  }

  return {
    render, clear, invoke, showBubble, hideBubble,
    openShopInspect, closeShopInspect, confirmShopBuy, getSelectedShopSlot,
    openStashPanel, openSellPanel
  };
})();

/* ============================================================================
   PER-VISIT SHOP STOCK TRACKING
   ============================================================================ */
function ensureShopVisit(shopId) {
  if (!state.shopVisit || state.shopVisit.shopId !== shopId) {
    state.shopVisit = { shopId, soldSlots: [] };
  }
  return state.shopVisit;
}
function resetShopVisit() {
  if (state) state.shopVisit = null;
}
function isShopSlotSold(shopId, slotKey) {
  return !!(state?.shopVisit && state.shopVisit.shopId === shopId && state.shopVisit.soldSlots.includes(slotKey));
}
function markShopSlotSold(shopId, slotKey) {
  const v = ensureShopVisit(shopId);
  if (!v.soldSlots.includes(slotKey)) v.soldSlots.push(slotKey);
}

/* ============================================================================
   SCENE BUILDERS FOR CHAPTER I ACTIVITIES, WALL-MOSS & PHYSICAL TRAPS
   ============================================================================ */
function basePipeRoomBg(tint = null, floor = null) {
  const distId = (typeof state !== 'undefined' && state?.currentDistrict) ? state.currentDistrict : 'sluices';
  if (typeof renderDistrictBackdropSvg === 'function') {
    const theme = (tint || floor) ? { ...(tint ? { bgFill: tint } : {}), ...(floor ? { floorFill: floor } : {}) } : null;
    return renderDistrictBackdropSvg(distId, theme);
  }
  return `<rect x="-1200" y="-400" width="3360" height="1160" fill="${tint || '#0d131c'}"/><rect x="-1200" y="284" width="3360" height="480" fill="${floor || '#16202e'}" stroke="#0b1017" stroke-width="3"/>`;
}

// 1. SANCTUARY CAMP SCENE (Campfire, Stash Chest, Merchandise Blanket, Bonded Companions)
function renderSanctuaryScene(priceFn, onRest, onStash, onBuy, onLeave, restoreActionsFn) {
  ensureShopVisit('sanctuary');
  const stockIds = ['stale_hardtack', 'pocket_sand', 'meat_hook', 'battering_shield', 'bakers_apron', 'damp_greaves', 'brawn_band', 'nimble_loop'];
  const hotspots = [
    {
      id: 'campfire', x: 250, y: 244, label: '🔥 Rest at Fire', labelX: 250, labelY: 296, color: '#f97316',
      ttTitle: 'Exiles\' Campfire', ttSub: 'Rest & Recover',
      ttBody: `Restores +${8 + Math.floor(getStat('str')/2)*2} HP & +${8 + Math.floor(getStat('wis')/2)*2} Manergy (-1 Satiety).`,
      onClick: onRest,
      svg: `
        <ellipse cx="250" cy="270" rx="64" ry="18" fill="#f97316" opacity="0.18"/>
        <path d="M214 274 L242 254 L286 274 Z" fill="#5e3a24" stroke="#0b1017" stroke-width="2.5"/>
        <rect x="228" y="262" width="44" height="10" rx="2" fill="#e8dcc4" opacity="0.7" transform="rotate(-6 250 267)"/>
        <path class="scene-flicker" d="M232 266 Q232 222 250 202 Q270 224 268 266 Z" fill="#f97316"/>
        <path class="scene-flicker" d="M241 264 Q250 232 259 264 Z" fill="#fde047"/>`
    },
    {
      id: 'stash', x: 104, y: 244, label: `📦 Stash (${state.stashedScraps})`, labelX: 104, labelY: 296, color: '#e0a84b',
      ttTitle: 'Rusted Iron Stash Chest', ttSub: `Banked: ${state.stashedScraps} Scraps`,
      ttBody: 'Stash half your carried Scraps safely so Strikes never take them.',
      onClick: onStash,
      svg: `
        <rect x="70" y="230" width="68" height="46" rx="4" fill="#4a3828" stroke="#0b1017" stroke-width="2.5"/>
        <rect x="70" y="244" width="68" height="7" fill="#64748b" stroke="#0b1017" stroke-width="2"/>
        <rect x="97" y="240" width="14" height="16" rx="2" fill="#e0a84b" stroke="#0b1017" stroke-width="2"/>`
    },
    {
      id: 'camp_mags', x: 318, y: 236, label: '🏮 Old Mags', labelX: 318, labelY: 296, color: '#e0a84b',
      ttTitle: 'Old Mags (Chute-Watcher)', ttSub: 'Veteran Exile • Click to talk',
      ttBody: 'Dry, pragmatic keeper of the camp who knows what waits below.',
      onClick: () => DialogueEngine.start('old_mags_camp', {
        speakerX: 318, speakerY: 168,
        onDone: () => EVENTS.find(e => e.id === 'sanctuary').run()
      }),
      svg: `${placeStageActor(svgNpc('old_mags'), 324, 312, 1.32)}`
    },
    {
      id: 'camp_secret_brick', x: 382, y: 156, label: '',
      disabled: (state.secretsFound || []).includes('camp_brick'),
      ttTitle: 'Slightly Crooked Wall Brick', ttSub: 'Inspect closely...',
      ttBody: 'One stone behind Old Mags\' lantern sits slightly loose.',
      onClick: () => {
        state.secretsFound = state.secretsFound || [];
        if (state.secretsFound.includes('camp_brick')) return;
        state.secretsFound.push('camp_brick');
        state.scraps += 12; AudioEngine.sfx.coin(); updateHUD();
        SceneEngine.showBubble(382, 140, 'Hidden Stash!', 'You pry the crooked brick loose and pocket a forgotten exile\'s pouch (+12 Scraps)!');
        showToast('🔍 Secret Found: Loose Camp Brick (+12 Scraps)!');
      },
      svg: pngSvgLayer('assets/art/secrets/loose_brick.webp', 366, 146, 32, 20, `<rect x="368" y="148" width="28" height="15" rx="2" fill="#2d3b4d" stroke="#536880" stroke-width="1.6" transform="rotate(-4 382 156)"/>`)
    },
    {
            id: 'leave_sanc', x: 886, y: 192, label: '🚪 Explore Vaults', labelX: 884, labelY: 292, color: '#38bdf8',
      ttTitle: 'Leave Camp', ttBody: 'Step back out into The King\'s Pit.',
      onClick: onLeave,
      svg: `
        <path d="M844 274 L844 142 Q886 96 928 142 L928 274 Z" fill="#080c12" stroke="#38bdf8" stroke-width="3"/>
        <path d="M872 194 L900 194 M890 182 L902 194 L890 206" stroke="#38bdf8" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
    }
  ];

  // Camp Vendor Blanket (safe y=148..286, well above bottom dock!)
  stockIds.forEach((id, idx) => {
    const it = ITEMS[id], cost = priceFn(id);
    const slotKey = `sanc_slot_${idx}_${id}`;
    const sold = isShopSlotSold('sanctuary', slotKey);
    const col = idx % 4, row = Math.floor(idx / 4);
    const ix = 478 + col * 92, iy = 152 + row * 92;
    const canAfford = state.scraps >= cost;

    if (sold) {
      hotspots.push({
        id: slotKey, x: ix, y: iy, disabled: true,
        label: '✓ SOLD', labelX: ix, labelY: iy + 34, color: '#33455c', labelColor: '#64748b',
        svg: `<rect x="${ix-28}" y="${iy-22}" width="56" height="44" rx="6" fill="rgba(12,17,24,0.65)" stroke="#2b3b4e" stroke-width="1.5" stroke-dasharray="4 3"/>`
      });
      return;
    }

    hotspots.push({
      id: slotKey, x: ix, y: iy, label: `🪙 ${cost}`, labelX: ix, labelY: iy + 34,
      color: canAfford ? '#e0a84b' : '#475569',
      labelColor: canAfford ? '#fef08a' : '#94a3b8',
      ttTitle: `${it.name} (${cost} Scraps)`,
      ttSub: `${itemSlotLabel(it)} • Click to view cards & buy`,
      ttBody: `${formatBonusesShort(it.bonuses) ? formatBonusesShort(it.bonuses) + ' — ' : ''}${it.desc}`,
      onClick: () => SceneEngine.openShopInspect({
        shopId: 'sanctuary', slotKey, itemId: id, price: cost, restoreActionsFn,
        onBuy: (buyId, buyPrice) => {
          buyItem(buyId, buyPrice);
          EVENTS.find(e => e.id === 'sanctuary').run();
        }
      }),
      svg: `
        <rect x="${ix-28}" y="${iy-22}" width="56" height="44" rx="6" fill="#182230" stroke="${canAfford ? '#e0a84b' : '#33455c'}" stroke-width="2"/>
        <g transform="translate(${ix-18}, ${iy-18}) scale(0.76)">${stripSvgWrap(svgIcon(it.icon))}</g>`
    });
  });

  // Bonded Companions sitting by the campfire!
  const bondedComps = Object.keys(COMPANIONS).filter(cid => state.companions[cid]?.bonded);
  bondedComps.forEach((cid, idx) => {
    const cd = COMPANIONS[cid], isAct = state.activeCompanion === cid;
    const cx = 345 + idx * 56, cy = 148;
    hotspots.push({
      id: `camp_comp_${cid}`, x: cx, y: cy,
      label: ((state.companions[cid].arcStage || 0) < 3 ? '💬 ' : (isAct ? '★ ' : '')) + cd.name,
      labelX: cx, labelY: cy + 56, color: isAct ? '#e0a84b' : '#38bdf8',
      ttTitle: `${cd.name} (${isAct ? 'Active Companion' : 'Resting at Camp'})`,
      ttSub: isAct ? 'Click to chat' : 'Click to make Active Companion',
      ttBody: cd.perk,
      onClick: () => {
        DialogueEngine.start(cid === 'ted' ? 'ted_arc' : 'gregory_arc', {
          inCamp: true,
          speakerX: cx, speakerY: cy - 36,
          onDone: () => EVENTS.find(e => e.id === 'sanctuary').run()
        });
      },
      svg: `${placeStageActor(svgCompanion(cid), cx, cy + 58, 1.24)}`
    });
  });

  const bgSvg = `${basePipeRoomBg('#101722', '#1a2330')}`;
  const fgSvg = `
    <ellipse cx="250" cy="252" rx="150" ry="96" fill="#f97316" opacity="0.12"/>
    <rect x="424" y="106" width="388" height="206" rx="8" fill="rgba(20, 16, 26, 0.56)" stroke="#e0a84b" stroke-width="2" stroke-dasharray="6 4"/>
    <text x="618" y="96" text-anchor="middle" fill="#fde047" font-family="Cinzel,serif" font-size="11" font-weight="700" stroke="#0b1017" stroke-width="3" paint-order="stroke">CAMP PEDDLER (CLICK TO VIEW CARDS &amp; BUY)</text>
    <g data-live-hero="stage" data-hx="178" data-hy="316" data-hs="1.26">${placeStageActor(svgHero(state.hero.classId, state.hero.raceId, state.hero.equip), 178, 316, 1.26)}</g>
  `;

  SceneEngine.render({ sceneId: 'sanctuary', title: 'THE EXILES\' CAMP', bgSvg, fgSvg, hotspots });
}

// 2. RODENT BLACK MARKET COUNTER SCENE (Zero clipping, bubble sits cleanly ABOVE Rat Fence's head!)
function renderBlackMarketScene(priceFn, onHeistTalk, onBuy, onLeave, restoreActionsFn) {
  ensureShopVisit('rat_market');
  const wares = ['expedition_pack', 'martyr_ring', 'long_sling', 'parrying_cleaver', 'gamblers_cane', 'fungal_hood', 'echo_mandolin', 'drain_halberd'];
  const hotspots = [
    {
      id: 'rat_fence', x: 205, y: 215,
      label: state.flags.heist_unlocked ? '🐀 Talk to Fence' : '🗺 Ask About Heist',
      labelX: 205, labelY: 296, color: '#a774e8',
      ttTitle: 'Rat Market Fence',
      ttSub: state.flags.heist_unlocked ? 'Heist Map Acquired' : 'Click to unlock Contraband Pipe Heist',
      ttBody: 'Rocco\'s underground broker dealing in stolen palace goods.',
      onClick: () => {
        DialogueEngine.start('rat_fence', {
          speakerX: 205, speakerY: 146,
          onDone: () => EVENTS.find(e => e.id === 'rat_market').run()
        });
      },
      svg: `
        <g stroke="#0b1017" stroke-width="2.4">
          <path d="M170 278 L180 202 Q205 186 230 202 L240 278 Z" fill="#281d38"/>
          <ellipse cx="205" cy="188" rx="22" ry="18" fill="#8f7e70"/>
          <circle cx="187" cy="172" r="8" fill="#d4a3a3"/><circle cx="223" cy="172" r="8" fill="#d4a3a3"/>
          <circle cx="198" cy="186" r="3" fill="#fde047" stroke="none"/><circle cx="212" cy="186" r="3" fill="#fde047" stroke="none"/>
          <path d="M182 178 Q205 158 228 178 Z" fill="#181224"/>
        </g>`
    },
    {
      id: 'bm_secret_turnip', x: 112, y: 242, label: '',
      disabled: (state.secretsFound || []).includes('market_turnip'),
      ttTitle: 'Suspiciously Clean Turnip', ttSub: 'Tucked on the crate...',
      ttBody: 'A gleaming palace turnip sitting oddly beside stolen silverware.',
      onClick: () => {
        state.secretsFound = state.secretsFound || [];
        if (state.secretsFound.includes('market_turnip')) return;
        state.secretsFound.push('market_turnip');
        state.scraps += 8; state.inventory.push('stale_hardtack'); AudioEngine.sfx.coin(); updateHUD();
        SceneEngine.showBubble(130, 195, 'Secret Snag!', 'Hollowed-out royal decoy turnip! Found +8 Scraps & Stale Hardtack inside.');
        showToast('🔍 Secret Found: Royal Decoy Turnip (+8 Scraps & Hardtack)!');
      },
      svg: pngSvgLayer('assets/art/secrets/royal_turnip.webp', 96, 224, 32, 34, `<ellipse cx="112" cy="244" rx="11" ry="12" fill="#e8dcc4" stroke="#a774e8" stroke-width="1.6"/><path d="M107 232 Q112 222 117 232" fill="none" stroke="#45b572" stroke-width="2.5"/>`)
    },
    {
            id: 'bm_leave', x: 892, y: 196, label: '🚪 Slip Out', labelX: 890, labelY: 292, color: '#38bdf8',
      ttTitle: 'Leave Rat Market', ttBody: 'Step back into the upper Vaults.',
      onClick: onLeave,
      svg: `<rect x="854" y="136" width="72" height="136" rx="4" fill="#080c12" stroke="#33455c" stroke-width="3"/><path d="M876 204 L902 204 M892 194 L904 204 L892 214" stroke="#38bdf8" stroke-width="3" fill="none"/>`
    }
  ];

  // 6 rare contraband items inside y=144..288 (leaves 72px clear margin above bottom dock!)
  wares.forEach((id, idx) => {
    const it = ITEMS[id], cost = priceFn(id);
    const slotKey = `bm_slot_${idx}_${id}`;
    const sold = isShopSlotSold('rat_market', slotKey);
    const col = idx % 4, row = Math.floor(idx / 4);
    const ix = 398 + col * 120, iy = 148 + row * 98;
    const canAfford = state.scraps >= cost;
    const rCol = it.rarity === 'rare' ? '#e0a84b' : '#38bdf8';

    if (sold) {
      hotspots.push({
        id: slotKey, x: ix, y: iy, disabled: true,
        label: '✓ SOLD', labelX: ix, labelY: iy + 36, color: '#33455c', labelColor: '#64748b',
        svg: `<rect x="${ix-32}" y="${iy-22}" width="64" height="44" rx="7" fill="rgba(12,17,24,0.6)" stroke="#2b3b4e" stroke-width="1.6" stroke-dasharray="4 3"/>`
      });
      return;
    }

    hotspots.push({
      id: slotKey, x: ix, y: iy,
      label: `${it.name.split(' ')[0]} • 🪙${cost}`, labelX: ix, labelY: iy + 36,
      color: canAfford ? rCol : '#475569',
      labelColor: canAfford ? '#fef08a' : '#94a3b8',
      ttTitle: `${it.name} (${cost} Scraps)`,
      ttSub: `${it.rarity.toUpperCase()} • ${itemSlotLabel(it)} • Click to view cards & buy`,
      ttBody: `${formatBonusesShort(it.bonuses) ? formatBonusesShort(it.bonuses) + ' — ' : ''}${it.desc}`,
      onClick: () => SceneEngine.openShopInspect({
        shopId: 'rat_market', slotKey, itemId: id, price: cost, restoreActionsFn,
        onBuy: (buyId, buyPrice) => {
          buyItem(buyId, buyPrice);
          EVENTS.find(e => e.id === 'rat_market').run();
        }
      }),
      svg: `
        <rect x="${ix-32}" y="${iy-22}" width="64" height="44" rx="7" fill="#171326" stroke="${canAfford ? rCol : '#33455c'}" stroke-width="2.2"/>
        <g transform="translate(${ix-19}, ${iy-19}) scale(0.8)">${stripSvgWrap(svgIcon(it.icon))}</g>`
    });
  });

  const bgSvg = `
    <rect x="-1200" y="-400" width="3360" height="1160" fill="#0b0c16"/>
    <g stroke="#252c42" stroke-width="4">
      <line x1="80" y1="-200" x2="80" y2="284"/><line x1="140" y1="-200" x2="140" y2="284"/>
      <line x1="200" y1="-200" x2="200" y2="284"/><line x1="260" y1="-200" x2="260" y2="284"/>
    </g>
    <circle cx="372" cy="54" r="28" fill="#fde047" opacity="0.12"/>
    <line x1="372" y1="-100" x2="372" y2="42" stroke="#475569" stroke-width="2"/>
    <rect x="364" y="42" width="16" height="20" rx="3" fill="#e0a84b" stroke="#0b1017" stroke-width="2"/>
    <circle cx="788" cy="54" r="28" fill="#a774e8" opacity="0.14"/>
    <line x1="788" y1="-100" x2="788" y2="42" stroke="#475569" stroke-width="2"/>
    <rect x="780" y="42" width="16" height="20" rx="3" fill="#a774e8" stroke="#0b1017" stroke-width="2"/>
    <rect x="-1200" y="284" width="3360" height="480" fill="#141824" stroke="#0b1017" stroke-width="3"/>
  `;
  const fgSvg = `
    <rect x="336" y="96" width="488" height="218" rx="8" fill="rgba(24, 14, 34, 0.58)" stroke="#c084fc" stroke-width="2" stroke-dasharray="6 4"/>
    <text x="580" y="86" text-anchor="middle" fill="#fde047" font-family="Cinzel,serif" font-size="11" font-weight="700" stroke="#0b1017" stroke-width="3" paint-order="stroke">CONTRABAND CRATE (CLICK MERCHANDISE TO VIEW CARDS)</text>
  `;

  SceneEngine.render({ sceneId: 'black_market', title: 'THE RAT MARKET', bgSvg, fgSvg, hotspots });
}

// 3. INTERACTIVE WALL-MOSS PICKING SCENE
function renderWallMossScene(roomTitle, roomTheme, patches, picksLeft, selectedPatchIdx, onSelectPatch, onLeave) {
  const hotspots = patches.map((p, idx) => {
    const known = isMossIdentified(p.mossId);
    const m = MOSSES[p.mossId];
    const isSel = selectedPatchIdx === idx;
    if (p.picked) {
      return {
        id: `moss_gone_${idx}`, x: p.x, y: p.y, disabled: true, label: '',
        svg: `<ellipse cx="${p.x}" cy="${p.y}" rx="34" ry="18" fill="#0c121b" opacity="0.65" stroke="#223144" stroke-dasharray="4 3"/>`
      };
    }
    const label = known ? m.name.split(' ')[0] + ' Moss' : '??? Wall Moss';
    const riskTxt = p.check ? ` • Risk: ${p.check.stat.toUpperCase()} ${p.check.dc}+` : ' • Safe Reach';
    return {
      id: `moss_patch_${idx}`, x: p.x, y: p.y,
      label: isSel ? `★ ${label}` : label,
      labelX: p.x, labelY: p.y + 42,
      color: isSel ? '#e0a84b' : m.color,
      ttTitle: known ? m.name : 'Unidentified Wall Moss',
      ttSub: `${p.spot}${riskTxt}`,
      ttBody: known ? `${m.known} Click to Harvest or Eat directly off the wall!` : `${m.unknown} Click to Study, Harvest, or taste straight from the wall.`,
      onClick: () => onSelectPatch(idx),
      svg: `
        <ellipse cx="${p.x}" cy="${p.y}" rx="${isSel ? 54 : 46}" ry="${isSel ? 34 : 28}" fill="${m.color}" opacity="${isSel ? 0.28 : 0.14}"/>
        <path d="M${p.x-38} ${p.y+18} Q${p.x-28} ${p.y-22} ${p.x-4} ${p.y-10} Q${p.x+16} ${p.y-28} ${p.x+36} ${p.y-4} Q${p.x+44} ${p.y+18} ${p.x+24} ${p.y+22} L${p.x-32} ${p.y+22} Z"
          fill="${m.color}" stroke="${isSel ? '#fde047' : '#0b1017'}" stroke-width="${isSel ? 3.2 : 2.4}"/>
        <circle cx="${p.x-14}" cy="${p.y+2}" r="4.5" fill="#fff" opacity="0.35"/>
        <circle cx="${p.x+14}" cy="${p.y-4}" r="3.5" fill="#fff" opacity="0.4"/>
        ${p.check ? `<text x="${p.x}" y="${p.y-24}" text-anchor="middle" fill="#fde047" font-family="Inter,sans-serif" font-size="9.5" font-weight="800">${p.check.stat.toUpperCase()} ${p.check.dc}+</text>` : ''}`
    };
  });

  hotspots.push({
    id: 'moss_leave', x: 878, y: 215, label: '🚪 Move On', labelX: 874, labelY: 296, color: '#38bdf8',
    ttTitle: 'Leave Alcove', ttBody: 'Step back out into the corridors.',
    onClick: onLeave,
    svg: `<path d="M836 286 L836 160 Q878 118 920 160 L920 286 Z" fill="#080c12" stroke="#38bdf8" stroke-width="2.5"/><path d="M866 218 L894 218 M884 208 L894 218 L884 228" stroke="#38bdf8" stroke-width="3" fill="none"/>`
  });

  const sumpBg = roomTheme === 'sump'
    ? `<ellipse cx="480" cy="316" rx="290" ry="26" fill="#1e1433" stroke="#a774e8" stroke-width="2.5"/><path d="M290 316 Q380 302 480 316 Q580 330 670 316" stroke="#38bdf8" stroke-width="2.5" fill="none" opacity="0.55"/>`
    : `<ellipse cx="480" cy="318" rx="250" ry="18" fill="#38bdf8" opacity="0.1"/>`;

  const bgSvg = `
    <rect x="-1200" y="-400" width="3360" height="1160" fill="${roomTheme === 'sump' ? '#0f0e1a' : '#0b141e'}"/>
    <g stroke="#1a293a" stroke-width="2">
      <line x1="-1200" y1="80" x2="2160" y2="80"/><line x1="-1200" y1="145" x2="2160" y2="145"/>
      <line x1="-1200" y1="215" x2="2160" y2="215"/>
      <line x1="160" y1="80" x2="160" y2="145"/><line x1="420" y1="80" x2="420" y2="145"/><line x1="690" y1="80" x2="690" y2="145"/>
      <line x1="280" y1="145" x2="280" y2="215"/><line x1="560" y1="145" x2="560" y2="215"/>
    </g>
    <rect x="-1200" y="54" width="3360" height="16" fill="#243447" stroke="#0b1017" stroke-width="2.5"/>
    <rect x="-1200" y="284" width="3360" height="480" fill="#141e2b" stroke="#0b1017" stroke-width="3"/>
  `;
  const fgSvg = `
    ${sumpBg}
    <g data-live-hero="stage" data-hx="120" data-hy="316" data-hs="1.26">${placeStageActor(svgHero(state.hero.classId, state.hero.raceId, state.hero.equip), 120, 316, 1.26)}</g>
    <rect x="358" y="324" width="244" height="22" rx="4" fill="rgba(14,20,29,0.88)" stroke="#38bdf8" stroke-width="1.2"/>
    <text x="480" y="339" text-anchor="middle" fill="#cef1ff" font-family="Inter,sans-serif" font-size="11" font-weight="700">CLICK WALL MOSS PATCHES • PICKS LEFT: ${picksLeft}</text>
  `;

  SceneEngine.render({ sceneId: roomTheme === 'sump' ? 'weeping_sump' : 'blue_alcove', title: roomTitle.toUpperCase(), bgSvg, fgSvg, hotspots });
}

// 4. PHYSICAL TRAP HAZARD SCENE (Caught OR Spotted!)
function renderTrapScene(trap, mode, actions) {
  const isCaught = mode === 'caught';
  const heroX = isCaught ? 450 : 210, heroY = isCaught ? 225 : 230;
  let trapSvg = '';
  if (trap.kind === 'snare') {
    trapSvg = `
      <ellipse cx="465" cy="274" rx="52" ry="14" fill="#dc4c4c" opacity="0.22"/>
      <path d="M425 276 Q445 246 465 268 Q485 246 505 276 Z" fill="#64748b" stroke="#0b1017" stroke-width="3"/>
      <polygon points="432,262 438,248 444,262 454,248 460,262 472,248 478,262 490,248 496,262" fill="#cbd5e1" stroke="#0b1017" stroke-width="1.8"/>`;
  } else if (trap.kind === 'steam') {
    trapSvg = `
      <rect x="440" y="36" width="52" height="26" rx="3" fill="#b45309" stroke="#0b1017" stroke-width="2.5"/>
      <path d="M466 62 L405 280 L528 280 Z" fill="#e2e8f0" opacity="0.32"/>
      <path d="M466 62 L435 280 L498 280 Z" fill="#fde68a" opacity="0.25"/>
      <circle cx="540" cy="140" r="18" fill="none" stroke="#e0a84b" stroke-width="5"/>
      <line x1="524" y1="140" x2="556" y2="140" stroke="#e0a84b" stroke-width="4"/>`;
  } else if (trap.kind === 'grate') {
    trapSvg = `
      <rect x="385" y="276" width="160" height="72" rx="4" fill="#05080d" stroke="#df8538" stroke-width="3"/>
      <path d="M385 278 L465 322 L545 278" fill="none" stroke="#475569" stroke-width="5"/>
      <ellipse cx="465" cy="280" rx="64" ry="8" fill="#df8538" opacity="0.35"/>`;
  } else {
    trapSvg = `
      <line x1="360" y1="262" x2="585" y2="262" stroke="#e0a84b" stroke-width="3" stroke-dasharray="6 3"/>
      <line x1="472" y1="40" x2="472" y2="148" stroke="#94a3b8" stroke-width="3"/>
      <path d="M446 148 Q472 110 498 148 L506 172 H438 Z" fill="#e0a84b" stroke="#0b1017" stroke-width="2.5"/>
      <circle cx="472" cy="174" r="7" fill="#dc4c4c"/>`;
  }

  const hotspots = actions.map((act, idx) => {
    const px = 470 + (idx - (actions.length - 1) / 2) * 200;
    const py = isCaught ? 132 : 210;
    return {
      id: `trap_act_${idx}`, x: px, y: py,
      label: act.shortLabel, labelX: px, labelY: py + 26,
      color: act.color || (isCaught ? '#dc4c4c' : '#38bdf8'),
      ttTitle: act.shortLabel, ttBody: act.text,
      onClick: act.fn,
      svg: `<circle cx="${px}" cy="${py}" r="22" fill="rgba(20,28,39,0.9)" stroke="${act.color || '#e0a84b'}" stroke-width="2.4"/><text x="${px}" y="${py+6}" text-anchor="middle" font-size="18">${act.emoji || '⚙'}</text>`
    };
  });

  const bgSvg = `${basePipeRoomBg(isCaught ? '#1c0f14' : '#0f1822', '#17202b')}`;
  const fgSvg = `
    ${isCaught ? `<rect width="960" height="360" fill="rgba(120,18,24,0.18)"/>` : ''}
    <g transform="translate(${heroX}, ${heroY}) ${isCaught && trap.kind === 'grate' ? 'translate(0, 34)' : ''} scale(0.95)">
      <g data-live-hero="raw">${stripSvgWrap(svgHero(state.hero.classId, state.hero.raceId, state.hero.equip))}</g>
    </g>
    ${trapSvg}
  `;

  SceneEngine.render({
    sceneId: `trap_${trap.kind}`,
    title: isCaught ? `⚠ CAUGHT: ${trap.name.toUpperCase()}` : `👁 SPOTTED: ${trap.name.toUpperCase()}`,
    bgSvg, fgSvg, hotspots
  });
}

// 5. GENERIC INTERACTIVE ACTIVITY SCENE BUILDER
function renderActivityScene(sceneId, title, bgExtra, hotspots, showHero = true) {
  const heroMarkup = showHero
    ? `<g data-live-hero="stage" data-hx="176" data-hy="316" data-hs="1.28">${placeStageActor(svgHero(state.hero.classId, state.hero.raceId, state.hero.equip), 176, 316, 1.28)}</g>`
    : '';
  const compMarkup = (showHero && state.activeCompanion && state.companions[state.activeCompanion]?.bonded)
    ? `${placeStageActor(svgCompanion(state.activeCompanion), 274, 316, 1.22)}`
    : '';
  const bgSvg = `${basePipeRoomBg()}`;
  const fgSvg = `${bgExtra || ''}${heroMarkup}${compMarkup}`;
  SceneEngine.render({ sceneId, title: title.toUpperCase(), bgSvg, fgSvg, hotspots });
}

// 6. OPENING DROP-ZONE SCENE (Below the Monarch's Trapdoor — Old Mags & First Wall-Moss!)
function renderDropZoneScene(phase, opts = {}) {
  const showMags = phase !== 'wake';
  const showMoss = phase === 'moss';
  const showCrawler = phase === 'crawler';
  const hotspots = [];

  if (showMags) {
    hotspots.push({
      id: 'dz_mags', x: 525, y: 218,
      label: '🏮 Old Mags', labelX: 525, labelY: 294, color: '#e0a84b',
      ttTitle: 'Old Mags (Chute-Watcher)', ttBody: 'Veteran exile who watches the palace drop-zone.',
      onClick: opts.onMagsClick || (() => {}),
      svg: `${placeStageActor(svgNpc('old_mags'), 525, 312, 1.36)}`
    });
  }

  if (showMoss) {
    hotspots.push({
      id: 'dz_moss', x: 705, y: 188,
      label: '🌿 Pluck Blue Wall-Moss', labelX: 705, labelY: 242, color: '#38bdf8',
      ttTitle: 'Blue Wall-Moss', ttSub: 'Click to harvest or eat!',
      ttBody: '+2 Satiety, +4 HP, +4 Manergy. Keeps exiles alive in the King\'s Pit.',
      onClick: opts.onMossClick || (() => {}),
      svg: `
        <ellipse cx="705" cy="188" rx="54" ry="34" fill="#38bdf8" opacity="0.22"/>
        <path d="M666 206 Q678 164 702 178 Q724 158 742 184 Q750 206 728 210 L674 210 Z" fill="#38bdf8" stroke="#fde047" stroke-width="2.8"/>
        <circle cx="692" cy="190" r="4.5" fill="#fff" opacity="0.45"/>
        <circle cx="722" cy="184" r="3.5" fill="#fff" opacity="0.5"/>`
    });
  }

  if (showCrawler) {
    hotspots.push({
      id: 'dz_crawler', x: 715, y: 238,
      label: '⚔ Fight Chute-Crawler', labelX: 715, labelY: 296, color: '#dc4c4c',
      ttTitle: 'Starving Chute-Crawler (12 HP / 6 MN)', ttSub: 'Warm-Up Skirmish',
      ttBody: 'Click to start the warm-up battle and loot your first armor piece!',
      onClick: opts.onFightClick || (() => {}),
      svg: `${placeStageActor(svgEnemy('crawler'), 715, 314, 1.24)}`
    });
  }

  const bgSvg = `
    <rect x="-1200" y="-400" width="3360" height="1160" fill="#090e15"/>
    <rect x="215" y="-200" width="130" height="275" fill="#05080d" stroke="#2d4057" stroke-width="4"/>
    <polygon points="222,75 338,75 420,288 140,288" fill="#fde047" opacity="0.06"/>
    <ellipse cx="280" cy="278" rx="110" ry="20" fill="#38bdf8" opacity="0.22"/>
    <path d="M195 282 Q240 248 282 268 Q325 246 365 282 Z" fill="#38bdf8" opacity="0.72"/>
    <rect x="-1200" y="284" width="3360" height="480" fill="#141e2b" stroke="#0b1017" stroke-width="3"/>
  `;
  const fgSvg = `
    <g data-live-hero="stage" data-hx="285" data-hy="316" data-hs="1.26">${placeStageActor(svgHero(state.hero.classId, state.hero.raceId, state.hero.equip), 285, 316, 1.26)}</g>
  `;

  SceneEngine.render({ sceneId: 'drop_zone', title: 'THE KING\'S PIT — DROP-ZONE', bgSvg, fgSvg, hotspots });
}

// 7. INTERACTIVE IRON SEAM MINING & SCAVENGING SCENE (Chapter I Raw Iron Gathering)
function renderIronSeamScene(onMine, onPry, onLuckCheck, onLeave) {
  const hasArt = typeof getSceneBgUrl === 'function' && !!getSceneBgUrl('iron_seam');
  const hotspots = [
    {
      id: 'ore_main', x: 432, y: 190, label: '⛏ Mine Vein (STR 3+)', labelX: 432, labelY: 266, color: '#e0a84b',
      ttTitle: 'Main Raw Iron & Ore Vein', ttSub: 'STR 3+ • High Metal Yield',
      ttBody: `Chip out +${state.hero.raceId === 'dwarf' ? 3 : 2} Raw Iron for Gort's Forge (+20 XP).`,
      onClick: onMine,
      svg: hasArt
        ? `<circle cx="432" cy="186" r="34" fill="rgba(224,168,75,0.16)" stroke="#e0a84b" stroke-width="2" stroke-dasharray="5 4"/>`
        : `<polygon points="380,248 408,142 465,134 494,248" fill="#475569" stroke="#0b1017" stroke-width="3"/><polygon points="415,212 438,162 464,190 442,228" fill="#cbd5e1" opacity="0.88"/><circle cx="436" cy="184" r="5" fill="#fde047"/>`
    },
    {
      id: 'ore_loose', x: 604, y: 218, label: '⚡ Pry Shards (DEX 3+)', labelX: 604, labelY: 280, color: '#45b572',
      ttTitle: 'Loose Iron Shards & Scrap', ttSub: 'DEX 3+ • Clean Salvage',
      ttBody: 'Pry out +1 Raw Iron & +8 Scraps (+18 XP).',
      onClick: onPry,
      svg: hasArt
        ? `<circle cx="604" cy="212" r="28" fill="rgba(69,181,114,0.16)" stroke="#45b572" stroke-width="2" stroke-dasharray="5 4"/>`
        : `<polygon points="570,256 592,196 634,202 652,256" fill="#334155" stroke="#0b1017" stroke-width="2.5"/><polygon points="592,238 614,212 630,236" fill="#94a3b8"/>`
    },
    {
      id: 'ore_crack', x: 525, y: 152, label: '👁 Inspect Seam (WIS 3+)', labelX: 525, labelY: 112, color: '#a774e8',
      ttTitle: 'Deep Cracked Masonry', ttSub: 'WIS 3+ • Ancient Vein',
      ttBody: 'Search behind the glowing cyan crack for Raw Iron and a chance at ancient Sun-Brass!',
      onClick: onLuckCheck,
      svg: hasArt
        ? `<circle cx="525" cy="158" r="26" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="2" stroke-dasharray="4 4"/>`
        : `<path d="M525 112 L512 158 L534 176 L518 214" fill="none" stroke="#0b1017" stroke-width="6" stroke-linecap="round"/><circle cx="525" cy="158" r="7" fill="#e0a84b" opacity="0.85"/>`
    },
    {
      id: 'ore_leave', x: hasArt ? 74 : 882, y: 204, label: '🚪 Move On', labelX: hasArt ? 78 : 880, labelY: 292, color: '#38bdf8',
      ttTitle: 'Leave Iron Seam', ttBody: 'Step back out into the corridors.',
      onClick: onLeave,
      svg: hasArt
        ? `<rect x="42" y="136" width="68" height="120" rx="28" fill="rgba(56,189,248,0.08)" stroke="#38bdf8" stroke-width="2" stroke-dasharray="5 4"/>`
        : `<path d="M844 276 L844 156 Q882 118 920 156 L920 276 Z" fill="#080c12" stroke="#38bdf8" stroke-width="2.5"/>`
    }
  ];

  const bgSvg = `${basePipeRoomBg('#0e141e', '#17212e')}`;
  const heroX = hasArt ? 205 : 160; const fgSvg = `<g data-live-hero="stage" data-hx="${heroX}" data-hy="316" data-hs="1.26">${placeStageActor(svgHero(state.hero.classId, state.hero.raceId, state.hero.equip), heroX, 316, 1.26)}</g>`;
  SceneEngine.render({ sceneId: 'iron_seam', title: 'THE RUSTED IRON SEAM', bgSvg, fgSvg, hotspots });
}
