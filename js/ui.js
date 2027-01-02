/* ============================================================================
   8. CHARACTER CREATION (4 CLASSES + 2-STEP PORTRAIT WIZARD), TRIAL & MONOLOGUE
   ============================================================================ */
function previewStats() {
  const cls = CLASSES[draft.classId === 'priest' ? 'true_priest' : draft.classId] || CLASSES.knight;
  const r = RACES[draft.raceId];
  const st = { str: 2, dex: 2, wis: 2, cha: 2 };
  Object.entries(cls.mods).forEach(([k, v]) => st[k] += v);
  Object.entries(r.mods).forEach(([k, v]) => st[k] += v);
  if (draft.raceId === 'human') st[draft.humanBonus] += 1;
  return st;
}

const TITLE_DIFF_META = {
  standard: {
    name: 'Easy', theme: 'easy', sat: 11, strikes: 3,
    flavor: 'Ample rations and forgiving campfires — explore the Vaults at a steady pace.'
  },
  hardcore: {
    name: 'Normal', theme: 'normal', sat: 9, strikes: 2,
    flavor: 'Hunger tightens faster, guards hit harder, and campfires mend lightly.'
  },
  ironman: {
    name: 'Hard', theme: 'hard', sat: 7, strikes: 1,
    flavor: 'Starvation bites early, afflictions linger, and a single fall ends your run forever.'
  }
};

function renderTitleDiffInfo(diffKey) {
  const box = document.getElementById('diff-desc-box');
  if (!box) return;
  const d = TITLE_DIFF_META[diffKey] || TITLE_DIFF_META.standard;
  const satPips = Array.from({ length: d.sat }, () => `<span class="td-sat-pip"></span>`).join('');
  const strikeSkulls = Array.from({ length: 3 }, (_, i) => `<span class="td-skull ${i < d.strikes ? 'live' : 'spent'}">☠</span>`).join('');
  box.className = `diff-desc-box theme-${d.theme}`;
  box.innerHTML = `
    <span class="ddb-inline-meters">
      <span class="td-sat-track" title="Starting Satiety">${satPips}</span>
      <span class="td-skull-row" title="Collapse Strikes">${strikeSkulls}</span>
    </span>
    <span class="ddb-flavor">${d.flavor}</span>
  `;
}

document.addEventListener('click', (e) => {
  const pill = e.target.closest('#diff-selector .diff-pill');
  if (pill && pill.dataset.diff) {
    renderTitleDiffInfo(pill.dataset.diff);
  }
});
document.addEventListener('DOMContentLoaded', () => {
  const active = document.querySelector('#diff-selector .diff-pill.selected');
  renderTitleDiffInfo(active?.dataset?.diff || selectedDiff || 'standard');
});

const CLASS_CARDS_UI = {
  knight: {
    icon: '⚔', name: 'Knight',
    tagline: 'Stalwart duelist who marks foes and wins allies fast.',
    mods: [{ text: '+2 Strength', pos: true }, { text: '−1 Wisdom', pos: false }],
    sig: { name: 'Challenge', desc: 'Mark one foe all fight for bonus Strength damage on every hit.' },
    pas: { name: 'Code of Honor', desc: 'Exiles and companions trust you faster (+1 starting Bond).' }
  },
  priest: {
    icon: '✝', name: 'Priest', note: 'Solitary Confession',
    tagline: 'Devout exile — chooses Mercy or Torment in solitary confinement.',
    mods: [{ text: '+2 Wisdom', pos: true }, { text: '−1 Dexterity', pos: false }],
    sig: { name: 'Heal / Torture', desc: 'Chosen in Solitary: mend wounds with Wisdom, or burn enemy Manergy.' },
    pas: { name: 'Mercy / Torment', desc: 'True Priest earns Spare blessings; Anti-Priest heals from Manergy Shatter.' }
  },
  rogue: {
    icon: '🥧', name: 'Rogue',
    tagline: 'Quick-handed kitchen burglar built for evasion and coin.',
    mods: [{ text: '+2 Dexterity', pos: true }, { text: '−1 Strength', pos: false }],
    sig: { name: 'Slice of Pie', desc: 'Strike any foe for Bleed damage and pickpocket 5 Scraps.' },
    pas: { name: 'Slippery Fingers', desc: 'Start fights with +1 Sidestep, +25% Scraps, and stealth shortcuts.' }
  },
  bard: {
    icon: '🐸', name: 'Bard',
    tagline: 'Shameless acoustics specialist who unnerves foes and reads crowds.',
    mods: [{ text: '+2 Charisma', pos: true }, { text: '−1 Strength', pos: false }],
    sig: { name: 'Sound of Frogs', desc: 'Drain Manergy from all foes (shattering past 0) and weaken attacks.' },
    pas: { name: 'Face Reader', desc: 'Read enemy intents earlier (+2 Charisma) and earn 10% shop discounts.' }
  }
};

const RACE_CARDS_UI = {
  human: {
    name: 'Human',
    tagline: 'Adaptable and stubborn — thrives on Vault moss and sheer grit.',
    mods: [{ text: '+1 Chosen Stat', pos: true }],
    combat: '+30% healing whenever you eat Moss.',
    explore: 'Grit — automatically pass 1 close stat check per Sanctuary visit.'
  },
  dwarf: {
    name: 'Dwarf',
    tagline: 'Dense-boned stoneworker built to weather blows and strip veins clean.',
    mods: [{ text: '+1 Strength', pos: true }, { text: '+1 Wisdom', pos: true }, { text: '−1 Charisma', pos: false }],
    combat: 'Take 15% less damage from every hit.',
    explore: 'Harvest 2× Moss and mine +1 bonus Raw Iron.'
  },
  elf: {
    name: 'Elf',
    tagline: 'Razor-eyed and light-footed — fragile, yet lethal on openings.',
    mods: [{ text: '+1 Dexterity', pos: true }, { text: '+1 Charisma', pos: true }, { text: '−15% Max HP', pos: false }],
    combat: 'Earned Spatial Crits deal 1.75× damage instead of 1.5×.',
    explore: 'Senses hidden ambush pathways before you step through.'
  },
  orc: {
    name: 'Orc',
    tagline: 'Towering brawler who grows deadlier when cornered.',
    mods: [{ text: '+1 Strength', pos: true }, { text: '+20% Max HP', pos: true }],
    combat: 'Surge below 35% HP (+6 Manergy & +30% damage for 2 turns).',
    explore: 'Unlocks Intimidation options in dungeon encounters.'
  }
};

