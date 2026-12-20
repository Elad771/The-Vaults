/* ============================================================================
   4. GAME DATA: CLASSES, RACES, BARE SLOTS, GEAR-DRIVEN ITEMS, COMPANIONS
   ============================================================================ */
const DECK_SLOTS = ['mainHand', 'offHand', 'head', 'body', 'pants', 'boots'];
const JEWELRY_SLOTS = ['ring1', 'ring2', 'amulet'];
const SLOT_LABELS = {
  mainHand: 'Main Hand', offHand: 'Off-Hand', head: 'Head', body: 'Body',
  pants: 'Pants', boots: 'Boots', ring1: 'Ring 1', ring2: 'Ring 2',
  amulet: 'Amulet', belt: 'Belt', compGear: 'Companion', consumable: 'Consumable'
};

// Identical weak baseline cards for empty weapon/armor slots (replaced 1-for-1 when gear is equipped)
const BARE_SLOT_CARDS = {
  mainHand: [
    { id: 'bare_knuckles', name: 'Bare Knuckles', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'sword', anim: 'slash', dmg: 3, scale: 'str', pills: ['⚔ 3+STR', 'FRONT'], desc: 'BARE MAIN: 3+STR melee dmg.' },
    { id: 'bare_swat', name: 'Desperate Swat', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'sword', anim: 'slash', dmg: 3, scale: 'dex', pills: ['⚔ 3+DEX', 'FRONT'], desc: 'BARE MAIN: 3+DEX melee dmg.' }
  ],
  offHand: [
    { id: 'bare_shove', name: 'Off-Hand Shove', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'shield', anim: 'slam', dmg: 2, scale: 'str', drain: 2, pills: ['⚔ 2+STR', '💧 -2', 'FRONT'], desc: 'BARE OFF-HAND: 2+STR dmg & -2 Enemy MN.' },
    { id: 'bare_breath', name: 'Catch Breath', ap: 1, scope: 'SELF', bar: 'defense', icon: 'mana', gainMn: 4, mnScale: 'wis', pills: ['💧 +4+WIS', 'SELF'], desc: 'BARE OFF-HAND: +4+WIS Manergy (breaks Exhaustion!).' }
  ],
  head: [
    { id: 'bare_squint', name: 'Squint Ahead', ap: 1, scope: 'SELF', bar: 'defense', icon: 'mana', gainMn: 3, draw: 1, pills: ['💧 +3 MN', '🃏 +1', 'SELF'], desc: 'BARE HEAD: +3 Manergy & draw 1 card.' }
  ],
  body: [
    { id: 'bare_hunch', name: 'Hunch Down', ap: 1, scope: 'SELF', bar: 'defense', icon: 'shield', block: 4, pills: ['🛡 +4 Blk', 'SELF'], desc: 'BARE BODY: Gain 4 Block.' }
  ],
  pants: [
    { id: 'bare_footwork', name: 'Scrappy Footwork', ap: 1, scope: 'SELF', bar: 'defense', icon: 'boots', block: 3, nextDmg: 2, pills: ['🛡 +3 Blk', '⚔ +2 Next'], desc: 'BARE PANTS: Gain 3 Block & +2 dmg on next attack.' }
  ],
  boots: [
    { id: 'bare_stumble', name: 'Bare Stumble', ap: 1, scope: 'SELF', bar: 'defense', icon: 'boots', block: 2, gainMn: 3, pills: ['🛡 +2 Blk', '💧 +3 MN'], desc: 'BARE BOOTS: Gain 2 Block & +3 Manergy.' }
  ]
};

