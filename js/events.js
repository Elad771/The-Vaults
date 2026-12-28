/* ============================================================================
   10. CHAPTER I EVENTS, PHYSICAL TRAPS, WALL-MOSS PICKING & INTERACTIVE SCENES
   ============================================================================ */
function awardNextLead(preferredId = null) {
  let next = preferredId ? LEAD_ARTIFACTS.find(a => a.id === preferredId && !state.discoveredLeads.includes(a.id)) : null;
  if (!next) next = LEAD_ARTIFACTS.find(a => !state.discoveredLeads.includes(a.id));
  if (!next) { gainXP(25); showToast('★ Extra Vault Insight (+25 XP)!'); return; }
  state.discoveredLeads.push(next.id);
  state.leads = Math.min(5, state.discoveredLeads.length);
  AudioEngine.sfx.lead();
  updateHUD();
  if (typeof Reactions !== 'undefined') {
    if (state.leads === 2) Reactions.trigger('race_ancient_script');
    if (state.leads >= 3) {
      Reactions.trigger('lead_3_heartbeat');
      Reactions.trigger('race_cosmic');
    }
  }
  openModal(`LEAD DISCOVERED (${state.leads}/5)`, [], `
    <div class="lead-card-box">
      <div class="lead-art">${next.svg}</div>
      <div style="display:flex; flex-direction:column; gap:7px;">
        <h3 class="display" style="color:var(--gold); font-size:16px;">${next.title}</h3>
        <p>${next.summary}</p>
        <p style="color:var(--moss); font-style:italic; border-left:2.5px solid var(--moss); padding-left:8px;">"${next.insight}"</p>
        ${state.leads >= 5 ? `<p style="color:var(--violet); font-weight:700;">★ All 5 Leads found! The Blind Warden's gate is now unlocked!</p>` : ''}
        <div style="text-align:right; margin-top:4px;"><button class="btn btn-gold" onclick="closeModal()">Log in Journal</button></div>
      </div>
    </div>
  `);
}

// ==================== WALL-MOSS INTERACTIVE ROOM CONTROLLER ====================
let activeMossRoom = null;

function startWallMossRoom(roomId, title, theme, patches) {
  const dwarfBonus = state.hero.raceId === 'dwarf' ? 1 : 0;
  activeMossRoom = {
    roomId, title, theme, patches,
    picksLeft: 2 + dwarfBonus,
    selectedIdx: null,
    statusNote: `Click any moss cluster directly on the damp walls to Harvest, Study, or Eat straight off the stone!${state.hero.raceId === 'dwarf' ? ' (Dwarf: 2x yield & +1 pick!)' : ''}`
  };
  renderActiveMossRoom();
}

function renderActiveMossRoom() {
  const rm = activeMossRoom;
  if (!rm) return;
  const leaveFn = () => { activeMossRoom = null; presentPathways('You wipe damp moss spores from your gloves and continue down the pipes.'); };
  const onSelectPatch = idx => {
    if (rm.patches[idx]?.picked) return;
    rm.selectedIdx = idx;
    renderActiveMossRoom();
  };

  renderWallMossScene(rm.title, rm.theme, rm.patches, rm.picksLeft, rm.selectedIdx, onSelectPatch, leaveFn);

  const choices = [];
  if (rm.selectedIdx !== null && rm.patches[rm.selectedIdx] && !rm.patches[rm.selectedIdx].picked) {
    const p = rm.patches[rm.selectedIdx];
    const m = MOSSES[p.mossId];
    const known = isMossIdentified(p.mossId);
    const mult = state.hero.raceId === 'dwarf' ? 2 : 1;
    const riskLbl = p.check ? ` [${p.check.stat.toUpperCase()} ${p.check.dc}+]` : '';

    const resolvePatchAction = (mode) => {
      const execute = () => {
        p.picked = true;
        rm.picksLeft = Math.max(0, rm.picksLeft - 1);
        rm.selectedIdx = null;
        if (mode === 'harvest') {
          AudioEngine.sfx.moss();
          const qty = (p.qty || 1) * mult;
          state.mossBag[p.mossId] += qty;
          gainXP(p.xp || 15);
          rm.statusNote = `Harvested +${qty} ${known ? m.name : 'Wall Moss'} into your pouch!`;
          if (p.leadChance && Math.random() < p.leadChance) { awardNextLead(); rm.statusNote += ' Spotted a hidden Lead behind the roots!'; }
        } else {
          state.mossBag[p.mossId] += 1;
          consumeMoss(p.mossId);
          gainXP(10);
          rm.statusNote = `You ate ${m.name} straight off the damp wall!`;
        }
        if (rm.picksLeft <= 0 || rm.patches.every(x => x.picked)) {
          const note = rm.statusNote;
          activeMossRoom = null;
          presentPathways(note);
        } else {
          renderActiveMossRoom();
        }
      };

      if (p.check) {
        statCheck(p.check.stat, p.check.dc, execute, () => {
          damageHero(p.check.failDmg || 3);
          rm.statusNote = `${p.check.failMsg || 'Slipped on wet stone!'} (-${p.check.failDmg || 3} HP)`;
          if (state.hero.hp <= 0) { activeMossRoom = null; triggerStrike('Collapsed while harvesting Vault moss!'); return; }
          renderActiveMossRoom();
        });
      } else {
        execute();
      }
    };

    choices.push({
      text: `🌿 Harvest ${known ? m.name : 'Unknown Moss'} (+${(p.qty||1)*mult})${riskLbl}`,
      hint: known ? m.known : m.unknown,
      fn: () => resolvePatchAction('harvest')
    });
    choices.push({
      text: `😋 Eat ${known ? m.name : 'Unknown Moss'} straight off the wall${riskLbl}`,
      hint: known ? (m.toxic ? '⚠ WARNING: Toxic if eaten raw!' : m.known) : '⚠ Unidentified! Eating raw without studying first risks nasty Vault sickness.',
      fn: () => resolvePatchAction('eat')
    });
    if (!known) {
      choices.push({
        text: `👁 [WIS ${m.rarity}+] Study & identify this moss safely (+15 XP)`, mustMeet: true,
        fn: () => statCheck('wis', m.rarity, () => {
          discoverMoss(p.mossId);
          gainXP(15);
          rm.statusNote = `Identified ${m.name}: ${m.known}`;
          renderActiveMossRoom();
        }, () => {
          rm.statusNote = 'Just looks like damp, mildly glowing fuzz.';
          renderActiveMossRoom();
        }, { mustMeet: true })
      });
    }
  } else {
    rm.patches.forEach((p, idx) => {
      if (p.picked) return;
      const known = isMossIdentified(p.mossId);
      const m = MOSSES[p.mossId];
      choices.push({
        text: `🌿 Inspect ${known ? m.name : 'Unknown Wall Moss'} (${p.spot})`,
        hint: p.check ? `Risky reach (${p.check.stat.toUpperCase()} ${p.check.dc}+)` : 'Safe reach — click wall patch or button',
        fn: () => onSelectPatch(idx)
      });
    });
  }
  choices.push({ text: '🚪 Leave Alcove', fn: leaveFn });

  setEventUI(rm.title, `Wall-Moss Picking • ${rm.picksLeft} Pick(s) Left`, rm.statusNote, choices);
}

// ==================== PHYSICAL TRAP HAZARD CONTROLLER ====================
function runTrapHazard(trap, spotted, onCleared) {
  const proceed = (msg) => {
    SceneEngine.clear();
    if (state.hero.hp <= 0) { triggerStrike(`Killed by ${trap.name}!`); return; }
    if (msg) showToast(msg);
    onCleared();
  };

  if (spotted) {
    const actions = [
      {
        shortLabel: `🔧 Disarm (${trap.disarmStat.toUpperCase()} ${trap.disarmDc}+)`,
        emoji: '🔧', color: '#45b572',
        text: `🔧 [${trap.disarmStat.toUpperCase()} ${trap.disarmDc}+] Disarm ${trap.name} (+${trap.disarmReward.xp} XP & Salvage)`,
        fn: () => statCheck(trap.disarmStat, trap.disarmDc, () => {
          AudioEngine.sfx.disarm();
          const sc = trap.disarmReward.scraps || 0;
          const xp = trap.disarmReward.xp || 20;
          const items = trap.disarmReward.item ? [trap.disarmReward.item] : [];
          if (sc) state.scraps += sc;
          if (trap.disarmReward.item) state.inventory.push(trap.disarmReward.item);
          gainXP(xp);
          SceneEngine.clear();
          setEventUI(`Trap Disarmed: ${trap.name}`, 'Salvage Claimed',
            `You cleanly dismantled the trap and salvaged its parts!`,
            [{ text: '🚪 Continue Along Corridor →', fn: () => { hideLootShowcase(); proceed(`Disarmed ${trap.name} cleanly!`); } }]);
          if (typeof showLootShowcase === 'function') {
            showLootShowcase({ kind: 'trap', title: `🔧 TRAP DISARMED: ${trap.name}`, subtitle: 'Mechanism Salvaged', xpGain: xp, scraps: sc, items });
          }
        }, () => {
          AudioEngine.sfx.trapSnap();
          runTrapHazard(trap, false, onCleared);
        })
      },
      {
        shortLabel: '👣 Bypass Safely',
        emoji: '👣', color: '#38bdf8',
        text: '👣 Step carefully around the trap and continue.',
        fn: () => proceed('Stepped cleanly past the trap.')
      }
    ];
    renderTrapScene(trap, 'spotted', actions);
    setEventUI(`Trap Spotted: ${trap.name}`, `Trap Sense ${getTrapSense()} vs Secrecy ${trap.secrecy}`,
      `Your eyes catch the mechanism just in time: <em>${trap.spotHint}</em> Click a prop in the scene to disarm it for salvage or step around it.`,
      actions.map(a => ({ text: a.text, fn: a.fn })));
    return;
  }

  FX.shake = 12;
  if (trap.kind === 'steam') AudioEngine.sfx.steam();
  else AudioEngine.sfx.trapSnap();

  const actions = trap.escapes.map(esc => ({
    shortLabel: `${esc.stat.toUpperCase()} ${esc.dc}+ Escape`,
    emoji: esc.stat === 'str' ? '💪' : (esc.stat === 'dex' ? '⚡' : (esc.stat === 'wis' ? '👁' : '💬')),
    color: '#e0a84b',
    text: esc.label,
    fn: () => statCheck(esc.stat, esc.dc, () => {
      AudioEngine.sfx.disarm();
      if (esc.okScraps) state.scraps += esc.okScraps;
      if (esc.okItem) state.inventory.push(esc.okItem);
      gainXP(15);
      proceed(esc.ok);
    }, () => {
      damageHero(esc.failDmg || 4);
      if (esc.failMn) state.hero.mn = Math.max(0, state.hero.mn - esc.failMn);
      if (esc.failScraps) state.scraps = Math.max(0, state.scraps - esc.failScraps);
      if (trap.failAffliction) addAffliction(trap.failAffliction);
      AudioEngine.sfx.thud();
      proceed(esc.failMsg + (trap.failAffliction ? ` [${AFFLICTIONS[trap.failAffliction].icon} ${AFFLICTIONS[trap.failAffliction].name}!]` : ''));
    })
  }));

  actions.push({
    shortLabel: '💥 Force Free',
    emoji: '💥', color: '#dc4c4c',
    text: `💥 Force your way free (-${trap.forceDmg} HP${trap.forceSat ? `, -${trap.forceSat} Satiety` : ''}${trap.forceMn ? `, -${trap.forceMn} MN` : ''}${trap.failAffliction ? `, ${AFFLICTIONS[trap.failAffliction].icon} ${AFFLICTIONS[trap.failAffliction].name}` : ''})`,
    fn: () => {
      damageHero(trap.forceDmg || 4);
      if (trap.forceSat) state.satiety = Math.max(1, state.satiety - trap.forceSat);
      if (trap.forceMn) state.hero.mn = Math.max(0, state.hero.mn - trap.forceMn);
      if (trap.forceScraps) state.scraps = Math.max(0, state.scraps - trap.forceScraps);
      if (trap.failAffliction) addAffliction(trap.failAffliction);
      AudioEngine.sfx.thud();
      proceed(trap.forceMsg);
    }
  });

  renderTrapScene(trap, 'caught', actions);
  setEventUI(`Caught in ${trap.name}!`, 'Physical Trap Hazard', trap.caughtText, actions.map(a => ({ text: a.text, fn: a.fn })));
}

// ==================== CHAPTER I EVENTS (15 EVENTS + INTERACTIVE SCENES) ====================
const EVENTS = [
  {
    id: 'sanctuary', districts: ['sluices'], secrecy: 2, insightNote: 'Warm campfires, safe resting, and affordable starter gear.', title: 'The Exiles\' Camp', cat: 'safe', cue: 'campfire', weight: 16,
    sensory: 'Warm draft & faint crackling fire.',
    clue: 'Warm campfire smoke curling from a sheltered stone alcove, and quiet voices.',
    req: () => true,
    run: () => {
      state.inSanctuary = true; state.roomsSinceCamp = 0; state.humanGrit = state.hero.raceId === 'human'; saveCampaign(true);
      const disc = getMerchantDiscount(), mk = (state.strikes >= 2 ? 1.25 : 1) * getDiffCfg().vendorMult;
      const p = id => Math.max(4, Math.round(ITEMS[id].price * (1 - disc / 100) * mk));
      const doRest = () => { const cfg = getDiffCfg(); const rHp = Math.round((8 + Math.floor(getStat('str')/2)*2) * cfg.campHealMult); const rMn = Math.round((8 + Math.floor(getStat('wis')/2)*2) * cfg.campHealMult); healHero(rHp, rMn); const cured = clearAllAfflictions(true, cfg.campCureCount); state.satiety = Math.max(1, state.satiety - 1); saveCampaign(true); resetShopVisit(); SceneEngine.clear(); const cMsg = cfg.campCureCount === 0 ? 'Rested by the fire (Hard: use Mags\' Antidote Tea or The Weeping Shrine to cure Afflictions).' : (cured ? `Rested by the fire and cured ${cured} affliction(s)!` : 'Rested and ready.'); presentPathways(cMsg); };
      const doLeave = () => { state.inSanctuary = false; resetShopVisit(); SceneEngine.clear(); presentPathways('You step back out into the dark halls of the King\'s Pit.'); };
      const refreshSanctuaryScene = () => renderSanctuaryScene(p, doRest, doOpenStash, buyItem, doLeave, renderDockActions);
      const doOpenStash = () => SceneEngine.openStashPanel(renderDockActions, refreshSanctuaryScene);
      const doOpenSell = () => SceneEngine.openSellPanel("The Exiles' Camp", renderDockActions, refreshSanctuaryScene);
      const doMagsTea = () => {
        state.materials = state.materials || {};
        const partKey = ['crawler_chitin', 'spitter_bile', 'ogre_tallow'].find(k => (state.materials[k] || 0) > 0);
        if (partKey) state.materials[partKey] -= 1;
        else if (state.scraps >= 12) state.scraps -= 12;
        else { showToast('Need 1 Monster Part or 12 Scraps for Antidote Tea!'); return; }
        clearAllAfflictions(true); healHero(5, 0); AudioEngine.sfx.chime();
        showToast(`🍵 Old Mags brewed Antidote Tea (${partKey ? '1 ' + MATERIALS[partKey].name : '12 Scraps'}): Cured Afflictions & +5 HP!`);
        updateHUD(); renderDockActions();
      };
      const doMagsWhetstone = () => {
        if (state.campSharpFights > 0) { showToast('Weapon is already sharpened for your next fight!'); return; }
        state.materials = state.materials || {};
        if ((state.materials.raw_iron || 0) > 0) state.materials.raw_iron -= 1;
        else if (state.scraps >= 10) state.scraps -= 10;
        else { showToast('Need 1 Raw Iron or 10 Scraps for Camp Whetstone!'); return; }
        state.campSharpFights = 1; AudioEngine.sfx.equip();
        showToast('🗡 Weapon sharpened (+2 attack dmg for your entire next combat)!');
        updateHUD(); renderDockActions();
      };
      const renderDockActions = () => {
        const hasPart = ['crawler_chitin', 'spitter_bile', 'ogre_tallow'].some(k => (state.materials?.[k] || 0) > 0);
        const hasIron = (state.materials?.raw_iron || 0) > 0;
        const choices = [
          { text: `🔥 Rest (+${8 + Math.floor(getStat('str')/2)*2} HP, +${8 + Math.floor(getStat('wis')/2)*2} MN, -1 Satiety)`, fn: doRest },
          { text: `📦 Open Stash Chest (Carried: ${state.scraps} • Banked: ${state.stashedScraps})`, fn: doOpenStash },
          { text: `🪙 Sell Spare Gear & Materials (${state.inventory.length} in Bag)`, fn: doOpenSell },
          { text: `🍵 Mags' Antidote Tea (${hasPart ? '1 Part' : '12 Scraps'} → Cure Afflictions +5 HP)`, fn: doMagsTea },
          { text: state.campSharpFights > 0 ? '🗡 Weapon Sharpened (+2 Dmg Next Fight ✓)' : `🗡 Mags' Whetstone (${hasIron ? '1 Raw Iron' : '10 Scraps'} → +2 Dmg Next Fight)`, disabled: state.campSharpFights > 0, fn: doMagsWhetstone },
          { text: '🚪 Leave & Explore', fn: doLeave }
        ];
        setEventUI('The Exiles\' Camp', `Kitchen Sluices Sanctuary • Discount ${disc}%`,
          `Click the <strong>campfire</strong> to Rest, the <strong>stash chest</strong> to bank Scraps, <strong>Old Mags &amp; allies</strong> to talk, or spend Raw Iron/Monster Parts on camp prep.`,
          choices);
      };

      refreshSanctuaryScene();
      renderDockActions();
    }
  },
  {
    id: 'meet_ted', districts: ['sluices', 'cellblocks'], secrecy: 3, insightNote: 'Share Blue Moss or charm Rocco to unlock The Rat Market & his story arc.', title: 'Rocco the Gun-Rat', cat: 'mystery', cue: 'blunderbuss', weight: 16,
    sensory: 'Sharp black-powder smell & quiet muttering.',
    clue: 'Scratching behind a loose grate, black-powder smoke, and muttering about soup.',
    req: () => (state.companions.ted.arcStage || 0) < 3,
    run: () => {
      const t = state.companions.ted;
      const startTedTalk = () => DialogueEngine.start('ted_arc', {
        inCamp: false, speakerX: 600, speakerY: 142,
        onDone: () => { SceneEngine.clear(); presentPathways('You part ways with Rocco for now and head back into the halls.'); }
      });
      const tedHotspot = {
        id: 'npc_ted', x: 600, y: 205, label: '🐀 Talk to Rocco', labelX: 600, labelY: 282, color: '#e0a84b',
        ttTitle: 'Rocco the Vault Rat', ttSub: `Arc ${(t.arcStage||0)+1}/3 • Bond: ${t.bond}/2`,
        ttBody: 'Click to speak with Rocco.',
        onClick: startTedTalk,
        svg: `<g transform="translate(600, 212) scale(1.45)">${stripSvgWrap(svgCompanion('ted'))}</g>`
      };
      renderActivityScene('meet_ted', 'Rocco the Gun-Rat', `<rect x="530" y="130" width="140" height="154" rx="4" fill="#090e15" stroke="#33455c" stroke-width="3"/>`, [tedHotspot]);
      startTedTalk();
    }
  },
  {
    id: 'rat_market', districts: ['sluices'], secrecy: 4, insightNote: 'Secret rat vendor stocking rare gear & the Smugglers\' Heist map.', title: 'The Rat Market', cat: 'safe', cue: 'blackmarket', weight: 22,
    linkedTo: 'Rocco the Gun-Rat',
    sensory: 'Clinking coins & hushed squeaking.',
    clue: 'Tiny lanterns behind a storm grate and the clink of stolen royal coins.',
    req: () => !!state.flags.spared_gun_rat,
    run: () => {
      const disc = getMerchantDiscount(true), p = id => Math.max(10, Math.round(ITEMS[id].price * (1 - disc / 100)));
      const doTalkFence = () => DialogueEngine.start('rat_fence', {
        speakerX: 205, speakerY: 146,
        onDone: () => EVENTS.find(e => e.id === 'rat_market').run()
      });
      const doLeave = () => { resetShopVisit(); SceneEngine.clear(); presentPathways('The rats extinguish their lanterns.'); };
      const refreshBmScene = () => renderBlackMarketScene(p, doTalkFence, buyItem, doLeave, renderDockActions);
      const doOpenSell = () => SceneEngine.openSellPanel('The Rat Market', renderDockActions, refreshBmScene);
      const renderDockActions = () => setEventUI('The Rat Market', `Secret Vendor • Discount ${disc}%`,
        'Click the <strong>Rat Fence</strong> to haggle or ask about jobs, click any <strong>rare item on the crate</strong> to view cards &amp; buy, or sell spare gear below.',
        [
          { text: '🐀 Talk to the Rat Market Fence (Haggle / Jobs / Lore)', fn: doTalkFence },
          { text: `🪙 Sell Spare Gear & Materials (${state.inventory.length} in Bag)`, fn: doOpenSell },
          { text: '🚪 Leave Rat Market', fn: doLeave }
        ], 'Rocco the Gun-Rat');

      refreshBmScene();
      renderDockActions();
      if (typeof Reactions !== 'undefined') Reactions.trigger('rat_market_first');
    }
  },
  {
    id: 'pipe_heist', districts: ['sluices', 'cellblocks'], priorityChain: true, secrecy: 4, insightNote: 'Guarded contraband cache holding Rocco\'s Sawed-Off Brass Barrel.', title: 'The Smugglers\' Heist', cat: 'combat', cue: 'heist', weight: 24,
    linkedTo: 'The Rat Market',
    sensory: 'Gunpowder smell & rattling guard spears.',
    clue: 'A guarded brass supply grate smelling of gunpowder and fresh pastries.',
    req: () => !!state.flags.heist_unlocked && !state.flags.heist_done,
    run: () => {
      const raidFn = () => { state.flags.heist_done = true; SceneEngine.clear(); startCombat('heist_guards'); };
      renderActivityScene('pipe_heist', 'The Smugglers\' Heist',
        `<rect x="520" y="190" width="130" height="94" rx="4" fill="#4f3520" stroke="#e0a84b" stroke-width="3"/>
         <g transform="translate(465, 224) scale(1.1)">${stripSvgWrap(svgEnemy('brute'))}</g>
         <g transform="translate(715, 228) scale(1.0)">${stripSvgWrap(svgEnemy('sniper'))}</g>`,
        [{ id: 'raid_crate', x: 585, y: 225, label: '⚔ Raid Contraband Cache', labelX: 585, labelY: 304, color: '#dc4c4c', ttTitle: 'Seized Syndicate Cache', ttBody: 'Defeat the guards to claim Rocco\'s Sawed-Off Brass Barrel!', onClick: raidFn, svg: `<circle cx="585" cy="236" r="24" fill="rgba(224,168,75,0.22)" stroke="#e0a84b" stroke-width="2"/>` }]);
      setEventUI('The Smugglers\' Heist', 'Chain 1 Finale', 'Two guards protect a seized contraband cache containing Rocco\'s Sawed-Off Brass Barrel!',
        [
          { text: '⚔ Raid the cache! (Guaranteed Rocco\'s Brass Barrel)', fn: raidFn },
          { text: 'Retreat for now', fn: () => { SceneEngine.clear(); presentPathways('You slip back before the guards notice.'); } }
        ], 'The Rat Market');
    }
  },
  {
    id: 'paperwork', districts: ['cellblocks'], secrecy: 4, insightNote: 'Passing WIS/CHA dialogue branches unlocks The Sealed Vault without a fight.', title: 'The Gatekeeper\'s Toll', cat: 'mystery', cue: 'seals', weight: 16,
    sensory: 'Rattling iron keys & heavy boots.',
    clue: 'Rattling iron keys, red wax seals, and armored footsteps behind a heavy gate.',
    req: () => true,
    run: () => {
      const flipDesk = () => { state.flags.filed_42b = true; DialogueEngine.clear(); SceneEngine.clear(); startCombat('clerk_blockade'); };
      const talkScribe = () => DialogueEngine.start('paperwork_scribe', { speakerX: 585, speakerY: 132 });
      renderActivityScene('paperwork', 'The Gatekeeper\'s Toll',
        `<g transform="translate(730, 224) scale(1.1)">${stripSvgWrap(svgEnemy('brute'))}</g>`,
        [
          {
            id: 'pw_scribe', x: 585, y: 185, label: '🔑 Speak to Jailer', labelX: 585, labelY: 118, color: '#38bdf8',
            ttTitle: 'Royal Jailer', ttBody: 'Challenge the old charter or bluff your way past.',
            onClick: talkScribe,
            svg: `<g transform="translate(585, 198) scale(1.15)">${stripSvgWrap(svgEnemy('clerk'))}</g>`
          },
          {
            id: 'pw_desk', x: 560, y: 262, label: '⚔ Flip Desk & Fight!', labelX: 560, labelY: 298, color: '#dc4c4c',
            ttTitle: 'Jailer\'s Desk', ttBody: 'Flip the table and launch straight into combat!',
            onClick: flipDesk,
            svg: `<rect x="495" y="242" width="130" height="44" rx="3" fill="#4f3520" stroke="#0b1017" stroke-width="2.5"/><rect x="512" y="220" width="32" height="22" fill="#e8dcc4" stroke="#0b1017" stroke-width="1.8"/><rect x="562" y="224" width="38" height="18" fill="#f5ebd6" stroke="#dc4c4c" stroke-width="1.8"/>`
          }
        ]);
      talkScribe();
    }
  },
  {
    id: 'filing_sluice', districts: ['cellblocks'], priorityChain: true, secrecy: 5, insightNote: 'Ancient sealed vault holding a Lead and the Ring of the Blind Martyr.', title: 'The Sealed Vault', cat: 'salvage', cue: 'seals', weight: 24,
    linkedTo: 'The Gatekeeper\'s Toll',
    sensory: 'Dripping blue water & wax-sealed iron drawers.',
    clue: 'An ancient iron-bound chest half-submerged in glowing blue runoff, sealed with wax.',
    req: () => !!state.flags.filed_42b && !state.flags.sluice_done,
    run: () => {
      const searchFn = () => {
        state.flags.sluice_done = true; state.inventory.push('martyr_ring'); gainXP(40); SceneEngine.clear(); awardNextLead();
        setEventUI('Vault Unsealed!', 'Loot Claimed', 'Recovered a <strong>Lead</strong> and the <strong>Ring of the Blind Martyr</strong>!',
          [{ text: '🚪 Continue Exploring →', fn: () => { hideLootShowcase(); presentPathways('You pocket the relic and step back into the corridor.'); } }]);
        if (typeof showLootShowcase === 'function') {
          showLootShowcase({ kind: 'chest', title: '📦 THE SEALED VAULT', subtitle: 'Centuries-Old Reliquary Opened', xpGain: 40, items: ['martyr_ring'], leadAwarded: true });
        }
      };
      if (typeof Reactions !== 'undefined') Reactions.trigger('race_stonework');
      renderActivityScene('filing_sluice', 'The Sealed Vault',
        `<ellipse cx="560" cy="296" rx="180" ry="18" fill="#38bdf8" opacity="0.16"/>`,
        [{
          id: 'sluice_cab', x: 560, y: 200, label: '🔍 Open Vault Chest', labelX: 560, labelY: 298, color: '#e0a84b',
          ttTitle: 'Sealed Vault Chest', ttBody: 'Guaranteed Lead + Ring of the Blind Martyr!',
          onClick: searchFn,
          svg: `<rect x="495" y="128" width="130" height="156" rx="5" fill="#283546" stroke="#e0a84b" stroke-width="3"/><line x1="495" y1="180" x2="625" y2="180" stroke="#0b1017" stroke-width="3"/><line x1="495" y1="232" x2="625" y2="232" stroke="#0b1017" stroke-width="3"/><circle cx="560" cy="154" r="8" fill="#dc4c4c"/><circle cx="560" cy="206" r="8" fill="#e0a84b"/>`
        }]);
      setEventUI('The Sealed Vault', 'Chain 2 Finale', 'The Jailer\'s key unlocks a centuries-old vault predating the palace. Click the chest to search it.',
        [{ text: '🔍 Search the sealed vault (Lead + Ring of the Blind Martyr!)', fn: searchFn }], 'The Gatekeeper\'s Toll');
    }
  },
  {
    id: 'meet_gregory', districts: ['crypts', 'sluices'], secrecy: 3, insightNote: 'Debate theology or share moss to advance Brother Gregory\'s story arc.', title: 'The Confused Confessional', cat: 'mystery', cue: 'barrel_monk', weight: 15,
    sensory: 'Earnest whispering & warm beeswax.',
    clue: 'Earnest, confused chanting echoing from an overturned barrel.',
    req: () => (state.companions.gregory.arcStage || 0) < 3,
    run: () => {
      const g = state.companions.gregory;
      const startGregTalk = () => DialogueEngine.start('gregory_arc', {
        inCamp: false, speakerX: 600, speakerY: 134,
        onDone: () => { SceneEngine.clear(); presentPathways('Brother Gregory waves benedictions as you step back into the pipes.'); }
      });
      renderActivityScene('meet_gregory', 'The Confused Confessional',
        `<ellipse cx="600" cy="248" rx="76" ry="38" fill="#5e3e26" stroke="#0b1017" stroke-width="3"/>`,
        [{
          id: 'npc_greg', x: 600, y: 192, label: '✝ Talk to Brother Gregory', labelX: 600, labelY: 294, color: '#a774e8',
          ttTitle: 'Brother Gregory', ttSub: `Arc ${(g.arcStage||0)+1}/3 • Bond: ${g.bond}/2`, ttBody: 'Click to speak with the tattered monk.',
          onClick: startGregTalk,
          svg: `<g transform="translate(600, 200) scale(1.38)">${stripSvgWrap(svgCompanion('gregory'))}</g>`
        }]);
      startGregTalk();
    }
  },
  {
    id: 'shrine', districts: ['crypts'], secrecy: 3, insightNote: 'Recharges Refillable Vials automatically; meditating reveals the Reliquary.', title: 'The Weeping Shrine', cat: 'safe', cue: 'shrine', weight: 15,
    linkedTo: 'The Confused Confessional',
    sensory: 'Soft brass bell chimes & damp candle smoke.',
    clue: 'A faint chime of damp brass bells and the smell of wet candle wax.',
    req: () => true,
    run: () => {
      state.inSanctuary = true; state.roomsSinceCamp = 0;
      state.vialCharges.holy_grease = 1;
      clearAllAfflictions(false);
      AudioEngine.sfx.chime();
      const linked = state.flags.met_gregory ? 'The Confused Confessional' : null;
      const medFn = () => statCheck('wis', 3, () => { state.flags.reliquary_unlocked = true; healHero(0, 6); gainXP(25); SceneEngine.clear(); presentPathways('A hidden chant points to the Soot-Stained Reliquary!'); }, () => { SceneEngine.clear(); presentPathways('A cold drop lands in your ear.'); });
      const tossFn = () => { if (state.scraps < 5) { showToast('Need 5 Scraps to toss an offering!'); return; } state.scraps -= 5; healHero(10, 10); gainXP(20); AudioEngine.sfx.chime(); SceneEngine.clear(); presentPathways('The statue winks at your 5-Scrap offering! (+10 HP, +10 MN, +20 XP)'); };
      const leaveFn = () => { SceneEngine.clear(); presentPathways('You leave The Weeping Shrine behind.'); };

      renderActivityScene('shrine', 'The Weeping Shrine', '', [
        {
          id: 'shrine_statue', x: 480, y: 165, label: '👁 Meditate (WIS 3+)', labelX: 480, labelY: 256, color: '#38bdf8',
          ttTitle: 'Weeping Stone Statue', ttSub: 'WIS 3+ • Vials Recharged!', ttBody: 'Meditate for +6 MN, +25 XP & unlock the Soot-Stained Reliquary.',
          onClick: medFn,
          svg: `<path d="M446 244 L454 146 Q480 116 506 146 L514 244 Z" fill="#64748b" stroke="#0b1017" stroke-width="3"/><circle cx="480" cy="122" r="20" fill="#7c8ea3" stroke="#0b1017" stroke-width="2.5"/><circle cx="480" cy="122" r="30" fill="none" stroke="#e0a84b" stroke-width="2" stroke-dasharray="4 3"/>`
        },
        {
          id: 'shrine_basin', x: 675, y: 248, label: '🪙 Offer 5 Scraps', labelX: 675, labelY: 306, color: '#e0a84b',
          ttTitle: 'Mossy Coin Basin', ttSub: '5 Scraps • Guaranteed', ttBody: 'Toss a Scrap for +10 HP & +10 MN!',
          onClick: tossFn,
          svg: `<ellipse cx="675" cy="258" rx="54" ry="18" fill="#16485e" stroke="#38bdf8" stroke-width="3"/><circle cx="662" cy="256" r="4" fill="#fde047"/><circle cx="688" cy="260" r="3.5" fill="#fde047"/>`
        },
        {
          id: 'shrine_secret_skull', x: 706, y: 244, label: '',
          disabled: (state.secretsFound || []).includes('shrine_skull'),
          ttTitle: 'Cracked Mossy Skull', ttSub: 'Half-buried near the basin...',
          ttBody: 'Something golden glints inside the mossy eye socket.',
          onClick: () => {
            state.secretsFound = state.secretsFound || [];
            if (state.secretsFound.includes('shrine_skull')) return;
            state.secretsFound.push('shrine_skull');
            state.materials = state.materials || {};
            state.materials.sun_brass = (state.materials.sun_brass || 0) + 1;
            state.mossBag.neon = (state.mossBag.neon || 0) + 1;
            AudioEngine.sfx.chime(); updateHUD();
            SceneEngine.showBubble(680, 195, 'Hidden Offering!', 'You slip +1 ancient Sun-Brass shard & +1 Weeping Neon Moss from beneath the skull!');
            showToast('🔍 Secret Found: Cracked Shrine Skull (+1 Sun-Brass, +1 Neon Moss)!');
          },
          svg: pngSvgLayer('assets/art/secrets/shrine_skull.png', 690, 228, 32, 30, `<ellipse cx="706" cy="242" rx="12" ry="10" fill="#cbd5e1" stroke="#38bdf8" stroke-width="1.5"/><circle cx="702" cy="241" r="2.2" fill="#0b1017"/><circle cx="710" cy="241" r="2.2" fill="#e0a84b"/>`)
        },
        {
          id: 'shrine_leave', x: 878, y: 205, label: '🚪 Move On', labelX: 874, labelY: 286, color: '#94a3b8',
          ttTitle: 'Leave Shrine', ttBody: 'Continue exploring.',
          onClick: leaveFn,
          svg: `<path d="M842 276 L842 162 Q878 124 914 162 L914 276 Z" fill="#080c12" stroke="#33455c" stroke-width="2.5"/>`
        }
      ]);

      setEventUI('The Weeping Shrine', 'Landmark Shrine • Vials Recharged', 'An ancient mossy statue weeping clear blue water into a basin. Click the <strong>Statue</strong> to meditate or the <strong>Basin</strong> to toss a coin!',
        [
          { text: '👁 [WIS 3+] Meditate (+6 MN, +25 XP, Unlocks Reliquary)', fn: medFn },
          { text: '🪙 Offer 5 Scraps into the Basin (+10 HP, +10 MN, +20 XP)', fn: tossFn },
          { text: 'Move on', fn: leaveFn }
        ], linked);
    }
  },
  {
    id: 'reliquary', districts: ['crypts'], priorityChain: true, secrecy: 5, insightNote: 'Reliquary Zealot guarding the rare Soot-Stained Relic Censer.', title: 'The Soot-Stained Reliquary', cat: 'combat', cue: 'reliquary', weight: 24,
    linkedTo: 'The Weeping Shrine',
    sensory: 'Heavy incense smoke & rhythmic chanting.',
    clue: 'Heavy incense smoke and rhythmic chanting behind a charred iron grille.',
    req: () => !!state.flags.reliquary_unlocked && !state.flags.reliquary_done,
    run: () => {
      const fightFn = () => { state.flags.reliquary_done = true; SceneEngine.clear(); startCombat('reliquary_boss'); };
      renderActivityScene('reliquary', 'The Soot-Stained Reliquary', '', [
        {
          id: 'rel_zealot', x: 610, y: 205, label: '⚔ Challenge Zealot', labelX: 610, labelY: 298, color: '#dc4c4c',
          ttTitle: 'Reliquary Zealot', ttBody: 'Defeat the Zealot for the guaranteed Soot-Stained Relic Censer!',
          onClick: fightFn,
          svg: `<g transform="translate(610, 212) scale(1.35)">${stripSvgWrap(svgEnemy('zealot'))}</g>`
        }
      ]);
      setEventUI('The Soot-Stained Reliquary', 'Chain 3 Mini-Boss', 'A Reliquary Zealot guards the Soot-Stained Relic Censer! Click the Zealot to challenge him.',
        [
          { text: '⚔ Challenge the Zealot! (Guaranteed Relic Censer)', fn: fightFn },
          { text: 'Retreat', fn: () => { SceneEngine.clear(); presentPathways('You back away from the incense.'); } }
        ], 'The Weeping Shrine');
    }
  },
  {
    id: 'grease_seep_moss', districts: ['sluices'], secrecy: 2, insightNote: 'Sluices Wall-Moss: Reliable source of Oily Wall-Moss (Slow-Hunger for cross-district travel)!', title: 'The Grease-Seep Alcove', cat: 'salvage', cue: 'moss_blue', weight: 15,
    sensory: 'Warm oily sheen & slick green-blue moss on hot pipes.',
    clue: 'Steaming copper kitchen pipes coated in slick Oily Wall-Moss and fresh Blue Moss.',
    req: () => true,
    run: () => {
      startWallMossRoom('grease_seep_moss', 'The Grease-Seep Alcove', 'blue', [
        { mossId: 'sludge', qty: 1, xp: 20, x: 285, y: 210, spot: 'Warm Grease Pipe', picked: false },
        { mossId: 'blue', qty: 2, xp: 15, x: 485, y: 196, spot: 'Cool Mortar Crack', picked: false },
        { mossId: 'sludge', qty: 1, xp: 24, x: 685, y: 136, spot: 'High Drip Flange', check: { stat: 'dex', dc: 3, failDmg: 3, failMsg: 'Slipped on warm bacon grease!' }, picked: false }
      ]);
    }
  },
  {
    id: 'blue_alcove', districts: ['sluices', 'crypts'], secrecy: 2, insightNote: 'Rich wall-moss harvest with low risk.', title: 'Blue Moss Alcove', cat: 'salvage', cue: 'moss_blue', weight: 15,
    sensory: 'Cool damp stone & faintly sweet air.',
    clue: 'A cold draft, wet stone, and a weirdly sweet bioluminescent blue glow.',
    req: () => true,
    run: () => {
      startWallMossRoom('blue_alcove', 'Blue Moss Alcove', 'blue', [
        { mossId: 'blue', qty: 2, xp: 15, x: 280, y: 214, spot: 'Low Masonry Wall', picked: false },
        { mossId: 'rot', qty: 1, xp: 15, x: 470, y: 196, spot: 'Damp Corner Crevice', picked: false },
        { mossId: 'sludge', qty: 1, xp: 25, x: 675, y: 128, spot: 'Oily Overhead Ledge', check: { stat: 'str', dc: 3, failDmg: 3, failMsg: 'Scraped your knuckles prying the slick stone!' }, picked: false }
      ]);
    }
  },
  {
    id: 'weeping_sump', districts: ['crypts'], secrecy: 3, insightNote: 'Rare Neon & Gorge-Spore mosses plus a hidden drain Lead.', title: 'The Weeping Drain-Sump', cat: 'salvage', cue: 'moss_sump', weight: 14,
    sensory: 'Low violet hum & boiled gravy aroma.',
    clue: 'A low violet hum vibrating through the floor and the smell of boiled gravy.',
    req: () => true,
    run: () => {
      startWallMossRoom('weeping_sump', 'The Weeping Drain-Sump', 'sump', [
        { mossId: 'rot', qty: 1, xp: 16, x: 275, y: 218, spot: 'Glossy Rim Stone', picked: false },
        { mossId: 'gorge', qty: 1, xp: 28, x: 485, y: 194, spot: 'Churning Sump Ledge', leadChance: 0.7, check: { stat: 'dex', dc: 3, failDmg: 3, failMsg: 'A burst of cold grease splashes over your boots!' }, picked: false },
        { mossId: 'neon', qty: 1, xp: 30, x: 695, y: 130, spot: 'High Humming Vent', check: { stat: 'dex', dc: 3, failDmg: 4, failMsg: 'Slipped on wet moss reaching for the neon tendrils!' }, picked: false }
      ]);
    }
  },
  {
    id: 'ogre_toll', districts: ['sluices'], secrecy: 2, insightNote: 'Frontline Ogre + Backline Crossbow Rat; talk, bluff, or gain a WIS combat opener.', title: 'The Soup-Spoon Toll', cat: 'combat', cue: 'ogre', weight: 15,
    sensory: 'Heavy metallic clanking & greasy stew smell.',
    clue: 'Heavy metallic clanking, greasy stew smell, and a rat reloading in the shadows.',
    req: () => true,
    run: () => {
      const fightFn = () => { DialogueEngine.clear(); SceneEngine.clear(); startCombat('ogre_toll'); };
      const talkOgre = () => DialogueEngine.start('ogre_toll', { speakerX: 560, speakerY: 132 });
      renderActivityScene('ogre_toll', 'The Soup-Spoon Toll',
        `<g transform="translate(745, 224) scale(1.0)">${stripSvgWrap(svgEnemy('sniper'))}</g>`,
        [{
          id: 'ogre_npc', x: 560, y: 205, label: '⚔ Fight Ogre Now', labelX: 560, labelY: 294, color: '#dc4c4c',
          ttTitle: 'Soup-Spoon Ogre', ttBody: 'Click to attack immediately, or talk below.',
          onClick: fightFn,
          svg: `<g transform="translate(560, 206) scale(1.42)">${stripSvgWrap(svgEnemy('ogre'))}</g>`
        }]);
      talkOgre();
    }
  },
  {
    id: 'crawler_ambush', districts: ['crypts', 'cellblocks'], secrecy: 3, insightNote: '3-enemy surround ambush (Crawlers + Spitter)! Vault-Swap out of the pincer.', title: 'Lumpy Pipe-Crawler Nest', cat: 'combat', cue: 'claws', weight: 18,
    sensory: 'Wet squelching overhead & drifting spores.',
    clue: 'Wet squelching overhead, dark claw marks, and violet spores drifting down.',
    req: () => true,
    run: () => {
      const fightFn = () => { SceneEngine.clear(); startCombat('crawler_ambush'); };
      renderActivityScene('crawler_ambush', 'Lumpy Pipe-Crawler Nest',
        `<g transform="translate(730, 215) scale(1.1)">${stripSvgWrap(svgEnemy('spitter'))}</g>`,
        [{
          id: 'crawler_npc', x: 545, y: 222, label: '⚔ Engage Nest', labelX: 545, labelY: 296, color: '#dc4c4c',
          ttTitle: 'Armored Crawler & Spitter', ttBody: 'Click to fight, or roll past with DEX 4+ below.',
          onClick: fightFn,
          svg: `<g transform="translate(545, 224) scale(1.3)">${stripSvgWrap(svgEnemy('crawler'))}</g>`
        }]);
      setEventUI('Lumpy Pipe-Crawler Nest', 'Multi-Enemy Ambush', 'An Armored Crawler drops in front while a Spore-Spitter lurks in the backline!',
        [
          { text: '⚔ Stand and fight!', fn: fightFn },
          { text: '⚡ [DEX 4+] Roll past the ambush (+30 XP)', mustMeet: true, fn: () => statCheck('dex', 4, () => { gainXP(30); SceneEngine.clear(); presentPathways('Vaulted past cleanly!'); }, () => { fightFn(); }, { mustMeet: true }) }
        ]);
    }
  },
  {
    id: 'rat_patrol', districts: ['sluices', 'cellblocks'], secrecy: 3, insightNote: '3-enemy Chute-Rat pack (1 Crawler + 2 Crossbow Rats) — Push/Pull & AOE shine here!', title: 'Chute-Rat Ambush Pack', cat: 'combat', cue: 'rats', weight: 17,
    sensory: 'Clicking crossbow latches & chittering down the hall.',
    clue: 'A narrow stone corridor echoing with twin crossbow clicks and claws scraping ahead.',
    req: () => true,
    run: () => {
      const fightFn = () => { SceneEngine.clear(); startCombat('rat_pack'); };
      renderActivityScene('rat_patrol', 'Chute-Rat Ambush Pack',
        `<g transform="translate(755, 224) scale(1.0)">${stripSvgWrap(svgEnemy('sniper'))}</g>
         <g transform="translate(645, 232) scale(0.95)">${stripSvgWrap(svgEnemy('sniper'))}</g>`,
        [{
          id: 'rp_lead', x: 510, y: 238, label: '⚔ Engage Pack (3 Foes)', labelX: 510, labelY: 298, color: '#dc4c4c',
          ttTitle: 'Chute-Rat Pack (3 Enemies)', ttBody: '1 Chute-Crawler + 2 Crossbow Rats! Click to fight.',
          onClick: fightFn,
          svg: `<g transform="translate(510, 240) scale(1.12)">${stripSvgWrap(svgEnemy('crawler'))}</g>`
        }]);
      setEventUI('Chute-Rat Ambush Pack', '3-Enemy Combat',
        'A starving Chute-Crawler scrambles in front while <strong>two Crossbow Rats</strong> take aim down the 5-tile corridor!',
        [
          { text: '⚔ Charge the pack! (3 Enemies • High Scrap & Tactical Gear)', fn: fightFn },
          { text: '💬 [CHA 3+] Shout "ROYAL INSPECTION!" down the grate to slip past (+25 XP)', mustMeet: true, fn: () => statCheck('cha', 3, () => { gainXP(25); SceneEngine.clear(); presentPathways('The rats scatter in panic while you stroll past!'); }, () => { fightFn(); }, { mustMeet: true }) }
        ]);
    }
  },
  {
    id: 'iron_seam', districts: ['cellblocks'], secrecy: 2, insightNote: 'Exposed Raw Iron seam — STR mines the most metal; DEX & WIS salvage hidden seams.', title: 'The Rusted Iron Seam', cat: 'salvage', cue: 'ore', weight: 14,
    sensory: 'Metallic tang & flaking iron veins along the wall.',
    clue: 'A cracked stone wall glittering with raw iron seams and loose metal chips.',
    req: () => true,
    run: () => {
      state.materials = state.materials || { raw_iron: 0, sun_brass: 0, singing_stone: 0, crawler_chitin: 0, spitter_bile: 0, ogre_tallow: 0 };
      const dwarfExtra = state.hero.raceId === 'dwarf' ? 1 : 0;
      const showOreLoot = (title, body, xp, scraps, materials) => {
        SceneEngine.clear();
        setEventUI(title, 'Materials Gathered', body,
          [{ text: '🚪 Continue Exploring →', fn: () => { hideLootShowcase(); presentPathways('You stow the ore and move deeper into the pit.'); } }]);
        if (typeof showLootShowcase === 'function') showLootShowcase({ kind: 'ore', title, subtitle: 'The Rusted Iron Seam', xpGain: xp, scraps, materials });
      };
      const mineFn = () => statCheck('str', 3, () => {
        const amt = 2 + dwarfExtra;
        state.materials.raw_iron += amt;
        AudioEngine.sfx.thud(); gainXP(20);
        if (typeof Reactions !== 'undefined') Reactions.trigger('race_stonework');
        showOreLoot('⛏ Main Vein Mined!', `Mined +${amt} Raw Iron for Chapter II forging!`, 20, 0, [{ id: 'raw_iron', qty: amt }]);
      }, () => {
        state.materials.raw_iron += 1; damageHero(2);
        showOreLoot('⛏ Rough Chip (-2 HP)', 'Strained your grip (-2 HP), but still chipped loose +1 Raw Iron.', 0, 0, [{ id: 'raw_iron', qty: 1 }]);
      });
      const pryFn = () => statCheck('dex', 3, () => {
        state.materials.raw_iron += 1; state.scraps += 8;
        AudioEngine.sfx.coin(); gainXP(18);
        showOreLoot('⚡ Clean Salvage!', 'Pried loose +1 Raw Iron & +8 Scraps cleanly!', 18, 8, [{ id: 'raw_iron', qty: 1 }]);
      }, () => { SceneEngine.clear(); presentPathways('Your tool slipped off the wet stone.'); });
      const luckFn = () => statCheck('wis', 3, () => {
        state.materials.raw_iron += 1;
        if (Math.random() < 0.45) {
          state.materials.sun_brass += 1; AudioEngine.sfx.chime(); gainXP(25);
          showOreLoot('🍀 Ancient Vein Jackpot!', 'Found +1 Raw Iron AND a gleaming chunk of ancient Sun-Brass!', 25, 0, [{ id: 'raw_iron', qty: 1 }, { id: 'sun_brass', qty: 1 }]);
        } else {
          state.scraps += 14; AudioEngine.sfx.coin(); gainXP(20);
          showOreLoot('🍀 Hidden Stash!', 'Found +1 Raw Iron & 14 tucked-away Scraps!', 20, 14, [{ id: 'raw_iron', qty: 1 }]);
        }
      }, () => { SceneEngine.clear(); presentPathways('Nothing behind the crack but damp cobwebs.'); });
      const leaveFn = () => { SceneEngine.clear(); presentPathways('You leave the iron seam behind.'); };

      renderIronSeamScene(mineFn, pryFn, luckFn, leaveFn);
      setEventUI('The Rusted Iron Seam', 'Gathering Room • Raw Iron',
        `Exposed veins of <strong>Raw Iron</strong> glint in the damp masonry. Click a vein on the wall to gather forging metal for Chapter II (or sell at camp for Scraps).${dwarfExtra ? ' <em>(Dwarf: +1 bonus iron!)</em>' : ''}`,
        [
          { text: `⛏ [STR 3+] Mine the Main Vein (+${2 + dwarfExtra} Raw Iron, +20 XP)`, fn: mineFn },
          { text: '⚡ [DEX 3+] Pry Loose Shards (+1 Raw Iron, +8 Scraps, +18 XP)', fn: pryFn },
          { text: '👁 [WIS 3+] Inspect Cracked Masonry (+1 Raw Iron & Ancient Sun-Brass)', fn: luckFn },
          { text: '🚪 Move On', fn: leaveFn }
        ]);
    }
  },
  {
    id: 'pantry_valve', districts: ['sluices'], secrecy: 4, insightNote: 'Multi-stat kitchen chute stuffed with armor, light blades, and a Lead.', title: 'Locked Royal Pantry Valve', cat: 'salvage', cue: 'pantry', weight: 15,
    sensory: 'Stale bread scent & heavy brass fittings.',
    clue: 'A heavy brass wheel-lock bolted into the wall, smelling of stale bread.',
    req: () => true,
    run: () => {
      const showPantryLoot = (title, xp, scraps, items, gotLead) => {
        SceneEngine.clear();
        setEventUI(title, 'Loot Claimed', 'You pulled fresh contraband straight out of the palace pantry chute!',
          [{ text: '🚪 Continue Exploring →', fn: () => { hideLootShowcase(); presentPathways('You leave the brass valve behind.'); } }]);
        if (typeof showLootShowcase === 'function') showLootShowcase({ kind: 'chest', title, subtitle: 'Royal Pantry Valve Looted', xpGain: xp, scraps, items, leadAwarded: gotLead });
      };
      const wheelFn = () => statCheck('str', 4, () => { state.inventory.push('stale_hardtack', 'soup_pot'); gainXP(30); showPantryLoot('📦 Pantry Valve Wrenched Open!', 30, 0, ['soup_pot', 'stale_hardtack'], false); }, () => {}, { allowStrain: true, highValue: true });
      const lockFn = () => statCheck('dex', 5, () => { state.inventory.push('pastry_knife', 'rusted_shiv'); gainXP(35); awardNextLead(); showPantryLoot('📦 Service Lock Picked Clean!', 35, 0, ['pastry_knife', 'rusted_shiv'], true); }, () => {}, { allowStrain: true, highValue: true });
      const kickFn = () => statCheck('cha', 4, () => { state.scraps += 18; state.inventory.push('squeaky_boots', 'rat_leggings'); gainXP(25); showPantryLoot('📦 Chef Impersonation Haul!', 25, 18, ['squeaky_boots', 'rat_leggings'], false); }, () => {}, { allowStrain: true, highValue: true });
      const leaveFn = () => { SceneEngine.clear(); presentPathways('Moved on.'); };

      renderActivityScene('pantry_valve', 'Locked Royal Pantry Valve',
        `<rect x="370" y="92" width="380" height="196" rx="8" fill="#182230" stroke="#475569" stroke-width="3.5"/>`,
        [
          {
            id: 'pv_wheel', x: 470, y: 185, label: '💪 Wrench Wheel (STR 4+)', labelX: 470, labelY: 268, color: '#dc4c4c',
            ttTitle: 'Heavy Brass Wheel', ttSub: 'STR 4+', ttBody: 'Force open for Dented Soup Pot + Hardtack.',
            onClick: wheelFn,
            svg: `<circle cx="470" cy="185" r="42" fill="none" stroke="#e0a84b" stroke-width="8"/><line x1="430" y1="185" x2="510" y2="185" stroke="#e0a84b" stroke-width="6"/><line x1="470" y1="145" x2="470" y2="225" stroke="#e0a84b" stroke-width="6"/><circle cx="470" cy="185" r="11" fill="#5e4414" stroke="#e0a84b" stroke-width="2.5"/>`
          },
          {
            id: 'pv_lock', x: 605, y: 175, label: '⚡ Pick Lock (DEX 5+)', labelX: 605, labelY: 238, color: '#45b572',
            ttTitle: 'Rusted Service Keyhole', ttSub: 'DEX 5+ (Can Force w/ Strain)', ttBody: 'Pick cleanly for Serrated Pastry Knife, Shiv & a Lead!',
            onClick: lockFn,
            svg: `<rect x="582" y="148" width="46" height="58" rx="6" fill="#2c3e54" stroke="#cbd5e1" stroke-width="2.5"/><circle cx="605" cy="170" r="7" fill="#080c12"/><polygon points="601,174 609,174 612,192 598,192" fill="#080c12"/>`
          },
          {
            id: 'pv_secret_latch', x: 404, y: 122, label: '',
            ttTitle: 'Crooked Brass Masonry Latch', ttSub: state.flags.pastry_clue ? '★ Matches Barnaby\'s hint!' : 'An odd loose latch in the stone...',
            ttBody: 'Click to pry open a concealed service chute behind the pantry wall!',
            onClick: () => openDumbwaiterSecretChamber(),
            svg: pngSvgLayer('assets/art/secrets/dumbwaiter_latch.png', 386, 108, 36, 28, `<rect x="390" y="112" width="28" height="20" rx="3" fill="#4f3520" stroke="#e0a84b" stroke-width="1.8" transform="rotate(6 404 122)"/><circle cx="404" cy="122" r="4" fill="#fde047" opacity="0.85"/>`)
          },
          {
            id: 'pv_pipe', x: 705, y: 202, label: '💬 Bark Orders (CHA 4+)', labelX: 705, labelY: 274, color: '#a774e8',
            ttTitle: 'Kitchen Voice-Pipe', ttSub: 'CHA 4+ (Can Force w/ Strain)', ttBody: 'Kick for 18 Scraps, Squeaky Boots & Tunnel-Runner Breeches!',
            onClick: kickFn,
            svg: `<rect x="688" y="102" width="32" height="156" rx="4" fill="#475569" stroke="#0b1017" stroke-width="2.5"/><rect x="682" y="176" width="44" height="14" rx="2" fill="#64748b"/>`
          }
        ]);

      setEventUI('Locked Royal Pantry Valve', 'Interactive Salvage Wall', 'Click the <strong>Brass Wheel</strong> (STR), <strong>Keyhole</strong> (DEX), or <strong>Voice-Pipe</strong> (CHA) directly on the service wall!',
        [
          { text: '💪 [STR 4+] Wrench wheel (Soup Pot + Hardtack)', allowStrain: true, fn: wheelFn },
          { text: '⚡ [DEX 5+] Pick high-security lock (Pastry Knife, Shiv & Lead)', allowStrain: true, fn: lockFn },
          { text: '💬 [CHA 4+] Bark royal chef orders into pipe (Boots + Breeches + Scraps)', allowStrain: true, fn: kickFn },
          { text: 'Leave it', fn: leaveFn }
        ]);
    }
  },
  {
    id: 'guardroom', districts: ['cellblocks'], secrecy: 2, insightNote: 'Cellblocks Sanctuary: Stash Scraps, sharpen weapons (+2 dmg next fight) & take a quick breather.', title: 'Hidden Guardroom', cat: 'safe', cue: 'guardroom', weight: 15,
    sensory: 'Dry straw, cold iron racks & a shuttered lantern.',
    clue: 'A forgotten turnkey\'s bunkroom tucked behind a rusted iron door.',
    req: () => true,
    run: () => {
      state.inSanctuary = true; state.roomsSinceCamp = 0; saveCampaign(true);
      const doRest = () => { healHero(7 + Math.floor(getStat('str')/2)*2, 6 + Math.floor(getStat('wis')/2)*2); state.satiety = Math.max(1, state.satiety - 1); saveCampaign(true); SceneEngine.clear(); presentPathways('You catch a quiet breather in the hidden guardroom.'); };
      const doSharp = () => {
        if (state.campSharpFights > 0) { showToast('Already sharpened for your next fight!'); return; }
        state.materials = state.materials || {};
        if ((state.materials.raw_iron || 0) > 0) state.materials.raw_iron -= 1;
        else if (state.scraps >= 8) state.scraps -= 8;
        else { showToast('Need 1 Raw Iron or 8 Scraps for the grindstone!'); return; }
        state.campSharpFights = 1; AudioEngine.sfx.equip();
        showToast('🗡 Grindstone Honed! +2 dmg on every hit in your next combat!');
        updateHUD(); renderDock();
      };
      const doLeave = () => { state.inSanctuary = false; SceneEngine.clear(); presentPathways('You unbolt the iron door and re-enter The Old Cellblocks.'); };
      const doStash = () => SceneEngine.openStashPanel(renderDock, renderScene);
      const renderScene = () => renderActivityScene('guardroom', 'Hidden Guardroom',
        `<rect x="340" y="138" width="240" height="148" rx="6" fill="#182230" stroke="#475569" stroke-width="3"/>`,
        [
          { id: 'gr_bunk', x: 425, y: 220, label: '🛏 Quick Rest', labelX: 425, labelY: 286, color: '#45b572', ttTitle: 'Guard Bunk', ttBody: 'Restore HP & MN (-1 Satiety).', onClick: doRest, svg: `<rect x="370" y="216" width="110" height="36" rx="4" fill="#4a3828" stroke="#0b1017" stroke-width="2.5"/><rect x="378" y="206" width="32" height="14" rx="3" fill="#cbd5e1"/>` },
          { id: 'gr_stone', x: 540, y: 215, label: '🗡 Grindstone', labelX: 540, labelY: 286, color: '#e0a84b', ttTitle: 'Iron Grindstone', ttBody: 'Spend 1 Raw Iron or 8 Scraps for +2 attack dmg next combat.', onClick: doSharp, svg: `<circle cx="540" cy="218" r="24" fill="#64748b" stroke="#0b1017" stroke-width="2.5"/><circle cx="540" cy="218" r="6" fill="#e0a84b"/>` },
          { id: 'gr_stash', x: 665, y: 222, label: `📦 Stash (${state.stashedScraps})`, labelX: 665, labelY: 286, color: '#38bdf8', ttTitle: 'Cellblock Lockbox', ttBody: 'Bank Scraps safely from Strikes.', onClick: doStash, svg: `<rect x="632" y="208" width="66" height="44" rx="4" fill="#334155" stroke="#e0a84b" stroke-width="2.2"/>` }
        ]);
      const renderDock = () => {
        const hasIron = (state.materials?.raw_iron || 0) > 0;
        setEventUI('Hidden Guardroom', 'Old Cellblocks Sanctuary',
          'A bolted turnkey alcove with a rusted grindstone, a safe lockbox, and dry bunks. <em>(Safe to swap bonded companions here too!)</em>',
          [
            { text: `🛏 Quick Rest (+${7 + Math.floor(getStat('str')/2)*2} HP, +${6 + Math.floor(getStat('wis')/2)*2} MN, -1 Satiety)`, fn: doRest },
            { text: state.campSharpFights > 0 ? '🗡 Blade Honed (+2 Dmg Next Fight ✓)' : `🗡 Use Grindstone (${hasIron ? '1 Raw Iron' : '8 Scraps'} → +2 Dmg Next Fight)`, disabled: state.campSharpFights > 0, fn: doSharp },
            { text: `📦 Open Lockbox Stash (Carried: ${state.scraps} • Banked: ${state.stashedScraps})`, fn: doStash },
            { text: '🚪 Step Back Into The Old Cellblocks', fn: doLeave }
          ]);
      };
      renderScene(); renderDock();
    }
  },
  {
    id: 'pastry_taster', districts: ['sluices'], secrecy: 2, insightNote: 'Helpful Royal Pastry-Taster hiding in a bread-alcove — knows the secret Dumbwaiter Vault clue!', title: 'Lost Royal Pastry-Taster', cat: 'mystery', cue: 'pastry_taster', weight: 15,
    sensory: 'Frantic whispering, flour dust & nervous chewing.',
    clue: 'A crumpled white chef\'s hat poking out of a recessed bread-pipe alcove.',
    req: () => !state.flags.pastry_taster_done,
    run: () => {
      const revealSecret = (methodTxt) => {
        state.flags.pastry_taster_done = true;
        state.flags.pastry_clue = true;
        gainXP(25);
        SceneEngine.showBubble(560, 155, 'Chef Barnaby', '"Bless you! Listen—next time you hit the <strong>Locked Royal Pantry Valve</strong>, look at the upper-left masonry for a <strong>crooked brass latch</strong>. Jailers never spot it—it drops straight into the Monarch\'s <strong>Forgotten Dumbwaiter Vault</strong>!"');
        setEventUI('Barnaby\'s Secret Tip', 'Secret Passage Clue Unlocked!',
          `${methodTxt}<br><br><em>Clue Logged:</em> Inside the <strong>Locked Royal Pantry Valve</strong> (Kitchen Sluices), click the unhighlighted <strong>crooked brass latch</strong> on the upper-left wall!`,
          [{ text: '🚪 Thank Barnaby & Continue →', fn: () => { SceneEngine.clear(); presentPathways('You commit Barnaby\'s brass-latch tip to memory.'); } }]);
      };
      const shareMoss = () => {
        if ((state.mossBag.blue || 0) <= 0) { showToast('No Blue Wall-Moss left to share!'); return; }
        state.mossBag.blue--; updateHUD();
        revealSecret('You hand Barnaby a clump of glowing Blue Moss. He sniffs it, cries "Notes of damp mint!", and whispers his kitchen secret.');
      };
      const chatCha = () => statCheck('cha', 3, () => {
        revealSecret('You promise to put in a good word about his strudel technique if you ever escape.');
      }, () => {
        state.flags.pastry_taster_done = true; state.flags.pastry_clue = true;
        SceneEngine.clear(); presentPathways('Barnaby squeaks and ducks deeper into the pipe, dropping a napkin reading: "UPPER-LEFT BRASS LATCH AT PANTRY VALVE."');
      });
      renderActivityScene('pastry_taster', 'Lost Royal Pastry-Taster',
        `<rect x="470" y="130" width="180" height="150" rx="10" fill="#1a2230" stroke="#475569" stroke-width="3"/>`,
        [{
          id: 'pt_npc', x: 560, y: 210, label: '👨‍🍳 Talk to Barnaby', labelX: 560, labelY: 288, color: '#e0a84b',
          ttTitle: 'Barnaby (Exiled Pastry-Taster)', ttBody: 'Dropped down the chute for calling the Monarch\'s tart "slightly soggy."',
          onClick: chatCha,
          svg: `<g stroke="#0b1017" stroke-width="2.2"><path d="M532 272 L540 202 Q560 190 580 202 L588 272 Z" fill="#e2e8f0"/><circle cx="560" cy="184" r="16" fill="#e0b494"/><path d="M542 172 Q536 144 560 142 Q584 144 578 172 Z" fill="#f8fafc"/><circle cx="554" cy="183" r="2" fill="#0b1017"/><circle cx="566" cy="183" r="2" fill="#0b1017"/></g>`
        }]);
      setEventUI('Lost Royal Pastry-Taster', 'Helpful Passing NPC',
        '"Psst! You\'re not a jailer, are you? His Chubbiness threw me down here for saying his gooseberry crust was underbaked! Spare a bite of moss or lend an ear—I know a hidden vault right inside the pantry pipes."',
        [
          { text: '🌿 Share 1 Blue Wall-Moss (Guaranteed Secret Clue +25 XP)', fn: shareMoss },
          { text: '💬 [CHA 3+] Compliment his culinary integrity (Secret Clue +25 XP)', fn: chatCha },
          { text: '🚪 Leave Barnaby to his crumbs', fn: () => { SceneEngine.clear(); presentPathways('You leave the trembling chef behind.'); } }
        ]);
    }
  },
  {
    id: 'collapsed_armory', districts: ['cellblocks'], secrecy: 3, insightNote: 'Gathering Room: Pry Raw Iron, salvage guard gear, or find an Iron Seam Lead.', title: 'Collapsed Guard Armory', cat: 'salvage', cue: 'armory', weight: 15,
    sensory: 'Clinking chainmail, rust dust & overturned weapon racks.',
    clue: 'A caved-in cellblock armory buried under splintered timber and iron racks.',
    req: () => true,
    run: () => {
      state.materials = state.materials || { raw_iron: 0, sun_brass: 0, singing_stone: 0, crawler_chitin: 0, spitter_bile: 0, ogre_tallow: 0 };
      const showArmLoot = (title, body, xp, scraps, items, mats, gotLead) => {
        SceneEngine.clear();
        setEventUI(title, 'Armory Salvaged', body, [{ text: '🚪 Continue Exploring →', fn: () => { hideLootShowcase(); presentPathways('You shoulder your salvage and head back into the Cellblocks.'); } }]);
        if (typeof showLootShowcase === 'function') showLootShowcase({ kind: 'ore', title, subtitle: 'Collapsed Guard Armory', xpGain: xp, scraps, items, materials: mats, leadAwarded: gotLead });
      };
      const pryStr = () => statCheck('str', 3, () => {
        const amt = state.hero.raceId === 'dwarf' ? 3 : 2;
        state.materials.raw_iron += amt; gainXP(22); AudioEngine.sfx.thud();
        showArmLoot('⛏ Weapon Rack Heaved!', `Prized +${amt} Raw Iron from crushed halberd shafts!`, 22, 0, [], [{ id: 'raw_iron', qty: amt }], false);
      }, () => { damageHero(2); SceneEngine.clear(); presentPathways('A beam shifts and clips your shin (-2 HP).'); });
      const searchDex = () => statCheck('dex', 3, () => {
        state.materials.raw_iron += 1; state.scraps += 12;
        const gotLead = !state.discoveredLeads.includes('lead_cell_tally');
        if (gotLead) awardNextLead('lead_cell_tally');
        gainXP(24); AudioEngine.sfx.coin();
        showArmLoot('⚡ Locker Cracked!', 'Recovered +1 Raw Iron, +12 Scraps, and a chiseled mason warning!', 24, 12, [], [{ id: 'raw_iron', qty: 1 }], gotLead);
      }, () => { SceneEngine.clear(); presentPathways('The rusted padlock snaps shut.'); });
      renderActivityScene('collapsed_armory', 'Collapsed Guard Armory',
        `<rect x="380" y="130" width="320" height="150" rx="6" fill="#17202c" stroke="#475569" stroke-width="3"/>`,
        [
          { id: 'ca_rack', x: 485, y: 205, label: '💪 Pry Racks (STR 3+)', labelX: 485, labelY: 282, color: '#dc4c4c', ttTitle: 'Crushed Iron Racks', ttBody: 'STR 3+: Salvage +2 Raw Iron (+3 for Dwarf).', onClick: pryStr, svg: `<rect x="445" y="168" width="80" height="86" rx="3" fill="#2c3a4d" stroke="#94a3b8" stroke-width="2.5"/><line x1="465" y1="158" x2="465" y2="250" stroke="#cbd5e1" stroke-width="4"/><line x1="505" y1="162" x2="505" y2="250" stroke="#94a3b8" stroke-width="4"/>` },
          { id: 'ca_lock', x: 625, y: 210, label: '⚡ Search Locker (DEX 3+)', labelX: 625, labelY: 282, color: '#45b572', ttTitle: 'Officer Footlocker', ttBody: 'DEX 3+: +1 Raw Iron, +12 Scraps & Cellblock Lead!', onClick: searchDex, svg: `<rect x="588" y="192" width="74" height="54" rx="4" fill="#334155" stroke="#e0a84b" stroke-width="2.4"/><circle cx="625" cy="218" r="6" fill="#e0a84b"/>` }
        ]);
      setEventUI('Collapsed Guard Armory', 'Cellblocks Gathering Room',
        'Splintered timber pins down old iron halberd racks and an officer\'s footlocker.',
        [
          { text: `💪 [STR 3+] Heave the weapon racks (+${state.hero.raceId === 'dwarf' ? 3 : 2} Raw Iron, +22 XP)`, fn: pryStr },
          { text: '⚡ [DEX 3+] Pick the officer\'s locker (+1 Raw Iron, +12 Scraps & Lead)', fn: searchDex },
          { text: '🚪 Move On', fn: () => { SceneEngine.clear(); presentPathways('You leave the collapsed armory behind.'); } }
        ]);
    }
  },
  {
    id: 'glow_vein_cavern', districts: ['crypts'], secrecy: 3, insightNote: 'Rich Crypts Gathering Room: glowing Sun-Brass nodules & Weeping Neon Moss.', title: 'Glow-Vein Cavern', cat: 'salvage', cue: 'glow_vein', weight: 15,
    sensory: 'Low 4/4 humming, neon spores & glinting ancient brass.',
    clue: 'A vaulted crypt pocket where pulsing blue moss grows straight out of golden metal seams.',
    req: () => true,
    run: () => {
      state.materials = state.materials || { raw_iron: 0, sun_brass: 0, singing_stone: 0, crawler_chitin: 0, spitter_bile: 0, ogre_tallow: 0 };
      const showGvLoot = (title, body, xp, mats, gotLead) => {
        SceneEngine.clear();
        setEventUI(title, 'Cavern Harvested', body, [{ text: '🚪 Continue Exploring →', fn: () => { hideLootShowcase(); presentPathways('The cavern\'s 4/4 hum fades behind you.'); } }]);
        if (typeof showLootShowcase === 'function') showLootShowcase({ kind: 'ore', title, subtitle: 'Glow-Vein Cavern', xpGain: xp, materials: mats, leadAwarded: gotLead });
      };
      const chipWis = () => statCheck('wis', 3, () => {
        state.materials.sun_brass += 1; state.mossBag.neon = (state.mossBag.neon || 0) + 1; gainXP(26); AudioEngine.sfx.chime();
        const gotLead = !state.discoveredLeads.includes('lead_incense_manifest');
        if (gotLead) awardNextLead('lead_incense_manifest');
        showGvLoot('✨ Harmonic Extraction!', 'Chipped loose +1 Sun-Brass & +1 Weeping Neon Moss cleanly!', 26, [{ id: 'sun_brass', qty: 1 }], gotLead);
      }, () => { addAffliction('spore_daze', 2); state.materials.raw_iron += 1; SceneEngine.clear(); presentPathways('Raw spores puff in your face (Spore-Dazed!), though you pocketed +1 Raw Iron.'); });
      const harvestBlue = () => {
        state.mossBag.blue += 2; state.materials.raw_iron += 1; gainXP(18); AudioEngine.sfx.moss();
        showGvLoot('🌿 Safe Gathering', 'Clipped +2 Blue Wall-Moss & +1 loose Raw Iron shard.', 18, [{ id: 'raw_iron', qty: 1 }], false);
      };
      renderActivityScene('glow_vein_cavern', 'Glow-Vein Cavern',
        `<ellipse cx="550" cy="285" rx="180" ry="20" fill="#38bdf8" opacity="0.16"/>`,
        [
          { id: 'gv_brass', x: 515, y: 190, label: '👁 Extract Sun-Brass (WIS 3+)', labelX: 515, labelY: 274, color: '#a774e8', ttTitle: 'Humming Sun-Brass Seam', ttBody: 'WIS 3+: +1 Sun-Brass, +1 Neon Moss & Crypt Lead!', onClick: chipWis, svg: `<polygon points="478,255 505,155 545,172 558,255" fill="#2c2440" stroke="#a774e8" stroke-width="2.5"/><polygon points="508,185 528,195 520,224 498,214" fill="#e0a84b"/><circle cx="515" cy="175" r="6" fill="#c084fc"/>` },
          { id: 'gv_moss', x: 660, y: 218, label: '🌿 Safe Moss + Iron', labelX: 660, labelY: 282, color: '#38bdf8', ttTitle: 'Lower Blue Moss Shelf', ttBody: 'Safe harvest: +2 Blue Moss & +1 Raw Iron.', onClick: harvestBlue, svg: `<path d="M618 258 Q640 198 668 220 Q686 196 704 258 Z" fill="#38bdf8" opacity="0.82" stroke="#0b1017" stroke-width="2"/>` }
        ]);
      setEventUI('Glow-Vein Cavern', 'Sunken Crypts Gathering Room',
        'A luminous vein of ancient <strong>Sun-Brass</strong> pulses beneath tendrils of Weeping Neon Moss.',
        [
          { text: '👁 [WIS 3+] Carefully extract Sun-Brass & Neon Moss (+Lead)', fn: chipWis },
          { text: '🌿 Clip the safe Blue Wall-Moss (+2 Blue Moss, +1 Raw Iron, +18 XP)', fn: harvestBlue },
          { text: '🚪 Move On', fn: () => { SceneEngine.clear(); presentPathways('You step quietly out of the humming cavern.'); } }
        ]);
    }
  },
  {
    id: 'class_discovery', districts: ['sluices', 'cellblocks', 'crypts'], priorityChain: true, secrecy: 3, insightNote: 'A personal discovery tied directly to your hero\'s past!', title: 'Echo From Upstairs', cat: 'mystery', cue: 'class_disc', weight: 28,
    sensory: 'Something strangely familiar waiting in the damp dark.',
    clue: 'A small stone alcove holding something that shouldn\'t possibly be down here.',
    req: () => !state.flags.class_disc_done && state.leads >= 1,
    run: () => {
      const cls = state.hero.classId;
      const defs = {
        knight: {
          title: 'LMG Squire\'s Alcove', leadId: 'lead_cell_tally',
          body: 'Wedged behind a loose flagstone rests a notched shield stamped with <strong>Lady Margaret\'s crest</strong>. Scratched inside the rim: <em>"The Inner Ring is sinking over brass streets. The Church is hauling moss out of the cellars. Tell the Guard."</em>',
          rewardText: '+1 Lead, +1 Raw Iron, +35 XP & +14 Scraps!',
          apply: () => { state.materials.raw_iron = (state.materials.raw_iron || 0) + 1; state.scraps += 14; return { scraps: 14, materials: [{ id: 'raw_iron', qty: 1 }], items: [] }; }
        },
        rogue: {
          title: 'The Kitchen Ledger Chute', leadId: 'lead_dumbwaiter',
          body: 'Waterlogged royal kitchen ledgers spill from a broken chute pipe—recording <strong>three hundred warm pastry carts</strong> dumped straight into the King\'s Pit every month, marked <em>"FOUNDATION QUIETING ALLOWANCE."</em> Even His Chubbiness couldn\'t eat all of this.',
          rewardText: '+1 Lead, +20 Scraps, Stale Hardtack & +35 XP!',
          apply: () => { state.scraps += 20; state.inventory.push('stale_hardtack'); return { scraps: 20, materials: [], items: ['stale_hardtack'] }; }
        },
        true_priest: {
          title: 'Smashed Harvester Crate', leadId: 'lead_incense_manifest',
          body: 'A splintered crate bearing the High Cathedral\'s seal sits spilled in the blue runoff—packed with dried Vault moss labeled <em>"SOLITARY ALTAR INCENSE — DO NOT BREATHE UNBURNED."</em> Angela wasn\'t a witch; she simply smelled cellar mold.',
          rewardText: '+1 Lead, +2 Blue Moss, +1 Neon Moss & +35 XP!',
          apply: () => { state.mossBag.blue += 2; state.mossBag.neon = (state.mossBag.neon || 0) + 1; return { scraps: 0, materials: [], items: [] }; }
        },
        anti_priest: {
          title: 'Smashed Harvester Crate', leadId: 'lead_incense_manifest',
          body: 'A splintered crate stamped with the High Cathedral\'s seal lies drenched in pulsing blue spores—the exact radiant incense from the high altar. The bishops upstairs merely bottle scraps; the <em>true</em> voice of G-O-D breathes right below your boots.',
          rewardText: '+1 Lead, +2 Blue Moss, +1 Neon Moss & +35 XP!',
          apply: () => { state.mossBag.blue += 2; state.mossBag.neon = (state.mossBag.neon || 0) + 1; return { scraps: 0, materials: [], items: [] }; }
        },
        bard: {
          title: 'The Weast Tuning-Fork', leadId: 'lead_weast_chime',
          body: 'Stuck into a damp mortar crack is a five-pronged brass tuning fork humming in exact 4/4 time with the cavern walls—carved with a tiny sideways arrow reading <em>"SNORTH OF HERE."</em> That bizarre monk from The Weast has walked these halls.',
          rewardText: '+1 Lead, +1 Sun-Brass & +35 XP (Weast Clue Unlocked)!',
          apply: () => { state.flags.weast_clue = true; state.materials.sun_brass = (state.materials.sun_brass || 0) + 1; return { scraps: 0, materials: [{ id: 'sun_brass', qty: 1 }], items: [] }; }
        }
      };
      const d = defs[cls] || defs.knight;
      const claimFn = () => {
        state.flags.class_disc_done = true;
        state.materials = state.materials || {};
        const rew = d.apply();
        gainXP(35);
        awardNextLead(d.leadId);
        SceneEngine.clear();
        setEventUI(d.title, 'Personal Discovery', `${d.body}<br><br><strong style="color:var(--gold);">${d.rewardText}</strong>`,
          [{ text: '🚪 Continue Exploring →', fn: () => { hideLootShowcase(); presentPathways('The discovery lingers in your mind as you step back into the corridor.'); } }]);
        if (typeof showLootShowcase === 'function') {
          showLootShowcase({ kind: 'chest', title: `★ ${d.title.toUpperCase()}`, subtitle: 'Personal Origin Clue Found', xpGain: 35, scraps: rew.scraps, items: rew.items, materials: rew.materials, leadAwarded: true });
        }
      };
      renderActivityScene('class_discovery', d.title,
        `<ellipse cx="560" cy="276" rx="140" ry="18" fill="#e0a84b" opacity="0.16"/>`,
        [{
          id: 'cd_relic', x: 560, y: 206, label: '🔍 Inspect Discovery', labelX: 560, labelY: 288, color: '#e0a84b',
          ttTitle: d.title, ttBody: 'Click to inspect this personal clue (+1 Lead & rewards).',
          onClick: claimFn,
          svg: `<circle cx="560" cy="206" r="34" fill="#182230" stroke="#e0a84b" stroke-width="2.8"/><polygon points="560,178 568,198 590,200 573,213 579,234 560,222 541,234 547,213 530,200 552,198" fill="#e0a84b"/>`
        }]);
      setEventUI(d.title, 'Personal Origin Discovery', d.body,
        [{ text: `🔍 Inspect & Claim (${d.rewardText})`, fn: claimFn }]);
    }
  },
  {
    id: 'auditor_boss', districts: ['sluices', 'cellblocks', 'crypts'], secrecy: 5, insightNote: 'Chapter I Boss (Cunning 6) — WIS/CHA dialogue can shake its resolve!', title: 'The Blind Warden', cat: 'combat', cue: 'seals', weight: 60,
    sensory: 'Cosmic ozone stillness & deep hum.',
    clue: 'Ancient geometric basalt arches humming with cosmic stillness and ozone.',
    req: () => state.leads >= 5,
    run: () => {
      const fightFn = () => { DialogueEngine.clear(); SceneEngine.clear(); startCombat('auditor_boss'); };
      const talkBoss = () => DialogueEngine.start('auditor_boss', { speakerX: 645, speakerY: 112 });
      renderActivityScene('auditor_boss', 'Gate of The Blind Warden',
        `<circle cx="620" cy="182" r="110" fill="#a774e8" opacity="0.09"/>
         <g transform="translate(495, 224) scale(1.1)">${stripSvgWrap(svgEnemy('brute'))}</g>`,
        [{
          id: 'boss_auditor', x: 645, y: 185, label: '⚔ Attack Warden', labelX: 645, labelY: 294, color: '#dc4c4c',
          ttTitle: 'The Blind Warden (BOSS)', ttSub: 'Cunning 6 • Chapter I Finale',
          ttBody: 'Click to skip tribunal and fight immediately.',
          onClick: fightFn,
          svg: `<g transform="translate(645, 195) scale(1.65)">${stripSvgWrap(svgEnemy('auditor'))}</g>`
        }]);
      talkBoss();
    }
  }
];