function showCreate() {
  switchScreen('create');
  if (typeof ArtPreloader !== 'undefined') {
    ArtPreloader.preloadAllCreationAssets();
    ArtPreloader.preloadClassOpening(draft.classId);
    ArtPreloader.preloadHeroPoses(draft.classId === 'priest' ? 'true_priest' : draft.classId, draft.raceId);
  }
  if (typeof TitleMusic !== 'undefined' && typeof TitleMusic.onCreationView === 'function') TitleMusic.onCreationView();
  const st = previewStats();
  const pClsId = draft.classId === 'priest' ? 'true_priest' : draft.classId;
  const pCls = CLASSES[pClsId] || CLASSES.knight;
  const clsDisplayName = draft.classId === 'priest' ? 'Priest' : pCls.name;
  const eq = { mainHand: pCls.starterWeapon, offHand: pCls.starterOffhand };
  const step = draft.step === 'race' ? 'race' : 'class';
  const curClsUI = CLASS_CARDS_UI[draft.classId] || CLASS_CARDS_UI.knight;
  const curRaceUI = RACE_CARDS_UI[draft.raceId] || RACE_CARDS_UI.human;

  const statRowsHtml = ['str','dex','wis','cha'].map(k => {
    const val = st[k];
    const pct = Math.min(100, Math.round((val / 6) * 100));
    return `
      <div class="stat-row" data-tt-title="${STAT_META[k].name}" data-tt-body="${STAT_META[k].desc}">
        <span class="stat-name-lbl">${statIcon(k, 14)} ${STAT_META[k].name}</span>
        <div class="stat-bar stat-bar-pips"><div style="width:${pct}%;"></div></div>
        <strong class="stat-val-num">${val}</strong>
      </div>`;
  }).join('');

  const formatModsInline = (mods) => mods.map(m => `<span class="mod-txt ${m.pos ? 'pos' : 'neg'}">${m.text}</span>`).join('<span class="mod-sep">·</span>');

  // Detail inspector renders the labels ONCE cleanly (never repeated 10 times across cards!)
  const detailInspectorHtml = step === 'class' ? `
    <div class="cc-detail-section">
      <div class="cc-detail-item">
        <div class="cc-detail-eyebrow">Signature — <span>${curClsUI.sig.name}</span></div>
        <p>${curClsUI.sig.desc}</p>
      </div>
      <div class="cc-detail-item">
        <div class="cc-detail-eyebrow">Passive — <span>${curClsUI.pas.name}</span></div>
        <p>${curClsUI.pas.desc}</p>
      </div>
    </div>
  ` : `
    <div class="cc-detail-section">
      <div class="cc-detail-item">
        <div class="cc-detail-eyebrow">In Combat</div>
        <p>${curRaceUI.combat}</p>
      </div>
      <div class="cc-detail-item">
        <div class="cc-detail-eyebrow">In the Vaults</div>
        <p>${curRaceUI.explore}</p>
      </div>
    </div>
  `;

  // Clean restrained selector rows — zero nested inner boxes, zero repeated badges!
  const rightListHtml = step === 'class'
    ? `
      <div class="cc-step-heading">
        <h3 class="display">Choose Your Class</h3>
        <span>Select an archetype to inspect its abilities and starting stats.</span>
      </div>
      <div class="cc-choice-list">
        ${['knight', 'priest', 'rogue', 'bard'].map(cid => {
          const c = CLASS_CARDS_UI[cid];
          return `
            <button type="button" class="cc-choice-row ${draft.classId === cid ? 'selected' : ''}" onclick="setDraft('classId','${cid}')">
              <div class="ccr-left">
                <div class="ccr-title"><span class="ccr-ico">${c.icon}</span> ${c.name}${c.note ? ` <em class="ccr-note">· ${c.note}</em>` : ''}</div>
                <div class="ccr-tag">${c.tagline}</div>
              </div>
              <div class="ccr-mods">${formatModsInline(c.mods)}</div>
            </button>`;
        }).join('')}
      </div>
    `
    : `
      <div class="cc-step-heading">
        <h3 class="display">Choose Your Race</h3>
        <span>Every lineage brings a distinct edge in combat and while exploring.</span>
      </div>
      <div class="cc-choice-list">
        ${['human', 'dwarf', 'elf', 'orc'].map(rid => {
          const r = RACE_CARDS_UI[rid];
          return `
            <button type="button" class="cc-choice-row ${draft.raceId === rid ? 'selected' : ''}" onclick="setDraft('raceId','${rid}')">
              <div class="ccr-left">
                <div class="ccr-title">${r.name}</div>
                <div class="ccr-tag">${r.tagline}</div>
              </div>
              <div class="ccr-mods">${formatModsInline(r.mods)}</div>
            </button>`;
        }).join('')}
      </div>
      ${draft.raceId === 'human' ? `
        <div class="human-bonus-strip">
          <span class="hbs-lbl">Human Bonus (+1):</span>
          <div class="hbs-btns">
            ${['str','dex','wis','cha'].map(s => `<button type="button" class="btn btn-sm ${draft.humanBonus===s?'btn-gold':''}" onclick="setDraft('humanBonus','${s}')">${statIcon(s, 13)} ${STAT_META[s].name}</button>`).join('')}
          </div>
        </div>
      ` : ''}
    `;

  document.getElementById('create-content').innerHTML = `
    <div class="cc-top-bar">
      <div class="cc-stepper">
        <button type="button" class="cc-step-pill ${step === 'class' ? 'active' : 'done'}" onclick="setDraftStep('class')">1. Class</button>
        <span class="cc-step-arrow">›</span>
        <button type="button" class="cc-step-pill ${step === 'race' ? 'active' : ''}" onclick="setDraftStep('race')">2. Race</button>
        <span class="cc-step-arrow">›</span>
        <span class="cc-step-pill muted">3. Backstory</span>
      </div>
      <button class="btn btn-sm" onclick="switchScreen('title')">&larr; Title</button>
    </div>

    <div class="create-grid cc-master-detail">
      <div class="preview-card cc-preview-clean">
        <div class="preview-svg">${svgHero(pClsId, draft.raceId, eq)}</div>
        <div class="preview-stats-col">
          <div class="display preview-title">${RACES[draft.raceId].name} ${clsDisplayName}</div>
          ${statRowsHtml}
        </div>
        ${detailInspectorHtml}
      </div>

      <div class="cc-right-pane">
        ${rightListHtml}
      </div>
    </div>

    <div class="create-footer">
      <div class="create-summary-pill">
        ${step === 'race'
          ? `<button type="button" class="btn btn-sm" onclick="setDraftStep('class')">&larr; Change Class (${clsDisplayName})</button>`
          : `Selected: <strong>${clsDisplayName}</strong>`}
      </div>
      <div style="display:flex; gap:8px;">
        ${step === 'class'
          ? `<button type="button" class="btn btn-gold" style="font-size:13.5px; padding:7px 18px;" onclick="setDraftStep('race')">Next: Choose Race &rarr;</button>`
          : `<button type="button" class="btn btn-gold" style="font-size:13.5px; padding:7px 18px;" onclick="nextCreate()">View Backstory &rarr;</button>`}
      </div>
    </div>
  `;
}
window.setDraft = (k, v) => { AudioEngine.sfx.click(); draft[k] = v; showCreate(); };
window.setDraftStep = (s) => { AudioEngine.sfx.click(); draft.step = s; showCreate(); };
window.nextCreate = () => { AudioEngine.sfx.click(); showPrologue(draft.classId, 0); };

window.showPriestFork = () => {
  AudioEngine.sfx.click();
  document.getElementById('create-content').innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
      <h2 class="display" style="color:var(--violet); font-size:17px;">Solitary Confinement: The Confession</h2>
      <button class="btn btn-sm" onclick="showPrologue('priest', 1)">&larr; Back to Confinement</button>
    </div>
    <p>The cell door swings open and daylight floods in. After everything you endured in the dark, what settles in your heart?</p>
    <div class="opt-grid-2">
      <div class="opt-card struct-card" onclick="showPrologue('true_priest', 2)">
        <div class="sc-head"><h4>"I'm thankful it's all over." <span class="sc-subbadge">True Priest</span></h4></div>
        <div class="sc-band sig"><span class="sc-tag">SIGNATURE</span><div class="sc-copy"><strong>✚ Heal</strong> — ${CLASSES.true_priest.abilityList[0].desc}</div></div>
        <div class="sc-band pas"><span class="sc-tag">PASSIVE</span><div class="sc-copy"><strong>🕊 Mercy's Grace</strong> — ${CLASSES.true_priest.abilityList[1].desc}</div></div>
      </div>
      <div class="opt-card struct-card" onclick="showPrologue('anti_priest', 2)">
        <div class="sc-head"><h4>"I'm thankful God forgave my sins." <span class="sc-subbadge">Anti-Priest</span></h4></div>
        <div class="sc-band sig"><span class="sc-tag">SIGNATURE</span><div class="sc-copy"><strong>🔥 Torture</strong> — ${CLASSES.anti_priest.abilityList[0].desc}</div></div>
        <div class="sc-band pas"><span class="sc-tag">PASSIVE</span><div class="sc-copy"><strong>💥 Zealot's Torment</strong> — ${CLASSES.anti_priest.abilityList[1].desc}</div></div>
      </div>
    </div>
  `;
};

window.showPrologue = (classKey, frameIdx = 0) => {
  AudioEngine.sfx.click();
  const isPreForkPriest = classKey === 'priest';
  const isPostForkPriest = classKey === 'true_priest' || classKey === 'anti_priest';
  if (!isPreForkPriest) draft.finalClassId = classKey;

  const frames = (typeof PROLOGUE_FRAMES !== 'undefined' && PROLOGUE_FRAMES[classKey]) ? PROLOGUE_FRAMES[classKey] : null;
  if (!frames) { showTrial(isPreForkPriest ? 'true_priest' : classKey); return; }

  if (isPreForkPriest && frameIdx >= frames.length) { showPriestFork(); return; }
  if (!isPreForkPriest && frameIdx >= frames.length) { showTrial(classKey); return; }
  if (isPostForkPriest && frameIdx < 2) { showPrologue('priest', frameIdx); return; }

  const f = frames[frameIdx];
  if (!f) { showTrial(classKey); return; }
  const displayName = isPreForkPriest ? 'Priest' : (CLASSES[classKey]?.name || classKey);
  const isLast = !isPreForkPriest && frameIdx >= frames.length - 1;

  const skipBtn = isPreForkPriest
    ? `<button class="btn btn-sm" onclick="showPriestFork()">Skip to Confession &raquo;</button>`
    : `<button class="btn btn-sm" onclick="showTrial('${classKey}')">Skip to Court &raquo;</button>`;

  const backAction = isPostForkPriest
    ? `showPriestFork()`
    : (frameIdx > 0 ? `showPrologue('${classKey}', ${frameIdx - 1})` : `showCreate()`);
  const backLabel = isPostForkPriest
    ? '&larr; Confession'
    : (frameIdx > 0 ? '&larr; Back' : '&larr; Creation');

  const nextAction = isPreForkPriest && frameIdx === 1
    ? `showPriestFork()`
    : (isLast ? `showTrial('${classKey}')` : `showPrologue('${classKey}', ${frameIdx + 1})`);
  const nextLabel = isPreForkPriest && frameIdx === 1
    ? 'Face Your Confession &rarr;'
    : (isLast ? 'Enter the Royal Court &rarr;' : 'Next &rarr;');

  const dotsHtml = [0, 1, 2].map(i => {
    const canJump = isPreForkPriest ? i < 2 : true;
    const jumpFn = isPreForkPriest
      ? (i < 2 ? `showPrologue('priest', ${i})` : `showPriestFork()`)
      : `showPrologue('${classKey}', ${i})`;
    return `<button class="p-dot ${i === frameIdx ? 'active' : ''}" onclick="${jumpFn}" title="${canJump ? `Frame ${i + 1}` : 'The Confession'}"></button>`;
  }).join('');

  const artKey = `${classKey}_${frameIdx + 1}`;
  if (typeof ArtPreloader !== 'undefined') ArtPreloader.preloadClassOpening(classKey);
  const useWebp = (typeof ENABLE_BG_ART !== 'undefined' && ENABLE_BG_ART);

  document.getElementById('create-content').innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
      <h2 class="display" style="color:var(--gold); font-size:16px;">${displayName} Backstory — ${f.title}</h2>
      ${skipBtn}
    </div>
    <div class="prologue-card">
      <div class="prologue-art">
        <div class="prologue-svg-fb"${useWebp ? ' style="display:none"' : ''}>${f.svg}</div>
        ${useWebp ? `<img class="prologue-png-overlay art-fade ${(typeof ArtPreloader !== 'undefined' && ArtPreloader.isReady(`assets/art/prologue/${artKey}.webp`)) ? 'is-ready' : ''}" src="${typeof ArtPreloader !== 'undefined' ? ArtPreloader.url(`assets/art/prologue/${artKey}.webp`) : `assets/art/prologue/${artKey}.webp`}" decoding="async" fetchpriority="high" alt="" onload="this.classList.add('is-ready')" onerror="this.previousElementSibling?.setAttribute('style',''); this.remove()">` : ''}
      </div>
      <div class="prologue-caption">${f.caption}</div>
    </div>
    <div class="prologue-footer">
      <div class="prologue-dots">${dotsHtml}</div>
      <div style="display:flex; gap:8px;">
        <button class="btn btn-sm" onclick="${backAction}">${backLabel}</button>
        <button class="btn btn-gold" onclick="${nextAction}">${nextLabel}</button>
      </div>
    </div>
  `;
};

