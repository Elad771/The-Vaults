/* ============================================================================
   4. GAME DATA: 4 CLASSES, RACES, BARE SLOTS, LIGHT/2H GEAR, CUNNING ENEMIES
   ============================================================================ */
const DECK_SLOTS = ['mainHand', 'offHand', 'head', 'body', 'pants', 'boots'];
const JEWELRY_SLOTS = ['ring1', 'ring2', 'amulet'];
const SLOT_LABELS = {
  mainHand: 'Main Hand', offHand: 'Off-Hand', head: 'Head', body: 'Body',
  pants: 'Pants', boots: 'Boots', ring: 'Ring', ring1: 'Ring 1', ring2: 'Ring 2',
  amulet: 'Amulet', belt: 'Belt', compGear: 'Companion', consumable: 'Consumable'
};

const DIFFICULTY_CONFIG = {
  standard: {
    id: 'standard', label: 'Easy', maxStrikes: 3, baseMaxSat: 11,
    dcBump: 0, highDcBump: 0, strainMult: 2, lvlHealPct: 0.60,
    campCureCount: 99, campHealMult: 1.0, enemyDmgBonus: 0, vendorMult: 1.0, trapSecBump: 0
  },
  hardcore: {
    id: 'hardcore', label: 'Normal', maxStrikes: 2, baseMaxSat: 9,
    dcBump: 0, highDcBump: 1, strainMult: 3, lvlHealPct: 0.40,
    campCureCount: 1, campHealMult: 1.0, enemyDmgBonus: 1, vendorMult: 1.1, trapSecBump: 1
  },
  ironman: {
    id: 'ironman', label: 'Hard', maxStrikes: 1, baseMaxSat: 7,
    dcBump: 1, highDcBump: 2, strainMult: 4, lvlHealPct: 0.25,
    campCureCount: 0, campHealMult: 0.75, enemyDmgBonus: 2, vendorMult: 1.2, trapSecBump: 2
  }
};

const CH1_DISTRICTS = {
  sluices: {
    id: 'sluices', name: 'The Kitchen Sluices', shortName: 'Kitchen Sluices',
    sanctuaryId: 'sanctuary', accent: '#e0a84b', bgFill: '#14110e', wallLine: '#2b221a', floorFill: '#1c1813',
    dmgMult: 1.0,
    combatRuleTitle: '🛢 Grease & Contraband',
    combatRuleDesc: 'Signature tiles: Grease Slick & Warm Seep (+3 HP). Victories pay +3 bonus Sluice Scraps!',
    desc: 'Survival & contraband rim: Exiles\' Camp, Rocco, Rat Market, Ogre Toll & Barnaby\'s Secret Lift.'
  },
  cellblocks: {
    id: 'cellblocks', name: 'The Old Cellblocks', shortName: 'Old Cellblocks',
    sanctuaryId: 'guardroom', accent: '#94a3b8', bgFill: '#0e131b', wallLine: '#1d2838', floorFill: '#151e2b',
    dmgMult: 1.1,
    combatRuleTitle: '🛡 Iron Discipline',
    combatRuleDesc: 'Signature tiles: Spiked Grates & High Ground. Foes start every battle with +4 Opening Block!',
    desc: 'Iron & heavy armor wing: Royal Jailer, Sealed Vault, Raw Iron seams & Hidden Guardroom.'
  },
  crypts: {
    id: 'crypts', name: 'The Sunken Crypts', shortName: 'Sunken Crypts',
    sanctuaryId: 'shrine', accent: '#38bdf8', bgFill: '#0c121e', wallLine: '#16273d', floorFill: '#111d2e',
    dmgMult: 1.2,
    combatRuleTitle: '💧 The 4/4 Hum',
    combatRuleDesc: 'Signature tiles: Glowing Moss (+3 MN) & Low Ground. Foes pulse +2 MN on Turn 2 & hit harder!',
    desc: 'High-risk ancient wing: Brother Gregory, Weeping Shrine, rare moss & Sun-Brass veins.'
  }
};

const CH2_DISTRICTS = {
  square: {
    id: 'square', chapter: 2, name: 'The Sunken Square', shortName: 'Sunken Square',
    sanctuaryId: 'ch2_square_hub', accent: '#e0a84b', bgFill: '#12151f', wallLine: '#2c2938', floorFill: '#1a1c26',
    dmgMult: 1.25,
    combatRuleTitle: '⚙ Ancient Brass Echo',
    combatRuleDesc: 'Signature tiles: Brass Vent (+2 MN & +3 Blk) & High Ground. Foes hit 1.25× harder!',
    desc: 'Buried pre-Empire plaza: Gort\'s Forge, Marrow the Moss-Witch, Magister Pindle & Church Harvesters.'
  },
  foundry: {
    id: 'foundry', chapter: 2, name: 'The Brass Foundry', shortName: 'Brass Foundry',
    sanctuaryId: 'ch2_foundry_nook', accent: '#f97316', bgFill: '#1a110d', wallLine: '#382218', floorFill: '#241712',
    dmgMult: 1.32,
    combatRuleTitle: '🔥 Forge Heat',
    combatRuleDesc: 'Signature tiles: Scorched Grate (4 Burn if ending turn there) & Spiked Grates. Foes start +5 Opening Block!',
    desc: 'Smoldering bronze halls: Clockwork Sweepers, Singing Stone veins & the Grand Aqueduct Lift.'
  }
};

function getDistrictMap(ch = null) {
  const c = ch || (typeof state !== 'undefined' && state?.chapter) || 1;
  return c >= 2 ? CH2_DISTRICTS : CH1_DISTRICTS;
}

function getDistrictById(id) {
  return CH1_DISTRICTS[id] || CH2_DISTRICTS[id] || null;
}

const TERRAIN_TYPES = {
  grease: {
    id: 'grease', name: 'Grease Slick', icon: '🛢', short: 'GREASE', elev: 0, color: '#e0a84b',
    png: 'assets/art/tiles/grease.webp',
    desc: 'Slippery! Moving or being pushed here slides you +1 extra tile in the same direction (max 1 slide/action — can trigger Wall Slams & Bonks!).'
  },
  spikes: {
    id: 'spikes', name: 'Spiked Grate', icon: '▲', short: 'SPIKES', elev: 0, color: '#dc4c4c',
    png: 'assets/art/tiles/spikes.webp',
    desc: 'Hazard! Deals 4 PIERCING damage (ignores Block) whenever any unit enters or lands on this tile.'
  },
  moss_mn: {
    id: 'moss_mn', name: 'Glowing Moss', icon: '🌿', short: '+3 MN', elev: 0, color: '#38bdf8',
    png: 'assets/art/tiles/moss_mn.webp',
    desc: 'Contested Regen: Whoever stands here at the start of their turn restores +3 Manergy!'
  },
  vent_hp: {
    id: 'vent_hp', name: 'Warm Seep', icon: '♨', short: '+3 HP', elev: 0, color: '#45b572',
    png: 'assets/art/tiles/vent_hp.webp',
    desc: 'Contested Regen: Whoever stands here at the start of their turn restores +3 HP!'
  },
  high_ground: {
    id: 'high_ground', name: 'High Ground', icon: '⬆', short: 'HIGH', elev: 1, color: '#fde047',
    png: 'assets/art/tiles/high_ground.webp',
    desc: 'Raised Plinth (+1 Elev): Attacking lower foes grants +2 dmg & +1 max range on ranged attacks (auto-Crits foes in Low Ground!).'
  },
  low_ground: {
    id: 'low_ground', name: 'Low Ground', icon: '⬇', short: 'LOW', elev: -1, color: '#a774e8',
    png: 'assets/art/tiles/low_ground.webp',
    desc: 'Sunken Grate (-1 Elev): Takes +2 bonus dmg from higher tiles & shooting uphill loses -1 max range (min 1).'
  },
  brass_vent: {
    id: 'brass_vent', name: 'Brass Vent', icon: '⚙', short: '+2MN/+3B', elev: 0, color: '#e0a84b',
    png: 'assets/art/tiles/brass_vent.webp',
    desc: 'Resonant Brass Grate: Starting your turn here restores +2 Manergy & grants +3 Block!'
  },
  scorched: {
    id: 'scorched', name: 'Scorched Grate', icon: '🔥', short: 'BURN 4', elev: 0, color: '#f97316',
    png: 'assets/art/tiles/scorched.webp',
    desc: 'Superheated Bronze: Any unit ENDING its turn on this tile takes 4 Piercing burn damage (ignores Block)!'
  }
};

const DISTRICT_TERRAIN_POOLS = {
  sluices: ['grease', 'vent_hp'],
  cellblocks: ['spikes', 'high_ground'],
  crypts: ['moss_mn', 'low_ground'],
  square: ['brass_vent', 'high_ground'],
  foundry: ['scorched', 'spikes']
};

const MILESTONE_PERKS = {
  3: [
    { id: 'momentum_stride', name: '🦶 Momentum Stride', desc: 'Your first manual Step or Vault-Swap in every combat costs 0 AP!' },
    { id: 'deep_reserves', name: '💧 Deep Reserves', desc: 'Permanently gain +4 Max Manergy & start every combat with +4 Opening Block!' }
  ],
  5: [
    { id: 'impact_master', name: '💥 Impact Master', desc: 'Collision Bonks, Wall Slams & shoving enemies onto Spikes deal +3 extra damage!' },
    { id: 'quiet_resolve', name: '🕊 Quiet Resolve', desc: 'Sparing an enemy restores +4 HP & +4 MN, and Manergy Overflow Shatter deals +3 bonus damage!' }
  ]
};

// Baseline cards for empty weapon/armor slots (replaced 1-for-1 when gear is equipped)
const BARE_SLOT_CARDS = {
  mainHand: [
    { id: 'bare_knuckles', name: 'Bare Knuckles', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'sword', anim: 'slash', dmg: 3, scale: 'str', pills: ['⚔ 3+STR'], desc: 'Deal 3+STR dmg.' },
    { id: 'bare_swat', name: 'Desperate Swat', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'sword', anim: 'slash', dmg: 3, scale: 'dex', pills: ['⚔ 3+DEX'], desc: 'Deal 3+DEX dmg.' }
  ],
  offHand: [
    { id: 'bare_shove', name: 'Off-Hand Shove', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'shield', anim: 'slam', dmg: 2, scale: 'str', drain: 2, pills: ['⚔ 2+STR', '💧 -2'], desc: 'Deal 2+STR dmg & drain 2 Manergy.' },
    { id: 'bare_breath', name: 'Catch Breath', ap: 1, scope: 'SELF', bar: 'defense', icon: 'mana', gainMn: 4, mnScale: 'wis', pills: ['💧 +4+WIS'], desc: 'Restore +4+WIS Manergy (breaks Exhaustion!).' }
  ],
  head: [
    { id: 'bare_squint', name: 'Squint Ahead', ap: 1, scope: 'SELF', bar: 'defense', icon: 'mana', gainMn: 3, draw: 1, pills: ['💧 +3 MN', '🃏 +1'], desc: 'Restore +3 Manergy & draw 1 card.' }
  ],
  body: [
    { id: 'bare_hunch', name: 'Hunch Down', ap: 1, scope: 'SELF', bar: 'defense', icon: 'shield', block: 4, pills: ['🛡 +4 Blk'], desc: 'Gain 4 Block.' }
  ],
  pants: [
    { id: 'bare_footwork', name: 'Scrappy Footwork', ap: 1, scope: 'SELF', bar: 'defense', icon: 'boots', block: 3, nextDmg: 2, pills: ['🛡 +3 Blk', '⚔ +2 Next'], desc: 'Gain 3 Block & +2 dmg on next attack.' }
  ],
  boots: [
    { id: 'quick_step_bare', name: 'Quick Step', ap: 0, scope: 'SELF', bar: 'defense', icon: 'boots', moveChoice: true, pills: ['👣 0 AP', '◄► Move 1'], desc: 'Move 1 tile Left or Right (can Vault-Swap an adjacent enemy for free!).' }
  ]
};