function buyItem(id, cost) { if (state.scraps < cost) { showToast('Not enough Scraps!'); return; } AudioEngine.sfx.coin(); state.scraps -= cost; state.inventory.push(id); showToast(`Bought ${ITEMS[id].name}!`); updateHUD(); }
function bondComp(id, amt) {
  const c = state.companions[id]; c.bond += amt;
  if (c.bond >= 2 && !c.bonded) {
    c.bonded = true; if (!state.activeCompanion) state.activeCompanion = id;
    AudioEngine.sfx.victory(); showToast(`🤝 ${COMPANIONS[id].name} BONDED!`);
    if (state.companions.ted.bonded && state.companions.gregory.bonded) unlockAch('full_cabinet');
  }
  updateHUD();
}
function discoverMoss(id) { if (!state.knownMosses.includes(id)) { state.knownMosses.push(id); showToast(`🌿 Logged ${MOSSES[id].name}!`); if (state.knownMosses.length >= 4) unlockAch('moss_guide'); } }
function getEffectiveCheckDc(dc, opts = {}) {
  const cfg = getDiffCfg();
  const highVal = !!opts.highValue || dc >= 4;
  return dc + (highVal ? cfg.highDcBump : cfg.dcBump);
}

function statCheck(stat, dc, ok, fail, opts = {}) {
  const effDc = getEffectiveCheckDc(dc, opts);
  const v = getStat(stat);
  const delta = effDc - v;
  if (delta <= 0) {
    AudioEngine.sfx.chime();
    showToast(`✓ ${stat.toUpperCase()} ${v} ≥ ${effDc}: CLEAN SUCCESS!`);
    ok(0);
    return;
  }
  if (delta === 1 && state.hero.raceId === 'human' && state.humanGrit) {
    state.humanGrit = false;
    AudioEngine.sfx.chime();
    showToast(`★ Human Grit (${stat.toUpperCase()} ${v}/${effDc}): CLEAN SUCCESS!`);
    ok(0);
    return;
  }

  if (opts.mustMeet) {
    AudioEngine.sfx.thud();
    showToast(`🔒 Requires ${stat.toUpperCase()} ${effDc}+ (Have ${v}).`);
    if (fail) fail(delta);
    return;
  }

  const isPhys = (stat === 'str' || stat === 'dex');
  const strain = delta * getDiffCfg().strainMult;
  const satLoss = delta >= 2 ? 1 : 0;
  if (isPhys) damageHero(strain);
  else state.hero.mn = Math.max(0, state.hero.mn - strain);
  if (satLoss) state.satiety = Math.max(1, state.satiety - satLoss);
  AudioEngine.sfx.thud();
  updateHUD();
  showToast(`⚠ FORCED THROUGH (Δ${delta} Short): Succeeded, paying -${strain} ${isPhys ? 'HP' : 'MN'}${satLoss ? ' & -1 Satiety' : ''} strain!`);
  if (state.hero.hp <= 0) { triggerStrike('Collapsed from overexertion!'); return; }
  ok(delta);
}