window.showTrial = (finalClassId) => {
  AudioEngine.sfx.click(); AudioEngine.startMusic('court');
  if (typeof ArtPreloader !== 'undefined') ArtPreloader.preloadNow(['assets/art/scenes/drop_zone.webp', 'assets/art/districts/sluices.webp', 'assets/art/enemies/crawler.webp']);
  draft.finalClassId = finalClassId;
  const cls = CLASSES[finalClassId], race = RACES[draft.raceId];
  const eq = { mainHand: cls.starterWeapon, offHand: cls.starterOffhand };
  const useCourtArt = (typeof ENABLE_BG_ART !== 'undefined' && ENABLE_BG_ART);
  const stripQ = (s) => String(s || '').replace(/^"+|"+$/g, '').trim();

  document.getElementById('create-content').innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
      <h2 class="display" style="color:var(--gold); font-size:17px;">The Court of His Round Highness</h2>
      <button class="btn btn-sm" onclick="showCreate()">&larr; Detainee</button>
    </div>
    <div class="trial-stage">
      <svg viewBox="0 0 800 325" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        <defs>
          <clipPath id="court-chute-clip">
            <rect x="0" y="0" width="800" height="288"/>
          </clipPath>
        </defs>
        <g class="svg-fb"${useCourtArt ? ' style="display:none"' : ''}>
          <rect x="0" y="0" width="800" height="325" fill="#151b26"/>
          <rect x="0" y="240" width="800" height="85" fill="#26201c"/>
          <rect x="530" y="60" width="160" height="180" rx="5" fill="#3b2226" stroke="#0b1017" stroke-width="3"/>
          <ellipse cx="610" cy="182" rx="68" ry="56" fill="#9e2a2b" stroke="#0b1017" stroke-width="3"/>
          <circle cx="610" cy="112" r="26" fill="#e0b494" stroke="#0b1017" stroke-width="3"/>
          <polygon points="588,92 594,74 604,84 610,70 616,84 626,74 632,92" fill="#e0a84b" stroke="#0b1017" stroke-width="2"/>
          <g id="chute-lever" transform="rotate(-25 465 240)">
            <line x1="465" y1="240" x2="465" y2="175" stroke="#64748b" stroke-width="6" stroke-linecap="round"/>
            <circle cx="465" cy="170" r="11" fill="#dc4c4c" stroke="#0b1017" stroke-width="2.5"/>
          </g>
          <rect id="trapdoor" x="180" y="240" width="130" height="11" fill="#e0a84b" stroke="#0b1017" stroke-width="2.5"/>
        </g>
        ${useCourtArt ? `<image href="${typeof ArtPreloader !== 'undefined' ? ArtPreloader.url('assets/art/scenes/court.webp') : 'assets/art/scenes/court.webp'}" x="0" y="0" width="800" height="325" preserveAspectRatio="xMidYMid slice" onerror="this.closest('svg')?.querySelector('.svg-fb')?.setAttribute('style',''); this.remove()"/>` : ''}
        <polygon id="court-pit-open" points="198,255 276,255 262,292 174,292" fill="#05080f" stroke="#5e4414" stroke-width="2" opacity="0"/>
        <ellipse id="court-hero-shadow" cx="232" cy="274" rx="36" ry="7.5" fill="rgba(4,7,12,0.72)"/>
        <g clip-path="url(#court-chute-clip)">
          <g id="trial-hero" transform="translate(232, 206) scale(1.30)">${svgHero(finalClassId, draft.raceId, eq).replace('<svg','<g').replace('</svg>','</g>')}</g>
        </g>
      </svg>
    </div>
    <div class="speech-box court-speech">
      <strong style="color:var(--gold);">The Fat Monarch:</strong>
      "${stripQ(cls.trialLine)} <span style="color:#f5bdbd;">${stripQ(race.kicker)}</span>"
    </div>
    <div style="text-align:right;"><button class="btn btn-gold" id="btn-drop" style="font-size:14.5px; padding:8px 20px;" onclick="dropIntoVault()">⬇ Face Judgement</button></div>
  `;
};

window.dropIntoVault = () => {
  const b = document.getElementById('btn-drop'); if (b) b.disabled = true;
  AudioEngine.ensure(); AudioEngine.sfx.thud();
  document.getElementById('chute-lever')?.setAttribute('transform', 'rotate(35 465 240)');
  document.getElementById('trapdoor')?.setAttribute('transform', 'rotate(78 180 245)');
  const pit = document.getElementById('court-pit-open');
  if (pit) pit.setAttribute('opacity', '0.96');
  const sh = document.getElementById('court-hero-shadow');
  if (sh) sh.setAttribute('opacity', '0');
  setTimeout(() => {
    AudioEngine.sfx.whoosh();
    let y = 206, rot = 0; const h = document.getElementById('trial-hero');
    const iv = setInterval(() => {
      y += 14; rot += 18;
      if (h) h.setAttribute('transform', `translate(232, ${y}) scale(1.30) rotate(${rot})`);
      if (y > 350) { clearInterval(iv); startNewRun(); }
    }, 28);
  }, 240);
};

function startNewRun() {
  if (typeof ArtPreloader !== 'undefined') ArtPreloader.preloadHeroPoses(draft.finalClassId || draft.classId, draft.raceId);
  const cls = CLASSES[draft.finalClassId], race = RACES[draft.raceId];
  const baseStats = { str: 2, dex: 2, wis: 2, cha: 2 };
  Object.entries(cls.mods).forEach(([k, v]) => baseStats[k] += v);
  Object.entries(race.mods).forEach(([k, v]) => baseStats[k] += v);
  if (race.id === 'human') baseStats[draft.humanBonus] += 1;

  let maxHp = 24;
  if (race.id === 'elf') maxHp = Math.round(maxHp * 0.85);
  if (race.id === 'orc') maxHp = Math.round(maxHp * 1.2);

  state = {
    difficulty: selectedDiff,
    chapter: 1,
    maxStrikes: (DIFFICULTY_CONFIG[selectedDiff] || DIFFICULTY_CONFIG.standard).maxStrikes,
    strikes: 0, satiety: (DIFFICULTY_CONFIG[selectedDiff] || DIFFICULTY_CONFIG.standard).baseMaxSat, slowHunger: 0, trueSight: 0, hallucinate: 0,
    leads: 0, discoveredLeads: [], scraps: 15, stashedScraps: 0,
    mossBag: { blue: 2, sludge: 0, gorge: 0, neon: 0, rot: 0 },
    knownMosses: ['blue'],
    hero: {
      classId: cls.id, raceId: race.id, level: 1, xp: 0,
      hp: maxHp, maxHp, mn: 16, maxMn: 16, baseStats, perks: [],
      equip: { head: null, body: null, pants: null, boots: null, ring1: null, ring2: null, amulet: null, mainHand: cls.starterWeapon, offHand: cls.starterOffhand, belt: 'holy_grease' }
    },
    inventory: ['stale_hardtack', 'pocket_sand'],
    vialCharges: { holy_grease: 1 },
    humanGrit: race.id === 'human',
    companions: {
      ted: { bond: cls.id === 'knight' ? 1 : 0, bonded: false, gear: null, romanced: false, arcStage: 0 },
      gregory: { bond: cls.id === 'knight' ? 1 : 0, bonded: false, gear: null, romanced: false, arcStage: 0 }
    },
    activeCompanion: null, flags: {},
    recentEvents: [], eventVisits: {}, enemyEncounters: {},
    chapter: 1,
    materials: { raw_iron: 0, sun_brass: 0, singing_stone: 0, crawler_chitin: 0, spitter_bile: 0, ogre_tallow: 0 },
    dilemmas: {},
    seenReactions: [],
    reflections: [],
    classTier: 1,
    advancedClass: null,
    tutorialDone: false,
    afflictions: [],
    sparedCount: 0, shatterKills: 0,
    currentDistrict: 'sluices', districtSteps: 0, roomsSinceCamp: 0, lastRoomHadTrap: false,
    secretsFound: [], campSharpFights: 0,
    unlockedDistricts: ['sluices'], activeChain: null, chainData: {}, telemetry: { sparedUnits: [], challengedCount: 0, stolenCount: 0, cellPatrolWon: false }, forgeUpgrades: {}, seenTerrainTutorials: [],
    quests: [{ id: 'main', kind: 'main', title: 'Main: Cross The Iron Sluice-Gate to Cellblocks', desc: 'Old Mags says Brother Gregory marched into The Old Cellblocks with a brass seal and a pickle barrel. Look for the Iron Sluice-Gate signpost in Kitchen Sluices to cross the border!', done: false }],
    understanding: 'I was dropped down the Fat Monarch\'s chute into a damp, glowing pit. I have no idea how deep this goes.',
    inSanctuary: false, currentPathways: [], combat: null
  };
  saveCampaign(true);
  switchScreen('game');
  renderStageBg();
  AudioEngine.sfx.moss();
  AudioEngine.startMusic('explore');
  updateHUD();
  showOpeningDropZone();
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
   12. UNIFIED LOADOUT & DECK DRAWER (LIGHT DUAL-WIELD + RING SWAPS + CLEAN JEWELRY)
   ============================================================================ */
let dragData = null;
let selectedGear = null; // { src: 'bag'|'slot'|'bare'|'compGear', idx?, slot?, id?, previewSlot? }
let deckExpanded = false;
let bagSlotFilter = null;

function itemSlotLabel(it) {
  if (!it) return '';
  if (isRingItem(it)) return 'Ring';
  if (it.twoHanded) return '2-Handed';
  if (it.light) return 'Light Weapon (Main / Off)';
  return SLOT_LABELS[it.slot] || it.slot;
}

function itemTT(id) {
  const it = ITEMS[id]; if (!it) return '';
  const reqStr = it.req ? ` • Req: ${Object.entries(it.req).map(([k, v]) => `${k.toUpperCase()} ${v}`).join(', ')}` : '';
  const statStr = formatBonusesShort(it.bonuses);
  const cardStr = it.cards?.length ? `Cards (${it.cards.length}): ${it.cards.map(c => c.name).join(', ')}` : '';
  const isFunctionalDesc = !!(it.synergy || it.slot === 'belt' || it.slot === 'consumable' || it.slot === 'compGear');
  const bodyParts = [];
  if (statStr) bodyParts.push(statStr);
  if (isFunctionalDesc && it.desc) bodyParts.push(it.synergy ? `★ ${it.desc}` : it.desc);
  if (cardStr) bodyParts.push(cardStr);
  const body = bodyParts.join(' • ') || it.desc || '';
  const flv = (!isFunctionalDesc && it.desc) ? it.desc : '';
  return `data-tt-title="${it.name}${it.twoHanded ? ' (2H)' : (it.light ? ' (Light)' : '')}" data-tt-sub="${it.rarity.toUpperCase()} • ${itemSlotLabel(it)}${reqStr}" data-tt-body="${body}"${flv ? ` data-tt-flv="${flv}"` : ''}`;
}

function renderCardPips(it) {
  if (!it) return '';
  if (it.cards?.length) {
    return `<div class="tile-pips">${it.cards.map(c => `<span class="pip-dot pip-${c.bar}" title="${c.name}"></span>`).join('')}</div>`;
  }
  if (it.synergy) {
    return `<span class="tile-passive-star" title="Unique Passive Ability">★</span>`;
  }
  return '';
}

function renderMiniDeckCard(c, opts = {}) {
  const stateCls = opts.stateClass || '';
  const tagHtml = opts.tagHtml || '';
  const clickable = opts.clickable !== false;
  const srcLabel = c.sourceName || (c.isBare ? 'Bare' : '');
  const srcTitle = c.isBare
    ? `Empty ${SLOT_LABELS[c.sourceSlot] || c.sourceSlot} Slot — Click to filter Bag`
    : `${SLOT_LABELS[c.sourceSlot] || c.sourceSlot}: ${srcLabel}${clickable ? ' — Click to filter Bag' : ''}`;

  const footer = clickable
    ? `<button class="mdc-source ${c.isBare ? 'bare' : ''}" onclick="setBagFilter('${c.sourceSlot}')" title="${srcTitle}">${slotBadgeIcon(c.sourceSlot, 13)}<span>${srcLabel}</span></button>`
    : `<div class="mdc-source static ${c.isBare ? 'bare' : ''}" title="${srcTitle}">${slotBadgeIcon(c.sourceSlot, 13)}<span>${srcLabel}</span></div>`;

  return `
    <div class="mini-deck-card ${c.isBare ? 'is-bare' : ''} ${stateCls}">
      ${tagHtml}
      <div class="mdc-top bar-${c.bar}">
        <span>⚡ ${c.ap} AP</span>
        <span>${c.scope}</span>
      </div>
      <div class="mdc-body">
        <div class="mdc-title">${c.name}</div>
        <div class="mdc-desc">${c.desc}</div>
      </div>
      ${footer}
    </div>
  `;
}

function getSelectionDiffContext() {
  if (!selectedGear) return { selectedUids: new Set(), removedUids: new Set(), addedCards: [], diff: null };
  const selectedUids = new Set();
  const removedUids = new Set();
  let addedCards = [];
  let diff = null;

  if (selectedGear.src === 'bag' && selectedGear.id) {
    const it = ITEMS[selectedGear.id];
    const forced = (it?.light && selectedGear.previewSlot) ? selectedGear.previewSlot : null;
    diff = getEquipCardDiff(selectedGear.id, forced);
    if (diff) {
      diff.replaces.forEach(c => { selectedUids.add(c.uid); removedUids.add(c.uid); });
      addedCards = diff.adds;
    }
  } else if ((selectedGear.src === 'slot' || selectedGear.src === 'bare') && selectedGear.slot) {
    getSlotCards(selectedGear.slot).forEach(c => selectedUids.add(c.uid));
  } else if (selectedGear.src === 'compGear') {
    selectedUids.add('comp_0');
  }
  return { selectedUids, removedUids, addedCards, diff };
}

function renderDeckSummaryStrip(deck) {
  const sum = getDeckSummary(deck);
  return `
    <div class="loadout-deck-strip">
      <div class="lds-stats">
        <strong class="display" style="color:var(--gold); font-size:12px;">LIVE DECK: ${sum.count} CARDS</strong>
        <span class="pill">⚡ Avg ${sum.avgAp} AP</span>
        <span class="pill" style="border-color:var(--crimson);">⚔ ${sum.melee + sum.ranged}</span>
        <span class="pill" style="border-color:var(--steel);">🛡 ${sum.defense}</span>
        <span class="pill" style="border-color:var(--violet);">🌀 ${sum.aoe}</span>
        ${sum.bare > 0 ? `<span class="pill" style="border-color:var(--muted); color:var(--muted);">⚠ ${sum.bare} Bare</span>` : `<span class="pill" style="border-color:var(--emerald); color:#bff2d2;">✓ Full Gear</span>`}
      </div>
      <button class="btn btn-sm ${deckExpanded ? 'btn-gold' : 'btn-moss'}" onclick="toggleLoadoutDeck()">
        ${deckExpanded ? '▲ Hide Full Deck' : '🃏 Expand Full Deck'}
      </button>
    </div>
  `;
}

function renderExpandedDeckPanel(deck, selCtx) {
  if (!deckExpanded) return '';
  const hasSwapPreview = selCtx.removedUids.size > 0 || selCtx.addedCards.length > 0;
  const subtitle = hasSwapPreview
    ? `SWAP PREVIEW ACTIVE: <span style="color:#f87171;">RED = REMOVED</span> • <span style="color:#4ade80;">GREEN = ADDED</span>`
    : `CLICK ANY CARD'S SLOT ICON TO FILTER YOUR BAG`;

  const deckCardsHtml = deck.map(c => {
    const isRemoved = selCtx.removedUids.has(c.uid);
    const isHighlighted = !isRemoved && selCtx.selectedUids.has(c.uid);
    const isFilt = !isRemoved && !isHighlighted && bagSlotFilter === c.sourceSlot;
    let stateClass = '';
    let tagHtml = '';
    if (isRemoved) {
      stateClass = 'diff-removed';
      tagHtml = `<span class="mdc-diff-tag rem">− REMOVED</span>`;
    } else if (isHighlighted) {
      stateClass = 'diff-selected';
      tagHtml = `<span class="mdc-diff-tag sel">★ EQUIPPED</span>`;
    } else if (isFilt) {
      stateClass = 'is-filtered';
    }
    return renderMiniDeckCard(c, { stateClass, tagHtml });
  }).join('');

  const incomingHtml = selCtx.addedCards.map(c =>
    renderMiniDeckCard(c, {
      stateClass: 'diff-added',
      tagHtml: `<span class="mdc-diff-tag add">+ ADDED</span>`,
      clickable: false
    })
  ).join('');

  return `
    <div class="expanded-deck-panel">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px; flex-wrap:wrap;">
        <span class="display" style="font-size:11px; color:var(--moss);">${subtitle}</span>
        ${bagSlotFilter ? `<button class="btn btn-sm btn-gold" onclick="setBagFilter(null)">✕ Clear Filter (${SLOT_LABELS[bagSlotFilter] || bagSlotFilter})</button>` : ''}
      </div>
      <div class="loadout-deck-grid">
        ${deckCardsHtml}
        ${incomingHtml}
      </div>
    </div>
  `;
}