const CLASSES = {
  knight: {
    id: 'knight', name: 'Knight',
    perks: ['+2 STR, -1 WIS', 'Signature: Challenge', 'Passive: Code of Honor'],
    abilityList: [
      { name: '⚔ Challenge', desc: 'Mark one foe all fight so every hit deals bonus Strength damage.' },
      { name: '🛡 Code of Honor', desc: 'Exiles and companions trust you faster (+1 starting Bond).' }
    ],
    mods: { str: 2, wis: -1 }, hpPerLvl: 9, mnPerLvl: 6,
    anchor: { id: 'challenge', name: 'Challenge', ap: 1, mn: 8, cd: 2, desc: 'Mark target all fight: +floor(STR/2) bonus damage on hits.' },
    starterWeapon: 'chipped_sword', starterOffhand: 'tin_lid',
    trialLine: `"You're still sulking over Lady Margaret? You're ruining the vibe of my roast duck. Guards, drop this depressed tin can down the chute!"`,
    monologue: `You sit up in a damp bed of glowing blue fuzz, your armor clanking indignantly. Lady Margaret deserved better than this—and frankly, so did your spine. Somewhere deeper in the dark hall, something scrapes metal against stone.`
  },
  true_priest: {
    id: 'true_priest', name: 'True Priest',
    perks: ['+2 WIS, -1 DEX', 'Signature: Heal', 'Passive: Mercy\'s Grace (Spare Bonus)'],
    abilityList: [
      { name: '✚ Heal', desc: 'Restore Health scaling with your Wisdom.' },
      { name: '🕊 Mercy\'s Grace', desc: 'Sparing demoralized foes restores HP & Manergy and grants bonus XP & Scraps.' }
    ],
    mods: { wis: 2, dex: -1 }, hpPerLvl: 6, mnPerLvl: 9,
    anchor: { id: 'heal', name: 'Heal', ap: 1, mn: 8, cd: 2, desc: 'Restores WIS × 2 + 2 HP (deterministic).' },
    starterWeapon: 'iron_censer', starterOffhand: 'tattered_hymnal',
    trialLine: `"You marched into my dining hall with a forty-page handout about 'helping the poor' while I was chewing. Read the room, pal. Vaults."`,
    monologue: `You brush glowing blue moss from your robe and take a steady breath. It's dark down here, and smells faintly of boiled turnips, yet you're alive. If the Monarch threw the forgotten down here, then this is where your ministry begins.`
  },
  anti_priest: {
    id: 'anti_priest', name: 'Anti-Priest',
    perks: ['+2 WIS, -1 DEX', 'Signature: Torture', 'Passive: Zealot\'s Torment (Shatter Bonus)'],
    abilityList: [
      { name: '🔥 Torture', desc: 'Strike any foe with Wisdom damage and drain their Manergy.' },
      { name: '💥 Zealot\'s Torment', desc: 'Shattering foes past 0 Manergy heals you and grants bonus XP & Scraps.' }
    ],
    mods: { wis: 2, dex: -1 }, hpPerLvl: 6, mnPerLvl: 9,
    anchor: { id: 'torture', name: 'Torture', ap: 1, mn: 8, cd: 2, desc: 'Deals WIS × 2 + 1 dmg (ANY target) & drains 5 Enemy Manergy.' },
    starterWeapon: 'iron_censer', starterOffhand: 'tattered_hymnal',
    trialLine: `"You want MORE royal gold for your creepy church? You smell like incense and bad decisions. Go preach to the mold."`,
    monologue: `You rise from the blue moss, incense still clinging to your sleeves. The Monarch thinks this pit is a punishment—foolish man. Everything down here clearly needs judgment, repentance, and a brisk application of sacred fire.`
  },
  rogue: {
    id: 'rogue', name: 'Rogue',
    perks: ['+2 DEX, -1 STR • Dual Light Blades', 'Signature: Slice of Pie', 'Passive: Slippery Fingers (Start +1 Sidestep, +25% Scraps)'],
    abilityList: [
      { name: '🥧 Slice of Pie', desc: 'Strike any foe for Dexterity Bleed damage and pickpocket 5 Scraps.' },
      { name: '💨 Slippery Fingers', desc: 'Start fights with +1 Sidestep, loot +25% Scraps, and unlock stealth shortcuts.' }
    ],
    mods: { dex: 2, str: -1 }, hpPerLvl: 7, mnPerLvl: 7,
    anchor: { id: 'slice_of_pie', name: 'Slice of Pie', ap: 1, mn: 6, cd: 2, desc: 'Deals DEX × 1d3 dmg (ANY target), Bleed (2T) & steals 5 Scraps!' },
    starterWeapon: 'pie_shiv', starterOffhand: 'stolen_fork',
    trialLine: `"You broke into my own royal kitchens?! You had a pastry knife in one hand and a warm strudel in the other! Guards—drop this hungry burglar straight into the Vaults!"`,
    monologue: `You roll smoothly off a cushion of glowing blue moss, checking your pockets by habit. Still have the pastry shiv, the silver fork, and zero regrets—that gooseberry crust was worth every bruise. Now to see what isn't bolted down.`
  },
  bard: {
    id: 'bard', name: 'Bard',
    perks: ['+2 CHA, -1 STR • Frog-Acoustic Mastery', 'Signature: Sound of Frogs', 'Passive: Face Reader (+2 CHA Intent Read, +10% Discount)'],
    abilityList: [
      { name: '🐸 Sound of Frogs', desc: 'Drain Manergy from all foes (shattering past 0) and weaken their attacks.' },
      { name: '🎭 Face Reader', desc: 'Read enemy intents earlier (+2 Charisma) and earn 10% shop discounts.' }
    ],
    mods: { cha: 2, str: -1 }, hpPerLvl: 7, mnPerLvl: 8,
    anchor: { id: 'sound_of_frogs', name: 'Sound of Frogs', ap: 1, mn: 7, cd: 2, desc: 'ALL foes: drains 4+floor(CHA/2) MN (excess below 0 deals direct Shatter dmg!) & Rattles (-20% dmg, 2T).' },
    starterWeapon: 'cracked_lute', starterOffhand: 'pipe_kazoo',
    trialLine: `"You barged into my Royal Hall during dinner to perform a 'symphony of dying frogs'?! My roast duck practically flew off the plate! Guards—drop this noisy lunatic down the chute!"`,
    monologue: `You sit up, pluck a damp string on your cracked lute, and listen to the cavern carry the chord for six full seconds. Terrible accommodations, magnificent acoustics. Maybe the crowd down here will actually appreciate art.`
  }
};

const RACES = {
  human: { id: 'human', name: 'Human', mods: {}, perks: ['+1 to chosen stat', '+30% Moss healing', 'Grit: Pass 1 check up to 1 pt short / Sanctuary'], kicker: `"And you look aggressively average. I won't even remember sentencing you by dessert."` },
  dwarf: { id: 'dwarf', name: 'Dwarf', mods: { str: 1, wis: 1, cha: -1 }, perks: ['+1 STR, +1 WIS, -1 CHA', '15% flat damage reduction', '2x Moss harvest & +1 Raw Iron mining'], kicker: `"Stop staring at my floorboards like you're calculating how to tunnel under my cheese room."` },
  elf: { id: 'elf', name: 'Elf', mods: { dex: 1, cha: 1 }, perks: ['+1 DEX, +1 CHA, -15% Max HP', 'Earned Spatial Crits deal 1.75x dmg (vs 1.5x)', 'Senses ambush pathways'], kicker: `"Plus you just squinted at my soup like it offended your ancestors. Push him."` },
  orc: { id: 'orc', name: 'Orc', mods: { str: 1 }, perks: ['+1 STR, +20% Max HP', 'Below 35% HP: Surge (+6 MN, +30% dmg)', 'Unlocks Intimidation'], kicker: `"Mostly, you're too tall and standing way too close to my snack table. Out."` }
};

const MOSSES = {
  blue: { id: 'blue', name: 'Blue Wall-Moss', rarity: 1, color: '#38bdf8', unknown: 'Glowing damp blue fuzz.', known: '+2 Satiety, +4 HP, +4 Manergy. Safe staple.', satiety: 2, hp: 4, mn: 4 },
  sludge: { id: 'sludge', name: 'Sludge-Coat Moss', rarity: 3, color: '#45b572', unknown: 'Thick oily moss clinging to stone. (Eating unidentified causes Oily Gut!)', known: '+2 Satiety, +2 HP, pauses hunger for 3 rooms.', satiety: 2, hp: 2, mn: 0, slowHunger: 3, blindAffliction: 'oil_gut', blindMnCost: 3 },
  gorge: { id: 'gorge', name: 'Gorge-Spore Moss', rarity: 4, color: '#df8538', unknown: 'Swollen amber bulb smelling strangely rich. (Eating unidentified causes Bloated!)', known: 'Full 10/10 Satiety, costs 20% Max HP.', satiety: 10, hpPctCost: 0.2, mn: 0, blindAffliction: 'bloated', blindExtraHpPct: 0.1 },
  neon: { id: 'neon', name: 'Weeping Neon Moss', rarity: 4, color: '#a774e8', unknown: 'Humming violet tendrils with a sharp incense smell. (Eating unidentified causes Spore-Daze!)', known: '+3 Satiety, +10 MN, True Sight (3 rooms), Hallucinating.', satiety: 3, hp: 0, mn: 10, trueSight: 3, hallucinate: 2, blindAffliction: 'spore_daze', blindHpCost: 4 },
  rot: { id: 'rot', name: 'Blister-Cap Moss', rarity: 3, color: '#a3e635', toxic: true, unknown: 'Pale yellow-green moss with glossy wet caps.', known: 'TOXIC! Eating raw deals -6 HP & Spore-Sick (3 rooms). Keep for Ch. II brewing or sell.', satiety: 0, hp: 0, mn: 0, rawHpCost: 6, alwaysAffliction: 'spore_sick', blindHpCost: 2 }
};

