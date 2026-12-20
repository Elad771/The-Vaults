/* ============================================================================
   10. 14 CHAPTER I EVENTS + 3 LINKED CONSEQUENCE CHAINS + VISUAL LEADS
   ============================================================================ */
function awardNextLead() {
  const next = LEAD_ARTIFACTS.find(a => !state.discoveredLeads.includes(a.id));
  if (!next) return;
  state.discoveredLeads.push(next.id);
  state.leads = Math.min(5, state.discoveredLeads.length);
  AudioEngine.sfx.lead();
  updateHUD();
  openModal(`LEAD DISCOVERED (${state.leads}/5)`, [], `
    <div class="lead-card-box">
      <div class="lead-art">${next.svg}</div>
      <div style="display:flex; flex-direction:column; gap:7px;">
        <h3 class="display" style="color:var(--gold); font-size:16px;">${next.title}</h3>
        <p>${next.summary}</p>
        <p style="color:var(--moss); font-style:italic; border-left:2.5px solid var(--moss); padding-left:8px;">"${next.insight}"</p>
        ${state.leads >= 5 ? `<p style="color:var(--violet); font-weight:700;">★ All 5 Leads found! The Drainage Auditor's chamber is now unlocked!</p>` : ''}
        <div style="text-align:right; margin-top:4px;"><button class="btn btn-gold" onclick="closeModal()">Log in Journal</button></div>
      </div>
    </div>
  `);
}

const EVENTS = [
  {
    id: 'sanctuary', secrecy: 2, insightNote: 'Warm campfires, safe resting, and affordable starter gear.', title: 'The Pipe-Hole Settlement', cat: 'safe', cue: 'smoke', weight: 16,
    clue: 'Warm campfire smoke curling from a massive rusted intake pipe, and tired voices.',
    req: () => true,
    run: () => {
      state.inSanctuary = true; state.humanReroll = state.hero.raceId === 'human'; saveCampaign(true);
      const disc = getMerchantDiscount(), mk = state.strikes >= 2 ? 1.25 : 1;
      const p = id => Math.max(4, Math.round(ITEMS[id].price * (1 - disc / 100) * mk));
      setEventUI('The Pipe-Hole Settlement', 'Sanctuary • Auto-Saved',
        `Inmates warm their hands over burning tax ledgers. Swap companions in Gear & Party while here. (CHA Discount: ${disc}%)`,
        [
          { text: '🔥 Rest (+8 HP, +8 MN, -1 Satiety)', fn: () => { healHero(8 + Math.floor(getStat('str')/2)*2, 8 + Math.floor(getStat('wis')/2)*2); state.satiety = Math.max(1, state.satiety - 1); saveCampaign(true); presentPathways('Rested and ready.'); } },
          { text: `🪙 Buy Stale Hardtack (${p('stale_hardtack')} Scraps)`, fn: () => buyItem('stale_hardtack', p('stale_hardtack')) },
          { text: `🪙 Buy Vault Pocket Sand (${p('pocket_sand')} Scraps)`, fn: () => buyItem('pocket_sand', p('pocket_sand')) },
          { text: `🪙 Buy Stolen Baker's Apron [Body] (${p('bakers_apron')} Scraps)`, fn: () => buyItem('bakers_apron', p('bakers_apron')) },
          { text: `🪙 Buy Damp Guard Greaves [Pants] (${p('damp_greaves')} Scraps)`, fn: () => buyItem('damp_greaves', p('damp_greaves')) },
          { text: `🪙 Buy Patchwork Mail [Body] (${p('patchwork_mail')} Scraps)`, fn: () => buyItem('patchwork_mail', p('patchwork_mail')) },
          { text: `💍 Buy Pipefitter's Iron Band [+1 STR] (${p('brawn_band')} Scraps)`, fn: () => buyItem('brawn_band', p('brawn_band')) },
          { text: `💍 Buy Greased Copper Loop [+1 DEX] (${p('nimble_loop')} Scraps)`, fn: () => buyItem('nimble_loop', p('nimble_loop')) },
          { text: '📦 Stash Half Scraps', fn: () => { const s = Math.floor(state.scraps/2); state.scraps -= s; state.stashedScraps += s; saveCampaign(true); showToast(`Stashed ${s} scraps.`); EVENTS.find(e=>e.id==='sanctuary').run(); } },
          { text: '🚪 Leave & Explore', fn: () => { state.inSanctuary = false; presentPathways('You step back into the damp pipes.'); } }
        ]);
    }
  },
  // CHAIN 1: Rat with a Blunderbuss -> Rodent Black Market -> Contraband Pipe Heist
  {
    id: 'meet_ted', secrecy: 3, insightNote: 'Share Blue Moss or charm Ted to unlock the Rodent Black Market.', title: 'Rat with a Blunderbuss', cat: 'mystery', cue: 'smoke', weight: 16,
    clue: 'Scratching behind a loose grate, black-powder smoke, and muttering about soup.',
    req: () => !state.companions.ted.bonded || !state.companions.ted.romanced,
    run: () => {
      const t = state.companions.ted;
      if (!t.bonded) {
        setEventUI('Rat with a Blunderbuss', `Bond: ${t.bond}/2`, 'A giant sewer rat levels a brass blunderbuss. "Nobody gave Ted enough soup."',
          [
            { text: '🌿 Share 1 Blue Moss (+1 Bond)', disabled: state.mossBag.blue < 1, fn: () => { state.mossBag.blue--; state.flags.spared_gun_rat = true; bondComp('ted', 1); gainXP(25); presentPathways(t.bonded ? 'Ted is BONDED!' : 'Ted lowers the barrel (+1 Bond).'); } },
            { text: '💬 [CHA 3+] Banter about royal pastries (+1 Bond)', fn: () => statCheck('cha', 3, () => { state.flags.spared_gun_rat = true; bondComp('ted', 1); gainXP(25); presentPathways(t.bonded ? 'Ted is BONDED!' : 'Ted grins (+1 Bond).'); }, () => { damageHero(4); presentPathways('Warning shot (-4 HP).'); }) },
            { text: 'Back away', fn: () => presentPathways('You slip back into the dark.') }
          ]);
      } else {
        setEventUI('Quiet Moment with Ted', 'Bonded', 'Ted polishes his blunderbuss and nudges an intact biscuit toward you.',
          [{ text: '♥ Share biscuit & deadpan heart-to-heart', fn: () => { t.romanced = true; unlockAch('heartbreaker'); gainXP(30); presentPathways(`Ted: ${COMPANIONS.ted.romanceLine}`); } }]);
      }
    }
  },
  {
    id: 'rat_market', secrecy: 4, insightNote: 'Secret syndicate vendor stocking rare gear & the Pipe Heist map.', title: 'The Rodent Black Market', cat: 'safe', cue: 'candles', weight: 22,
    linkedTo: 'Rat with a Blunderbuss',
    clue: 'Tiny lanterns behind a storm grate and the clink of stolen royal coins.',
    req: () => !!state.flags.spared_gun_rat,
    run: () => {
      const disc = getMerchantDiscount(), p = id => Math.max(10, Math.round(ITEMS[id].price * (1 - disc / 100)));
      setEventUI('The Rodent Black Market', 'Chain 1 • Secret Vendor', 'Ted\'s syndicate nods in recognition and spreads rare contraband on a crate.',
        [
          { text: '🗺 Ask about the Contraband Pipe Heist (Unlocks Heist!)', fn: () => { state.flags.heist_unlocked = true; gainXP(20); showToast('Unlocked: Contraband Pipe Heist!'); presentPathways('The rats slip you a grease-stained map.'); } },
          { text: `★ Buy Ring of Bureaucratic Martyr [+1 WIS] (${p('martyr_ring')} Scraps)`, fn: () => buyItem('martyr_ring', p('martyr_ring')) },
          { text: `★ Buy Serrated Pastry Knife [1H Main] (${p('pastry_knife')} Scraps)`, fn: () => buyItem('pastry_knife', p('pastry_knife')) },
          { text: `★ Buy Parrying Butter-Cleaver [Off-Hand] (${p('parrying_cleaver')} Scraps)`, fn: () => buyItem('parrying_cleaver', p('parrying_cleaver')) },
          { text: `★ Buy Moss-Weave Hood [Head] (${p('fungal_hood')} Scraps)`, fn: () => buyItem('fungal_hood', p('fungal_hood')) },
          { text: `★ Buy Valve-Wrench Halberd [2H Rare] (${p('drain_halberd')} Scraps)`, fn: () => buyItem('drain_halberd', p('drain_halberd')) },
          { text: `★ Buy Sewer-Echo Mandolin [Bard 1H] (${p('echo_mandolin')} Scraps)`, fn: () => buyItem('echo_mandolin', p('echo_mandolin')) },
          { text: 'Leave', fn: () => presentPathways('The rats extinguish their lanterns.') }
        ], 'Rat with a Blunderbuss');
    }
  },
  {
    id: 'pipe_heist', secrecy: 4, insightNote: 'Heavily guarded cache holding Ted\'s Sawed-Off Brass Barrel.', title: 'Contraband Pipe Heist', cat: 'combat', cue: 'pipes', weight: 24,
    linkedTo: 'The Rodent Black Market',
    clue: 'A guarded brass supply grate smelling of gunpowder and fresh pastries.',
    req: () => !!state.flags.heist_unlocked && !state.flags.heist_done,
    run: () => setEventUI('Contraband Pipe Heist', 'Chain 1 Finale', 'Two guards protect a seized rat-syndicate cache containing Ted\'s Sawed-Off Brass Barrel!',
      [
        { text: '⚔ Raid the cache! (Guaranteed Ted\'s Brass Barrel)', fn: () => { state.flags.heist_done = true; startCombat('heist_guards'); } },
        { text: 'Retreat for now', fn: () => presentPathways('You slip back before the guards notice.') }
      ], 'The Rodent Black Market')
  },
  // CHAIN 2: The Paperwork Blockade -> The Forgotten Filing Sluice
  {
    id: 'paperwork', secrecy: 4, insightNote: 'Passing WIS/CHA checks unlocks the Forgotten Filing Sluice without a fight.', title: 'The Paperwork Blockade', cat: 'mystery', cue: 'seals', weight: 16,
    clue: 'Furious quill scratching, red wax seals, and heavy armored footsteps.',
    req: () => true,
    run: () => setEventUI('The Paperwork Blockade', 'Chain 2 • Bureaucracy', 'A Bureaucratic Scribe and a Pipe-Sentry demand Form 42-B before you may pass.',
      [
        { text: '👁 [WIS 3+] Cite Sub-Clause 9 (Lead + Unlocks Filing Sluice)', fn: () => statCheck('wis', 3, () => { state.flags.filed_42b = true; gainXP(35); awardNextLead(); presentPathways('Stamped in awe! They point you toward the Filing Sluice.'); }, () => startCombat('clerk_blockade')) },
        { text: '💬 [CHA 4+] Bluff lunch delivery (Unlocks Filing Sluice)', fn: () => statCheck('cha', 4, () => { state.flags.filed_42b = true; gainXP(30); presentPathways('Waved past with a sluice key.'); }, () => startCombat('clerk_blockade')) },
        { text: '⚔ Flip the desk & fight!', fn: () => { state.flags.filed_42b = true; startCombat('clerk_blockade'); } },
        ...(state.hero.classId === 'rogue' ? [{ text: '🗝 [Rogue] Swipe the Sluice Key while the Scribe stamps (+35 XP)', fn: () => statCheck('dex', 3, () => { state.flags.filed_42b = true; state.scraps += 10; AudioEngine.sfx.coin(); gainXP(35); presentPathways('Swiped the Sluice Key and 10 Scraps without a word!'); }, () => startCombat('clerk_blockade')) }] : []),
        ...(state.hero.classId === 'bard' ? [{ text: '🎭 [Bard] Perform an improvised municipal audit chant (Lead + Sluice Key)', fn: () => statCheck('cha', 3, () => { state.flags.filed_42b = true; AudioEngine.sfx.frog(); gainXP(35); awardNextLead(); presentPathways('The Scribe applauds in triplicate and hands over the Sluice Key!'); }, () => startCombat('clerk_blockade')) }] : [])
      ])
  },
  {
    id: 'filing_sluice', secrecy: 5, insightNote: 'Ancient vault archive holding a Lead and the Ring of the Bureaucratic Martyr.', title: 'The Forgotten Filing Sluice', cat: 'salvage', cue: 'seals', weight: 24,
    linkedTo: 'The Paperwork Blockade',
    clue: 'A vaulted iron cabinet half-submerged in glowing blue runoff, sealed with wax.',
    req: () => !!state.flags.filed_42b && !state.flags.sluice_done,
    run: () => setEventUI('The Forgotten Filing Sluice', 'Chain 2 Finale', 'Your stamped Form 42-B unlocks a centuries-old municipal archive sluice.',
      [
        { text: '🔍 Search the archive (Lead + Ring of Bureaucratic Martyr!)', fn: () => { state.flags.sluice_done = true; state.inventory.push('martyr_ring'); gainXP(40); awardNextLead(); presentPathways('Recovered a Lead & Ring of the Bureaucratic Martyr!'); } }
      ], 'The Paperwork Blockade')
  },
  // CHAIN 3: The Confused Confessional -> Shrine of Saint Soggy -> The Soot-Stained Reliquary
  {
    id: 'meet_gregory', secrecy: 3, insightNote: 'Debate theology or share moss to bond with Brother Gregory.', title: 'The Confused Confessional', cat: 'mystery', cue: 'candles', weight: 15,
    clue: 'Earnest, confused chanting echoing from an overturned barrel.',
    req: () => !state.companions.gregory.bonded || !state.companions.gregory.romanced,
    run: () => {
      const g = state.companions.gregory;
      if (!g.bonded) {
        setEventUI('The Confused Confessional', `Bond: ${g.bond}/2`, 'A tattered monk peers out. "Is this moss a blessing or a test?"',
          [
            { text: '👁 [WIS 3+] Theological debate (+1 Bond)', fn: () => statCheck('wis', 3, () => { state.flags.met_gregory = true; bondComp('gregory', 1); gainXP(25); presentPathways(g.bonded ? 'Gregory is BONDED!' : 'Gregory scribbles notes (+1 Bond).'); }, () => presentPathways('Lost in turnip theology.')) },
            { text: '🌿 Share 1 Blue Moss (+1 Bond)', disabled: state.mossBag.blue < 1, fn: () => { state.mossBag.blue--; state.flags.met_gregory = true; bondComp('gregory', 1); gainXP(20); presentPathways(g.bonded ? 'Gregory is BONDED!' : 'Gregory thanks you (+1 Bond).'); } },
            { text: 'Leave him', fn: () => presentPathways('He waves benedictions.') }
          ]);
      } else {
        setEventUI('Gregory\'s Tea Time', 'Bonded', 'Gregory brews lukewarm moss-water in a tin cup.',
          [{ text: '♥ Toast to surviving the chute', fn: () => { g.romanced = true; unlockAch('heartbreaker'); healHero(6, 6); presentPathways(`Gregory: ${COMPANIONS.gregory.romanceLine}`); } }]);
      }
    }
  },
  {
    id: 'shrine', secrecy: 3, insightNote: 'Recharges Refillable Vials automatically; meditating reveals the Reliquary.', title: 'Shrine of Saint Soggy', cat: 'safe', cue: 'candles', weight: 15,
    linkedTo: 'The Confused Confessional',
    clue: 'A faint chime of damp brass bells and the smell of wet candle wax.',
    req: () => true,
    run: () => {
      state.vialCharges.holy_grease = 1;
      const linked = state.flags.met_gregory ? 'The Confused Confessional' : null;
      setEventUI('Shrine of Saint Soggy', 'Landmark Shrine', 'A mossy statue of a weeping medieval plumber. Your Refillable Vials are recharged!',
        [
          { text: '👁 [WIS 3+] Meditate (+6 MN, +25 XP, Unlocks Reliquary)', fn: () => statCheck('wis', 3, () => { state.flags.reliquary_unlocked = true; healHero(0, 6); gainXP(25); presentPathways('A hidden chant points to the Soot-Stained Reliquary!'); }, () => presentPathways('A cold drop lands in your ear.')) },
          { text: '🍀 [LUCK 3+] Toss a Scrap into the Basin', fn: () => statCheck('luck', 3, () => { healHero(10, 10); gainXP(30); presentPathways('The statue winks! (+10 HP/MN)'); }, () => { state.hero.mn = Math.max(0, state.hero.mn - 4); presentPathways('Foul air (-4 MN).'); }) },
          { text: 'Move on', fn: () => presentPathways('You leave Saint Soggy behind.') }
        ], linked);
    }
  },
  {
    id: 'reliquary', secrecy: 5, insightNote: 'Reliquary Zealot guarding the rare Soot-Stained Relic Censer.', title: 'The Soot-Stained Reliquary', cat: 'combat', cue: 'candles', weight: 24,
    linkedTo: 'Shrine of Saint Soggy',
    clue: 'Heavy incense smoke and rhythmic chanting behind a charred iron grille.',
    req: () => !!state.flags.reliquary_unlocked && !state.flags.reliquary_done,
    run: () => setEventUI('The Soot-Stained Reliquary', 'Chain 3 Mini-Boss', 'A Reliquary Zealot guards the Soot-Stained Relic Censer!',
      [
        { text: '⚔ Challenge the Zealot! (Guaranteed Relic Censer)', fn: () => { state.flags.reliquary_done = true; startCombat('reliquary_boss'); } },
        { text: 'Retreat', fn: () => presentPathways('You back away from the incense.') }
      ], 'Shrine of Saint Soggy')
  },
  // CORE EXPLORATION & MOSS EVENTS
  {
    id: 'blue_alcove', secrecy: 2, insightNote: 'Rich wall-moss harvest with low risk.', title: 'Blue Moss Alcove', cat: 'salvage', cue: 'moss', weight: 15,
    clue: 'A cold draft, wet stone, and a weirdly sweet bioluminescent blue glow.',
    req: () => true,
    run: () => {
      const m = state.hero.raceId === 'dwarf' ? 2 : 1;
      setEventUI('Blue Moss Alcove', 'Resource Room', `Glowing Blue Wall-Moss and oily Sludge-Coat Moss cling to the masonry.${m > 1 ? ' (Dwarf 2x!)' : ''}`,
        [
          { text: `🌿 Harvest Blue Moss (+${2*m} Blue, +15 XP)`, fn: () => { AudioEngine.sfx.moss(); state.mossBag.blue += 2*m; gainXP(15); presentPathways(`Harvested ${2*m} Blue Moss.`); } },
          { text: `💪 [STR 3+] Pry Sludge-Coat (+${m} Sludge, +25 XP)`, fn: () => statCheck('str', 3, () => { state.mossBag.sludge += m; gainXP(25); presentPathways(`Harvested ${m} Sludge-Coat Moss.`); }, () => { damageHero(3); presentPathways('Scraped knuckles (-3 HP).'); }) },
          { text: '👁 [WIS 4+] Log Sludge-Coat (+20 XP)', fn: () => statCheck('wis', 4, () => { discoverMoss('sludge'); gainXP(20); presentPathways('Logged Sludge-Coat Moss.'); }, () => presentPathways('Just looks like wet fuzz.')) }
        ]);
    }
  },
  {
    id: 'weeping_sump', secrecy: 3, insightNote: 'Rare Neon & Gorge-Spore mosses plus a hidden drain Lead.', title: 'The Weeping Drain-Sump', cat: 'salvage', cue: 'moss', weight: 14,
    clue: 'A low violet hum vibrating through the floor and the smell of boiled gravy.',
    req: () => true,
    run: () => {
      const m = state.hero.raceId === 'dwarf' ? 2 : 1;
      setEventUI('The Weeping Drain-Sump', 'Risky Moss Room', 'Amber Gorge-Spore and humming Weeping Neon Moss grow above a churning sump.',
        [
          { text: `⚡ [DEX 3+] Snatch Weeping Neon (+${m} Neon, +30 XP)`, fn: () => statCheck('dex', 3, () => { state.mossBag.neon += m; gainXP(30); presentPathways(`Plucked ${m} Weeping Neon Moss.`); }, () => { damageHero(4); presentPathways('Slipped (-4 HP).'); }) },
          { text: `🍀 [LUCK 3+] Grab Gorge-Spore & check drain`, fn: () => statCheck('luck', 3, () => { state.mossBag.gorge += m; gainXP(30); awardNextLead(); presentPathways(`Got ${m} Gorge-Spore & a Lead!`); }, () => { state.mossBag.gorge += m; presentPathways(`Got ${m} Gorge-Spore.`); }) },
          { text: '👁 [WIS 4+] Catalog both mosses (+20 XP)', fn: () => statCheck('wis', 4, () => { discoverMoss('gorge'); discoverMoss('neon'); gainXP(20); presentPathways('Logged both mosses.'); }, () => presentPathways('Mild headache.')) }
        ]);
    }
  },
  {
    id: 'ogre_toll', secrecy: 2, insightNote: 'Frontline Ogre + Backline Sniper Rat; bluffable with CHA.', title: 'The Soup-Spoon Toll', cat: 'combat', cue: 'pipes', weight: 15,
    clue: 'Heavy metallic clanking, greasy stew smell, and a rat reloading in the shadows.',
    req: () => true,
    run: () => setEventUI('The Soup-Spoon Toll', 'Multi-Enemy Dilemma', 'A Soup-Spoon Ogre blocks the valve while a Sewer Sniper Rat perches behind him.',
      [
        { text: '⚔ Fight the Ogre & Sniper Rat!', fn: () => startCombat('ogre_toll') },
        { text: '💬 [CHA 4+] Bluff as Royal Soup Inspector (+35 XP)', fn: () => statCheck('cha', 4, () => { gainXP(35); presentPathways('They panic about health codes and let you pass!'); }, () => startCombat('ogre_toll')) },
        { text: '🪙 Pay 8 Scraps', disabled: state.scraps < 8, fn: () => { state.scraps -= 8; presentPathways('Paid the toll.'); } },
        ...(state.hero.classId === 'rogue' ? [{ text: '🥧 [Rogue] Pickpocket the Ogre\'s coin pouch & slip past (+14 Scraps, +30 XP)', fn: () => statCheck('dex', 3, () => { state.scraps += 14; AudioEngine.sfx.coin(); gainXP(30); presentPathways('Lifted 14 Scraps right off his apron!'); }, () => startCombat('ogre_toll')) }] : []),
        ...(state.hero.classId === 'bard' ? [{ text: '🐸 [Bard] Croak a tragic ballad about cold soup (+35 XP & Free Pass)', fn: () => statCheck('cha', 3, () => { AudioEngine.sfx.frog(); gainXP(35); presentPathways('The Ogre wipes a tear and waves you through!'); }, () => startCombat('ogre_toll')) }] : [])
      ])
  },
  {
    id: 'crawler_ambush', secrecy: 3, insightNote: 'Frontline Armored Crawler + Backline Spore-Spitter.', title: 'Lumpy Pipe-Crawler Nest', cat: 'combat', cue: 'claws', weight: 14,
    clue: 'Wet squelching overhead, dark claw marks, and violet spores drifting down.',
    req: () => true,
    run: () => setEventUI('Lumpy Pipe-Crawler Nest', 'Multi-Enemy Ambush', 'An Armored Crawler drops in front while a Spore-Spitter lurks in the backline!',
      [
        { text: '⚔ Stand and fight!', fn: () => startCombat('crawler_ambush') },
        { text: '⚡ [DEX 4+] Roll past the ambush (+30 XP)', fn: () => statCheck('dex', 4, () => { gainXP(30); presentPathways('Vaulted past cleanly!'); }, () => { damageHero(3); startCombat('crawler_ambush'); }) }
      ])
  },
  {
    id: 'pantry_valve', secrecy: 4, insightNote: 'Multi-stat kitchen chute stuffed with armor, light blades, and a Lead.', title: 'Locked Royal Pantry Valve', cat: 'salvage', cue: 'pipes', weight: 15,
    clue: 'A heavy brass wheel-lock bolted into the wall, smelling of stale bread.',
    req: () => true,
    run: () => setEventUI('Locked Royal Pantry Valve', 'Multi-Stat Salvage', 'An old palace kitchen service chute.',
      [
        { text: '💪 [STR 4+] Wrench wheel (Soup Pot + Hardtack)', fn: () => statCheck('str', 4, () => { state.inventory.push('stale_hardtack', 'soup_pot'); gainXP(30); presentPathways('Found Soup Pot & Hardtack!'); }, () => { damageHero(3); presentPathways('Bruised shoulder (-3 HP).'); }) },
        { text: '⚡ [DEX 4+] Pick lock (Pastry Knife + Lead)', fn: () => statCheck('dex', 4, () => { state.inventory.push('pastry_knife', 'rusted_shiv'); gainXP(35); awardNextLead(); presentPathways('Found Pastry Knife, Shiv & a Lead!'); }, () => presentPathways('Pick slipped.')) },
        { text: '🍀 [LUCK 3+] Kick side pipe (Boots + Breeches + Scraps)', fn: () => statCheck('luck', 3, () => { state.scraps += 18; state.inventory.push('squeaky_boots', 'rat_leggings'); gainXP(25); presentPathways('Found 18 Scraps, Squeaky Boots & Tunnel-Runner Breeches!'); }, () => { damageHero(3); presentPathways('Cold gravy (-3 HP).'); }) },
        { text: 'Leave it', fn: () => presentPathways('Moved on.') }
      ])
  },
  {
    id: 'auditor_boss', secrecy: 5, insightNote: 'Chapter I Boss (Cunning 6) paired with a Pipe-Sentry frontline.', title: 'The Drainage Auditor', cat: 'combat', cue: 'seals', weight: 60,
    clue: 'Ancient geometric basalt arches humming with cosmic stillness and ozone.',
    req: () => state.leads >= 5,
    run: () => setEventUI('Chamber of The Drainage Auditor', 'Chapter I Boss', 'A towering blindfolded Auditor raises a brass ledger-staff and giant red Stamp behind a Pipe-Sentry: "YOUR MOSS TAXES ARE OVERDUE."',
      [
        { text: '⚔ Confront The Drainage Auditor!', fn: () => startCombat('auditor_boss') },
        { text: 'Retreat to prepare', fn: () => presentPathways('You step back from the basalt arch.') }
      ])
  }
];