const CLASSES = {
  knight: {
    id: 'knight', name: 'Knight',
    perks: ['+2 STR, -1 WIS', 'Signature: Challenge', 'Passive: Code of Honor'],
    abilityList: [
      { name: '⚔ Challenge', desc: 'Mark an enemy for the whole fight so your hits deal bonus Strength damage.' },
      { name: '🛡 Code of Honor', desc: 'Strangers trust you faster (+1 initial Bond) and you loot fallen foes normally.' }
    ],
    mods: { str: 2, wis: -1 }, hpPerLvl: 9, mnPerLvl: 6,
    anchor: { id: 'challenge', name: 'Challenge', ap: 1, mn: 8, cd: 2, desc: 'Mark target all fight: +floor(STR/2) bonus damage on hits.' },
    starterWeapon: 'chipped_sword', starterOffhand: 'tin_lid',
    trialLine: `"You're still sulking over Lady Margaret? You're ruining the vibe of my roast duck. Guards, drop this depressed tin can down the chute!"`,
    monologue: `You sit up in a damp bed of glowing blue fuzz, your armor clanking indignantly. Lady Margaret deserved better than this—and frankly, so did your spine. Somewhere down the pipe, something scrapes metal against stone.`
  },
  true_priest: {
    id: 'true_priest', name: 'True Priest',
    perks: ['+2 WIS, -1 DEX', 'Signature: Heal', 'Passive: Bury the Fallen'],
    abilityList: [
      { name: '✚ Heal', desc: 'Channel calm faith to restore Health scaling with your Wisdom.' },
      { name: '✝ Bury the Fallen', desc: 'Forgo looting corpses to bury them, refilling Manergy and gaining bonus XP.' }
    ],
    mods: { wis: 2, dex: -1 }, hpPerLvl: 6, mnPerLvl: 9,
    anchor: { id: 'heal', name: 'Heal', ap: 1, mn: 8, cd: 2, desc: 'Restores WIS × 1d3 HP.' },
    starterWeapon: 'iron_censer', starterOffhand: 'tattered_hymnal',
    trialLine: `"You marched into my dining hall with a forty-page handout about 'helping the poor' while I was chewing. Read the room, pal. Vaults."`,
    monologue: `You brush glowing blue moss from your robe and take a steady breath. It's dark down here, and smells faintly of boiled turnips, yet you're alive. If the Monarch threw the forgotten down here, then this is where your ministry begins.`
  },
  anti_priest: {
    id: 'anti_priest', name: 'Anti-Priest',
    perks: ['+2 WIS, -1 DEX', 'Signature: Torture', 'Passive: Sacred Pyre'],
    abilityList: [
      { name: '🔥 Torture', desc: 'Strike any enemy with Wisdom-scaled pain and drain their Manergy.' },
      { name: '☠ Sacred Pyre', desc: 'Forgo looting corpses to burn them, refilling Health and gaining bonus XP.' }
    ],
    mods: { wis: 2, dex: -1 }, hpPerLvl: 6, mnPerLvl: 9,
    anchor: { id: 'torture', name: 'Torture', ap: 1, mn: 8, cd: 2, desc: 'Deals WIS × 1d3 damage (ANY target) & drains 5 Enemy Manergy.' },
    starterWeapon: 'iron_censer', starterOffhand: 'tattered_hymnal',
    trialLine: `"You want MORE royal gold for your creepy church? You smell like incense and bad decisions. Go preach to the mold."`,
    monologue: `You rise from the blue moss, incense still clinging to your sleeves. The Monarch thinks this pit is a punishment—foolish man. Everything down here clearly needs auditing, repentance, and a brisk application of sacred fire.`
  }
};

const RACES = {
  human: { id: 'human', name: 'Human', mods: {}, perks: ['+1 to chosen stat', '+30% Moss healing', '1 free check reroll / Sanctuary'], kicker: `"And you look aggressively average. I won't even remember sentencing you by dessert."` },
  dwarf: { id: 'dwarf', name: 'Dwarf', mods: { str: 1, wis: 1, cha: -1 }, perks: ['+1 STR, +1 WIS, -1 CHA', '15% flat damage reduction', '2x Moss harvest, -10% Dodge'], kicker: `"Stop staring at my floorboards like you're calculating how to tunnel under my cheese room."` },
  elf: { id: 'elf', name: 'Elf', mods: { dex: 1, cha: 1 }, perks: ['+1 DEX, +1 CHA, -15% Max HP', '+15% Crit Chance', 'Senses ambush pathways'], kicker: `"Plus you just squinted at my soup like it offended your ancestors. Push him."` },
  orc: { id: 'orc', name: 'Orc', mods: { str: 1 }, perks: ['+1 STR, +20% Max HP', 'Below 35% HP: Surge (+6 MN, +30% dmg)', 'Unlocks Intimidation'], kicker: `"Mostly, you're too tall and standing way too close to my snack table. Out."` }
};

const MOSSES = {
  blue: { id: 'blue', name: 'Blue Wall-Moss', color: '#38bdf8', unknown: 'Glowing damp fuzz.', known: '+2 Satiety, +4 HP, +4 Manergy. Safe staple.', satiety: 2, hp: 4, mn: 4 },
  sludge: { id: 'sludge', name: 'Sludge-Coat Moss', color: '#45b572', unknown: 'Thick oily pipe moss.', known: '+2 Satiety, pauses hunger for 3 rooms.', satiety: 2, hp: 2, mn: 0, slowHunger: 3 },
  gorge: { id: 'gorge', name: 'Gorge-Spore Moss', color: '#df8538', unknown: 'Swollen amber moss.', known: 'Full 10/10 Satiety, costs 20% Max HP.', satiety: 10, hpPctCost: 0.2, mn: 0 },
  neon: { id: 'neon', name: 'Weeping Neon Moss', color: '#a774e8', unknown: 'Humming violet-cyan moss.', known: '+3 Satiety, +10 MN, True Sight (3 rooms), Hallucinating.', satiety: 3, hp: 0, mn: 10, trueSight: 3, hallucinate: 2 }
};