// Persistent Punishing Afflictions (from failed Traps or eating raw/unidentified Moss)
const AFFLICTIONS = {
  bleeding_ankle: { id: 'bleeding_ankle', name: 'Torn Ankle', icon: '🩸', rooms: 3, walkDmg: 2, incomingDmg: 1, desc: 'Lose 2 HP per corridor walked & +1 incoming combat damage.' },
  scalded: { id: 'scalded', name: 'Scalded', icon: '🔥', rooms: 3, dmgPen: 2, incomingDmg: 2, desc: '-2 attack damage & +2 incoming damage in combat.' },
  grease_soaked: { id: 'grease_soaked', name: 'Grease-Soaked', icon: '🛢', rooms: 3, blockPen: 2, desc: 'Slick armor: -2 Block gained from Guard and cards.' },
  ringing_ears: { id: 'ringing_ears', name: 'Ringing Ears', icon: '🔔', rooms: 3, sensePen: 2, combatStartMnLoss: 4, desc: '-2 effective WIS & CHA for rooms/intents & start fights -4 MN.' },
  oil_gut: { id: 'oil_gut', name: 'Oily Gut', icon: '🤢', rooms: 2, blockPen: 1, dmgPen: 1, desc: 'Ate unprepared oily moss: -1 dmg & -1 Block on cards.' },
  bloated: { id: 'bloated', name: 'Bloated', icon: '🪨', rooms: 2, incomingDmg: 2, desc: 'Ate raw Gorge-Spore blind: sluggish movement (+2 incoming damage).' },
  spore_daze: { id: 'spore_daze', name: 'Spore-Dazed', icon: '🌀', rooms: 2, turn1ApLoss: 1, desc: 'Overwhelmed by raw Neon spores: -1 AP on Turn 1 of combat.' },
  spore_sick: { id: 'spore_sick', name: 'Spore-Sick', icon: '☠', rooms: 3, dmgPen: 2, turnHpLoss: 2, desc: 'Poisoned by Blister-Cap Moss: -2 dmg & lose 2 HP each combat turn!' }
};

// Physical Trap Hazards (scaled against Relative WIS vs Trap Secrecy)
const TRAPS = {
  rust_snare: {
    id: 'rust_snare', name: 'Rusted Rat-Catcher Snare', secrecy: 3, kind: 'snare', failAffliction: 'bleeding_ankle',
    spotHint: 'Jagged iron jaws half-buried under damp blue moss.',
    caughtText: 'CLANG! A rusted iron rat-catcher snaps shut around your boot, pinning you to the wet cobblestones!',
    disarmStat: 'dex', disarmDc: 3, disarmReward: { scraps: 10, item: 'rusted_shiv', xp: 20 },
    escapes: [
      { stat: 'str', dc: 3, label: '💪 [STR 3+] Pry the iron jaws open', ok: 'You wrench the rusted spring apart cleanly!', failDmg: 5, failMsg: 'The jaws bite deeper as you tear free (-5 HP).' },
      { stat: 'dex', dc: 3, label: '⚡ [DEX 3+] Pick the release latch', ok: 'Click! You unhook the latch and pocket a rusted shiv.', okItem: 'rusted_shiv', failDmg: 4, failMsg: 'Your fingers slip on the wet spring (-4 HP).' }
    ],
    forceDmg: 5, forceSat: 1, forceMsg: 'You yank your boot free, bruising your ankle (-5 HP, -1 Satiety).'
  },
  steam_vent: {
    id: 'steam_vent', name: 'Scalding Kitchen Vent', secrecy: 4, kind: 'steam', failAffliction: 'scalded',
    spotHint: 'A hairline crack in an overhead brass pipe hissing dangerously.',
    caughtText: 'HISS! A pressurized kitchen pipe bursts across the corridor, pinning you behind scalding gravy-steam!',
    disarmStat: 'wis', disarmDc: 3, disarmReward: { scraps: 12, xp: 22 },
    escapes: [
      { stat: 'dex', dc: 3, label: '⚡ [DEX 3+] Dive under the scalding jet', ok: 'You slide cleanly beneath the steam plume!', failDmg: 6, failMsg: 'Hot vapor singes your shoulder (-6 HP).' },
      { stat: 'wis', dc: 3, label: '👁 [WIS 3+] Crank the relief valve shut', ok: 'You vent the pressure safely and spot 10 loose Scraps!', okScraps: 10, failDmg: 4, failMsg: 'Wrong turn—a quick burst scalds your hand (-4 HP).' }
    ],
    forceDmg: 6, forceSat: 0, forceMsg: 'You shield your face and sprint straight through the scalding mist (-6 HP).'
  },
  grease_grate: {
    id: 'grease_grate', name: 'Greased Floor Grate', secrecy: 3, kind: 'grate', failAffliction: 'grease_soaked',
    spotHint: 'Loose floor grate coated in glistening palace duck fat.',
    caughtText: 'WHOOSH! The greased iron floor grate swings open beneath your feet—you grab the slick rim just above a runoff drop!',
    disarmStat: 'str', disarmDc: 3, disarmReward: { scraps: 14, xp: 20 },
    escapes: [
      { stat: 'str', dc: 3, label: '💪 [STR 3+] Haul yourself back onto dry stone', ok: 'You heave yourself up with zero scrapes!', failDmg: 4, failScraps: 6, failMsg: 'You slip halfway before climbing out (-4 HP, dropped 6 Scraps).' },
      { stat: 'dex', dc: 3, label: '⚡ [DEX 3+] Swing onto the dry masonry ledge', ok: 'Clean vault! You even snag a pouch wedged in the grate (+8 Scraps).', okScraps: 8, failDmg: 5, failMsg: 'Your boot skids on duck fat (-5 HP).' }
    ],
    forceDmg: 4, forceSat: 1, forceScraps: 6, forceMsg: 'You scramble up covered in cold gravy (-4 HP, -1 Satiety, lost 6 Scraps).'
  },
  tripwire_bell: {
    id: 'tripwire_bell', name: 'Jailer\'s Tripwire Bell', secrecy: 4, kind: 'wire', failAffliction: 'ringing_ears',
    spotHint: 'A taut copper wire strung ankle-high to an overhead brass bell.',
    caughtText: 'TING-A-LING! Your shin catches a taut copper wire—an overhead alarm bell swings down as a heavy iron counterweight drops!',
    disarmStat: 'dex', disarmDc: 3, disarmReward: { scraps: 12, item: 'pocket_sand', xp: 24 },
    escapes: [
      { stat: 'dex', dc: 3, label: '⚡ [DEX 3+] Snip the wire & catch the weight', ok: 'Silent catch! You salvage Pocket Sand from the counterweight.', okItem: 'pocket_sand', failDmg: 5, failMn: 4, failMsg: 'The brass weight clips your helmet as the bell tolls (-5 HP, -4 MN).' },
      { stat: 'cha', dc: 3, label: '💬 [CHA 3+] Yell "ROUTINE DRILL!" into the vent', ok: 'A muffled guard mutters "oh, carry on" and resets the latch!', failDmg: 4, failMn: 5, failMsg: 'Nobody buys it—the screeching alarm rattles your nerves (-4 HP, -5 MN).' }
    ],
    forceDmg: 4, forceMn: 5, forceMsg: 'You tear through the tangled wire while the bell clangs wildly (-4 HP, -5 MN).'
  }
};
const TRAP_KEYS = Object.keys(TRAPS);

