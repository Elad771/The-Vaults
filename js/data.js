/* ============================================================================
   4. GAME DATA: CLASSES, RACES, ITEMS, COMPANIONS, FORMATIONS
   ============================================================================ */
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
    starterWeapon: 'iron_censer', starterOffhand: null,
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
    starterWeapon: 'iron_censer', starterOffhand: null,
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

const ITEMS = {
  chipped_sword: {
    id: 'chipped_sword', name: 'Chipped Guard Sword', slot: 'mainHand', icon: 'sword', rarity: 'common', price: 15,
    req: { level: 1, str: 3 }, scaleStat: 'str', baseDmg: 6, anim: 'slash',
    card: { id: 'heavy_slash', name: 'Heavy Slash', ap: 2, scope: 'FRONT', bar: 'melee', icon: 'sword', pills: ['⚔ 6+STR', 'FRONT'], desc: 'MELEE (Frontline): 6+STR dmg. Knight Affinity: +2 vs Challenged.' },
    desc: 'Dented blade from Lady Margaret\'s Guard.'
  },
  iron_censer: {
    id: 'iron_censer', name: 'Iron Incense Censer', slot: 'mainHand', icon: 'censer', rarity: 'common', price: 15,
    req: { level: 1, wis: 3 }, scaleStat: 'wis', baseDmg: 4, anim: 'shockwave',
    card: { id: 'censer_swing', name: 'Censer Wave', ap: 1, scope: 'ANY', drain: 4, bar: 'aoe', icon: 'censer', pills: ['⚔ 4+WIS', '💧 -4', 'ANY'], desc: 'RANGED RELIC (Any target): 4+WIS dmg & -4 Enemy Manergy.' },
    desc: 'Swings sacred smoke across the room.'
  },
  bent_ladle: {
    id: 'bent_ladle', name: 'Bent Iron Ladle', slot: 'mainHand', icon: 'ladle', rarity: 'common', price: 28,
    req: { level: 1, str: 4, luck: 2 }, scaleStat: 'str', baseDmg: 8, anim: 'slam',
    card: { id: 'ladle_slam', name: 'Ladle Cleave', ap: 2, scope: 'ALL', drain: 2, bar: 'aoe', icon: 'ladle', pills: ['⚔ 7+STR', 'ALL'], desc: 'AOE SWEEP (Hits ALL): 7+STR dmg & -2 Enemy Manergy.' },
    desc: 'Giant two-handed soup ladle pried from an ogre.'
  },
  pastry_knife: {
    id: 'pastry_knife', name: 'Serrated Pastry Knife', slot: 'mainHand', icon: 'knife', rarity: 'uncommon', price: 32,
    req: { level: 2, dex: 3, luck: 2 }, scaleStat: 'dex', baseDmg: 6, anim: 'slash',
    card: { id: 'crust_cutter', name: 'Crust-Cutter', ap: 1, scope: 'FRONT', bleed: 2, bar: 'melee', icon: 'knife', pills: ['⚔ 6+DEX', '🩸 Bleed', 'FRONT'], desc: 'MELEE (Frontline): 6+DEX dmg + Bleed (2T).' },
    desc: 'Cuts strudel crust and Vault guards equally well.'
  },
  relic_censer: {
    id: 'relic_censer', name: 'Soot-Stained Relic Censer', slot: 'mainHand', icon: 'censer', rarity: 'rare', price: 65,
    req: { level: 2, wis: 4, str: 3 }, scaleStat: 'wis', baseDmg: 7, anim: 'shockwave',
    card: { id: 'smoldering_toll', name: 'Smoldering Toll', ap: 2, scope: 'ALL', drain: 6, bar: 'aoe', icon: 'wave', pills: ['⚔ 7+WIS', '💧 -6', 'ALL'], desc: 'AOE RELIC (Hits ALL): 7+WIS dmg & -6 Enemy Manergy!' },
    desc: 'RARE SYNERGY: Sacred soot clings to every swing.'
  },
  tin_lid: { id: 'tin_lid', name: 'Tin Pot Lid', slot: 'offHand', icon: 'shield', rarity: 'common', price: 14, bonuses: { def: 2, guardBonus: 2 }, desc: '+2 Def, +2 extra Block on Guard Anchor.' },
  soup_pot: { id: 'soup_pot', name: 'Dented Soup Pot', slot: 'head', icon: 'helm', rarity: 'common', price: 18, bonuses: { def: 2, cha: -1 }, desc: '+2 Def, -1 CHA.' },
  bakers_apron: { id: 'bakers_apron', name: 'Stolen Baker\'s Apron', slot: 'body', icon: 'armor', rarity: 'common', price: 22, bonuses: { def: 1, dex: 1 }, desc: '+1 Def, +1 DEX.' },
  patchwork_mail: { id: 'patchwork_mail', name: 'Patchwork Mail', slot: 'body', icon: 'armor', rarity: 'uncommon', price: 36, req: { str: 3 }, bonuses: { def: 4 }, desc: '+4 Def.' },
  damp_greaves: { id: 'damp_greaves', name: 'Damp Guard Greaves', slot: 'pants', icon: 'pants', rarity: 'common', price: 20, bonuses: { def: 2 }, desc: '+2 Def.' },
  squeaky_boots: { id: 'squeaky_boots', name: 'Squeaky Leather Boots', slot: 'boots', icon: 'boots', rarity: 'common', price: 18, bonuses: { dex: 1, def: 1 }, desc: '+1 DEX, +1 Def.' },
  swallowed_ring: { id: 'swallowed_ring', name: 'Swallowed Brass Ring', slot: 'ring1', icon: 'ring', rarity: 'uncommon', price: 30, bonuses: { luck: 1, cha: 1 }, desc: '+1 LUCK, +1 CHA.' },
  martyr_ring: { id: 'martyr_ring', name: 'Ring of the Bureaucratic Martyr', slot: 'ring2', icon: 'ring', rarity: 'rare', price: 60, bonuses: { wis: 1 }, synergy: 'martyr_ring', desc: 'RARE: +1 WIS. Demoralizing an enemy grants +1 AP & draws 1 card!' },
  clerk_amulet: { id: 'clerk_amulet', name: 'Amulet of Form 42-B', slot: 'amulet', icon: 'amulet', rarity: 'uncommon', price: 35, bonuses: { wis: 1, def: 1 }, desc: '+1 WIS, +1 Def.' },
  holy_grease: { id: 'holy_grease', name: 'Vial of Holy Grease', slot: 'belt', icon: 'vial', rarity: 'uncommon', price: 26, refillable: true, ap: 1, desc: 'Refillable Vial (1 AP): +8 HP & +6 Manergy. Breaks Exhaustion! Recharge at Shrine.' },
  stale_hardtack: { id: 'stale_hardtack', name: 'Stale Hardtack', slot: 'consumable', icon: 'food', rarity: 'common', price: 10, ap: 1, desc: 'One-shot (1 AP): +8 HP & +2 Satiety.' },
  pocket_sand: { id: 'pocket_sand', name: 'Vault Pocket Sand', slot: 'consumable', icon: 'sand', rarity: 'common', price: 12, ap: 1, desc: 'One-shot (1 AP, ANY): 4 dmg, -5 Enemy Manergy & BLIND (2T).' },
  rusted_shiv: { id: 'rusted_shiv', name: 'Thrown Rusted Shiv', slot: 'consumable', icon: 'knife', rarity: 'common', price: 12, ap: 1, desc: 'One-shot RANGED (1 AP, ANY): 8 dmg & BLEED (2T).' },
  ted_barrel: { id: 'ted_barrel', name: 'Ted\'s Sawed-Off Brass Barrel', slot: 'compGear', forComp: 'ted', icon: 'gun', rarity: 'rare', price: 55, desc: 'COMPANION RARE: Upgrades Ted\'s Gunshot to AOE Brass Scattershot!' }
};