function setEventUI(title, tag, body, choices, linkedTo = null) {
  setDockMode('explore');
  document.getElementById('ui-room-title').textContent = title;
  document.getElementById('ui-room-tag').textContent = tag;
  const rHead = document.getElementById('ui-right-head');
  if (rHead) rHead.textContent = 'ACTIONS & PATHWAYS';
  document.getElementById('ui-event-body').innerHTML = `${linkedTo ? `<div class="linked-badge">🔗 LINKED TO: ${linkedTo}</div>` : ''}<p>${body}</p>`;
  const list = document.getElementById('ui-choices-list'); list.innerHTML = '';
  choices.forEach(ch => {
    const b = document.createElement('button'); b.className = 'btn choice-btn';
    if (ch.disabled) b.disabled = true;
    let badgeHtml = ch.badge || '';
    let hintTxt = ch.hint || '';
    if (!badgeHtml && typeof ch.text === 'string' && state?.hero) {
      const m = ch.text.match(/\[(STR|DEX|WIS|CHA)\s+(\d+)\+?\]/);
      if (m) {
        const sKey = m[1].toLowerCase();
        const rawDc = parseInt(m[2], 10);
        const effDc = getEffectiveCheckDc(rawDc, { highValue: !!ch.allowStrain || rawDc >= 4 });
        const val = getStat(sKey);
        const delta = effDc - val;
        const grit = delta === 1 && state.hero.raceId === 'human' && state.humanGrit;
        const resLbl = (sKey === 'str' || sKey === 'dex') ? 'HP' : 'MN';
        if (delta <= 0) {
          badgeHtml = `<span class="cat-tag cat-salvage">✓ ${m[1]} ${val}/${effDc}</span>`;
        } else if (grit) {
          badgeHtml = `<span class="cat-tag cat-safe">★ GRIT ${val}/${effDc}</span>`;
          if (!hintTxt) hintTxt = `Human Grit bridges the 1-point gap cleanly!`;
        } else if (ch.mustMeet) {
          b.disabled = true;
          badgeHtml = `<span class="cat-tag cat-combat">🔒 ${m[1]} ${val}/${effDc}</span>`;
          if (!hintTxt) hintTxt = `🔒 Requires ${m[1]} ${effDc}+ (Have ${val}).`;
        } else {
          const pen = delta * getDiffCfg().strainMult;
          badgeHtml = `<span class="cat-tag cat-safe">⚠ Δ${delta} (${val}/${effDc})</span>`;
          if (!hintTxt) hintTxt = `⚠ Force through (succeeds!): costs -${pen} ${resLbl}${delta >= 2 ? ' & -1 Satiety' : ''} strain!`;
        }
      }
    }
    b.innerHTML = `<div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">${badgeHtml}<span>${ch.text}</span></div>${hintTxt ? `<span class="choice-hint">${hintTxt}</span>` : ''}`;
    b.onclick = () => { AudioEngine.sfx.click(); ch.fn(); };
    list.appendChild(b);
  });
  updateHUD();
}