/* Strict Slot-to-Role Gear Rules:
   - Main Hand (1H): 2 cards + secondary stats (Crit/Dodge/Def/Guard)
   - Off-Hand:       2 cards + secondary stats
   - Light Weapons (light: true): Fit in EITHER Main Hand or Off-Hand & can swap hands!
   - Two-Handed:     3 stronger cards (occupies Main + Off-Hand)
   - Head/Body/Pants/Boots: 1 card each + secondary stats
   - Rings (slot: 'ring') & Amulet: 0 cards — ONLY slots granting Main Stat bonuses (+STR/DEX/WIS/CHA)
*/
const ITEMS = {
  // === MAIN HAND (1-HANDED HEAVY/RELIC/INSTRUMENT: 2 CARDS EACH) ===
  chipped_sword: {
    id: 'chipped_sword', name: 'Chipped Guard Sword', slot: 'mainHand', icon: 'chipped_sword', rarity: 'common', price: 15,
    req: { level: 1, str: 3 }, scaleStat: 'str', bonuses: { def: 1 },
    cards: [
      { id: 'heavy_slash', name: 'Heavy Slash', ap: 2, scope: 'FRONT', bar: 'melee', icon: 'chipped_sword', anim: 'slash', dmg: 7, scale: 'str', challengedBonus: 3, pills: ['⚔ 7+STR'], desc: 'Deal 7+STR dmg (+3 vs Challenged).' },
      { id: 'pommel_jab', name: 'Pommel Jab', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'chipped_sword', anim: 'slam', dmg: 4, scale: 'str', drain: 3, pills: ['⚔ 4+STR', '💧 -3'], desc: 'Deal 4+STR dmg & drain 3 Manergy.' }
    ],
    desc: 'Dented blade from Lady Margaret\'s Guard.'
  },
  iron_censer: {
    id: 'iron_censer', name: 'Iron Incense Censer', slot: 'mainHand', icon: 'iron_censer', rarity: 'common', price: 15,
    req: { level: 1, wis: 3 }, scaleStat: 'wis', bonuses: { def: 1 },
    cards: [
      { id: 'censer_wave', name: 'Censer Wave', ap: 1, scope: 'ANY', bar: 'aoe', icon: 'iron_censer', anim: 'shockwave', dmg: 4, scale: 'wis', drain: 4, pills: ['⚔ 4+WIS', '💧 -4'], desc: 'Deal 4+WIS dmg & drain 4 Manergy.' },
      { id: 'incense_swirl', name: 'Incense Swirl', ap: 1, scope: 'SELF', bar: 'defense', icon: 'iron_censer', gainMn: 5, mnScale: 'wis', block: 3, pills: ['💧 +5+WIS', '🛡 +3'], desc: 'Restore +5+WIS Manergy & gain 3 Block.' }
    ],
    desc: 'Swings sacred smoke across the room.'
  },
  cracked_lute: {
    id: 'cracked_lute', name: 'Cracked Royal Lute', slot: 'mainHand', icon: 'cracked_lute', rarity: 'common', price: 16,
    req: { level: 1, cha: 3 }, scaleStat: 'cha', bonuses: { def: 1 },
    cards: [
      { id: 'mocking_chord', name: 'Mocking Chord', ap: 1, scope: 'ANY', bar: 'ranged', icon: 'cracked_lute', anim: 'shockwave', dmg: 4, scale: 'cha', drain: 4, pills: ['⚔ 4+CHA', '💧 -4'], desc: 'Deal 4+CHA dmg & drain 4 Manergy.' },
      { id: 'crowd_pleaser', name: 'Crowd Pleaser', ap: 1, scope: 'SELF', bar: 'defense', icon: 'cracked_lute', block: 4, gainMn: 4, mnScale: 'cha', pills: ['🛡 +4 Blk', '💧 +4+CHA'], desc: 'Gain 4 Block & restore +4+CHA Manergy.' }
    ],
    desc: 'Slightly waterlogged, still devastatingly sarcastic.'
  },
  relic_censer: {
    id: 'relic_censer', name: 'Soot-Stained Relic Censer', slot: 'mainHand', icon: 'relic_censer', rarity: 'rare', price: 65,
    req: { level: 2, wis: 4, str: 3 }, scaleStat: 'wis', bonuses: { def: 1 },
    cards: [
      { id: 'smoldering_toll', name: 'Smoldering Toll', ap: 2, scope: 'ALL', bar: 'aoe', icon: 'relic_censer', anim: 'shockwave', dmg: 7, scale: 'wis', drain: 6, pills: ['⚔ 7+WIS', '💧 -6'], desc: 'Deal 7+WIS dmg & drain 6 Manergy!' },
      { id: 'ashen_benediction', name: 'Ashen Benediction', ap: 1, scope: 'SELF', bar: 'defense', icon: 'heal', healHp: 5, healScale: 'wis', gainMn: 5, pills: ['♥ +5+WIS', '💧 +5'], desc: 'Restore 5+WIS HP & +5 Manergy.' }
    ],
    desc: 'Sacred soot clings to every swing.'
  },
  echo_mandolin: {
    id: 'echo_mandolin', name: 'Vault-Echo Mandolin', slot: 'mainHand', icon: 'echo_mandolin', rarity: 'uncommon', price: 34,
    req: { level: 2, cha: 4 }, scaleStat: 'cha', bonuses: { def: 1 },
    cards: [
      { id: 'frog_chorus', name: 'Amphibian Riff', ap: 2, scope: 'ALL', bar: 'aoe', icon: 'frog', anim: 'shockwave', dmg: 5, scale: 'cha', drain: 4, rattle: 2, pills: ['⚔ 5+CHA', '🐸 Rattle'], desc: 'Deal 5+CHA dmg, drain 4 MN & Rattle (2T).' },
      { id: 'encore_bow', name: 'Encore Bow', ap: 1, scope: 'SELF', bar: 'defense', icon: 'echo_mandolin', sidestep: 1, draw: 1, gainMn: 4, pills: ['💨 Sidestep', '💧 +4', '🃏 +1'], desc: 'Gain +1 💨 Sidestep (evades next hit & hops), +4 MN & draw 1 card.' }
    ],
    desc: 'Tuned for echoing underground stone.'
  },
  gamblers_cane: {
    id: 'gamblers_cane', name: 'Crooked Gambler\'s Cane', slot: 'mainHand', icon: 'gamblers_cane', rarity: 'rare', price: 38,
    req: { cha: 3 }, scaleStat: 'cha', bonuses: { def: 1 },
    cards: [
      { id: 'roll_bones', name: 'Roll the Bones', ap: 1, scope: 'ANY', range: [1, 2], bar: 'melee', icon: 'gamblers_cane', anim: 'slam', dmg: 4, scale: 'cha', wildWeast: true, pills: ['🎯 D1-2', '⚔ 4+CHA', '🎲 Weast'], desc: 'Dist 1–2: Deal 4+CHA dmg & trigger 1 positive Weast quirk (Scraps, Block, Drain, or +1 AP)!' },
      { id: 'cane_yank', name: 'Hooked Cane-Yank', ap: 1, scope: 'ANY', range: [1, 3], bar: 'ranged', icon: 'hook', anim: 'projectile', dmg: 4, scale: 'cha', pull: true, pills: ['🎯 D1-3', '⚔ 4+CHA', '◄ Pull'], desc: 'Dist 1–3: Deal 4+CHA dmg & Pull target 1 tile closer!' }
    ],
    desc: 'Slightly nudged Weastward—probability bends hilariously in your favor.'
  },
  long_sling: {
    id: 'long_sling', name: 'Chute-Hunter\'s Long-Sling', slot: 'mainHand', icon: 'long_sling', rarity: 'uncommon', price: 32,
    req: { dex: 3 }, scaleStat: 'dex', bonuses: { def: 1 },
    cards: [
      { id: 'far_shot', name: 'Far-Shot', ap: 1, scope: 'ANY', range: [3, 4], bar: 'ranged', icon: 'long_sling', anim: 'projectile', dmg: 10, scale: 'dex', pills: ['🎯 D3-4', '⚔ 10+DEX'], desc: 'Long-Ranged (Dist 3–4 ONLY): Heavy snipe for 10+DEX dmg!' },
      { id: 'hop_pebble', name: 'Hop & Pebble', ap: 1, scope: 'ANY', range: [1, 2], bar: 'ranged', icon: 'long_sling', anim: 'projectile', dmg: 3, scale: 'dex', hopBack: 1, pills: ['🎯 D1-2', '⚔ 3+DEX', '◄ Hop'], desc: 'Dist 1–2: Deal 3+DEX dmg & Hop 1 tile away (Wall-Kicks foe if cornered!).' }
    ],
    desc: 'Braided leather sling built to snipe down long dungeon halls.'
  },

  // === LIGHT WEAPONS (fit in EITHER Main Hand or Off-Hand & can swap hands!) ===
  pie_shiv: {
    id: 'pie_shiv', name: 'Crust-Stained Shiv', slot: 'mainHand', light: true, icon: 'pie_shiv', rarity: 'common', price: 15,
    req: { level: 1, dex: 3 }, scaleStat: 'dex', bonuses: { def: 1 },
    cards: [
      { id: 'back_nick', name: 'Quick Nick', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'pie_shiv', anim: 'slash', dmg: 5, scale: 'dex', bleed: 2, piercing: true, pills: ['🗡 Pierce', '⚔ 5+DEX', '🩸 Bleed'], desc: 'Piercing (ignores Block): Deal 5+DEX dmg & Bleed (2T).' },
      { id: 'sidestep_cut', name: 'Sidestep Cut', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'pie_shiv', anim: 'slash', dmg: 4, scale: 'dex', sidestep: 1, pills: ['⚔ 4+DEX', '💨 Sidestep'], desc: 'Deal 4+DEX dmg & gain +1 💨 Sidestep (evades next hit & hops).' }
    ],
    desc: 'Still smells faintly of gooseberry.'
  },
  stolen_fork: {
    id: 'stolen_fork', name: 'Bent Silver Fork', slot: 'offHand', light: true, icon: 'stolen_fork', rarity: 'common', price: 14,
    bonuses: { def: 1 },
    cards: [
      { id: 'fork_feint', name: 'Silver Feint', ap: 1, scope: 'ANY', range: [2, 3], bar: 'ranged', icon: 'stolen_fork', anim: 'projectile', dmg: 4, scale: 'dex', drain: 3, pills: ['🎯 D2-3', '⚔ 4+DEX', '💧 -3'], desc: 'Ranged (Dist 2–3): Deal 4+DEX dmg & drain 3 Manergy.' },
      { id: 'pocket_flick', name: 'Pocket Flick', ap: 1, scope: 'SELF', bar: 'defense', icon: 'boots', block: 3, draw: 1, nextDmg: 2, pills: ['🛡 +3 Blk', '🃏 +1', '⚔ +2'], desc: 'Gain 3 Block, +2 next dmg & draw 1 card.' }
    ],
    desc: 'Monogrammed with the royal crest.'
  },
  pipe_kazoo: {
    id: 'pipe_kazoo', name: 'Brass Pipe-Kazoo', slot: 'offHand', light: true, icon: 'pipe_kazoo', rarity: 'common', price: 15,
    bonuses: { def: 1 },
    cards: [
      { id: 'offkey_honk', name: 'Off-Key Honk', ap: 1, scope: 'ANY', bar: 'aoe', icon: 'pipe_kazoo', anim: 'shockwave', dmg: 3, scale: 'cha', rattle: 2, pills: ['⚔ 3+CHA', '🐸 Rattle'], desc: 'Deal 3+CHA dmg & Rattle target (-20% dmg, 2T).' },
      { id: 'cheeky_hum', name: 'Cheeky Hum', ap: 1, scope: 'SELF', bar: 'defense', icon: 'mana', gainMn: 5, draw: 1, pills: ['💧 +5 MN', '🃏 +1'], desc: 'Restore +5 Manergy & draw 1 card.' }
    ],
    desc: 'Unbearably loud in stone corridors.'
  },
  pastry_knife: {
    id: 'pastry_knife', name: 'Serrated Pastry Knife', slot: 'mainHand', light: true, icon: 'pastry_knife', rarity: 'uncommon', price: 32,
    req: { level: 2, dex: 3 }, scaleStat: 'dex', bonuses: { def: 1 },
    cards: [
      { id: 'crust_cutter', name: 'Crust-Cutter', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'pastry_knife', anim: 'slash', dmg: 6, scale: 'dex', bleed: 2, piercing: true, pills: ['🗡 Pierce', '⚔ 6+DEX', '🩸 Bleed'], desc: 'Piercing (ignores Block): Deal 6+DEX dmg & Bleed (2T).' },
      { id: 'quick_slice', name: 'Quick Slice', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'pastry_knife', anim: 'slash', dmg: 4, scale: 'dex', draw: 1, pills: ['⚔ 4+DEX', '🃏 +1'], desc: 'Deal 4+DEX dmg & draw 1 card.' }
    ],
    desc: 'Cuts strudel crust and Vault guards equally well.'
  },
  parrying_cleaver: {
    id: 'parrying_cleaver', name: 'Parrying Butter-Cleaver', slot: 'offHand', light: true, icon: 'parrying_cleaver', rarity: 'uncommon', price: 28,
    req: { dex: 3 }, bonuses: { def: 1 },
    cards: [
      { id: 'offhand_riposte', name: 'Off-Hand Riposte', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'parrying_cleaver', anim: 'slash', dmg: 5, scale: 'dex', block: 4, pills: ['⚔ 5+DEX', '🛡 +4'], desc: 'Deal 5+DEX dmg & gain 4 Block.' },
      { id: 'feint_slash', name: 'Thrown Cleaver', ap: 1, scope: 'ANY', range: [2, 3], bar: 'ranged', icon: 'parrying_cleaver', anim: 'projectile', dmg: 5, scale: 'dex', draw: 1, pills: ['🎯 D2-3', '⚔ 5+DEX', '🃏 +1'], desc: 'Ranged (Dist 2–3): Deal 5+DEX dmg & draw 1 card.' }
    ],
    desc: 'Balanced for quick counter-cuts.'
  },
  meat_hook: {
    id: 'meat_hook', name: 'Butcher\'s Meat-Hook', slot: 'offHand', light: true, icon: 'hook', rarity: 'uncommon', price: 24,
    req: { dex: 2 }, scaleStat: 'dex', bonuses: { def: 1 },
    cards: [
      { id: 'yank_forward', name: 'Yank Forward', ap: 1, scope: 'ANY', range: [1, 3], bar: 'ranged', icon: 'hook', anim: 'projectile', dmg: 4, scale: 'dex', pull: true, pills: ['🎯 D1-3', '⚔ 4+DEX', '◄ Pull'], desc: 'Dist 1–3: Deal 4+DEX dmg & Pull enemy 1 tile closer!' },
      { id: 'hook_bleed', name: 'Hook Bleed', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'hook', anim: 'slash', dmg: 5, scale: 'dex', bleed: 2, pills: ['⚔ 5+DEX', '🩸 Bleed'], desc: 'Deal 5+DEX dmg & inflict Bleed (2T).' }
    ],
    desc: 'Heavy kitchen meat-hook that drags cowards straight into melee.'
  },

  // === TWO-HANDED WEAPONS (3 STRONGER CARDS — OCCUPIES MAIN + OFF-HAND) ===
  bent_ladle: {
    id: 'bent_ladle', name: 'Bent Iron Ladle', slot: 'mainHand', twoHanded: true, icon: 'bent_ladle', rarity: 'uncommon', price: 30,
    req: { level: 1, str: 4 }, scaleStat: 'str', bonuses: { def: 2 },
    cards: [
      { id: 'ladle_cleave', name: 'Ladle Cleave', ap: 2, scope: 'ALL', bar: 'aoe', icon: 'bent_ladle', anim: 'slam', dmg: 8, scale: 'str', drain: 3, pills: ['⚔ 8+STR', '💧 -3'], desc: 'Deal 8+STR dmg & drain 3 Manergy.' },
      { id: 'soup_scoop', name: 'Soup Scoop', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'bent_ladle', anim: 'slam', dmg: 6, scale: 'str', block: 5, pills: ['⚔ 6+STR', '🛡 +5'], desc: 'Deal 6+STR dmg & gain 5 Block.' },
      { id: 'heavy_stir', name: 'Heavy Stir', ap: 1, scope: 'SELF', bar: 'defense', icon: 'bent_ladle', block: 6, nextDmg: 4, pills: ['🛡 +6 Blk', '⚔ +4 Next'], desc: 'Gain 6 Block & +4 dmg on next attack.' }
    ],
    desc: 'Giant two-handed soup ladle pried from an ogre.'
  },
  drain_halberd: {
    id: 'drain_halberd', name: 'Warden\'s Halberd', slot: 'mainHand', twoHanded: true, icon: 'drain_halberd', rarity: 'rare', price: 58,
    req: { level: 2, str: 4, wis: 3 }, scaleStat: 'str', bonuses: { def: 2 },
    cards: [
      { id: 'pressure_crush', name: 'Pressure Crush', ap: 2, scope: 'ANY', range: [1, 2], bar: 'melee', icon: 'drain_halberd', anim: 'slam', dmg: 11, scale: 'str', drain: 5, pills: ['🎯 D1-2', '⚔ 11+STR', '💧 -5'], desc: 'Reach (Dist 1–2): Deal 11+STR dmg & drain 5 Manergy!' },
      { id: 'steam_vent', name: 'Steam Vent', ap: 1, scope: 'ALL', bar: 'aoe', icon: 'wave', anim: 'shockwave', dmg: 4, scale: 'wis', blind: 2, pills: ['⚔ 4+WIS', '💨 Blind'], desc: 'Deal 4+WIS dmg & Blind (2T).' },
      { id: 'brace_shaft', name: 'Brace Shaft', ap: 1, scope: 'SELF', bar: 'defense', icon: 'shield', block: 8, gainMn: 5, pills: ['🛡 +8 Blk', '💧 +5 MN'], desc: 'Gain 8 Block & restore +5 Manergy.' }
    ],
    desc: 'Heavy old polearm salvaged from the upper Vaults.'
  },
  ram_pole: {
    id: 'ram_pole', name: 'Rusted Ram-Pole', slot: 'mainHand', twoHanded: true, icon: 'ram_pole', rarity: 'uncommon', price: 32,
    req: { str: 3 }, scaleStat: 'str', bonuses: { def: 2 },
    cards: [
      { id: 'corridor_shove', name: 'Corridor Shove', ap: 1, scope: 'ANY', range: [1, 2], bar: 'melee', icon: 'ram_pole', anim: 'slam', dmg: 6, scale: 'str', push: true, pills: ['🎯 D1-2', '⚔ 6+STR', '► Push'], desc: 'Reach (Dist 1–2): Deal 6+STR dmg & Push enemy 1 tile away (Bonks/Slams!).' },
      { id: 'iron_rebound', name: 'Iron Rebound', ap: 2, scope: 'FRONT', bar: 'melee', icon: 'shield', anim: 'slam', dmg: 5, blockDmg: 1, scale: 'str', pills: ['⚔ 5+STR+BLK'], desc: 'Deal 5+STR + your current Block as heavy dmg!' },
      { id: 'brace_pike', name: 'Brace Pike', ap: 1, scope: 'SELF', bar: 'defense', icon: 'shield', block: 8, nextDmg: 3, pills: ['🛡 +8 Blk', '⚔ +3 Next'], desc: 'Gain 8 Block & +3 dmg on next attack.' }
    ],
    desc: 'Iron-tipped battering pole built to smash shields and scatter lines.'
  },
  guild_staff: {
    id: 'guild_staff', name: 'Revoked Guild Staff', slot: 'mainHand', twoHanded: true, icon: 'guild_staff', rarity: 'rare', price: 62,
    req: { level: 2, wis: 4 }, scaleStat: 'wis', bonuses: { def: 2 },
    cards: [
      { id: 'guild_arc', name: 'Guild Arc-Bolt', ap: 1, scope: 'ANY', range: [1, 4], bar: 'aoe', icon: 'guild_staff', anim: 'shockwave', dmg: 7, scale: 'wis', drain: 4, pills: ['🎯 D1-4', '⚔ 7+WIS', '💧 -4'], desc: 'Dist 1–4: Deal 7+WIS dmg & drain 4 Manergy.' },
      { id: 'phase_step', name: 'Phase Step', ap: 1, scope: 'SELF', bar: 'defense', icon: 'boots', moveChoice: true, block: 7, sidestep: 1, pills: ['◄► Move 1', '🛡 +7', '💨 Sidestep'], desc: 'Move/Swap 1 tile, gain 7 Block & +1 💨 Sidestep!' },
      { id: 'resonance_ward', name: 'Resonance Ward', ap: 1, scope: 'SELF', bar: 'defense', icon: 'mana', block: 8, gainMn: 6, pills: ['🛡 +8 Blk', '💧 +6 MN'], desc: 'Gain 8 Block & restore +6 Manergy.' }
    ],
    desc: 'Magister Pindle\'s confiscated Guild focus — channels clean 4/4 resonance.'
  },

  // === DEDICATED OFF-HAND (SHIELDS & TOMES: 2 CARDS EACH) ===
  tin_lid: {
    id: 'tin_lid', name: 'Tin Pot Lid', slot: 'offHand', icon: 'tin_lid', rarity: 'common', price: 14,
    bonuses: { def: 2, guardBonus: 2 },
    cards: [
      { id: 'lid_bash', name: 'Lid Bash', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'tin_lid', anim: 'slam', dmg: 4, scale: 'str', block: 4, pills: ['⚔ 4+STR', '🛡 +4'], desc: 'Deal 4+STR dmg & gain 4 Block.' },
      { id: 'deflect_clang', name: 'Deflecting Clang', ap: 1, scope: 'SELF', bar: 'defense', icon: 'tin_lid', block: 7, blockScale: 'str', pills: ['🛡 +7+STR/2'], desc: 'Gain 7+floor(STR/2) Block.' }
    ],
    desc: 'Battered royal kitchen lid serving as a buckler.'
  },
  tattered_hymnal: {
    id: 'tattered_hymnal', name: 'Tattered Vault Hymnal', slot: 'offHand', icon: 'heal', rarity: 'common', price: 14,
    bonuses: { def: 1 },
    cards: [
      { id: 'chanted_rebuke', name: 'Chanted Rebuke', ap: 1, scope: 'ANY', bar: 'aoe', icon: 'censer', anim: 'shockwave', dmg: 3, scale: 'wis', drain: 4, pills: ['⚔ 3+WIS', '💧 -4'], desc: 'Deal 3+WIS dmg & drain 4 Manergy.' },
      { id: 'soothing_verse', name: 'Soothing Verse', ap: 1, scope: 'SELF', bar: 'defense', icon: 'heal', healHp: 4, healScale: 'wis', gainMn: 4, pills: ['♥ +4+WIS', '💧 +4 MN'], desc: 'Heal 4+WIS HP & restore +4 Manergy.' }
    ],
    desc: 'Damp pages humming with solemn verses.'
  },
  battering_shield: {
    id: 'battering_shield', name: 'Iron-Studded Buckler', slot: 'offHand', icon: 'shield', rarity: 'uncommon', price: 26,
    req: { str: 3 }, bonuses: { def: 3, guardBonus: 2 },
    cards: [
      { id: 'shield_slam', name: 'Shield Slam', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'shield', anim: 'slam', dmg: 2, blockDmg: 1, scale: 'str', scaleMult: 0.5, pills: ['⚔ BLK+2+STR/2'], desc: 'Deal your current Block + 2+floor(STR/2) dmg!' },
      { id: 'vault_shove', name: 'Vault Shove', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'shield', anim: 'slam', dmg: 3, scale: 'str', block: 5, push: true, pills: ['⚔ 3+STR', '🛡 +5', '► Push'], desc: 'Gain 5 Block, deal 3+STR dmg & Push foe to Backline!' }
    ],
    desc: 'Riveted iron buckler that turns heavy Guard turns into crushing blows.'
  },
  sunbrass_buckler: {
    id: 'sunbrass_buckler', name: 'Sun-Brass Aegis', slot: 'offHand', icon: 'shield', rarity: 'rare', price: 54,
    req: { level: 2, str: 3 }, bonuses: { def: 3, guardBonus: 3 },
    cards: [
      { id: 'solar_parry', name: 'Solar Parry', ap: 1, scope: 'SELF', bar: 'defense', icon: 'shield', block: 9, gainMn: 4, pills: ['🛡 +9 Blk', '💧 +4 MN'], desc: 'Gain 9 Block & restore +4 Manergy.' },
      { id: 'reflective_slam', name: 'Reflective Slam', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'shield', anim: 'slam', dmg: 4, blockDmg: 1, push: true, pills: ['⚔ 4+BLK', '► Push'], desc: 'Deal 4 + current Block dmg & Push enemy 1 tile!' }
    ],
    desc: 'Four-hundred-year-old forged Sun-Brass shield humming with counter-force.'
  },

  // === HEAD (1 CARD EACH — SECONDARY STATS ONLY) ===
  soup_pot: {
    id: 'soup_pot', name: 'Dented Soup Pot', slot: 'head', icon: 'soup_pot', rarity: 'common', price: 18,
    bonuses: { def: 2 },
    cards: [
      { id: 'headbutt_clang', name: 'Headbutt Clang', ap: 1, scope: 'FRONT', bar: 'melee', icon: 'soup_pot', anim: 'slam', dmg: 5, scale: 'str', drain: 3, pills: ['⚔ 5+STR', '💧 -3'], desc: 'Deal 5+STR dmg & drain 3 Manergy.' }
    ],
    desc: 'Rings like a church bell on impact.'
  },
  fungal_hood: {
    id: 'fungal_hood', name: 'Moss-Weave Hood', slot: 'head', icon: 'fungal_hood', rarity: 'uncommon', price: 26,
    bonuses: { def: 1 },
    cards: [
      { id: 'spore_focus', name: 'Spore Focus', ap: 1, scope: 'SELF', bar: 'defense', icon: 'fungal_hood', gainMn: 7, mnScale: 'wis', draw: 1, pills: ['💧 +7+WIS', '🃏 +1'], desc: 'Restore +7+WIS Manergy & draw 1 card.' }
    ],
    desc: 'Woven from dry bioluminescent stalks.'
  },

  harvester_hood: {
    id: 'harvester_hood', name: 'Ashen Harvester\'s Hood', slot: 'head', icon: 'harvester_hood', rarity: 'rare', price: 48,
    bonuses: { def: 2 }, disguiseTag: 'harvester',
    cards: [
      { id: 'resonant_whisper', name: 'Resonant Whisper', ap: 1, scope: 'ANY', range: [1, 3], bar: 'aoe', icon: 'harvester_hood', anim: 'shockwave', dmg: 4, scale: 'wis', drain: 4, block: 4, pills: ['🎯 D1-3', '⚔ 4+WIS', '💧 -4', '🛡 +4'], desc: 'Dist 1–3: Deal 4+WIS dmg, drain 4 MN & gain 4 Block. (Ch. II Harvester Disguise!)' }
    ],
    desc: 'Chain Exclusive (Whispers of the Cracked): Eerie spore-woven cowl doubling as a Ch. II Church Harvester Disguise.'
  },

  // === BODY (1 CARD EACH — SECONDARY STATS ONLY) ===
  expedition_pack: {
    id: 'expedition_pack', name: 'Smuggler\'s Expedition Pack', slot: 'body', icon: 'expedition_pack', rarity: 'rare', price: 38,
    bonuses: { def: 1 }, packPassive: true,
    cards: [
      { id: 'buckle_down', name: 'Buckle Down', ap: 1, scope: 'SELF', bar: 'defense', icon: 'expedition_pack', block: 5, draw: 1, pills: ['🛡 +5 Blk', '🃏 +1'], desc: 'Gain 5 Block & draw 1 card. Passive: Unlimited Stow/turn & -1 Cross-District Satiety!' }
    ],
    desc: 'Sturdy smuggler harness: Stow ANY number of cards/turn (pairs with Swallowed Brass Ring!) & -1 cross-district Satiety cost.'
  },
  bakers_apron: {
    id: 'bakers_apron', name: 'Stolen Baker\'s Apron', slot: 'body', icon: 'bakers_apron', rarity: 'common', price: 20,
    bonuses: { def: 1 },
    cards: [
      { id: 'flour_cloud', name: 'Flour Cloud', ap: 1, scope: 'ANY', range: [1, 3], bar: 'ranged', icon: 'sand', anim: 'projectile', dmg: 3, scale: 'dex', blind: 2, pills: ['🎯 D1-3', '⚔ 3+DEX', '💨 Blind'], desc: 'Dist 1–3: Deal 3+DEX dmg & Blind (2T).' }
    ],
    desc: 'Still dusted with royal pastry flour.'
  },
  patchwork_mail: {
    id: 'patchwork_mail', name: 'Patchwork Mail', slot: 'body', icon: 'patchwork_mail', rarity: 'uncommon', price: 32,
    req: { str: 3 }, bonuses: { def: 4 },
    cards: [
      { id: 'iron_shrug', name: 'Iron Shrug', ap: 1, scope: 'SELF', bar: 'defense', icon: 'patchwork_mail', block: 9, blockScale: 'str', pills: ['🛡 +9+STR/2'], desc: 'Gain 9+floor(STR/2) Block.' }
    ],
    desc: 'Riveted together from old dungeon iron.'
  },

  // === PANTS (1 CARD EACH — SECONDARY STATS ONLY) ===
  damp_greaves: {
    id: 'damp_greaves', name: 'Damp Guard Greaves', slot: 'pants', icon: 'pants', rarity: 'common', price: 20,
    bonuses: { def: 2, guardBonus: 1 },
    cards: [
      { id: 'plant_heels', name: 'Plant Heels', ap: 1, scope: 'SELF', bar: 'defense', icon: 'pants', block: 6, nextDmg: 3, pills: ['🛡 +6 Blk', '⚔ +3 Next'], desc: 'Gain 6 Block & +3 dmg on next attack.' }
    ],
    desc: 'Heavy iron shinguards salvaged from a guardroom.'
  },
  rat_leggings: {
    id: 'rat_leggings', name: 'Tunnel-Runner Breeches', slot: 'pants', icon: 'pants', rarity: 'uncommon', price: 24,
    bonuses: { def: 1 },
    cards: [
      { id: 'low_lunge', name: 'Low Lunge', ap: 1, scope: 'ANY', range: [1, 2], bar: 'melee', icon: 'pants', anim: 'slash', dmg: 5, scale: 'dex', lunge: 1, sidestep: 1, pills: ['🎯 D1-2', '► Lunge', '💨 Sidestep'], desc: 'Dist 1–2: Lunge 1 tile closer, deal 5+DEX dmg & gain +1 💨 Sidestep!' }
    ],
    desc: 'Stitched for darting through narrow cellar arches.'
  },

  // === BOOTS (1 CARD EACH — SECONDARY STATS ONLY) ===
  squeaky_boots: {
    id: 'squeaky_boots', name: 'Squeaky Leather Boots', slot: 'boots', icon: 'boots', rarity: 'common', price: 18,
    bonuses: { def: 1 },
    cards: [
      { id: 'quick_step', name: 'Squeaky Vault', ap: 0, scope: 'SELF', bar: 'defense', icon: 'boots', moveChoice: true, sidestep: 1, pills: ['👣 0 AP', '◄► Move 1', '💨 Sidestep'], desc: '0 AP: Move/Swap 1 tile Left or Right & gain +1 💨 Sidestep!' }
    ],
    desc: 'Loud, yet surprisingly nimble.'
  },
  iron_clogs: {
    id: 'iron_clogs', name: 'Heavy Iron Clogs', slot: 'boots', icon: 'boots', rarity: 'uncommon', price: 26,
    req: { str: 3 }, bonuses: { def: 3 },
    cards: [
      { id: 'stomp_quake', name: 'Iron Stomp', ap: 1, scope: 'ALL', range: [1, 2], bar: 'aoe', icon: 'boots', anim: 'slam', dmg: 4, scale: 'str', drain: 2, lunge: 1, push: true, pills: ['🎯 D1-2', '► Lunge', '⚔ 4+STR', '► Push'], desc: 'Dist 1–2: Lunge 1 tile closer, stomp ALL foes within D1–2 for 4+STR, -2 MN & Push!' }
    ],
    desc: 'Shakes loose dust from ancient vault arches.'
  },

  // === JEWELRY (0 CARDS — MAIN STATS + BUILD-DEFINING RELIC SYNERGIES) ===
  brawn_band: { id: 'brawn_band', name: 'Ironworker\'s Band', slot: 'ring', icon: 'ring', rarity: 'common', price: 22, bonuses: { str: 1 }, synergy: 'bonk_mn', desc: 'Relic: Triggering a Collision Bonk or Wall Slam restores +3 Manergy!' },
  nimble_loop: { id: 'nimble_loop', name: 'Greased Copper Loop', slot: 'ring', icon: 'ring', rarity: 'common', price: 22, bonuses: { dex: 1 }, synergy: 'swap_sidestep', desc: 'Relic: Your first Vault-Swap each turn grants +1 💨 Sidestep!' },
  swallowed_ring: { id: 'swallowed_ring', name: 'Swallowed Brass Ring', slot: 'ring', icon: 'ring', rarity: 'uncommon', price: 32, bonuses: { cha: 1 }, synergy: 'stow_discount', desc: 'Relic: Stowing a card (🎒 Stow) reduces its AP cost by 1 (min 0) next turn!' },
  martyr_ring: { id: 'martyr_ring', name: 'Ring of the Blind Martyr', slot: 'ring', icon: 'ring', rarity: 'rare', price: 60, bonuses: { wis: 1 }, synergy: 'martyr_ring', desc: 'Relic: Demoralizing an enemy (0 Manergy) grants +1 AP and draws 1 card!' },
  clerk_amulet: { id: 'clerk_amulet', name: 'Warden\'s Seal Amulet', slot: 'amulet', icon: 'amulet', rarity: 'uncommon', price: 36, bonuses: { wis: 1, cha: 1 }, synergy: 'spare_heal', desc: 'Relic: Sparing or Demoralizing an enemy restores +3 HP & +3 Manergy!' },
  larder_charm: { id: 'larder_charm', name: 'Royal Larder Seal-Charm', slot: 'amulet', icon: 'amulet', rarity: 'uncommon', price: 36, bonuses: { str: 1 }, synergy: 'hollow_edge', desc: 'Relic: While Hollow (Satiety ≤ 4), Close-Range (D1) attacks deal +3 Piercing dmg!' },
  peace_beads: {
    id: 'peace_beads', name: 'Penitent\'s Peace Beads', slot: 'ring', icon: 'ring', rarity: 'rare', price: 54,
    bonuses: { wis: 1 }, synergy: 'peace_beads',
    desc: 'Chain Exclusive (Spare Reliquary Zealot): Sparing an enemy restores +3 Manergy & grants +4 Block!'
  },
  margaret_signet: {
    id: 'margaret_signet', name: 'Margaret\'s Lost Signet', slot: 'ring', icon: 'ring', rarity: 'rare', price: 56,
    bonuses: { str: 1 }, synergy: 'margaret_signet',
    desc: 'Chain Exclusive (The Cellblock Code): Using Challenge grants +4 Block, and Challenged foes take +2 extra Piercing dmg!'
  },
  provision_belt: {
    id: 'provision_belt', name: 'Royal Provision Sash', slot: 'amulet', icon: 'pack', rarity: 'rare', price: 52,
    bonuses: { str: 1, maxSat: 2 },
    desc: 'Trade-Off Relic: +2 Max Satiety for safer cross-district expeditions (stretches Well-Fed away from Hollow!).'
  },
  singing_bell: {
    id: 'singing_bell', name: 'Singing Brass Bell', slot: 'amulet', icon: 'bell', rarity: 'rare', price: 65,
    bonuses: { wis: 1, cha: 1 }, synergy: 'singing_bell', heirloomTag: 'weast_ch3',
    desc: 'Chain Exclusive (The Hungry Cable): Start every battle +3 Manergy & Blind Warden Sound Lock -1! (Ch. III Weast Heirloom)'
  },
  gravy_boat: { id: 'gravy_boat', name: 'Monarch\'s Spare Gravy-Boat', slot: 'amulet', icon: 'gravy_boat', rarity: 'rare', price: 68, bonuses: { dex: 1, cha: 1 }, synergy: 'gravy_boat', desc: 'Secret Vault Relic: +4 bonus Scraps on every victory & Wall Flee costs only 1 AP!' },

  // === BELT, CONSUMABLES & COMPANION GEAR (OUTSIDE DECK) ===
  holy_grease: { id: 'holy_grease', name: 'Vial of Holy Grease', slot: 'belt', icon: 'vial', rarity: 'uncommon', price: 26, refillable: true, ap: 1, desc: 'Refillable Vial (1 AP): +8 HP & +6 Manergy. Breaks Exhaustion! Recharge at Shrine.' },
  stale_hardtack: { id: 'stale_hardtack', name: 'Stale Hardtack', slot: 'consumable', icon: 'food', rarity: 'common', price: 10, ap: 1, desc: 'One-shot (1 AP): +8 HP & +2 Satiety.' },
  pocket_sand: { id: 'pocket_sand', name: 'Vault Pocket Sand', slot: 'consumable', icon: 'sand', rarity: 'common', price: 12, ap: 1, desc: 'One-shot (1 AP, ANY): 4 dmg, -5 Enemy Manergy & BLIND (2T).' },
  rusted_shiv: { id: 'rusted_shiv', name: 'Thrown Rusted Shiv', slot: 'consumable', icon: 'knife', rarity: 'common', price: 12, ap: 1, desc: 'One-shot PIERCING (1 AP, ANY): 8 dmg ignoring Block & BLEED (2T).' },
  chitin_brew: {
    id: 'chitin_brew', name: 'Chitin Bark-Brew', slot: 'consumable', icon: 'vial', rarity: 'uncommon', price: 24, ap: 1,
    desc: 'Marrow Brew (1 AP): Gain +12 Block & BRACED (immune to Push/Pull this turn)!'
  },
  bile_vial: {
    id: 'bile_vial', name: 'Spitter-Bile Sap', slot: 'consumable', icon: 'vial', rarity: 'uncommon', price: 26, ap: 1,
    desc: 'Marrow Brew (1 AP, ANY): Deal 6 PIERCING dmg & drain 8 Enemy Manergy!'
  },
  tallow_draught: {
    id: 'tallow_draught', name: 'Tallow Ration-Draught', slot: 'consumable', icon: 'food', rarity: 'uncommon', price: 26, ap: 1,
    desc: 'Marrow Brew (1 AP): Restore +10 HP, +3 Satiety & +1 Slow-Hunger!'
  },
  guard_whistle: {
    id: 'guard_whistle', name: 'Off-Duty Guard\'s Whistle', slot: 'consumable', icon: 'whistle', rarity: 'rare', price: 32, ap: 0,
    desc: 'Chain Exclusive (0 AP Belt): Blow a turnkey code — drops Blind Warden Sound Lock to 0/3 & Rattles ALL foes (2T)!'
  },
  ted_barrel: { id: 'ted_barrel', name: 'Rocco\'s Sawed-Off Brass Barrel', slot: 'compGear', forComp: 'ted', icon: 'gun', rarity: 'rare', price: 55, desc: 'Upgrades Rocco\'s Gunshot into AOE Brass Scattershot!' }
};

