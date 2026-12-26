/* ============================================================================
   10. CHAPTER I EVENTS, PHYSICAL TRAPS, WALL-MOSS PICKING & INTERACTIVE SCENES
   ============================================================================ */
function awardNextLead() {
  const next = LEAD_ARTIFACTS.find(a => !state.discoveredLeads.includes(a.id));
  if (!next) return;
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
        text: `👁 [WIS ${m.rarity}+] Study & identify this moss safely (+15 XP)`,
        fn: () => statCheck('wis', m.rarity, () => {
          discoverMoss(p.mossId);
          gainXP(15);
          rm.statusNote = `Identified ${m.name}: ${m.known}`;
          renderActiveMossRoom();
        }, () => {
          rm.statusNote = 'Just looks like damp, mildly glowing fuzz.';
          renderActiveMossRoom();
        })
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
    id: 'sanctuary', secrecy: 2, insightNote: 'Warm campfires, safe resting, and affordable starter gear.', title: 'The Exiles\' Camp', cat: 'safe', cue: 'campfire', weight: 16,
    sensory: 'Warm draft & faint crackling fire.',
    clue: 'Warm campfire smoke curling from a sheltered stone alcove, and quiet voices.',
    req: () => true,
    run: () => {
      state.inSanctuary = true; state.humanReroll = state.hero.raceId === 'human'; saveCampaign(true);
      const disc = getMerchantDiscount(), mk = state.strikes >= 2 ? 1.25 : 1;
      const p = id => Math.max(4, Math.round(ITEMS[id].price * (1 - disc / 100) * mk));
      const doRest = () => { healHero(8 + Math.floor(getStat('str')/2)*2, 8 + Math.floor(getStat('wis')/2)*2); const cured = clearAllAfflictions(true); state.satiety = Math.max(1, state.satiety - 1); saveCampaign(true); resetShopVisit(); SceneEngine.clear(); presentPathways(cured ? 'Rested by the fire and cured all afflictions!' : 'Rested and ready.'); };
      const doLeave = () => { state.inSanctuary = false; resetShopVisit(); SceneEngine.clear(); presentPathways('You step back out into the dark halls of the King\'s Pit.'); };
      const refreshSanctuaryScene = () => renderSanctuaryScene(p, doRest, doOpenStash, buyItem, doLeave, renderDockActions);
      const doOpenStash = () => SceneEngine.openStashPanel(renderDockActions, refreshSanctuaryScene);
      const doOpenSell = () => SceneEngine.openSellPanel("The Exiles' Camp", renderDockActions, refreshSanctuaryScene);
      const renderDockActions = () => setEventUI('The Exiles\' Camp', `Sanctuary • CHA Discount ${disc}%`,
        `Click the <strong>campfire</strong> to Rest, the <strong>stash chest</strong> to bank Scraps, <strong>Old Mags &amp; allies</strong> to talk, or <strong>gear on the blanket</strong> to preview cards and buy.`,
        [
          { text: `🔥 Rest (+${8 + Math.floor(getStat('str')/2)*2} HP, +${8 + Math.floor(getStat('wis')/2)*2} MN, -1 Satiety)`, fn: doRest },
          { text: `📦 Open Stash Chest (Carried: ${state.scraps} • Banked: ${state.stashedScraps})`, fn: doOpenStash },
          { text: `🪙 Sell Spare Gear & Materials (${state.inventory.length} in Bag)`, fn: doOpenSell },
          { text: '🚪 Leave & Explore', fn: doLeave }
        ]);

      refreshSanctuaryScene();
      renderDockActions();
    }
  },
  {
    id: 'meet_ted', secrecy: 3, insightNote: 'Share Blue Moss or charm Rocco to unlock The Rat Market & his story arc.', title: 'Rocco the Gun-Rat', cat: 'mystery', cue: 'blunderbuss', weight: 16,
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
    id: 'rat_market', secrecy: 4, insightNote: 'Secret rat vendor stocking rare gear & the Smugglers\' Heist map.', title: 'The Rat Market', cat: 'safe', cue: 'blackmarket', weight: 22,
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
    id: 'pipe_heist', secrecy: 4, insightNote: 'Guarded contraband cache holding Rocco\'s Sawed-Off Brass Barrel.', title: 'The Smugglers\' Heist', cat: 'combat', cue: 'heist', weight: 24,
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
    id: 'paperwork', secrecy: 4, insightNote: 'Passing WIS/CHA dialogue branches unlocks The Sealed Vault without a fight.', title: 'The Gatekeeper\'s Toll', cat: 'mystery', cue: 'seals', weight: 16,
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
    id: 'filing_sluice', secrecy: 5, insightNote: 'Ancient sealed vault holding a Lead and the Ring of the Blind Martyr.', title: 'The Sealed Vault', cat: 'salvage', cue: 'seals', weight: 24,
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
    id: 'meet_gregory', secrecy: 3, insightNote: 'Debate theology or share moss to advance Brother Gregory\'s story arc.', title: 'The Confused Confessional', cat: 'mystery', cue: 'barrel_monk', weight: 15,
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
    id: 'shrine', secrecy: 3, insightNote: 'Recharges Refillable Vials automatically; meditating reveals the Reliquary.', title: 'The Weeping Shrine', cat: 'safe', cue: 'shrine', weight: 15,
    linkedTo: 'The Confused Confessional',
    sensory: 'Soft brass bell chimes & damp candle smoke.',
    clue: 'A faint chime of damp brass bells and the smell of wet candle wax.',
    req: () => true,
    run: () => {
      state.vialCharges.holy_grease = 1;
      clearAllAfflictions(false);
      AudioEngine.sfx.chime();
      const linked = state.flags.met_gregory ? 'The Confused Confessional' : null;
      const medFn = () => statCheck('wis', 3, () => { state.flags.reliquary_unlocked = true; healHero(0, 6); gainXP(25); SceneEngine.clear(); presentPathways('A hidden chant points to the Soot-Stained Reliquary!'); }, () => { SceneEngine.clear(); presentPathways('A cold drop lands in your ear.'); });
      const tossFn = () => statCheck('luck', 3, () => { healHero(10, 10); gainXP(30); SceneEngine.clear(); presentPathways('The statue winks! (+10 HP/MN)'); }, () => { state.hero.mn = Math.max(0, state.hero.mn - 4); SceneEngine.clear(); presentPathways('Foul air (-4 MN).'); });
      const leaveFn = () => { SceneEngine.clear(); presentPathways('You leave The Weeping Shrine behind.'); };

      renderActivityScene('shrine', 'The Weeping Shrine', '', [
        {
          id: 'shrine_statue', x: 480, y: 165, label: '👁 Meditate (WIS 3+)', labelX: 480, labelY: 256, color: '#38bdf8',
          ttTitle: 'Weeping Stone Statue', ttSub: 'WIS 3+ • Vials Recharged!', ttBody: 'Meditate for +6 MN, +25 XP & unlock the Soot-Stained Reliquary.',
          onClick: medFn,
          svg: `<path d="M446 244 L454 146 Q480 116 506 146 L514 244 Z" fill="#64748b" stroke="#0b1017" stroke-width="3"/><circle cx="480" cy="122" r="20" fill="#7c8ea3" stroke="#0b1017" stroke-width="2.5"/><circle cx="480" cy="122" r="30" fill="none" stroke="#e0a84b" stroke-width="2" stroke-dasharray="4 3"/>`
        },
        {
          id: 'shrine_basin', x: 675, y: 248, label: '🍀 Toss Scrap (LUCK 3+)', labelX: 675, labelY: 306, color: '#e0a84b',
          ttTitle: 'Mossy Coin Basin', ttSub: 'LUCK 3+', ttBody: 'Toss a Scrap for +10 HP & +10 MN!',
          onClick: tossFn,
          svg: `<ellipse cx="675" cy="258" rx="54" ry="18" fill="#16485e" stroke="#38bdf8" stroke-width="3"/><circle cx="662" cy="256" r="4" fill="#fde047"/><circle cx="688" cy="260" r="3.5" fill="#fde047"/>`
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
          { text: '🍀 [LUCK 3+] Toss a Scrap into the Basin', fn: tossFn },
          { text: 'Move on', fn: leaveFn }
        ], linked);
    }
  },
  {
    id: 'reliquary', secrecy: 5, insightNote: 'Reliquary Zealot guarding the rare Soot-Stained Relic Censer.', title: 'The Soot-Stained Reliquary', cat: 'combat', cue: 'reliquary', weight: 24,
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
    id: 'blue_alcove', secrecy: 2, insightNote: 'Rich wall-moss harvest with low risk.', title: 'Blue Moss Alcove', cat: 'salvage', cue: 'moss_blue', weight: 15,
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
    id: 'weeping_sump', secrecy: 3, insightNote: 'Rare Neon & Gorge-Spore mosses plus a hidden drain Lead.', title: 'The Weeping Drain-Sump', cat: 'salvage', cue: 'moss_sump', weight: 14,
    sensory: 'Low violet hum & boiled gravy aroma.',
    clue: 'A low violet hum vibrating through the floor and the smell of boiled gravy.',
    req: () => true,
    run: () => {
      startWallMossRoom('weeping_sump', 'The Weeping Drain-Sump', 'sump', [
        { mossId: 'rot', qty: 1, xp: 16, x: 275, y: 218, spot: 'Glossy Rim Stone', picked: false },
        { mossId: 'gorge', qty: 1, xp: 28, x: 485, y: 194, spot: 'Churning Sump Ledge', leadChance: 0.7, check: { stat: 'luck', dc: 3, failDmg: 3, failMsg: 'A burst of cold grease splashes over your boots!' }, picked: false },
        { mossId: 'neon', qty: 1, xp: 30, x: 695, y: 130, spot: 'High Humming Vent', check: { stat: 'dex', dc: 3, failDmg: 4, failMsg: 'Slipped on wet moss reaching for the neon tendrils!' }, picked: false }
      ]);
    }
  },
  {
    id: 'ogre_toll', secrecy: 2, insightNote: 'Frontline Ogre + Backline Crossbow Rat; talk, bluff, or gain a WIS combat opener.', title: 'The Soup-Spoon Toll', cat: 'combat', cue: 'ogre', weight: 15,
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
    id: 'crawler_ambush', secrecy: 3, insightNote: '3-enemy surround ambush (Crawlers + Spitter)! Vault-Swap out of the pincer.', title: 'Lumpy Pipe-Crawler Nest', cat: 'combat', cue: 'claws', weight: 18,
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
          { text: '⚡ [DEX 4+] Roll past the ambush (+30 XP)', fn: () => statCheck('dex', 4, () => { gainXP(30); SceneEngine.clear(); presentPathways('Vaulted past cleanly!'); }, () => { damageHero(3); fightFn(); }) }
        ]);
    }
  },
  {
    id: 'rat_patrol', secrecy: 3, insightNote: '3-enemy Chute-Rat pack (1 Crawler + 2 Crossbow Rats) — Push/Pull & AOE shine here!', title: 'Chute-Rat Ambush Pack', cat: 'combat', cue: 'rats', weight: 17,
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
          { text: '🍀 [LUCK 4+] Toss a pebble down a side grate to slip past (+25 XP)', fn: () => statCheck('luck', 4, () => { gainXP(25); SceneEngine.clear(); presentPathways('The rats shoot at the grate while you slip past!'); }, () => { damageHero(3); fightFn(); }) }
        ]);
    }
  },
  {
    id: 'iron_seam', secrecy: 2, insightNote: 'Exposed Raw Iron seam — STR mines the most metal; DEX & LUCK pry loose shards.', title: 'The Rusted Iron Seam', cat: 'salvage', cue: 'ore', weight: 14,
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
      const luckFn = () => statCheck('luck', 3, () => {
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
          { text: '🍀 [LUCK 3+] Check Behind Cracked Masonry (+1 Raw Iron & Rare Find)', fn: luckFn },
          { text: '🚪 Move On', fn: leaveFn }
        ]);
    }
  },
  {
    id: 'pantry_valve', secrecy: 4, insightNote: 'Multi-stat kitchen chute stuffed with armor, light blades, and a Lead.', title: 'Locked Royal Pantry Valve', cat: 'salvage', cue: 'pantry', weight: 15,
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
      const wheelFn = () => statCheck('str', 4, () => { state.inventory.push('stale_hardtack', 'soup_pot'); gainXP(30); showPantryLoot('📦 Pantry Valve Wrenched Open!', 30, 0, ['soup_pot', 'stale_hardtack'], false); }, () => { damageHero(3); SceneEngine.clear(); presentPathways('Bruised shoulder (-3 HP).'); });
      const lockFn = () => statCheck('dex', 4, () => { state.inventory.push('pastry_knife', 'rusted_shiv'); gainXP(35); awardNextLead(); showPantryLoot('📦 Service Lock Picked Clean!', 35, 0, ['pastry_knife', 'rusted_shiv'], true); }, () => { SceneEngine.clear(); presentPathways('Pick slipped.'); });
      const kickFn = () => statCheck('luck', 3, () => { state.scraps += 18; state.inventory.push('squeaky_boots', 'rat_leggings'); gainXP(25); showPantryLoot('📦 Lucky Kick Jackpot!', 25, 18, ['squeaky_boots', 'rat_leggings'], false); }, () => { damageHero(3); SceneEngine.clear(); presentPathways('Cold gravy (-3 HP).'); });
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
            id: 'pv_lock', x: 605, y: 175, label: '⚡ Pick Lock (DEX 4+)', labelX: 605, labelY: 238, color: '#45b572',
            ttTitle: 'Rusted Service Keyhole', ttSub: 'DEX 4+', ttBody: 'Pick cleanly for Serrated Pastry Knife, Shiv & a Lead!',
            onClick: lockFn,
            svg: `<rect x="582" y="148" width="46" height="58" rx="6" fill="#2c3e54" stroke="#cbd5e1" stroke-width="2.5"/><circle cx="605" cy="170" r="7" fill="#080c12"/><polygon points="601,174 609,174 612,192 598,192" fill="#080c12"/>`
          },
          {
            id: 'pv_pipe', x: 705, y: 202, label: '🍀 Kick Pipe (LUCK 3+)', labelX: 705, labelY: 274, color: '#a774e8',
            ttTitle: 'Dripping Side Pipe', ttSub: 'LUCK 3+', ttBody: 'Kick for 18 Scraps, Squeaky Boots & Tunnel-Runner Breeches!',
            onClick: kickFn,
            svg: `<rect x="688" y="102" width="32" height="156" rx="4" fill="#475569" stroke="#0b1017" stroke-width="2.5"/><rect x="682" y="176" width="44" height="14" rx="2" fill="#64748b"/>`
          }
        ]);

      setEventUI('Locked Royal Pantry Valve', 'Interactive Salvage Wall', 'Click the <strong>Brass Wheel</strong> (STR), <strong>Keyhole</strong> (DEX), or <strong>Side Pipe</strong> (LUCK) directly on the service wall!',
        [
          { text: '💪 [STR 4+] Wrench wheel (Soup Pot + Hardtack)', fn: wheelFn },
          { text: '⚡ [DEX 4+] Pick lock (Pastry Knife + Lead)', fn: lockFn },
          { text: '🍀 [LUCK 3+] Kick side pipe (Boots + Breeches + Scraps)', fn: kickFn },
          { text: 'Leave it', fn: leaveFn }
        ]);
    }
  },
  {
    id: 'auditor_boss', secrecy: 5, insightNote: 'Chapter I Boss (Cunning 6) — WIS/CHA dialogue can shake its resolve!', title: 'The Blind Warden', cat: 'combat', cue: 'seals', weight: 60,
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
function statCheck(stat, dc, ok, fail) {
  AudioEngine.sfx.dice();
  const r = Math.floor(Math.random()*20)+1, v = getStat(stat), tgt = dc*3 + (state.strikes >= 2 ? 2 : 0);
  if (r + v >= tgt) { showToast(`🎲 ${stat.toUpperCase()} ${r}+${v} vs ${tgt}: SUCCESS`); ok(); }
  else if (state.humanReroll) {
    state.humanReroll = false; const r2 = Math.floor(Math.random()*20)+1;
    if (r2 + v >= tgt) { showToast(`🎲 Human Reroll ${r2}+${v}: SUCCESS`); ok(); return; }
    showToast(`🎲 ${stat.toUpperCase()} Failed`); fail();
  } else { showToast(`🎲 ${stat.toUpperCase()} ${r}+${v} vs ${tgt}: FAILED`); fail(); }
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
    b.innerHTML = `<div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">${ch.badge || ''}<span>${ch.text}</span></div>${ch.hint ? `<span class="choice-hint">${ch.hint}</span>` : ''}`;
    b.onclick = () => { AudioEngine.sfx.click(); ch.fn(); };
    list.appendChild(b);
  });
  updateHUD();
}

