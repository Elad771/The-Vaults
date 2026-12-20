/* ============================================================================
   14. ACTIVITY-DEPENDENT INTERACTIVE SCENES (PNG-FIRST / SVG-FALLBACK)
   ============================================================================ */
const SceneEngine = (() => {
  let handlers = {};
  let activeShopPreview = null;

  function clear() {
    handlers = {};
    activeShopPreview = null;
    const layer = document.getElementById('scene-layer');
    if (layer) { layer.classList.remove('active'); layer.innerHTML = ''; }
    hideShopPreview();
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

  function showBubble(x, y, speaker, text) {
    const bEl = document.getElementById('scene-speech-bubble');
    if (!bEl) return;
    bEl.innerHTML = `<strong style="color:var(--gold);">${speaker}:</strong> ${text}`;
    bEl.style.left = Math.max(14, Math.min(84, (x / 960) * 100)) + '%';
    bEl.style.top = Math.max(10, Math.min(62, (y / 360) * 100)) + '%';
    bEl.classList.add('active');
    clearTimeout(bEl._t);
    bEl._t = setTimeout(() => bEl.classList.remove('active'), 4800);
  }

  function hideShopPreview() {
    activeShopPreview = null;
    const pop = document.getElementById('scene-shop-popover');
    if (pop) { pop.classList.remove('active'); pop.innerHTML = ''; }
  }

  function openShopPreview(itemId, price, onBuy) {
    const it = ITEMS[itemId];
    if (!it) return;
    activeShopPreview = { itemId, price, onBuy };
    const pop = document.getElementById('scene-shop-popover');
    if (!pop) return;

    const canAfford = state.scraps >= price;
    const bonusesTxt = formatBonusesShort(it.bonuses);
    const reqTxt = it.req ? Object.entries(it.req).map(([k, v]) => `${k.toUpperCase()} ${v}`).join(', ') : '';
    const diff = (typeof getEquipCardDiff === 'function') ? getEquipCardDiff(itemId) : null;

    let cardsHtml = '';
    if (diff && diff.adds?.length) {
      const addChips = diff.adds.map(c => `<span class="diff-chip add">+ ${c.name} (${c.ap}AP)</span>`).join(' ');
      const repChips = diff.replaces.map(c => `<span class="diff-chip rep">− ${c.name}</span>`).join(' ');
      cardsHtml = `
        <div class="ssp-diff">
          <div><span class="diff-lbl add">ADDS:</span> ${addChips}</div>
          ${diff.replaces.length ? `<div><span class="diff-lbl">SWAPS:</span> ${repChips}</div>` : ''}
        </div>`;
    } else if (it.synergy) {
      cardsHtml = `<div class="ssp-passive">★ ${it.desc}</div>`;
    } else {
      cardsHtml = `<div class="ssp-desc">${it.desc}</div>`;
    }

    pop.innerHTML = `
      <div class="ssp-top">
        <div class="ssp-ico">${svgIcon(it.icon)}</div>
        <div class="ssp-meta">
          <div class="ssp-name">${it.name}${it.twoHanded ? ' <span class="pill" style="border-color:var(--amber);color:var(--amber);">2H</span>' : (it.light ? ' <span class="pill" style="border-color:var(--emerald);color:#bff2d2;">LT</span>' : '')}</div>
          <div class="ssp-sub">${itemSlotLabel(it)} • ${it.rarity.toUpperCase()}${reqTxt ? ` • Req: ${reqTxt}` : ''}${bonusesTxt ? ` • <strong style="color:var(--gold);">${bonusesTxt}</strong>` : ''}</div>
        </div>
        <div class="ssp-actions">
          <button class="btn btn-sm ${canAfford ? 'btn-gold' : ''}" ${canAfford ? '' : 'disabled'} onclick="SceneEngine.confirmShopBuy()">🪙 Buy (${price})</button>
          <button class="btn btn-sm" onclick="SceneEngine.hideShopPreview()">✕</button>
        </div>
      </div>
      ${cardsHtml}
    `;
    pop.classList.add('active');
  }

  function confirmShopBuy() {
    if (!activeShopPreview) return;
    const { itemId, price, onBuy } = activeShopPreview;
    if (state.scraps < price) { showToast('Not enough Scraps!'); return; }
    hideShopPreview();
    if (onBuy) onBuy(itemId, price);
  }

  function escAttr(str) {
    return String(str || '').split('"').join('&quot;');
  }

  function render({ sceneId, title, bgSvg, hotspots = [] }) {
    renderVisualIntersection([]);
    handlers = {};
    hideShopPreview();
    const layer = document.getElementById('scene-layer');
    if (!layer) return;

    const hsMarkup = hotspots.map((h, i) => {
      const hid = register(h.id || `hs_${i}`, h.onClick);
      const ttTitle = escAttr(h.ttTitle || h.label);
      const ttSub = escAttr(h.ttSub);
      const ttBody = escAttr(h.ttBody);
      const lx = h.labelX ?? h.x;
      const ly = h.labelY ?? (h.y + 42);
      const pillW = Math.max(76, Math.min(185, (h.label || '').length * 7.1 + 18));
      const strokeCol = h.color || '#38bdf8';

      return `
        <g class="scene-hotspot ${h.disabled ? 'hs-disabled' : ''}"
           ${h.disabled ? '' : `onclick="SceneEngine.invoke('${hid}')"`}
           data-tt-title="${ttTitle}" data-tt-sub="${ttSub}" data-tt-body="${ttBody}">
          ${h.svg}
          ${h.label ? `
            <g class="hs-label-pill">
              <rect x="${lx - pillW/2}" y="${ly - 10}" width="${pillW}" height="20" rx="4" fill="rgba(14,20,29,0.92)" stroke="${strokeCol}" stroke-width="1.4"/>
              <text x="${lx}" y="${ly + 3.5}" text-anchor="middle" fill="${h.labelColor || '#e8e2d5'}" font-family="Inter,sans-serif" font-size="10.5" font-weight="700">${h.label}</text>
            </g>
          ` : ''}
        </g>`;
    }).join('');

    layer.innerHTML = `
      <svg viewBox="0 0 960 360" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" class="scene-svg">
        ${bgSvg}
        ${sceneId ? `<image href="assets/art/scenes/${sceneId}.png" x="0" y="0" width="960" height="360" preserveAspectRatio="xMidYMid slice" onerror="this.remove()"/>` : ''}
        ${title ? `
          <rect x="355" y="8" width="250" height="24" rx="4" fill="rgba(14,19,27,0.88)" stroke="#33455c" stroke-width="1.5"/>
          <text x="480" y="24" text-anchor="middle" fill="#e0a84b" font-family="Cinzel,serif" font-size="11.5" font-weight="700">${title}</text>
        ` : ''}
        ${hsMarkup}
      </svg>
      <div id="scene-speech-bubble" class="scene-speech-bubble"></div>
      <div id="scene-shop-popover" class="scene-shop-popover"></div>
    `;
    layer.classList.add('active');
  }

  return { render, clear, invoke, showBubble, openShopPreview, hideShopPreview, confirmShopBuy };
})();

/* ============================================================================
   SCENE BUILDERS FOR CHAPTER I ACTIVITIES, WALL-MOSS & PHYSICAL TRAPS
   ============================================================================ */
function basePipeRoomBg(tint = '#0d131c', floor = '#16202e') {
  return `
    <rect width="960" height="360" fill="${tint}"/>
    <path d="M55 288 L55 110 Q180 28 305 110 L305 288 Z" fill="#090e15" stroke="#223144" stroke-width="4"/>
    <path d="M350 288 L350 96 Q480 12 610 96 L610 288 Z" fill="#080c12" stroke="#2d4057" stroke-width="5"/>
    <path d="M655 288 L655 110 Q780 28 905 110 L905 288 Z" fill="#090e15" stroke="#223144" stroke-width="4"/>
    <rect x="0" y="284" width="960" height="76" fill="${floor}" stroke="#0b1017" stroke-width="3"/>
  `;
}

// 1. SANCTUARY CAMP SCENE (Campfire, Stash Chest, Merchandise Blanket, Bonded Companions)
function renderSanctuaryScene(priceFn, onRest, onStash, onBuy, onLeave) {
  const stockIds = ['stale_hardtack', 'pocket_sand', 'bakers_apron', 'damp_greaves', 'patchwork_mail', 'brawn_band', 'nimble_loop'];
  const hotspots = [
    {
      id: 'campfire', x: 250, y: 248, label: '🔥 Rest at Fire', labelX: 250, labelY: 314, color: '#f97316',
      ttTitle: 'Burning Tax-Ledger Campfire', ttSub: 'Rest & Recover',
      ttBody: `Restores +${8 + Math.floor(getStat('str')/2)*2} HP & +${8 + Math.floor(getStat('wis')/2)*2} Manergy (-1 Satiety).`,
      onClick: onRest,
      svg: `
        <ellipse cx="250" cy="272" rx="68" ry="20" fill="#f97316" opacity="0.18"/>
        <path d="M214 276 L242 256 L286 276 Z" fill="#5e3a24" stroke="#0b1017" stroke-width="2.5"/>
        <rect x="228" y="264" width="44" height="10" rx="2" fill="#e8dcc4" opacity="0.7" transform="rotate(-6 250 269)"/>
        <path class="scene-flicker" d="M232 268 Q232 222 250 202 Q270 224 268 268 Z" fill="#f97316"/>
        <path class="scene-flicker" d="M241 266 Q250 232 259 266 Z" fill="#fde047"/>`
    },
    {
      id: 'stash', x: 112, y: 246, label: `📦 Stash (${state.stashedScraps})`, labelX: 112, labelY: 314, color: '#e0a84b',
      ttTitle: 'Rusted Iron Stash Chest', ttSub: `Banked: ${state.stashedScraps} Scraps`,
      ttBody: 'Stash half your carried Scraps safely so Strikes never take them.',
      onClick: onStash,
      svg: `
        <rect x="78" y="232" width="68" height="46" rx="4" fill="#4a3828" stroke="#0b1017" stroke-width="2.5"/>
        <rect x="78" y="246" width="68" height="7" fill="#64748b" stroke="#0b1017" stroke-width="2"/>
        <rect x="105" y="242" width="14" height="16" rx="2" fill="#e0a84b" stroke="#0b1017" stroke-width="2"/>`
    },
    {
      id: 'leave_sanc', x: 878, y: 185, label: '🚪 Explore Pipes', labelX: 874, labelY: 286, color: '#38bdf8',
      ttTitle: 'Leave Settlement', ttBody: 'Step back out into The Moss-Choked Pipes.',
      onClick: onLeave,
      svg: `
        <path d="M832 276 L832 142 Q876 92 920 142 L920 276 Z" fill="#080c12" stroke="#38bdf8" stroke-width="3"/>
        <path d="M862 192 L890 192 M880 180 L892 192 L880 204" stroke="#38bdf8" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
    }
  ];

  stockIds.forEach((id, idx) => {
    const it = ITEMS[id], cost = priceFn(id);
    const col = idx % 4, row = Math.floor(idx / 4);
    const ix = 445 + col * 86, iy = 204 + row * 68;
    const canAfford = state.scraps >= cost;
    hotspots.push({
      id: `sanc_item_${id}`, x: ix, y: iy, label: `🪙 ${cost}`, labelX: ix, labelY: iy + 32,
      color: canAfford ? '#e0a84b' : '#475569',
      labelColor: canAfford ? '#fef08a' : '#94a3b8',
      ttTitle: `${it.name} (${cost} Scraps)`,
      ttSub: `${itemSlotLabel(it)} • Click to inspect cards & buy`,
      ttBody: `${formatBonusesShort(it.bonuses) ? formatBonusesShort(it.bonuses) + ' — ' : ''}${it.desc}`,
      onClick: () => SceneEngine.openShopPreview(id, cost, (buyId, buyPrice) => {
        buyItem(buyId, buyPrice);
        EVENTS.find(e => e.id === 'sanctuary').run();
      }),
      svg: `
        <rect x="${ix-28}" y="${iy-22}" width="56" height="44" rx="6" fill="#182230" stroke="${canAfford ? '#e0a84b' : '#33455c'}" stroke-width="2"/>
        <g transform="translate(${ix-18}, ${iy-18}) scale(0.76)">${stripSvgWrap(svgIcon(it.icon))}</g>`
    });
  });

  const bondedComps = Object.keys(COMPANIONS).filter(cid => state.companions[cid]?.bonded);
  bondedComps.forEach((cid, idx) => {
    const cd = COMPANIONS[cid], isAct = state.activeCompanion === cid;
    const cx = 335 + idx * 72, cy = 192;
    hotspots.push({
      id: `camp_comp_${cid}`, x: cx, y: cy,
      label: isAct ? `★ ${cd.name}` : `Swap ${cd.name}`,
      labelX: cx, labelY: cy + 58, color: isAct ? '#e0a84b' : '#38bdf8',
      ttTitle: `${cd.name} (${isAct ? 'Active Companion' : 'Resting at Camp'})`,
      ttSub: isAct ? 'Click to chat' : 'Click to make Active Companion',
      ttBody: cd.perk,
      onClick: () => {
        if (!isAct) {
          state.activeCompanion = cid;
          AudioEngine.sfx.equip();
          showToast(`★ ${cd.name} is now your active companion!`);
          EVENTS.find(e => e.id === 'sanctuary').run();
          SceneEngine.showBubble(cx, cy - 35, cd.name, cid === 'ted' ? '"Locked and loaded, boss. Lead the way."' : '"My pack is strapped—may Saint Soggy watch our boots."');
        } else {
          const line = state.companions[cid].romanced
            ? cd.romanceLine
            : (cid === 'ted' ? '"Keep your scraps stashed, boss. Pipes get meaner past Sub-Level 1."' : '"Burning tax forms gives off a surprisingly holy warmth, does it not?"');
          SceneEngine.showBubble(cx, cy - 35, cd.name, line);
        }
      },
      svg: `<g transform="translate(${cx}, ${cy}) scale(0.95)">${stripSvgWrap(svgCompanion(cid))}</g>`
    });
  });

  const bgSvg = `
    ${basePipeRoomBg('#101722', '#1a2330')}
    <ellipse cx="250" cy="240" rx="180" ry="120" fill="#f97316" opacity="0.09"/>
    <polygon points="395,296 420,168 755,168 776,296" fill="#231c2b" stroke="#5e4414" stroke-width="2.5"/>
    <text x="585" y="160" text-anchor="middle" fill="#e0a84b" font-family="Cinzel,serif" font-size="11" font-weight="700">SETTLEMENT MERCHANDISE (CLICK TO PREVIEW &amp; BUY)</text>
    <g transform="translate(182, 222) scale(0.92)">${stripSvgWrap(svgHero(state.hero.classId, state.hero.raceId, state.hero.equip))}</g>
  `;

  SceneEngine.render({ sceneId: 'sanctuary', title: 'THE PIPE-HOLE SETTLEMENT', bgSvg, hotspots });
}

// 2. RODENT BLACK MARKET COUNTER SCENE
function renderBlackMarketScene(priceFn, onHeistTalk, onBuy, onLeave) {
  const wares = ['martyr_ring', 'pastry_knife', 'parrying_cleaver', 'fungal_hood', 'drain_halberd', 'echo_mandolin'];
  const hotspots = [
    {
      id: 'rat_fence', x: 245, y: 170,
      label: state.flags.heist_unlocked ? '🐀 Talk to Fence' : '🗺 Ask About Heist',
      labelX: 245, labelY: 256, color: '#a774e8',
      ttTitle: 'Syndicate Rat Fence',
      ttSub: state.flags.heist_unlocked ? 'Heist Map Acquired' : 'Click to unlock Contraband Pipe Heist',
      ttBody: 'Ted\'s underground syndicate broker dealing in seized palace goods.',
      onClick: () => {
        if (!state.flags.heist_unlocked) {
          onHeistTalk();
        } else {
          SceneEngine.showBubble(245, 76, 'Rat Fence', '"You\'ve got the heist map, friend. Look for the guarded brass crate down the pipes!"');
        }
      },
      svg: `
        <g stroke="#0b1017" stroke-width="2.4">
          <path d="M210 236 L220 156 Q245 138 270 156 L280 236 Z" fill="#281d38"/>
          <ellipse cx="245" cy="142" rx="22" ry="18" fill="#8f7e70"/>
          <circle cx="227" cy="126" r="8" fill="#d4a3a3"/><circle cx="263" cy="126" r="8" fill="#d4a3a3"/>
          <circle cx="238" cy="140" r="3" fill="#fde047" stroke="none"/><circle cx="252" cy="140" r="3" fill="#fde047" stroke="none"/>
          <path d="M222 132 Q245 112 268 132 Z" fill="#181224"/>
        </g>`
    },
    {
      id: 'bm_leave', x: 892, y: 175, label: '🚪 Slip Out', labelX: 888, labelY: 266, color: '#38bdf8',
      ttTitle: 'Leave Black Market', ttBody: 'Step back into the pipes.',
      onClick: onLeave,
      svg: `<rect x="854" y="128" width="70" height="120" rx="4" fill="#080c12" stroke="#33455c" stroke-width="3"/><path d="M876 188 L902 188 M892 178 L904 188 L892 198" stroke="#38bdf8" stroke-width="3" fill="none"/>`
    }
  ];

  wares.forEach((id, idx) => {
    const it = ITEMS[id], cost = priceFn(id);
    const col = idx % 3, row = Math.floor(idx / 3);
    const ix = 430 + col * 145, iy = 188 + row * 82;
    const canAfford = state.scraps >= cost;
    const rCol = it.rarity === 'rare' ? '#e0a84b' : '#38bdf8';
    hotspots.push({
      id: `bm_item_${id}`, x: ix, y: iy,
      label: `${it.name.split(' ')[0]} • 🪙${cost}`, labelX: ix, labelY: iy + 36,
      color: canAfford ? rCol : '#475569',
      labelColor: canAfford ? '#fef08a' : '#94a3b8',
      ttTitle: `${it.name} (${cost} Scraps)`,
      ttSub: `${it.rarity.toUpperCase()} • ${itemSlotLabel(it)} • Click to preview deck swap & buy`,
      ttBody: `${formatBonusesShort(it.bonuses) ? formatBonusesShort(it.bonuses) + ' — ' : ''}${it.desc}`,
      onClick: () => SceneEngine.openShopPreview(id, cost, (buyId, buyPrice) => {
        buyItem(buyId, buyPrice);
        EVENTS.find(e => e.id === 'rat_market').run();
      }),
      svg: `
        <rect x="${ix-36}" y="${iy-24}" width="72" height="48" rx="7" fill="#171326" stroke="${canAfford ? rCol : '#33455c'}" stroke-width="2.2"/>
        <g transform="translate(${ix-19}, ${iy-19}) scale(0.8)">${stripSvgWrap(svgIcon(it.icon))}</g>`
    });
  });

  const bgSvg = `
    <rect width="960" height="360" fill="#0b0c16"/>
    <g stroke="#252c42" stroke-width="4">
      <line x1="100" y1="0" x2="100" y2="284"/><line x1="160" y1="0" x2="160" y2="284"/>
      <line x1="220" y1="0" x2="220" y2="284"/><line x1="280" y1="0" x2="280" y2="284"/>
    </g>
    <circle cx="380" cy="82" r="34" fill="#fde047" opacity="0.12"/>
    <line x1="380" y1="0" x2="380" y2="68" stroke="#475569" stroke-width="2"/>
    <rect x="372" y="68" width="16" height="22" rx="3" fill="#e0a84b" stroke="#0b1017" stroke-width="2"/>
    <circle cx="715" cy="78" r="36" fill="#a774e8" opacity="0.14"/>
    <line x1="715" y1="0" x2="715" y2="64" stroke="#475569" stroke-width="2"/>
    <rect x="707" y="64" width="16" height="22" rx="3" fill="#a774e8" stroke="#0b1017" stroke-width="2"/>
    <rect x="0" y="284" width="960" height="76" fill="#141824" stroke="#0b1017" stroke-width="3"/>
    <rect x="348" y="142" width="465" height="172" rx="8" fill="#24152e" stroke="#a774e8" stroke-width="2.5"/>
    <text x="580" y="132" text-anchor="middle" fill="#e0a84b" font-family="Cinzel,serif" font-size="11" font-weight="700">CONTRABAND CRATE (CLICK MERCHANDISE TO PREVIEW CARDS)</text>
  `;

  SceneEngine.render({ sceneId: 'black_market', title: 'THE RODENT BLACK MARKET', bgSvg, hotspots });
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
    id: 'moss_leave', x: 878, y: 215, label: '🚪 Move On', labelX: 874, labelY: 298, color: '#38bdf8',
    ttTitle: 'Leave Alcove', ttBody: 'Step back out into the corridors.',
    onClick: onLeave,
    svg: `<path d="M836 286 L836 160 Q878 118 920 160 L920 286 Z" fill="#080c12" stroke="#38bdf8" stroke-width="2.5"/><path d="M866 218 L894 218 M884 208 L894 218 L884 228" stroke="#38bdf8" stroke-width="3" fill="none"/>`
  });

  const sumpBg = roomTheme === 'sump'
    ? `<ellipse cx="480" cy="316" rx="290" ry="26" fill="#1e1433" stroke="#a774e8" stroke-width="2.5"/><path d="M290 316 Q380 302 480 316 Q580 330 670 316" stroke="#38bdf8" stroke-width="2.5" fill="none" opacity="0.55"/>`
    : `<ellipse cx="480" cy="318" rx="250" ry="18" fill="#38bdf8" opacity="0.1"/>`;

  const bgSvg = `
    <rect width="960" height="360" fill="${roomTheme === 'sump' ? '#0f0e1a' : '#0b141e'}"/>
    <g stroke="#1a293a" stroke-width="2">
      <line x1="0" y1="80" x2="960" y2="80"/><line x1="0" y1="145" x2="960" y2="145"/>
      <line x1="0" y1="215" x2="960" y2="215"/>
      <line x1="160" y1="80" x2="160" y2="145"/><line x1="420" y1="80" x2="420" y2="145"/><line x1="690" y1="80" x2="690" y2="145"/>
      <line x1="280" y1="145" x2="280" y2="215"/><line x1="560" y1="145" x2="560" y2="215"/>
    </g>
    <rect x="0" y="54" width="960" height="16" fill="#243447" stroke="#0b1017" stroke-width="2.5"/>
    <rect x="0" y="284" width="960" height="76" fill="#141e2b" stroke="#0b1017" stroke-width="3"/>
    ${sumpBg}
    <g transform="translate(110, 232) scale(0.95)">${stripSvgWrap(svgHero(state.hero.classId, state.hero.raceId, state.hero.equip))}</g>
    <rect x="358" y="328" width="244" height="22" rx="4" fill="rgba(14,20,29,0.88)" stroke="#38bdf8" stroke-width="1.2"/>
    <text x="480" y="343" text-anchor="middle" fill="#cef1ff" font-family="Inter,sans-serif" font-size="11" font-weight="700">CLICK WALL MOSS PATCHES • PICKS LEFT: ${picksLeft}</text>
  `;

  SceneEngine.render({ sceneId: roomTheme === 'sump' ? 'weeping_sump' : 'blue_alcove', title: roomTitle.toUpperCase(), bgSvg, hotspots });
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

  const bgSvg = `
    ${basePipeRoomBg(isCaught ? '#1c0f14' : '#0f1822', '#17202b')}
    <g transform="translate(${heroX}, ${heroY}) ${isCaught && trap.kind === 'grate' ? 'translate(0, 34)' : ''} scale(0.95)">
      ${stripSvgWrap(svgHero(state.hero.classId, state.hero.raceId, state.hero.equip))}
    </g>
    ${trapSvg}
  `;

  SceneEngine.render({
    sceneId: `trap_${trap.kind}`,
    title: isCaught ? `⚠ CAUGHT: ${trap.name.toUpperCase()}` : `👁 SPOTTED: ${trap.name.toUpperCase()}`,
    bgSvg, hotspots
  });
}

// 5. GENERIC INTERACTIVE ACTIVITY SCENE BUILDER
function renderActivityScene(sceneId, title, bgExtra, hotspots, showHero = true) {
  const heroMarkup = showHero
    ? `<g transform="translate(155, 224) scale(0.96)">${stripSvgWrap(svgHero(state.hero.classId, state.hero.raceId, state.hero.equip))}</g>`
    : '';
  const compMarkup = (showHero && state.activeCompanion && state.companions[state.activeCompanion]?.bonded)
    ? `<g transform="translate(245, 240) scale(0.75)">${stripSvgWrap(svgCompanion(state.activeCompanion))}</g>`
    : '';
  const bgSvg = `${basePipeRoomBg()}${bgExtra || ''}${heroMarkup}${compMarkup}`;
  SceneEngine.render({ sceneId, title: title.toUpperCase(), bgSvg, hotspots });
}