const CH1_LOOT_POOL = ['soup_pot', 'fungal_hood', 'bakers_apron', 'expedition_pack', 'damp_greaves', 'rat_leggings', 'squeaky_boots', 'iron_clogs', 'parrying_cleaver', 'echo_mandolin', 'meat_hook', 'battering_shield', 'ram_pole', 'gamblers_cane', 'long_sling', 'brawn_band', 'nimble_loop', 'larder_charm'];

const COMPANIONS = {
  ted: {
    id: 'ted', name: 'Rocco', title: 'Gun-Toting Vault Rat',
    perk: 'Passive: +1 Trap Sense, +20% combat/chest Scraps & warns of ambushes.',
    passiveTitle: '🐀 Scrap Hound & Tunnel Nose',
    passiveDesc: '+1 Trap Sense, +20% Scraps from victories & chests, and sniffs out ambushes.',
    card: { id: 'ted_shot', name: 'Rocco\'s Gunshot', ap: 1, scope: 'ANY', range: [2, 3], bar: 'ranged', icon: 'gun', anim: 'projectile', dmg: 8, drain: 3, pills: ['🎯 D2-3', '⚔ 8 Dmg', '💧 -3'], desc: 'Ranged (Dist 2–3): Deal 8 dmg & drain 3 Manergy.' },
    upgradedCard: { id: 'ted_shot_up', name: 'Brass Scattershot', ap: 1, scope: 'ALL', bar: 'aoe', icon: 'gun', anim: 'projectile', dmg: 10, drain: 4, pills: ['⚔ 10 ALL', '💧 -4'], desc: 'ALL foes: Deal 10 dmg & drain 4 Manergy!' },
    quips: {
      ogre_toll: 'Rocco: "Big guy\'s got grease on his apron—definitely from the royal duck ovens."',
      pantry_valve: 'Rocco: "Eyes sharp, boss. Palace pantry walls always hide extra brass latches."',
      iron_seam: 'Rocco: "Heavy metal! Keep it dry—a blacksmith past the Warden pays top coin."',
      collapsed_armory: 'Rocco: "Rusted guard lockers! Check the loose floorboards too, boss."',
      rat_patrol: 'Rocco: "Ugh, cousins from the upper chute. No manners at all."'
    },
    romanceLine: `"I don't do feelings, boss. ...Though if we make it past the Blind Warden, I'd split a warm strudel with you."`
  },
  gregory: {
    id: 'gregory', name: 'Brother Gregory', title: 'The Confused Martyr',
    perk: 'Passive: +1 Manergy/turn in combat, -1 room on new Afflictions & senses Shrines.',
    passiveTitle: '✝ Calm Aura & Liturgical Care',
    passiveDesc: 'Restores +1 Manergy at the start of every combat turn and trims -1 room off new Afflictions.',
    card: { id: 'martyr_burden', name: 'Martyr\'s Burden', ap: 1, scope: 'SELF', bar: 'defense', icon: 'heal', block: 8, gainMn: 6, pills: ['🛡 +8 Blk', '💧 +6 MN'], desc: 'Gain 8 Block & +6 Manergy (breaks Exhaustion!).' },
    quips: {
      shrine: 'Gregory: "Ah! The weeping stone remembers hymns older than the cathedral upstairs."',
      glow_vein_cavern: 'Gregory: "The blue moss hums in four-beat time here... strangely soothing."',
      reliquary: 'Gregory: "Careful—that zealot\'s censer smells far too much like raw cellar spores."',
      guardroom: 'Gregory: "Even forgotten jailers left candles lit for someone."',
      filing_sluice: 'Gregory: "Four-hundred-year-old wax seals... the abbey records never mentioned this."'
    },
    romanceLine: `"I took a vow of celibacy, yet sharing glowing blue moss with you feels suspiciously like a miracle."`
  }
};