function canSwapHandsForSlot(slot) {
  const other = slot === 'mainHand' ? 'offHand' : 'mainHand';
  const curId = state.hero.equip[slot];
  const othId = state.hero.equip[other];
  if (!curId || !canFitInSlot(curId, other)) return false;
  if (othId && !canFitInSlot(othId, slot)) return false;
  return true;
}

function renderBelowPouchPreview(selCtx) {
  if (!selectedGear) {
    return `
      <div class="pouch-preview-panel empty">
        <div class="display" style="font-size:11px; color:var(--muted); margin-bottom:3px;">ITEM CARDS & DECK SWAP PREVIEW</div>
        <div style="font-size:12px; color:var(--muted);">Click any item in your <strong>Bag</strong> or any <strong>Equipped / Bare Slot</strong> to view its cards or abilities here. Drag between Ring 1/2 or Light weapon hands to swap slots.</div>
      </div>
    `;
  }

  if (selectedGear.src === 'bare') {
    const sl = selectedGear.slot;
    const bareCards = getSlotCards(sl);
    return `
      <div class="pouch-preview-panel">
        <div class="ppp-head">
          <div style="display:flex; align-items:center; gap:7px;">
            <span class="ppp-slot-pill">${slotBadgeIcon(sl, 15)} ${SLOT_LABELS[sl] || sl} (Empty)</span>
            <span style="font-size:11.5px; color:var(--amber);">Currently using Bare card(s)</span>
          </div>
          <button class="btn btn-sm" onclick="clearGearSel()">✕</button>
        </div>
        <div class="ppp-card-grid">
          ${bareCards.map(c => renderMiniDeckCard(c, { stateClass: 'diff-selected', clickable: false })).join('')}
        </div>
      </div>
    `;
  }

  const it = ITEMS[selectedGear.id];
  if (!it) return '';
  const req = it.req ? Object.entries(it.req).map(([k, v]) => `${k.toUpperCase()} ${v}`).join(', ') : 'None';
  const chk = canEquip(selectedGear.id);
  const bonusesTxt = formatBonusesShort(it.bonuses);

  let actionBtns = '';
  if (selectedGear.src === 'bag') {
    if (it.slot === 'consumable') {
      actionBtns = `<span class="pill" style="border-color:var(--amber); color:var(--amber);">Combat Belt</span>`;
    } else if (!chk.ok) {
      actionBtns = `<button class="btn btn-sm" disabled>Requires ${chk.reason}</button>`;
    } else if (it.light) {
      const pSlot = selectedGear.previewSlot || it.slot;
      actionBtns = `
        <button class="btn btn-sm ${pSlot === 'mainHand' ? 'btn-moss' : ''}" onclick="tryEquip(${selectedGear.idx},'mainHand')">✓ Main</button>
        <button class="btn btn-sm ${pSlot === 'offHand' ? 'btn-moss' : ''}" onclick="tryEquip(${selectedGear.idx},'offHand')">✓ Off-Hand</button>
      `;
    } else if (isRingItem(it) && state.hero.equip.ring1 && state.hero.equip.ring2) {
      actionBtns = `
        <button class="btn btn-sm btn-moss" onclick="tryEquip(${selectedGear.idx},'ring1')">✓ Ring 1</button>
        <button class="btn btn-sm btn-moss" onclick="tryEquip(${selectedGear.idx},'ring2')">✓ Ring 2</button>
      `;
    } else {
      actionBtns = `<button class="btn btn-sm btn-moss" onclick="tryEquip(${selectedGear.idx})">✓ Equip${it.twoHanded ? ' (2H)' : ''}</button>`;
    }
  } else if (selectedGear.src === 'slot') {
    let swapBtn = '';
    if (selectedGear.slot === 'ring1' || selectedGear.slot === 'ring2') {
      swapBtn = `<button class="btn btn-sm btn-moss" onclick="swapEquippedSlots('ring1','ring2')">⇄ Swap Finger</button>`;
    } else if ((selectedGear.slot === 'mainHand' || selectedGear.slot === 'offHand') && canSwapHandsForSlot(selectedGear.slot)) {
      swapBtn = `<button class="btn btn-sm btn-moss" onclick="swapEquippedSlots('mainHand','offHand')">⇄ Swap Hand</button>`;
    }
    actionBtns = `${swapBtn}<button class="btn btn-sm btn-gold" onclick="unequipSlot('${selectedGear.slot}')">↩ Unequip</button>`;
  } else if (selectedGear.src === 'compGear') {
    actionBtns = `<button class="btn btn-sm btn-gold" onclick="unequipCompGear()">↩ Unequip</button>`;
  }

  let bodyHtml = '';
  if (selectedGear.src === 'bag' && selCtx.diff) {
    const d = selCtx.diff;
    const handToggle = it.light ? `
      <div style="display:flex; align-items:center; gap:6px; margin-bottom:6px; font-size:11px; color:var(--muted);">
        <span>Preview swap for:</span>
        <button class="btn btn-sm ${(selectedGear.previewSlot || it.slot) === 'mainHand' ? 'btn-gold' : ''}" onclick="setPreviewHand('mainHand')">Main Hand</button>
        <button class="btn btn-sm ${(selectedGear.previewSlot || it.slot) === 'offHand' ? 'btn-gold' : ''}" onclick="setPreviewHand('offHand')">Off-Hand</button>
      </div>
    ` : '';
    bodyHtml = `
      ${handToggle}
      ${d.note ? `<div class="diff-note" style="margin-bottom:6px;">⚠ ${d.note}</div>` : ''}
      <div class="ppp-diff-section">
        <div class="ppp-subhead add">+ ADDS TO DECK (${d.adds.length})</div>
        <div class="ppp-card-grid">
          ${d.adds.map(c => renderMiniDeckCard(c, { stateClass: 'diff-added', tagHtml: '<span class="mdc-diff-tag add">+ NEW</span>', clickable: false })).join('')}
        </div>
      </div>
      ${d.replaces.length ? `
        <div class="ppp-diff-section" style="margin-top:8px;">
          <div class="ppp-subhead rem">− REPLACES IN DECK (${d.replaces.length})</div>
          <div class="ppp-card-grid">
            ${d.replaces.map(c => renderMiniDeckCard(c, { stateClass: 'diff-removed', tagHtml: '<span class="mdc-diff-tag rem">− OUT</span>', clickable: false })).join('')}
          </div>
        </div>
      ` : ''}
    `;
  } else if ((selectedGear.src === 'slot' || selectedGear.src === 'compGear') && (it.cards?.length || selectedGear.src === 'compGear')) {
    const cards = selectedGear.src === 'slot'
      ? getSlotCards(selectedGear.slot)
      : (COMPANIONS[it.forComp]?.upgradedCard ? [{ ...COMPANIONS[it.forComp].upgradedCard, sourceSlot: 'compGear', sourceName: COMPANIONS[it.forComp].name, isBare: false }] : []);
    bodyHtml = `
      <div class="ppp-subhead sel">★ ACTIVE IN YOUR DECK (${cards.length})</div>
      <div class="ppp-card-grid">
        ${cards.map(c => renderMiniDeckCard(c, { stateClass: 'diff-selected', clickable: false })).join('')}
      </div>
    `;
  } else if (isRingItem(it) || it.slot === 'amulet') {
    bodyHtml = `
      <div class="jewelry-detail-box">
        ${it.synergy ? `<div class="jewelry-ability-callout">★ PASSIVE: ${it.desc}</div>` : `<div style="font-size:12px; color:var(--muted); font-style:italic;">${it.desc}</div>`}
      </div>
    `;
  } else {
    bodyHtml = `<div style="font-size:12px; color:var(--muted); padding:4px 0;">${it.desc}</div>`;
  }

  return `
    <div class="pouch-preview-panel">
      <div class="ppp-head">
        <div class="gear-action-meta">
          <div class="gear-action-ico">${svgIcon(it.icon)}</div>
          <div>
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <strong class="display" style="color:var(--gold); font-size:12.5px;">${it.name}</strong>
              ${it.twoHanded ? '<span class="pill" style="border-color:var(--amber); color:var(--amber);">2-HANDED</span>' : ''}
              ${it.light ? '<span class="pill" style="border-color:var(--emerald); color:#bff2d2;">LIGHT</span>' : ''}
            </div>
            <div style="font-size:11px; color:var(--moss); display:flex; align-items:center; gap:4px; flex-wrap:wrap;">
              ${slotBadgeIcon(selectedGear.src === 'slot' ? selectedGear.slot : it.slot, 12)} <span>${itemSlotLabel(it)}</span> • <span>${it.rarity.toUpperCase()}</span>${it.req ? ` • <span>Req: ${req}</span>` : ''}${bonusesTxt ? ` • <strong style="color:var(--gold);">${bonusesTxt}</strong>` : ''}
            </div>
          </div>
        </div>
        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
          ${actionBtns}
          <button class="btn btn-sm" onclick="clearGearSel()">✕</button>
        </div>
      </div>
      ${bodyHtml}
    </div>
  `;
}