/* ==================== OPTION B SECRET CHAMBER: FORGOTTEN DUMBWAITER VAULT ==================== */
function openDumbwaiterSecretChamber() {
  state.flags.dumbwaiter_found = true;
  const alreadyLooted = !!state.flags.dumbwaiter_looted;
  const claimVault = () => {
    if (state.flags.dumbwaiter_looted) return;
    state.flags.dumbwaiter_looted = true;
    state.inventory.push('gravy_boat');
    state.scraps += 24;
    gainXP(45);
    const gotLead = !state.discoveredLeads.includes('lead_dumbwaiter');
    if (gotLead) awardNextLead('lead_dumbwaiter');
    AudioEngine.sfx.victory();
    SceneEngine.clear();
    setEventUI('The Forgotten Dumbwaiter Vault', 'Secret Chamber Looted!',
      'Inside the greased oak lift sits the <strong>Monarch\'s Spare Gravy-Boat</strong> (Rare Amulet: +1 DEX, +1 CHA, +4 Scraps/win & 1-AP Wall Flee!), +24 Scraps, and a panicked kitchen note warning that something tugs the lift cables from below!',
      [
        { text: '🔥 Take the Secret Service Chute Straight to Exiles\' Camp!', fn: () => { hideLootShowcase(); state.currentDistrict = 'sluices'; EVENTS.find(e => e.id === 'sanctuary').run(); } },
        { text: '🚪 Step Back Into The Kitchen Sluices', fn: () => { hideLootShowcase(); presentPathways('You pull the secret brass latch shut behind you.'); } }
      ]);
    if (typeof showLootShowcase === 'function') {
      showLootShowcase({
        kind: 'chest', title: '🏺 SECRET VAULT: FORGOTTEN DUMBWAITER',
        subtitle: 'Exclusive Clue-Gated Chamber Discovered!',
        xpGain: 45, scraps: 24, items: ['gravy_boat'], leadAwarded: gotLead
      });
    }
  };
  renderActivityScene('dumbwaiter_vault', 'The Forgotten Dumbwaiter Vault',
    `<rect x="390" y="96" width="320" height="192" rx="8" fill="#1b1612" stroke="#e0a84b" stroke-width="3"/>
     <line x1="550" y1="0" x2="550" y2="112" stroke="#94a3b8" stroke-width="4" stroke-dasharray="6 4"/>`,
    [
      {
        id: 'dw_boat', x: 550, y: 196, disabled: alreadyLooted,
        label: alreadyLooted ? '✓ Vault Cleared' : '🏺 Claim Gravy-Boat Relic', labelX: 550, labelY: 274, color: '#e0a84b',
        ttTitle: 'Monarch\'s Spare Gravy-Boat', ttBody: 'Exclusive Rare Amulet (+1 DEX, +1 CHA, +4 Scraps/win, 1-AP Flee) + Bonus Lead!',
        onClick: claimVault,
        svg: pngSvgLayer('assets/art/secrets/gravy_boat.png', 506, 166, 88, 56, `<path d="M518 206 Q550 226 584 202 L592 184 Q550 194 510 184 Z" fill="#e0a84b" stroke="#0b1017" stroke-width="2.4"/><path d="M584 188 Q600 184 596 200 Q592 210 578 206" fill="none" stroke="#e0a84b" stroke-width="3.5"/><circle cx="550" cy="182" r="6" fill="#38bdf8" opacity="0.8"/>`)
      }
    ]);
  setEventUI('The Forgotten Dumbwaiter Vault', '★ Hidden Secret Chamber',
    alreadyLooted
      ? 'The secret brass dumbwaiter hangs quietly in the shaft. You can ride the greased service chute straight back to <strong>The Exiles\' Camp</strong>!'
      : 'CLICK! The crooked brass latch springs open a hidden oak shaft never drawn on any jailer\'s map! A suspended dumbwaiter holds royal contraband and a panicked chef\'s note.',
    alreadyLooted
      ? [
          { text: '🔥 Take the Secret Shortcut Straight to Exiles\' Camp!', fn: () => { SceneEngine.clear(); state.currentDistrict = 'sluices'; EVENTS.find(e => e.id === 'sanctuary').run(); } },
          { text: '🚪 Return to The Kitchen Sluices', fn: () => { SceneEngine.clear(); presentPathways('You slip back out of the hidden chute.'); } }
        ]
      : [
          { text: '🏺 Search the Dumbwaiter (Exclusive Rare Relic, +24 Scraps & Bonus Lead!)', fn: claimVault },
          { text: '🚪 Slip Back Out', fn: () => { SceneEngine.clear(); presentPathways('You ease the secret latch closed.'); } }
        ]);
}