/* Strict Slot-to-Role Gear Rules:
   - Main Hand (1H): 2 cards + secondary stats (Crit/Dodge/Def/etc.)
   - Off-Hand:       2 cards + secondary stats
   - Two-Handed:     3 stronger cards (replaces BOTH Main Hand + Off-Hand!)
   - Head/Body/Pants/Boots: 1 card each + secondary stats
   - Ring1/Ring2/Amulet: 0 cards — ONLY slots granting Main Stat bonuses (+STR/DEX/WIS/CHA/LUCK)
*/
const ITEMS = {
  // === MAIN HAND (1-HANDED: 2 CARDS EACH) ===
  chipped_sword: {
    id: 'chipped_sword', name: 'Chipped Guard Sword', slot: 'mainHand', icon: 'sword', rarity: 'common', price: 15,
    req: { level: 1, str: 3 }, scaleStat: 'str', bonuses: { crit: 5 },
    cards: [
      { id: 'heavy_slash', name: 'Heavy Slash', ap: 2, scope: 'FRONT', bar: 'melee', icon: 'sword', anim: 'slash', dmg: 7, scale: 'str', challengedBonus: 3, pills: ['⚔ 7+STR', 'FRONT'], desc: 'MELEE (Front): 7+STR dmg (+3 vs Challenged).' },
      { id: 'pommel_jab', name: 'Pommel Jab', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'sword', anim: 'slam', dmg: 4, scale: 'str', drain: 3, pills: ['⚔ 4+STR', '💧 -3', 'FRONT'], desc: 'MELEE (Front): 4+STR dmg & -3 Enemy Manergy.' }
    ],
    desc: '+5% Crit. Dented blade from Lady Margaret\'s Guard.'
  },
  iron_censer: {
    id: 'iron_censer', name: 'Iron Incense Censer', slot: 'mainHand', icon: 'censer', rarity: 'common', price: 15,
    req: { level: 1, wis: 3 }, scaleStat: 'wis', bonuses: { crit: 5 },
    cards: [
      { id: 'censer_wave', name: 'Censer Wave', ap: 1, scope: 'ANY', bar: 'aoe', icon: 'censer', anim: 'shockwave', dmg: 4, scale: 'wis', drain: 4, pills: ['⚔ 4+WIS', '💧 -4', 'ANY'], desc: 'RANGED RELIC (Any): 4+WIS dmg & -4 Enemy Manergy.' },
      { id: 'incense_swirl', name: 'Incense Swirl', ap: 1, scope: 'SELF', bar: 'defense', icon: 'mana', gainMn: 5, mnScale: 'wis', block: 3, pills: ['💧 +5+WIS', '🛡 +3'], desc: 'Restore +5+WIS Manergy & gain 3 Block.' }
    ],
    desc: '+5% Crit. Swings sacred smoke across the room.'
  },
  pastry_knife: {
    id: 'pastry_knife', name: 'Serrated Pastry Knife', slot: 'mainHand', icon: 'knife', rarity: 'uncommon', price: 32,
    req: { level: 2, dex: 3, luck: 2 }, scaleStat: 'dex', bonuses: { crit: 10, dodge: 4 },
    cards: [
      { id: 'crust_cutter', name: 'Crust-Cutter', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'knife', anim: 'slash', dmg: 6, scale: 'dex', bleed: 2, pills: ['⚔ 6+DEX', '🩸 Bleed', 'FRONT'], desc: 'MELEE (Front): 6+DEX dmg & Bleed (2T).' },
      { id: 'quick_slice', name: 'Quick Slice', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'knife', anim: 'slash', dmg: 4, scale: 'dex', draw: 1, pills: ['⚔ 4+DEX', '🃏 +1', 'FRONT'], desc: 'MELEE (Front): 4+DEX dmg & draw 1 card.' }
    ],
    desc: '+10% Crit, +4% Dodge. Cuts strudel crust and Vault guards equally well.'
  },
  relic_censer: {
    id: 'relic_censer', name: 'Soot-Stained Relic Censer', slot: 'mainHand', icon: 'censer', rarity: 'rare', price: 65,
    req: { level: 2, wis: 4, str: 3 }, scaleStat: 'wis', bonuses: { crit: 10 },
    cards: [
      { id: 'smoldering_toll', name: 'Smoldering Toll', ap: 2, scope: 'ALL', bar: 'aoe', icon: 'wave', anim: 'shockwave', dmg: 7, scale: 'wis', drain: 6, pills: ['⚔ 7+WIS', '💧 -6', 'ALL'], desc: 'AOE RELIC (All): 7+WIS dmg & -6 Enemy Manergy!' },
      { id: 'ashen_benediction', name: 'Ashen Benediction', ap: 1, scope: 'SELF', bar: 'defense', icon: 'heal', healHp: 5, healScale: 'wis', gainMn: 5, pills: ['♥ +5+WIS', '💧 +5'], desc: 'Restore 5+WIS HP & +5 Manergy.' }
    ],
    desc: 'RARE: +10% Crit. Sacred soot clings to every swing.'
  },

  // === TWO-HANDED WEAPONS (3 STRONGER CARDS — OCCUPIES MAIN + OFF-HAND) ===
  bent_ladle: {
    id: 'bent_ladle', name: 'Bent Iron Ladle', slot: 'mainHand', twoHanded: true, icon: 'ladle', rarity: 'uncommon', price: 30,
    req: { level: 1, str: 4, luck: 2 }, scaleStat: 'str', bonuses: { def: 2, crit: 6 },
    cards: [
      { id: 'ladle_cleave', name: 'Ladle Cleave', ap: 2, scope: 'ALL', bar: 'aoe', icon: 'ladle', anim: 'slam', dmg: 8, scale: 'str', drain: 3, pills: ['⚔ 8+STR', '💧 -3', 'ALL'], desc: '2H AOE (All): 8+STR dmg & -3 Enemy Manergy.' },
      { id: 'soup_scoop', name: 'Soup Scoop', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'ladle', anim: 'slam', dmg: 6, scale: 'str', block: 5, pills: ['⚔ 6+STR', '🛡 +5', 'FRONT'], desc: '2H MELEE (Front): 6+STR dmg & gain 5 Block.' },
      { id: 'heavy_stir', name: 'Heavy Stir', ap: 1, scope: 'SELF', bar: 'defense', icon: 'shield', block: 6, nextDmg: 4, pills: ['🛡 +6 Blk', '⚔ +4 Next'], desc: '2H STANCE: Gain 6 Block & +4 dmg on next attack.' }
    ],
    desc: '2-HANDED (3 Cards): +2 Def, +6% Crit. Pried from a Soup-Spoon Ogre.'
  },
  drain_halberd: {
    id: 'drain_halberd', name: 'Valve-Wrench Halberd', slot: 'mainHand', twoHanded: true, icon: 'sword', rarity: 'rare', price: 58,
    req: { level: 2, str: 4, wis: 3 }, scaleStat: 'str', bonuses: { def: 2, crit: 12 },
    cards: [
      { id: 'pressure_crush', name: 'Pressure Crush', ap: 2, scope: 'FRONT', bar: 'melee', icon: 'sword', anim: 'slam', dmg: 11, scale: 'str', drain: 5, pills: ['⚔ 11+STR', '💧 -5', 'FRONT'], desc: '2H HEAVY (Front): 11+STR dmg & -5 Enemy Manergy!' },
      { id: 'steam_vent', name: 'Steam Vent', ap: 1, scope: 'ALL', bar: 'aoe', icon: 'wave', anim: 'shockwave', dmg: 4, scale: 'wis', blind: 2, pills: ['⚔ 4+WIS', '💨 Blind', 'ALL'], desc: '2H AOE (All): 4+WIS dmg & BLIND all foes (2T).' },
      { id: 'brace_shaft', name: 'Brace Shaft', ap: 1, scope: 'SELF', bar: 'defense', icon: 'shield', block: 8, gainMn: 5, pills: ['🛡 +8 Blk', '💧 +5 MN'], desc: '2H STANCE: Gain 8 Block & +5 Manergy.' }
    ],
    desc: '2-HANDED RARE (3 Cards): +2 Def, +12% Crit. Forged from a pressurized main valve.'
  },

  // === OFF-HAND (2 CARDS EACH) ===
  tin_lid: {
    id: 'tin_lid', name: 'Tin Pot Lid', slot: 'offHand', icon: 'shield', rarity: 'common', price: 14,
    bonuses: { def: 2, guardBonus: 2 },
    cards: [
      { id: 'lid_bash', name: 'Lid Bash', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'shield', anim: 'slam', dmg: 4, scale: 'str', block: 4, pills: ['⚔ 4+STR', '🛡 +4', 'FRONT'], desc: 'OFF-HAND (Front): 4+STR dmg & gain 4 Block.' },
      { id: 'deflect_clang', name: 'Deflecting Clang', ap: 1, scope: 'SELF', bar: 'defense', icon: 'shield', block: 7, blockScale: 'str', pills: ['🛡 +7+STR/2', 'SELF'], desc: 'OFF-HAND: Gain 7+floor(STR/2) Block.' }
    ],
    desc: '+2 Def, +2 extra Block on Guard Anchor.'
  },
  tattered_hymnal: {
    id: 'tattered_hymnal', name: 'Tattered Vault Hymnal', slot: 'offHand', icon: 'heal', rarity: 'common', price: 14,
    bonuses: { def: 1, crit: 5 },
    cards: [
      { id: 'chanted_rebuke', name: 'Chanted Rebuke', ap: 1, scope: 'ANY', bar: 'aoe', icon: 'censer', anim: 'shockwave', dmg: 3, scale: 'wis', drain: 4, pills: ['⚔ 3+WIS', '💧 -4', 'ANY'], desc: 'OFF-HAND (Any): 3+WIS dmg & -4 Enemy Manergy.' },
      { id: 'soothing_verse', name: 'Soothing Verse', ap: 1, scope: 'SELF', bar: 'defense', icon: 'heal', healHp: 4, healScale: 'wis', gainMn: 4, pills: ['♥ +4+WIS', '💧 +4 MN'], desc: 'OFF-HAND: Heal 4+WIS HP & restore +4 Manergy.' }
    ],
    desc: '+1 Def, +5% Crit. Damp pages humming with solemn verses.'
  },
  parrying_cleaver: {
    id: 'parrying_cleaver', name: 'Parrying Butter-Cleaver', slot: 'offHand', icon: 'knife', rarity: 'uncommon', price: 28,
    req: { dex: 3 }, bonuses: { dodge: 6, crit: 6 },
    cards: [
      { id: 'offhand_riposte', name: 'Off-Hand Riposte', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'knife', anim: 'slash', dmg: 5, scale: 'dex', block: 4, pills: ['⚔ 5+DEX', '🛡 +4', 'FRONT'], desc: 'OFF-HAND (Front): 5+DEX dmg & gain 4 Block.' },
      { id: 'feint_slash', name: 'Feint Slash', ap: 1, scope: 'ANY', bar: 'ranged', icon: 'knife', anim: 'projectile', dmg: 4, scale: 'dex', draw: 1, pills: ['⚔ 4+DEX', '🃏 +1', 'ANY'], desc: 'OFF-HAND (Any): 4+DEX dmg & draw 1 card.' }
    ],
    desc: '+6% Dodge, +6% Crit. Balanced for quick counter-cuts.'
  },

  // === HEAD (1 CARD EACH — SECONDARY STATS ONLY) ===
  soup_pot: {
    id: 'soup_pot', name: 'Dented Soup Pot', slot: 'head', icon: 'helm', rarity: 'common', price: 18,
    bonuses: { def: 2, crit: 4 },
    cards: [
      { id: 'headbutt_clang', name: 'Headbutt Clang', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'helm', anim: 'slam', dmg: 5, scale: 'str', drain: 3, pills: ['⚔ 5+STR', '💧 -3', 'FRONT'], desc: 'HEAD (Front): 5+STR dmg & -3 Enemy Manergy.' }
    ],
    desc: '+2 Def, +4% Crit. Rings like a church bell on impact.'
  },
  fungal_hood: {
    id: 'fungal_hood', name: 'Moss-Weave Hood', slot: 'head', icon: 'helm', rarity: 'uncommon', price: 26,
    bonuses: { def: 1, dodge: 5 },
    cards: [
      { id: 'spore_focus', name: 'Spore Focus', ap: 1, scope: 'SELF', bar: 'defense', icon: 'mana', gainMn: 7, mnScale: 'wis', draw: 1, pills: ['💧 +7+WIS', '🃏 +1'], desc: 'HEAD: Restore +7+WIS Manergy & draw 1 card.' }
    ],
    desc: '+1 Def, +5% Dodge. Woven from dry bioluminescent stalks.'
  },

  // === BODY (1 CARD EACH — SECONDARY STATS ONLY) ===
  bakers_apron: {
    id: 'bakers_apron', name: 'Stolen Baker\'s Apron', slot: 'body', icon: 'armor', rarity: 'common', price: 20,
    bonuses: { def: 1, dodge: 7 },
    cards: [
      { id: 'flour_cloud', name: 'Flour Cloud', ap: 1, scope: 'ANY', bar: 'ranged', icon: 'sand', anim: 'projectile', dmg: 3, scale: 'dex', blind: 2, pills: ['⚔ 3+DEX', '💨 Blind', 'ANY'], desc: 'BODY (Any): 3+DEX dmg & BLIND target (2T).' }
    ],
    desc: '+1 Def, +7% Dodge. Still dusted with royal pastry flour.'
  },
  patchwork_mail: {
    id: 'patchwork_mail', name: 'Patchwork Mail', slot: 'body', icon: 'armor', rarity: 'uncommon', price: 32,
    req: { str: 3 }, bonuses: { def: 4 },
    cards: [
      { id: 'iron_shrug', name: 'Iron Shrug', ap: 1, scope: 'SELF', bar: 'defense', icon: 'armor', block: 9, blockScale: 'str', pills: ['🛡 +9+STR/2', 'SELF'], desc: 'BODY: Gain 9+floor(STR/2) Block.' }
    ],
    desc: '+4 Def. Riveted together from busted drainage grates.'
  },

  // === PANTS (1 CARD EACH — SECONDARY STATS ONLY) ===
  damp_greaves: {
    id: 'damp_greaves', name: 'Damp Guard Greaves', slot: 'pants', icon: 'pants', rarity: 'common', price: 20,
    bonuses: { def: 2, guardBonus: 1 },
    cards: [
      { id: 'plant_heels', name: 'Plant Heels', ap: 1, scope: 'SELF', bar: 'defense', icon: 'pants', block: 6, nextDmg: 3, pills: ['🛡 +6 Blk', '⚔ +3 Next'], desc: 'PANTS: Gain 6 Block & +3 dmg on next attack.' }
    ],
    desc: '+2 Def, +1 Guard Block. Heavy iron shinguards.'
  },
  rat_leggings: {
    id: 'rat_leggings', name: 'Tunnel-Runner Breeches', slot: 'pants', icon: 'pants', rarity: 'uncommon', price: 24,
    bonuses: { def: 1, dodge: 6 },
    cards: [
      { id: 'low_lunge', name: 'Low Lunge', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'pants', anim: 'slash', dmg: 5, scale: 'dex', dodgeBuff: 12, pills: ['⚔ 5+DEX', '💨 +12% Ddg'], desc: 'PANTS (Front): 5+DEX dmg & +12% Dodge until next turn.' }
    ],
    desc: '+1 Def, +6% Dodge. Stitched for sliding under low sluice gates.'
  },

  // === BOOTS (1 CARD EACH — SECONDARY STATS ONLY) ===
  squeaky_boots: {
    id: 'squeaky_boots', name: 'Squeaky Leather Boots', slot: 'boots', icon: 'boots', rarity: 'common', price: 18,
    bonuses: { def: 1, dodge: 6 },
    cards: [
      { id: 'quick_step', name: 'Quick-Step', ap: 1, scope: 'SELF', bar: 'defense', icon: 'boots', dodgeBuff: 18, draw: 1, pills: ['💨 +18% Ddg', '🃏 +1'], desc: 'BOOTS: +18% Dodge until next turn & draw 1 card.' }
    ],
    desc: '+1 Def, +6% Dodge. Loud, yet surprisingly nimble.'
  },
  iron_clogs: {
    id: 'iron_clogs', name: 'Plumber\'s Iron Clogs', slot: 'boots', icon: 'boots', rarity: 'uncommon', price: 26,
    req: { str: 3 }, bonuses: { def: 3 },
    cards: [
      { id: 'stomp_quake', name: 'Stomp Quake', ap: 1, scope: 'ALL', bar: 'aoe', icon: 'boots', anim: 'slam', dmg: 4, scale: 'str', drain: 2, pills: ['⚔ 4+STR', '💧 -2', 'ALL'], desc: 'BOOTS AOE (All): 4+STR dmg & -2 Enemy Manergy.' }
    ],
    desc: '+3 Def. Shakes loose rust from ceiling pipes.'
  },

  // === JEWELRY (0 CARDS — ONLY SLOTS GRANTING MAIN STAT BONUSES!) ===
  brawn_band: { id: 'brawn_band', name: 'Pipefitter\'s Iron Band', slot: 'ring1', icon: 'ring', rarity: 'common', price: 20, bonuses: { str: 1 }, desc: 'JEWELRY: +1 STR. Unlocks heavier weapons & higher STR scaling.' },
  nimble_loop: { id: 'nimble_loop', name: 'Greased Copper Loop', slot: 'ring1', icon: 'ring', rarity: 'common', price: 20, bonuses: { dex: 1 }, desc: 'JEWELRY: +1 DEX. Boosts Dodge & Finesse weapon scaling.' },
  swallowed_ring: { id: 'swallowed_ring', name: 'Swallowed Brass Ring', slot: 'ring1', icon: 'ring', rarity: 'uncommon', price: 30, bonuses: { luck: 1, cha: 1 }, desc: 'JEWELRY: +1 LUCK, +1 CHA. Improves Crits & Enemy Intent reading.' },
  martyr_ring: { id: 'martyr_ring', name: 'Ring of the Bureaucratic Martyr', slot: 'ring2', icon: 'ring', rarity: 'rare', price: 60, bonuses: { wis: 1 }, synergy: 'martyr_ring', desc: 'RARE JEWELRY: +1 WIS. Demoralizing an enemy grants +1 AP & draws 1 card!' },
  clerk_amulet: { id: 'clerk_amulet', name: 'Amulet of Form 42-B', slot: 'amulet', icon: 'amulet', rarity: 'uncommon', price: 34, bonuses: { wis: 1, cha: 1 }, desc: 'JEWELRY: +1 WIS, +1 CHA. Sharpens Pathway Foresight & Intent reading.' },
  larder_charm: { id: 'larder_charm', name: 'Royal Larder Seal-Charm', slot: 'amulet', icon: 'amulet', rarity: 'uncommon', price: 34, bonuses: { str: 1, luck: 1 }, desc: 'JEWELRY: +1 STR, +1 LUCK. Heavy pantry charm stamped with a goose.' },

  // === BELT, CONSUMABLES & COMPANION GEAR (OUTSIDE DECK) ===
  holy_grease: { id: 'holy_grease', name: 'Vial of Holy Grease', slot: 'belt', icon: 'vial', rarity: 'uncommon', price: 26, refillable: true, ap: 1, desc: 'Refillable Vial (1 AP): +8 HP & +6 Manergy. Breaks Exhaustion! Recharge at Shrine.' },
  stale_hardtack: { id: 'stale_hardtack', name: 'Stale Hardtack', slot: 'consumable', icon: 'food', rarity: 'common', price: 10, ap: 1, desc: 'One-shot (1 AP): +8 HP & +2 Satiety.' },
  pocket_sand: { id: 'pocket_sand', name: 'Vault Pocket Sand', slot: 'consumable', icon: 'sand', rarity: 'common', price: 12, ap: 1, desc: 'One-shot (1 AP, ANY): 4 dmg, -5 Enemy Manergy & BLIND (2T).' },
  rusted_shiv: { id: 'rusted_shiv', name: 'Thrown Rusted Shiv', slot: 'consumable', icon: 'knife', rarity: 'common', price: 12, ap: 1, desc: 'One-shot RANGED (1 AP, ANY): 8 dmg & BLEED (2T).' },
  ted_barrel: { id: 'ted_barrel', name: 'Ted\'s Sawed-Off Brass Barrel', slot: 'compGear', forComp: 'ted', icon: 'gun', rarity: 'rare', price: 55, desc: 'COMPANION RARE: Upgrades Ted\'s Gunshot to AOE Brass Scattershot!' }
};