function presentPathways(intro) {
  if (typeof hideLootShowcase === 'function') hideLootShowcase();
  state.inSanctuary = false;
  if (typeof resetShopVisit === 'function') resetShopVisit();
  if (typeof SceneEngine !== 'undefined') SceneEngine.clear();

  let pool = EVENTS.filter(e => e.req() && !state.recentEvents.includes(e.id));
  if (pool.length === 0) pool = EVENTS.filter(e => e.req());

  const count = (state.leads >= 5 && Math.random() < 0.35) ? 1 : (Math.random() < 0.3 ? 2 : 3);
  const picked = [], temp = [...pool];
  if (count === 1 && state.leads >= 5) {
    picked.push(EVENTS.find(e => e.id === 'auditor_boss'));
  } else {
    while (picked.length < count && temp.length) {
      const tot = temp.reduce((s, e) => s + e.weight, 0);
      let r = Math.random() * tot, idx = 0;
      for (let i = 0; i < temp.length; i++) { r -= temp[i].weight; if (r <= 0) { idx = i; break; } }
      picked.push(temp.splice(idx, 1)[0]);
    }
  }

  let trapAssigned = false;
  const pathwayEntries = picked.map(ev => {
    const copy = { ...ev, _trap: null };
    if (!trapAssigned && ev.cat !== 'safe' && ev.id !== 'auditor_boss' && Math.random() < 0.38) {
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
    else if (state.activeCompanion === 'gregory' && (ev.id === 'shrine' || ev.id === 'paperwork')) hint = 'Gregory: "Sacred or ancient aura."';
    return { text: btnText, badge, hint, fn: () => pickPathway(i) };
  });
  setEventUI('Choose Your Pathway', 'Read the Corridors Above', intro, choices);
}

window.pickPathway = (idx) => {
  const ev = state.currentPathways[idx]; if (!ev) return;
  AudioEngine.sfx.click(); hideTT();
  if (state.slowHunger > 0) state.slowHunger--; else state.satiety = Math.max(0, state.satiety - 1);
  if (state.trueSight > 0) state.trueSight--;
  if (state.satiety <= 0) { triggerStrike('STARVATION! 0 Satiety.'); return; }
  tickAfflictionsOnTravel();
  if (state.hero.hp <= 0) { triggerStrike('Bled out from trap wounds!'); return; }
  if (typeof Reactions !== 'undefined') Reactions.checkSatiety(false);
  state.recentEvents.push(ev.id); if (state.recentEvents.length > 3) state.recentEvents.shift();
  state.eventVisits[ev.id] = (state.eventVisits[ev.id] || 0) + 1;
  renderVisualIntersection([]);
  updateHUD();

  const enterRoom = () => {
    const intel = getRoomIntel(ev);
    if (intel.tier >= 3 && ev.id !== 'sanctuary') { gainXP(10); showToast('★ WIS Insight Bonus: +10 XP!'); }
    ev.run();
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