function presentPathways(intro) {
  if (typeof hideLootShowcase === 'function') hideLootShowcase();
  state.inSanctuary = false;
  if (typeof resetShopVisit === 'function') resetShopVisit();
  if (typeof SceneEngine !== 'undefined') SceneEngine.clear();

  const curDistId = (state.currentDistrict && CH1_DISTRICTS[state.currentDistrict]) ? state.currentDistrict : 'sluices';
  state.currentDistrict = curDistId;
  const curDist = CH1_DISTRICTS[curDistId];
  const allDistIds = Object.keys(CH1_DISTRICTS);
  const otherDistIds = allDistIds.filter(id => id !== curDistId);

  const inDistPool = (ignoreRecent = false) => EVENTS.filter(e =>
    e.id !== 'auditor_boss' &&
    e.req() &&
    (!e.districts || e.districts.includes(curDistId)) &&
    (ignoreRecent || !state.recentEvents.includes(e.id))
  );

  let pool = inDistPool(false);
  if (pool.length < 2) pool = inDistPool(true);

  const picked = [];
  const temp = [...pool];

  if (state.leads >= 5 && Math.random() < 0.36) {
    picked.push(EVENTS.find(e => e.id === 'auditor_boss'));
  } else {
    const needSanc = (state.roomsSinceCamp >= 4) || (state.hero.hp / state.hero.maxHp < 0.42) || ((state.afflictions?.length || 0) >= 2);
    if (needSanc) {
      const localSanc = temp.find(e => e.id === curDist.sanctuaryId) || EVENTS.find(e => e.id === curDist.sanctuaryId);
      if (localSanc) {
        picked.push(localSanc);
        const si = temp.findIndex(e => e.id === localSanc.id);
        if (si !== -1) temp.splice(si, 1);
      }
    }

    const prio = temp.find(e => e.priorityChain);
    if (prio && picked.length < 2 && Math.random() < 0.65) {
      picked.push(prio);
      const pi = temp.findIndex(e => e.id === prio.id);
      if (pi !== -1) temp.splice(pi, 1);
    }

    state._crossFlip = (state._crossFlip || 0) + 1;
    const targetDistId = otherDistIds[state._crossFlip % otherDistIds.length];
    const td = CH1_DISTRICTS[targetDistId];
    const crossoverEntry = {
      id: `cross_${targetDistId}`,
      _isCrossover: true,
      _targetDistrict: targetDistId,
      title: `Cross into ${td.name}`,
      cat: 'mystery',
      cue: 'crossover',
      secrecy: 1,
      sensory: `Archway leading toward ${td.name} — ${td.desc}`,
      clue: td.desc,
      insightNote: `Moves you directly into ${td.name} (Local Sanctuary: ${EVENTS.find(e => e.id === td.sanctuaryId)?.title || 'Camp'}).`,
      run: () => {
        state.currentDistrict = targetDistId;
        state.districtSteps = 0;
        if (typeof renderStageBg === 'function') renderStageBg();
        updateHUD();
        showToast(`📍 Entered ${td.name}!`);
        presentPathways(`You cross beneath the stone archway into <strong>${td.name}</strong>. ${td.desc}`);
      }
    };

    const desiredTotal = 3;
    const localSlots = crossoverEntry ? Math.max(1, desiredTotal - 1) : desiredTotal;

    while (picked.length < localSlots && temp.length) {
      const tot = temp.reduce((s, e) => s + (e.weight || 10), 0);
      let r = Math.random() * tot, idx = 0;
      for (let i = 0; i < temp.length; i++) { r -= (temp[i].weight || 10); if (r <= 0) { idx = i; break; } }
      picked.push(temp.splice(idx, 1)[0]);
    }
    if (crossoverEntry) picked.push(crossoverEntry);
  }

  let trapAssigned = false;
  const pathwayEntries = picked.map(ev => {
    const copy = { ...ev, _trap: null };
    if (!state.lastRoomHadTrap && !trapAssigned && !ev._isCrossover && ev.cat !== 'safe' && ev.id !== 'auditor_boss' && Math.random() < 0.34) {
      const tKey = TRAP_KEYS[Math.floor(Math.random() * TRAP_KEYS.length)];
      copy._trap = TRAPS[tKey];
      trapAssigned = true;
    }
    return copy;
  });

  state.currentPathways = pathwayEntries;
  renderVisualIntersection(pathwayEntries);

  const arr = pathwayEntries.length === 1 ? ['▲'] : (pathwayEntries.length === 2 ? ['◄', '►'] : ['◄', '▲', '►']);
  const dirLbl = pathwayEntries.length === 1 ? ['Forward Gate'] : (pathwayEntries.length === 2 ? ['Left Pipe', 'Right Pipe'] : ['Left Pipe', 'Center Arch', 'Right Pipe']);
  const catNames = { combat: 'Danger', salvage: 'Salvage', safe: 'Sanctuary', mystery: 'Mystery' };

  const choices = pathwayEntries.map((ev, i) => {
    if (ev._isCrossover) {
      const td = CH1_DISTRICTS[ev._targetDistrict];
      const cCost = Math.max(1, (td.id === 'crypts' ? 3 : 2) - (hasExpeditionPack() ? 1 : 0));
      const lowWarn = state.slowHunger <= 0 && state.satiety <= cCost ? ' ⚠ STARVATION RISK!' : '';
      return {
        text: `[${arr[i]}] ⇄ Cross into ${td.name} (🍖 -${state.slowHunger > 0 ? 0 : cCost} SAT)${lowWarn}`,
        badge: `<span class="cat-tag" style="border-color:${td.accent}; color:${td.accent};">${td.combatRuleTitle}</span>`,
        hint: `${td.combatRuleDesc}${hasExpeditionPack() ? ' (🎒 Pack -1 Sat!)' : ''}`,
        fn: () => pickPathway(i)
      };
    }

    const intel = getRoomIntel(ev);
    const showInsight = intel.tier >= 3;
    const showExact = intel.tier >= 2;
    const showCat = intel.tier >= 1;
    const trapSpotted = ev._trap && canSpotTrap(ev._trap);

    let badge = showCat
      ? `<span class="cat-tag cat-${ev.cat}">${showInsight ? '★ ' : ''}${showExact ? ev.title : catNames[ev.cat]}</span>`
      : '';
    if (trapSpotted) badge += ` <span class="cat-tag cat-combat">⚠ TRAP</span>`;

    const btnText = showExact
      ? `[${arr[i]}] ${dirLbl[i]} — ${ev.sensory || ev.clue}`
      : `[${arr[i]}] ${dirLbl[i]} — "${ev.sensory || 'Peer into the archway above...'}"`;

    let hint = '';
    if (trapSpotted) hint = `⚠ Spotted ${ev._trap.name} on the corridor floor!`;
    else if (showInsight && ev.insightNote) hint = `★ WIS Insight (+10 XP): ${ev.insightNote}`;
    else if (state.hero.raceId === 'elf' && ev.cat === 'combat') hint = 'Elf Perception: Danger ahead.';
    else if (state.activeCompanion === 'ted' && ev.cat === 'combat') hint = 'Rocco: "Smells like a fight, boss."';
    else if (state.activeCompanion === 'gregory' && (ev.id === 'shrine' || ev.id === 'paperwork' || ev.id === 'glow_vein_cavern')) hint = 'Gregory: "Sacred or ancient aura ahead."';
    return { text: btnText, badge, hint, fn: () => pickPathway(i) };
  });
  setEventUI(`${curDist.name}`, `District Crossroads • Leads ${state.leads}/5`, intro, choices);
}