// Enemy Templates with Relative Cunning Ratings for CHA-Scaled "Read the Room" Intents
const ENEMY_TEMPLATES = {
  chute_crawler: {
    name: 'Starving Chute-Crawler', sprite: 'crawler', baseAp: 1, minR: 1, maxR: 1, cunning: 1,
    maxHp: 12, maxMn: 6, dmg: 3, specDmg: 5, role: 'front', basicMove: 'Hungry Nip', specMove: 'Shell Lunge',
    spareLine: 'The starving crawler tucks its antennae in, chirps softly, and skitters down a drainpipe.'
  },
  ogre: {
    name: 'Soup-Spoon Ogre', scavengeMat: 'ogre_tallow', sprite: 'ogre', baseAp: 2, minR: 1, maxR: 1, pushSpec: true, cunning: 2,
    maxHp: 30, maxMn: 12, dmg: 5, specDmg: 10, role: 'front', basicMove: 'Ladle Swipe', specMove: 'Ladle Slam',
    spareLine: 'The Ogre lowers his ladle, mumbles about burning his turnips, and shuffles back to his pot!'
  },
  crawler: {
    name: 'Armored Crawler', scavengeMat: 'crawler_chitin', sprite: 'crawler', baseAp: 1, minR: 1, maxR: 1, cunning: 2,
    maxHp: 22, maxMn: 10, dmg: 5, specDmg: 8, role: 'front', basicMove: 'Chitin Bite', specMove: 'Shell Rush',
    spareLine: 'The Armored Crawler curls into a calm blue-dusted ball and rolls peacefully out of the hall.'
  },
  brute: {
    name: 'Pit Guard', scavengeMat: 'raw_iron', sprite: 'brute', baseAp: 2, minR: 1, maxR: 1, pushSpec: true, cunning: 3,
    maxHp: 26, maxMn: 10, dmg: 5, specDmg: 9, role: 'front', basicMove: 'Club Bash', specMove: 'Shield Ram',
    spareLine: 'The Pit Guard drops his club with a sigh. "Honestly, they don\'t pay me enough for this pit."'
  },
  spitter: {
    name: 'Spore-Spitter', scavengeMat: 'spitter_bile', sprite: 'spitter', baseAp: 2, minR: 1, maxR: 3, cunning: 3,
    maxHp: 18, maxMn: 12, dmg: 4, specDmg: 7, drainAtk: 3, role: 'back', basicMove: 'Spore Glob', specMove: 'Mind Haze',
    spareLine: 'The Spore-Spitter exhales a harmless puff of blue mist and retreats quietly into the pipes.'
  },
  sniper: {
    name: 'Crossbow Rat', sprite: 'sniper', baseAp: 2, minR: 2, maxR: 4, cunning: 3,
    maxHp: 16, maxMn: 10, dmg: 5, specDmg: 9, role: 'back', basicMove: 'Snap Shot', specMove: 'Kneecapper',
    spareLine: 'The Crossbow Rat unstrings its bow, tips its cap, and vanishes into a wall grate!'
  },
  clerk: {
    name: 'Royal Jailer', sprite: 'clerk', baseAp: 2, minR: 1, maxR: 3, cunning: 4,
    maxHp: 20, maxMn: 14, dmg: 4, specDmg: 7, drainAtk: 4, role: 'back', basicMove: 'Keyring Jab', specMove: 'Iron Shackle',
    spareLine: 'The Jailer waves a damp handkerchief. "Mercy! Take the key—I\'m retiring upstairs!"'
  },
  zealot: {
    name: 'Reliquary Zealot', scavengeMat: 'raw_iron', sprite: 'zealot', baseAp: 2, minR: 1, maxR: 2, cunning: 4,
    maxHp: 32, maxMn: 14, dmg: 5, specDmg: 10, drainAtk: 3, role: 'front', basicMove: 'Censer Strike', specMove: 'Ashen Rebuke',
    spareLine: 'The Zealot\'s censer goes cold; trembling, they kneel in silence and step aside.'
  },
  sweeper: {
    name: 'Clockwork Sweeper', scavengeMat: 'sun_brass', sprite: 'brute', baseAp: 2, minR: 1, maxR: 2, pushSpec: true, cunning: 4,
    maxHp: 38, maxMn: 14, dmg: 6, specDmg: 11, role: 'front', basicMove: 'Brass Sweep', specMove: 'Piston Shove',
    spareLine: 'The Clockwork Sweeper chimes twice in 4/4 time, folds its bronze arms, and powers down.'
  },
  harvester: {
    name: 'Cathedral Harvester', scavengeMat: 'spitter_bile', sprite: 'zealot', baseAp: 2, minR: 1, maxR: 3, cunning: 4,
    maxHp: 32, maxMn: 16, dmg: 6, specDmg: 10, drainAtk: 4, role: 'back', basicMove: 'Scraper Rod', specMove: 'Incense Plume',
    spareLine: 'The Harvester drops their moss-bag with a trembling sigh. "Keep the Sun-Brass—I\'m done scraping for the bishops."'
  },
  stalker: {
    name: 'Street Fungal-Stalker', scavengeMat: 'crawler_chitin', sprite: 'crawler', baseAp: 2, minR: 1, maxR: 1, cunning: 3,
    maxHp: 28, maxMn: 12, dmg: 6, specDmg: 10, role: 'front', basicMove: 'Tendril Rake', specMove: 'Spore Pounce',
    spareLine: 'The Fungal-Stalker dims its cyan crest and pads silently down a buried alley.'
  },
  auditor: {
    name: 'The Blind Warden', scavengeMat: 'sun_brass', sprite: 'auditor', baseAp: 2, minR: 1, maxR: 4, pushSpec: true, cunning: 6, isBoss: true,
    maxHp: 58, maxMn: 22, dmg: 6, specDmg: 11, drainAtk: 5, role: 'back', basicMove: 'Warden\'s Seal', specMove: 'Soul Toll',
    spareLine: 'The Blind Warden lowers its brass scales in eerie stillness—stepping aside from the humming stairs below.'
  }
};