function itemMatchesFilter(itemId, filterSlot) {
  if (!filterSlot) return true;
  const it = ITEMS[itemId];
  if (!it) return false;
  if (filterSlot.startsWith('ring')) return isRingItem(it);
  if (it.light && (filterSlot === 'mainHand' || filterSlot === 'offHand')) return true;
  return it.slot === filterSlot;
}

function openGearDrawer() {
  const deck = buildDeck();
  const selCtx = getSelectionDiffContext();
  const curMh = state.hero.equip.mainHand ? ITEMS[state.hero.equip.mainHand] : null;
  const L = [['head','Head','helm'],['body','Body','armor'],['pants','Pants','pants'],['boots','Boots','boots'],['belt','Belt','vial']];
  const R = [['mainHand','Main','sword'],['offHand','Off','shield'],['ring1','Ring 1','ring'],['ring2','Ring 2','ring'],['amulet','Amulet','amulet']];

  const slotHtml = ([k, lbl, def]) => {
    const is2HLocked = k === 'offHand' && curMh?.twoHanded;
    const id = state.hero.equip[k], it = id ? ITEMS[id] : null;
    const isSel = (selectedGear?.src === 'slot' || selectedGear?.src === 'bare') && selectedGear.slot === k;
    const isDeckSlot = DECK_SLOTS.includes(k);
    const isFilt = bagSlotFilter === k;

    if (is2HLocked) {
      return `<div class="equip-slot locked-2h" data-slot="${k}"
        onclick="selectGearItem('slot','mainHand','${curMh.id}')"
        data-tt-title="Off-Hand Occupied (2H)"
        data-tt-body="Held by 2-Handed ${curMh.name} (3 cards). Equipping an Off-Hand returns the 2H weapon to Bag."
        ondragover="event.preventDefault()" ondrop="onDropSlot(event,'${k}')">
        <div style="opacity:0.25;">${svgIcon(curMh.icon)}</div>
        <span class="tile-2h-badge">2H</span>
        <span class="slot-lbl">Locked</span>
      </div>`;
    }

    return `<div class="equip-slot ${it ? it.rarity : ''} ${isSel ? 'selected-tile' : ''} ${isFilt ? 'filtered-slot' : ''}" data-slot="${k}"
      ${it
        ? `draggable="true" ondragstart="onDragSlot(event,'${k}','${id}')" onclick="selectGearItem('slot','${k}','${id}')" ondblclick="unequipSlot('${k}')" ${itemTT(id)}`
        : `onclick="selectBareSlot('${k}')" data-tt-title="${lbl} Slot (${isDeckSlot ? 'Bare Card Active' : 'Empty'})" data-tt-body="${isDeckSlot ? 'Currently supplying Bare card(s): ' + (BARE_SLOT_CARDS[k] || []).map(c => c.name).join(', ') + '. Tap to inspect & filter Bag.' : 'Drag or tap jewelry/belt item to equip.'}"`}
      ondragover="event.preventDefault()" ondrop="onDropSlot(event,'${k}')">
      ${it ? renderCardPips(it) : (isDeckSlot ? '<span class="tile-bare-badge">BARE</span>' : '')}
      ${it?.twoHanded ? '<span class="tile-2h-badge">2H</span>' : (it?.light ? '<span class="tile-light-badge">LT</span>' : '')}
      ${it ? svgIcon(it.icon) : `<div style="opacity:0.22;">${svgIcon(def)}</div>`}
      <span class="slot-lbl">${lbl}</span>
    </div>`;
  };

  const cid = state.activeCompanion, cdef = cid ? COMPANIONS[cid] : null, cg = cid ? state.companions[cid].gear : null;
  const bagEntries = state.inventory.map((id, idx) => ({ id, idx })).filter(e => itemMatchesFilter(e.id, bagSlotFilter));

  const heroCls = CLASSES[state.hero.classId];
  const heroRace = RACES[state.hero.raceId];
  openModal('LOADOUT & DECK', [], `
    ${renderDeckSummaryStrip(deck)}
    ${renderExpandedDeckPanel(deck, selCtx)}
    <div class="doll-layout">
      <div class="panel-2" style="padding:10px; display:flex; flex-direction:column; gap:8px;">
        <div style="display:flex; justify-content:space-between; font-size:11.5px; color:var(--muted); flex-wrap:wrap; gap:4px;">
          <span>DEF <strong>${getDef()}</strong> • START SIDESTEP <strong style="color:var(--moss);">💨 ${getStartingSidesteps()}</strong> • SPATIAL CRIT <strong style="color:var(--gold);">${getCritMult()}×</strong></span>
          <span>Drag Rings / Light Gear to Swap</span>
        </div>
        <div class="doll-grid">
          <div class="doll-col">${L.map(slotHtml).join('')}</div>
          <div class="doll-svg">${svgHero(state.hero.classId, state.hero.raceId, state.hero.equip)}</div>
          <div class="doll-col">${R.map(slotHtml).join('')}</div>
        </div>
        <div class="panel" style="padding:7px 9px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <div>
            <div class="display" style="font-size:11.5px; color:var(--gold);">${cdef ? `★ ${cdef.name}` : 'No Active Companion'}</div>
            ${cdef?.passiveDesc ? `<div style="font-size:10.5px; color:var(--moss); margin-top:2px;">${cdef.passiveTitle}: ${cdef.passiveDesc}</div>` : ''}
            <div style="margin-top:4px; display:flex; gap:4px; flex-wrap:wrap;">
              ${Object.values(COMPANIONS).map(cd => {
                const cs = state.companions[cd.id];
                if (!cs.bonded) return `<span class="pill">${cd.name} (${cs.bond}/2)</span>`;
                if (state.activeCompanion === cd.id) return `<span class="pill" style="border-color:var(--gold); color:var(--gold);">${cd.name} (Active)</span>`;
                return state.inSanctuary ? `<button class="btn btn-sm btn-gold" onclick="swapComp('${cd.id}')">Swap ${cd.name}</button>` : `<span class="pill">${cd.name} (Exiles' Camp Only)</span>`;
              }).join('')}
            </div>
          </div>
          ${cdef ? `<div class="equip-slot ${cg ? 'rare' : ''} ${selectedGear?.src==='compGear'?'selected-tile':''}" data-slot="compGear" ${cg ? `onclick="selectGearItem('compGear','compGear','${cg}')" ${itemTT(cg)}` : `onclick="setBagFilter('compGear')" data-tt-title="Companion Gear" data-tt-body="Drag or equip ${cdef.name}'s gear here."`} ondragover="event.preventDefault()" ondrop="onDropSlot(event,'compGear')">${cg ? svgIcon(ITEMS[cg].icon) : `<div style="opacity:0.22;">${svgIcon('gun')}</div>`}<span class="slot-lbl">Comp</span></div>` : ''}
        </div>
        <div class="panel hero-passives-box">
          <div class="passives-top-head" style="margin-bottom:2px;">
            <span class="display" style="font-size:10.5px; color:var(--moss);">★ ${heroCls.name.toUpperCase()} &amp; ${heroRace.name.toUpperCase()} PASSIVES</span>
            <button type="button" class="mini-passive-btn" onclick="openJournal('hero')">Hero Sheet →</button>
          </div>
          ${heroCls.abilityList.map(ab => `<div class="passive-line"><strong style="color:var(--gold);">${ab.name}:</strong> ${ab.desc}</div>`).join('')}
          <div class="passive-line"><strong style="color:var(--moss);">🧬 ${heroRace.name}:</strong> ${heroRace.perks.join(' • ')}</div>
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:10px;">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px; flex-wrap:wrap;">
            <span class="display" style="font-size:11.5px; color:var(--moss);">
              BAG ${bagSlotFilter ? `• FILTERED: ${(SLOT_LABELS[bagSlotFilter] || bagSlotFilter).toUpperCase()}` : '(Click to Preview Cards / Double-Click or Drag to Equip)'}
            </span>
            ${bagSlotFilter ? `<button class="btn btn-sm" onclick="setBagFilter(null)">Show All (${state.inventory.length})</button>` : ''}
          </div>
          <div class="bag-grid" ondragover="event.preventDefault()" ondrop="onDropBag(event)">
            ${bagEntries.length ? bagEntries.map(({ id, idx }) => {
              const it = ITEMS[id];
              const isSel = selectedGear?.src === 'bag' && selectedGear.idx === idx;
              const locked = !canEquip(id).ok;
              return `<div class="bag-tile ${it.rarity} ${isSel ? 'selected-tile' : ''} ${locked ? 'req-locked' : ''}" draggable="true" ondragstart="onDragBag(event,${idx},'${id}')" onclick="selectGearItem('bag',${idx},'${id}')" ondblclick="tryEquip(${idx})" ${itemTT(id)}>
                ${renderCardPips(it)}
                ${it.twoHanded ? '<span class="tile-2h-badge">2H</span>' : (it.light ? '<span class="tile-light-badge">LT</span>' : '')}
                ${svgIcon(it.icon)}
                <span class="tile-sub">${it.name.split(' ')[0]}</span>
              </div>`;
            }).join('') : `<div style="color:var(--muted); font-size:12px; grid-column:1/-1;">${bagSlotFilter ? `No ${SLOT_LABELS[bagSlotFilter] || bagSlotFilter} items in Bag.` : 'Bag is empty.'}</div>`}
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

        <div>
          <div class="display" style="font-size:11.5px; color:var(--gold); margin-bottom:4px;">MATERIALS POUCH (For Ch. II Forge &amp; Brewing — Sellable in Camp)</div>
          <div class="mat-strip">
            ${Object.values(MATERIALS).map(m => {
              const q = (state.materials && state.materials[m.id]) || 0;
              return `<div class="mat-chip ${q > 0 ? 'has-qty' : ''}" data-tt-title="${m.name} (x${q})" data-tt-sub="${m.kind === 'metal' ? 'Forge Metal • Tier ' + m.tier : 'Brewing Catalyst'} • Sell Value: ${m.price} Scraps" data-tt-body="${m.desc}">
                <span class="mat-chip-ico">${svgIcon(m.kind === 'metal' ? 'ore' : 'part')}</span>
                <span class="mat-chip-name">${m.name}</span>
                <strong class="mat-chip-qty">x${q}</strong>
              </div>`;
            }).join('')}
          </div>
        </div>

        ${renderBelowPouchPreview(selCtx)}
      </div>
    </div>
  `);
}

window.toggleLoadoutDeck = () => { AudioEngine.sfx.click(); deckExpanded = !deckExpanded; openGearDrawer(); };
window.setBagFilter = (slot) => {
  AudioEngine.sfx.click();
  bagSlotFilter = (bagSlotFilter === slot) ? null : slot;
  openGearDrawer();
};
window.setPreviewHand = (handSlot) => {
  if (!selectedGear || selectedGear.src !== 'bag') return;
  AudioEngine.sfx.click();
  selectedGear.previewSlot = handSlot;
  openGearDrawer();
};
window.selectBareSlot = (slot) => {
  AudioEngine.sfx.click();
  if (DECK_SLOTS.includes(slot)) {
    selectedGear = (selectedGear?.src === 'bare' && selectedGear.slot === slot) ? null : { src: 'bare', slot };
  }
  bagSlotFilter = (bagSlotFilter === slot) ? null : slot;
  openGearDrawer();
};
window.selectGearItem = (src, keyOrIdx, id) => {
  AudioEngine.sfx.click();
  if (src === 'bag') {
    const it = ITEMS[id];
    const defaultPreview = it?.light ? (!state.hero.equip.offHand && state.hero.equip.mainHand ? 'offHand' : it.slot) : null;
    selectedGear = { src: 'bag', idx: keyOrIdx, id, previewSlot: defaultPreview };
  }
  else if (src === 'slot') selectedGear = { src: 'slot', slot: keyOrIdx, id };
  else selectedGear = { src: 'compGear', id };
  openGearDrawer();
};
window.clearGearSel = () => { selectedGear = null; openGearDrawer(); };
window.onDragBag = (e, idx, id) => { dragData = { src: 'bag', idx, id }; };
window.onDragSlot = (e, slot, id) => { dragData = { src: 'slot', slot, id }; };

window.swapEquippedSlots = (slotA, slotB) => {
  const idA = state.hero.equip[slotA];
  const idB = state.hero.equip[slotB];
  if (idA && !canFitInSlot(idA, slotB)) { showToast(`${ITEMS[idA].name} can't be moved to ${SLOT_LABELS[slotB]}.`); return; }
  if (idB && !canFitInSlot(idB, slotA)) { showToast(`${ITEMS[idB].name} can't be moved to ${SLOT_LABELS[slotA]}.`); return; }
  state.hero.equip[slotA] = idB;
  state.hero.equip[slotB] = idA;
  if (selectedGear?.src === 'slot') {
    if (selectedGear.slot === slotA) selectedGear.slot = slotB;
    else if (selectedGear.slot === slotB) selectedGear.slot = slotA;
  }
  AudioEngine.sfx.equip();
  updateHUD();
  if (state.combat) renderCombatUI();
  if (typeof refreshHeroVisuals === 'function') refreshHeroVisuals();
  openGearDrawer();
};