window.pickPathway = (idx) => {
  const ev = state.currentPathways[idx]; if (!ev) return;
  AudioEngine.sfx.click(); hideTT();
  const travelCost = ev._isCrossover ? Math.max(1, (ev._targetDistrict === 'crypts' ? 3 : 2) - (hasExpeditionPack() ? 1 : 0)) : 1;
  if (state.slowHunger > 0) {
    state.slowHunger--;
    if (ev._isCrossover) showToast('🛢 Slow-Hunger absorbed the cross-district travel cost!');
  } else {
    state.satiety = Math.max(0, state.satiety - travelCost);
  }
  if (state.trueSight > 0) state.trueSight--;
  if (state.satiety <= 0) { triggerStrike('STARVATION! 0 Satiety.'); return; }
  tickAfflictionsOnTravel();
  if (state.hero.hp <= 0) { triggerStrike('Bled out from trap wounds!'); return; }
  if (typeof Reactions !== 'undefined') Reactions.checkSatiety(false);

  if (!ev._isCrossover) {
    state.recentEvents.push(ev.id); if (state.recentEvents.length > 3) state.recentEvents.shift();
    state.eventVisits[ev.id] = (state.eventVisits[ev.id] || 0) + 1;
    state.districtSteps = (state.districtSteps || 0) + 1;
    state.roomsSinceCamp = (ev.cat === 'safe') ? 0 : ((state.roomsSinceCamp || 0) + 1);
  }
  state.lastRoomHadTrap = !!ev._trap;
  renderVisualIntersection([]);
  updateHUD();

  const enterRoom = () => {
    const intel = getRoomIntel(ev);
    if (!ev._isCrossover && intel.tier >= 3 && ev.cat !== 'safe') { gainXP(10); showToast('★ WIS Insight Bonus: +10 XP!'); }
    ev.run();
    if (state.activeCompanion && state.companions?.[state.activeCompanion]?.bonded) {
      const qMap = COMPANIONS[state.activeCompanion]?.quips;
      if (qMap && qMap[ev.id]) {
        setTimeout(() => showToast(qMap[ev.id]), 450);
      }
    }
  };

  if (ev._trap) {
    const spotted = canSpotTrap(ev._trap);
    runTrapHazard(ev._trap, spotted, enterRoom);
    return;
  }
  enterRoom();
};