const ENCOUNTERS = {
  tutorial_crawler: { title: 'The Chute Scavenger', isTutorial: true, heroTile: 2, enemyTiles: [3], terrainPreset: { 1: 'vent_hp', 4: 'grease' }, xp: 20, scraps: 8, drop: 'soup_pot', altDrops: ['squeaky_boots'], units: ['chute_crawler'] },
  ogre_toll: { title: 'The Soup-Spoon Toll', heroTile: 1, enemyTiles: [3, 5], terrainPreset: { 2: 'grease', 4: 'vent_hp' }, xp: 58, scraps: 18, drop: 'bent_ladle', altDrops: ['iron_clogs', 'larder_charm'], units: ['ogre', 'sniper'] },
  crawler_ambush: { title: 'Lumpy Pipe-Crawler Nest (3-Foe Ambush!)', heroTile: 3, enemyTiles: [1, 2, 4], xp: 64, scraps: 18, drop: 'swallowed_ring', altDrops: ['rat_leggings', 'fungal_hood'], units: ['crawler', 'chute_crawler', 'spitter'] },
  rat_pack: { title: 'Chute-Rat Ambush Pack (3 Foes)', heroTile: 2, enemyTiles: [3, 4, 5], xp: 64, scraps: 22, drop: 'meat_hook', altDrops: ['long_sling', 'battering_shield'], units: ['chute_crawler', 'sniper', 'sniper'] },
  clerk_blockade: { title: 'The Gatekeeper\'s Watch', heroTile: 2, enemyTiles: [3, 5], xp: 62, scraps: 20, drop: 'clerk_amulet', altDrops: ['damp_greaves', 'brawn_band'], units: ['brute', 'clerk'] },
  b1_turnkey_guard: { title: 'Iron Sluice-Gate Watch', heroTile: 1, enemyTiles: [3, 5], terrainPreset: { 2: 'high_ground', 4: 'spikes' }, xp: 52, scraps: 16, drop: 'damp_greaves', altDrops: ['battering_shield', 'brawn_band'], units: ['brute', 'sniper'] },
  b2_crypt_threshold: { title: 'Singing Culvert Pack', heroTile: 2, enemyTiles: [3, 4, 5], terrainPreset: { 2: 'moss_mn', 4: 'low_ground' }, xp: 74, scraps: 22, drop: 'fungal_hood', altDrops: ['echo_mandolin', 'swallowed_ring'], units: ['chute_crawler', 'crawler', 'spitter'] },
  m1_gauntlet_light: { title: 'Cellblock Shift (Diverted)', heroTile: 2, enemyTiles: [3, 5], terrainPreset: { 1: 'spikes', 4: 'high_ground' }, xp: 56, scraps: 18, drop: 'brawn_band', altDrops: ['damp_greaves', 'iron_clogs'], units: ['brute', 'sniper'] },
  m1_gauntlet_full: { title: 'Cellblock Shift Patrol (Full Alert!)', heroTile: 2, enemyTiles: [3, 4, 5], terrainPreset: { 1: 'spikes', 4: 'high_ground' }, xp: 76, scraps: 24, drop: 'battering_shield', altDrops: ['damp_greaves', 'brawn_band'], units: ['brute', 'brute', 'sniper'] },
  m1_vault_wardens: { title: 'The Vault Wardens', heroTile: 2, enemyTiles: [3, 5], terrainPreset: { 2: 'high_ground', 5: 'spikes' }, fragilePillarTile: 4, xp: 72, scraps: 22, drop: 'clerk_amulet', altDrops: ['ram_pole', 'iron_clogs'], units: ['brute', 'clerk'] },
  m2_catacomb_pack: { title: 'Humming Catacomb Ambush', heroTile: 2, enemyTiles: [3, 5], terrainPreset: { 1: 'moss_mn', 4: 'low_ground' }, pulsingCatacomb: true, xp: 66, scraps: 20, drop: 'swallowed_ring', altDrops: ['fungal_hood', 'echo_mandolin'], units: ['crawler', 'spitter'] },
  m2_harvester_check: { title: 'Church Harvester Checkpoint', heroTile: 2, enemyTiles: [3, 5], terrainPreset: { 3: 'moss_mn', 5: 'low_ground' }, xp: 82, scraps: 26, drop: 'relic_censer', altDrops: ['clerk_amulet', 'fungal_hood'], units: ['crawler', 'zealot'] },
  cellblock_patrol: { title: 'Iron Cellblock Patrol', heroTile: 2, enemyTiles: [3, 4, 5], xp: 70, scraps: 22, drop: 'battering_shield', altDrops: ['damp_greaves', 'brawn_band'], units: ['brute', 'brute', 'sniper'] },
  s1_lookouts: { title: 'Grease-Grate Lookouts', heroTile: 1, enemyTiles: [3, 5], terrainPreset: { 2: 'grease', 4: 'vent_hp' }, xp: 48, scraps: 16, drop: 'meat_hook', altDrops: ['squeaky_boots', 'bakers_apron'], units: ['chute_crawler', 'sniper'] },
  s3_gallery_scout: { title: 'Incense-Choked Gallery', heroTile: 2, enemyTiles: [4, 5], terrainPreset: { 2: 'moss_mn', 4: 'low_ground' }, xp: 58, scraps: 18, drop: 'fungal_hood', altDrops: ['swallowed_ring', 'echo_mandolin'], units: ['crawler', 'spitter'] },
  r4_veteran_duel: { title: 'The Veteran\'s Honor Bout (1v1)', heroTile: 2, enemyTiles: [4], terrainPreset: { 1: 'high_ground', 3: 'spikes' }, xp: 75, scraps: 24, drop: 'margaret_signet', altDrops: ['battering_shield'], units: ['brute'] },
  heist_guards: { title: 'The Smugglers\' Heist', heroTile: 2, enemyTiles: [3, 5], xp: 75, scraps: 25, drop: 'ted_barrel', altDrops: ['parrying_cleaver', 'long_sling'], units: ['brute', 'sniper'] },
  reliquary_boss: { title: 'The Soot-Stained Reliquary', heroTile: 2, enemyTiles: [3, 5], xp: 85, scraps: 28, drop: 'relic_censer', altDrops: ['drain_halberd'], units: ['zealot', 'spitter'] },
  ch2_harvester_patrol: { title: 'Cathedral Harvester Patrol', heroTile: 2, enemyTiles: [3, 5], terrainPreset: { 2: 'brass_vent', 4: 'high_ground' }, xp: 92, scraps: 32, drop: 'sunbrass_buckler', altDrops: ['harvester_hood', 'provision_belt'], units: ['stalker', 'harvester'] },
  ch2_sweeper_ambush: { title: 'Clockwork Sweeper Watch', heroTile: 1, enemyTiles: [3, 5], terrainPreset: { 2: 'high_ground', 4: 'brass_vent' }, xp: 96, scraps: 34, drop: 'sunbrass_buckler', altDrops: ['guild_staff', 'drain_halberd'], units: ['sweeper', 'harvester'] },
  b3_foundry_gate: { title: 'Molten Sluice Automatons', heroTile: 1, enemyTiles: [3, 5], terrainPreset: { 2: 'scorched', 4: 'spikes' }, xp: 108, scraps: 38, drop: 'guild_staff', altDrops: ['sunbrass_buckler', 'provision_belt'], units: ['sweeper', 'stalker'] },
  ch2_foundry_watch: { title: 'Foundry Automaton Watch', heroTile: 2, enemyTiles: [3, 4, 5], terrainPreset: { 1: 'spikes', 3: 'scorched' }, xp: 118, scraps: 42, drop: 'guild_staff', altDrops: ['sunbrass_buckler'], units: ['sweeper', 'stalker', 'harvester'] },
  auditor_boss: { title: 'The Blind Warden', isBoss: true, heroTile: 2, enemyTiles: [3, 5], terrainPreset: { 1: 'high_ground', 3: 'moss_mn', 5: 'spikes' }, xp: 150, scraps: 60, drop: 'drain_halberd', altDrops: ['relic_censer'], units: ['brute', 'auditor'] }
};

