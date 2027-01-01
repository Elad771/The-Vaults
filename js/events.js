/* ============================================================================
   10. CHAPTER I EVENTS, PHYSICAL TRAPS, WALL-MOSS PICKING & INTERACTIVE SCENES
   ============================================================================ */
function awardNextLead(preferredId = null) {
  let next = preferredId ? LEAD_ARTIFACTS.find(a => a.id === preferredId && !state.discoveredLeads.includes(a.id)) : null;
  if (!next) next = LEAD_ARTIFACTS.find(a => !state.discoveredLeads.includes(a.id));
  if (!next) { gainXP(25); showToast('★ Extra Vault Insight (+25 XP)!'); return; }
  state.discoveredLeads.push(next.id);
  state.leads = state.discoveredLeads.length;
  AudioEngine.sfx.lead();
  updateHUD();
  if (typeof Reactions !== 'undefined') {
    if (state.discoveredLeads.length === 2) Reactions.trigger('race_ancient_script');
    if (state.discoveredLeads.length >= 3) {
      Reactions.trigger('lead_3_heartbeat');
      Reactions.trigger('race_cosmic');
    }
  }
  const threadMeta = {
    kitchen: { lbl: '🥐 KITCHEN PROOF', perk: 'Unlocks Kitchen Strudel Proof vs. The Blind Warden (Foes Rattled + Grease Tile)!' },
    cellblocks: { lbl: '📜 CELLBLOCK PROOF', perk: 'Unlocks Ancient Charter Proof vs. The Blind Warden (Guard quits → 1v1 Duel & Quiet 0/3)!' },
    crypts: { lbl: '🌿 CRYPT PROOF', perk: 'Unlocks Church Moss Proof vs. The Blind Warden (Warden starts -12 Manergy!)!' }
  };
  const tm = threadMeta[next.thread] || threadMeta.crypts;
  openModalQueued(`EVIDENCE DISCOVERED • ${tm.lbl}`, [], `
    <div class="lead-card-box">
      <div class="lead-art">${next.svg}</div>
      <div style="display:flex; flex-direction:column; gap:7px;">
        <h3 class="display" style="color:var(--gold); font-size:16px;">${next.title}</h3>
        <p>${next.summary}</p>
        <p style="color:var(--moss); font-style:italic; border-left:2.5px solid var(--moss); padding-left:8px;">"${next.insight}"</p>
        <p style="color:var(--gold); font-size:12px; font-weight:700;">★ Boss Leverage: ${tm.perk}</p>
        <div style="text-align:right; margin-top:4px;"><button class="btn btn-gold" onclick="closeModal()">Continue</button></div>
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
      state.inSanctuary = true; state.roomsSinceCamp = 0; state.eventVisits.sanctuary = (state.eventVisits.sanctuary || 0) + 1; state.humanGrit = state.hero.raceId === 'human'; saveCampaign(true);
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
    id: 'meet_ted', districts: ['sluices'], secrecy: 3, insightNote: 'Share Blue Moss or charm Rocco to unlock The Rat Market & his story arc.', title: 'Rocco the Gun-Rat', cat: 'mystery', cue: 'blunderbuss', weight: 16,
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
    id: 'pipe_heist', districts: ['sluices'], priorityChain: true, secrecy: 4, insightNote: 'Guarded contraband cache holding Rocco\'s Sawed-Off Brass Barrel.', title: 'The Smugglers\' Heist', cat: 'combat', cue: 'heist', weight: 24,
    linkedTo: 'The Rat Market',
    sensory: 'Gunpowder smell & rattling guard spears.',
    clue: 'A guarded brass supply grate smelling of gunpowder and fresh pastries.',
    req: () => false,
    run: () => {
      const raidFn = () => { state.flags.heist_done = true; SceneEngine.clear(); startCombat('heist_guards'); };
      renderActivityScene('pipe_heist', 'The Smugglers\' Heist',
        `<g transform="translate(465, 220) scale(1.26)">${stripSvgWrap(svgEnemy('brute'))}</g>
         <g transform="translate(715, 224) scale(1.15)">${stripSvgWrap(svgEnemy('sniper'))}</g>`,
        [{ id: 'raid_crate', x: 585, y: 225, label: '⚔ Raid Contraband Cache', labelX: 585, labelY: 304, color: '#dc4c4c', ttTitle: 'Seized Syndicate Cache', ttBody: 'Defeat the guards to claim Rocco\'s Sawed-Off Brass Barrel!', onClick: raidFn, svg: `<circle cx="585" cy="236" r="24" fill="rgba(224,168,75,0.22)" stroke="#e0a84b" stroke-width="2"/>` }]);
      setEventUI('The Smugglers\' Heist', 'Chain 1 Finale', 'Two guards protect a seized contraband cache containing Rocco\'s Sawed-Off Brass Barrel!',
        [
          { text: '⚔ Raid the cache! (Guaranteed Rocco\'s Brass Barrel)', fn: raidFn },
          { text: 'Retreat for now', fn: () => { SceneEngine.clear(); presentPathways('You slip back before the guards notice.'); } }
        ], 'The Rat Market');
    }
  },
  {
    id: 'paperwork', districts: ['cellblocks'], secrecy: 4, insightNote: 'Starts M1 Main Chain: The Confiscated Seal.', title: 'The Gatekeeper\'s Toll', cat: 'mystery', cue: 'seals', weight: 1,
    sensory: 'Rattling iron keys & heavy boots.',
    clue: 'Rattling iron keys, red wax seals, and armored footsteps behind a heavy gate.',
    req: () => false,
    run: () => {
      const flipDesk = () => { state.flags.filed_42b = true; DialogueEngine.clear(); SceneEngine.clear(); startCombat('clerk_blockade'); };
      const talkScribe = () => DialogueEngine.start('paperwork_scribe', { speakerX: 585, speakerY: 132, onDone: () => bailOutActiveChain() });
      renderActivityScene('paperwork', 'The Gatekeeper\'s Toll',
        `<g transform="translate(730, 220) scale(1.26)">${stripSvgWrap(svgEnemy('brute'))}</g>`,
        [
          {
            id: 'pw_scribe', x: 585, y: 185, label: '🔑 Speak to Jailer', labelX: 585, labelY: 118, color: '#38bdf8',
            ttTitle: 'Royal Jailer', ttBody: 'Challenge the old charter or bluff your way past.',
            onClick: talkScribe,
            svg: `<g transform="translate(585, 193) scale(1.32)">${stripSvgWrap(svgEnemy('clerk'))}</g>`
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
    req: () => false,
    run: () => {
      const searchFn = () => {
        state.flags.sluice_done = true; state.inventory.push('martyr_ring'); gainXP(40); SceneEngine.clear(); awardNextLead();
        setEventUI('Vault Unsealed!', 'Loot Claimed', 'Recovered a <strong>Lead</strong> and the <strong>Ring of the Blind Martyr</strong>!',
          [{ text: '🚪 Continue Exploring →', fn: () => { hideLootShowcase(); presentPathways('You pocket the relic and step back into the corridor.'); } }]);
        if (typeof showLootShowcase === 'function') {
          showLootShowcase({ kind: 'chest', title: '📦 THE SEALED VAULT', subtitle: 'Centuries-Old Reliquary Opened', xpGain: 40, items: ['martyr_ring'], leadAwarded: true, keyItemLabel: '★ PROOF', keyItemSub: 'Boss Leverage!' });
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
    id: 'meet_gregory', districts: ['crypts'], secrecy: 3, insightNote: 'Debate theology or share moss to advance Brother Gregory\'s story arc.', title: 'The Confused Confessional', cat: 'mystery', cue: 'barrel_monk', weight: 15,
    sensory: 'Earnest whispering & warm beeswax.',
    clue: 'Earnest, confused chanting echoing from an overturned barrel.',
    req: () => !!state.flags.has_singing_chime && (state.companions.gregory.arcStage || 0) < 3,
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
      const medFn = () => statCheck('wis', 3, () => { state.flags.reliquary_unlocked = true; healHero(0, 6); gainXP(25); if (typeof upsertQuest === 'function') upsertQuest('side_reliquary', 'The Soot-Stained Reliquary', 'Confront or spare the Reliquary Zealot in The Sunken Crypts for the Relic Censer & Church Proof!', 'side'); SceneEngine.clear(); presentPathways('A hidden chant points to the Soot-Stained Reliquary!'); }, () => { SceneEngine.clear(); presentPathways('A cold drop lands in your ear.'); });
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
          svg: pngSvgLayer('assets/art/secrets/shrine_skull.webp', 690, 228, 32, 30, `<ellipse cx="706" cy="242" rx="12" ry="10" fill="#cbd5e1" stroke="#38bdf8" stroke-width="1.5"/><circle cx="702" cy="241" r="2.2" fill="#0b1017"/><circle cx="710" cy="241" r="2.2" fill="#e0a84b"/>`)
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
    req: () => false,
    run: () => {
      const fightFn = () => { state.flags.reliquary_done = true; SceneEngine.clear(); startCombat('reliquary_boss'); };
      renderActivityScene('reliquary', 'The Soot-Stained Reliquary', '', [
        {
          id: 'rel_zealot', x: 610, y: 205, label: '⚔ Challenge Zealot', labelX: 610, labelY: 298, color: '#dc4c4c',
          ttTitle: 'Reliquary Zealot', ttBody: 'Defeat the Zealot for the guaranteed Soot-Stained Relic Censer!',
          onClick: fightFn,
          svg: `<g transform="translate(610, 244) scale(1.59)">${stripSvgWrap(svgEnemy('zealot'))}</g>`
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
    id: 'blue_alcove', districts: ['crypts'], secrecy: 2, insightNote: 'Rich wall-moss harvest with low risk.', title: 'Blue Moss Alcove', cat: 'salvage', cue: 'moss_blue', weight: 15,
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
        `<g transform="translate(705, 144) scale(1.09)">${stripSvgWrap(svgEnemy('sniper'))}</g>`,
        [{
          id: 'ogre_npc', x: 560, y: 205, label: '⚔ Fight Ogre Now', labelX: 560, labelY: 294, color: '#dc4c4c',
          ttTitle: 'Soup-Spoon Ogre', ttBody: 'Click to attack immediately, or talk below.',
          onClick: fightFn,
          svg: `<g transform="translate(560, 242) scale(1.63)">${stripSvgWrap(svgEnemy('ogre'))}</g>`
        }]);
      talkOgre();
    }
  },
  {
    id: 'crawler_ambush', districts: ['crypts'], secrecy: 3, insightNote: '3-enemy surround ambush (Crawlers + Spitter)! Vault-Swap out of the pincer.', title: 'Lumpy Pipe-Crawler Nest', cat: 'combat', cue: 'claws', weight: 18,
    sensory: 'Wet squelching overhead & drifting spores.',
    clue: 'Wet squelching overhead, dark claw marks, and violet spores drifting down.',
    req: () => true,
    run: () => {
      const fightFn = () => { SceneEngine.clear(); startCombat('crawler_ambush'); };
      renderActivityScene('crawler_ambush', 'Lumpy Pipe-Crawler Nest',
        `<g transform="translate(730, 211) scale(1.26)">${stripSvgWrap(svgEnemy('spitter'))}</g>`,
        [{
          id: 'crawler_npc', x: 545, y: 222, label: '⚔ Engage Nest', labelX: 545, labelY: 296, color: '#dc4c4c',
          ttTitle: 'Armored Crawler & Spitter', ttBody: 'Click to fight, or roll past with DEX 4+ below.',
          onClick: fightFn,
          svg: `<g transform="translate(545, 219) scale(1.49)">${stripSvgWrap(svgEnemy('crawler'))}</g>`
        }]);
      setEventUI('Lumpy Pipe-Crawler Nest', 'Multi-Enemy Ambush', 'An Armored Crawler drops in front while a Spore-Spitter lurks in the backline!',
        [
          { text: '⚔ Stand and fight!', fn: fightFn },
          { text: '⚡ [DEX 4+] Roll past the ambush (+30 XP)', mustMeet: true, fn: () => statCheck('dex', 4, () => { gainXP(30); SceneEngine.clear(); presentPathways('Vaulted past cleanly!'); }, () => { fightFn(); }, { mustMeet: true }) }
        ]);
    }
  },
  {
    id: 'rat_patrol', districts: ['sluices'], secrecy: 3, insightNote: '3-enemy Chute-Rat pack (1 Crawler + 2 Crossbow Rats) — Push/Pull & AOE shine here!', title: 'Chute-Rat Ambush Pack', cat: 'combat', cue: 'rats', weight: 17,
    sensory: 'Clicking crossbow latches & chittering down the hall.',
    clue: 'A narrow stone corridor echoing with twin crossbow clicks and claws scraping ahead.',
    req: () => true,
    run: () => {
      const fightFn = () => { SceneEngine.clear(); startCombat('rat_pack'); };
      renderActivityScene('rat_patrol', 'Chute-Rat Ambush Pack',
        `<g transform="translate(755, 220) scale(1.15)">${stripSvgWrap(svgEnemy('sniper'))}</g>
         <g transform="translate(645, 228) scale(1.09)">${stripSvgWrap(svgEnemy('sniper'))}</g>`,
        [{
          id: 'rp_lead', x: 510, y: 238, label: '⚔ Engage Pack (3 Foes)', labelX: 510, labelY: 298, color: '#dc4c4c',
          ttTitle: 'Chute-Rat Pack (3 Enemies)', ttBody: '1 Chute-Crawler + 2 Crossbow Rats! Click to fight.',
          onClick: fightFn,
          svg: `<g transform="translate(510, 235) scale(1.29)">${stripSvgWrap(svgEnemy('crawler'))}</g>`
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
    id: 'cellblock_patrol', districts: ['cellblocks'], secrecy: 3, insightNote: '3-enemy Cellblock Patrol (2 Pit Guards + Crossbow Rat) — all start with +4 Opening Block!', title: 'Iron Cellblock Patrol', cat: 'combat', cue: 'heist', weight: 18,
    sensory: 'Marching iron boots & shields clacking in formation.',
    clue: 'Armored Pit Guards sweeping the cellblock corridor with a Crossbow Rat covering their rear.',
    req: () => true,
    run: () => {
      const fightFn = () => { SceneEngine.clear(); startCombat('cellblock_patrol'); };
      renderActivityScene('cellblock_patrol', 'Iron Cellblock Patrol',
        `<g transform="translate(755, 220) scale(1.15)">${stripSvgWrap(svgEnemy('sniper'))}</g>
         <g transform="translate(645, 220) scale(1.24)">${stripSvgWrap(svgEnemy('brute'))}</g>`,
        [{
          id: 'cbp_lead', x: 515, y: 220, label: '⚔ Engage Patrol (3 Foes)', labelX: 515, labelY: 298, color: '#dc4c4c',
          ttTitle: 'Iron Cellblock Patrol', ttBody: '2 Pit Guards + 1 Crossbow Rat (+4 Opening Block each!). Click to fight.',
          onClick: fightFn,
          svg: `<g transform="translate(515, 249) scale(1.43)">${stripSvgWrap(svgEnemy('brute'))}</g>`
        }]);
      setEventUI('Iron Cellblock Patrol', 'Old Cellblocks Combat • 🛡 Iron Discipline',
        'Two armored <strong>Pit Guards</strong> lock shields ahead while a <strong>Crossbow Rat</strong> aims down the corridor! <em>(Cellblocks Rule: Foes start with +4 Opening Block — Piercing, Spikes &amp; Shatter shine!)</em>',
        [
          { text: '⚔ Break their formation! (3 Enemies • Shield & Heavy Armor Loot)', fn: fightFn },
          { text: '👁 [WIS 4+] Duck into an empty cell until the patrol passes (+25 XP)', mustMeet: true, fn: () => statCheck('wis', 4, () => { gainXP(25); SceneEngine.clear(); presentPathways('You slip behind a rusted cell door until the boots fade.'); }, () => { fightFn(); }, { mustMeet: true }) }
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
        ``,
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
        if (typeof upsertQuest === 'function') upsertQuest('side_barnaby', 'Barnaby\'s Secret Lift', 'Inside the Locked Royal Pantry Valve (Kitchen Sluices), click the crooked brass latch on the upper-left wall!', 'side');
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
    req: () => !state.flags.class_disc_done && Object.keys(state.eventVisits || {}).length >= 2,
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
        if (typeof upsertQuest === 'function') upsertQuest('side_origin', d.title, 'Uncovered a personal clue linking your past upstairs to the sunken Vaults below.', 'side', true);
        state.materials = state.materials || {};
        const rew = d.apply();
        gainXP(35);
        awardNextLead(d.leadId);
        SceneEngine.clear();
        setEventUI(d.title, 'Personal Discovery', `${d.body}<br><br><strong style="color:var(--gold);">${d.rewardText}</strong>`,
          [{ text: '🚪 Continue Exploring →', fn: () => { hideLootShowcase(); presentPathways('The discovery lingers in your mind as you step back into the corridor.'); } }]);
        if (typeof showLootShowcase === 'function') {
          showLootShowcase({ kind: 'chest', title: `★ ${d.title.toUpperCase()}`, subtitle: 'Personal Origin Clue Found', xpGain: 35, scraps: rew.scraps, items: rew.items, materials: rew.materials, leadAwarded: true, keyItemLabel: '★ PROOF', keyItemSub: 'Boss Leverage!' });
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
    req: () => !!(state.flags.has_brass_seal && state.flags.has_singing_chime),
    run: () => {
      const fightFn = () => { DialogueEngine.clear(); SceneEngine.clear(); startCombat('auditor_boss'); };
      const talkBoss = () => DialogueEngine.start('auditor_boss', { speakerX: 645, speakerY: 112 });
      renderActivityScene('auditor_boss', 'Gate of The Blind Warden',
        `<circle cx="620" cy="182" r="110" fill="#a774e8" opacity="0.09"/>
         <g transform="translate(495, 251) scale(1.33)">${stripSvgWrap(svgEnemy('brute'))}</g>`,
        [{
          id: 'boss_auditor', x: 645, y: 185, label: '⚔ Attack Warden', labelX: 645, labelY: 294, color: '#dc4c4c',
          ttTitle: 'The Blind Warden (BOSS)', ttSub: 'Cunning 6 • Chapter I Finale',
          ttBody: 'Click to skip tribunal and fight immediately.',
          onClick: fightFn,
          svg: `<g transform="translate(645, 230) scale(1.85)">${stripSvgWrap(svgEnemy('auditor'))}</g>`
        }]);
      talkBoss();
    }
  },

  {
    id: 'ch2_square_hub', districts: ['square'], secrecy: 1, insightNote: 'Chapter II Main Hub: Gort\'s Forge (+1/+2 Gear), Marrow\'s Alchemy Kettle & Magister Pindle!', title: 'The Sunken Square', cat: 'safe', cue: 'campfire', weight: 18,
    sensory: 'Warm anvil sparks, bubbling herbal steam & chalk runes.',
    clue: 'A wide buried plaza lit by forge embers, violet kettles, and flickering brass streetlamps.',
    req: () => (state.chapter || 1) >= 2,
    run: () => {
      state.inSanctuary = true; state.roomsSinceCamp = 0;
      state.eventVisits.ch2_square_hub = (state.eventVisits.ch2_square_hub || 0) + 1;
      state.humanGrit = state.hero.raceId === 'human';
      saveCampaign(true);
      const doRest = () => {
        const cfg = getDiffCfg();
        const rHp = Math.round((9 + Math.floor(getStat('str')/2)*2) * cfg.campHealMult);
        const rMn = Math.round((9 + Math.floor(getStat('wis')/2)*2) * cfg.campHealMult);
        healHero(rHp, rMn);
        const cured = clearAllAfflictions(true, cfg.campCureCount);
        state.satiety = Math.max(1, state.satiety - 1);
        saveCampaign(true); SceneEngine.clear();
        presentPathways(`Rested by Gort's warm forge (+${rHp} HP, +${rMn} MN${cured ? `, cured ${cured} affliction(s)` : ''}).`);
      };
      const doLeave = () => { state.inSanctuary = false; SceneEngine.clear(); presentPathways('You stride out into the echoing corridors of The Buried Streets.'); };
      const openGort = () => openGortForgeModal(() => EVENTS.find(e => e.id === 'ch2_square_hub').run());
      const openMarrow = () => openMarrowBrewModal(() => EVENTS.find(e => e.id === 'ch2_square_hub').run());
      const openPindle = () => DialogueEngine.start('ch2_pindle', { speakerX: 780, speakerY: 148, onDone: () => EVENTS.find(e => e.id === 'ch2_square_hub').run() });
      const openPindleShop = () => openPindleShopModal(() => EVENTS.find(e => e.id === 'ch2_square_hub').run());

      renderActivityScene('ch2_square_hub', 'The Sunken Square — Ch. II Hub',
        `<ellipse cx="285" cy="252" rx="72" ry="20" fill="#f97316" opacity="0.14"/>
         <ellipse cx="480" cy="254" rx="72" ry="20" fill="#45b572" opacity="0.14"/>
         <circle cx="780" cy="256" r="62" fill="#a774e8" opacity="0.10"/>`,
        [
          { id: 'c2_gort', x: 285, y: 210, label: '⚒ Gort\'s Forge', labelX: 285, labelY: 292, color: '#f97316', ttTitle: 'Gort the Stubborn Blacksmith', ttBody: 'Forge +1 (Raw Iron) & +2 Masterwork (Sun-Brass) gear upgrades!', onClick: openGort, svg: `<rect x="253" y="218" width="64" height="36" rx="4" fill="#475569" stroke="#f97316" stroke-width="2.4"/><circle cx="285" cy="186" r="16" fill="#c48a7b" stroke="#0b1017" stroke-width="2.2"/><path d="M271 196 Q285 214 299 196" fill="#6b4c33" stroke="#0b1017" stroke-width="2"/>` },
          { id: 'c2_marrow', x: 480, y: 214, label: '🧪 Marrow\'s Kettle', labelX: 480, labelY: 292, color: '#45b572', ttTitle: 'Marrow the Moss-Witch', ttBody: 'Brew Monster Parts + Moss into Ch. II Belt Tonics!', onClick: openMarrow, svg: `<ellipse cx="480" cy="242" rx="28" ry="18" fill="#1e293b" stroke="#45b572" stroke-width="2.5"/><ellipse cx="480" cy="228" rx="22" ry="6" fill="#45b572"/><circle cx="480" cy="188" r="14" fill="#d9b296" stroke="#0b1017" stroke-width="2.2"/><polygon points="460,180 480,152 500,180" fill="#2e233b" stroke="#a774e8" stroke-width="2"/>` },
          { id: 'c2_pindle', x: 780, y: 210, label: '✨ Magister Pindle', labelX: 780, labelY: 292, color: '#a774e8', ttTitle: 'Magister Pindle (Guild Wizard)', ttBody: 'Learn resonance or browse Guild Staff & Provision Sash!', onClick: openPindle, svg: `<path d="M760 262 L768 196 Q780 186 792 196 L800 262 Z" fill="#2b2142" stroke="#e0a84b" stroke-width="2.2"/><circle cx="780" cy="182" r="13" fill="#eed2bd" stroke="#0b1017" stroke-width="2"/><polygon points="763,172 780,144 797,172" fill="#3b2663" stroke="#e0a84b" stroke-width="2"/>` }
        ]);
      setEventUI('The Sunken Square', 'Chapter II Main Sanctuary',
        'Ancient brass lanterns illuminate a sunken pre-Empire plaza. Click <strong>Gort</strong> to forge +1/+2 gear, <strong>Marrow</strong> to brew monster parts &amp; moss, or <strong>Magister Pindle</strong> for Guild gear &amp; trade-off relics.',
        [
          { text: `⚒ Gort's Forge — Upgrade Equipped Gear (Raw Iron: ${state.materials?.raw_iron || 0} • Sun-Brass: ${state.materials?.sun_brass || 0})`, fn: openGort },
          { text: `🧪 Marrow the Moss-Witch — Brew Ch. II Belt Tonics`, fn: openMarrow },
          { text: `✨ Magister Pindle — Guild Dialogue & Specialty Wares`, fn: openPindle },
          { text: `🛒 Browse Pindle's Guild Stall (Staff, Provision Sash +2 Max Sat, Aegis)`, fn: openPindleShop },
          { text: `🔥 Rest by the Forge (-1 Satiety) • 📦 Stash (${state.stashedScraps})`, fn: doRest },
          { text: '🚪 Explore The Buried Streets →', fn: doLeave }
        ]);
    }
  },
  {
    id: 'ch2_harvester_patrol', districts: ['square'], secrecy: 3, insightNote: 'Church Harvester Patrol — wearing Ashen Harvester\'s Hood lets you bluff past for free Sun-Brass!', title: 'Church Harvester Patrol', cat: 'combat', cue: 'reliquary', weight: 18,
    sensory: 'Brass scraping tools & chanting Cathedral scouts.',
    clue: 'A Cathedral Harvester and Fungal-Stalker hauling glowing moss sacks across the buried plaza.',
    req: () => (state.chapter || 1) >= 2,
    run: () => {
      const hasDisguise = state.hero?.equip?.head === 'harvester_hood';
      const fightFn = () => { SceneEngine.clear(); startCombat('ch2_harvester_patrol'); };
      const bluffDisguise = () => {
        state.materials = state.materials || {};
        state.materials.sun_brass = (state.materials.sun_brass || 0) + 1;
        state.scraps += 20; gainXP(45);
        AudioEngine.sfx.chime(); SceneEngine.clear();
        showToast('🎭 Harvester Disguise Worked! (+1 Sun-Brass, +20 Scraps, +45 XP!)');
        presentPathways('The Cathedral Harvester salutes your Ashen Harvester\'s Hood, apologizes for blocking the plaza, and hands over +1 Sun-Brass & +20 Scraps!');
      };
      renderActivityScene('ch2_harv', 'Church Harvester Patrol',
        `<g transform="translate(725, 220) scale(1.21)">${stripSvgWrap(svgEnemy('crawler'))}</g>`,
        [{ id: 'c2_hp', x: 540, y: 218, label: hasDisguise ? '🎭 Pull Harvester Rank!' : '⚔ Confront Harvesters', labelX: 540, labelY: 296, color: hasDisguise ? '#c084fc' : '#dc4c4c', ttTitle: 'Cathedral Harvester Patrol', ttBody: hasDisguise ? 'Your Ashen Harvester\'s Hood fools them completely!' : 'Defeat or Spare them for Sun-Brass & loot!', onClick: hasDisguise ? bluffDisguise : fightFn, svg: `<g transform="translate(540, 213) scale(1.44)">${stripSvgWrap(svgEnemy('zealot'))}</g>` }]
      );
      setEventUI('Church Harvester Patrol', 'The Sunken Square • Chapter II',
        'A hooded <strong>Cathedral Harvester</strong> and tamed <strong>Street Fungal-Stalker</strong> block the plaza archway!' + (hasDisguise ? '<br><br><strong style="color:var(--violet);">🎭 Disguise Active: They see your Ashen Harvester\'s Hood and assume you\'re a Senior Inquisitor!</strong>' : ''),
        [
          ...(hasDisguise ? [{ text: '🎭 [Ashen Harvester\'s Hood] Pull Senior Rank & Confiscate +1 Sun-Brass +20 Scraps!', fn: bluffDisguise }] : []),
          { text: '⚔ Engage the Harvester Patrol!', fn: fightFn }
        ]);
    }
  },
  {
    id: 'ch2_sweeper_ambush', districts: ['square'], secrecy: 3, insightNote: 'Clockwork Sweeper + Cathedral Harvester on Brass Vent & High Ground.', title: 'Clockwork Sweeper Watch', cat: 'combat', cue: 'heist', weight: 17,
    sensory: 'Rhythmic 4/4 bronze gears clicking down the buried avenue.',
    clue: 'A massive pre-Empire Clockwork Sweeper patrolling an ancient brass-plated avenue.',
    req: () => (state.chapter || 1) >= 2,
    run: () => {
      const fightFn = () => { SceneEngine.clear(); startCombat('ch2_sweeper_ambush'); };
      renderActivityScene('ch2_sw', 'Clockwork Sweeper Watch',
        `<g transform="translate(730, 216) scale(1.15)">${stripSvgWrap(svgEnemy('zealot'))}</g>`,
        [{ id: 'c2_sw', x: 540, y: 218, label: '⚔ Engage Clockwork Sweeper', labelX: 540, labelY: 296, color: '#e0a84b', ttTitle: 'Clockwork Sweeper', ttBody: 'Drops Sun-Brass & Ch. II gear!', onClick: fightFn, svg: `<g transform="translate(540, 213) scale(1.45)">${stripSvgWrap(svgEnemy('brute'))}</g>` }]
      );
      setEventUI('Clockwork Sweeper Watch', 'Sunken Square Combat • ⚙ Brass Echo',
        'A four-hundred-year-old <strong>Clockwork Sweeper</strong> grinds down the sunken cobbles with a Harvester trailing behind it!',
        [{ text: '⚔ Confront the Clockwork Sweeper!', fn: fightFn }]);
    }
  },
  {
    id: 'ch2_sunbrass_conduit', districts: ['square'], secrecy: 2, insightNote: 'Rich Ch. II Gathering Room: Sun-Brass, Singing Stone & Aqueduct Counterweight #1!', title: 'Collapsed Clocktower Conduit', cat: 'salvage', cue: 'glow_vein', weight: 18,
    sensory: 'Golden alloy glinting beneath a fallen brass clock-face.',
    clue: 'A cracked pre-Empire clocktower housing gleaming Sun-Brass gears and a heavy Aqueduct Counterweight.',
    req: () => (state.chapter || 1) >= 2,
    run: () => {
      const needCw = !state.flags.ch2_cw_square;
      const claimCw = () => statCheck('str', 4, () => {
        state.flags.ch2_cw_square = true;
        state.materials = state.materials || {};
        state.materials.sun_brass = (state.materials.sun_brass || 0) + 1;
        gainXP(45); AudioEngine.sfx.victory();
        if (typeof syncMainQuestEntry === 'function') syncMainQuestEntry();
        SceneEngine.clear();
        showToast('⚙ Recovered Aqueduct Counterweight #1 (+1 Sun-Brass, +45 XP)!');
        presentPathways('You heft the heavy <strong>Brass Counterweight (1/2)</strong> from the fallen clocktower! Now seek the second inside <strong>The Brass Foundry</strong>.');
      }, () => {});
      const harvestBrass = () => statCheck('wis', 3, () => {
        state.materials = state.materials || {};
        state.materials.sun_brass = (state.materials.sun_brass || 0) + 1;
        state.materials.singing_stone = (state.materials.singing_stone || 0) + 1;
        gainXP(30); AudioEngine.sfx.chime(); SceneEngine.clear();
        presentPathways('Harmonically extracted +1 Sun-Brass & +1 Singing Stone for Gort\'s Forge!');
      }, () => { SceneEngine.clear(); presentPathways('The brittle casing crumbled before you could pry it free.'); });
      renderActivityScene('ch2_clock', 'Collapsed Clocktower Conduit', '', [
        { id: 'c2_cw', x: 540, y: 204, label: needCw ? '⚙ Pry Counterweight (STR 4+)' : '✨ Mine Sun-Brass (WIS 3+)', labelX: 540, labelY: 288, color: '#e0a84b', ttTitle: 'Fallen Clocktower Gear', ttBody: needCw ? 'Ch. II Main Objective: Aqueduct Counterweight #1!' : 'Gather Sun-Brass & Singing Stone!', onClick: needCw ? claimCw : harvestBrass, svg: `<circle cx="540" cy="204" r="36" fill="#261f14" stroke="#e0a84b" stroke-width="3.5"/><circle cx="540" cy="204" r="14" fill="#38bdf8"/>` }
      ]);
      setEventUI('Collapsed Clocktower Conduit', needCw ? 'Ch. II Main Objective • Counterweight 1/2' : 'Ch. II Gathering Room',
        needCw
          ? 'Wedged beneath a fallen bronze clock-face gleams <strong>Aqueduct Counterweight #1</strong> — plus exposed veins of Sun-Brass!'
          : 'Golden veins of Sun-Brass and resonant Singing Stone hum inside the open clocktower.',
        [
          ...(needCw ? [{ text: '⚙ [STR 4+] Heave Aqueduct Counterweight #1 (+1 Sun-Brass, +45 XP)', fn: claimCw }] : []),
          { text: '👁 [WIS 3+] Extract Sun-Brass & Singing Stone (+30 XP)', fn: harvestBrass },
          { text: '🚪 Move On', fn: () => { SceneEngine.clear(); presentPathways('You leave the silent clocktower behind.'); } }
        ]);
    }
  },
  {
    id: 'ch2_foundry_nook', districts: ['foundry'], secrecy: 2, insightNote: 'Brass Foundry Sanctuary: Cool off from Scorched Grates & rest safely.', title: 'Forgemaster\'s Alcove', cat: 'safe', cue: 'guardroom', weight: 16,
    sensory: 'Cool drafting air beside a quiet bronze quenching trough.',
    clue: 'A sheltered foundry niche insulated from the molten pipes.',
    req: () => (state.chapter || 1) >= 2,
    run: () => {
      state.inSanctuary = true; state.roomsSinceCamp = 0;
      state.eventVisits.ch2_foundry_nook = (state.eventVisits.ch2_foundry_nook || 0) + 1;
      const doRest = () => { const cfg = getDiffCfg(); healHero(Math.round(10 * cfg.campHealMult), Math.round(10 * cfg.campHealMult)); clearAllAfflictions(true, cfg.campCureCount); state.satiety = Math.max(1, state.satiety - 1); saveCampaign(true); SceneEngine.clear(); presentPathways('Cooled off in the Forgemaster\'s Alcove.'); };
      renderActivityScene('ch2_fnook', 'Forgemaster\'s Alcove', '', [{ id: 'c2_qt', x: 540, y: 215, label: '🔥 Rest by Quench Trough', labelX: 540, labelY: 292, color: '#45b572', ttTitle: 'Quenching Trough', ttBody: 'Rest safely (-1 Satiety).', onClick: doRest, svg: `<rect x="488" y="196" width="104" height="44" rx="5" fill="#182636" stroke="#38bdf8" stroke-width="2.5"/>` }]);
      setEventUI('Forgemaster\'s Alcove', 'Brass Foundry Sanctuary', 'A cool stone alcove shielded from the roaring foundry grates.',
        [{ text: '🛏 Rest (-1 Satiety)', fn: doRest }, { text: '🚪 Step Back Into The Brass Foundry', fn: () => { state.inSanctuary = false; SceneEngine.clear(); presentPathways('Heat washes back over your cloak.'); } }]);
    }
  },
  {
    id: 'ch2_foundry_watch', districts: ['foundry'], secrecy: 3, insightNote: '3-Foe Foundry Watch guarding Aqueduct Counterweight #2!', title: 'Foundry Automaton Watch', cat: 'combat', cue: 'heist', weight: 20,
    sensory: 'Hissing bronze vents & heavy piston footsteps.',
    clue: 'A Clockwork Sweeper, Fungal-Stalker, and Cathedral Harvester guarding the second Counterweight.',
    req: () => (state.chapter || 1) >= 2,
    run: () => {
      const fightFn = () => {
        state.flags.ch2_cw_foundry = true;
        if (typeof syncMainQuestEntry === 'function') syncMainQuestEntry();
        SceneEngine.clear();
        startCombat('ch2_foundry_watch', { openerNote: '🔥 Foundry Watch: Defeat them to claim Aqueduct Counterweight #2!' });
      };
      renderActivityScene('ch2_fw', 'Foundry Automaton Watch',
        `<g transform="translate(730, 220) scale(1.15)">${stripSvgWrap(svgEnemy('zealot'))}</g>`,
        [{ id: 'c2_fw', x: 540, y: 218, label: '⚔ Seize Counterweight #2', labelX: 540, labelY: 296, color: '#f97316', ttTitle: 'Foundry Automaton Watch', ttBody: '3-Foe Foundry Fight on Scorched Grates & Spikes!', onClick: fightFn, svg: `<g transform="translate(540, 213) scale(1.45)">${stripSvgWrap(svgEnemy('brute'))}</g>` }]
      );
      setEventUI('Foundry Automaton Watch', 'Brass Foundry • Counterweight 2/2',
        'Overlooking a glowing bronze smelting grate stands a 3-foe <strong>Foundry Automaton Watch</strong> guarding <strong>Aqueduct Counterweight #2</strong>!',
        [{ text: '⚔ Engage the Foundry Watch! (Claims Counterweight #2)', fn: fightFn }]);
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
    if (typeof completeQuest === 'function') completeQuest('side_barnaby', 'Opened the Forgotten Dumbwaiter Vault and claimed the Monarch\'s Spare Gravy-Boat!');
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
        svg: pngSvgLayer('assets/art/secrets/gravy_boat.webp', 506, 166, 88, 56, `<path d="M518 206 Q550 226 584 202 L592 184 Q550 194 510 184 Z" fill="#e0a84b" stroke="#0b1017" stroke-width="2.4"/><path d="M584 188 Q600 184 596 200 Q592 210 578 206" fill="none" stroke="#e0a84b" stroke-width="3.5"/><circle cx="550" cy="182" r="6" fill="#38bdf8" opacity="0.8"/>`)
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

/* ============================================================================
   M8.7.2 CHAIN & BIVOUAC CHECKPOINT ENGINE (B1/B2 BORDERS + 5-STEP M1/M2 MAIN CHAINS)
   ============================================================================ */
function getChainData(chainId) {
  state.chainData = state.chainData || {};
  if (!state.chainData[chainId]) {
    state.chainData[chainId] = { started: false, completed: false, checkpointIdx: 0, committedChoice: null, seenSteps: [] };
  }
  return state.chainData[chainId];
}

function renderBivouacStep({ chainId, stepIdx, title, tag, body, npcId = null, npcName = '', npcLine = '', theme, onContinue, onBail }) {
  const cd = getChainData(chainId);
  if (cd.checkpointIdx < stepIdx) {
    cd.checkpointIdx = stepIdx;
    saveCampaign(true);
    showToast(`🏕 Bivouac Checkpoint Saved (${title})!`);
  }
  const doBivRest = () => {
    const cfg = getDiffCfg();
    const rHp = Math.round((7 + Math.floor(getStat('str')/2)*2) * cfg.campHealMult);
    const rMn = Math.round((7 + Math.floor(getStat('wis')/2)*2) * cfg.campHealMult);
    healHero(rHp, rMn);
    const cured = clearAllAfflictions(true, Math.min(1, cfg.campCureCount));
    state.satiety = Math.max(1, state.satiety - 1);
    saveCampaign(true);
    AudioEngine.sfx.chime();
    showToast(`🔥 Bivouac Rest: +${rHp} HP, +${rMn} MN (-1 Satiety)${cured ? `, cured ${cured} Affliction` : ''}!`);
    renderBiv();
  };
  const renderBiv = () => {
    const hs = [];
    hs.push({
      id: 'biv_fire', x: 460, y: 222, label: '🔥 Catch Breath (-1 SAT)', labelX: 460, labelY: 292, color: '#45b572',
      ttTitle: 'Bare Corridor Bivouac', ttSub: 'Checkpoint Auto-Saved • No Shop/Stash',
      ttBody: 'Restore HP & MN (-1 Satiety) before pressing deeper.',
      onClick: doBivRest,
      svg: `<ellipse cx="460" cy="252" rx="46" ry="13" fill="#45b572" opacity="0.2"/><rect x="424" y="232" width="72" height="26" rx="4" fill="#2c3a4b" stroke="#45b572" stroke-width="2.2"/><circle cx="460" cy="216" r="10" fill="#fde047" opacity="0.28"/><rect x="455" y="210" width="10" height="14" rx="2" fill="#e0a84b" stroke="#0b1017" stroke-width="1.6"/>`
    });
    if (npcId) {
      hs.push({
        id: 'biv_npc', x: 630, y: 214, label: `💬 ${npcName}`, labelX: 630, labelY: 292, color: '#e0a84b',
        ttTitle: npcName, ttBody: 'Click for banter.',
        onClick: () => SceneEngine.showBubble(630, 152, npcName, npcLine),
        svg: `<g transform="translate(630, 214) scale(1.25)">${stripSvgWrap(svgCompanion(npcId))}</g>`
      });
    }
    renderActivityScene(`biv_${chainId}`, title, `<rect x="340" y="136" width="380" height="150" rx="8" fill="${theme?.bgFill || '#111926'}" stroke="${theme?.accent || '#45b572'}" stroke-width="2.5" opacity="0.85"/>`, hs);
    const choices = [
      { text: `▲ Press Deeper Along Trail (Next Step →)`, fn: () => { SceneEngine.clear(); onContinue(); } },
      { text: `🔥 Catch Breath at Bivouac (-1 Satiety • Tune Gear in Top-Right)`, fn: doBivRest },
      { text: `► Exit Side-Grate (Leaves Trail — Resumes From This Bivouac Later!)`, fn: () => { SceneEngine.clear(); onBail(); } }
    ];
    setEventUI(title, `${tag} • 🏕 CHECKPOINT SAVED`, `${body}<br><br><em style="color:var(--moss);">★ Checkpoint saved! If you exit or fall ahead, re-entering this chain resumes cleanly right here.</em>`, choices);
  };
  renderBiv();
}

const CHAIN_DEFS = {
  b1_iron_gate: {
    id: 'b1_iron_gate', kind: 'border', targetDistrict: 'cellblocks',
    title: 'The Iron Sluice-Gate', stepCount: 3, secrecy: 2,
    sensory: 'SIGNPOST: "CELLBLOCK DRAIN — AUTHORIZED TURNKEYS ONLY" (Border Journey → Old Cellblocks)',
    steps: [
      {
        title: 'Rusted Iron Bulkhead', cue: 'signpost',
        theme: { name: 'SLUICES → CELLBLOCKS (1/3)', accent: '#cbd5e1', bgFill: '#121316', wallLine: '#282d38', floorFill: '#181c24' },
        bailout: true,
        run: () => {
          const passBulkhead = () => { SceneEngine.clear(); advanceActiveChain(); };
          renderActivityScene('b1_step1', 'The Iron Sluice-Gate (1/3)',
            `<rect x="400" y="96" width="300" height="190" rx="6" fill="#18202c" stroke="#94a3b8" stroke-width="3.5"/>
             <line x1="460" y1="96" x2="460" y2="286" stroke="#475569" stroke-width="6"/><line x1="550" y1="96" x2="550" y2="286" stroke="#475569" stroke-width="6"/><line x1="640" y1="96" x2="640" y2="286" stroke="#475569" stroke-width="6"/>`,
            [{ id: 'b1_bar', x: 550, y: 192, label: '💪 Heave Bulkhead (STR 3+)', labelX: 550, labelY: 274, color: '#dc4c4c', ttTitle: 'Rusted Iron Bulkhead', ttBody: 'Force open into the Cellblock drain.', onClick: () => statCheck('str', 3, passBulkhead, () => {}), svg: `<circle cx="550" cy="192" r="28" fill="#2c3a4d" stroke="#cbd5e1" stroke-width="4"/>` }]
          );
          setEventUI('The Iron Sluice-Gate (Step 1/3)', 'Border Journey → Old Cellblocks',
            'Warm kitchen brick narrows into cold, wet iron masonry. A riveted prison bulkhead blocks the drain — faint clanking shields echo beyond.',
            [
              { text: '💪 [STR 3+] Wrench the rusted bulkhead open →', fn: () => statCheck('str', 3, passBulkhead, () => {}) },
              { text: '⚡ [DEX 3+] Slip the latch pins cleanly through the bars →', fn: () => statCheck('dex', 3, passBulkhead, () => {}) },
              { text: '► Turn back to The Kitchen Sluices (Leave Border Journey)', fn: () => bailOutActiveChain() }
            ]);
        }
      },
      {
        title: 'Turnkey Advance Guard', cue: 'heist',
        theme: { name: 'IRON DRAIN CORRIDOR (2/3)', accent: '#94a3b8', bgFill: '#0e131b', wallLine: '#1d2838', floorFill: '#151e2b' },
        bailout: false,
        run: () => {
          const fightFn = () => {
            SceneEngine.clear();
            startCombat('b1_turnkey_guard', {
              forceDistrictRule: 'cellblocks',
              openerNote: '🛡 CELLBLOCKS LESSON: Foes start +4 Block! Use Piercing, Spikes (T4) & High Ground (T2)!'
            });
          };
          renderActivityScene('b1_step2', 'Turnkey Advance Guard (2/3)',
            `<g transform="translate(720, 254) scale(1.24)">${stripSvgWrap(svgEnemy('sniper'))}</g>`,
            [{ id: 'b1_g', x: 540, y: 220, label: '⚔ Break Turnkey Watch!', labelX: 540, labelY: 296, color: '#dc4c4c', ttTitle: 'Iron Sluice-Gate Watch', ttBody: 'Pit Guard + Crossbow Rat with +4 Opening Block, Spikes & High Ground!', onClick: fightFn, svg: `<g transform="translate(540, 249) scale(1.47)">${stripSvgWrap(svgEnemy('brute'))}</g>` }]
          );
          setEventUI('Turnkey Advance Guard (Step 2/3)', 'Border Gate Combat • 🛡 Iron Discipline',
            'Overhead copper grease pipes end abruptly at rusted prison bars! A <strong>Pit Guard</strong> and <strong>Crossbow Rat</strong> brace behind iron shields.<br><br><em>District Preview:</em> Cellblock foes start with <strong>+4 Opening Block</strong>, and the floor features <strong>▲ Spiked Grates (4 Piercing)</strong> &amp; <strong>⬆ High Ground (+2 Dmg / +1 Range)</strong>!',
            [{ text: '⚔ Break through to The Old Cellblocks! (Combat Gate)', fn: fightFn }]);
        }
      },
      {
        title: 'The Old Cellblocks Arch', cue: 'crossover',
        theme: { name: 'THE OLD CELLBLOCKS (ARRIVED!)', accent: '#cbd5e1', bgFill: '#0e131b', wallLine: '#1d2838', floorFill: '#151e2b' },
        bailout: false,
        run: () => {
          const cd = getChainData('b1_iron_gate');
          cd.completed = true;
          if (!state.unlockedDistricts.includes('cellblocks')) state.unlockedDistricts.push('cellblocks');
          state.currentDistrict = 'cellblocks';
          state.districtSteps = 0;
          state.activeChain = null;
          gainXP(35);
          if (typeof syncMainQuestEntry === 'function') syncMainQuestEntry();
          if (typeof renderStageBg === 'function') renderStageBg();
          saveCampaign(true);
          AudioEngine.sfx.victory();
          showToast('🏛 Unlocked The Old Cellblocks! (+35 XP • Direct Shortcut Opened!)');
          presentPathways('You step beneath the iron arch into <strong>The Old Cellblocks</strong>. <em>Far below, a single heavy brass scale clangs once—answering your boots.</em>');
        }
      }
    ]
  },

  b2_singing_culvert: {
    id: 'b2_singing_culvert', kind: 'border', targetDistrict: 'crypts',
    title: 'The Singing Culvert', stepCount: 3, secrecy: 3,
    sensory: 'CARVED WARNING: "DO NOT DESCEND — MASONRY HUMS IN 4/4 TIME" (Harder Border Journey → Sunken Crypts)',
    steps: [
      {
        title: 'The 400-Year Masonry Crack', cue: 'signpost',
        theme: { name: 'DESCENDING TO CRYPTS (1/3)', accent: '#38bdf8', bgFill: '#0c1320', wallLine: '#1a2f47', floorFill: '#111c2c' },
        bailout: true,
        run: () => {
          const squeezeIn = () => { SceneEngine.clear(); advanceActiveChain(); };
          renderActivityScene('b2_step1', 'The Singing Culvert (1/3)',
            `<ellipse cx="555" cy="276" rx="160" ry="20" fill="#a774e8" opacity="0.22"/>
             <path d="M475 96 L515 188 L490 286 M635 96 L600 176 L625 286" stroke="#38bdf8" stroke-width="4" fill="none"/>`,
            [{ id: 'b2_cr', x: 555, y: 196, label: '👁 Read Spore Drafts (WIS 3+)', labelX: 555, labelY: 278, color: '#38bdf8', ttTitle: '400-Year Acoustic Crack', ttBody: 'Navigate the violet spore draft safely.', onClick: () => statCheck('wis', 3, squeezeIn, () => {}), svg: `<circle cx="555" cy="196" r="30" fill="#1b1530" stroke="#a774e8" stroke-width="3"/>` }]
          );
          setEventUI('The 400-Year Crack (Step 1/3)', 'Harder Border Journey → Sunken Crypts',
            'Modern brick and iron end cleanly at a jagged seam of dry-fit ancient stonework humming in exact 4/4 time. Violet spore-mist drifts out from the dark.',
            [
              { text: '👁 [WIS 3+] Hold breath on the 4/4 rhythm and slip through →', fn: () => statCheck('wis', 3, squeezeIn, () => {}) },
              { text: '⚡ [DEX 4+] Vault the wet mossy ledge past the spore vent →', fn: () => statCheck('dex', 4, squeezeIn, () => {}) },
              { text: '► Turn back to safety (Leave Border Journey)', fn: () => bailOutActiveChain() }
            ]);
        }
      },
      {
        title: 'Crypt Threshold Pack', cue: 'claws',
        theme: { name: 'HUMMING CULVERT (2/3)', accent: '#a774e8', bgFill: '#0b1020', wallLine: '#231d42', floorFill: '#10182b' },
        bailout: false,
        run: () => {
          const fightFn = () => {
            SceneEngine.clear();
            startCombat('b2_crypt_threshold', {
              forceDistrictRule: 'crypts',
              openerNote: '💧 CRYPTS LESSON: 4/4 Hum pulses +2 Enemy MN on Turn 2! Contest Glowing Moss (T2) & Low Ground (T4)!'
            });
          };
          renderActivityScene('b2_step2', 'Crypt Threshold Pack (2/3)',
            `<g transform="translate(740, 254) scale(1.24)">${stripSvgWrap(svgEnemy('spitter'))}</g>
             <g transform="translate(630, 228) scale(1.09)">${stripSvgWrap(svgEnemy('crawler'))}</g>`,
            [{ id: 'b2_pk', x: 510, y: 224, label: '⚔ Fight Threshold Pack (3 Foes)', labelX: 510, labelY: 298, color: '#a774e8', ttTitle: 'Crypt Threshold Pack', ttBody: '2 Crawlers + 1 Spore-Spitter under The 4/4 Hum! (Recommended Lv 2-3+)', onClick: fightFn, svg: `<g transform="translate(510, 221) scale(1.36)">${stripSvgWrap(svgEnemy('crawler'))}</g>` }]
          );
          setEventUI('Crypt Threshold Pack (Step 2/3)', 'Harder Border Combat • 💧 The 4/4 Hum',
            'Blue moss drapes tall gothic-like arches ahead — and three twitching Crypt creatures drop from the ceiling!<br><br><em>District Preview:</em> Sunken Crypts foes hit harder (1.2×), resonate <strong>+2 MN on Turn 2</strong>, and fight over <strong>🌿 Glowing Moss (+3 MN)</strong> &amp; <strong>⬇ Low Ground</strong>!',
            [{ text: '⚔ Clear the Singing Culvert! (3 Foes • Tougher Gate)', fn: fightFn }]);
        }
      },
      {
        title: 'Dry Stone Niche & Crypt Arch', cue: 'bivouac',
        theme: { name: 'THE SUNKEN CRYPTS (ARRIVED!)', accent: '#38bdf8', bgFill: '#0c121e', wallLine: '#16273d', floorFill: '#111d2e' },
        bailout: false,
        run: () => {
          const enterCrypts = () => {
            const cd = getChainData('b2_singing_culvert');
            cd.completed = true;
            if (!state.unlockedDistricts.includes('crypts')) state.unlockedDistricts.push('crypts');
            state.currentDistrict = 'crypts';
            state.districtSteps = 0;
            state.activeChain = null;
            gainXP(50);
            if (typeof syncMainQuestEntry === 'function') syncMainQuestEntry();
            if (typeof renderStageBg === 'function') renderStageBg();
            saveCampaign(true);
            AudioEngine.sfx.victory();
            showToast('🏛 Unlocked The Sunken Crypts! (+50 XP • Direct Shortcut Opened!)');
            presentPathways('You pass beneath the cyan arch into <strong>The Sunken Crypts</strong>. <em>The stonework hums in 4/4 time—and a blindfolded chime rings softly from the dark below.</em>');
          };
          const quickBreath = () => {
            const cfg = getDiffCfg();
            healHero(Math.round(6 * cfg.campHealMult), Math.round(6 * cfg.campHealMult));
            state.satiety = Math.max(1, state.satiety - 1);
            showToast('🔥 Caught your breath in the dry stone niche (-1 Satiety)!');
            SceneEngine.clear();
            enterCrypts();
          };
          renderActivityScene('b2_step3', 'Dry Stone Niche (3/3)',
            `<ellipse cx="550" cy="276" rx="150" ry="18" fill="#38bdf8" opacity="0.22"/>`,
            [{ id: 'b2_arch', x: 550, y: 204, label: '🏛 Enter Sunken Crypts', labelX: 550, labelY: 288, color: '#38bdf8', ttTitle: 'Sunken Crypts Archway', ttBody: 'Step into District 3 (+50 XP & unlocks shortcut).', onClick: () => { SceneEngine.clear(); enterCrypts(); }, svg: `<path d="M500 272 L500 156 Q550 110 600 156 L600 272 Z" fill="#080d16" stroke="#38bdf8" stroke-width="3.5"/>` }]
          );
          setEventUI('Dry Stone Niche (Step 3/3)', 'Threshold Cleared!',
            'The culvert widens into an ancient blue-lit gallery. A dry stone alcove beside the arch lets you catch your breath before stepping into <strong>The Sunken Crypts</strong>.',
            [
              { text: '🏛 Step straight into The Sunken Crypts (+50 XP & Unlock Shortcut)', fn: () => { SceneEngine.clear(); enterCrypts(); } },
              { text: '🔥 Take a quick breather first (+6 HP/MN, -1 Satiety) → Enter Crypts', fn: quickBreath }
            ]);
        }
      }
    ]
  },

  m1_seal: {
    id: 'm1_seal', kind: 'main', district: 'cellblocks',
    title: 'The Confiscated Seal', stepCount: 5, secrecy: 2,
    sensory: 'MAIN QUEST: Rattling iron keys & a furious Royal Jailer muttering about a barrel-monk.',
    steps: [
      {
        title: 'The Gatekeeper\'s Toll', cue: 'seals',
        theme: { name: 'THE CONFISCATED SEAL (1/5)', accent: '#e0a84b', bgFill: '#0e131b', wallLine: '#1d2838', floorFill: '#151e2b' },
        bailout: false,
        run: () => {
          const cd = getChainData('m1_seal');
          if (cd.seenSteps.includes(0) && cd.committedChoice) {
            showToast(`📜 Returning to Cellblock Wing (Choice locked: ${cd.committedChoice.toUpperCase()})`);
            advanceActiveChain();
            return;
          }
          const talkScribe = () => DialogueEngine.start('paperwork_scribe', { speakerX: 585, speakerY: 132, onDone: () => bailOutActiveChain() });
          renderActivityScene('paperwork', 'The Gatekeeper\'s Toll (1/5)',
            `<g transform="translate(730, 220) scale(1.26)">${stripSvgWrap(svgEnemy('brute'))}</g>`,
            [{ id: 'pw_scribe', x: 585, y: 185, label: '🔑 Speak to Jailer', labelX: 585, labelY: 118, color: '#38bdf8', ttTitle: 'Royal Jailer', ttBody: 'Confront him about Brother Gregory\'s Brass Seal.', onClick: talkScribe, svg: `<g transform="translate(585, 193) scale(1.32)">${stripSvgWrap(svgEnemy('clerk'))}</g>` }]
          );
          talkScribe();
        }
      },
      {
        title: 'The Iron Gauntlet', cue: 'heist',
        theme: { name: 'CELLBLOCK GAUNTLET (2/5)', accent: '#94a3b8', bgFill: '#0d121a', wallLine: '#233044', floorFill: '#141d29' },
        bailout: false,
        run: () => {
          const cd = getChainData('m1_seal');
          const hasPass = cd.committedChoice && cd.committedChoice !== 'fight';
          const encId = hasPass ? 'm1_gauntlet_light' : 'm1_gauntlet_full';
          const fightFn = () => {
            SceneEngine.clear();
            startCombat(encId, hasPass
              ? { startSidestep: 1, openerNote: '🔑 Stamped Hall-Pass: 1 Pit Guard stood aside & +1 Opening Sidestep!' }
              : { openerNote: '⚔ Desk Flipped! Full 3-Enemy Cellblock Shift!' });
          };
          renderActivityScene('m1_step2', 'The Iron Gauntlet (2/5)',
            `<g transform="translate(740, 254) scale(1.24)">${stripSvgWrap(svgEnemy('sniper'))}</g>`,
            [{ id: 'm1_g2', x: 550, y: 222, label: hasPass ? '⚔ Push Past Diverted Shift (2 Foes)' : '⚔ Fight Full Shift Patrol (3 Foes)', labelX: 550, labelY: 296, color: '#dc4c4c', ttTitle: hasPass ? 'Diverted Patrol' : 'Full Alert Patrol', ttBody: 'Clear the corridor toward The Sealed Vault.', onClick: fightFn, svg: `<g transform="translate(550, 249) scale(1.47)">${stripSvgWrap(svgEnemy('brute'))}</g>` }]
          );
          const cutRopeFn = () => statCheck('dex', 3, () => {
            SceneEngine.clear();
            startCombat(encId, { startRattled: true, enemyMnPenalty: 4, startSidestep: hasPass ? 1 : 0, openerNote: '🗡 Lantern Dropped! Foes Rattled & -4 MN!' });
          }, () => fightFn());
          setEventUI('The Iron Gauntlet (Step 2/5)', 'Main Chain • 🛡 Old Cellblocks',
            hasPass
              ? 'Your Hall-Pass sends one Pit Guard off to lunch—only two remain under an oil lantern!'
              : 'The Jailer\'s alarm rings! Three armored guards brace beneath a hanging iron lantern!',
            [
              { text: hasPass ? '⚔ Charge the diverted 2-foe watch (+1 Sidestep)' : '⚔ Charge the full 3-foe patrol', fn: fightFn },
              { text: '🗡 [DEX 3+] Drop the oil lantern onto their shields first (-4 MN & Rattled!)', fn: cutRopeFn },
              { text: '► Slip out the side grate (Leaves trail — committed choice saved)', fn: () => bailOutActiveChain() }
            ]);
        }
      },
      {
        title: 'Turnkey Locker Bivouac', cue: 'bivouac',
        theme: { name: 'LOCKER BIVOUAC (3/5)', accent: '#45b572', bgFill: '#0e151d', wallLine: '#1d2d3b', floorFill: '#15202b' },
        bailout: true,
        run: () => {
          renderBivouacStep({
            chainId: 'm1_seal', stepIdx: 2,
            title: 'Turnkey Locker Bivouac (Step 3/5)',
            tag: 'Main Chain • Bare Rest Alcove',
            body: 'A quiet, dusty storage nook behind a rusted locker wall. You can catch your breath and tune your loadout before the Vault Wardens ahead. <em>(No camp shop or stash here.)</em>',
            theme: { accent: '#45b572', bgFill: '#0e151d' },
            onContinue: () => advanceActiveChain(),
            onBail: () => bailOutActiveChain()
          });
        }
      },
      {
        title: 'The Vault Wardens', cue: 'seals',
        theme: { name: 'SEALED VAULT APPROACH (4/5)', accent: '#e0a84b', bgFill: '#0c1119', wallLine: '#27364c', floorFill: '#131c28' },
        bailout: false,
        run: () => {
          const fightFn = () => {
            SceneEngine.clear();
            startCombat('m1_vault_wardens', { openerNote: '🔑 Elite Vault Wardens guard Gregory\'s Brass Seal!' });
          };
          renderActivityScene('m1_step4', 'The Vault Wardens (4/5)',
            `<g transform="translate(725, 220) scale(1.21)">${stripSvgWrap(svgEnemy('clerk'))}</g>`,
            [{ id: 'm1_vw', x: 540, y: 222, label: '⚔ Confront Vault Wardens', labelX: 540, labelY: 296, color: '#dc4c4c', ttTitle: 'The Vault Wardens', ttBody: 'Defeat or Spare them to reach The Sealed Vault!', onClick: fightFn, svg: `<g transform="translate(540, 249) scale(1.47)">${stripSvgWrap(svgEnemy('brute'))}</g>` }]
          );
          const canBypass = !!state.flags.m1_step4_bypass;
          const baitPillarFn = () => statCheck('str', 3, () => {
            SceneEngine.clear();
            startCombat('m1_vault_wardens', { startBlock: 4, startRattled: true, openerNote: '🏛 Cracked Pillar Primed on T4! Shove/Pull a foe onto T4 for +8 crush dmg!' });
          }, () => fightFn());
          const m1s4Choices = [
            ...(canBypass ? [{ text: '🗝 Use Turnkey Backdoor Pass! (Bypass Vault Wardens straight to Sealed Vault!)', fn: () => { SceneEngine.clear(); showToast('🗝 Slipped past the Vault Wardens cleanly!'); advanceActiveChain(); } }] : []),
            { text: '🏛 [STR 3+] Loosen the Cracked Pillar on Tile 4 first (+4 Block & Foes Rattled!)', fn: baitPillarFn },
            { text: '⚔ Take the Sealed Vault door!', fn: fightFn }
          ];
          setEventUI('The Vault Wardens (Step 4/5)', canBypass ? 'Main Chain • ★ Bypass Unlocked!' : 'Main Chain Climax Fight',
            'Right in front of the wax-sealed iron vault stand the <strong>Vault Wardens</strong> — holding the elevated plinth over a spiked floor grate!' + (canBypass ? '<br><br><strong style="color:var(--emerald);">★ Your Cellblock ally left the side service latch unbolted — you can slip straight past them!</strong>' : ''),
            m1s4Choices);
        }
      },
      {
        title: 'The Sealed Vault', cue: 'seals',
        theme: { name: 'THE SEALED VAULT (5/5)', accent: '#fde047', bgFill: '#111824', wallLine: '#2b3e57', floorFill: '#182230' },
        bailout: false,
        run: () => {
          const claimVault = () => {
            const cd = getChainData('m1_seal');
            cd.completed = true;
            state.flags.sluice_done = true;
            state.flags.has_brass_seal = true;
            state.activeChain = null;
            state.inventory.push('martyr_ring');
            gainXP(50);
            SceneEngine.clear();
            if (!state.discoveredLeads.includes('lead_seal')) awardNextLead('lead_seal');
            if (typeof syncMainQuestEntry === 'function') syncMainQuestEntry();
            saveCampaign(true);
            const mq = getMainQuestStatus();
            const nextLine = mq.gateOpen
              ? 'With both the <strong>Brass Seal</strong> and Gregory\'s <strong>Singing Chime</strong>, <strong>The Blind Warden\'s Gate is now open!</strong>'
              : 'Now brave <strong>The Singing Culvert</strong> into <strong>The Sunken Crypts</strong> to find Brother Gregory and his Singing Chime!';
            setEventUI('The Sealed Vault — Brass Seal Recovered!', 'Main Chain Complete!',
              `You cracked open the four-hundred-year-old vault and claimed Gregory's <strong>🔑 Warden's Brass Seal</strong> plus the <strong>Ring of the Blind Martyr</strong>!<br><br>${nextLine}`,
              [{ text: '🚪 Return to The Old Cellblocks →', fn: () => { hideLootShowcase(); presentPathways('The Brass Seal vibrates in your pocket—far below, massive blind scales shift against stone.'); } }]);
            if (typeof showLootShowcase === 'function') {
              showLootShowcase({
                kind: 'chest', title: "🔑 MAIN QUEST: WARDEN'S BRASS SEAL!",
                subtitle: 'The Confiscated Seal Chain Complete (5/5)', xpGain: 50, items: ['martyr_ring'],
                leadAwarded: true, keyItemLabel: '🔑 SEAL', keyItemSub: 'Main Quest Key!'
              });
            }
          };
          renderActivityScene('filing_sluice', 'The Sealed Vault (5/5)',
            `<ellipse cx="560" cy="274" rx="150" ry="18" fill="#e0a84b" opacity="0.22"/>`,
            [{ id: 'm1_chest', x: 560, y: 202, label: '🔑 Claim Brass Seal & Relic', labelX: 560, labelY: 288, color: '#e0a84b', ttTitle: 'The Sealed Vault Chest', ttBody: 'Recover Gregory\'s Warden\'s Brass Seal & Ring of the Blind Martyr!', onClick: claimVault, svg: `<rect x="514" y="176" width="92" height="62" rx="6" fill="#3a2a1c" stroke="#e0a84b" stroke-width="3"/><circle cx="560" cy="206" r="10" fill="#fde047"/>` }]
          );
          setEventUI('The Sealed Vault (Step 5/5)', 'Main Chain Finale',
            'Inside the half-submerged iron chest rests a gleaming four-hundred-year-old <strong>Warden\'s Brass Seal</strong> — plus a strange blindfolded signet ring!',
            [{ text: '🔑 Claim Warden\'s Brass Seal & Ring of the Blind Martyr!', fn: claimVault }]);
        }
      }
    ]
  },

  m2_chime: {
    id: 'm2_chime', kind: 'main', district: 'crypts',
    title: 'The Barrel Monk\'s Chime', stepCount: 5, secrecy: 2,
    sensory: 'MAIN QUEST: Earnest chanting & dill-pickle aroma echoing from an overturned barrel.',
    steps: [
      {
        title: 'The Confused Confessional', cue: 'barrel_monk',
        theme: { name: 'THE BARREL MONK\'S CHIME (1/5)', accent: '#38bdf8', bgFill: '#0c121e', wallLine: '#16273d', floorFill: '#111d2e' },
        bailout: false,
        run: () => {
          const cd = getChainData('m2_chime');
          if (cd.seenSteps.includes(0) && cd.committedChoice) {
            showToast('✝ Rejoining Brother Gregory down the catacomb!');
            advanceActiveChain();
            return;
          }
          const startGregTalk = () => DialogueEngine.start('m2_gregory_intro', { inCamp: false, speakerX: 600, speakerY: 134, onDone: () => bailOutActiveChain() });
          renderActivityScene('meet_gregory', 'The Confused Confessional (1/5)',
            `<ellipse cx="600" cy="248" rx="76" ry="38" fill="#5e3e26" stroke="#0b1017" stroke-width="3"/>`,
            [{ id: 'npc_greg', x: 600, y: 192, label: '✝ Talk to Brother Gregory', labelX: 600, labelY: 294, color: '#a774e8', ttTitle: 'Brother Gregory', ttBody: 'Click to speak with the barrel-monk.', onClick: startGregTalk, svg: `<g transform="translate(600, 200) scale(1.32)">${stripSvgWrap(svgCompanion('gregory'))}</g>` }]
          );
          startGregTalk();
        }
      },
      {
        title: 'The Humming Catacomb', cue: 'claws',
        theme: { name: 'HUMMING CATACOMB (2/5)', accent: '#a774e8', bgFill: '#0b1020', wallLine: '#231b40', floorFill: '#10182b' },
        bailout: false,
        run: () => {
          const fightFn = () => {
            SceneEngine.clear();
            startCombat('m2_catacomb_pack', { startBlock: 4, openerNote: '✝ Brother Gregory tosses +4 Opening Block from his barrel!' });
          };
          renderActivityScene('m2_step2', 'The Humming Catacomb (2/5)',
            `<g transform="translate(730, 220) scale(1.15)">${stripSvgWrap(svgEnemy('spitter'))}</g>`,
            [{ id: 'm2_c', x: 540, y: 222, label: '⚔ Defend Gregory (2 Foes)', labelX: 540, labelY: 296, color: '#a774e8', ttTitle: 'Humming Catacomb Ambush', ttBody: 'Armored Crawler + Spore-Spitter (+4 Opening Block from Gregory!).', onClick: fightFn, svg: `<g transform="translate(540, 253) scale(1.45)">${stripSvgWrap(svgEnemy('crawler'))}</g>` }]
          );
          const barrelTossFn = () => statCheck('str', 3, () => {
            SceneEngine.clear();
            startCombat('m2_catacomb_pack', { startBlock: 4, enemyMnPenalty: 4, openerNote: '🛢 Blessed Barrel-Lid! Foes -4 MN & +4 Block (4/4 Pulse on Even Turns!)' });
          }, () => fightFn());
          setEventUI('The Humming Catacomb (Step 2/5)', 'Main Chain • 🔊 4/4 Pulsing Floor',
            'Crawlers drop from the ceiling as the stone pulses on every <strong>even turn</strong> (Glowing Moss <strong>+4 MN</strong>; Low Ground <strong>-2 HP</strong>)! Gregory offers his oak barrel-lid.',
            [
              { text: '🛢 [STR 3+] Hurl Gregory\'s Barrel-Lid into the pack (-4 MN & +4 Block!)', fn: barrelTossFn },
              { text: '⚔ Defend Gregory head-on (+4 Opening Block)', fn: fightFn },
              { text: '► Duck back to The Sunken Crypts for now', fn: () => bailOutActiveChain() }
            ]);
        }
      },
      {
        title: 'Moss-Lit Cloister Niche', cue: 'bivouac',
        theme: { name: 'CLOISTER NICHE (3/5)', accent: '#38bdf8', bgFill: '#0b1422', wallLine: '#172c44', floorFill: '#101e30' },
        bailout: true,
        run: () => {
          renderBivouacStep({
            chainId: 'm2_chime', stepIdx: 2,
            title: 'Moss-Lit Cloister Niche (Step 3/5)',
            tag: 'Main Chain • Gregory\'s Rest Niche',
            body: 'A quiet stone hollow bathed in gentle cyan moss-light. Brother Gregory sets a tiny tin kettle over a candle stub while watching the corridor ahead.',
            npcId: 'gregory', npcName: 'Brother Gregory',
            npcLine: '"I boiled lukewarm moss-water! Smells like wet parchment, yet somehow comforting before facing those Church harvesters ahead."',
            theme: { accent: '#38bdf8', bgFill: '#0b1422' },
            onContinue: () => advanceActiveChain(),
            onBail: () => bailOutActiveChain()
          });
        }
      },
      {
        title: 'The Harvester Checkpoint', cue: 'reliquary',
        theme: { name: 'HARVESTER CHECKPOINT (4/5)', accent: '#a774e8', bgFill: '#110e1f', wallLine: '#2d1f48', floorFill: '#161327' },
        bailout: false,
        run: () => {
          const fightFn = () => {
            SceneEngine.clear();
            startCombat('m2_harvester_check', { openerNote: '🌿 Defeat or Spare the Harvester Checkpoint for Crypt Proof!' });
          };
          renderActivityScene('m2_step4', 'The Harvester Checkpoint (4/5)',
            `<g transform="translate(725, 222) scale(1.21)">${stripSvgWrap(svgEnemy('crawler'))}</g>`,
            [{ id: 'm2_hc', x: 540, y: 218, label: '⚔ Break Harvester Checkpoint', labelX: 540, labelY: 296, color: '#dc4c4c', ttTitle: 'Church Harvester Checkpoint', ttBody: 'Reliquary Zealot + Armored Crawler guarding the Singing Alcove!', onClick: fightFn, svg: `<g transform="translate(540, 247) scale(1.47)">${stripSvgWrap(svgEnemy('zealot'))}</g>` }]
          );
          const hasHood = state.hero?.equip?.head === 'harvester_hood';
          const hoodBypassFn = () => {
            state.materials = state.materials || {};
            state.materials.sun_brass = (state.materials.sun_brass || 0) + 1;
            if (!state.discoveredLeads.includes('lead_incense_manifest')) awardNextLead('lead_incense_manifest');
            gainXP(40); AudioEngine.sfx.chime(); SceneEngine.clear();
            showToast('🎭 Harvester Hood Bypass! (+1 Sun-Brass & Crypt Proof!)');
            advanceActiveChain();
          };
          const sabotageFn = () => statCheck('wis', 4, () => {
            SceneEngine.clear();
            startCombat('m2_harvester_check', { enemyMnPenalty: 8, startRattled: true, openerNote: '🌿 Spoiled Moss Crate! Foes start -8 MN & Rattled (Spare/Shatter ready!)' });
          }, () => fightFn());
          const distractFn = () => statCheck('cha', 3, () => {
            SceneEngine.clear();
            startCombat('m2_harvester_check', { startBlock: 6, startSidestep: 1, openerNote: '💬 Gregory\'s Heresy Speech! +6 Block & +1 Sidestep!' });
          }, () => fightFn());
          setEventUI('The Harvester Checkpoint (Step 4/5)', hasHood ? 'Main Chain • 🎭 Disguise Ready!' : 'Main Chain • Tactical Checkpoint',
            'A <strong>Reliquary Zealot</strong> guards scraped blue moss outside the Singing Alcove. <em>How do you break the checkpoint?</em>',
            [
              ...(hasHood ? [{ text: '🎭 [Ashen Harvester\'s Hood] Pull Senior Rank & Walk Straight Through (+1 Sun-Brass & Proof!)', fn: hoodBypassFn }] : []),
              { text: '🌿 [WIS 4+] Leak damp rot into the moss crate (Foes -8 MN & Rattled!)', fn: sabotageFn },
              { text: '💬 [CHA 3+] Have Gregory yell a fake Cathedral inspection (+6 Blk & +1 Sidestep)', fn: distractFn },
              { text: '⚔ Fight the Harvester Checkpoint head-on', fn: fightFn }
            ]);
        }
      },
      {
        title: 'The Singing Alcove', cue: 'shrine',
        theme: { name: 'THE SINGING ALCOVE (5/5)', accent: '#38bdf8', bgFill: '#0b1626', wallLine: '#1b3a59', floorFill: '#112236' },
        bailout: false,
        run: () => {
          const claimChime = () => {
            const cd = getChainData('m2_chime');
            cd.completed = true;
            state.flags.has_singing_chime = true;
            state.activeChain = null;
            const bonusBond = ['mineral', 'moss', 'priest'].includes(cd.committedChoice) ? 1 : 0;
            if (bonusBond) bondComp('gregory', 1);
            gainXP(50);
            SceneEngine.clear();
            if (!state.discoveredLeads.includes('lead_root')) awardNextLead('lead_root');
            if (typeof syncMainQuestEntry === 'function') syncMainQuestEntry();
            saveCampaign(true);
            const mq = getMainQuestStatus();
            const nextLine = mq.gateOpen
              ? 'Paired with your <strong>Brass Seal</strong>, <strong>The Blind Warden\'s Gate is now open at any crossroads!</strong>'
              : 'Now head to <strong>The Old Cellblocks</strong> to reclaim Gregory\'s confiscated <strong>Brass Seal</strong> from the Royal Jailer!';
            setEventUI('The Singing Alcove — Singing Chime Claimed!', 'Main Chain Complete!',
              `Brother Gregory pulls a humming brass <strong>🔔 Singing Chime</strong> from the carved niche and joins your camp${bonusBond ? ' (+1 Bonus Bond from your earlier debate!)' : ''}!<br><br>${nextLine}`,
              [{ text: '🚪 Return to The Sunken Crypts →', fn: () => { hideLootShowcase(); presentPathways('The Chime rings once—and something huge answers from beneath the floor in exact 4/4 time.'); } }]);
            if (typeof showLootShowcase === 'function') {
              showLootShowcase({
                kind: 'chest', title: '🔔 MAIN QUEST: THE SINGING CHIME!',
                subtitle: 'The Barrel Monk\'s Chime Complete (5/5)', xpGain: 50, items: [],
                leadAwarded: true, keyItemLabel: '🔔 CHIME', keyItemSub: 'Main Quest Key!'
              });
            }
          };
          renderActivityScene('m2_step5', 'The Singing Alcove (5/5)',
            `<ellipse cx="480" cy="278" rx="130" ry="14" fill="#38bdf8" opacity="0.20"/>`,
            [{ id: 'm2_bell', x: 480, y: 170, label: '🔔 Claim Singing Chime', labelX: 480, labelY: 256, color: '#38bdf8', ttTitle: 'The Singing Chime', ttBody: 'Main Quest Key Item + Brother Gregory joins camp!', onClick: claimChime, svg: `<circle cx="480" cy="170" r="26" fill="rgba(20,41,61,0.55)" stroke="#38bdf8" stroke-width="2.5"/><path d="M468 181 L474 157 Q480 149 486 157 L492 181 Z" fill="#e0a84b" stroke="#0b1017" stroke-width="2"/>` }]
          );
          setEventUI('The Singing Alcove (Step 5/5)', 'Main Chain Finale',
            'Set inside a four-hundred-year-old acoustic arch hangs Gregory\'s <strong>🔔 Singing Chime</strong> — resonating softly with the glowing blue veins beneath your boots.',
            [{ text: '🔔 Claim the Singing Chime & Recruit Brother Gregory!', fn: claimChime }]);
        }
      }
    ]
  },

  s1_heist: {
    id: 's1_heist', kind: 'side', district: 'sluices',
    title: 'Rocco\'s Brass Heist', stepCount: 3, secrecy: 3, triggerLabel: 'Rocco\'s Heist Map',
    weightFn: () => (state.flags.heist_unlocked && !state.flags.heist_done && !getChainData('s1_heist').completed) ? 42 : 0,
    sensory: 'SIDE CHAIN: Smuggler chalk-marks & gunpowder scent behind a greased grate.',
    steps: [
      {
        title: 'Grease-Grate Lookouts', cue: 'heist',
        theme: { name: 'ROCCO\'S BRASS HEIST (1/3)', accent: '#e0a84b', bgFill: '#14110e', wallLine: '#2b221a', floorFill: '#1c1813' },
        bailout: false,
        run: () => {
          const fightFn = () => { SceneEngine.clear(); startCombat('s1_lookouts', { openerNote: '🐀 Heist Step 1: Clear the Grease-Grate lookouts!' }); };
          renderActivityScene('s1_step1', 'Grease-Grate Lookouts (1/3)',
            `<g transform="translate(730, 220) scale(1.15)">${stripSvgWrap(svgEnemy('sniper'))}</g>`,
            [{ id: 's1_l', x: 540, y: 230, label: '⚔ Ambush Lookouts', labelX: 540, labelY: 296, color: '#dc4c4c', ttTitle: 'Grease-Grate Lookouts', ttBody: 'Clear the outer grate guards to reach the contraband stash.', onClick: fightFn, svg: `<g transform="translate(540, 227) scale(1.36)">${stripSvgWrap(svgEnemy('crawler'))}</g>` }]
          );
          setEventUI('Grease-Grate Lookouts (Step 1/3)', 'Kitchen Sluices Side Chain',
            'A starving guard-crawler and Crossbow Rat watch the steam grate leading to Rocco\'s impounded brass barrel!',
            [{ text: '⚔ Clear the lookouts! (Step 1/3)', fn: fightFn }]);
        }
      },
      {
        title: 'Steam-Closet Bivouac', cue: 'bivouac',
        theme: { name: 'STEAM-CLOSET BIVOUAC (2/3)', accent: '#45b572', bgFill: '#14120f', wallLine: '#2b241c', floorFill: '#1c1814' },
        bailout: true,
        run: () => {
          renderBivouacStep({
            chainId: 's1_heist', stepIdx: 1,
            title: 'Steam-Closet Bivouac (Step 2/3)',
            tag: 'Side Chain • Rocco\'s Staging Nook',
            body: 'A warm copper-piped closet right above the guard locker. Rocco peers through a brass vent, rattling his empty blunderbuss frame.',
            npcId: 'ted', npcName: 'Rocco',
            npcLine: '"Two guards inside, boss! Tip: if you <strong>🕊 Spare</strong> the Crossbow Rat, the little guy usually drops his spare stash &amp; grease!"',
            theme: { accent: '#e0a84b', bgFill: '#14120f' },
            onContinue: () => advanceActiveChain(),
            onBail: () => bailOutActiveChain()
          });
        }
      },
      {
        title: 'The Contraband Cache', cue: 'heist',
        theme: { name: 'CONTRABAND CACHE (3/3)', accent: '#fde047', bgFill: '#17130e', wallLine: '#382a1a', floorFill: '#201911' },
        bailout: false,
        run: () => {
          const raidFn = () => { SceneEngine.clear(); startCombat('heist_guards', { openerNote: '🐀 Climax: Claim Rocco\'s Brass Barrel! (Spare the Rat for Bonus!)' }); };
          renderActivityScene('pipe_heist', 'The Contraband Cache (3/3)',
            `<g transform="translate(465, 220) scale(1.26)">${stripSvgWrap(svgEnemy('brute'))}</g>
             <g transform="translate(715, 224) scale(1.15)">${stripSvgWrap(svgEnemy('sniper'))}</g>`,
            [{ id: 's1_boss', x: 585, y: 225, label: '⚔ Raid Contraband Cache', labelX: 585, labelY: 304, color: '#dc4c4c', ttTitle: 'Seized Syndicate Cache', ttBody: 'Guaranteed Rocco\'s Brass Barrel +1 Bond! (Spare Rat: Vial Refill & +10 Scraps!)', onClick: raidFn, svg: `<circle cx="585" cy="236" r="24" fill="rgba(224,168,75,0.22)" stroke="#e0a84b" stroke-width="2"/>` }]
          );
          setEventUI('The Contraband Cache (Step 3/3)', 'Side Chain Climax',
            'There it is—Rocco\'s <strong>Sawed-Off Brass Barrel</strong> sitting on a seized pastry crate! <em>(Manner Bonus: 🕊 Sparing the Crossbow Rat refills your Holy Grease Vial &amp; yields +10 Scraps!)</em>',
            [{ text: '⚔ Raid the Contraband Cache!', fn: raidFn }]);
        }
      }
    ]
  },

  s3_reliquary: {
    id: 's3_reliquary', kind: 'side', district: 'crypts',
    title: 'The Soot-Stained Reliquary', stepCount: 3, secrecy: 4, triggerLabel: 'Weeping Shrine Vision',
    weightFn: () => (state.flags.reliquary_unlocked && !state.flags.reliquary_done && !getChainData('s3_reliquary').completed) ? 42 : 0,
    sensory: 'SIDE CHAIN: Heavy cathedral incense & humming stone behind a charred grille.',
    steps: [
      {
        title: 'Incense-Choked Gallery', cue: 'reliquary',
        theme: { name: 'SOOT-STAINED RELIQUARY (1/3)', accent: '#a774e8', bgFill: '#0e0c1c', wallLine: '#271e42', floorFill: '#141226' },
        bailout: false,
        run: () => {
          const fightFn = () => { SceneEngine.clear(); startCombat('s3_gallery_scout', { openerNote: '🌿 Reliquary Step 1: Break through the spore-draped gallery!' }); };
          renderActivityScene('s3_step1', 'Incense-Choked Gallery (1/3)',
            `<g transform="translate(730, 218) scale(1.21)">${stripSvgWrap(svgEnemy('spitter'))}</g>`,
            [{ id: 's3_sc', x: 540, y: 224, label: '⚔ Clear Gallery Scouts', labelX: 540, labelY: 296, color: '#a774e8', ttTitle: 'Crypt Gallery Scouts', ttBody: 'Armored Crawler + Spore-Spitter.', onClick: fightFn, svg: `<g transform="translate(540, 253) scale(1.45)">${stripSvgWrap(svgEnemy('crawler'))}</g>` }]
          );
          setEventUI('Incense-Choked Gallery (Step 1/3)', 'Sunken Crypts Side Chain',
            'Thick violet spore-incense rolls down the stone aisle as a pair of Crypt guardians stir in the haze!',
            [{ text: '⚔ Push through the gallery! (Step 1/3)', fn: fightFn }]);
        }
      },
      {
        title: 'Quiet Cloister Niche', cue: 'bivouac',
        theme: { name: 'QUIET CLOISTER NICHE (2/3)', accent: '#38bdf8', bgFill: '#0b1322', wallLine: '#192d47', floorFill: '#101d30' },
        bailout: true,
        run: () => {
          const gregHere = !!state.companions?.gregory?.bonded;
          renderBivouacStep({
            chainId: 's3_reliquary', stepIdx: 1,
            title: 'Quiet Cloister Niche (Step 2/3)',
            tag: 'Side Chain • Bare Crypt Bivouac',
            body: 'A cool dry alcove shielded from the heavy incense smoke just before the Reliquary Altar.',
            npcId: gregHere ? 'gregory' : null, npcName: 'Brother Gregory',
            npcLine: '"That Zealot ahead is terrified beneath the robes—if you <strong>🕊 Spare</strong> them at 0 Manergy, they might even surrender their <strong>Penitent\'s Peace Beads</strong>!"',
            theme: { accent: '#38bdf8', bgFill: '#0b1322' },
            onContinue: () => advanceActiveChain(),
            onBail: () => bailOutActiveChain()
          });
        }
      },
      {
        title: 'The Reliquary Altar', cue: 'reliquary',
        theme: { name: 'THE RELIQUARY ALTAR (3/3)', accent: '#dc4c4c', bgFill: '#140c1a', wallLine: '#381c36', floorFill: '#1a1122' },
        bailout: false,
        run: () => {
          const fightFn = () => { SceneEngine.clear(); startCombat('reliquary_boss', { openerNote: '★ Manner Bonus: 🕊 Spare Zealot = Peace Beads! 💥 Shatter = +1 Sun-Brass!' }); };
          renderActivityScene('reliquary', 'The Reliquary Altar (3/3)', '', [
            { id: 's3_z', x: 610, y: 205, label: '⚔ Confront Reliquary Zealot', labelX: 610, labelY: 298, color: '#dc4c4c', ttTitle: 'Reliquary Zealot', ttBody: 'Kill → Relic Censer • 🕊 Spare → also Penitent\'s Peace Beads! • 💥 Shatter → +1 Sun-Brass!', onClick: fightFn, svg: `<g transform="translate(610, 244) scale(1.59)">${stripSvgWrap(svgEnemy('zealot'))}</g>` }
          ]);
          setEventUI('The Reliquary Altar (Step 3/3)', 'Side Chain Climax • Manner-of-Victory Rewards',
            'A hooded <strong>Reliquary Zealot</strong> guards the smoking brass censer and Church moss manifests!<br><br><em>Manner Bonuses:</em> <strong>🕊 Spare</strong> the Zealot at 0 MN for the exclusive <strong>Penitent\'s Peace Beads</strong> (+1 Gregory Bond), or finish with <strong>💥 Shatter</strong> for <strong>+1 Sun-Brass</strong>!',
            [{ text: '⚔ Confront the Reliquary Zealot!', fn: fightFn }]);
        }
      }
    ]
  },

  r1_off_duty_debt: {
    id: 'r1_off_duty_debt', kind: 'reactive', district: 'cellblocks',
    title: 'The Off-Duty Debt', stepCount: 2, secrecy: 2, triggerLabel: 'Spared Guard/Rat',
    weightFn: () => {
      if (getChainData('r1_off_duty_debt').completed) return 0;
      const sp = state.telemetry?.sparedUnits || [];
      return (sp.includes('brute') || sp.includes('sniper')) ? 38 : 0;
    },
    sensory: 'REACTIVE: A nervous turnkey whistle from a side grate — someone remembers your mercy!',
    steps: [
      {
        title: 'Whistle From the Side Grate', cue: 'guardroom',
        theme: { name: 'THE OFF-DUTY DEBT (1/2)', accent: '#45b572', bgFill: '#0e151e', wallLine: '#1f3042', floorFill: '#141e2b' },
        bailout: false,
        run: () => {
          const acceptHelp = () => {
            const cd = getChainData('r1_off_duty_debt');
            cd.committedChoice = 'trust';
            SceneEngine.clear();
            advanceActiveChain();
          };
          const refuseHelp = () => {
            const cd = getChainData('r1_off_duty_debt');
            cd.completed = true;
            state.activeChain = null;
            gainXP(20);
            SceneEngine.clear();
            presentPathways('You wave the nervous guard off—he salutes awkwardly and slips back into the dark (+20 XP).');
          };
          renderActivityScene('r1_step1', 'Whistle From the Side Grate (1/2)',
            `<rect x="520" y="130" width="140" height="150" rx="5" fill="#0b111a" stroke="#45b572" stroke-width="2.5"/>`,
            [{ id: 'r1_gd', x: 590, y: 205, label: '🕊 Speak to Spared Guard', labelX: 590, labelY: 288, color: '#45b572', ttTitle: 'Off-Duty Guard', ttBody: 'He remembers you sparing his shift!', onClick: acceptHelp, svg: `<g transform="translate(590, 207) scale(1.29)">${stripSvgWrap(svgEnemy('brute'))}</g>` }]
          );
          setEventUI('Whistle From the Side Grate (Step 1/2)', '★ Triggered by: Spared Guard/Rat',
            '"Psst—hey! You\'re the lunatic who actually <em>spared</em> my shift instead of bashing my skull in! Look, I\'m quitting tonight, and I left the turnkey backdoor unlatched if you want a clean bypass to the Sealed Vault..."',
            [
              { text: '🤝 Follow him down the Turnkey Service Hall →', fn: acceptHelp },
              { text: '🚪 "Stay safe, pal—I\'ll walk my own way." (+20 XP)', fn: refuseHelp }
            ]);
        }
      },
      {
        title: 'Turnkey Service Hall', cue: 'seals',
        theme: { name: 'TURNKEY SERVICE HALL (2/2)', accent: '#38bdf8', bgFill: '#0d141f', wallLine: '#1d3247', floorFill: '#142030' },
        bailout: false,
        run: () => {
          const claimDebt = () => {
            const cd = getChainData('r1_off_duty_debt');
            cd.completed = true;
            state.flags.m1_step4_bypass = true;
            state.activeChain = null;
            state.inventory.push('guard_whistle');
            gainXP(40);
            SceneEngine.clear();
            if (typeof upsertQuest === 'function') upsertQuest('react_r1', 'The Off-Duty Debt', 'A spared guard gave you his Off-Duty Whistle & unbolted the Sealed Vault backdoor!', 'side', true);
            setEventUI('The Off-Duty Debt Repaid!', 'Reactive Chain Complete',
              'The guard presses his brass <strong>📯 Off-Duty Guard\'s Whistle</strong> (0 AP Belt: resets Blind Warden Sound Lock to 0/3 & Rattles ALL foes!) into your palm and unbolts the Vault Wardens\' side-door!',
              [{ text: '🚪 Return to The Old Cellblocks →', fn: () => { hideLootShowcase(); presentPathways('Mercy just paid off handsomely in the Cellblocks.'); } }]);
            if (typeof showLootShowcase === 'function') {
              showLootShowcase({ kind: 'spare', title: '🕊 REACTIVE CHAIN: THE OFF-DUTY DEBT', subtitle: 'Vault Wardens Bypass Unlocked!', xpGain: 40, items: ['guard_whistle'] });
            }
          };
          renderActivityScene('r1_step2', 'Turnkey Service Hall (2/2)', '', [
            { id: 'r1_wh', x: 560, y: 204, label: '📯 Take Guard\'s Whistle', labelX: 560, labelY: 286, color: '#38bdf8', ttTitle: 'Off-Duty Guard\'s Whistle', ttBody: '0 AP Belt item + bypasses M1 Step 4!', onClick: claimDebt, svg: `<circle cx="560" cy="204" r="30" fill="#182636" stroke="#38bdf8" stroke-width="2.5"/><g transform="translate(536, 180)">${stripSvgWrap(svgIcon('whistle'))}</g>` }
          ]);
          setEventUI('Turnkey Service Hall (Step 2/2)', 'Pacifist Payoff',
            'He unbolts the rusted service latch bypassing <strong>The Vault Wardens</strong> and tosses you his brass whistle: <em>"Blow three short notes if the Blind Warden locks onto your footsteps—it messes with its scales!"</em>',
            [{ text: '📯 Claim Off-Duty Guard\'s Whistle & Vault Bypass (+40 XP)', fn: claimDebt }]);
        }
      }
    ]
  },

  r2_ladle_inspector: {
    id: 'r2_ladle_inspector', kind: 'reactive', district: 'sluices',
    title: 'Senior Ladle Inspector', stepCount: 2, secrecy: 1, triggerLabel: 'Wearing Dented Soup Pot',
    weightFn: () => {
      if (getChainData('r2_ladle_inspector').completed) return 0;
      return state.hero?.equip?.head === 'soup_pot' ? 44 : 0;
    },
    sensory: 'REACTIVE: A panicking kitchen rat salutes your "official royal soup-pot helm"!',
    steps: [
      {
        title: 'Panic at the Grease Valve', cue: 'pantry',
        theme: { name: 'SENIOR LADLE INSPECTOR (1/2)', accent: '#e0a84b', bgFill: '#18130e', wallLine: '#382a1a', floorFill: '#211911' },
        bailout: false,
        run: () => {
          const playAlong = () => { SceneEngine.clear(); advanceActiveChain(); };
          renderActivityScene('r2_step1', 'Panic at the Grease Valve (1/2)', '', [
            { id: 'r2_rat', x: 560, y: 215, label: '🍲 Accept Inspection Clipboard', labelX: 560, labelY: 292, color: '#e0a84b', ttTitle: 'Terrified Kitchen Rat', ttBody: 'Mistakes your Dented Soup Pot for a Royal Culinary Helmet!', onClick: playAlong, svg: `<g transform="translate(560, 213) scale(1.38)">${stripSvgWrap(svgEnemy('sniper'))}</g>` }
          ]);
          setEventUI('Panic at the Grease Valve (Step 1/2)', '★ Triggered by: Wearing Dented Soup Pot',
            'A frantic kitchen rat spots the <strong>Dented Soup Pot</strong> on your head, snaps to attention, and shrieks: <em>"OH NO! THE SENIOR ROYAL LADLE INSPECTOR! Please don\'t dock our turnip-broth grade—the Ogre\'s larder is right down this hall!"</em>',
            [
              { text: '🍲 Adjust your Soup Pot sternly & march to audit the Ogre →', fn: playAlong },
              { text: '► Slip out before he notices the dent', fn: () => bailOutActiveChain() }
            ]);
        }
      },
      {
        title: 'Ogre\'s Larder Audit', cue: 'ogre',
        theme: { name: 'OGRE\'S LARDER AUDIT (2/2)', accent: '#fde047', bgFill: '#1a140d', wallLine: '#423018', floorFill: '#241b11' },
        bailout: false,
        run: () => {
          const citeOgre = () => {
            const cd = getChainData('r2_ladle_inspector');
            cd.completed = true;
            state.activeChain = null;
            const gaveLadle = !state.inventory.includes('bent_ladle') && state.hero.equip.mainHand !== 'bent_ladle';
            if (gaveLadle) state.inventory.push('bent_ladle');
            state.inventory.push('stale_hardtack');
            state.scraps += 16;
            if (state.companions?.ted?.bonded) bondComp('ted', 1);
            gainXP(45);
            SceneEngine.clear();
            if (!state.discoveredLeads.includes('lead_larder')) awardNextLead('lead_larder');
            if (typeof upsertQuest === 'function') upsertQuest('react_r2', 'Senior Ladle Inspector', 'Used your Dented Soup Pot helm to audit the Soup-Spoon Ogre tax-free!', 'side', true);
            setEventUI('Audit Complete — Larder Confiscated!', 'Reactive Disguise Chain Complete!',
              `The Soup-Spoon Ogre salutes your magnificent Soup Pot helm, hands over his <strong>${gaveLadle ? 'Bent Iron Ladle' : 'Emergency Strudel Stash'}</strong>, Stale Hardtack, +16 Scraps, and the <strong>Old Palace Foundation Map</strong> (🥐 Kitchen Proof!) without a drop of bloodshed!`,
              [{ text: '🚪 Stride Back Into The Kitchen Sluices →', fn: () => { hideLootShowcase(); presentPathways('Nothing commands respect like battered cookware.'); } }]);
            if (typeof showLootShowcase === 'function') {
              showLootShowcase({
                kind: 'chest', title: '🍲 SENIOR LADLE INSPECTOR!',
                subtitle: 'Non-Violent Disguise Payoff', xpGain: 45, scraps: 16,
                items: gaveLadle ? ['bent_ladle', 'stale_hardtack'] : ['stale_hardtack'],
                leadAwarded: true, keyItemLabel: '🥐 PROOF', keyItemSub: 'Kitchen Leverage!'
              });
            }
          };
          renderActivityScene('r2_step2', 'Ogre\'s Larder Audit (2/2)', '', [
            { id: 'r2_ogre', x: 565, y: 205, label: '📋 Confiscate Ladle & Map', labelX: 565, labelY: 292, color: '#e0a84b', ttTitle: 'Sweating Soup-Spoon Ogre', ttBody: 'Handing over his ladle, snacks & Kitchen Proof!', onClick: citeOgre, svg: `<g transform="translate(565, 242) scale(1.63)">${stripSvgWrap(svgEnemy('ogre'))}</g>` }
          ]);
          setEventUI('Ogre\'s Larder Audit (Step 2/2)', 'Non-Violent Disguise Climax',
            'The massive <strong>Soup-Spoon Ogre</strong> sees your shining dented pot-helm and drops straight to one knee! <em>"Mercy, Inspector! Take my spare ladle, my best hardtack, and the palace chute map—just don\'t write up my broth!"</em>',
            [{ text: '📋 "Your seasoning is... adequate. Confiscate evidence!" (Bent Ladle + Kitchen Proof!)', fn: citeOgre }]);
        }
      }
    ]
  },

  r3_whispers_cracked: {
    id: 'r3_whispers_cracked', kind: 'reactive', district: 'crypts',
    title: 'Whispers of the Cracked', stepCount: 2, secrecy: 2, triggerLabel: 'Shatter Aura',
    weightFn: () => {
      if (getChainData('r3_whispers_cracked').completed) return 0;
      const req = state.hero?.classId === 'anti_priest' ? 1 : 2;
      return (state.shatterKills || 0) >= req ? 38 : 0;
    },
    sensory: 'REACTIVE: A trembling Church scout kneels toward your mind-shattering aura...',
    steps: [
      {
        title: 'The Kneeling Harvester', cue: 'reliquary',
        theme: { name: 'WHISPERS OF THE CRACKED (1/2)', accent: '#c084fc', bgFill: '#110b1f', wallLine: '#2d1c4a', floorFill: '#161029' },
        bailout: false,
        run: () => {
          const playProphet = () => { SceneEngine.clear(); advanceActiveChain(); };
          renderActivityScene('r3_step1', 'The Kneeling Harvester (1/2)', '', [
            { id: 'r3_z', x: 570, y: 210, label: '💥 Embrace the Prophet Bluff', labelX: 570, labelY: 292, color: '#c084fc', ttTitle: 'Trembling Harvester Scout', ttBody: 'Mistakes your Shatter kills for a Prophet of the Deep!', onClick: playProphet, svg: `<g transform="translate(570, 207) scale(1.4)">${stripSvgWrap(svgEnemy('zealot'))}</g>` }
          ]);
          setEventUI('The Kneeling Harvester (Step 1/2)', '★ Triggered by: Shatter Kills',
            'A shaking Church moss-harvester drops his lantern at the sight of you: <em>"By the Cracked Bell... the resonance clings to your hands! You\'ve shattered minds in the dark—please, take the secret spore locker key and spare me!"</em>',
            [
              { text: '💥 Speak softly in 4/4 cadence & follow him to the Spore Locker →', fn: playProphet },
              { text: '► Leave the trembling zealot behind', fn: () => bailOutActiveChain() }
            ]);
        }
      },
      {
        title: 'Hidden Spore Locker', cue: 'glow_vein',
        theme: { name: 'HIDDEN SPORE LOCKER (2/2)', accent: '#38bdf8', bgFill: '#0c1122', wallLine: '#222b4d', floorFill: '#12182d' },
        bailout: false,
        run: () => {
          const claimLocker = () => {
            const cd = getChainData('r3_whispers_cracked');
            cd.completed = true;
            state.activeChain = null;
            state.inventory.push('harvester_hood');
            state.materials = state.materials || {};
            state.materials.sun_brass = (state.materials.sun_brass || 0) + 1;
            gainXP(45);
            SceneEngine.clear();
            if (!state.discoveredLeads.includes('lead_incense_manifest')) awardNextLead('lead_incense_manifest');
            if (typeof upsertQuest === 'function') upsertQuest('react_r3', 'Whispers of the Cracked', 'Claimed the Ashen Harvester\'s Hood (Ch. II Disguise) & +1 Sun-Brass from a terrified Church scout.', 'side', true);
            setEventUI('Hidden Spore Locker Opened!', 'Reactive Chain Complete',
              'Inside the humming locker rests the <strong>Ashen Harvester\'s Hood</strong> (Rare Headgear + Ch. II Harvester Disguise!), <strong>+1 Sun-Brass</strong>, and Church Harvester manifests (🌿 Crypt Proof)!',
              [{ text: '🚪 Return to The Sunken Crypts →', fn: () => { hideLootShowcase(); presentPathways('The spore-woven cowl hums softly against your palm.'); } }]);
            if (typeof showLootShowcase === 'function') {
              showLootShowcase({
                kind: 'chest', title: '💥 REACTIVE CHAIN: WHISPERS OF THE CRACKED',
                subtitle: 'Ashen Harvester\'s Hood & Sun-Brass Claimed!', xpGain: 45,
                items: ['harvester_hood'], materials: [{ id: 'sun_brass', qty: 1 }],
                leadAwarded: true, keyItemLabel: '🌿 PROOF', keyItemSub: 'Crypt Leverage!'
              });
            }
          };
          renderActivityScene('r3_step2', 'Hidden Spore Locker (2/2)', '', [
            { id: 'r3_lk', x: 560, y: 204, label: '✨ Open Spore Locker', labelX: 560, labelY: 288, color: '#c084fc', ttTitle: 'Hidden Harvester Locker', ttBody: 'Ashen Harvester\'s Hood (Ch. II Disguise!) +1 Sun-Brass!', onClick: claimLocker, svg: `<rect x="518" y="166" width="84" height="76" rx="6" fill="#231c36" stroke="#c084fc" stroke-width="3"/><circle cx="560" cy="204" r="12" fill="#38bdf8"/>` }
          ]);
          setEventUI('Hidden Spore Locker (Step 2/2)', 'Shatter Payoff',
            'The scout flees before realizing his mistake, leaving the Church\'s hidden spore locker wide open before you.',
            [{ text: '✨ Claim Ashen Harvester\'s Hood & +1 Sun-Brass (+45 XP)', fn: claimLocker }]);
        }
      }
    ]
  },

  r4_cellblock_code: {
    id: 'r4_cellblock_code', kind: 'reactive', district: 'cellblocks',
    title: 'The Cellblock Code', stepCount: 2, secrecy: 2, triggerLabel: 'Honorable Challenge',
    weightFn: () => {
      if (getChainData('r4_cellblock_code').completed) return 0;
      const tel = state.telemetry || {};
      return ((tel.challengedCount || 0) >= 2 || tel.cellPatrolWon) ? 38 : 0;
    },
    sensory: 'REACTIVE: Fresh chalk duel-marks on the iron wall calling you out by name!',
    steps: [
      {
        title: 'Chalk Duel-Marks', cue: 'armory',
        theme: { name: 'THE CELLBLOCK CODE (1/2)', accent: '#cbd5e1', bgFill: '#0d131c', wallLine: '#233247', floorFill: '#141e2c' },
        bailout: false,
        run: () => {
          const acceptDuel = () => { SceneEngine.clear(); advanceActiveChain(); };
          renderActivityScene('r4_step1', 'Chalk Duel-Marks (1/2)', '', [
            { id: 'r4_mk', x: 560, y: 196, label: '⚔ Answer the Chalk Challenge', labelX: 560, labelY: 284, color: '#e0a84b', ttTitle: 'Chalk Duel-Marks', ttBody: 'A veteran Pit Guard awaits a clean 1-on-1 honor bout ahead.', onClick: acceptDuel, svg: `<rect x="495" y="142" width="130" height="96" rx="5" fill="#182230" stroke="#cbd5e1" stroke-width="2.5"/><path d="M528 214 L592 162 M528 162 L592 214" stroke="#e0a84b" stroke-width="5" stroke-linecap="round"/>` }
          ]);
          setEventUI('Chalk Duel-Marks (Step 1/2)', '★ Triggered by: Honor & Challenge',
            'Fresh white chalk marks scrawled across the cellblock wall read: <em>"TO THE STUBBORN IDIOT CALLING OUT GUARDS FAIRLY — MEET ME PAST THE IRON GATE FOR A CLEAN 1-ON-1. WINNER TAKES LADY MARGARET\'S SIGNET."</em>',
            [
              { text: '⚔ Step into the Honor Ring! (1-on-1 Duel → Margaret\'s Lost Signet)', fn: acceptDuel },
              { text: '► Ignore the graffiti for now', fn: () => bailOutActiveChain() }
            ]);
        }
      },
      {
        title: 'The Veteran\'s Honor Bout', cue: 'heist',
        theme: { name: 'HONOR RING (2/2)', accent: '#e0a84b', bgFill: '#0d121a', wallLine: '#2a384c', floorFill: '#151f2d' },
        bailout: false,
        run: () => {
          const fightDuel = () => {
            SceneEngine.clear();
            startCombat('r4_veteran_duel', { openerNote: '⚔ 1v1 Honor Bout! Win → Margaret\'s Lost Signet! 🕊 Spare → also Vault Bypass!' });
          };
          renderActivityScene('r4_step2', 'The Veteran\'s Honor Bout (2/2)', '', [
            { id: 'r4_vet', x: 575, y: 212, label: '⚔ Begin 1v1 Honor Bout', labelX: 575, labelY: 294, color: '#dc4c4c', ttTitle: 'Veteran Cellblock Duelist', ttBody: 'Guaranteed Margaret\'s Lost Signet (+1 STR, Challenge Relic)!', onClick: fightDuel, svg: `<g transform="translate(575, 209) scale(1.47)">${stripSvgWrap(svgEnemy('brute'))}</g>` }
          ]);
          setEventUI('The Veteran\'s Honor Bout (Step 2/2)', 'Reactive 1-on-1 Duel',
            'A scarred veteran Pit Guard taps his iron shield twice in salute: <em>"No rats, no crossbows—just steel. Take me down or break my guard cleanly, and Margaret\'s old ring is yours."</em>',
            [{ text: '⚔ Salute & Begin the 1-on-1 Duel!', fn: fightDuel }]);
        }
      }
    ]
  },

  r5_hungry_cable: {
    id: 'r5_hungry_cable', kind: 'reactive', district: 'sluices',
    title: 'The Hungry Cable', stepCount: 2, secrecy: 2, triggerLabel: 'Barnaby\'s Secret Lift',
    weightFn: () => {
      if (getChainData('r5_hungry_cable').completed) return 0;
      return state.flags?.dumbwaiter_looted ? 36 : 0;
    },
    sensory: 'REACTIVE: Rattling iron dumbwaiter cables tugging downward from somewhere FAR below...',
    steps: [
      {
        title: 'Rattling Kitchen Pulley', cue: 'pantry',
        theme: { name: 'THE HUNGRY CABLE (1/2)', accent: '#38bdf8', bgFill: '#0e131b', wallLine: '#1f2d3f', floorFill: '#141c27' },
        bailout: false,
        run: () => {
          const sendFood = (foodKind) => {
            const cd = getChainData('r5_hungry_cable');
            if (foodKind === 'moss') state.mossBag.blue--;
            else if (foodKind === 'hardtack') state.inventory.splice(state.inventory.indexOf('stale_hardtack'), 1);
            cd.committedChoice = 'fed';
            updateHUD();
            AudioEngine.sfx.chime();
            SceneEngine.clear();
            showToast('🪢 The basket vanishes into the humming dark below...');
            advanceActiveChain();
          };
          const cutCable = () => {
            const cd = getChainData('r5_hungry_cable');
            cd.completed = true;
            state.activeChain = null;
            state.materials = state.materials || {};
            state.materials.raw_iron = (state.materials.raw_iron || 0) + 2;
            gainXP(30);
            SceneEngine.clear();
            presentPathways('CLANG! You sever the iron cable (+2 Raw Iron, +30 XP). From miles below, the 4/4 hum pauses for one unsettling beat.');
          };
          const hasMoss = (state.mossBag?.blue || 0) > 0;
          const hasTack = state.inventory.includes('stale_hardtack');
          renderActivityScene('r5_step1', 'Rattling Kitchen Pulley (1/2)',
            `<line x1="560" y1="0" x2="560" y2="210" stroke="#94a3b8" stroke-width="4" stroke-dasharray="6 4"/>`,
            [{ id: 'r5_hk', x: 560, y: 205, label: '🪢 Empty Lift Basket', labelX: 560, labelY: 288, color: '#38bdf8', ttTitle: 'Tugging Dumbwaiter Basket', ttBody: 'Something far beneath Chapter I is tugging in 4/4 time...', onClick: () => hasMoss ? sendFood('moss') : showToast('Need 1 Blue Moss or Hardtack to send down!'), svg: `<rect x="520" y="176" width="80" height="54" rx="5" fill="#3a2818" stroke="#38bdf8" stroke-width="2.5"/>` }]
          );
          setEventUI('Rattling Kitchen Pulley (Step 1/2)', '★ Downstream Unlock: Barnaby\'s Secret Lift',
            'Because you unlatched the Forgotten Dumbwaiter earlier, its iron pulley is rattling violently—tugged in steady <strong>4/4 time</strong> from far beneath the Vaults! An empty wicker basket waits on the hook.',
            [
              { text: '🌿 Lower 1 Blue Wall-Moss down the dark shaft →', disabled: !hasMoss, fn: () => sendFood('moss') },
              { text: '🍞 Lower 1 Stale Hardtack down the dark shaft →', disabled: !hasTack, fn: () => sendFood('hardtack') },
              { text: '✂ Cut the iron cable (+2 Raw Iron, +30 XP)', fn: cutCable },
              { text: '► Step back from the shaft', fn: () => bailOutActiveChain() }
            ]);
        }
      },
      {
        title: 'The Return Basket', cue: 'glow_vein',
        theme: { name: 'THE RETURN BASKET (2/2)', accent: '#fde047', bgFill: '#0b1220', wallLine: '#1a2d47', floorFill: '#101b2d' },
        bailout: false,
        run: () => {
          const claimBell = () => {
            const cd = getChainData('r5_hungry_cable');
            cd.completed = true;
            state.activeChain = null;
            state.inventory.push('singing_bell');
            state.materials = state.materials || {};
            state.materials.sun_brass = (state.materials.sun_brass || 0) + 1;
            gainXP(50);
            SceneEngine.clear();
            if (typeof upsertQuest === 'function') upsertQuest('react_r5', 'The Hungry Cable', 'Lowered rations into the deep dumbwaiter and received the Singing Brass Bell (Ch. III Weast Heirloom)!', 'side', true);
            setEventUI('The Return Basket — A Gift From Below!', 'Downstream Chain Complete!',
              'The cable winches smoothly back up! Your offering is gone—replaced by a warm, humming <strong>🔔 Singing Brass Bell</strong> (Rare Amulet: +1 WIS, +1 CHA, +3 Opening MN & Warden Sound -1 • Ch. III Heirloom) and <strong>+1 Sun-Brass</strong>!',
              [{ text: '🚪 Step Back Into The Kitchen Sluices →', fn: () => { hideLootShowcase(); presentPathways('Something deep below remembers that you shared your meal.'); } }]);
            if (typeof showLootShowcase === 'function') {
              showLootShowcase({
                kind: 'chest', title: '🔔 DOWNSTREAM CHAIN: THE HUNGRY CABLE',
                subtitle: 'Singing Brass Bell (Ch. III Heirloom) & Sun-Brass!', xpGain: 50,
                items: ['singing_bell'], materials: [{ id: 'sun_brass', qty: 1 }]
              });
            }
          };
          renderActivityScene('r5_step2', 'The Return Basket (2/2)',
            `<line x1="560" y1="0" x2="560" y2="210" stroke="#e0a84b" stroke-width="4"/>`,
            [{ id: 'r5_bl', x: 560, y: 204, label: '🔔 Claim Singing Brass Bell', labelX: 560, labelY: 288, color: '#fde047', ttTitle: 'Singing Brass Bell', ttBody: 'Rare Amulet (+1 WIS, +1 CHA, +3 Opening MN, Warden Sound -1) +1 Sun-Brass!', onClick: claimBell, svg: `<circle cx="560" cy="204" r="32" fill="#132338" stroke="#fde047" stroke-width="3"/><g transform="translate(536, 180)">${stripSvgWrap(svgIcon('bell'))}</g>` }]
          );
          setEventUI('The Return Basket (Step 2/2)', 'Eerie Cosmic Payoff',
            'Seconds later, the pulley spins smoothly back up. Wrapped in fresh cyan tendrils sits a gleaming <strong>Singing Brass Bell</strong> humming the exact 4/4 rhythm of the deep stone.',
            [{ text: '🔔 Claim Singing Brass Bell & +1 Sun-Brass (+50 XP)', fn: claimBell }]);
        }
      }
    ]
  },

  b3_molten_sluice: {
    id: 'b3_molten_sluice', kind: 'border', targetDistrict: 'foundry',
    title: 'The Molten Sluice', stepCount: 3, secrecy: 3,
    sensory: 'SIGNPOST: "BRASS FOUNDRY — SCORCHED GRATES AHEAD" (Ch. II Border Journey → Brass Foundry)',
    steps: [
      {
        title: 'Bronze Heat-Valve', cue: 'signpost',
        theme: { name: 'SQUARE → BRASS FOUNDRY (1/3)', accent: '#f97316', bgFill: '#181210', wallLine: '#38241c', floorFill: '#221713' },
        bailout: true,
        run: () => {
          const passValve = () => { SceneEngine.clear(); advanceActiveChain(); };
          renderActivityScene('b3_s1', 'Bronze Heat-Valve (1/3)', '', [{ id: 'b3_v', x: 550, y: 196, label: '💪 Crank Heat-Valve (STR 4+)', labelX: 550, labelY: 280, color: '#f97316', ttTitle: 'Overheated Bronze Valve', ttBody: 'Vent the steam to pass into the Brass Foundry.', onClick: () => statCheck('str', 4, passValve, () => {}), svg: `<circle cx="550" cy="196" r="34" fill="none" stroke="#f97316" stroke-width="7"/>` }]);
          setEventUI('Bronze Heat-Valve (Step 1/3)', 'Ch. II Border Journey → Brass Foundry',
            'Cool ancient cobbles give way to glowing bronze pipes radiating furnace heat!',
            [
              { text: '💪 [STR 4+] Crank the superheated steam valve shut →', fn: () => statCheck('str', 4, passValve, () => {}) },
              { text: '👁 [WIS 4+] Time the 4/4 exhaust pause and dash past →', fn: () => statCheck('wis', 4, passValve, () => {}) },
              { text: '► Turn back to The Sunken Square', fn: () => bailOutActiveChain() }
            ]);
        }
      },
      {
        title: 'Molten Sluice Automatons', cue: 'heist',
        theme: { name: 'SCORCHED CONDUIT (2/3)', accent: '#f97316', bgFill: '#1c100b', wallLine: '#422014', floorFill: '#26140d' },
        bailout: false,
        run: () => {
          const fightFn = () => {
            SceneEngine.clear();
            startCombat('b3_foundry_gate', {
              forceDistrictRule: 'foundry',
              openerNote: '🔥 FOUNDRY LESSON: Scorched Grates burn for 4 Piercing if you END your turn there!'
            });
          };
          renderActivityScene('b3_s2', 'Molten Sluice Automatons (2/3)', '', [{ id: 'b3_f', x: 540, y: 218, label: '⚔ Fight Foundry Gatekeepers', labelX: 540, labelY: 296, color: '#f97316', ttTitle: 'Molten Sluice Automatons', ttBody: 'Clockwork Sweeper + Fungal-Stalker on Scorched Grates & Spikes!', onClick: fightFn, svg: `<g transform="translate(540, 213) scale(1.43)">${stripSvgWrap(svgEnemy('brute'))}</g>` }]);
          setEventUI('Molten Sluice Automatons (Step 2/3)', 'Ch. II Border Gate Combat • 🔥 Forge Heat',
            'A <strong>Clockwork Sweeper</strong> and <strong>Fungal-Stalker</strong> block the molten sluiceway over glowing red bronze grates!',
            [{ text: '⚔ Break into The Brass Foundry!', fn: fightFn }]);
        }
      },
      {
        title: 'The Brass Foundry Arch', cue: 'crossover',
        theme: { name: 'THE BRASS FOUNDRY (ARRIVED!)', accent: '#f97316', bgFill: '#1a110d', wallLine: '#382218', floorFill: '#241712' },
        bailout: false,
        run: () => {
          getChainData('b3_molten_sluice').completed = true;
          if (!state.unlockedDistricts.includes('foundry')) state.unlockedDistricts.push('foundry');
          state.currentDistrict = 'foundry'; state.districtSteps = 0; state.activeChain = null;
          gainXP(60); if (typeof syncMainQuestEntry === 'function') syncMainQuestEntry();
          saveCampaign(true); AudioEngine.sfx.victory();
          showToast('🔥 Unlocked The Brass Foundry! (+60 XP • Direct Shortcut Opened!)');
          presentPathways('Heat roars across the colossal bronze arches of <strong>The Brass Foundry</strong>! <em>(Direct Foundry shortcut unlocked — hunt the second Aqueduct Counterweight!)</em>');
        }
      }
    ]
  }
};

function showDistrictTerrainTutorial(distId) {
  state.seenTerrainTutorials = state.seenTerrainTutorials || [];
  if (state.seenTerrainTutorials.includes(distId)) return;
  state.seenTerrainTutorials.push(distId);
  const d = getDistrictById(distId);
  const pool = DISTRICT_TERRAIN_POOLS[distId] || [];
  const summary = pool.map(k => TERRAIN_TYPES[k] ? `${TERRAIN_TYPES[k].icon} ${TERRAIN_TYPES[k].name}` : '').filter(Boolean).join(' + ');
  if (typeof logC === 'function') logC(`🗺 ${(d?.name || distId)}: ${d?.combatRuleTitle || ''} • Floor Tiles: ${summary}`, 'gold');
  if (typeof setCombatBanner === 'function') setCombatBanner(`🗺 ${d?.shortName || distId}: ${summary} (Hover legend!)`, 'gold');
  const legEl = document.getElementById('combat-corridor-legend');
  if (legEl) {
    legEl.classList.remove('legend-intro-pulse');
    void legEl.offsetWidth;
    legEl.classList.add('legend-intro-pulse');
  }
}

function enterChapterTwo() {
  state.chapter = 2;
  state.currentDistrict = 'square';
  state.activeChain = null;
  if (!state.unlockedDistricts.includes('square')) state.unlockedDistricts.push('square');
  state.satiety = Math.min(getMaxSatiety(), state.satiety);
  if (typeof syncMainQuestEntry === 'function') syncMainQuestEntry();
  saveCampaign(true);
  updateHUD();
  AudioEngine.sfx.victory();
  const enterHub = () => {
    SceneEngine.clear();
    EVENTS.find(e => e.id === 'ch2_square_hub').run();
    showChapterHungerShift(2, 'The air below smells faintly of warm yeast and wet brass. Your stomach tightens a notch — as if the Vaults themselves are borrowing your appetite.');
  };
  renderActivityScene('ch1_to_ch2_stairs', 'The Unsealed Threshold → Ch. II', '', [
    { id: 'c2_arch', x: 604, y: 180, label: '⬇ Enter The Buried Streets', labelX: 604, labelY: 274, color: '#fde047', ttTitle: 'Chapter II: The Buried Streets', ttBody: 'Step beneath the unsealed bronze arch toward the warm brass streetlamps!', onClick: enterHub, svg: `<ellipse cx="604" cy="186" rx="56" ry="74" fill="rgba(253,224,71,0.10)" stroke="#fde047" stroke-width="2" stroke-dasharray="6 4"/>` }
  ]);
  setEventUI('The Unsealed Threshold', 'Chapter I Complete → Chapter II',
    'The massive bronze doors stand open behind glowing cyan cracks. Ahead, wide stone stairs open onto golden streetlamps illuminating <strong>Chapter II: The Buried Streets</strong>.',
    [{ text: '⬇ Step Into The Buried Streets →', fn: enterHub }]);
}

function openGortForgeModal(onCloseRefresh) {
  state.forgeUpgrades = state.forgeUpgrades || {};
  state.materials = state.materials || {};
  const slots = ['mainHand', 'offHand', 'head', 'body', 'pants', 'boots'];
  const rows = slots.map(sl => {
    const id = state.hero.equip[sl];
    if (!id || !ITEMS[id]) return '';
    const it = ITEMS[id];
    const lv = getForgeLevel(id);
    const nextLv = lv + 1;
    const matKey = nextLv === 1 ? 'raw_iron' : 'sun_brass';
    const matQty = nextLv === 1 ? 2 : 1;
    const scrapCost = nextLv === 1 ? 12 : 24;
    const canAff = lv < 2 && (state.materials[matKey] || 0) >= matQty && state.scraps >= scrapCost;
    const btn = lv >= 2
      ? '<span class="pill" style="border-color:var(--gold); color:var(--gold);">★ MAX +2</span>'
      : `<button class="btn btn-sm ${canAff ? 'btn-gold' : ''}" ${canAff ? '' : 'disabled'} onclick="forgeEquippedItem('${id}')">⚒ Forge +${nextLv} (${matQty} ${MATERIALS[matKey].name} + ${scrapCost}🪙)</button>`;
    return `<div class="panel-2" style="padding:7px 10px; display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
      <div><strong style="color:var(--gold);">${it.name}${lv > 0 ? ' +' + lv : ''}</strong> <span style="font-size:11px; color:var(--muted);">(${SLOT_LABELS[sl]} • +${lv * 2} Dmg/Blk${sl !== 'mainHand' ? ', +' + lv + ' DEF' : ''})</span></div>
      ${btn}
    </div>`;
  }).filter(Boolean).join('') || '<p style="color:var(--muted);">Equip gear first to forge upgrades!</p>';

  window._gortRefresh = onCloseRefresh;
  openModal('⚒ GORT\'S FORGE — UPGRADE EQUIPPED GEAR', [], `
    <p style="font-size:12px; color:var(--moss); margin-bottom:8px;">Raw Iron: <strong>${state.materials.raw_iron || 0}</strong> • Sun-Brass: <strong>${state.materials.sun_brass || 0}</strong> • Scraps: <strong>${state.scraps}</strong></p>
    <div style="display:flex; flex-direction:column; gap:6px;">${rows}</div>
  `);
}

window.forgeEquippedItem = (itemId) => {
  const lv = getForgeLevel(itemId);
  if (lv >= 2) return;
  const nextLv = lv + 1;
  const matKey = nextLv === 1 ? 'raw_iron' : 'sun_brass';
  const matQty = nextLv === 1 ? 2 : 1;
  const scrapCost = nextLv === 1 ? 12 : 24;
  if ((state.materials[matKey] || 0) < matQty || state.scraps < scrapCost) { showToast('Not enough materials or Scraps!'); return; }
  state.materials[matKey] -= matQty;
  state.scraps -= scrapCost;
  state.forgeUpgrades[itemId] = nextLv;
  AudioEngine.sfx.equip(); updateHUD();
  showToast(`⚒ Forged ${ITEMS[itemId].name} +${nextLv}!`);
  openGortForgeModal(window._gortRefresh);
};

function openMarrowBrewModal(onCloseRefresh) {
  state.materials = state.materials || {};
  const recipes = [
    { out: 'chitin_brew', mat: 'crawler_chitin', moss: 'blue', desc: '1 Crawler Chitin + 1 Blue Moss → +12 Block & BRACED tonic!' },
    { out: 'bile_vial', mat: 'spitter_bile', moss: 'rot', altMoss: 'neon', desc: '1 Spitter Bile + 1 Blister-Cap (or Neon) Moss → 6 Pierce & -8 Enemy MN!' },
    { out: 'tallow_draught', mat: 'ogre_tallow', moss: 'blue', desc: '1 Ogre Tallow + 1 Blue Moss → +10 HP, +3 Satiety & +1 Slow-Hunger!' }
  ];
  window._marrowRefresh = onCloseRefresh;
  const html = recipes.map((r, i) => {
    const it = ITEMS[r.out];
    const hasMat = (state.materials[r.mat] || 0) >= 1;
    const mKey = (state.mossBag[r.moss] || 0) >= 1 ? r.moss : (r.altMoss && (state.mossBag[r.altMoss] || 0) >= 1 ? r.altMoss : null);
    const can = hasMat && !!mKey;
    return `<div class="panel-2" style="padding:8px 10px; display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
      <div><strong style="color:var(--emerald);">🧪 ${it.name}</strong><div style="font-size:11.5px; color:var(--muted);">${r.desc}</div></div>
      <button class="btn btn-sm ${can ? 'btn-moss' : ''}" ${can ? '' : 'disabled'} onclick="brewMarrowRecipe(${i})">🧪 Brew</button>
    </div>`;
  }).join('');
  openModal('🧪 MARROW THE MOSS-WITCH — ALCHEMY KETTLE', [], `
    <p style="font-size:12px; color:var(--moss); margin-bottom:8px;">Chitin: <strong>${state.materials.crawler_chitin || 0}</strong> • Bile: <strong>${state.materials.spitter_bile || 0}</strong> • Tallow: <strong>${state.materials.ogre_tallow || 0}</strong> • Blue/Blister/Neon Moss: <strong>${state.mossBag.blue || 0}/${state.mossBag.rot || 0}/${state.mossBag.neon || 0}</strong></p>
    <div style="display:flex; flex-direction:column; gap:7px;">${html}</div>
  `);
}

window.brewMarrowRecipe = (idx) => {
  const recipes = [
    { out: 'chitin_brew', mat: 'crawler_chitin', moss: 'blue' },
    { out: 'bile_vial', mat: 'spitter_bile', moss: 'rot', altMoss: 'neon' },
    { out: 'tallow_draught', mat: 'ogre_tallow', moss: 'blue' }
  ];
  const r = recipes[idx]; if (!r) return;
  const mKey = (state.mossBag[r.moss] || 0) >= 1 ? r.moss : (r.altMoss && (state.mossBag[r.altMoss] || 0) >= 1 ? r.altMoss : null);
  if ((state.materials[r.mat] || 0) < 1 || !mKey) { showToast('Missing ingredients!'); return; }
  state.materials[r.mat]--; state.mossBag[mKey]--;
  state.inventory.push(r.out);
  AudioEngine.sfx.chime(); updateHUD();
  showToast(`🧪 Brewed ${ITEMS[r.out].name} into your Combat Belt!`);
  openMarrowBrewModal(window._marrowRefresh);
};

function openPindleShopModal(onCloseRefresh) {
  const wares = ['provision_belt', 'guild_staff', 'sunbrass_buckler', 'expedition_pack'];
  const disc = getMerchantDiscount();
  window._pindleRefresh = onCloseRefresh;
  const rows = wares.map(id => {
    const it = ITEMS[id];
    const cost = Math.max(12, Math.round(it.price * (1 - disc / 100) * getDiffCfg().vendorMult));
    const can = state.scraps >= cost;
    return `<div class="panel-2" style="padding:8px 10px; display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
      <div style="flex:1; min-width:200px;"><strong style="color:var(--gold);">${it.name}</strong> <span style="font-size:11px; color:var(--moss);">(${SLOT_LABELS[it.slot]})</span><div style="font-size:11.5px; color:var(--muted);">${it.desc}</div></div>
      <button class="btn btn-sm ${can ? 'btn-gold' : ''}" ${can ? '' : 'disabled'} onclick="buyItem('${id}', ${cost}); openPindleShopModal(window._pindleRefresh);">🪙 Buy (${cost})</button>
    </div>`;
  }).join('');
  openModal('✨ MAGISTER PINDLE\'S GUILD STALL', [], `
    <p style="font-size:12px; color:var(--gold); margin-bottom:8px;">Carried Scraps: <strong>${state.scraps}</strong> • Discount: ${disc}%</p>
    <div style="display:flex; flex-direction:column; gap:7px;">${rows}</div>
  `);
}

function startChain(chainId) {
  const def = CHAIN_DEFS[chainId];
  if (!def) return;
  const cd = getChainData(chainId);
  cd.started = true;
  let resumeIdx = cd.checkpointIdx || 0;
  if (resumeIdx === 0 && cd.seenSteps.includes(0) && cd.committedChoice) resumeIdx = 1;
  state.activeChain = { id: chainId, stepIdx: resumeIdx, returnDistrict: state.currentDistrict };
  if (resumeIdx > 0) showToast(`🏕 Resuming ${def.title} at Step ${resumeIdx + 1}/${def.steps.length}!`);
  def.steps[resumeIdx].run();
}

function advanceActiveChain() {
  const ac = state?.activeChain;
  if (!ac) { presentPathways('You scan the corridors ahead.'); return; }
  const def = CHAIN_DEFS[ac.id];
  if (!def) { state.activeChain = null; presentPathways('You scan the corridors ahead.'); return; }
  ac.stepIdx++;
  if (ac.stepIdx >= def.steps.length) {
    state.activeChain = null;
    presentPathways('You step back out into the corridors.');
    return;
  }
  const step = def.steps[ac.stepIdx];
  if (step?.run) {
    showToast(`→ ${def.title} (${ac.stepIdx + 1}/${def.steps.length}): ${step.title}`);
    step.run();
    return;
  }
  renderChainCorridor();
}

function bailOutActiveChain() {
  const ac = state?.activeChain;
  if (!ac) { presentPathways('You step back into the open corridors.'); return; }
  const def = CHAIN_DEFS[ac.id];
  const cd = getChainData(ac.id);
  const retDist = ac.returnDistrict || state.currentDistrict || 'sluices';
  state.activeChain = null;
  state.currentDistrict = retDist;
  const cpTxt = cd.checkpointIdx > 0
    ? `Your <strong>Step ${cd.checkpointIdx + 1} Bivouac Checkpoint</strong> is saved!`
    : 'Committed choices stay locked, though combat patrols ahead will reset when you return.';
  presentPathways(`You slip out the side-grate and leave <strong>${def?.title || 'the trail'}</strong> for now. <em>(${cpTxt})</em>`);
}

function renderChainCorridor() {
  const ac = state?.activeChain;
  if (!ac) { presentPathways('You scan the corridors ahead.'); return; }
  const def = CHAIN_DEFS[ac.id];
  const step = def?.steps?.[ac.stepIdx];
  if (!step) { state.activeChain = null; presentPathways('You scan the corridors ahead.'); return; }

  const entries = [{
    id: `chain_${ac.id}_${ac.stepIdx}`,
    _isChainStep: true,
    _accent: step.theme?.accent || '#e0a84b',
    title: step.title,
    cat: 'mystery',
    cue: step.cue || 'seals',
    secrecy: 1,
    sensory: `Continue along ${def.title} (Step ${ac.stepIdx + 1}/${def.steps.length})`,
    run: () => step.run()
  }];

  if (step.bailout) {
    entries.push({
      id: `bail_${ac.id}`,
      _isBailout: true,
      title: 'Exit Corridor',
      cat: 'safe',
      cue: 'bailout',
      secrecy: 1,
      sensory: 'Slip through a side grate back to open T/X corridors (leaves trail for now).',
      run: () => bailOutActiveChain()
    });
  }

  state.currentPathways = entries;
  renderVisualIntersection(entries, {
    theme: step.theme,
    title: step.theme?.name || `${def.title} (${ac.stepIdx + 1}/${def.steps.length})`
  });

  const choices = [
    {
      text: `[▲] Continue: ${step.title} (Step ${ac.stepIdx + 1}/${def.steps.length})`,
      badge: `<span class="cat-tag cat-safe">🔗 CHAIN</span>`,
      hint: `Press deeper along ${def.title} (-1 Satiety).`,
      fn: () => pickPathway(0)
    }
  ];
  if (step.bailout) {
    choices.push({
      text: '[►] Exit Corridor — Slip back to open intersections',
      badge: `<span class="cat-tag">🚪 BAILOUT</span>`,
      hint: 'Leaves this trail for now (any Bivouac checkpoint & committed choices remain saved).',
      fn: () => pickPathway(1)
    });
  }
  setEventUI(`${def.title}`, `Continuous Corridor • Step ${ac.stepIdx + 1}/${def.steps.length}`,
    `The narrow tunnel pulls you forward toward <strong>${step.title}</strong>.${step.bailout ? ' A rusted side-grate offers a chance to bail out before pressing on.' : ''}`,
    choices);
}

function presentPathways(intro) {
  if (typeof hideLootShowcase === 'function') hideLootShowcase();
  state.inSanctuary = false;
  if (typeof resetShopVisit === 'function') resetShopVisit();
  if (typeof SceneEngine !== 'undefined') SceneEngine.clear();
  if (state.activeChain) { renderChainCorridor(); return; }

  const dMap = getDistrictMap();
  const defDist = (state.chapter || 1) >= 2 ? 'square' : 'sluices';
  const curDistId = (state.currentDistrict && dMap[state.currentDistrict]) ? state.currentDistrict : defDist;
  state.currentDistrict = curDistId;
  const curDist = dMap[curDistId];
  const allDistIds = Object.keys(dMap);
  const otherDistIds = allDistIds.filter(id => id !== curDistId);
  const mq = getMainQuestStatus();
  const bossGateReady = mq.gateOpen && !state.flags.ch1_cleared;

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

  const rollLayout = Math.random();
  if (bossGateReady && rollLayout < 0.22) {
    picked.push(EVENTS.find(e => e.id === 'auditor_boss'));
  } else {
    const desiredTotal = rollLayout < 0.35 ? 2 : 3;

    const eligibleChains = [];
    if (curDistId === 'cellblocks' && !getChainData('m1_seal').completed) {
      eligibleChains.push({ def: CHAIN_DEFS.m1_seal, w: 46, cue: 'seals' });
    }
    if (curDistId === 'crypts' && !getChainData('m2_chime').completed) {
      eligibleChains.push({ def: CHAIN_DEFS.m2_chime, w: state.flags.has_brass_seal ? 54 : 36, cue: 'barrel_monk' });
    }
    Object.values(CHAIN_DEFS).forEach(cdDef => {
      if ((cdDef.kind === 'side' || cdDef.kind === 'reactive') && cdDef.district === curDistId && typeof cdDef.weightFn === 'function') {
        const w = cdDef.weightFn();
        if (w > 0) eligibleChains.push({ def: cdDef, w, cue: cdDef.steps[0]?.cue || 'class_disc' });
      }
    });

    if (eligibleChains.length && Math.random() < 0.82) {
      const totW = eligibleChains.reduce((s, x) => s + x.w, 0);
      let roll = Math.random() * totW;
      let chosen = eligibleChains[0];
      for (const item of eligibleChains) { roll -= item.w; if (roll <= 0) { chosen = item; break; } }
      const mc = chosen.def;
      const mcd = getChainData(mc.id);
      const cpStep = mcd.checkpointIdx > 0 ? ` • Resume Step ${mcd.checkpointIdx + 1}/${mc.stepCount}` : '';
      picked.push({
        id: `chain_open_${mc.id}`,
        _isChainOpener: true,
        _chainKind: mc.kind,
        _triggerLabel: mc.triggerLabel || '',
        _chainId: mc.id,
        _stepCount: mc.stepCount,
        title: `${mc.title}${cpStep}`,
        cat: 'mystery',
        cue: chosen.cue,
        secrecy: mc.secrecy,
        sensory: mc.sensory,
        clue: mc.sensory,
        insightNote: `${mc.stepCount}-Step ${mc.kind === 'main' ? 'Main Story' : (mc.kind === 'reactive' ? 'Reactive' : 'Sidequest')} Chain${mc.triggerLabel ? ' (Triggered by: ' + mc.triggerLabel + ')' : ''}.`,
        run: () => startChain(mc.id)
      });
    } else if (bossGateReady) {
      picked.push(EVENTS.find(e => e.id === 'auditor_boss'));
    } else if ((state.chapter || 1) === 1 && state.flags.ch1_cleared) {
      picked.push({
        id: 'descend_ch2_stairs', _isChainOpener: true, _chainKind: 'main', _stepCount: 1,
        title: '⬇ Descend to Chapter II: The Buried Streets', cat: 'safe', cue: 'crossover', secrecy: 1,
        sensory: 'Wide ancient stairs descending past The Blind Warden\'s Gate into The Buried Streets!',
        clue: 'Start Chapter II (Gort\'s Forge, Marrow the Moss-Witch, Magister Pindle & Hunger Compression).',
        run: () => enterChapterTwo()
      });
    }

    const needSanc = (state.roomsSinceCamp >= 4) || (state.hero.hp / state.hero.maxHp < 0.42) || ((state.afflictions?.length || 0) >= 2);
    if (needSanc && picked.length < desiredTotal - 1) {
      const localSanc = temp.find(e => e.id === curDist.sanctuaryId) || EVENTS.find(e => e.id === curDist.sanctuaryId);
      if (localSanc) {
        picked.push(localSanc);
        const si = temp.findIndex(e => e.id === localSanc.id);
        if (si !== -1) temp.splice(si, 1);
      }
    }

    const prio = temp.find(e => e.priorityChain);
    if (prio && picked.length < desiredTotal - 1 && Math.random() < 0.6) {
      picked.push(prio);
      const pi = temp.findIndex(e => e.id === prio.id);
      if (pi !== -1) temp.splice(pi, 1);
    }

    state._crossFlip = (state._crossFlip || 0) + 1;
    const preferQuestDist = mq.targetDistrict && mq.targetDistrict !== curDistId && (state._crossFlip % 2 === 1);
    const targetDistId = preferQuestDist ? mq.targetDistrict : otherDistIds[state._crossFlip % otherDistIds.length];
    const td = getDistrictById(targetDistId);

    let distEntry = null;
    if (!isDistrictUnlocked(targetDistId)) {
      const borderId = targetDistId === 'cellblocks' ? 'b1_iron_gate' : (targetDistId === 'crypts' ? 'b2_singing_culvert' : 'b3_molten_sluice');
      const bd = CHAIN_DEFS[borderId];
      distEntry = {
        id: `border_${borderId}`,
        _isBorderSign: true,
        _chainId: borderId,
        _targetDistrict: targetDistId,
        _stepCount: bd.stepCount,
        title: bd.title,
        cat: 'mystery',
        cue: 'signpost',
        secrecy: bd.secrecy,
        sensory: bd.sensory,
        clue: td.desc,
        insightNote: `First-Arrival Border Chain (${bd.stepCount} Steps • ~${bd.stepCount} SAT). Clearing unlocks direct shortcut!`,
        run: () => startChain(borderId)
      };
    } else {
      distEntry = {
        id: `cross_${targetDistId}`,
        _isCrossover: true,
        _targetDistrict: targetDistId,
        title: `Shortcut: ${td.name}`,
        cat: 'mystery',
        cue: 'crossover',
        secrecy: 1,
        sensory: `Unlocked shortcut straight to ${td.name} — ${td.desc}`,
        clue: td.desc,
        insightNote: `Direct shortcut into ${td.name} (${td.combatRuleTitle}).`,
        run: () => {
          state.currentDistrict = targetDistId;
          state.districtSteps = 0;
          if (typeof renderStageBg === 'function') renderStageBg();
          updateHUD();
          showToast(`📍 Arrived in ${td.name}!`);
          presentPathways(`You take the cleared shortcut directly into <strong>${td.name}</strong>. ${td.desc}`);
        }
      };
    }

    const localSlots = Math.max(1, desiredTotal - 1);
    while (picked.length < localSlots && temp.length) {
      const tot = temp.reduce((s, e) => s + (e.weight || 10), 0);
      let r = Math.random() * tot, idx = 0;
      for (let i = 0; i < temp.length; i++) { r -= (temp[i].weight || 10); if (r <= 0) { idx = i; break; } }
      picked.push(temp.splice(idx, 1)[0]);
    }
    if (distEntry) picked.push(distEntry);
  }

  let trapAssigned = false;
  const pathwayEntries = picked.map(ev => {
    const copy = { ...ev, _trap: null };
    if (!state.lastRoomHadTrap && !trapAssigned && !ev._isCrossover && !ev._isBorderSign && !ev._isChainOpener && ev.cat !== 'safe' && ev.id !== 'auditor_boss' && Math.random() < 0.34) {
      const tKey = TRAP_KEYS[Math.floor(Math.random() * TRAP_KEYS.length)];
      copy._trap = TRAPS[tKey];
      trapAssigned = true;
    }
    return copy;
  });

  state.currentPathways = pathwayEntries;
  if (typeof ArtPreloader !== 'undefined' && typeof getSceneBgUrl === 'function') {
    const nextUrls = pathwayEntries.map(pe => pe._targetDistrict ? getDistrictBgUrl(pe._targetDistrict) : getSceneBgUrl(pe.id)).filter(Boolean);
    ArtPreloader.preloadNow(nextUrls);
  }
  renderVisualIntersection(pathwayEntries);

  const arr = pathwayEntries.length === 1 ? ['▲'] : (pathwayEntries.length === 2 ? ['◄', '►'] : ['◄', '▲', '►']);
  const dirLbl = pathwayEntries.length === 1 ? ['Forward Gate'] : (pathwayEntries.length === 2 ? ['Left Pipe', 'Right Pipe'] : ['Left Pipe', 'Center Arch', 'Right Pipe']);
  const catNames = { combat: 'Danger', salvage: 'Salvage', safe: 'Sanctuary', mystery: 'Mystery' };

  const choices = pathwayEntries.map((ev, i) => {
    if (ev._isBorderSign) {
      const td = getDistrictById(ev._targetDistrict);
      const intel = getRoomIntel(ev);
      const knowsDist = intel.tier >= 2;
      const blindHungerWarn = !knowsDist && state.slowHunger <= 0 && state.satiety <= 4;
      const lenTxt = knowsDist ? `📏 ${ev._stepCount} Steps (~${ev._stepCount} SAT)` : (blindHungerWarn ? '⚠ Stomach growling — uncharted distance!' : 'Border Journey (Uncharted Distance)');
      return {
        text: `[${arr[i]}] 🪧 ${ev.title} → ${td.name}`,
        badge: `<span class="cat-tag" style="border-color:${td.accent}; color:${td.accent};">BORDER JOURNEY</span>`,
        hint: `${lenTxt} • ${td.combatRuleTitle}`,
        fn: () => pickPathway(i)
      };
    }

    if (ev._isChainOpener) {
      const intel = getRoomIntel(ev);
      const knowsDist = intel.tier >= 2;
      const blindHungerWarn = !knowsDist && state.slowHunger <= 0 && state.satiety <= 4;
      const isMain = ev._chainKind === 'main';
      const isReact = ev._chainKind === 'reactive';
      const trigTxt = ev._triggerLabel ? `★ Triggered by: ${ev._triggerLabel} • ` : '';
      const lenTxt = knowsDist
        ? `${trigTxt}📏 ${ev._stepCount}-Step ${isMain ? 'Main Chain (Step 3 Bivouac)' : (isReact ? 'One-Time Reactive Chain' : 'Side Chain (Mid Bivouac)')}`
        : `${trigTxt}${blindHungerWarn ? '⚠ Stomach growling — uncharted trail length!' : 'Continuous Story Corridor'}`;
      const badgeHtml = isMain
        ? `<span class="cat-tag cat-safe">📜 MAIN CHAIN</span>`
        : (isReact ? `<span class="cat-tag cat-mystery">★ REACTIVE</span>` : `<span class="cat-tag cat-salvage">📜 SIDE CHAIN</span>`);
      return {
        text: `[${arr[i]}] ${isReact ? '✨' : '★'} ${ev.title}`,
        badge: badgeHtml,
        hint: lenTxt,
        fn: () => pickPathway(i)
      };
    }

    if (ev._isCrossover) {
      const td = getDistrictById(ev._targetDistrict);
      const cCost = Math.max(1, (td.id === 'crypts' ? 3 : 2) - (hasExpeditionPack() ? 1 : 0));
      const isMqTarget = mq.targetDistrict === td.id;
      const lowWarn = state.slowHunger <= 0 && state.satiety <= cCost ? ' ⚠ STARVATION RISK!' : '';
      return {
        text: `[${arr[i]}] ⇄ Shortcut: ${td.name} (🍖 -${state.slowHunger > 0 ? 0 : cCost} SAT)${lowWarn}`,
        badge: `<span class="cat-tag" style="border-color:${td.accent}; color:${td.accent};">${isMqTarget ? '📜 MAIN QUEST' : 'SHORTCUT'}</span>`,
        hint: `${td.combatRuleTitle}: ${td.combatRuleDesc}${hasExpeditionPack() ? ' (🎒 Pack -1 Sat!)' : ''}`,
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
    else if (state.activeCompanion === 'gregory' && (ev.id === 'shrine' || ev.id === 'glow_vein_cavern')) hint = 'Gregory: "Sacred or ancient aura ahead."';
    return { text: btnText, badge, hint, fn: () => pickPathway(i) };
  });

  const juncType = pathwayEntries.length === 1 ? 'Single Passage' : (pathwayEntries.length === 2 ? 'T-Junction' : 'X-Crossroads');
  setEventUI(`${curDist.name}`, `${juncType} • ${curDist.combatRuleTitle} • ${mq.pill}`, intro, choices);
}

window.pickPathway = (idx) => {
  const ev = state.currentPathways[idx]; if (!ev) return;
  AudioEngine.sfx.click(); hideTT();

  if (!ev._isBailout) {
    const travelCost = ev._isCrossover ? Math.max(1, (ev._targetDistrict === 'crypts' ? 3 : 2) - (hasExpeditionPack() ? 1 : 0)) : 1;
    if (state.slowHunger > 0) {
      state.slowHunger--;
      if (ev._isCrossover) showToast('🛢 Slow-Hunger absorbed the cross-district shortcut cost!');
    } else {
      state.satiety = Math.max(0, state.satiety - travelCost);
    }
    if (state.trueSight > 0) state.trueSight--;
    if (state.satiety <= 0) { triggerStrike('STARVATION! 0 Satiety.'); return; }
    tickAfflictionsOnTravel();
    if (state.hero.hp <= 0) { triggerStrike('Bled out from trap wounds!'); return; }
    if (typeof Reactions !== 'undefined') Reactions.checkSatiety(false);
  }

  if (!ev._isCrossover && !ev._isBorderSign && !ev._isChainOpener && !ev._isChainStep && !ev._isBailout) {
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
    if (!ev._isCrossover && !ev._isBorderSign && !ev._isChainStep && !ev._isBailout && intel.tier >= 3 && ev.cat !== 'safe') {
      gainXP(10); showToast('★ WIS Insight Bonus: +10 XP!');
    }
    ev.run();
    if (state.activeCompanion && state.companions?.[state.activeCompanion]?.bonded) {
      const qMap = COMPANIONS[state.activeCompanion]?.quips;
      if (qMap && qMap[ev.id]) setTimeout(() => showToast(qMap[ev.id]), 450);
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
    `Old Mags lowers her lantern with a dry grin. "Chute's greased with duck fat—only way out is <strong>down</strong>, past <strong>The Blind Warden's Gate</strong>. A twitchy monk named <strong>Brother Gregory</strong> marched through <strong>The Iron Sluice-Gate</strong> into <strong>The Old Cellblocks</strong> with a brass seal and a pickle barrel. Look for the signpost—and stop by <strong>The Exiles' Camp</strong> first if you need gear or rations!"`,
    choices);
}