/* ============================================================================
   OPENING SEQUENCE: THE DROP-ZONE, OLD MAGS & WARM-UP SKIRMISH
   ============================================================================ */
function showOpeningDropZone() {
  const cls = CLASSES[state.hero.classId];
  renderVisualIntersection([]);
  renderDropZoneScene('wake');
  setEventUI('The King\'s Pit — Drop-Zone', 'Waking Up',
    `${cls.monologue}<br><br><em>How do you react to landing in the dark?</em>`,
    [
      { text: '👁 Inspect the glowing blue moss beneath you.', fn: () => startMagsGreeting('moss') },
      { text: '⚔ Test your grip and scan the shadows for guards.', fn: () => startMagsGreeting('weapon') },
      { text: '💬 Shout "Hello?!" up toward the trapdoor.', fn: () => startMagsGreeting('shout') }
    ]);
}

function startMagsGreeting(openingChoice) {
  if (openingChoice === 'moss') state.understanding = 'The blue moss glows in a slow, steady rhythm—it feels far older than the palace above.';
  else if (openingChoice === 'weapon') state.understanding = 'The Monarch dropped me in the dark, yet whatever lurks down here isn\'t his palace guard.';
  else state.understanding = 'Nobody upstairs answered, yet someone down here already knows the sound of the trapdoor.';

  renderDropZoneScene('greet', {
    onMagsClick: () => DialogueEngine.start('old_mags_intro', { openingChoice, speakerX: 525, speakerY: 162 })
  });
  DialogueEngine.start('old_mags_intro', { openingChoice, speakerX: 525, speakerY: 162 });
}