window.onDropSlot = (e, tgt) => {
  e.preventDefault();
  if (!dragData) return;
  if (dragData.src === 'slot') {
    if (dragData.slot !== tgt) swapEquippedSlots(dragData.slot, tgt);
    dragData = null;
    return;
  }
  if (dragData.src !== 'bag') return;
  const it = ITEMS[dragData.id];
  if (canFitInSlot(dragData.id, tgt)) tryEquip(dragData.idx, tgt);
  else showToast(`${it.name} fits in ${itemSlotLabel(it)}, not ${SLOT_LABELS[tgt] || tgt}.`);
  dragData = null;
};
window.onDropBag = (e) => { e.preventDefault(); if (dragData?.src === 'slot') unequipSlot(dragData.slot); dragData = null; };

window.tryEquip = (idx, forced = null) => {
  const id = state.inventory[idx], it = ITEMS[id];
  if (!it || it.slot === 'consumable') { showToast('Consumables appear in your Belt during combat!'); return; }
  const chk = canEquip(id); if (!chk.ok) { showToast(`Requires ${chk.reason}`); return; }

  if (it.slot === 'compGear') {
    const cid = it.forComp;
    if (state.companions[cid].gear) state.inventory.push(state.companions[cid].gear);
    state.companions[cid].gear = id;
    state.inventory.splice(idx, 1);
  } else {
    let sl = forced || (isRingItem(it) ? 'ring1' : it.slot);
    if (!forced && isRingItem(it) && state.hero.equip.ring1 && !state.hero.equip.ring2) sl = 'ring2';
    if (!forced && it.light && !state.hero.equip.offHand && state.hero.equip.mainHand && !ITEMS[state.hero.equip.mainHand]?.twoHanded) sl = 'offHand';
    if (!canFitInSlot(id, sl)) { showToast(`${it.name} can't be equipped in ${SLOT_LABELS[sl]}.`); return; }

    state.inventory.splice(idx, 1);

    if (it.twoHanded && state.hero.equip.offHand) {
      state.inventory.push(state.hero.equip.offHand);
      state.hero.equip.offHand = null;
    }
    if (sl === 'offHand' && state.hero.equip.mainHand && ITEMS[state.hero.equip.mainHand]?.twoHanded) {
      state.inventory.push(state.hero.equip.mainHand);
      state.hero.equip.mainHand = null;
    }

    if (state.hero.equip[sl]) state.inventory.push(state.hero.equip[sl]);
    state.hero.equip[sl] = id;
  }

  selectedGear = null;
  AudioEngine.sfx.equip();
  updateHUD();
  if (state.combat) renderCombatUI();
  if (typeof refreshHeroVisuals === 'function') refreshHeroVisuals();
  if (state.tutorialDropId && !state.combat && Object.values(state.hero.equip).includes(state.tutorialDropId)) {
    finishOpeningTutorial(state.tutorialDropId);
  }
  openGearDrawer();
};