const CH1_LOOT_POOL = ['soup_pot', 'fungal_hood', 'bakers_apron', 'damp_greaves', 'rat_leggings', 'squeaky_boots', 'iron_clogs', 'parrying_cleaver', 'brawn_band', 'nimble_loop', 'larder_charm'];

const COMPANIONS = {
  ted: {
    id: 'ted', name: 'Ted', title: 'Gun-Toting Sewer Rat',
    perk: 'Sniffs out armed ambushes on mystery pathways.',
    card: { id: 'ted_shot', name: 'Ted\'s Gunshot', ap: 1, scope: 'ANY', bar: 'ranged', icon: 'gun', anim: 'projectile', dice: { count: 1, sides: 6, flat: 4 }, drain: 3, pills: ['⚔ 1d6+4', '💧 -3', 'ANY'], desc: 'RANGED (Any): 1d6+4 dmg & -3 Enemy Manergy.' },
    upgradedCard: { id: 'ted_shot_up', name: 'Brass Scattershot', ap: 1, scope: 'ALL', bar: 'aoe', icon: 'gun', anim: 'projectile', dice: { count: 2, sides: 6, flat: 2 }, drain: 4, pills: ['⚔ 2d6+2', '💧 -4', 'ALL'], desc: 'AOE RANGED (All): 2d6+2 dmg & -4 Enemy Manergy!' },
    romanceLine: `"I don't do feelings, boss. ...Though if we survive the Auditor, I'd split a warm strudel with you."`
  },
  gregory: {
    id: 'gregory', name: 'Brother Gregory', title: 'The Confused Martyr',
    perk: 'Senses Shrines and bureaucratic traps on pathways.',
    card: { id: 'martyr_burden', name: 'Martyr\'s Burden', ap: 1, scope: 'SELF', bar: 'defense', icon: 'heal', block: 8, gainMn: 6, pills: ['🛡 +8 Blk', '💧 +6 MN'], desc: 'Gain 8 Block & +6 Manergy (breaks Exhaustion!).' },
    romanceLine: `"I took a vow of celibacy, yet sharing glowing blue moss with you feels suspiciously like a miracle."`
  }
};