const COMPANIONS = {
  ted: {
    id: 'ted', name: 'Ted', title: 'Gun-Toting Sewer Rat',
    perk: 'Sniffs out armed ambushes on mystery pathways.',
    card: { id: 'ted_shot', name: 'Ted\'s Gunshot', ap: 1, scope: 'ANY', bar: 'ranged', icon: 'gun', anim: 'projectile', pills: ['⚔ 1d6+4', '💧 -3', 'ANY'], desc: 'RANGED (Any): 1d6+4 dmg & -3 Enemy Manergy.' },
    upgradedCard: { id: 'ted_shot_up', name: 'Brass Scattershot', ap: 1, scope: 'ALL', bar: 'aoe', icon: 'gun', anim: 'projectile', pills: ['⚔ 2d6+2', '💧 -4', 'ALL'], desc: 'AOE RANGED (All): 2d6+2 dmg & -4 Enemy Manergy!' },
    romanceLine: `"I don't do feelings, boss. ...Though if we survive the Auditor, I'd split a warm strudel with you."`
  },
  gregory: {
    id: 'gregory', name: 'Brother Gregory', title: 'The Confused Martyr',
    perk: 'Senses Shrines and bureaucratic traps on pathways.',
    card: { id: 'martyr_burden', name: 'Martyr\'s Burden', ap: 1, scope: 'SELF', bar: 'defense', icon: 'heal', pills: ['🛡 +8 Blk', '💧 +6 MN'], desc: 'Gain 8 Block & +6 Manergy (breaks Exhaustion!).' },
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
  ogre_toll: { title: 'The Soup-Spoon Toll', xp: 58, scraps: 18, drop: 'bent_ladle', units: ['ogre', 'sniper'] },
  crawler_ambush: { title: 'Lumpy Pipe-Crawler Nest', xp: 54, scraps: 15, drop: 'swallowed_ring', units: ['crawler', 'spitter'] },
  clerk_blockade: { title: 'Bureaucratic Enforcement', xp: 62, scraps: 20, drop: 'clerk_amulet', units: ['brute', 'clerk'] },
  heist_guards: { title: 'Contraband Pipe Heist', xp: 75, scraps: 25, drop: 'ted_barrel', units: ['brute', 'sniper'] },
  reliquary_boss: { title: 'The Soot-Stained Reliquary', xp: 85, scraps: 28, drop: 'relic_censer', units: ['zealot', 'spitter'] },
  auditor_boss: { title: 'The Drainage Auditor', isBoss: true, xp: 150, scraps: 60, drop: 'relic_censer', units: ['brute', 'auditor'] }
};

const ACH_DEF = [
  { id: 'ch1_clear', name: 'Audited & Approved', desc: 'Defeat The Drainage Auditor and clear Chapter I.' },
  { id: 'ironman_clear', name: 'Still Standing', desc: 'Clear Chapter I in Hardcore or No Appeals mode.' },
  { id: 'moss_guide', name: 'Culinary Visionary', desc: 'Discover all 4 Chapter I moss varieties.' },
  { id: 'heartbreaker', name: 'Vault Heartbreaker', desc: 'Share a deadpan romantic moment with a companion.' },
  { id: 'full_cabinet', name: 'Full Filing Cabinet', desc: 'Bond with both Ted and Brother Gregory.' }
];