window.unequipSlot = (sl) => {
  if (!state.hero.equip[sl]) return;
  state.inventory.push(state.hero.equip[sl]);
  state.hero.equip[sl] = null;
  selectedGear = null;
  AudioEngine.sfx.click();
  updateHUD();
  if (state.combat) renderCombatUI();
  if (typeof refreshHeroVisuals === 'function') refreshHeroVisuals();
  openGearDrawer();
};
window.unequipCompGear = () => {
  const cid = state.activeCompanion;
  if (!cid || !state.companions[cid].gear) return;
  state.inventory.push(state.companions[cid].gear);
  state.companions[cid].gear = null;
  selectedGear = null;
  AudioEngine.sfx.click();
  updateHUD();
  if (state.combat) renderCombatUI();
  if (typeof refreshHeroVisuals === 'function') refreshHeroVisuals();
  openGearDrawer();
};
window.swapComp = (id) => { state.activeCompanion = id; AudioEngine.sfx.equip(); updateHUD(); if (state.combat) renderCombatUI(); if (typeof refreshHeroVisuals === 'function') refreshHeroVisuals(); openGearDrawer(); };

function openJournal(tab = 'story') {
  const achs = loadAch();
  let html = '';
  if (tab === 'story') {
    if (typeof syncMainQuestEntry === 'function') syncMainQuestEntry();
    const evMap = getWardenEvidence();
    const bondedCount = Object.values(state.companions).filter(c => c.bonded).length;
    const evolved = state.discoveredLeads.length >= 4 ? 'The capital was built atop an ancient sunken world where something vast sleeps—and the glowing moss is its living breath.'
      : (state.discoveredLeads.length >= 2 ? 'Old charters, humming stone, and glowing blue moss all point to a buried world far older than the Fat Monarch\'s palace.' : state.understanding);
    const reflHtml = (state.reflections?.length)
      ? `<h4 class="display" style="color:var(--moss); margin:10px 0 6px;">Personal Reflections (${state.reflections.length})</h4>` +
        state.reflections.slice(-5).reverse().map(r => `<div class="panel-2" style="padding:6px 9px; margin-bottom:5px; font-size:12px;"><strong style="color:var(--gold);">💭 ${r.label}:</strong> <em>${r.text}</em></div>`).join('')
      : '';
    const dilHtml = state.dilemmas?.scent_in_moss
      ? `<div class="panel-2" style="padding:7px 10px; margin-bottom:8px; border-color:var(--violet);"><strong style="color:var(--violet);">★ Dilemma I (${state.dilemmas.scent_in_moss.choice.toUpperCase()}):</strong> <span style="font-size:12px;">${state.dilemmas.scent_in_moss.summary}</span></div>`
      : '';
    const mainQ = state.quests.filter(q => q.id === 'main' || q.kind === 'main');
    const sideQ = state.quests.filter(q => q.id !== 'main' && q.kind !== 'main');

    html = `<div class="panel-2" style="padding:9px 11px; margin-bottom:10px; border-color:var(--moss);">
        <div class="display" style="font-size:11.5px; color:var(--moss); margin-bottom:3px;">VAULT UNDERSTANDING • ALLIES ${bondedCount}/2 • KEY ITEMS: 🔑 Seal ${state.flags?.has_brass_seal ? '✓' : '—'} | 🔔 Chime ${state.flags?.has_singing_chime ? '✓' : '—'}</div>
        <p style="font-style:italic;">"${evolved}"</p>
      </div>
      ${dilHtml}
      ${typeof renderVaultCrossSection === 'function' ? renderVaultCrossSection() : ''}
      <div class="panel-2" style="padding:8px 10px; margin-bottom:10px; border-color:var(--border-hi);">
        <div class="display" style="font-size:11px; color:var(--gold); margin-bottom:6px;">🗺 CHAPTER I DISTRICTS &amp; SECRETS (${(state.secretsFound?.length || 0) + (state.flags?.dumbwaiter_found ? 1 : 0)}/4 Secrets Found)</div>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:7px;">
          ${Object.values(getDistrictMap()).map(d => {
            const p = getDistrictProgress(state.chapter || 1)[d.id] || { seen: 0, total: 1, pct: 0 };
            const isHere = state.currentDistrict === d.id;
            const unl = isDistrictUnlocked(d.id);
            return `<div style="background:#0f1722; border:1px solid ${isHere ? d.accent : 'var(--border)'}; border-radius:6px; padding:6px 8px; opacity:${unl ? 1 : 0.72};">
              <div style="display:flex; justify-content:space-between; font-size:11px; font-weight:700; color:${d.accent};">
                <span>${isHere ? '📍 ' : (unl ? '' : '🔒 ')}${d.shortName}</span><span>${unl ? p.pct + '%' : 'Locked'}</span>
              </div>
              <div class="mini-bar" style="margin-top:4px; height:6px;"><div style="background:${d.accent}; width:${unl ? p.pct : 0}%;"></div></div>
              <div style="font-size:10px; color:var(--muted); margin-top:3px;">${d.combatRuleTitle}</div>
            </div>`;
          }).join('')}
        </div>
      </div>
      <h4 class="display" style="color:var(--gold); margin-bottom:6px;">Main Quest: The Way Down</h4>` +
      mainQ.map(q => `<div class="panel-2" style="padding:8px 10px; margin-bottom:8px; border-color:var(--gold);"><strong>${q.done ? '✅ ' : '★ '}${q.title}</strong><div style="font-size:12px; color:var(--text); margin-top:2px;">${q.desc}</div></div>`).join('') +
      `<h4 class="display" style="color:var(--moss); margin:8px 0 6px;">Optional Sidequests (${sideQ.length})</h4>` +
      (sideQ.length
        ? sideQ.map(q => `<div class="panel-2" style="padding:7px 9px; margin-bottom:6px; border-color:${q.done ? 'var(--emerald)' : 'var(--border-hi)'};"><strong>${q.done ? '✅ ' : '📜 '}${q.title}</strong><div style="font-size:12px; color:var(--muted);">${q.desc}</div></div>`).join('')
        : '<p style="color:var(--muted); font-size:12px; margin-bottom:8px;">Talk to Rocco, Chef Barnaby, or meditate at The Weeping Shrine to uncover optional sidequests.</p>') +
      `<h4 class="display" style="color:var(--violet); margin:10px 0 6px;">Optional Evidence &amp; Boss Leverage (${state.discoveredLeads.length}/${LEAD_ARTIFACTS.length})</h4>
      <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">
        <span class="pill" style="border-color:${evMap.kitchen ? 'var(--gold)' : 'var(--border)'}; color:${evMap.kitchen ? 'var(--gold)' : 'var(--muted)'};">🥐 Kitchen Proof ${evMap.kitchen ? '✓' : '—'}</span>
        <span class="pill" style="border-color:${evMap.cellblocks ? '#cbd5e1' : 'var(--border)'}; color:${evMap.cellblocks ? '#f8fafc' : 'var(--muted)'};">📜 Cellblock Proof ${evMap.cellblocks ? '✓' : '—'}</span>
        <span class="pill" style="border-color:${evMap.crypts ? 'var(--moss)' : 'var(--border)'}; color:${evMap.crypts ? 'var(--moss)' : 'var(--muted)'};">🌿 Crypt Proof ${evMap.crypts ? '✓' : '—'}</span>
      </div>` +
      (state.discoveredLeads.length ? `<div style="display:grid; grid-template-columns:repeat(auto-fill,minmax(230px,1fr)); gap:8px;">
        ${state.discoveredLeads.map(id => { const a = LEAD_ARTIFACTS.find(x => x.id === id); return a ? `<div class="panel-2" style="padding:8px; display:flex; gap:8px; align-items:center;"><div style="width:48px; height:48px; flex-shrink:0;">${a.svg}</div><div><strong style="color:var(--gold); font-size:12px;">${a.title}</strong><div style="font-size:11px; color:var(--muted);">${a.insight}</div></div></div>` : ''; }).join('')}
      </div>` : '<p style="color:var(--muted); font-size:12px;">Optional Evidence unlocks devastating dialogue leverage against The Blind Warden.</p>') + reflHtml;
  } else if (tab === 'hero') {
    const h = state.hero;
    const cls = CLASSES[h.classId];
    const race = RACES[h.raceId];
    const reqXp = xpForNext(h.level);
    html = `
      <div class="panel-2" style="padding:11px 13px; margin-bottom:10px; border-color:var(--gold); display:flex; gap:14px; align-items:center; flex-wrap:wrap;">
        <div data-live-journal-hero="1" style="width:92px; height:92px; flex-shrink:0;">${svgHero(h.classId, h.raceId, h.equip)}</div>
        <div style="flex:1; min-width:210px;">
          <div class="display" style="font-size:15px; color:var(--gold);">Lv ${h.level} ${cls.name} — ${race.name}</div>
          <div style="font-size:12px; color:var(--muted); margin:3px 0 7px;">XP: ${h.xp}/${reqXp} • HP: ${h.hp}/${h.maxHp} • MN: ${h.mn}/${h.maxMn} • Spared: ${state.sparedCount || 0} • Shatter Kills: ${state.shatterKills || 0}</div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            ${['str','dex','wis','cha'].map(k => `<span class="pill" data-tt-title="${STAT_META[k].name}" data-tt-body="${STAT_META[k].desc}">${k.toUpperCase()} <strong>${getStat(k)}</strong></span>`).join('')}
          </div>
        </div>
      </div>
      <h4 class="display" style="color:var(--gold); margin-bottom:6px;">Class Signature &amp; Passive Abilities</h4>
      ${cls.abilityList.map(ab => `<div class="panel-2" style="padding:8px 10px; margin-bottom:6px; border-color:var(--border-hi);"><strong style="color:var(--gold); font-size:13px;">${ab.name}</strong><div style="font-size:12px; color:var(--text); margin-top:2px;">${ab.desc}</div></div>`).join('')}
      ${(h.perks?.length) ? `
        <h4 class="display" style="color:var(--gold); margin:10px 0 6px;">Unlocked Milestone Perks</h4>
        ${h.perks.map(pid => {
          const pd = Object.values(MILESTONE_PERKS || {}).flat().find(x => x.id === pid);
          return pd ? `<div class="panel-2" style="padding:7px 10px; margin-bottom:5px; border-color:var(--gold);"><strong style="color:var(--gold);">${pd.name}</strong><div style="font-size:12px; margin-top:2px;">${pd.desc}</div></div>` : '';
        }).join('')}
      ` : ''}
            <h4 class="display" style="color:var(--moss); margin:10px 0 6px;">${race.name} Racial Traits</h4>
      <div class="panel-2" style="padding:8px 10px; margin-bottom:6px; border-color:var(--moss);">
        ${race.perks.map(p => `<div style="font-size:12.5px; margin-bottom:3px;">• ${p}</div>`).join('')}
      </div>
      ${state.activeCompanion && state.companions?.[state.activeCompanion]?.bonded ? `
        <h4 class="display" style="color:var(--gold); margin:10px 0 6px;">Active Companion Aura (${COMPANIONS[state.activeCompanion].name})</h4>
        <div class="panel-2" style="padding:8px 10px; margin-bottom:6px; border-color:var(--gold);">
          <strong style="color:var(--gold); font-size:12.5px;">${COMPANIONS[state.activeCompanion].passiveTitle}</strong>
          <div style="font-size:12px; color:var(--text); margin-top:2px;">${COMPANIONS[state.activeCompanion].passiveDesc}</div>
        </div>
      ` : ''}
            <h4 class="display" style="color:var(--violet); margin:10px 0 6px;">Combat Rules Reference</h4>
      <div class="panel-2" style="padding:8px 10px; font-size:12px; color:var(--muted); line-height:1.5;">
        <div>• <strong style="color:var(--gold);">Charged (≥80% MN):</strong> +1 AP/turn (applies to Hero &amp; Enemies).</div>
        <div>• <strong style="color:var(--crimson);">Exhausted (0 MN):</strong> Locked to 1 AP max; excess drain on enemies deals direct <strong>Shatter HP dmg</strong>!</div>
        <div>• <strong style="color:var(--emerald);">🕊 Spare (1 AP):</strong> Available on any enemy at 0 MN for peaceful victory &amp; mercy rewards.</div>
        <div>• <strong style="color:var(--moss);">💨 Sidestep:</strong> Automatically evades the next enemy hit, hops 1 tile, and primes <strong>⚡ Flank Crit</strong>!</div>
        <div>• <strong style="color:var(--gold);">⚡ Spatial Crits (${getCritMult()}×):</strong> Guaranteed after Vault-Swap/Sidestep, hitting an adjacent Challenged foe, or breaking a 0-MN foe with a 2-AP/Piercing attack.</div>
        <div>• <strong style="color:var(--amber);">🍖/🦴 Dual-Aura Hunger:</strong> Top 3 Satiety = Well-Fed (+Block every turn). Bottom = Hollow (+Piercing dmg, +Brittle taken). Overlapping Sweet Spot grants both &amp; cancels Brittle!</div>
                <div>• <strong style="color:var(--crimson);">⚠ Δ-Strain Checks:</strong> Below-threshold checks stay clickable with exact Δ-scaled strain penalties (and high-value vaults can be forced through for extra strain!).</div>
      </div>`;
  } else if (tab === 'moss') {
    html = Object.values(MOSSES).map(m => `<div class="panel-2" style="padding:7px 9px; margin-bottom:6px;"><strong style="color:${m.color};">${m.name}</strong>: ${state.knownMosses.includes(m.id)?m.known:'???'}</div>`).join('');
  } else if (tab === 'deck') {
    const deck = buildDeck();
    const sum = getDeckSummary(deck);
    html = `<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; flex-wrap:wrap; gap:6px;">
        <span style="font-size:12px; color:var(--moss);"><strong>${sum.count} Cards</strong> • Avg ${sum.avgAp} AP • ${sum.bare} Bare Slot Card(s)</span>
        <button class="btn btn-sm btn-gold" onclick="deckExpanded=true; openGearDrawer();">⚙ Edit in Loadout</button>
      </div>
      <div class="loadout-deck-grid">${deck.map(c => renderMiniDeckCard(c, { clickable: false })).join('')}</div>`;
  } else if (tab === 'ach') {
    html = ACH_DEF.map(a => `<div class="panel-2" style="padding:7px 9px; margin-bottom:6px; border-color:${achs.includes(a.id)?'var(--gold)':'var(--border)'};"><strong>${achs.includes(a.id)?'🏆 ':'🔒 '}${a.name}</strong> — <span style="color:var(--muted);">${a.desc}</span></div>`).join('');
  } else {
    html = `<div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:8px;"><button class="btn btn-moss" onclick="saveCampaign()">💾 Save</button><button class="btn btn-gold" onclick="copySave('j-s')">📋 Copy JSON</button><button class="btn btn-crimson" onclick="closeModal(); switchScreen('title');">🏠 Title</button></div><textarea class="save-json" id="j-s">${JSON.stringify(state)}</textarea><button class="btn btn-sm" style="margin-top:6px;" onclick="loadSave('j-s')">Load JSON</button>`;
  }
  openModal('JOURNAL', [
    { label: 'Story & Quests', active: tab === 'story', fn: () => openJournal('story') },
    { label: 'Hero & Passives', active: tab === 'hero', fn: () => openJournal('hero') },
    { label: 'Moss Guide', active: tab === 'moss', fn: () => openJournal('moss') },
    { label: 'Combat Deck', active: tab === 'deck', fn: () => openJournal('deck') },
    { label: 'Achievements', active: tab === 'ach', fn: () => openJournal('ach') },
    { label: 'Save / Load', active: tab === 'save', fn: () => openJournal('save') }
  ], html);
}
window.copySave = id => { const el = document.getElementById(id); if (el) { el.select(); document.execCommand('copy'); showToast('Copied JSON!'); } };
window.loadSave = id => {
  try {
    const p = migrateState(JSON.parse(document.getElementById(id).value)); if (!p?.hero) throw 0;
    state = p; saveCampaign(true); closeModal(); switchScreen('game'); renderStageBg(); updateHUD();
    AudioEngine.startMusic('explore'); presentPathways('Campaign restored.');
  } catch { showToast('Invalid Save JSON!'); }
};