const ACH_DEF = [
  { id: 'ch1_clear', name: 'Past the Blind Gate', desc: 'Defeat The Blind Warden and clear Chapter I.' },
  { id: 'ironman_clear', name: 'Still Standing', desc: 'Clear Chapter I in Hardcore or No Appeals mode.' },
  { id: 'moss_guide', name: 'Culinary Visionary', desc: 'Discover all 4 Chapter I moss varieties.' },
  { id: 'heartbreaker', name: 'Vault Heartbreaker', desc: 'Share a deadpan romantic moment with a companion.' },
  { id: 'full_cabinet', name: 'Unlikely Fellowship', desc: 'Bond with both Rocco and Brother Gregory.' }
];

// Forward-Compatible Crafting & Gathering Materials (Ch. 1 Gathering -> Ch. 2 Blacksmith & Moss-Witch)
const MATERIALS = {
  raw_iron: { id: 'raw_iron', name: 'Raw Iron', tier: 1, kind: 'metal', price: 8, desc: 'Rough iron chipped from cellar seams. Used by Gort the Blacksmith for +1 gear upgrades.' },
  sun_brass: { id: 'sun_brass', name: 'Sun-Brass', tier: 2, kind: 'metal', price: 18, desc: 'Ancient golden alloy from the Buried Streets. Used for +2 gear upgrades.' },
  singing_stone: { id: 'singing_stone', name: 'Singing Stone', tier: 3, kind: 'metal', price: 36, desc: 'Resonant shard from the deep Vaults. Used for Masterwork forging.' },
  crawler_chitin: { id: 'crawler_chitin', name: 'Crawler Chitin', tier: 1, kind: 'alchemy', price: 7, desc: 'Tough shell plate. Brewed with moss for heavy Block tonics.' },
  spitter_bile: { id: 'spitter_bile', name: 'Spitter Bile', tier: 1, kind: 'alchemy', price: 8, desc: 'Glowing spore-fluid. Brewed with moss for Manergy-draining brews.' },
  ogre_tallow: { id: 'ogre_tallow', name: 'Ogre Tallow', tier: 1, kind: 'alchemy', price: 9, desc: 'Rich kitchen grease. Brewed with moss for Satiety & power draughts.' }
};