function startMagsMossStep() {
  const onPluck = (eatNow) => {
    AudioEngine.sfx.moss();
    if (eatNow) {
      state.mossBag.blue += 1;
      consumeMoss('blue');
    } else {
      state.mossBag.blue += 2;
      updateHUD();
    }
    startMagsWarmupStep(eatNow);
  };
  renderDropZoneScene('moss', {
    onMossClick: () => onPluck(false),
    onMagsClick: () => SceneEngine.showBubble(525, 162, 'Old Mags', '"Click that glowing blue patch on the stone wall—pocket it or eat it straight off the brick."')
  });
  SceneEngine.showBubble(525, 162, 'Old Mags', '"Lesson one: every room costs 1 Satiety. Grab that Blue Moss off the wall!"');
  setEventUI('Old Mags — Lesson 1: Wall-Moss', 'Interactive Opening',
    'Click the glowing <strong>Blue Wall-Moss</strong> on the right wall (or choose below). High Manergy (≥80%) grants <strong>+1 Bonus AP</strong> in combat!',
    [
      { text: '🌿 Pluck Blue Moss into your pouch (+2 Blue Moss)', fn: () => onPluck(false) },
      { text: '😋 Eat Blue Moss straight off the wall (+2 Satiety, +4 HP, +4 MN)', fn: () => onPluck(true) }
    ]);
}

function startMagsWarmupStep(ateNow) {
  const startFight = () => {
    SceneEngine.clear();
    startCombat('tutorial_crawler');
  };
  renderDropZoneScene('crawler', {
    onFightClick: startFight,
    onMagsClick: () => SceneEngine.showBubble(525, 162, 'Old Mags', '"Just a starving little chute-crawler after fallen royal crumbs. Good warm-up for your cards!"')
  });
  SceneEngine.showBubble(525, 162, 'Old Mags', `${ateNow ? '"Good—fresh moss keeps you sharp. ' : '"Smart—always carry spare moss. '}Watch out: a starving Chute-Crawler! Test your cards on it!"`);
  setEventUI('Old Mags — Lesson 2: Warm-Up Skirmish', '1-Enemy Combat Tutorial',
    'A tiny <strong>Starving Chute-Crawler</strong> (12 HP, 6 MN) lunges onto Tile 3! Drag <strong>Quick Step</strong> left/right to move, use <strong>🎒 Stow (0 AP)</strong> to save 1 card, and drain enemy Manergy to 0 to strip their extra AP—then either <strong>💥 Shatter</strong> or <strong>🕊 Spare</strong> them!',
    [
      { text: '⚔ Fight the Starving Chute-Crawler! (Guaranteed Starter Armor Drop)', fn: startFight },
      { text: '⏭ Skip Warm-Up & Enter the Vaults', fn: () => { state.tutorialDone = true; SceneEngine.clear(); presentPathways('Old Mags shoos the crawler off with her lantern and points toward the corridors ahead.'); } }
    ]);
}

function finishOpeningTutorial(dropId) {
  state.tutorialDone = true;
  const it = ITEMS[dropId];
  const isEquipped = Object.values(state.hero.equip).includes(dropId);
  state.tutorialDropId = isEquipped ? null : dropId;

  renderDropZoneScene('greet', {
    onMagsClick: () => SceneEngine.showBubble(525, 162, 'Old Mags', isEquipped
      ? '"Looking sharper already! Remember—use Stow (0 AP) in Anchors to carry 1 card into next turn."'
      : '"Open Gear & Party in the top-right to equip that piece—every piece of gear replaces a Bare slot card in your deck!"')
  });
  const showcaseOpen = document.getElementById('loot-showcase')?.classList.contains('active');
  if (isEquipped && !showcaseOpen) {
    SceneEngine.showBubble(525, 162, 'Old Mags',
      `"Looking sharper already with that <strong>${it.name}</strong> equipped! Find <strong>The Exiles' Camp</strong> to rest, sell spare gear, and stash Scraps—and hold onto Raw Iron &amp; monster parts for the smith and witch past the Blind Warden!"`);
  }

  const choices = [];
  if (!isEquipped) {
    choices.push({ text: `🎒 Open Gear & Party to Equip ${it.name}`, fn: () => openGearDrawer() });
  }
  choices.push({
    text: "🚪 Step Into The King's Pit →",
    fn: () => { state.tutorialDropId = null; SceneEngine.clear(); presentPathways('You leave the drop-zone behind and peer into the vaulted halls.'); }
  });

  setEventUI("Ready for The King's Pit", isEquipped ? `✓ Equipped: ${it.name}` : `Looted: ${it.name}`,
    `Old Mags raises her lantern toward the shadowed corridors ahead. "Find <strong>The Exiles' Camp</strong> to rest, trade, and bank Scraps. Gather <strong>5 Leads</strong> to reach <strong>The Blind Warden</strong>."`,
    choices);
}