// Enemy Templates with Named Moves for CHA-Tiered "Read the Room" Intents
const ENEMY_TEMPLATES = {
  ogre: { name: 'Soup-Spoon Ogre', sprite: 'ogre', maxHp: 30, maxMn: 12, dmg: 8, specDmg: 13, role: 'front', basicMove: 'Ladle Swipe', specMove: 'Ladle Slam' },
  brute: { name: 'Pipe-Sentry', sprite: 'brute', maxHp: 26, maxMn: 10, dmg: 7, specDmg: 11, role: 'front', basicMove: 'Pipe Bash', specMove: 'Shield Ram' },
  crawler: { name: 'Armored Crawler', sprite: 'crawler', maxHp: 24, maxMn: 10, dmg: 7, specDmg: 11, role: 'front', basicMove: 'Chitin Bite', specMove: 'Shell Rush' },
  spitter: { name: 'Spore-Spitter', sprite: 'spitter', maxHp: 18, maxMn: 12, dmg: 6, specDmg: 9, drainAtk: 4, role: 'back', basicMove: 'Spore Glob', specMove: 'Mind Haze' },
  sniper: { name: 'Sewer Sniper Rat', sprite: 'sniper', maxHp: 16, maxMn: 10, dmg: 7, specDmg: 12, role: 'back', basicMove: 'Snap Shot', specMove: 'Kneecapper' },
  clerk: { name: 'Bureaucratic Scribe', sprite: 'clerk', maxHp: 20, maxMn: 14, dmg: 5, specDmg: 9, drainAtk: 5, role: 'back', basicMove: 'Quill Jab', specMove: 'Late Fee' },
  zealot: { name: 'Reliquary Zealot', sprite: 'zealot', maxHp: 34, maxMn: 14, dmg: 8, specDmg: 13, drainAtk: 4, role: 'front', basicMove: 'Censer Strike', specMove: 'Ashen Rebuke' },
  auditor: { name: 'The Drainage Auditor', sprite: 'auditor', isBoss: true, maxHp: 60, maxMn: 22, dmg: 9, specDmg: 15, drainAtk: 6, role: 'back', basicMove: 'Citation Stamp', specMove: 'Soul Tariff' }
};