function buyItem(id, cost) { if (state.scraps < cost) { showToast('Not enough Scraps!'); return; } AudioEngine.sfx.equip(); state.scraps -= cost; state.inventory.push(id); showToast(`Bought ${ITEMS[id].name}!`); updateHUD(); }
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
  state.inSanctuary = false;
  // Suppress last 3 visited events so rooms never repeat back-to-back
  let pool = EVENTS.filter(e => e.req() && !state.recentEvents.includes(e.id));
  if (pool.length === 0) pool = EVENTS.filter(e => e.req());

  // Dynamic 1, 2, or 3 pathways (Boss at 5 leads can appear as a dramatic 1-path Vault Gate, or 2-3 paths normally)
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
  state.currentPathways = picked;
  renderVisualIntersection(picked);

  const arr = picked.length === 1 ? ['▲'] : (picked.length === 2 ? ['◄', '►'] : ['◄', '▲', '►']);
  const catNames = { combat: 'Danger', salvage: 'Salvage', safe: 'Sanctuary', mystery: 'Mystery' };

  const choices = picked.map((ev, i) => {
    const intel = getRoomIntel(ev);
    const showInsight = intel.tier >= 3;
    const showExact = intel.tier >= 2;
    const showCat = intel.tier >= 1;
    const badge = showCat
      ? `<span class="cat-tag cat-${ev.cat}">${showInsight ? '★ ' : ''}${showExact ? ev.title : catNames[ev.cat]}</span>`
      : '';
    let hint = '';
    if (showInsight && ev.insightNote) hint = `★ WIS Insight (+10 XP): ${ev.insightNote}`;
    else if (state.hero.raceId === 'elf' && ev.cat === 'combat') hint = 'Elf Perception: Danger ahead.';
    else if (state.activeCompanion === 'ted' && ev.cat === 'combat') hint = 'Ted: "Smells like a fight, boss."';
    else if (state.activeCompanion === 'gregory' && (ev.id === 'shrine' || ev.id === 'paperwork')) hint = 'Gregory: "Sacred or bureaucratic aura."';
    return { text: `[${arr[i]}] "${ev.clue}"`, badge, hint, fn: () => pickPathway(i) };
  });
  setEventUI('Choose Your Pathway', 'Click an Archway or Path', intro, choices);
}

window.pickPathway = (idx) => {
  const ev = state.currentPathways[idx]; if (!ev) return;
  AudioEngine.sfx.click(); hideTT();
  if (state.slowHunger > 0) state.slowHunger--; else state.satiety = Math.max(0, state.satiety - 1);
  if (state.trueSight > 0) state.trueSight--;
  if (state.satiety <= 0) { triggerStrike('STARVATION! 0 Satiety.'); return; }
  state.recentEvents.push(ev.id); if (state.recentEvents.length > 3) state.recentEvents.shift();
  state.eventVisits[ev.id] = (state.eventVisits[ev.id] || 0) + 1;
  renderVisualIntersection([]);
  updateHUD();
  const intel = getRoomIntel(ev);
  if (intel.tier >= 3 && ev.id !== 'sanctuary') { gainXP(10); showToast('★ WIS Insight Bonus: +10 XP!'); }
  ev.run();
};