const ENCOUNTERS = {
  ogre_toll: { title: 'The Soup-Spoon Toll', xp: 58, scraps: 18, drop: 'bent_ladle', altDrops: ['iron_clogs', 'larder_charm'], units: ['ogre', 'sniper'] },
  crawler_ambush: { title: 'Lumpy Pipe-Crawler Nest', xp: 54, scraps: 15, drop: 'swallowed_ring', altDrops: ['rat_leggings', 'fungal_hood'], units: ['crawler', 'spitter'] },
  clerk_blockade: { title: 'Bureaucratic Enforcement', xp: 62, scraps: 20, drop: 'clerk_amulet', altDrops: ['damp_greaves', 'brawn_band'], units: ['brute', 'clerk'] },
  heist_guards: { title: 'Contraband Pipe Heist', xp: 75, scraps: 25, drop: 'ted_barrel', altDrops: ['parrying_cleaver'], units: ['brute', 'sniper'] },
  reliquary_boss: { title: 'The Soot-Stained Reliquary', xp: 85, scraps: 28, drop: 'relic_censer', altDrops: ['drain_halberd'], units: ['zealot', 'spitter'] },
  auditor_boss: { title: 'The Drainage Auditor', isBoss: true, xp: 150, scraps: 60, drop: 'drain_halberd', altDrops: ['relic_censer'], units: ['brute', 'auditor'] }
};

const ACH_DEF = [
  { id: 'ch1_clear', name: 'Audited & Approved', desc: 'Defeat The Drainage Auditor and clear Chapter I.' },
  { id: 'ironman_clear', name: 'Still Standing', desc: 'Clear Chapter I in Hardcore or No Appeals mode.' },
  { id: 'moss_guide', name: 'Culinary Visionary', desc: 'Discover all 4 Chapter I moss varieties.' },
  { id: 'heartbreaker', name: 'Vault Heartbreaker', desc: 'Share a deadpan romantic moment with a companion.' },
  { id: 'full_cabinet', name: 'Full Filing Cabinet', desc: 'Bond with both Ted and Brother Gregory.' }
];
