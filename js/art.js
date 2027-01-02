// Master PNG Toggle: set to true when final calibrated PNG batches are ready
const ENABLE_PNG_ART = false;       // Legacy global toggle (kept false for missing enemy/tile PNGs)
const ENABLE_BG_ART = true;         // Enable all 19 finished hand-inked panoramic WebP backgrounds
const BG_ART_EXT = 'webp';
const ASSET_VER = 'm9_7';
const ENABLE_PNG_SPRITES = true;    // Enabled: 8 Ch. I enemies + 4 secret/relic WebPs
const ENABLE_PNG_TILES = true;      // Enabled: 8 Ch. I & II floor terrain plate WebPs

const AVAILABLE_DISTRICT_ART = new Set(['cellblocks', 'crypts', 'foundry', 'sluices', 'square']);
const AVAILABLE_SCENE_ART = new Set([
  'auditor_boss', 'black_market', 'ch1_to_ch2_stairs', 'ch2_square_hub', 'court', 'drop_zone',
  'guardroom', 'iron_seam', 'm2_step5', 'ogre_toll',
  'paperwork', 'pipe_heist', 'reliquary', 'sanctuary', 'shrine'
]);
const AVAILABLE_ENEMY_ART = new Set(['auditor', 'brute', 'clerk', 'crawler', 'ogre', 'sniper', 'spitter', 'zealot']);
const AVAILABLE_TILE_ART = new Set(['brass_vent', 'grease', 'high_ground', 'low_ground', 'moss_mn', 'scorched', 'spikes', 'vent_hp']);
const AVAILABLE_PROLOGUE_ART = new Set([
  'knight_1', 'knight_2', 'knight_3',
  'rogue_1', 'rogue_2', 'rogue_3',
  'bard_1', 'bard_2', 'bard_3',
  'priest_1', 'priest_2', 'true_priest_3', 'anti_priest_3'
]);
const AVAILABLE_HERO_ART = {
  knight:      new Set(['human', 'dwarf', 'elf', 'orc']),
  rogue:       new Set(['human', 'dwarf', 'elf', 'orc']),
  bard:        new Set(['human', 'dwarf', 'elf', 'orc']),
  true_priest: new Set(['human', 'dwarf', 'elf', 'orc']),
  anti_priest: new Set(['human', 'dwarf', 'elf', 'orc'])
};
const HERO_POSES = ['idle', 'attack_melee', 'attack_heavy', 'attack_ranged', 'guard', 'vault_leap', 'hurt', 'exhausted'];

const AVAILABLE_GEAR_ART = {
  // Headgear (3)
  soup_pot:         'assets/art/gear/head/soup_pot.webp',
  fungal_hood:      'assets/art/gear/head/fungal_hood.webp',
  harvester_hood:   'assets/art/gear/head/harvester_hood.webp',
  // Body (3 — expedition_pack also renders behind hero!)
  expedition_pack:  'assets/art/gear/body/expedition_pack.webp',
  bakers_apron:     'assets/art/gear/body/bakers_apron.webp',
  patchwork_mail:   'assets/art/gear/body/patchwork_mail.webp',
  // Main-Hand Weapons (13)
  chipped_sword:    'assets/art/gear/weapons/chipped_sword.webp',
  pie_shiv:         'assets/art/gear/weapons/pie_shiv.webp',
  pastry_knife:     'assets/art/gear/weapons/pastry_knife.webp',
  iron_censer:      'assets/art/gear/weapons/iron_censer.webp',
  relic_censer:     'assets/art/gear/weapons/relic_censer.webp',
  cracked_lute:     'assets/art/gear/weapons/cracked_lute.webp',
  echo_mandolin:    'assets/art/gear/weapons/echo_mandolin.webp',
  gamblers_cane:    'assets/art/gear/weapons/gamblers_cane.webp',
  long_sling:       'assets/art/gear/weapons/long_sling.webp',
  bent_ladle:       'assets/art/gear/weapons/bent_ladle.webp',
  drain_halberd:    'assets/art/gear/weapons/drain_halberd.webp',
  ram_pole:         'assets/art/gear/weapons/ram_pole.webp',
  guild_staff:      'assets/art/gear/weapons/guild_staff.webp',
  // Off-Hand Weapons & Shields (4 live; 4 remaining in Batch C2)
  tin_lid:          'assets/art/gear/weapons/tin_lid.webp',
  stolen_fork:      'assets/art/gear/weapons/stolen_fork.webp',
  pipe_kazoo:       'assets/art/gear/weapons/pipe_kazoo.webp',
  parrying_cleaver: 'assets/art/gear/weapons/parrying_cleaver.webp'
};

// Split front/back wearable headgear layers (head sits INSIDE helmet/hood!)
const AVAILABLE_GEAR_LAYERS = {
  soup_pot:       { front: 'assets/art/gear/head/soup_pot_front.webp',       back: 'assets/art/gear/head/soup_pot_back.webp' },
  fungal_hood:    { front: 'assets/art/gear/head/fungal_hood_front.webp',    back: 'assets/art/gear/head/fungal_hood_back.webp' },
  harvester_hood: { front: 'assets/art/gear/head/harvester_hood_front.webp', back: 'assets/art/gear/head/harvester_hood_back.webp' }
};

// Calibrated modular attachment pivots (1H weapons proportioned naturally; 2H shafts span both hands!)
const GEAR_ANCHOR_META = {
  soup_pot:         { slot: 'head',     size: 0.174, px: 0.50, py: 0.56, rot: -3, fb: 'helm',   wearable: true },
  fungal_hood:      { slot: 'head',     size: 0.232, px: 0.54, py: 0.44, rot: 0,  fb: 'helm',   wearable: true },
  harvester_hood:   { slot: 'head',     size: 0.242, px: 0.55, py: 0.46, rot: 0,  fb: 'helm',   wearable: true },
  expedition_pack:  { slot: 'back',     size: 0.36,  px: 0.55, py: 0.50, rot: 0,  fb: 'pack',   wearable: true, flipX: true },
  bakers_apron:     { slot: 'body',     size: 0.40,  px: 0.50, py: 0.50, rot: 0,  fb: 'armor',  wearable: false },
  patchwork_mail:   { slot: 'body',     size: 0.40,  px: 0.50, py: 0.50, rot: 0,  fb: 'armor',  wearable: false },
  // 1-Handed Main-Hand Weapons
  chipped_sword:    { slot: 'mainHand', size: 0.38,  px: 0.22, py: 0.78, rot: 0,  fb: 'sword',  wearable: true },
  pie_shiv:         { slot: 'mainHand', size: 0.24,  px: 0.26, py: 0.74, rot: 0,  fb: 'knife',  wearable: true },
  pastry_knife:     { slot: 'mainHand', size: 0.28,  px: 0.25, py: 0.75, rot: 0,  fb: 'knife',  wearable: true },
  iron_censer:      { slot: 'mainHand', size: 0.36,  px: 0.34, py: 0.12, rot: 0,  fb: 'censer', wearable: true, rangedStyle: true },
  relic_censer:     { slot: 'mainHand', size: 0.38,  px: 0.29, py: 0.16, rot: 0,  fb: 'censer', wearable: true, rangedStyle: true },
  cracked_lute:     { slot: 'mainHand', size: 0.42,  px: 0.56, py: 0.44, rot: 18, fb: 'lute',   wearable: true, rangedStyle: true },
  echo_mandolin:    { slot: 'mainHand', size: 0.40,  px: 0.56, py: 0.44, rot: 18, fb: 'lute',   wearable: true, rangedStyle: true },
  gamblers_cane:    { slot: 'mainHand', size: 0.44,  px: 0.74, py: 0.22, rot: 15, fb: 'dice',   wearable: true },
  long_sling:       { slot: 'mainHand', size: 0.31,  px: 0.20, py: 0.80, rot: 0,  fb: 'sling',  wearable: true, rangedStyle: true },
  // 2-Handed Weapons (artAng & span drive dynamic two-point gripping straight through BOTH fists!)
  bent_ladle:       { slot: 'mainHand', size: 0.64,  px: 0.39, py: 0.61, rot: 0,  artAng: -48.0, span: 0.58, fb: 'ladle', wearable: true, twoHanded: true },
  drain_halberd:    { slot: 'mainHand', size: 0.72,  px: 0.40, py: 0.60, rot: 0,  artAng: -42.6, span: 0.56, fb: 'sword', wearable: true, twoHanded: true },
  ram_pole:         { slot: 'mainHand', size: 0.66,  px: 0.38, py: 0.62, rot: 0,  artAng: -43.9, span: 0.56, fb: 'sword', wearable: true, twoHanded: true },
  guild_staff:      { slot: 'mainHand', size: 0.68,  px: 0.40, py: 0.60, rot: 0,  artAng: -45.4, span: 0.58, fb: 'wave',  wearable: true, twoHanded: true, rangedStyle: true },
  // Off-Hand Weapons & Shields
  tin_lid:          { slot: 'offHand',  size: 0.25,  px: 0.50, py: 0.50, rot: 0,  fb: 'shield', wearable: true, isShield: true },
  stolen_fork:      { slot: 'offHand',  size: 0.25,  px: 0.27, py: 0.73, rot: -8, fb: 'knife',  wearable: true },
  pipe_kazoo:       { slot: 'offHand',  size: 0.23,  px: 0.32, py: 0.68, rot: 8,  fb: 'frog',   wearable: true },
  parrying_cleaver: { slot: 'offHand',  size: 0.27,  px: 0.26, py: 0.74, rot: 0,  fb: 'knife',  wearable: true },
  meat_hook:        { slot: 'offHand',  size: 0.28,  px: 0.26, py: 0.74, rot: 0,  fb: 'hook',   wearable: true },
  tattered_hymnal:  { slot: 'offHand',  size: 0.24,  px: 0.50, py: 0.50, rot: 0,  fb: 'mana',   wearable: true, noHandClip: true },
  battering_shield: { slot: 'offHand',  size: 0.27,  px: 0.50, py: 0.50, rot: 0,  fb: 'shield', wearable: true, isShield: true },
  sunbrass_buckler: { slot: 'offHand',  size: 0.27,  px: 0.50, py: 0.50, rot: 0,  fb: 'shield', wearable: true, isShield: true }
};

// Visually calibrated normalized (0..1) pose anchors (M9.7: dome-calibrated helmets + 2-point 2H kinematics!)
const HERO_POSE_ANCHORS = {
  idle: {
    head:     { x: 0.515, y: 0.114, rot:   0, s: 1.00 },
    mainHand: { x: 0.680, y: 0.330, rot:  -6, s: 1.00 },
    offHand:  { x: 0.450, y: 0.375, rot: -10, s: 0.96 },
    twoHand:  { x: 0.565, y: 0.352, rot:  30, s: 1.00 },
    back:     { x: 0.365, y: 0.355, rot:  -4, s: 1.00 }
  },
  attack_melee: {
    head:     { x: 0.520, y: 0.124, rot:   4, s: 1.00 },
    mainHand: { x: 0.822, y: 0.272, rot:  36, s: 1.04 },
    offHand:  { x: 0.275, y: 0.435, rot: -20, s: 0.95 },
    twoHand:  { x: 0.560, y: 0.340, rot:  32, s: 1.04 },
    back:     { x: 0.325, y: 0.355, rot:  12, s: 1.00 }
  },
  attack_heavy: {
    head:     { x: 0.530, y: 0.126, rot:   2, s: 1.00 },
    mainHand: { x: 0.680, y: 0.245, rot: -32, s: 1.04 },
    offHand:  { x: 0.625, y: 0.280, rot: -18, s: 0.92 },
    twoHand:  { x: 0.655, y: 0.262, rot: -14, s: 1.06 },
    back:     { x: 0.375, y: 0.365, rot:  -6, s: 1.00 }
  },
  attack_ranged: {
    head:     { x: 0.505, y: 0.118, rot:   0, s: 1.00 },
    mainHand: { x: 0.235, y: 0.265, rot: -28, s: 1.00 },
    offHand:  { x: 0.795, y: 0.350, rot:   8, s: 0.95 },
    twoHand:  { x: 0.520, y: 0.340, rot:  24, s: 1.02 },
    back:     { x: 0.375, y: 0.355, rot:  -4, s: 1.00 }
  },
  guard: {
    head:     { x: 0.532, y: 0.144, rot:   3, s: 1.00 },
    mainHand: { x: 0.285, y: 0.455, rot: -30, s: 0.96 },
    offHand:  { x: 0.685, y: 0.335, rot:   0, s: 1.06 },
    twoHand:  { x: 0.465, y: 0.405, rot:  22, s: 1.02 },
    back:     { x: 0.350, y: 0.380, rot:   6, s: 1.00 }
  },
  vault_leap: {
    head:     { x: 0.525, y: 0.118, rot:   8, s: 1.00 },
    mainHand: { x: 0.755, y: 0.330, rot:  22, s: 1.00 },
    offHand:  { x: 0.260, y: 0.455, rot: -25, s: 0.95 },
    twoHand:  { x: 0.530, y: 0.390, rot:  28, s: 1.02 },
    back:     { x: 0.390, y: 0.350, rot:  16, s: 0.95 }
  },
  hurt: {
    head:     { x: 0.475, y: 0.114, rot: -12, s: 1.00 },
    mainHand: { x: 0.755, y: 0.310, rot: -28, s: 0.95 },
    offHand:  { x: 0.250, y: 0.495, rot: -35, s: 0.95 },
    twoHand:  { x: 0.515, y: 0.385, rot:  14, s: 1.00 },
    back:     { x: 0.340, y: 0.370, rot: -14, s: 1.00 }
  },
  exhausted: {
    head:     { x: 0.542, y: 0.136, rot:  12, s: 1.00 },
    mainHand: { x: 0.635, y: 0.515, rot:  92, s: 0.96 },
    offHand:  { x: 0.365, y: 0.500, rot:  48, s: 0.96 },
    twoHand:  { x: 0.500, y: 0.515, rot:  65, s: 1.00 },
    back:     { x: 0.375, y: 0.365, rot:  14, s: 1.00 }
  }
};

const HERO_RACE_OFFSETS = {
  human: { headDx:  0.000, headDy: 0.000, headS: 1.00, guardOffDx:  0.000, guardOffDy:  0.000 },
  dwarf: { headDx: -0.006, headDy: 0.016, headS: 1.18, guardOffDx:  0.025, guardOffDy:  0.030 },
  elf:   { headDx: -0.006, headDy: 0.000, headS: 0.99, guardOffDx: -0.010, guardOffDy: -0.010 },
  orc:   { headDx:  0.010, headDy: 0.004, headS: 1.00, guardOffDx:  0.020, guardOffDy:  0.000 }
};

const HERO_CLASS_RACE_RIG = {
  knight_human     : { hDx: 0.009, hDy: 0.024, hS:0.95, mDx:-0.007, mDy: 0.034, oDx:-0.010, oDy: 0.031, fR:0.032, y1:0.924 },
  knight_dwarf     : { hDx: 0.001, hDy: 0.030, hS:1.06, mDx: 0.043, mDy: 0.063, oDx:-0.032, oDy: 0.070, fR:0.038, y1:0.926 },
  knight_elf       : { hDx: 0.005, hDy: 0.028, hS:0.95, mDx:-0.007, mDy: 0.034, oDx:-0.010, oDy: 0.031, fR:0.032, y1:0.924 },
  knight_orc       : { hDx: 0.011, hDy: 0.031, hS:0.94, mDx: 0.009, mDy: 0.033, oDx:-0.010, oDy: 0.030, fR:0.038, y1:0.926 },
  rogue_human      : { hDx: 0.017, hDy:-0.005, hS:1.08, mDx:-0.012, mDy:-0.005, oDx: 0.018, oDy:-0.018, fR:0.032, y1:0.964 },
  rogue_dwarf      : { hDx: 0.004, hDy: 0.024, hS:1.29, mDx: 0.050, mDy: 0.070, oDx:-0.032, oDy: 0.077, fR:0.038, y1:0.941 },
  rogue_elf        : { hDx: 0.001, hDy:-0.004, hS:0.99, mDx:-0.005, mDy: 0.002, oDx: 0.018, oDy:-0.011, fR:0.032, y1:0.970 },
  rogue_orc        : { hDx: 0.028, hDy:-0.003, hS:0.98, mDx: 0.056, mDy: 0.022, oDx:-0.160, oDy: 0.185, fR:0.038, y1:0.964 },
  bard_human       : { hDx:-0.001, hDy:-0.001, hS:1.05, mDx: 0.014, mDy: 0.003, oDx: 0.018, oDy:-0.010, fR:0.032, y1:0.964 },
  bard_dwarf       : { hDx:-0.003, hDy: 0.009, hS:1.32, mDx: 0.079, mDy: 0.063, oDx:-0.032, oDy: 0.070, fR:0.038, y1:0.963 },
  bard_elf         : { hDx:-0.005, hDy:-0.003, hS:0.99, mDx:-0.001, mDy:-0.013, oDx: 0.018, oDy:-0.026, fR:0.032, y1:0.962 },
  bard_orc         : { hDx: 0.007, hDy:-0.013, hS:0.99, mDx: 0.069, mDy: 0.008, oDx:-0.010, oDy:-0.007, fR:0.038, y1:0.963 },
  true_priest_human: { hDx:-0.003, hDy:-0.003, hS:0.98, mDx:-0.013, mDy: 0.002, oDx: 0.018, oDy:-0.011, fR:0.032, y1:0.964 },
  true_priest_dwarf: { hDx:-0.006, hDy: 0.002, hS:1.32, mDx: 0.064, mDy: 0.066, oDx:-0.032, oDy: 0.073, fR:0.038, y1:0.963 },
  true_priest_elf  : { hDx:-0.005, hDy:-0.002, hS:1.01, mDx:-0.001, mDy:-0.025, oDx: 0.018, oDy:-0.038, fR:0.032, y1:0.964 },
  true_priest_orc  : { hDx: 0.012, hDy:-0.003, hS:0.98, mDx: 0.051, mDy: 0.007, oDx:-0.010, oDy:-0.008, fR:0.038, y1:0.964 },
  anti_priest_human: { hDx: 0.016, hDy: 0.017, hS:1.01, mDx: 0.005, mDy: 0.016, oDx: 0.018, oDy: 0.003, fR:0.032, y1:0.942 },
  anti_priest_dwarf: { hDx:-0.002, hDy: 0.023, hS:1.28, mDx: 0.074, mDy: 0.057, oDx:-0.032, oDy: 0.064, fR:0.038, y1:0.941 },
  anti_priest_elf  : { hDx:-0.009, hDy:-0.006, hS:1.05, mDx:-0.006, mDy:-0.004, oDx: 0.018, oDy:-0.017, fR:0.032, y1:0.967 },
  anti_priest_orc  : { hDx: 0.027, hDy:-0.004, hS:1.00, mDx: 0.065, mDy: 0.014, oDx:-0.138, oDy: 0.177, fR:0.038, y1:0.964 }
};

// Exact pose overrides where individual hero sheets use mirrored/hip-hanging hand postures
const HERO_POSE_OVERRIDES = {
  'rogue_orc:idle':             { offHand:  { x: 0.290, y: 0.560, rot: -26, s: 0.95 } },
  'anti_priest_orc:idle':       { offHand:  { x: 0.312, y: 0.552, rot: -24, s: 0.95 } },
  'anti_priest_elf:attack_heavy': {
    mainHand: { x: 0.355, y: 0.215, rot: -55, s: 1.04 },
    offHand:  { x: 0.335, y: 0.245, rot: -45, s: 0.92 },
    twoHand:  { x: 0.345, y: 0.230, rot: -48, s: 1.06 }
  },
  'anti_priest_orc:attack_heavy': {
    mainHand: { x: 0.365, y: 0.215, rot: -55, s: 1.04 },
    offHand:  { x: 0.345, y: 0.255, rot: -45, s: 0.92 },
    twoHand:  { x: 0.355, y: 0.235, rot: -48, s: 1.06 }
  },
  'true_priest_dwarf:attack_heavy': {
    mainHand: { x: 0.720, y: 0.235, rot: -15, s: 1.04 },
    offHand:  { x: 0.295, y: 0.235, rot: -45, s: 0.96 },
    twoHand:  { x: 0.510, y: 0.235, rot:  -8, s: 1.06 }
  }
};

// ==================== UNIVERSAL ACTOR SCALE & GROUND-PLANE SYSTEM (M9.4.3) ====================
// All Heroes & Enemies share viewBox="-64 -76 128 130" with boots/ground-shadow pinned to y=+50.
// Any future race or monster automatically inherits humanoid 1.00 height & grounded boots!
const SCENE_FLOOR_Y = 314;
const HERO_RACE_VISUAL_SCALE = {
  dwarf: 0.92,
  human: 1.02,
  elf:   1.06,
  orc:   1.13
};
const ENEMY_VISUAL_SCALE = {
  crawler:   0.66,  // Low chitin bug
  sniper:    0.72,  // Compact rat archer
  stalker:   0.88,  // Crouching fungal stalker
  spitter:   0.92,  // Spore mushroom
  clerk:     0.98,  // Humanoid jailer
  zealot:    1.08,  // Hooded zealot (staff rises above hood)
  harvester: 1.08,  // Cathedral harvester
  brute:     1.14,  // Heavy armored Pit Guard
  sweeper:   1.18,  // Heavy clockwork sweeper
  ogre:      1.30,  // Hulking Ogre (ladle rises above head)
  auditor:   1.40   // Towering Blind Warden Boss
};

function getHeroVisualScale(raceId) {
  return HERO_RACE_VISUAL_SCALE[raceId] || 1.02;
}
function getEnemyVisualScale(sprite) {
  return ENEMY_VISUAL_SCALE[sprite] || 1.00;
}
function getEnemySizeTier(sprite) {
  const sc = getEnemyVisualScale(sprite);
  if (sc >= 1.35) return 'boss';
  if (sc >= 1.18) return 'lg';
  if (sc <= 0.78) return 'sm';
  return 'md';
}

// Universal Exploration Scene Grounder: pins the actor's exact boot/shadow baseline onto floorY!
function placeStageActor(svgHtml, x, floorY = SCENE_FLOOR_Y, scale = 1.24) {
  if (!svgHtml) return '';
  let footY = 50;
  const fm = svgHtml.match(/data-foot-y="(-?[0-9.]+)"/);
  if (fm) {
    footY = parseFloat(fm[1]);
  } else if (svgHtml.includes('viewBox="-40 -40 80 85"')) {
    footY = 35; // svgCompanion
  } else if (svgHtml.includes('viewBox="-45 -48 90 98"')) {
    footY = 42; // svgNpc
  } else if (svgHtml.includes('viewBox="-45 -45 90 90"')) {
    footY = 42;
  }
  const ty = (floorY - footY * scale).toFixed(1);
  return `<g transform="translate(${x}, ${ty}) scale(${scale})">${stripSvgWrap(svgHtml)}</g>`;
}

const ArtPreloader = (() => {
  const cache = new Map();       // rawPath -> HTMLImageElement
  const blobUrls = new Map();    // rawPath -> blob:... RAM URL (0ms SVG/img paint!)
  const inFlight = new Set();
  const ready = new Set();
  const bgQueue = [];
  let activeBg = 0;
  let bgStarted = false;

  function normPath(raw) {
    if (!raw) return '';
    return String(raw).split('?')[0];
  }

  function versioned(raw) {
    const p = normPath(raw);
    if (!p) return '';
    if (p.startsWith('blob:') || p.startsWith('data:')) return p;
    return `${p}?v=${ASSET_VER}`;
  }

  // Returns instant RAM blob: URL if preloaded, otherwise cache-busted versioned URL!
  function url(raw) {
    const p = normPath(raw);
    if (!p) return '';
    return blobUrls.get(p) || versioned(p);
  }

  function fetchToBlob(p) {
    if (!p || blobUrls.has(p) || inFlight.has(p)) return;
    if (typeof fetch !== 'function' || typeof URL === 'undefined' || !URL.createObjectURL) return;
    if (typeof location !== 'undefined' && location.protocol === 'file:') return;
    inFlight.add(p);
    fetch(versioned(p), { cache: 'force-cache' })
      .then(res => (res.ok ? res.blob() : null))
      .then(blob => {
        if (blob) {
          blobUrls.set(p, URL.createObjectURL(blob));
          ready.add(p);
        }
      })
      .catch(() => {})
      .finally(() => inFlight.delete(p));
  }

  function loadOne(raw, highPriority = false, keepBlob = true) {
    const p = normPath(raw);
    if (!p) return;
    if (keepBlob) fetchToBlob(p);
    if (cache.has(p)) return;
    const img = new Image();
    img.decoding = 'async';
    if (highPriority && 'fetchPriority' in img) img.fetchPriority = 'high';
    const done = () => {
      ready.add(p);
      if (typeof img.decode === 'function') img.decode().catch(() => {});
    };
    img.onload = done;
    img.onerror = () => {};
    img.src = versioned(p);
    cache.set(p, img);
    if (img.complete && img.naturalWidth > 0) done();
  }

  function pumpBg() {
    while (activeBg < 4 && bgQueue.length > 0) {
      const p = normPath(bgQueue.shift());
      if (!p || cache.has(p)) continue;
      activeBg++;
      // Keep smaller sprites/gear/tiles in RAM blob cache too for 0ms swaps!
      if (p.includes('/heroes/') || p.includes('/gear/') || p.includes('/enemies/') || p.includes('/tiles/')) {
        fetchToBlob(p);
      }
      const img = new Image();
      img.decoding = 'async';
      const finish = (ok) => {
        if (ok) {
          ready.add(p);
          if (typeof img.decode === 'function') img.decode().catch(() => {});
        }
        activeBg--;
        setTimeout(pumpBg, 15);
      };
      img.onload = () => finish(true);
      img.onerror = () => finish(false);
      img.src = versioned(p);
      cache.set(p, img);
    }
  }

  function preloadNow(urls, keepBlob = true) {
    (urls || []).forEach(u => loadOne(u, true, keepBlob));
  }

  function queueBg(urls) {
    (urls || []).forEach(u => {
      const p = normPath(u);
      if (p && !cache.has(p) && !bgQueue.includes(p)) bgQueue.push(p);
    });
    pumpBg();
  }

  // Data-driven: automatically preloads ALL available Race x Class idle sprites + starter weapons!
  // Works automatically for Rogue, Bard, True Priest, Anti-Priest & any future additions!
  function preloadAllCreationAssets() {
    const urls = [];
    Object.entries(AVAILABLE_HERO_ART).forEach(([clsId, raceSet]) => {
      raceSet.forEach(rId => {
        urls.push(`assets/art/heroes/${clsId}_${rId}_idle.webp`);
      });
    });
    if (typeof CLASSES !== 'undefined') {
      Object.values(CLASSES).forEach(cls => {
        if (cls.starterWeapon && AVAILABLE_GEAR_ART[cls.starterWeapon]) urls.push(AVAILABLE_GEAR_ART[cls.starterWeapon]);
        if (cls.starterOffhand && AVAILABLE_GEAR_ART[cls.starterOffhand]) urls.push(AVAILABLE_GEAR_ART[cls.starterOffhand]);
      });
    }
    preloadNow(urls, true);
  }

  function preloadClassOpening(classKey) {
    const urls = ['assets/art/scenes/court.webp', 'assets/art/scenes/drop_zone.webp'];
    if (classKey === 'priest' || classKey === 'true_priest' || classKey === 'anti_priest') {
      urls.unshift(
        'assets/art/prologue/priest_1.webp',
        'assets/art/prologue/priest_2.webp',
        'assets/art/prologue/true_priest_3.webp',
        'assets/art/prologue/anti_priest_3.webp'
      );
    } else if (classKey) {
      urls.unshift(
        `assets/art/prologue/${classKey}_1.webp`,
        `assets/art/prologue/${classKey}_2.webp`,
        `assets/art/prologue/${classKey}_3.webp`
      );
    }
    preloadNow(urls, true);
  }

  function preloadHeroPoses(classId, raceId) {
    if (!classId || !raceId) return;
    if (AVAILABLE_HERO_ART[classId]?.has(raceId)) {
      const urls = HERO_POSES.map(p => `assets/art/heroes/${classId}_${raceId}_${p}.webp`);
      preloadNow(urls, true);
    }
  }

  function warmCoreAssets() {
    if (bgStarted) return;
    bgStarted = true;
    const list = [
      'assets/art/scenes/court.webp',
      'assets/art/scenes/drop_zone.webp',
      'assets/art/districts/sluices.webp',
      'assets/art/scenes/sanctuary.webp',
      'assets/art/enemies/crawler.webp',
      'assets/art/enemies/ogre.webp',
      'assets/art/enemies/sniper.webp',
      'assets/art/enemies/brute.webp',
      'assets/art/tiles/grease.webp',
      'assets/art/tiles/vent_hp.webp',
      'assets/art/tiles/spikes.webp',
      'assets/art/tiles/high_ground.webp',
      'assets/art/enemies/clerk.webp',
      'assets/art/enemies/spitter.webp',
      'assets/art/enemies/zealot.webp',
      'assets/art/enemies/auditor.webp',
      'assets/art/districts/cellblocks.webp',
      'assets/art/districts/crypts.webp',
      'assets/art/tiles/low_ground.webp',
      'assets/art/tiles/moss_mn.webp',
      'assets/art/secrets/loose_brick.webp',
      'assets/art/secrets/royal_turnip.webp',
      'assets/art/secrets/shrine_skull.webp',
      'assets/art/secrets/gravy_boat.webp',
      'assets/art/scenes/black_market.webp',
      'assets/art/scenes/ogre_toll.webp',
      'assets/art/scenes/pipe_heist.webp',
      'assets/art/scenes/paperwork.webp',
      'assets/art/scenes/guardroom.webp',
      'assets/art/scenes/iron_seam.webp',
      'assets/art/scenes/shrine.webp',
      'assets/art/scenes/reliquary.webp',
      'assets/art/scenes/m2_step5.webp',
      'assets/art/scenes/auditor_boss.webp',
      'assets/art/scenes/ch1_to_ch2_stairs.webp',
      ...Object.values(AVAILABLE_GEAR_ART),
      ...Object.values(AVAILABLE_GEAR_LAYERS).flatMap(o => [o.front, o.back]).filter(Boolean)
    ];
    queueBg(list);
  }

  function isReady(raw) {
    const p = normPath(raw);
    if (!p) return false;
    if (blobUrls.has(p) || ready.has(p)) return true;
    const im = cache.get(p);
    return !!(im && im.complete && im.naturalWidth > 0);
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('load', () => {
      setTimeout(() => {
        preloadAllCreationAssets();
        preloadClassOpening('knight');
        preloadHeroPoses('knight', 'human');
        warmCoreAssets();
      }, 220);
    });
  }

  return { url, preloadNow, queueBg, preloadAllCreationAssets, preloadClassOpening, preloadHeroPoses, warmCoreAssets, isReady };
})();

function getDistrictBgUrl(distId) {
  if (!ENABLE_BG_ART || !distId || !AVAILABLE_DISTRICT_ART.has(distId)) return null;
  return ArtPreloader.url(`assets/art/districts/${distId}.${BG_ART_EXT}`);
}

function getSceneBgUrl(sceneId) {
  if (!ENABLE_BG_ART) return null;
  if (sceneId && AVAILABLE_SCENE_ART.has(sceneId)) {
    return ArtPreloader.url(`assets/art/scenes/${sceneId}.${BG_ART_EXT}`);
  }
  const dId = (typeof state !== 'undefined' && state?.currentDistrict) ? state.currentDistrict : 'sluices';
  return getDistrictBgUrl(dId);
}

/* ============================================================================
   2. DISTINCT SVG STAT ICONS (BOLD OPEN EYE FOR WIS) & ARTWORK
   ============================================================================ */
function statIcon(k, size = 15) {
  const svgs = {
    // STR: Crossed Sword / Fist (Crimson)
    str: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"><path d="M4 20L19 5M15 4L20 4L20 9M4 5L19 20M9 4L4 4L4 9" stroke="#dc4c4c" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    // DEX: Winged Boot (Emerald)
    dex: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"><path d="M6 4V15L3 18V20H18V17L13 14V4H6Z" fill="#45b572" stroke="#0c1118" stroke-width="1.2"/><path d="M14 7L21 4L18 9L21 10L14 12" stroke="#86efac" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    // WIS: Bold Open Eye (Thick horizontal almond outline + bright cyan pupil)
    wis: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"><path d="M2 12C4.8 7 8.2 5 12 5C15.8 5 19.2 7 22 12C19.2 17 15.8 19 12 19C8.2 19 4.8 17 2 12Z" fill="#0d2230" stroke="#38bdf8" stroke-width="2.4" stroke-linejoin="round"/><circle cx="12" cy="12" r="4" fill="#38bdf8"/><circle cx="12" cy="12" r="1.6" fill="#e0f7ff"/></svg>`,
    // CHA: Comedy/Drama Mask (Gold)
    cha: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"><path d="M4 5C4 5 8 3 12 3C16 3 20 5 20 5V12C20 17 16 20 12 21C8 20 4 17 4 12V5Z" fill="#5e4414" stroke="#e0a84b" stroke-width="2"/><circle cx="9" cy="10" r="1.5" fill="#fde047"/><circle cx="15" cy="10" r="1.5" fill="#fde047"/><path d="M8.5 14.5C10 16.5 14 16.5 15.5 14.5" stroke="#fde047" stroke-width="2" stroke-linecap="round"/></svg>`
  };
  return `<span class="ico-inline">${svgs[k] || ''}</span>`;
}

const STAT_META = {
  str: { name: 'Strength', desc: 'Scales Heavy weapons • +1 Block on Guard per 2 STR • +2 HP moss/rest per 2 STR • Deterministic STR feats.' },
  dex: { name: 'Dexterity', desc: 'Scales Light/Finesse weapons • DEX 4+: Start combat with +1 💨 Sidestep & easier Wall Flee • Deterministic DEX feats.' },
  wis: { name: 'Wisdom', desc: 'Scales Relics & Guild Magic • +1 passive MN/turn per 3 WIS (off at 0 MN) • Pathway & Trap Intel • Deterministic WIS feats.' },
  cha: { name: 'Charisma', desc: 'Scales Bard gear • Reads Enemy Multi-AP Intents (Tier 3 = +2 Auto-Block/turn) • Merchant Discounts • Deterministic CHA persuasion.' }
};

function renderArtOrPng(pngPath, fallbackSvg) {
  if (!pngPath) return fallbackSvg;
  return fallbackSvg; // Ready for PNG asset drop-in in assets/art/ during Milestone 5+
}

function renderWeaponGraphic(itemId, side) {
  // side: 'main' (right hand, x > 0) or 'off' (left hand, x < 0, mirrored horizontally)
  if (!itemId) return '';
  const it = typeof ITEMS !== 'undefined' ? ITEMS[itemId] : null;
  if (!it) return '';
  const flip = side === 'off' ? 'transform="scale(-1, 1)"' : '';
  let g = '';

  if (itemId === 'chipped_sword') {
    g = `
      <polygon points="27,-22 33,-22 33,-6 30,-3 33,1 32,19 27,19" fill="#d8e1eb"/>
      <line x1="30" y1="-19" x2="30" y2="15" stroke="#94a3b8" stroke-width="1.2"/>
      <rect x="21" y="17" width="18" height="4" rx="1" fill="#e0a84b"/>
      <rect x="28" y="21" width="4" height="7" fill="#6b4c33"/>`;
  } else if (itemId === 'iron_censer' || itemId === 'relic_censer') {
    const isRare = itemId === 'relic_censer';
    const glow = isRare ? '#a774e8' : '#38bdf8';
    const body = isRare ? '#4a3d59' : '#8294a8';
    g = `
      <line x1="25" y1="16" x2="35" y2="2" stroke="#87502c" stroke-width="3" stroke-linecap="round"/>
      <line x1="35" y1="2" x2="35" y2="18" stroke="#e0a84b" stroke-width="2" stroke-dasharray="3 2"/>
      <polygon points="28,18 42,18 39,31 31,31" fill="${body}"/>
      <circle cx="35" cy="24" r="3.8" fill="${glow}" stroke="none"/>
      <path d="M35,15 Q39,9 34,4" fill="none" stroke="${glow}" stroke-width="1.8" opacity="0.65" stroke-linecap="round"/>`;
  } else if (itemId === 'cracked_lute' || itemId === 'echo_mandolin') {
    const isEcho = itemId === 'echo_mandolin';
    g = `
      <line x1="27" y1="18" x2="43" y2="-16" stroke="#7c4a26" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="29" cy="20" rx="10" ry="12" transform="rotate(24 29 20)" fill="${isEcho ? '#3a7c89' : '#c98a4b'}"/>
      <circle cx="29" cy="20" r="3.2" fill="#1e120a" stroke="none"/>
      ${isEcho ? `<circle cx="29" cy="20" r="6" fill="none" stroke="#38bdf8" stroke-width="1.2" opacity="0.8"/>` : ''}`;
  } else if (itemId === 'bent_ladle') {
    g = `
      <line x1="16" y1="28" x2="42" y2="-22" stroke="#64748b" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="42" cy="-24" rx="11" ry="7.5" transform="rotate(-24 42 -24)" fill="#94a3b8"/>
      <ellipse cx="42" cy="-24" rx="6" ry="3.8" transform="rotate(-24 42 -24)" fill="#475569" stroke="none"/>`;
  } else if (itemId === 'drain_halberd') {
    g = `
      <line x1="20" y1="36" x2="36" y2="-32" stroke="#7c5c3e" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M34,-28 L49,-20 Q46,-8 33,-10 Z" fill="#cbd5e1"/>
      <polygon points="34,-30 38,-40 41,-28" fill="#e2e8f0"/>
      <circle cx="32" cy="-16" r="5" fill="none" stroke="#e0a84b" stroke-width="2.5"/>`;
  } else if (itemId === 'pie_shiv') {
    g = `
      <polygon points="26,14 44,-6 37,16" fill="#e2e8f0"/>
      <line x1="30" y1="12" x2="41" y2="-2" stroke="#94a3b8" stroke-width="1.2"/>
      <rect x="22" y="13" width="11" height="3.5" transform="rotate(35 27 15)" fill="#e0a84b"/>
      <rect x="22" y="17" width="4.5" height="7" transform="rotate(35 24 20)" fill="#45b572"/>`;
  } else if (itemId === 'pastry_knife') {
    g = `
      <path d="M27,15 L45,-12 L42,-5 L45,-2 L40,4 L43,7 L34,17 Z" fill="#f1f5f9"/>
      <rect x="23" y="14" width="12" height="3.5" transform="rotate(30 28 16)" fill="#e0a84b"/>
      <rect x="23" y="18" width="4.5" height="7" transform="rotate(30 25 21)" fill="#6b4c33"/>`;
  } else if (itemId === 'stolen_fork') {
    g = `
      <line x1="24" y1="22" x2="37" y2="2" stroke="#cbd5e1" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M33,4 L41,-9 M36,6 L45,-6 M39,8 L48,-3" stroke="#f8fafc" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="37" cy="4" rx="5.5" ry="3" transform="rotate(35 37 4)" fill="#cbd5e1"/>`;
  } else if (itemId === 'parrying_cleaver') {
    g = `
      <path d="M27,15 L39,-8 Q48,-4 45,10 L33,18 Z" fill="#cbd5e1"/>
      <circle cx="40" cy="-1" r="2" fill="#0b1017" stroke="none"/>
      <rect x="23" y="15" width="10" height="3.5" transform="rotate(28 28 16)" fill="#e0a84b"/>`;
  } else if (itemId === 'pipe_kazoo') {
    g = `
      <rect x="24" y="12" width="15" height="6" rx="2.5" transform="rotate(-18 31 15)" fill="#e0a84b"/>
      <polygon points="36,8 46,2 48,14 38,14" fill="#f5c96b"/>
      <path d="M49,3 Q53,7 49,11" fill="none" stroke="#45b572" stroke-width="2" stroke-linecap="round"/>`;
  } else if (itemId === 'meat_hook') {
    g = `
      <rect x="24" y="14" width="5" height="10" rx="1.5" fill="#6b4c33"/>
      <path d="M27,15 L37,-4 Q46,-10 46,1 Q46,9 39,9" fill="none" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round"/>
      <polygon points="39,6 35,12 42,12" fill="#e2e8f0" stroke="none"/>`;
  } else if (itemId === 'battering_shield') {
    g = `
      <path d="M21,5 L39,5 L39,22 Q30,33 21,22 Z" fill="#526478"/>
      <path d="M24,8 L36,8 L36,20 Q30,28 24,20 Z" fill="#6d8199"/>
      <circle cx="25" cy="11" r="1.8" fill="#e0a84b" stroke="none"/><circle cx="35" cy="11" r="1.8" fill="#e0a84b" stroke="none"/>
      <circle cx="30" cy="18" r="4" fill="#cbd5e1"/>`;
  } else if (itemId === 'ram_pole') {
    g = `
      <line x1="16" y1="32" x2="40" y2="-24" stroke="#6b4c33" stroke-width="5" stroke-linecap="round"/>
      <rect x="33" y="-32" width="16" height="16" rx="3" transform="rotate(-24 41 -24)" fill="#64748b"/>
      <line x1="34" y1="-26" x2="48" y2="-20" stroke="#e0a84b" stroke-width="2.5"/>`;
  } else if (itemId === 'gamblers_cane') {
    g = `
      <line x1="25" y1="30" x2="36" y2="-16" stroke="#5e2a4a" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M36,-16 Q42,-28 48,-18 Q50,-12 44,-10" fill="none" stroke="#e0a84b" stroke-width="4" stroke-linecap="round"/>
      <rect x="39" y="-8" width="8" height="8" rx="1.5" fill="#f8fafc"/>
      <circle cx="43" cy="-4" r="1.5" fill="#dc4c4c" stroke="none"/>`;
  } else if (itemId === 'long_sling') {
    g = `
      <path d="M26,22 Q34,4 44,-14" fill="none" stroke="#87502c" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M26,22 Q40,14 44,-14" fill="none" stroke="#c99a5b" stroke-width="2.4" stroke-dasharray="3 2"/>
      <ellipse cx="44" cy="-14" rx="5.5" ry="4" fill="#64748b"/>
      <circle cx="44" cy="-14" r="2.2" fill="#e0a84b" stroke="none"/>`;
  } else if (itemId === 'tin_lid') {
    g = `
      <ellipse cx="29" cy="17" rx="11" ry="13" fill="#8296ad"/>
      <ellipse cx="29" cy="17" rx="7" ry="8.5" fill="none" stroke="#cbd5e1" stroke-width="1.5"/>
      <circle cx="29" cy="17" r="3.2" fill="#e0a84b"/>`;
  } else if (itemId === 'tattered_hymnal') {
    g = `
      <rect x="22" y="8" width="15" height="18" rx="2" fill="#5e3a24"/>
      <rect x="25" y="10" width="10" height="14" rx="1" fill="#f5ebd6"/>
      <line x1="27" y1="14" x2="33" y2="14" stroke="#a774e8" stroke-width="1.8"/>
      <line x1="27" y1="18" x2="33" y2="18" stroke="#526478" stroke-width="1.5"/>`;
  } else if (it.icon === 'knife') {
    g = `<polygon points="27,15 43,-6 36,16" fill="#e2e8f0"/><rect x="23" y="14" width="10" height="3.5" fill="#e0a84b"/>`;
  } else if (it.icon === 'shield') {
    g = `<path d="M22,7 L36,7 L36,21 Q29,30 22,21 Z" fill="#7c8ea3"/><circle cx="29" cy="16" r="3" fill="#e0a84b"/>`;
  } else {
    g = `<polygon points="27,-16 32,-16 33,18 27,18" fill="#cbd5e1"/><rect x="22" y="16" width="16" height="3.5" fill="#e0a84b"/>`;
  }
  return `<g ${flip}>${g}</g>`;
}

let _heroClipSeq = 0;

function _resolveGearMeta(itemId) {
  if (!itemId) return null;
  const itemDef = typeof ITEMS !== 'undefined' ? ITEMS[itemId] : null;
  const m = GEAR_ANCHOR_META[itemId] || (itemDef && (itemDef.slot === 'mainHand' || itemDef.slot === 'offHand' || itemDef.slot === 'head')
    ? { slot: itemDef.slot, size: itemDef.slot === 'head' ? 0.22 : 0.27, px: 0.30, py: 0.70, rot: 0, fb: itemDef.icon || 'sword', wearable: true }
    : null);
  return (m && m.wearable) ? { m, itemDef } : null;
}

function _renderModularGearPiece(itemId, anchor, rig = null, isHead = false, layerSide = 'front', slotKind = 'mainHand', exactPlacement = null) {
  const resolved = _resolveGearMeta(itemId);
  if (!resolved || (!anchor && !exactPlacement)) return '';
  const { m, itemDef } = resolved;

  const split = AVAILABLE_GEAR_LAYERS[itemId];
  let url = null;
  if (split) {
    url = layerSide === 'back' ? split.back : split.front;
    if (!url) return '';
  } else {
    if (layerSide === 'back' && m.slot !== 'back') return '';
    url = AVAILABLE_GEAR_ART[itemId] || null;
  }

  const S = 116; // hero canvas inside viewBox -64 -76 128 130
  const ox = -58, oy = -60;
  let sx, sy, iw, rot, px = m.px, py = m.py;

  if (exactPlacement) {
    sx = ox + exactPlacement.x * S;
    sy = oy + exactPlacement.y * S;
    iw = S * exactPlacement.size;
    rot = exactPlacement.rot;
    if (exactPlacement.px !== undefined) px = exactPlacement.px;
    if (exactPlacement.py !== undefined) py = exactPlacement.py;
  } else {
    let dx = 0, dy = 0, rScale = 1;
    if (rig) {
      if (isHead) {
        dx = rig.hDx || 0;
        dy = rig.hDy || 0;
        rScale = rig.hS || 1;
      } else if (slotKind === 'mainHand') {
        dx = rig.mDx || 0;
        dy = rig.mDy || 0;
      } else if (slotKind === 'offHand') {
        dx = rig.oDx || 0;
        dy = rig.oDy || 0;
      } else if (slotKind === 'twoHand') {
        dx = ((rig.mDx || 0) + (rig.oDx || 0)) * 0.5;
        dy = ((rig.mDy || 0) + (rig.oDy || 0)) * 0.5;
      } else if (slotKind === 'back') {
        dx = (rig.hDx || 0) * 0.5;
        dy = (rig.hDy || 0) * 0.7;
      }
    }
    const ax = anchor.x + dx;
    const ay = anchor.y + dy;
    const sc = anchor.s * rScale;
    sx = ox + ax * S;
    sy = oy + ay * S;
    iw = S * m.size * sc;
    rot = (anchor.rot || 0) + (m.rot || 0);
  }
  const fx = m.flipX ? ' scale(-1,1)' : '';

  if (url) {
    return `<g transform="translate(${sx.toFixed(1)},${sy.toFixed(1)}) rotate(${rot.toFixed(1)})${fx}"><image href="${ArtPreloader.url(url)}" x="${(-iw * px).toFixed(1)}" y="${(-iw * py).toFixed(1)}" width="${iw.toFixed(1)}" height="${iw.toFixed(1)}" preserveAspectRatio="xMidYMid meet"/></g>`;
  }

  if (layerSide === 'front' && typeof svgIcon === 'function') {
    const fbInner = stripSvgWrap(svgIcon(m.fb || itemDef?.icon || 'sword'));
    const fbScale = iw / 48;
    return `<g transform="translate(${sx.toFixed(1)},${sy.toFixed(1)}) rotate(${rot.toFixed(1)})${fx} scale(${fbScale.toFixed(3)}) translate(${(-48 * px).toFixed(1)},${(-48 * py).toFixed(1)})">${fbInner}</g>`;
  }
  return '';
}

function svgHero(classId, raceId, equip = {}, pose = 'idle') {
  const safePose = HERO_POSES.includes(pose) ? pose : 'idle';
  const hasWebpHero = ENABLE_PNG_SPRITES && AVAILABLE_HERO_ART[classId]?.has(raceId);
  if (hasWebpHero) {
    const heroUrl = ArtPreloader.url(`assets/art/heroes/${classId}_${raceId}_${safePose}.webp`);
    const pa = HERO_POSE_ANCHORS[safePose] || HERO_POSE_ANCHORS.idle;
    const ro = HERO_RACE_OFFSETS[raceId] || HERO_RACE_OFFSETS.human;
    const rigKey = `${classId}_${raceId}`;
    const rig = HERO_CLASS_RACE_RIG[rigKey] || { hDx: ro.headDx, hDy: ro.headDy, hS: ro.headS, mDx: 0, mDy: 0, oDx: 0, oDy: 0, fR: 0.035, y1: 0.960 };
    const poseOv = HERO_POSE_OVERRIDES[`${rigKey}:${safePose}`] || null;
    const mhId = equip?.mainHand || null;
    const ohId = equip?.offHand || null;
    const hdId = equip?.head || null;
    const bdId = equip?.body || null;
    const mhItem = mhId && typeof ITEMS !== 'undefined' ? ITEMS[mhId] : null;
    const mhMeta = mhId ? GEAR_ANCHOR_META[mhId] : null;
    const ohMeta = ohId ? GEAR_ANCHOR_META[ohId] : null;
    const is2H = !!(mhItem?.twoHanded || mhMeta?.twoHanded);

    // Resolve EXACT normalized (0..1) coordinates of BOTH fists for this hero + pose
    const rawMain = poseOv?.mainHand || pa.mainHand;
    const rawOff  = poseOv?.offHand  || pa.offHand;

    let mainDx = (poseOv?.mainHand) ? 0 : (rig.mDx || 0);
    let mainDy = (poseOv?.mainHand) ? 0 : (rig.mDy || 0);
    if ((safePose === 'attack_ranged' || safePose === 'guard') && !poseOv?.mainHand) {
      mainDx = -mainDx * 0.65;
    }
    const pMain = { x: rawMain.x + mainDx, y: rawMain.y + mainDy };

    let offDx = (poseOv?.offHand) ? 0 : (rig.oDx || 0);
    let offDy = (poseOv?.offHand) ? 0 : (rig.oDy || 0);
    if (safePose === 'guard' && !poseOv?.offHand) {
      offDx = ro.guardOffDx || 0;
      offDy = ro.guardOffDy || 0;
    } else if (safePose === 'attack_ranged' && !poseOv?.offHand) {
      offDx = rig.mDx || 0;
      offDy = rig.mDy || 0;
    }
    const pOff = { x: rawOff.x + offDx, y: rawOff.y + offDy };

    // 1. Behind-hero layers: back pack + helmet/hood back interior
    const backPackMarkup = (bdId && GEAR_ANCHOR_META[bdId]?.slot === 'back')
      ? _renderModularGearPiece(bdId, pa.back, rig, false, 'back', 'back') : '';
    const headBackMarkup = hdId ? _renderModularGearPiece(hdId, pa.head, rig, true, 'back', 'head') : '';

    // 2. Front headgear layer (hugs skull dome & brow cleanly)
    const headFrontMarkup = hdId ? _renderModularGearPiece(hdId, pa.head, rig, true, 'front', 'head') : '';

    // 3. Main-Hand Weapon (2H uses dynamic two-point kinematics straight through BOTH fists!)
    let mainMarkup = '';
    if (mhId) {
      if (is2H) {
        const p1 = (pOff.x <= pMain.x) ? pOff : pMain; // rear grip fist
        const p2 = (pOff.x <= pMain.x) ? pMain : pOff; // front grip fist
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const dist = Math.hypot(dx, dy);
        const baseSize = mhMeta?.size || 0.66;
        const artAng = mhMeta?.artAng ?? -45.0;
        const span = mhMeta?.span || 0.57;

        if (dist >= 0.105 && safePose !== 'attack_heavy') {
          // Separated two-hand grip: align shaft vector directly from P1 through P2!
          const targetAng = Math.atan2(dy, dx) * (180 / Math.PI);
          const rot = targetAng - artAng;
          const midX = (p1.x + p2.x) * 0.5;
          const midY = (p1.y + p2.y) * 0.5;
          const effSize = Math.max(baseSize, Math.min(baseSize * 1.32, dist / span));
          mainMarkup = _renderModularGearPiece(mhId, null, null, false, 'front', 'twoHand', {
            x: midX, y: midY, size: effSize, rot,
            px: mhMeta?.px ?? 0.39, py: mhMeta?.py ?? 0.61
          });
        } else {
          // Stacked heavy overhead grip: anchor at stacked fist midpoint with overhead smash angle
          const thAnc = poseOv?.twoHand || pa.twoHand;
          const midX = (pMain.x + pOff.x) * 0.5;
          const midY = (pMain.y + pOff.y) * 0.5;
          mainMarkup = _renderModularGearPiece(mhId, null, null, false, 'front', 'twoHand', {
            x: midX, y: midY, size: baseSize * (thAnc.s || 1.04), rot: thAnc.rot,
            px: 0.30, py: 0.70
          });
        }
      } else {
        const effMhRig = (poseOv?.mainHand) ? null : { ...rig, mDx: mainDx, mDy: mainDy };
        mainMarkup = _renderModularGearPiece(mhId, rawMain, effMhRig, false, 'front', 'mainHand');
      }
    }

    // 4. Off-Hand Shield / Weapon (skip if 2H equipped)
    let offMarkup = '';
    if (!is2H && ohId) {
      const effOhRig = (poseOv?.offHand) ? null : { ...rig, oDx: offDx, oDy: offDy };
      offMarkup = _renderModularGearPiece(ohId, rawOff, effOhRig, false, 'front', 'offHand');
    }

    const weaponsOrder = (safePose === 'guard') ? `${mainMarkup}${offMarkup}` : `${offMarkup}${mainMarkup}`;

    // 5. Real Hand-Over-Handle Depth Layer: clips cached hero sprite strictly to gripping fists ABOVE weapon handles!
    const S = 116, oxSvg = -58, oySvg = -60;
    const fRad = (rig.fR || 0.035) * S;
    const clipEllipses = [];
    const clipMain = !!(mhId && !mhMeta?.isShield && !mhMeta?.noHandClip);
    const clipOff  = !!(is2H || (ohId && !ohMeta?.isShield && !ohMeta?.noHandClip));
    if (clipMain) {
      const cx = (oxSvg + pMain.x * S).toFixed(1);
      const cy = (oySvg + pMain.y * S).toFixed(1);
      clipEllipses.push(`<ellipse cx="${cx}" cy="${cy}" rx="${(fRad * 1.02).toFixed(1)}" ry="${(fRad * 0.90).toFixed(1)}"/>`);
    }
    if (clipOff) {
      const cx = (oxSvg + pOff.x * S).toFixed(1);
      const cy = (oySvg + pOff.y * S).toFixed(1);
      clipEllipses.push(`<ellipse cx="${cx}" cy="${cy}" rx="${(fRad * 1.02).toFixed(1)}" ry="${(fRad * 0.90).toFixed(1)}"/>`);
    }
    let handClipDefs = '';
    let handOverMarkup = '';
    if (clipEllipses.length) {
      const clipId = `hfg-${++_heroClipSeq}`;
      handClipDefs = `<defs><clipPath id="${clipId}">${clipEllipses.join('')}</clipPath></defs>`;
      handOverMarkup = `<image href="${heroUrl}" x="-58" y="-60" width="116" height="116" preserveAspectRatio="xMidYMax meet" clip-path="url(#${clipId})"/>`;
    }

    const rSc = getHeroVisualScale(raceId);
    const shRx = (32 * Math.min(1.12, rSc)).toFixed(1);
    const footPinY = (-60 + (rig.y1 || 0.960) * 116).toFixed(1);
    return `<svg viewBox="-64 -76 128 130" data-foot-y="50" preserveAspectRatio="xMidYMax meet" style="overflow:visible;">
      ${handClipDefs}
      <ellipse cx="0" cy="50" rx="${shRx}" ry="7.2" fill="rgba(4,7,12,0.70)"/>
      <g transform="translate(0,50) scale(${rSc}) translate(0,-${footPinY})">
        <g class="webp-actor hero-modular-rig" data-pose="${safePose}">
          ${backPackMarkup}
          ${headBackMarkup}
          <image href="${heroUrl}" x="-58" y="-60" width="116" height="116" preserveAspectRatio="xMidYMax meet"/>
          ${headFrontMarkup}
          ${weaponsOrder}
          ${handOverMarkup}
        </g>
      </g>
    </svg>`;
  }
  const skin = raceId === 'orc' ? '#7b9c64' : (raceId === 'elf' ? '#eed2bd' : '#e0b494');
  const isK = classId === 'knight', isA = classId === 'anti_priest', isR = classId === 'rogue', isB = classId === 'bard';
  const bodyFill = isK ? '#6c8096' : (isA ? '#3d1f30' : (isR ? '#23313d' : (isB ? '#5c2a4a' : '#cfc7b8')));
  const accent = isK ? '#e0a84b' : (isA ? '#dc4c4c' : (isR ? '#45b572' : (isB ? '#e0a84b' : '#38bdf8')));
  const mhId = equip.mainHand || null;
  const ohId = equip.offHand || null;
  const mh = mhId && typeof ITEMS !== 'undefined' ? ITEMS[mhId] : null;

  // Boots layer
  let bootsArt = `<rect x="-14" y="36" width="10" height="12" rx="2" fill="#473527"/><rect x="4" y="36" width="10" height="12" rx="2" fill="#473527"/>`;
  if (equip.boots === 'squeaky_boots') {
    bootsArt = `<path d="M-15,34 H-4 V48 H-17 V42 Z" fill="#8f5b34"/><path d="M4,34 H15 V42 L17,48 H4 Z" fill="#8f5b34"/><rect x="-14" y="36" width="9" height="2.5" fill="#e0a84b" stroke="none"/><rect x="5" y="36" width="9" height="2.5" fill="#e0a84b" stroke="none"/>`;
  } else if (equip.boots === 'iron_clogs') {
    bootsArt = `<rect x="-16" y="35" width="13" height="13" rx="3" fill="#64748b"/><rect x="3" y="35" width="13" height="13" rx="3" fill="#64748b"/><circle cx="-11" cy="41" r="1.5" fill="#cbd5e1" stroke="none"/><circle cx="11" cy="41" r="1.5" fill="#cbd5e1" stroke="none"/>`;
  }

  // Pants layer
  let pantsArt = '';
  if (equip.pants === 'damp_greaves') {
    pantsArt = `<rect x="-14" y="25" width="10" height="12" rx="2" fill="#7c8ea3"/><rect x="4" y="25" width="10" height="12" rx="2" fill="#7c8ea3"/><line x1="-13" y1="30" x2="-5" y2="30" stroke="#cbd5e1" stroke-width="1.4"/><line x1="5" y1="30" x2="13" y2="30" stroke="#cbd5e1" stroke-width="1.4"/>`;
  } else if (equip.pants === 'rat_leggings') {
    pantsArt = `<rect x="-14" y="25" width="10" height="12" rx="2" fill="#2b3744"/><rect x="4" y="25" width="10" height="12" rx="2" fill="#2b3744"/><line x1="-14" y1="28" x2="-4" y2="34" stroke="#45b572" stroke-width="1.5"/><line x1="4" y1="34" x2="14" y2="28" stroke="#45b572" stroke-width="1.5"/>`;
  }

  // Body armor overlay
  let bodyOverlay = `<path d="M-6 4 L6 4 L7 35 L-7 35 Z" fill="${accent}" opacity="0.85"/>`;
  if (equip.body === 'bakers_apron') {
    bodyOverlay = `<path d="M-12,7 H12 L15,36 H-15 Z" fill="#efe7d6"/><line x1="-17" y1="18" x2="17" y2="18" stroke="#c9b99b" stroke-width="2"/><circle cx="-4" cy="26" r="2.2" fill="#fff" opacity="0.7" stroke="none"/><circle cx="6" cy="22" r="1.6" fill="#fff" opacity="0.7" stroke="none"/>`;
  } else if (equip.body === 'patchwork_mail') {
    bodyOverlay = `<path d="M-17,5 H17 L18,34 H-18 Z" fill="#5e7287"/><line x1="-17" y1="15" x2="17" y2="15" stroke="#1e293b" stroke-width="2"/><line x1="-17" y1="25" x2="17" y2="25" stroke="#1e293b" stroke-width="2"/><line x1="0" y1="5" x2="0" y2="34" stroke="#1e293b" stroke-width="1.8"/><circle cx="-9" cy="10" r="1.4" fill="#cbd5e1" stroke="none"/><circle cx="9" cy="20" r="1.4" fill="#cbd5e1" stroke="none"/>`;
  }

  // Headgear layer (equipped head overrides class default visibly!)
  let headArt = `<path d="M-15,-14 Q-15,-29 0,-29 Q15,-29 15,-14" fill="none" stroke="${bodyFill}" stroke-width="5"/>`;
  if (equip.head === 'soup_pot') {
    headArt = `
      <path d="M-16,-15 L-15,-32 H15 L16,-15 Z" fill="#8296ad"/>
      <rect x="-18" y="-18" width="36" height="4.5" rx="2" fill="#9fb2c7"/>
      <path d="M-16,-26 Q-22,-26 -22,-21 Q-22,-17 -16,-17" fill="none" stroke="#cbd5e1" stroke-width="2.2"/>
      <path d="M16,-26 Q22,-26 22,-21 Q22,-17 16,-17" fill="none" stroke="#cbd5e1" stroke-width="2.2"/>
      <line x1="-7" y1="-25" x2="4" y2="-21" stroke="#475569" stroke-width="1.6"/>`;
  } else if (equip.head === 'fungal_hood') {
    headArt = `
      <path d="M-17,-10 Q-18,-33 0,-34 Q18,-33 17,-10 L12,-17 Q0,-22 -12,-17 Z" fill="#183a4a"/>
      <path d="M-14,-15 Q0,-24 14,-15" fill="none" stroke="#38bdf8" stroke-width="2.4"/>
      <circle cx="-8" cy="-25" r="2.2" fill="#38bdf8" stroke="none"/><circle cx="7" cy="-27" r="1.8" fill="#7cd8fc" stroke="none"/>`;
  } else if (isK) {
    headArt = `<path d="M-15,-14 Q-15,-30 0,-30 Q15,-30 15,-14 L13,-9 L-13,-9 Z" fill="#8094ab"/><rect x="-9" y="-17" width="18" height="4" fill="#141c27"/>`;
  } else if (isR) {
    headArt = `<path d="M-16,-12 Q-16,-31 0,-32 Q16,-31 16,-12 L12,-18 L-12,-18 Z" fill="#1c2733"/><rect x="-11" y="-12" width="22" height="5" rx="2" fill="#2d4052"/>`;
  } else if (isB) {
    headArt = `<path d="M-17,-20 Q0,-34 18,-20 L14,-14 L-14,-14 Z" fill="#6b2d56"/><path d="M10,-24 Q22,-38 25,-28" fill="none" stroke="#45b572" stroke-width="3.2" stroke-linecap="round"/>`;
  }

  // Arms & hands clearly positioned outside torso so weapons pop
  const rightArm = `<path d="M17,8 L27,17" stroke="${bodyFill}" stroke-width="6.5" stroke-linecap="round"/><circle cx="28" cy="18" r="4.2" fill="${skin}"/>`;
  const leftArm = mh?.twoHanded
    ? `<path d="M-17,8 Q-4,20 18,22" stroke="${bodyFill}" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="20" cy="22" r="4" fill="${skin}"/>`
    : `<path d="M-17,8 L-27,17" stroke="${bodyFill}" stroke-width="6.5" stroke-linecap="round"/><circle cx="-28" cy="18" r="4.2" fill="${skin}"/>`;

  return `<svg viewBox="-64 -76 128 130" data-foot-y="50" preserveAspectRatio="xMidYMax meet" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="0" cy="50" rx="25" ry="6" fill="rgba(0,0,0,0.45)"/>
    <g stroke="#0b1017" stroke-width="2.2" stroke-linejoin="round">
      ${bootsArt}
      <path d="M-18 4 L18 4 L19 36 L-19 36 Z" fill="${bodyFill}"/>
      ${bodyOverlay}
      ${pantsArt}
      ${raceId === 'elf' ? `<polygon points="-14,-16 -24,-22 -13,-10" fill="${skin}"/><polygon points="14,-16 24,-22 13,-10" fill="${skin}"/>` : ''}
      <circle cx="0" cy="-14" r="14" fill="${skin}"/>
      ${raceId === 'dwarf' ? `<path d="M-12,-8 Q0,10 12,-8 Q6,4 0,6 Q-6,4 -12,-8 Z" fill="#87502c"/>` : ''}
      ${raceId === 'orc' ? `<polygon points="-7,-7 -5,-12 -3,-7" fill="#f5f0e1"/><polygon points="7,-7 5,-12 3,-7" fill="#f5f0e1"/>` : ''}
      ${headArt}
      ${renderWeaponGraphic(mhId, 'main')}
      ${mh?.twoHanded ? '' : renderWeaponGraphic(ohId, 'off')}
      ${rightArm}
      ${leftArm}
    </g>
  </svg>`;
}

function svgCompanion(id) {
  if (id === 'ted') {
    return `<svg viewBox="-40 -40 80 85"><g stroke="#0b1017" stroke-width="2"><path d="M-12,8 L12,8 L14,34 L-14,34 Z" fill="#6b533e"/><ellipse cx="0" cy="-2" rx="11" ry="9" fill="#948273"/><circle cx="-9" cy="-10" r="4.5" fill="#d4a3a3"/><circle cx="9" cy="-10" r="4.5" fill="#d4a3a3"/><rect x="4" y="12" width="22" height="5" rx="1" fill="#475569"/><polygon points="24,9 32,7 32,20 24,18" fill="#e0a84b"/></g></svg>`;
  }
  return `<svg viewBox="-40 -40 80 85"><g stroke="#0b1017" stroke-width="2"><path d="M-13,4 L13,4 L16,35 L-16,35 Z" fill="#6e5034"/><circle cx="0" cy="-8" r="10" fill="#e0b494"/><rect x="10" y="10" width="10" height="13" rx="2" fill="#e0a84b"/></g></svg>`;
}

function svgNpc(id) {
  if (id === 'old_mags') {
    return `<svg viewBox="-45 -48 90 98"><g stroke="#0b1017" stroke-width="2.2" stroke-linejoin="round">
      <ellipse cx="0" cy="42" rx="22" ry="5.5" fill="rgba(0,0,0,0.45)" stroke="none"/>
      <path d="M-19,2 L19,2 L24,38 L-24,38 Z" fill="#3b4958"/>
      <path d="M-12,6 L12,6 L14,36 L-14,36 Z" fill="#5e4b3c"/>
      <circle cx="0" cy="-12" r="12" fill="#d9b296"/>
      <path d="M-14,-14 Q-14,-30 0,-30 Q14,-30 14,-14 L10,-20 Q0,-24 -10,-20 Z" fill="#2c3a47"/>
      <path d="M-6,-9 L-2,-9 M2,-9 L6,-9" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/>
      <path d="M-4,-4 Q0,-2 5,-5" fill="none" stroke="#1e293b" stroke-width="1.8" stroke-linecap="round"/>
      <line x1="18" y1="10" x2="30" y2="6" stroke="#3b4958" stroke-width="5" stroke-linecap="round"/>
      <line x1="30" y1="6" x2="30" y2="14" stroke="#e0a84b" stroke-width="2"/>
      <circle cx="30" cy="22" r="13" fill="#fde047" opacity="0.22" stroke="none"/>
      <rect x="24" y="14" width="12" height="15" rx="2" fill="#e0a84b"/>
      <rect x="27" y="17" width="6" height="9" rx="1" fill="#fef08a" stroke="none"/>
    </g></svg>`;
  }
  return svgCompanion(id);
}

function svgEnemy(sprite) {
  const map = {
    ogre: `<svg viewBox="-50 -52 100 104"><g stroke="#0b1017" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
      <ellipse cx="0" cy="43" rx="30" ry="6.5" fill="rgba(0,0,0,0.48)" stroke="none"/>
      <line x1="-38" y1="-36" x2="10" y2="30" stroke="#475569" stroke-width="5.5"/>
      <ellipse cx="-38" cy="-35" rx="13" ry="9" transform="rotate(-32 -38 -35)" fill="#94a3b8"/>
      <ellipse cx="-38" cy="-35" rx="7" ry="4.5" transform="rotate(-32 -38 -35)" fill="#334155" stroke="none"/>
      <rect x="-18" y="26" width="13" height="16" rx="4" fill="#5e4332"/>
      <rect x="6" y="26" width="13" height="16" rx="4" fill="#5e4332"/>
      <ellipse cx="0" cy="12" rx="28" ry="23" fill="#c28e7d"/>
      <path d="M-20,-4 H20 L24,33 Q0,38 -24,33 Z" fill="#dcd3c2"/>
      <rect x="-14" y="14" width="9" height="9" rx="1" fill="#b8a88f" stroke="#5e4332" stroke-width="1.4"/>
      <rect x="6" y="6" width="8" height="8" rx="1" fill="#9c7a52" opacity="0.55" stroke="none"/>
      <line x1="-22" y1="12" x2="22" y2="12" stroke="#6b4c33" stroke-width="3.2"/>
      <path d="M-26,4 Q-34,16 -24,24" fill="none" stroke="#c28e7d" stroke-width="9"/>
      <path d="M26,4 Q34,16 24,24" fill="none" stroke="#c28e7d" stroke-width="9"/>
      <ellipse cx="0" cy="-21" rx="15" ry="13" fill="#c28e7d"/>
      <circle cx="-15" cy="-21" r="4.5" fill="#b07a68"/>
      <path d="M-11,-24 L-3,-22 M4,-22 L12,-24" stroke="#0b1017" stroke-width="2.6"/>
      <circle cx="-6" cy="-19" r="2" fill="#0b1017" stroke="none"/><circle cx="7" cy="-19" r="2" fill="#0b1017" stroke="none"/>
      <ellipse cx="0" cy="-14" rx="5" ry="3.5" fill="#a8685c"/>
      <path d="M-8,-10 Q0,-6 9,-10" fill="none" stroke="#0b1017" stroke-width="2"/>
      <polygon points="-7,-10 -5,-15 -3,-10" fill="#f8fafc"/><polygon points="3,-10 5,-15 7,-10" fill="#f8fafc"/>
    </g></svg>`,
    crawler: `<svg viewBox="-50 -48 100 96"><g stroke="#0b1017" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
      <ellipse cx="2" cy="34" rx="34" ry="6.5" fill="rgba(0,0,0,0.48)" stroke="none"/>
      <path d="M-22,22 L-34,34 M-10,24 L-16,37 M8,24 L14,37 M22,22 L34,33" stroke="#465831" stroke-width="4.5"/>
      <path d="M-32,20 Q-30,-16 0,-18 Q32,-16 34,22 Q16,28 0,26 Q-18,28 -32,20 Z" fill="#6f874c"/>
      <path d="M-20,-13 Q-14,4 -16,23 M0,-17 Q2,2 0,25 M18,-13 Q14,4 16,23" fill="none" stroke="#364623" stroke-width="2.4"/>
      <path d="M-28,12 Q0,18 30,12" fill="none" stroke="#99b36b" stroke-width="2.2"/>
      <circle cx="-10" cy="-5" r="3" fill="#38bdf8" stroke="none"/><circle cx="10" cy="-7" r="3.5" fill="#7dd3fc" stroke="none"/>
      <ellipse cx="-18" cy="14" rx="11" ry="8" fill="#5e1720"/>
      <polygon points="-25,11 -22,16 -19,11 -16,16 -13,11" fill="#f5ebd6" stroke="none"/>
      <polygon points="-24,18 -20,14 -16,18" fill="#f5ebd6" stroke="none"/>
      <circle cx="-22" cy="1" r="4" fill="#fde047"/><circle cx="-22" cy="1" r="1.5" fill="#0b1017" stroke="none"/>
      <circle cx="-10" cy="1" r="3.2" fill="#fde047"/><circle cx="-10" cy="1" r="1.2" fill="#0b1017" stroke="none"/>
      <path d="M-24,-6 Q-34,-22 -42,-16 M-12,-9 Q-20,-28 -28,-24" fill="none" stroke="#a3e635" stroke-width="2"/>
    </g></svg>`,
    brute: `<svg viewBox="-50 -52 100 104"><g stroke="#0b1017" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round">
      <ellipse cx="0" cy="43" rx="28" ry="6" fill="rgba(0,0,0,0.48)" stroke="none"/>
      <rect x="-15" y="28" width="11" height="14" rx="2" fill="#2c3a4b"/>
      <rect x="4" y="28" width="11" height="14" rx="2" fill="#2c3a4b"/>
      <rect x="-22" y="-8" width="44" height="38" rx="6" fill="#475569"/>
      <path d="M-22,-8 L0,-2 L22,-8 V8 L0,14 L-22,8 Z" fill="#64748b"/>
      <rect x="-20" y="18" width="40" height="5" fill="#334155"/>
      <circle cx="0" cy="20.5" r="3" fill="#e0a84b"/>
      <line x1="28" y1="-26" x2="26" y2="22" stroke="#6b4c33" stroke-width="5"/>
      <rect x="21" y="-32" width="14" height="18" rx="3" fill="#64748b"/>
      <line x1="21" y1="-26" x2="35" y2="-26" stroke="#e0a84b" stroke-width="2.5"/>
      <path d="M-36,-14 H-14 V18 Q-25,32 -36,18 Z" fill="#334155"/>
      <path d="M-32,-10 H-18 V15 Q-25,25 -32,15 Z" fill="#526478"/>
      <circle cx="-25" cy="5" r="4" fill="#e0a84b"/>
      <circle cx="-30" cy="-6" r="1.5" fill="#cbd5e1" stroke="none"/><circle cx="-20" cy="-6" r="1.5" fill="#cbd5e1" stroke="none"/>
      <path d="M-15,-12 Q-15,-34 0,-34 Q15,-34 15,-12 Z" fill="#64748b"/>
      <rect x="-12" y="-22" width="24" height="5.5" rx="1.5" fill="#0b1017"/>
      <circle cx="-5" cy="-19" r="1.6" fill="#fde047" stroke="none"/><circle cx="5" cy="-19" r="1.6" fill="#fde047" stroke="none"/>
      <line x1="-15" y1="-12" x2="15" y2="-12" stroke="#e0a84b" stroke-width="2.5"/>
    </g></svg>`,
    spitter: `<svg viewBox="-50 -52 100 104"><g stroke="#0b1017" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
      <ellipse cx="0" cy="40" rx="26" ry="6" fill="rgba(0,0,0,0.48)" stroke="none"/>
      <path d="M-24,34 Q-16,12 -10,0 Q-2,-12 8,4 Q20,20 26,34 Z" fill="#3b265c"/>
      <ellipse cx="0" cy="14" rx="20" ry="22" fill="#4f3775"/>
      <circle cx="-12" cy="10" r="6" fill="#a774e8"/><circle cx="11" cy="18" r="5" fill="#c084fc"/>
      <circle cx="-4" cy="24" r="4" fill="#38bdf8"/>
      <path d="M-18,-6 Q-14,-28 0,-28 Q16,-28 20,-6 Q6,2 -18,-6 Z" fill="#7e4cc7"/>
      <path d="M-16,-14 Q0,-22 18,-14" fill="none" stroke="#c084fc" stroke-width="2"/>
      <ellipse cx="-6" cy="-10" rx="7" ry="5" fill="#0b1017"/>
      <circle cx="-8" cy="-10" r="2.2" fill="#38bdf8" stroke="none"/><circle cx="4" cy="-12" r="2.8" fill="#38bdf8" stroke="none"/>
      <path d="M-22,-8 Q-34,-12 -32,-2 Q-26,4 -20,-4 Z" fill="#38bdf8" opacity="0.82"/>
      <circle cx="-36" cy="-16" r="3" fill="#a774e8" opacity="0.8" stroke="none"/>
      <circle cx="-30" cy="-24" r="2.2" fill="#38bdf8" opacity="0.8" stroke="none"/>
      <path d="M-10,36 L-18,41 M2,37 L0,43 M12,35 L20,40" stroke="#2c1d45" stroke-width="3.2"/>
    </g></svg>`,
    sniper: `<svg viewBox="-50 -52 100 104"><g stroke="#0b1017" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
      <ellipse cx="0" cy="40" rx="22" ry="5.5" fill="rgba(0,0,0,0.46)" stroke="none"/>
      <path d="M10,30 Q30,36 34,20" fill="none" stroke="#d4a3a3" stroke-width="3.5"/>
      <path d="M-16,4 L16,4 L20,38 L-20,38 Z" fill="#3b3029"/>
      <path d="M-12,4 L0,18 L12,4 Z" fill="#5e3e26"/>
      <line x1="-18" y1="22" x2="18" y2="22" stroke="#e0a84b" stroke-width="2.5"/>
      <ellipse cx="0" cy="-10" rx="13" ry="11" fill="#8f7e70"/>
      <circle cx="-11" cy="-19" r="5.5" fill="#8f7e70"/><circle cx="-11" cy="-19" r="3" fill="#d4a3a3" stroke="none"/>
      <circle cx="11" cy="-19" r="5.5" fill="#8f7e70"/><circle cx="11" cy="-19" r="3" fill="#d4a3a3" stroke="none"/>
      <path d="M-10,-8 L-22,-5 L-10,-2 Z" fill="#a89485"/>
      <circle cx="-21" cy="-5" r="2.2" fill="#0b1017" stroke="none"/>
      <circle cx="-5" cy="-12" r="2.5" fill="#fde047" stroke="none"/><circle cx="5" cy="-12" r="2" fill="#fde047" stroke="none"/>
      <path d="M-12,-18 Q0,-28 14,-18 L8,-14 H-10 Z" fill="#2c3a4b"/>
      <rect x="-32" y="8" width="42" height="6" rx="1.5" fill="#6b4c33"/>
      <path d="M-28,-4 Q-38,11 -28,26" fill="none" stroke="#cbd5e1" stroke-width="3.5"/>
      <line x1="-28" y1="-4" x2="-8" y2="11" stroke="#e8dcc4" stroke-width="1.4"/>
      <line x1="-28" y1="26" x2="-8" y2="11" stroke="#e8dcc4" stroke-width="1.4"/>
      <line x1="-38" y1="11" x2="-12" y2="11" stroke="#fde047" stroke-width="2.4"/>
    </g></svg>`,
    clerk: `<svg viewBox="-50 -52 100 104"><g stroke="#0b1017" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
      <ellipse cx="0" cy="42" rx="24" ry="5.5" fill="rgba(0,0,0,0.46)" stroke="none"/>
      <path d="M-18,-4 L18,-4 L24,40 L-24,40 Z" fill="#232c3b"/>
      <path d="M-6,-4 L0,38 L6,-4 Z" fill="#5e4414"/>
      <line x1="-20" y1="18" x2="20" y2="18" stroke="#e0a84b" stroke-width="2.8"/>
      <circle cx="-26" cy="24" r="6" fill="none" stroke="#e0a84b" stroke-width="2.5"/>
      <line x1="-26" y1="30" x2="-26" y2="38" stroke="#e0a84b" stroke-width="2.5"/>
      <circle cx="0" cy="-20" r="13" fill="#e2d5c4"/>
      <path d="M-14,-24 H14 L11,-34 H-11 Z" fill="#334155"/>
      <circle cx="-5" cy="-20" r="4.5" fill="rgba(56,189,248,0.22)" stroke="#e0a84b" stroke-width="1.6"/>
      <circle cx="5" cy="-20" r="4.5" fill="rgba(56,189,248,0.22)" stroke="#e0a84b" stroke-width="1.6"/>
      <line x1="-9" y1="-12" x2="9" y2="-13" stroke="#0b1017" stroke-width="2"/>
      <rect x="-34" y="0" width="22" height="26" rx="2" fill="#f5ebd6"/>
      <line x1="-30" y1="7" x2="-16" y2="7" stroke="#526478" stroke-width="1.8"/>
      <line x1="-30" y1="13" x2="-18" y2="13" stroke="#526478" stroke-width="1.8"/>
      <circle cx="-20" cy="20" r="4" fill="#dc4c4c" stroke="none"/>
      <line x1="20" y1="-8" x2="34" y2="-28" stroke="#f8fafc" stroke-width="2.5"/>
      <polygon points="34,-28 28,-22 30,-16 36,-22" fill="#e8dcc4" stroke="#94a3b8" stroke-width="1"/>
    </g></svg>`,
    zealot: `<svg viewBox="-50 -52 100 104"><g stroke="#0b1017" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round">
      <ellipse cx="0" cy="42" rx="24" ry="5.5" fill="rgba(0,0,0,0.48)" stroke="none"/>
      <path d="M-20,-6 L20,-6 L26,40 L-26,40 Z" fill="#4a1d28"/>
      <path d="M-8,-6 H8 L10,40 H-10 Z" fill="#2c121b"/>
      <path d="M-12,6 H12 M0,2 V22" stroke="#e0a84b" stroke-width="2.6"/>
      <path d="M-16,-6 L-12,-34 Q0,-44 12,-34 L16,-6 Z" fill="#3a1620"/>
      <ellipse cx="0" cy="-18" rx="9" ry="10" fill="#0b1017"/>
      <circle cx="-4" cy="-18" r="2" fill="#38bdf8" stroke="none"/><circle cx="4" cy="-18" r="2" fill="#38bdf8" stroke="none"/>
      <path d="M16,2 L30,-4 V10" fill="none" stroke="#e0a84b" stroke-width="2.2"/>
      <polygon points="22,10 38,10 35,25 25,25" fill="#8294a8"/>
      <circle cx="30" cy="17" r="4.5" fill="#dc4c4c" stroke="none"/>
      <path d="M30,8 Q38,-4 30,-14 Q24,-22 32,-28" fill="none" stroke="#a774e8" stroke-width="3" opacity="0.65"/>
      <line x1="-22" y1="6" x2="-30" y2="28" stroke="#64748b" stroke-width="4"/>
    </g></svg>`,
    auditor: `<svg viewBox="-54 -56 108 112"><g stroke="#0b1017" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round">
      <ellipse cx="0" cy="48" rx="34" ry="7" fill="rgba(0,0,0,0.55)" stroke="none"/>
      <circle cx="0" cy="-24" r="29" fill="none" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="5 4" opacity="0.7"/>
      <circle cx="0" cy="-24" r="23" fill="none" stroke="#e0a84b" stroke-width="2.2"/>
      <path d="M-28,-12 L28,-12 L36,46 L-36,46 Z" fill="#181533"/>
      <path d="M-24,-12 L-14,44 M24,-12 L14,44" stroke="#33455c" stroke-width="2"/>
      <path d="M-8,-12 H8 L10,46 H-10 Z" fill="#c9933b"/>
      <path d="M-28,-8 L-40,14 L-32,20 L-22,4 Z" fill="#2b2452"/>
      <path d="M28,-8 L40,14 L32,20 L22,4 Z" fill="#2b2452"/>
      <line x1="-38" y1="-44" x2="-38" y2="44" stroke="#e0a84b" stroke-width="4.5"/>
      <path d="M-49,-30 H-27 M-46,-30 L-50,-18 M-30,-30 L-26,-18" stroke="#e0a84b" stroke-width="2.2"/>
      <path d="M-53,-18 Q-46,-11 -39,-18 Z" fill="#cbd5e1"/><path d="M-37,-18 Q-30,-11 -23,-18 Z" fill="#cbd5e1"/>
      <circle cx="0" cy="-26" r="15" fill="#dbe3ed"/>
      <polygon points="-14,-36 -8,-48 0,-40 8,-48 14,-36" fill="#e0a84b"/>
      <rect x="-16" y="-31" width="32" height="7.5" rx="2" fill="#a774e8"/>
      <line x1="-14" y1="-27" x2="14" y2="-27" stroke="#f0e4ff" stroke-width="1.3" stroke-dasharray="3 2"/>
      <path d="M-6,-16 H6" stroke="#0b1017" stroke-width="2"/>
      <rect x="22" y="8" width="22" height="12" rx="2.5" fill="#dc4c4c"/>
      <rect x="29" y="-10" width="8" height="18" rx="2" fill="#6b4c33"/>
      <circle cx="33" cy="-12" r="4.5" fill="#e0a84b"/>
      <path d="M-26,46 Q-12,34 0,42 Q12,34 26,46" fill="none" stroke="#38bdf8" stroke-width="2.5" opacity="0.8"/>
    </g></svg>`
  };
  const raw = map[sprite] || map.ogre;
  const sc = getEnemyVisualScale(sprite);
  const imgH = +(106 * sc).toFixed(1);
  const imgW = +(imgH * 1.48).toFixed(1);
  const imgX = +(-imgW / 2).toFixed(1);
  const imgY = +(51.5 - imgH).toFixed(1);
  const shRx = Math.round(28 * Math.max(0.82, Math.min(1.32, sc)));
  const inner = stripSvgWrap(raw);
  const fbWrapped = `<g transform="translate(0,50) scale(${(sc * 1.05).toFixed(2)}) translate(0,-42)">${inner}</g>`;
  if (!ENABLE_PNG_SPRITES || !AVAILABLE_ENEMY_ART.has(sprite)) {
    return `<svg viewBox="-64 -76 128 130" data-foot-y="50" preserveAspectRatio="xMidYMax meet" style="overflow:visible;">${fbWrapped}</svg>`;
  }
  const url = ArtPreloader.url(`assets/art/enemies/${sprite}.webp`);
  const flipSet = new Set(['ogre', 'crawler', 'brute', 'spitter', 'sniper', 'clerk', 'zealot']);
  const onErr = "this.closest('svg')?.querySelector('.svg-fb')?.setAttribute('style',''); this.remove();";
  const imgTag = `<image href="${url}" x="${imgX}" y="${imgY}" width="${imgW}" height="${imgH}" preserveAspectRatio="xMidYMax meet" onerror="${onErr}"/>`;
  const imgG = flipSet.has(sprite) ? `<g transform="scale(-1,1)">${imgTag}</g>` : imgTag;
  return `<svg viewBox="-64 -76 128 130" data-foot-y="50" preserveAspectRatio="xMidYMax meet" style="overflow:visible;"><ellipse cx="0" cy="50" rx="${shRx}" ry="7.2" fill="rgba(4,7,12,0.72)"/><g class="svg-fb" style="display:none">${fbWrapped}</g><g class="webp-actor">${imgG}</g></svg>`;
}

function svgIcon(k) {
  const m = {
    sword: `<svg viewBox="0 0 48 48"><path d="M36 8 L40 12 L18 34 L14 30 Z" fill="#cbd5e1" stroke="#0b1017" stroke-width="2.5"/><path d="M12 26 L22 36 L19 39 L9 29 Z" fill="#e0a84b" stroke="#0b1017" stroke-width="2"/></svg>`,
    ladle: `<svg viewBox="0 0 48 48"><line x1="12" y1="38" x2="32" y2="18" stroke="#64748b" stroke-width="5" stroke-linecap="round"/><ellipse cx="34" cy="14" rx="9" ry="6" fill="#94a3b8" stroke="#0b1017" stroke-width="2.5"/></svg>`,
    censer: `<svg viewBox="0 0 48 48"><line x1="24" y1="6" x2="24" y2="20" stroke="#e0a84b" stroke-width="3"/><polygon points="14,20 34,20 29,38 19,38" fill="#8294a8" stroke="#0b1017" stroke-width="2.5"/><circle cx="24" cy="28" r="5" fill="#38bdf8"/></svg>`,
    knife: `<svg viewBox="0 0 48 48"><path d="M38 10 Q28 12 18 28 L24 32 Q34 22 38 10 Z" fill="#cbd5e1" stroke="#0b1017" stroke-width="2.5"/></svg>`,
    shield: `<svg viewBox="0 0 48 48"><path d="M12 10 L36 10 L36 24 Q24 40 12 24 Z" fill="#7c8ea3" stroke="#0b1017" stroke-width="2.5"/><circle cx="24" cy="21" r="5" fill="#e0a84b"/></svg>`,
    helm: `<svg viewBox="0 0 48 48"><path d="M12 28 Q12 10 24 10 Q36 10 36 28 L34 36 L14 36 Z" fill="#8296ad" stroke="#0b1017" stroke-width="2.5"/></svg>`,
    armor: `<svg viewBox="0 0 48 48"><path d="M14 10 L34 10 L38 20 L32 22 L32 38 L16 38 L16 22 L10 20 Z" fill="#6d8199" stroke="#0b1017" stroke-width="2.5"/></svg>`,
    pants: `<svg viewBox="0 0 48 48"><path d="M14 10 L34 10 L36 38 L26 38 L24 24 L22 38 L12 38 Z" fill="#526478" stroke="#0b1017" stroke-width="2.5"/></svg>`,
    boots: `<svg viewBox="0 0 48 48"><path d="M14 12 L24 12 L24 28 L34 30 L34 36 L14 36 Z" fill="#6b4c33" stroke="#0b1017" stroke-width="2.5"/></svg>`,
    ring: `<svg viewBox="0 0 48 48"><circle cx="24" cy="26" r="11" fill="none" stroke="#e0a84b" stroke-width="5"/><polygon points="24,10 30,17 24,22 18,17" fill="#38bdf8"/></svg>`,
    amulet: `<svg viewBox="0 0 48 48"><path d="M14 12 Q24 24 34 12" fill="none" stroke="#e0a84b" stroke-width="3"/><circle cx="24" cy="30" r="9" fill="#a774e8" stroke="#0b1017" stroke-width="2.5"/></svg>`,
    vial: `<svg viewBox="0 0 48 48"><path d="M18 14 L30 14 L34 34 Q24 42 14 34 Z" fill="#45b572" stroke="#0b1017" stroke-width="2.5"/></svg>`,
    food: `<svg viewBox="0 0 48 48"><rect x="10" y="14" width="28" height="20" rx="4" fill="#c99a5b" stroke="#0b1017" stroke-width="2.5"/></svg>`,
    sand: `<svg viewBox="0 0 48 48"><path d="M12 36 Q24 12 36 36 Z" fill="#d4b47c" stroke="#0b1017" stroke-width="2.5"/></svg>`,
    gun: `<svg viewBox="0 0 48 48"><rect x="10" y="22" width="24" height="7" rx="2" fill="#475569" stroke="#0b1017" stroke-width="2.5"/><polygon points="32,18 42,15 42,35 32,32" fill="#e0a84b" stroke="#0b1017" stroke-width="2.5"/></svg>`,
    wave: `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="14" fill="none" stroke="#a774e8" stroke-width="4"/><circle cx="24" cy="24" r="7" fill="#38bdf8"/></svg>`,
    moss: `<svg viewBox="0 0 48 48"><path d="M10 34 Q14 14 24 18 Q32 10 38 34 Z" fill="#38bdf8" stroke="#0b1017" stroke-width="2.5"/></svg>`,
    mana: `<svg viewBox="0 0 48 48"><path d="M24 8 Q36 24 34 32 Q24 42 14 32 Q12 24 24 8 Z" fill="#38bdf8" stroke="#0b1017" stroke-width="2.5"/></svg>`,
    heal: `<svg viewBox="0 0 48 48"><path d="M20 10 L28 10 L28 20 L38 20 L38 28 L28 28 L28 38 L20 38 L20 28 L10 28 L10 20 L20 20 Z" fill="#45b572" stroke="#0b1017" stroke-width="2.5"/></svg>`,
    lute: `<svg viewBox="0 0 48 48"><line x1="34" y1="8" x2="24" y2="20" stroke="#87502c" stroke-width="4" stroke-linecap="round"/><ellipse cx="19" cy="29" rx="10" ry="12" transform="rotate(35 19 29)" fill="#d49450" stroke="#0b1017" stroke-width="2.5"/><circle cx="19" cy="29" r="3.5" fill="#1e120a"/></svg>`,
    frog: `<svg viewBox="0 0 48 48"><ellipse cx="24" cy="29" rx="14" ry="10" fill="#45b572" stroke="#0b1017" stroke-width="2.5"/><circle cx="17" cy="18" r="5" fill="#45b572" stroke="#0b1017" stroke-width="2"/><circle cx="31" cy="18" r="5" fill="#45b572" stroke="#0b1017" stroke-width="2"/><circle cx="17" cy="18" r="2" fill="#fde047"/><circle cx="31" cy="18" r="2" fill="#fde047"/><path d="M15 31 Q24 36 33 31" fill="none" stroke="#0b1017" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    hook: `<svg viewBox="0 0 48 48"><rect x="11" y="31" width="9" height="10" rx="2" transform="rotate(-35 15 36)" fill="#87502c" stroke="#0b1017" stroke-width="2"/><path d="M18 32 L30 14 Q38 6 40 16 Q41 25 31 24" fill="none" stroke="#cbd5e1" stroke-width="4.5" stroke-linecap="round"/><polygon points="28,23 34,19 34,27" fill="#f8fafc"/></svg>`,
    dice: `<svg viewBox="0 0 48 48"><rect x="10" y="10" width="28" height="28" rx="6" fill="#f8fafc" stroke="#0b1017" stroke-width="2.6"/><circle cx="18" cy="18" r="2.8" fill="#dc4c4c"/><circle cx="30" cy="18" r="2.8" fill="#0b1017"/><circle cx="24" cy="24" r="2.8" fill="#e0a84b"/><circle cx="18" cy="30" r="2.8" fill="#0b1017"/><circle cx="30" cy="30" r="2.8" fill="#dc4c4c"/></svg>`,
    ore: `<svg viewBox="0 0 48 48"><polygon points="10,34 16,14 30,11 39,23 35,36 16,38" fill="#64748b" stroke="#0b1017" stroke-width="2.5"/><polygon points="18,22 28,16 33,24 24,31" fill="#cbd5e1" opacity="0.8"/><circle cx="29" cy="27" r="2.5" fill="#e0a84b"/></svg>`,
    part: `<svg viewBox="0 0 48 48"><path d="M14 34 Q12 16 24 11 Q36 16 34 34 Q24 39 14 34 Z" fill="#5e3a6e" stroke="#0b1017" stroke-width="2.5"/><path d="M19 26 Q24 18 29 26" fill="none" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="30" r="3" fill="#a774e8"/></svg>`,
    sling: `<svg viewBox="0 0 48 48"><path d="M12 36 Q18 14 36 12" fill="none" stroke="#87502c" stroke-width="3.5" stroke-linecap="round"/><path d="M12 36 Q32 30 36 12" fill="none" stroke="#d4a373" stroke-width="2.5"/><ellipse cx="36" cy="12" rx="6" ry="4.5" fill="#64748b" stroke="#0b1017" stroke-width="2"/><circle cx="36" cy="12" r="2" fill="#fde047"/></svg>`,
    gravy_boat: `<svg viewBox="0 0 48 48"><g class="svg-fb"${ENABLE_PNG_SPRITES ? ' style="display:none"' : ''}><path d="M8 28 Q24 38 40 26 L44 18 Q24 23 6 18 Z" fill="#e0a84b" stroke="#0b1017" stroke-width="2"/><path d="M38 19 Q45 18 43 26 Q40 30 34 27" fill="none" stroke="#e0a84b" stroke-width="2.5"/><circle cx="24" cy="19" r="4.5" fill="#38bdf8"/></g>${ENABLE_PNG_SPRITES ? `<image href="${ArtPreloader.url('assets/art/secrets/gravy_boat.webp')}" x="1" y="1" width="46" height="46" preserveAspectRatio="xMidYMid meet" onerror="this.previousElementSibling?.setAttribute('style',''); this.remove()"/>` : ''}</svg>`,
    pack: `<svg viewBox="0 0 48 48"><rect x="11" y="14" width="26" height="24" rx="5" fill="#7c4a26" stroke="#0b1017" stroke-width="2.5"/><path d="M16 14 V10 Q24 6 32 10 V14" fill="none" stroke="#e0a84b" stroke-width="3"/><rect x="15" y="20" width="18" height="10" rx="2" fill="#5e361a" stroke="#e0a84b" stroke-width="1.8"/><circle cx="24" cy="25" r="2.2" fill="#fde047"/></svg>`,
    whistle: `<svg viewBox="0 0 48 48"><path d="M12 24 Q12 16 20 16 L36 16 L36 24 L26 24 Q24 34 17 34 Q12 34 12 24 Z" fill="#cbd5e1" stroke="#0b1017" stroke-width="2.5"/><circle cx="18" cy="25" r="3" fill="#0b1017"/><path d="M39 14 L43 10 M40 20 L45 20 M39 26 L43 30" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    bell: `<svg viewBox="0 0 48 48"><path d="M14 34 L18 16 Q24 9 30 16 L34 34 Z" fill="#e0a84b" stroke="#0b1017" stroke-width="2.5"/><line x1="11" y1="34" x2="37" y2="34" stroke="#fde047" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="38" r="3" fill="#38bdf8"/></svg>`
  };
  if (ENABLE_PNG_SPRITES && typeof AVAILABLE_GEAR_ART !== 'undefined' && AVAILABLE_GEAR_ART[k]) {
    const meta = (typeof GEAR_ANCHOR_META !== 'undefined' && GEAR_ANCHOR_META[k]) || { fb: 'sword' };
    const fbSvg = stripSvgWrap(m[meta.fb] || m.sword);
    const url = ArtPreloader.url(AVAILABLE_GEAR_ART[k]);
    return `<svg viewBox="0 0 48 48" class="gear-icon-svg"><g class="svg-fb" style="display:none">${fbSvg}</g><image href="${url}" x="1" y="1" width="46" height="46" preserveAspectRatio="xMidYMid meet" onerror="this.previousElementSibling?.setAttribute('style',''); this.remove()"/></svg>`;
  }
  return m[k] || m.sword;
}

/* ============================================================================
   3. VISUAL LEAD ARTIFACTS (5 CHAPTER I LEADS)
   ============================================================================ */
// PNG-Ready Asset Hook: renders optional PNG cleanly over SVG fallback (auto-removes if PNG missing)
const AVAILABLE_SECRET_ART = new Set([
  'assets/art/secrets/gravy_boat.webp',
  'assets/art/secrets/loose_brick.webp',
  'assets/art/secrets/royal_turnip.webp',
  'assets/art/secrets/shrine_skull.webp'
]);
function pngSvgLayer(assetPath, x, y, w, h, svgFallback) {
  if (!ENABLE_PNG_SPRITES || !AVAILABLE_SECRET_ART.has(assetPath)) return `<g>${svgFallback}</g>`;
  return `<g><g class="svg-fb" style="display:none">${svgFallback}</g><image href="${ArtPreloader.url(assetPath)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet" onerror="this.previousElementSibling?.setAttribute('style',''); this.remove()"/></g>`;
}

const LEAD_ARTIFACTS = [
  {
    id: 'lead_form42b', thread: 'cellblocks', title: 'The Four-Hundred-Year Writ',
    summary: 'A waterlogged stone-stamped charter predating the Fat Monarch\'s dynasty by four centuries.',
    insight: 'The Vaults were never built as a dungeon—they are the buried upper halls of a much older city.',
    svg: `<svg viewBox="0 0 120 120"><rect x="22" y="14" width="76" height="92" rx="4" fill="#e8dcc4" stroke="#0b1017" stroke-width="3"/><line x1="34" y1="34" x2="86" y2="34" stroke="#526478" stroke-width="3"/><line x1="34" y1="48" x2="78" y2="48" stroke="#526478" stroke-width="3"/><line x1="34" y1="62" x2="82" y2="62" stroke="#526478" stroke-width="3"/><circle cx="74" cy="82" r="16" fill="#dc4c4c" opacity="0.85" stroke="#591c1c" stroke-width="2.5"/><text x="74" y="86" text-anchor="middle" fill="#fff" font-size="9" font-weight="800">IV</text></svg>`
  },
  {
    id: 'lead_larder', thread: 'kitchen', title: 'Old Palace Foundation Map',
    summary: 'An ink drawing showing the Inner Ring\'s throne room and waste chutes built directly over buried streets.',
    insight: 'The Fat Monarch treats an ancient offering shaft like his personal garbage chute.',
    svg: `<svg viewBox="0 0 120 120"><rect x="14" y="20" width="92" height="80" rx="4" fill="#15324a" stroke="#38bdf8" stroke-width="2.5"/><path d="M28 36 H92 M28 56 H64 V84 M64 56 H92 V74" stroke="#7cd8fc" stroke-width="3" fill="none"/><circle cx="64" cy="84" r="7" fill="#e0a84b"/></svg>`
  },
  {
    id: 'lead_root', thread: 'crypts', title: 'Pulsing Blue Moss',
    summary: 'Glowing blue filaments beating in a slow, steady 4-beat cadence—smelling faintly of cathedral smoke.',
    insight: 'The blue moss isn\'t ordinary mold—it breathes, and carries the exact sharp scent of the Church\'s sacred incense.',
    svg: `<svg viewBox="0 0 120 120"><path d="M60 18 C60 44 34 52 28 96 M60 18 C60 46 86 54 92 96 M60 36 V100" stroke="#38bdf8" stroke-width="4.5" stroke-linecap="round" fill="none"/><circle cx="60" cy="24" r="10" fill="#7cd8fc" opacity="0.85"/><circle cx="34" cy="76" r="5" fill="#38bdf8"/><circle cx="86" cy="76" r="5" fill="#38bdf8"/></svg>`
  },
  {
    id: 'lead_seal', thread: 'cellblocks', title: 'The Warden\'s Brass Seal',
    summary: 'A heavy seal etched with blindfolded scales, older than the Empire itself.',
    insight: 'A Blind Warden guards the lower gate—not for the Fat Monarch, but to keep the deeper Vaults sealed.',
    svg: `<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="40" fill="#5e4414" stroke="#e0a84b" stroke-width="4"/><circle cx="60" cy="60" r="28" fill="none" stroke="#e0a84b" stroke-width="2" stroke-dasharray="4 3"/><path d="M40 52 H80 M60 38 V80" stroke="#fde047" stroke-width="3"/><path d="M52 24 L64 62 L76 92" stroke="#0b1017" stroke-width="3" fill="none"/></svg>`
  },
  {
    id: 'lead_rubbing', thread: 'crypts', title: 'The Singing Stone',
    summary: 'Charcoal rubbings of ancient carvings that hum softly whenever you hold them near your ear.',
    insight: 'Something vast and dreaming sleeps far beneath the capital, and the glowing moss is its living breath.',
    svg: `<svg viewBox="0 0 120 120"><rect x="20" y="16" width="80" height="88" rx="4" fill="#232c38" stroke="#a774e8" stroke-width="2.5"/><polygon points="60,28 84,60 60,92 36,60" fill="none" stroke="#a774e8" stroke-width="3"/><circle cx="60" cy="60" r="11" fill="#38bdf8" opacity="0.8"/></svg>`
  },
  {
    id: 'lead_dumbwaiter', thread: 'kitchen', title: 'The Chef\'s Dumbwaiter Note',
    summary: 'A grease-stained kitchen slip complaining that whole pastry carts keep vanishing—and something tugs the cables from below.',
    insight: 'The palace kitchens aren\'t merely wasteful; the throne room is unconsciously feeding whatever lives beneath the foundation.',
    svg: `<svg viewBox="0 0 120 120"><rect x="20" y="18" width="80" height="84" rx="4" fill="#f5ebd6" stroke="#87502c" stroke-width="3"/><line x1="34" y1="38" x2="86" y2="38" stroke="#7c2d12" stroke-width="3"/><line x1="34" y1="54" x2="78" y2="54" stroke="#7c2d12" stroke-width="2.5"/><path d="M40 76 Q60 66 80 76" fill="none" stroke="#e0a84b" stroke-width="4"/><circle cx="60" cy="84" r="7" fill="#38bdf8"/></svg>`
  },
  {
    id: 'lead_cell_tally', thread: 'cellblocks', title: 'The Iron Seam Carving',
    summary: 'Chiseled behind a vein of Raw Iron: a dry-fit mason\'s mark and a warning about "blind wardens starving the root."',
    insight: 'The Blind Wardens were built by the sunken city to choke off the blue moss\'s signal—until the seals cracked from above.',
    svg: `<svg viewBox="0 0 120 120"><polygon points="24,96 36,24 88,20 98,96" fill="#475569" stroke="#0b1017" stroke-width="3"/><path d="M44 40 L76 40 M60 40 L60 80 M46 60 L74 60" stroke="#e0a84b" stroke-width="4" stroke-linecap="round"/><circle cx="60" cy="40" r="6" fill="#38bdf8"/></svg>`
  },
  {
    id: 'lead_incense_manifest', thread: 'crypts', title: 'Church Harvester Manifest',
    summary: 'A cracked brass shipping tag stamped with the High Cathedral\'s seal—listing monthly quotas of "Deep Blue Altar Moss."',
    insight: 'The Church didn\'t invent its mind-altering sacred smoke; its harvesters have been scraping leaks in the Vaults for decades.',
    svg: `<svg viewBox="0 0 120 120"><rect x="24" y="24" width="72" height="72" rx="6" fill="#2e233b" stroke="#a774e8" stroke-width="3"/><circle cx="60" cy="52" r="14" fill="#38bdf8" opacity="0.8"/><path d="M44 82 H76" stroke="#e0a84b" stroke-width="4" stroke-linecap="round"/></svg>`
  },
  {
    id: 'lead_weast_chime', thread: 'crypts', title: 'The Five-Pronged Tuning Fork',
    summary: 'An impossible brass instrument whose fifth prong points at an angle your eyes struggle to follow—humming in steady 4/4 time.',
    insight: 'Whatever lies at the bottom of the Vaults isn\'t just deep underground; it leans sideways into The Weast.',
    svg: `<svg viewBox="0 0 120 120"><line x1="60" y1="98" x2="60" y2="54" stroke="#e0a84b" stroke-width="5" stroke-linecap="round"/><path d="M42 22 V50 Q60 62 78 50 V22" fill="none" stroke="#e0a84b" stroke-width="4.5" stroke-linecap="round"/><line x1="60" y1="20" x2="60" y2="54" stroke="#38bdf8" stroke-width="3"/><circle cx="60" cy="20" r="4" fill="#c084fc"/></svg>`
  }
];


/* ============================================================================
   7. CANVAS FX LOOP & INTERACTIVE VISUAL VAULT INTERSECTIONS (1 / 2 / 3 PATHS)
   ============================================================================ */
const FX = {
  floats: [], anims: [], particles: [], shake: 0,
  spores: Array.from({ length: 24 }, () => ({ x: Math.random() * 960, y: Math.random() * 360, vy: -0.25 - Math.random() * 0.3, r: 1.5 + Math.random() * 1.8, p: Math.random() * 6 }))
};

function getElementFXPos(selector, fallbackX, fallbackY) {
  const stage = document.getElementById('stage-wrap');
  const el = document.querySelector(selector);
  if (!stage || !el) return { x: fallbackX, y: fallbackY };
  const sr = stage.getBoundingClientRect();
  const er = el.getBoundingClientRect();
  if (!sr.width || !sr.height || !er.width) return { x: fallbackX, y: fallbackY };
  return {
    x: ((er.left + er.width * 0.5 - sr.left) / sr.width) * 960,
    y: ((er.top + er.height * 0.5 - sr.top) / sr.height) * 360
  };
}
function getHeroFXPos() {
  return getElementFXPos('#combat-hero-sprite', 180, 225);
}
function getEnemyFXPos(uid, tileOrRow) {
  const fbX = typeof tileOrRow === 'number' ? (120 + (tileOrRow - 1) * 180) : (tileOrRow === 'front' ? 540 : 760);
  return getElementFXPos(`.enemy-unit[data-uid="${uid}"]`, fbX, 185);
}

function spawnFloat(x, y, text, color) {
  FX.floats.push({ x: Math.max(60, Math.min(890, x)), y: Math.max(36, Math.min(330, y)), text, color, life: 52, maxLife: 52 });
}
function spawnBurst(x, y, color, count = 8, speed = 2.8) {
  for (let i = 0; i < count; i++) {
    const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const spd = speed * (0.6 + Math.random() * 0.7);
    FX.particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, color, r: 2 + Math.random() * 2.5, life: 22 + Math.floor(Math.random() * 10) });
  }
}
function spawnWeaponAnim(type, x = 660, y = 180, sx = null, sy = null) {
  const heroPos = (sx === null || sy === null) ? getHeroFXPos() : { x: sx, y: sy };
  FX.anims.push({ type, x, y, sx: heroPos.x, sy: heroPos.y, life: 24, maxLife: 24 });
  if (type === 'slam') { FX.shake = 10; spawnBurst(x, y, '#e0a84b', 10, 3.4); }
  else if (type === 'slash') { spawnBurst(x, y, '#f8fafc', 6, 2.6); }
  else if (type === 'shatter') { FX.shake = 7; spawnBurst(x, y, '#c084fc', 12, 3.8); spawnBurst(x, y, '#38bdf8', 6, 2.4); }
  else if (type === 'enemy_hit') { FX.shake = 8; spawnBurst(x, y, '#dc4c4c', 8, 3.0); }
  else if (type === 'heal') { spawnBurst(x, y, '#45b572', 8, 2.0); }
}

function fxLoop(ts) {
  const c = document.getElementById('fx-canvas');
  if (c && state) {
    const ctx = c.getContext('2d'); ctx.clearRect(0, 0, 960, 360);
    if (FX.shake > 0) {
      document.getElementById('stage-wrap').style.transform = `translate(${(Math.random()-0.5)*FX.shake}px, ${(Math.random()-0.5)*FX.shake}px)`;
      FX.shake *= 0.8; if (FX.shake < 0.5) { FX.shake = 0; document.getElementById('stage-wrap').style.transform = ''; }
    }
    ctx.fillStyle = 'rgba(56, 189, 248, 0.42)';
    FX.spores.forEach(s => {
      s.y += s.vy; if (s.y < 10) { s.y = 350; s.x = Math.random() * 960; }
      ctx.beginPath(); ctx.arc(s.x + Math.sin(ts * 0.0015 + s.p) * 8, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    });

    FX.particles = FX.particles.filter(pt => pt.life > 0);
    FX.particles.forEach(pt => {
      pt.x += pt.vx; pt.y += pt.vy; pt.vx *= 0.93; pt.vy *= 0.93; pt.life--;
      ctx.save(); ctx.globalAlpha = Math.min(1, pt.life / 12);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });

    FX.anims = FX.anims.filter(a => a.life > 0);
    FX.anims.forEach(a => {
      const p = 1 - a.life / a.maxLife; ctx.save(); ctx.globalAlpha = 1 - p;
      if (a.type === 'slash') {
        ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 6 * (1 - p) + 2;
        ctx.beginPath(); ctx.arc(a.x, a.y, 46, -Math.PI * 0.72 + p * 0.65, Math.PI * 0.25 + p * 0.65); ctx.stroke();
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3 * (1 - p) + 1;
        ctx.beginPath(); ctx.arc(a.x, a.y, 34, -Math.PI * 0.65 + p * 0.7, Math.PI * 0.18 + p * 0.7); ctx.stroke();
      } else if (a.type === 'slam') {
        ctx.strokeStyle = '#e0a84b'; ctx.lineWidth = 5.5 * (1 - p) + 1.5;
        ctx.beginPath(); ctx.arc(a.x, a.y, 16 + p * 60, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(a.x, a.y, 8 + p * 38, 0, Math.PI * 2); ctx.stroke();
      } else if (a.type === 'projectile') {
        const t = Math.min(1, p * 1.45);
        const px = a.sx + (a.x - a.sx) * t, py = a.sy + (a.y - a.sy) * t;
        const tx = a.sx + (a.x - a.sx) * Math.max(0, t - 0.22), ty = a.sy + (a.y - a.sy) * Math.max(0, t - 0.22);
        ctx.strokeStyle = '#e0a84b'; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(px, py); ctx.stroke();
        if (t >= 0.85) { ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(a.x, a.y, 26 * (1 - p), 0, Math.PI * 2); ctx.fill(); }
      } else if (a.type === 'shockwave') {
        ctx.strokeStyle = '#a774e8'; ctx.lineWidth = 5 * (1 - p) + 1.5;
        ctx.beginPath(); ctx.arc(a.x, a.y, 14 + p * 125, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5 * (1 - p) + 1;
        ctx.beginPath(); ctx.arc(a.x, a.y, 8 + p * 85, 0, Math.PI * 2); ctx.stroke();
      } else if (a.type === 'shatter') {
        ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 3.5;
        for (let k = 0; k < 8; k++) {
          const ang = (Math.PI * 2 * k) / 8 + 0.2;
          const r1 = 10 + p * 26, r2 = 22 + p * 64;
          ctx.beginPath(); ctx.moveTo(a.x + Math.cos(ang) * r1, a.y + Math.sin(ang) * r1);
          ctx.lineTo(a.x + Math.cos(ang) * r2, a.y + Math.sin(ang) * r2); ctx.stroke();
        }
      } else if (a.type === 'guard') {
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(a.x, a.y, 44 + p * 14, -Math.PI * 0.65, Math.PI * 0.65); ctx.stroke();
      } else if (a.type === 'heal') {
        ctx.strokeStyle = '#45b572'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(a.x, a.y, 20 + p * 36, 0, Math.PI * 2); ctx.stroke();
      } else if (a.type === 'enemy_hit') {
        ctx.strokeStyle = '#dc4c4c'; ctx.lineWidth = 6 * (1 - p) + 2;
        ctx.beginPath(); ctx.moveTo(a.x - 32, a.y - 28); ctx.lineTo(a.x + 32, a.y + 28); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(a.x + 28, a.y - 26); ctx.lineTo(a.x - 28, a.y + 26); ctx.stroke();
      }
      ctx.restore(); a.life--;
    });

    ctx.textAlign = 'center';
    FX.floats = FX.floats.filter(f => f.life > 0);
    FX.floats.forEach(f => {
      f.y -= 0.9; f.life--; ctx.globalAlpha = Math.min(1, f.life / 16);
      const isBig = f.text.includes('CRIT') || f.text.includes('SHATTER');
      ctx.font = isBig ? '800 21px Inter, sans-serif' : '700 18px Inter, sans-serif';
      ctx.fillStyle = '#0b1017'; ctx.fillText(f.text, f.x + 2, f.y + 2);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y); ctx.globalAlpha = 1;
    });
    ctx.textAlign = 'left';
  }
  requestAnimationFrame(fxLoop);
}

function renderDistrictBackdropSvg(distId, theme = null) {
  const d = distId || 'sluices';
  const bg = theme?.bgFill || (d === 'sluices' ? '#16120e' : (d === 'cellblocks' ? '#0e131b' : (d === 'crypts' ? '#0b1220' : (d === 'foundry' ? '#1a100c' : '#121520'))));
  const wl = theme?.wallLine || (d === 'sluices' ? '#2c2219' : (d === 'cellblocks' ? '#1e2b3d' : (d === 'crypts' ? '#172b45' : (d === 'foundry' ? '#3d2217' : '#2c293d'))));
  const fl = theme?.floorFill || (d === 'sluices' ? '#1e1913' : (d === 'cellblocks' ? '#151e2b' : (d === 'crypts' ? '#111d2f' : (d === 'foundry' ? '#241611' : '#191d28'))));

  const bricks = `<g stroke="${wl}" stroke-width="1.4" opacity="0.72">
    <line x1="-1200" y1="68" x2="2160" y2="68"/><line x1="-1200" y1="112" x2="2160" y2="112"/>
    <line x1="-1200" y1="158" x2="2160" y2="158"/><line x1="-1200" y1="210" x2="2160" y2="210"/>
    <line x1="-1200" y1="256" x2="2160" y2="256"/>
    <line x1="90" y1="68" x2="90" y2="112"/><line x1="260" y1="112" x2="260" y2="158"/>
    <line x1="420" y1="68" x2="420" y2="112"/><line x1="590" y1="158" x2="590" y2="210"/>
    <line x1="740" y1="112" x2="740" y2="158"/><line x1="890" y1="68" x2="890" y2="112"/>
  </g>`;

  let detail = '';
  if (d === 'sluices') {
    detail = `
      <rect x="-1200" y="28" width="3360" height="18" rx="4" fill="#6b4326" stroke="#0b1017" stroke-width="2.5"/>
      <rect x="180" y="24" width="18" height="26" rx="2" fill="#8f5b34" stroke="#0b1017" stroke-width="2"/>
      <rect x="470" y="24" width="18" height="26" rx="2" fill="#8f5b34" stroke="#0b1017" stroke-width="2"/>
      <rect x="760" y="24" width="18" height="26" rx="2" fill="#8f5b34" stroke="#0b1017" stroke-width="2"/>
      <path d="M189 48 Q189 62 193 66 Q185 66 189 48 M479 48 Q479 70 483 74 Q475 74 479 48" fill="#d97706" opacity="0.65"/>
      <path d="M35 288 L35 126 Q165 36 295 126 L295 288 Z" fill="#0b0907" stroke="#3d2f22" stroke-width="5"/>
      <path d="M335 288 L335 112 Q480 18 625 112 L625 288 Z" fill="#090807" stroke="#4f3b28" stroke-width="5.5"/>
      <path d="M665 288 L665 126 Q795 36 925 126 L925 288 Z" fill="#0b0907" stroke="#3d2f22" stroke-width="5"/>
      <circle cx="315" cy="96" r="54" fill="#f59e0b" opacity="0.11"/><rect x="309" y="88" width="12" height="16" rx="2" fill="#e0a84b" stroke="#0b1017" stroke-width="1.8"/>
      <circle cx="645" cy="96" r="54" fill="#f59e0b" opacity="0.11"/><rect x="639" y="88" width="12" height="16" rx="2" fill="#e0a84b" stroke="#0b1017" stroke-width="1.8"/>
      <rect x="-1200" y="286" width="3360" height="480" fill="${fl}" stroke="#0b1017" stroke-width="3"/>
      <rect x="0" y="304" width="960" height="16" fill="#2b2116" opacity="0.72"/>
      <path d="M60 312 Q240 307 420 313 Q660 318 890 310" stroke="#d97706" stroke-width="2" fill="none" opacity="0.4"/>
      <path d="M40 288 Q62 246 86 288 Z" fill="#38bdf8" opacity="0.22"/><path d="M876 288 Q896 250 924 288 Z" fill="#38bdf8" opacity="0.22"/>`;
  } else if (d === 'cellblocks') {
    detail = `
      <rect x="-1200" y="26" width="3360" height="16" fill="#243142" stroke="#0b1017" stroke-width="2.5"/>
      <g>
        <path d="M40 288 L40 120 Q165 36 290 120 L290 288 Z" fill="#070a0f" stroke="#33455c" stroke-width="5"/>
        <path d="M335 288 L335 104 Q480 18 625 104 L625 288 Z" fill="#070a0f" stroke="#475569" stroke-width="6"/>
        <path d="M670 288 L670 120 Q795 36 920 120 L920 288 Z" fill="#070a0f" stroke="#33455c" stroke-width="5"/>
        <g stroke="#29384a" stroke-width="4.5">
          <line x1="92" y1="88" x2="92" y2="288"/><line x1="138" y1="68" x2="138" y2="288"/><line x1="186" y1="66" x2="186" y2="288"/><line x1="234" y1="88" x2="234" y2="288"/>
          <line x1="722" y1="88" x2="722" y2="288"/><line x1="768" y1="68" x2="768" y2="288"/><line x1="816" y1="66" x2="816" y2="288"/><line x1="864" y1="88" x2="864" y2="288"/>
        </g>
        <line x1="42" y1="184" x2="288" y2="184" stroke="#33455c" stroke-width="5"/>
        <line x1="672" y1="184" x2="918" y2="184" stroke="#33455c" stroke-width="5"/>
      </g>
      <path d="M312 132 V176 M304 176 A8 8 0 0 0 320 176" stroke="#64748b" stroke-width="3" fill="none"/>
      <circle cx="648" cy="112" r="46" fill="#e0a84b" opacity="0.10"/><rect x="642" y="106" width="12" height="14" rx="2" fill="#e0a84b" stroke="#0b1017" stroke-width="1.6"/>
      <rect x="-1200" y="286" width="3360" height="480" fill="${fl}" stroke="#0b1017" stroke-width="3"/>
      <line x1="0" y1="322" x2="960" y2="322" stroke="#223144" stroke-width="2" opacity="0.65"/>`;
  } else if (d === 'crypts') {
    detail = `
      <path d="M25 288 L25 110 Q165 -2 305 110 L305 288 Z" fill="#060b14" stroke="#1d3554" stroke-width="5"/>
      <path d="M330 288 L330 88 Q480 -22 630 88 L630 288 Z" fill="#050a12" stroke="#24486e" stroke-width="6"/>
      <path d="M655 288 L655 110 Q795 -2 935 110 L935 288 Z" fill="#060b14" stroke="#1d3554" stroke-width="5"/>
      <circle cx="480" cy="112" r="36" fill="none" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="6 4" opacity="0.32"/>
      <path d="M88 64 Q82 110 92 146 M140 48 Q134 102 142 132 M410 42 Q404 96 414 128 M550 42 Q558 100 546 138 M800 50 Q806 106 798 140 M856 68 Q850 118 860 154" fill="none" stroke="#38bdf8" stroke-width="3.2" stroke-linecap="round" opacity="0.58"/>
      <circle cx="92" cy="146" r="4" fill="#7dd3fc" opacity="0.7"/><circle cx="414" cy="128" r="4.5" fill="#7dd3fc" opacity="0.75"/><circle cx="546" cy="138" r="4" fill="#a774e8" opacity="0.75"/><circle cx="860" cy="154" r="3.5" fill="#7dd3fc" opacity="0.65"/>
      <rect x="-1200" y="286" width="3360" height="480" fill="${fl}" stroke="#0b1017" stroke-width="3"/>
      <ellipse cx="220" cy="318" rx="110" ry="11" fill="#0e3a5c" opacity="0.55"/>
      <ellipse cx="740" cy="324" rx="125" ry="12" fill="#1e1538" opacity="0.5"/>`;
  } else if (d === 'foundry') {
    detail = `
      <rect x="-1200" y="24" width="3360" height="20" fill="#4f2614" stroke="#0b1017" stroke-width="2.5"/>
      <path d="M35 288 L35 126 Q165 36 295 126 L295 288 Z" fill="#140906" stroke="#592816" stroke-width="5"/>
      <path d="M335 288 L335 110 Q480 12 625 110 L625 288 Z" fill="#1a0b06" stroke="#7c3314" stroke-width="6"/>
      <path d="M665 288 L665 126 Q795 36 925 126 L925 288 Z" fill="#140906" stroke="#592816" stroke-width="5"/>
      <ellipse cx="480" cy="284" rx="150" ry="26" fill="#f97316" opacity="0.22"/>
      <rect x="305" y="44" width="16" height="244" fill="#3b261e" stroke="#0b1017" stroke-width="2"/>
      <rect x="639" y="44" width="16" height="244" fill="#3b261e" stroke="#0b1017" stroke-width="2"/>
      <rect x="-1200" y="286" width="3360" height="480" fill="${fl}" stroke="#0b1017" stroke-width="3"/>
      <rect x="120" y="308" width="720" height="10" fill="#f97316" opacity="0.18"/>`;
  } else {
    detail = `
      <path d="M35 288 L35 116 Q165 26 295 116 L295 288 Z" fill="#0b0d14" stroke="#5e4a2a" stroke-width="4.5"/>
      <path d="M335 288 L335 96 Q480 8 625 96 L625 288 Z" fill="#0a0c12" stroke="#856938" stroke-width="5"/>
      <path d="M665 288 L665 116 Q795 26 925 116 L925 288 Z" fill="#0b0d14" stroke="#5e4a2a" stroke-width="4.5"/>
      <circle cx="315" cy="94" r="46" fill="#fde047" opacity="0.11"/><rect x="309" y="84" width="12" height="16" rx="2" fill="#e0a84b" stroke="#0b1017" stroke-width="1.8"/>
      <circle cx="645" cy="94" r="46" fill="#a774e8" opacity="0.11"/><rect x="639" y="84" width="12" height="16" rx="2" fill="#a774e8" stroke="#0b1017" stroke-width="1.8"/>
      <rect x="-1200" y="286" width="3360" height="480" fill="${fl}" stroke="#0b1017" stroke-width="3"/>`;
  }

  return `<rect x="-1200" y="-400" width="3360" height="1160" fill="${bg}"/>${bricks}${detail}`;
}

function renderStageBg() {
  const distId = state?.currentDistrict || 'sluices';
  const bgUrl = getDistrictBgUrl(distId);
  document.getElementById('stage-bg-svg').innerHTML = `
    <rect width="960" height="360" fill="#0a0f16"/>
    <g class="svg-fb"${bgUrl ? ' style="display:none"' : ''}>${renderDistrictBackdropSvg(distId)}</g>
    ${bgUrl ? `<image href="${bgUrl}" x="0" y="0" width="960" height="360" preserveAspectRatio="xMidYMid slice" opacity="0.90" onerror="this.previousElementSibling?.setAttribute('style',''); this.remove()"/><rect width="960" height="360" fill="rgba(6,10,16,0.24)"/>` : ''}
  `;
}

// Renders dynamic 1-path (Vault Door/Stairs), 2-path (T-Junction), or 3-path (X-Junction) SVG Intersection
function stripSvgWrap(svgStr) {
  if (!svgStr) return '';
  const openEnd = svgStr.indexOf('>');
  const closeStart = svgStr.lastIndexOf('</svg>');
  if (openEnd === -1 || closeStart === -1) return svgStr;
  return svgStr.slice(openEnd + 1, closeStart);
}

function renderVisualIntersection(picked, opts = {}) {
  const layer = document.getElementById('intersection-layer');
  if (!picked || !picked.length) { layer.classList.remove('active'); layer.innerHTML = ''; return; }
  if (typeof SceneEngine !== 'undefined') SceneEngine.clear();
  layer.classList.add('active');

  const catColors = { combat: '#dc4c4c', salvage: '#38bdf8', safe: '#e0a84b', mystery: '#a774e8' };
  const catNames = { combat: 'DANGER', salvage: 'SALVAGE', safe: 'SANCTUARY', mystery: 'MYSTERY' };

  const cueArt = (cue, cx, cy, ev_target_dist = null) => {
    if (cue === 'campfire') {
      return `
        <ellipse cx="${cx}" cy="${cy+60}" rx="46" ry="18" fill="#df8538" opacity="0.22"/>
        <path d="M${cx-24} ${cy+66} L${cx-6} ${cy+54} L${cx+16} ${cy+66} Z" fill="#5e3a24" stroke="#0b1017" stroke-width="2"/>
        <path d="M${cx-14} ${cy+62} Q${cx-12} ${cy+36} ${cx} ${cy+26} Q${cx+14} ${cy+38} ${cx+12} ${cy+62} Z" fill="#f97316"/>
        <path d="M${cx-6} ${cy+60} Q${cx} ${cy+40} ${cx+6} ${cy+60} Z" fill="#fde047"/>
        <path d="M${cx-6} ${cy+20} Q${cx-16} ${cy-2} ${cx+2} ${cy-22} Q${cx+14} ${cy-36} ${cx+4} ${cy-52}" stroke="#94a3b8" stroke-width="5" fill="none" opacity="0.4" stroke-linecap="round"/>
        <circle cx="${cx+10}" cy="${cy+8}" r="2.2" fill="#fde047" opacity="0.85"/><circle cx="${cx-12}" cy="${cy-6}" r="1.8" fill="#f97316" opacity="0.8"/>`;
    }
    if (cue === 'blackmarket') {
      return `
        <rect x="${cx-44}" y="${cy-8}" width="88" height="74" fill="none" stroke="#33455c" stroke-width="3"/>
        <line x1="${cx-22}" y1="${cy-8}" x2="${cx-22}" y2="${cy+66}" stroke="#33455c" stroke-width="3"/>
        <line x1="${cx}" y1="${cy-8}" x2="${cx}" y2="${cy+66}" stroke="#33455c" stroke-width="3"/>
        <line x1="${cx+22}" y1="${cy-8}" x2="${cx+22}" y2="${cy+66}" stroke="#33455c" stroke-width="3"/>
        <circle cx="${cx-28}" cy="${cy+12}" r="10" fill="#fde047" opacity="0.22"/>
        <rect x="${cx-33}" y="${cy+4}" width="10" height="14" rx="2" fill="#e0a84b" stroke="#0b1017" stroke-width="1.8"/>
        <circle cx="${cx+26}" cy="${cy+20}" r="10" fill="#a774e8" opacity="0.25"/>
        <rect x="${cx+21}" y="${cy+12}" width="10" height="14" rx="2" fill="#a774e8" stroke="#0b1017" stroke-width="1.8"/>
        <ellipse cx="${cx}" cy="${cy+58}" rx="28" ry="8" fill="#5e2a4a" stroke="#e0a84b" stroke-width="1.5"/>
        <circle cx="${cx-8}" cy="${cy+56}" r="3" fill="#fde047"/><circle cx="${cx+6}" cy="${cy+58}" r="2.5" fill="#fde047"/>`;
    }
    if (cue === 'blunderbuss') {
      return `
        <rect x="${cx-38}" y="${cy+10}" width="76" height="56" rx="3" fill="#0d141f" stroke="#33455c" stroke-width="3"/>
        <line x1="${cx-14}" y1="${cy+10}" x2="${cx-14}" y2="${cy+66}" stroke="#2a3a4f" stroke-width="3"/>
        <line x1="${cx+14}" y1="${cy+10}" x2="${cx+14}" y2="${cy+66}" stroke="#2a3a4f" stroke-width="3"/>
        <circle cx="${cx-24}" cy="${cy+30}" r="3.5" fill="#fde047"/><circle cx="${cx-12}" cy="${cy+30}" r="3.5" fill="#fde047"/>
        <rect x="${cx-4}" y="${cy+36}" width="32" height="7" rx="1.5" fill="#475569" stroke="#0b1017" stroke-width="2"/>
        <polygon points="${cx+26},${cy+32} ${cx+40},${cy+27} ${cx+40},${cy+50} ${cx+26},${cy+45}" fill="#e0a84b" stroke="#0b1017" stroke-width="2"/>
        <path d="M${cx+43} ${cy+36} Q${cx+52} ${cy+22} ${cx+44} ${cy+10}" stroke="#94a3b8" stroke-width="3.5" fill="none" opacity="0.55" stroke-linecap="round"/>`;
    }
    if (cue === 'barrel_monk') {
      return `
        <ellipse cx="${cx-6}" cy="${cy+46}" rx="34" ry="22" fill="#5e3e26" stroke="#0b1017" stroke-width="2.5"/>
        <line x1="${cx-20}" y1="${cy+26}" x2="${cx-20}" y2="${cy+66}" stroke="#33455c" stroke-width="3"/>
        <line x1="${cx+8}" y1="${cy+26}" x2="${cx+8}" y2="${cy+66}" stroke="#33455c" stroke-width="3"/>
        <circle cx="${cx+22}" cy="${cy+44}" r="11" fill="#0a0f16"/>
        <circle cx="${cx+19}" cy="${cy+42}" r="2.2" fill="#e8e2d5"/><circle cx="${cx+26}" cy="${cy+42}" r="2.2" fill="#e8e2d5"/>
        <rect x="${cx-42}" y="${cy+48}" width="7" height="18" fill="#e8dcc4"/><circle cx="${cx-38}" cy="${cy+43}" r="5.5" fill="#fde047"/>`;
    }
    if (cue === 'shrine') {
      return `
        <ellipse cx="${cx}" cy="${cy+60}" rx="38" ry="10" fill="#16485e" stroke="#38bdf8" stroke-width="2"/>
        <path d="M${cx-14} ${cy+54} L${cx-10} ${cy+12} Q${cx} ${cy-2} ${cx+10} ${cy+12} L${cx+14} ${cy+54} Z" fill="#64748b" stroke="#0b1017" stroke-width="2"/>
        <circle cx="${cx}" cy="${cy+2}" r="10" fill="#7c8ea3" stroke="#0b1017" stroke-width="2"/>
        <circle cx="${cx}" cy="${cy+2}" r="16" fill="none" stroke="#e0a84b" stroke-width="1.8" stroke-dasharray="3 3"/>
        <rect x="${cx-34}" y="${cy+42}" width="7" height="18" fill="#e8dcc4"/><circle cx="${cx-30}" cy="${cy+37}" r="5" fill="#fde047"/>
        <rect x="${cx+27}" y="${cy+44}" width="7" height="16" fill="#e8dcc4"/><circle cx="${cx+30}" cy="${cy+39}" r="5" fill="#fde047"/>`;
    }
    if (cue === 'moss_blue') {
      return `
        <path d="M${cx-48} ${cy+68} Q${cx-32} ${cy+28} ${cx-8} ${cy+44} Q${cx+14} ${cy+20} ${cx+36} ${cy+42} L${cx+48} ${cy+68} Z" fill="#38bdf8" opacity="0.82"/>
        <path d="M${cx-36} ${cy+10} Q${cx-10} ${cy-6} ${cx+8} ${cy+14} Q${cx-8} ${cy+22} ${cx-36} ${cy+10} Z" fill="#45b572" opacity="0.88"/>
        <circle cx="${cx-18}" cy="${cy+52}" r="4" fill="#e0f7ff" opacity="0.7"/><circle cx="${cx+18}" cy="${cy+46}" r="3.5" fill="#e0f7ff" opacity="0.7"/>`;
    }
    if (cue === 'moss_sump') {
      return `
        <ellipse cx="${cx}" cy="${cy+62}" rx="44" ry="11" fill="#1f1636" stroke="#a774e8" stroke-width="2"/>
        <path d="M${cx-42} ${cy+24} Q${cx-26} ${cy+2} ${cx-10} ${cy+26} Q${cx-26} ${cy+34} ${cx-42} ${cy+24} Z" fill="#df8538" opacity="0.9"/>
        <path d="M${cx+10} ${cy+48} C${cx+16} ${cy+16} ${cx+34} ${cy+12} ${cx+42} ${cy+46}" fill="none" stroke="#a774e8" stroke-width="5" stroke-linecap="round"/>
        <circle cx="${cx+24}" cy="${cy+22}" r="5" fill="#c084fc"/><circle cx="${cx+36}" cy="${cy+30}" r="3.5" fill="#38bdf8"/>`;
    }
    if (cue === 'pantry') {
      return `
        <rect x="${cx-36}" y="${cy-4}" width="72" height="72" rx="4" fill="#1e293b" stroke="#475569" stroke-width="3"/>
        <circle cx="${cx}" cy="${cy+32}" r="22" fill="none" stroke="#e0a84b" stroke-width="5"/>
        <line x1="${cx-20}" y1="${cy+32}" x2="${cx+20}" y2="${cy+32}" stroke="#e0a84b" stroke-width="4"/>
        <line x1="${cx}" y1="${cy+12}" x2="${cx}" y2="${cy+52}" stroke="#e0a84b" stroke-width="4"/>
        <circle cx="${cx}" cy="${cy+32}" r="6" fill="#5e4414" stroke="#e0a84b" stroke-width="2"/>`;
    }
    if (cue === 'seals') {
      return `
        <rect x="${cx-34}" y="${cy+2}" width="38" height="48" rx="2" fill="#e8dcc4" opacity="0.82" transform="rotate(-8 ${cx-15} ${cy+26})"/>
        <rect x="${cx-4}" y="${cy+12}" width="38" height="46" rx="2" fill="#f5ebd6" opacity="0.9" transform="rotate(6 ${cx+15} ${cy+35})"/>
        <circle cx="${cx+12}" cy="${cy+38}" r="14" fill="#dc4c4c" stroke="#e0a84b" stroke-width="2.5"/>
        <circle cx="${cx+12}" cy="${cy+38}" r="6" fill="none" stroke="#fde047" stroke-width="1.5"/>`;
    }
    if (cue === 'ogre') {
      return `
        <line x1="${cx-32}" y1="${cy+62}" x2="${cx+20}" y2="${cy-4}" stroke="#64748b" stroke-width="6" stroke-linecap="round"/>
        <ellipse cx="${cx+24}" cy="${cy-6}" rx="15" ry="9" transform="rotate(-35 ${cx+24} ${cy-6})" fill="#94a3b8" stroke="#0b1017" stroke-width="2"/>
        <path d="M${cx-28} ${cy+66} Q${cx} ${cy+42} ${cx+28} ${cy+66} Z" fill="#334155" stroke="#0b1017" stroke-width="2"/>
        <circle cx="${cx-18}" cy="${cy+20}" r="3" fill="#dc4c4c"/><circle cx="${cx-8}" cy="${cy+20}" r="3" fill="#dc4c4c"/>`;
    }
    if (cue === 'heist') {
      return `
        <rect x="${cx-28}" y="${cy+24}" width="56" height="42" rx="3" fill="#5e3e26" stroke="#e0a84b" stroke-width="2.5"/>
        <line x1="${cx-28}" y1="${cy+44}" x2="${cx+28}" y2="${cy+44}" stroke="#e0a84b" stroke-width="3"/>
        <line x1="${cx-40}" y1="${cy-10}" x2="${cx+36}" y2="${cy+66}" stroke="#94a3b8" stroke-width="3.5"/>
        <line x1="${cx+40}" y1="${cy-10}" x2="${cx-36}" y2="${cy+66}" stroke="#94a3b8" stroke-width="3.5"/>`;
    }
    if (cue === 'ore') {
      return `
        <polygon points="${cx-40},${cy+66} ${cx-26},${cy+18} ${cx-4},${cy+26} ${cx+12},${cy+66}" fill="#475569" stroke="#0b1017" stroke-width="2.5"/>
        <polygon points="${cx-8},${cy+66} ${cx+12},${cy+10} ${cx+36},${cy+24} ${cx+44},${cy+66}" fill="#64748b" stroke="#0b1017" stroke-width="2.5"/>
        <polygon points="${cx+10},${cy+34} ${cx+22},${cy+24} ${cx+28},${cy+40} ${cx+14},${cy+46}" fill="#cbd5e1" opacity="0.85"/>
        <circle cx="${cx-18}" cy="${cy+46}" r="4.5" fill="#e0a84b"/><circle cx="${cx+22}" cy="${cy+30}" r="3.5" fill="#fde047"/>`;
    }
    if (cue === 'crossover') {
      const dc = (typeof getDistrictById === 'function' && getDistrictById(ev_target_dist)) ? getDistrictById(ev_target_dist) : { accent: '#94a3b8' };
      return `
        <path d="M${cx-42} ${cy+66} L${cx-42} ${cy+6} Q${cx} ${cy-26} ${cx+42} ${cy+6} L${cx+42} ${cy+66}" fill="none" stroke="${dc.accent}" stroke-width="4" stroke-dasharray="6 4"/>
        <path d="M${cx-22} ${cy+32} L${cx+22} ${cy+32} M${cx+10} ${cy+20} L${cx+24} ${cy+32} L${cx+10} ${cy+44}" stroke="${dc.accent}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="${cx}" cy="${cy+10}" r="6" fill="${dc.accent}" opacity="0.8"/>`;
    }
    if (cue === 'guardroom') {
      return `
        <rect x="${cx-34}" y="${cy+22}" width="68" height="44" rx="3" fill="#2c3a4b" stroke="#94a3b8" stroke-width="2.5"/>
        <line x1="${cx-26}" y1="${cy+22}" x2="${cx-26}" y2="${cy-4}" stroke="#64748b" stroke-width="4"/>
        <line x1="${cx+26}" y1="${cy+22}" x2="${cx+26}" y2="${cy-4}" stroke="#64748b" stroke-width="4"/>
        <circle cx="${cx}" cy="${cy+10}" r="11" fill="#fde047" opacity="0.26"/>
        <rect x="${cx-6}" y="${cy+4}" width="12" height="14" rx="2" fill="#e0a84b" stroke="#0b1017" stroke-width="1.6"/>`;
    }
    if (cue === 'armory') {
      return `
        <rect x="${cx-36}" y="${cy+18}" width="72" height="48" rx="3" fill="#233041" stroke="#64748b" stroke-width="2.5"/>
        <line x1="${cx-18}" y1="${cy+4}" x2="${cx-18}" y2="${cy+58}" stroke="#cbd5e1" stroke-width="4" stroke-linecap="round"/>
        <line x1="${cx}" y1="${cy+8}" x2="${cx}" y2="${cy+58}" stroke="#94a3b8" stroke-width="4" stroke-linecap="round"/>
        <path d="M${cx+12} ${cy+22} H${cx+30} V${cy+44} Q${cx+21} ${cy+54} ${cx+12} ${cy+44} Z" fill="#475569" stroke="#e0a84b" stroke-width="2"/>`;
    }
    if (cue === 'glow_vein') {
      return `
        <polygon points="${cx-40},${cy+66} ${cx-24},${cy+14} ${cx-4},${cy+26} ${cx+8},${cy+66}" fill="#23354d" stroke="#38bdf8" stroke-width="2"/>
        <polygon points="${cx-6},${cy+66} ${cx+14},${cy+8} ${cx+38},${cy+22} ${cx+44},${cy+66}" fill="#2b2142" stroke="#a774e8" stroke-width="2"/>
        <circle cx="${cx-16}" cy="${cy+36}" r="5" fill="#38bdf8"/><circle cx="${cx+18}" cy="${cy+30}" r="5.5" fill="#c084fc"/><circle cx="${cx+6}" cy="${cy+52}" r="4" fill="#e0a84b"/>`;
    }
    if (cue === 'pastry_taster') {
      return `
        <ellipse cx="${cx}" cy="${cy+44}" rx="28" ry="18" fill="#5e3e26" stroke="#e0a84b" stroke-width="2.5"/>
        <path d="M${cx-18} ${cy+22} Q${cx-22} ${cy-2} ${cx} ${cy-4} Q${cx+22} ${cy-2} ${cx+18} ${cy+22} Z" fill="#f8fafc" stroke="#0b1017" stroke-width="2"/>
        <circle cx="${cx-6}" cy="${cy+36}" r="2.5" fill="#fde047"/><circle cx="${cx+6}" cy="${cy+36}" r="2.5" fill="#fde047"/>`;
    }
    if (cue === 'class_disc') {
      return `
        <circle cx="${cx}" cy="${cy+28}" r="28" fill="#e0a84b" opacity="0.16"/>
        <polygon points="${cx},${cy-4} ${cx+9},${cy+18} ${cx+32},${cy+20} ${cx+14},${cy+34} ${cx+20},${cy+56} ${cx},${cy+44} ${cx-20},${cy+56} ${cx-14},${cy+34} ${cx-32},${cy+20} ${cx-9},${cy+18}" fill="#e0a84b" stroke="#0b1017" stroke-width="2"/>`;
    }
    if (cue === 'signpost') {
      const dc = (typeof getDistrictById === 'function' && getDistrictById(ev_target_dist)) ? getDistrictById(ev_target_dist) : { accent: '#e0a84b' };
      return `
        <rect x="${cx-4}" y="${cy+12}" width="8" height="54" fill="#5e3a24" stroke="#0b1017" stroke-width="2"/>
        <polygon points="${cx-40},${cy+6} ${cx+30},${cy+6} ${cx+44},${cy+18} ${cx+30},${cy+30} ${cx-40},${cy+30}" fill="#233041" stroke="${dc.accent}" stroke-width="2.4"/>
        <line x1="${cx-26}" y1="${cy+18}" x2="${cx+22}" y2="${cy+18}" stroke="${dc.accent}" stroke-width="2.5" stroke-dasharray="5 3"/>
        <circle cx="${cx-30}" cy="${cy+18}" r="3.5" fill="#fde047"/>`;
    }
    if (cue === 'bivouac') {
      return `
        <ellipse cx="${cx}" cy="${cy+60}" rx="42" ry="12" fill="#45b572" opacity="0.2"/>
        <rect x="${cx-28}" y="${cy+38}" width="56" height="24" rx="4" fill="#2c3a4b" stroke="#45b572" stroke-width="2.2"/>
        <circle cx="${cx}" cy="${cy+24}" r="10" fill="#fde047" opacity="0.28"/>
        <rect x="${cx-5}" y="${cy+18}" width="10" height="14" rx="2" fill="#e0a84b" stroke="#0b1017" stroke-width="1.6"/>`;
    }
    if (cue === 'bailout') {
      return `
        <rect x="${cx-32}" y="${cy+6}" width="64" height="60" rx="4" fill="#111824" stroke="#94a3b8" stroke-width="2.5" stroke-dasharray="5 3"/>
        <path d="M${cx+16} ${cy+36} L${cx-16} ${cy+36} M${cx-6} ${cy+26} L${cx-18} ${cy+36} L${cx-6} ${cy+46}" stroke="#94a3b8" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    if (cue === 'reliquary') {
      return `
        <line x1="${cx}" y1="${cy-18}" x2="${cx}" y2="${cy+20}" stroke="#e0a84b" stroke-width="2.5" stroke-dasharray="3 2"/>
        <polygon points="${cx-16},${cy+20} ${cx+16},${cy+20} ${cx+11},${cy+42} ${cx-11},${cy+42}" fill="#4a3d59" stroke="#0b1017" stroke-width="2.5"/>
        <circle cx="${cx}" cy="${cy+31}" r="6" fill="#dc4c4c"/>
        <path d="M${cx-26} ${cy+62} Q${cx} ${cy+44} ${cx+26} ${cy+62}" fill="none" stroke="#a774e8" stroke-width="4" opacity="0.55"/>`;
    }
    return `
      <path d="M${cx-30} ${cy+4} L${cx-10} ${cy+48} M${cx-8} ${cy} L${cx+12} ${cy+44} M${cx+14} ${cy+6} L${cx+30} ${cy+48}" stroke="#dc4c4c" stroke-width="4.5" stroke-linecap="round" opacity="0.85"/>
      <circle cx="${cx-24}" cy="${cy-12}" r="3" fill="#fde047"/><circle cx="${cx-14}" cy="${cy-12}" r="3" fill="#fde047"/>
      <circle cx="${cx+22}" cy="${cy+56}" r="4.5" fill="#a774e8" opacity="0.8"/>`;
  };

  const baseDist = (typeof getDistrictById === 'function' && state?.currentDistrict && getDistrictById(state.currentDistrict))
    ? getDistrictById(state.currentDistrict)
    : { id: 'sluices', name: 'THE VAULTS', accent: '#e0a84b', bgFill: '#0d131c', wallLine: '#182230', floorFill: '#151f2d' };
  const curDist = opts.theme ? { ...baseDist, ...opts.theme } : baseDist;
  let layoutTitle = opts.title
    ? opts.title.toUpperCase()
    : (picked.length === 1 ? (picked[0].id === 'auditor_boss' ? 'SEALED VAULT GATE' : `${curDist.name.toUpperCase()} • CORRIDOR`) : `${curDist.name.toUpperCase()}`);
  const slots = picked.length === 1 ? [{ x: 480, w: 230, arr: '▲' }]
    : (picked.length === 2 ? [{ x: 270, w: 220, arr: '◄' }, { x: 690, w: 220, arr: '►' }]
    : [{ x: 185, w: 200, arr: '◄' }, { x: 480, w: 210, arr: '▲' }, { x: 775, w: 200, arr: '►' }]);

  const arches = picked.map((ev, i) => {
    const s = slots[i];
    const intel = getRoomIntel(ev);
    const showInsight = intel.tier >= 3;
    const showExact = intel.tier >= 2;
    const showCat = intel.tier >= 1;
    const trapSpotted = ev._trap && canSpotTrap(ev._trap);

    const isCross = !!ev._isCrossover;
    const isBorder = !!ev._isBorderSign;
    const isChain = !!ev._isChainStep;
    const isBail = !!ev._isBailout;
    const crossDist = (isCross || isBorder) && typeof getDistrictById === 'function' ? getDistrictById(ev._targetDistrict) : null;
    const strokeCol = isBail ? '#94a3b8'
      : (isChain ? (ev._accent || '#e0a84b')
      : ((isCross || isBorder) && crossDist ? crossDist.accent : (showCat ? catColors[ev.cat] : '#3a4f69')));
    const labelTop = isBail ? '► EXIT TRAIL'
      : (isChain ? ev.title
      : (isBorder && crossDist ? `🪧 → ${crossDist.shortName}`
      : (isCross && crossDist ? `⇄ ${crossDist.shortName}`
      : (showExact ? (showInsight ? `★ ${ev.title}` : ev.title) : (showCat ? catNames[ev.cat] : `PATH ${s.arr}`)))));
    const ttTitle = showExact ? ev.title : (showCat ? `${catNames[ev.cat]} Corridor` : `Uncharted Path ${s.arr}`);
    const ttSub = showInsight
      ? `★ WIS Insight (WIS ${intel.effWis} vs Secrecy ${intel.secrecy} • +10 XP)`
      : (showExact
        ? `Exact Read (WIS ${intel.effWis} vs Secrecy ${intel.secrecy})`
        : (showCat
          ? `Category Aura (WIS ${intel.effWis} vs Secrecy ${intel.secrecy})`
          : `Inspect the terrain clues visually (WIS ${intel.effWis} vs Secrecy ${intel.secrecy})`));
    const trapTxt = trapSpotted ? ` ⚠ TRAP SPOTTED: ${ev._trap.name}!` : '';
    const ttBody = (showInsight && ev.insightNote ? `★ ${ev.insightNote}` : (ev.sensory || ev.clue)) + trapTxt;

    const trapGlint = trapSpotted ? `
      <g class="trap-glint">
        <ellipse cx="${s.x}" cy="284" rx="42" ry="7" fill="#dc4c4c" opacity="0.28"/>
        <rect x="${s.x - 42}" y="264" width="84" height="18" rx="4" fill="#591c1c" stroke="#f87171" stroke-width="1.5"/>
        <text x="${s.x}" y="276" text-anchor="middle" fill="#fecaca" font-family="Inter,sans-serif" font-size="9.5" font-weight="800">⚠ TRAP</text>
      </g>` : '';

    return `<g class="arch-hotspot" onclick="pickPathway(${i})" data-tt-title="${ttTitle}" data-tt-sub="${ttSub}" data-tt-body="${ttBody}">
      <path d="M${s.x - s.w/2} 290 L${s.x - s.w/2} 130 Q${s.x} 48 ${s.x + s.w/2} 130 L${s.x + s.w/2} 290 Z"
        fill="#080d14" stroke="${strokeCol}" stroke-width="${showInsight ? 5.5 : (showCat ? 4.5 : 3.5)}"/>
      ${showCat ? `<path d="M${s.x - s.w/2 + 8} 286 L${s.x - s.w/2 + 8} 134 Q${s.x} 60 ${s.x + s.w/2 - 8} 134 L${s.x + s.w/2 - 8} 286 Z" fill="${strokeCol}" opacity="${showInsight ? 0.17 : 0.11}"/>` : ''}
      ${picked.length === 1 ? `<line x1="${s.x-80}" y1="240" x2="${s.x+80}" y2="240" stroke="#2c3e54" stroke-width="5"/><line x1="${s.x-65}" y1="262" x2="${s.x+65}" y2="262" stroke="#2c3e54" stroke-width="5"/>` : ''}
      ${cueArt(ev.cue, s.x, 215, ev._targetDistrict)}
      ${trapGlint}
      <rect x="${s.x - 86}" y="300" width="172" height="24" rx="4" fill="#141c27" stroke="${strokeCol}" stroke-width="1.5"/>
      <text x="${s.x}" y="316" text-anchor="middle" fill="${showCat ? strokeCol : '#e8e2d5'}" font-family="Cinzel,serif" font-size="11" font-weight="700">${labelTop.slice(0, 22)}</text>
    </g>`;
  }).join('');

  const distBgUrl = getDistrictBgUrl(curDist.id);
  layer.innerHTML = `${distBgUrl ? `<img class="stage-bg-cover" src="${distBgUrl}" alt="" onerror="this.remove()">` : ''}<svg viewBox="0 0 960 360" preserveAspectRatio="xMidYMid meet" width="100%" height="100%" style="position:relative; z-index:2; overflow:visible;">
    ${distBgUrl ? '' : `<g class="svg-fb">${renderDistrictBackdropSvg(curDist.id, opts.theme || null)}</g>`}
    <rect x="345" y="8" width="270" height="24" rx="4" fill="rgba(14,19,27,0.92)" stroke="${curDist.accent}" stroke-width="1.6"/>
    <text x="480" y="24" text-anchor="middle" fill="${curDist.accent}" font-family="Cinzel,serif" font-size="11.5" font-weight="700">${layoutTitle}</text>
    ${arches}
  </svg>`;
}

function slotBadgeIcon(slot, size = 14) {
  const s = size;
  const map = {
    mainHand: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M18.5 3.5L20.5 5.5L9.5 16.5L7.5 14.5L18.5 3.5Z" fill="currentColor"/><path d="M6 13L11 18L9.5 19.5L4.5 14.5L6 13Z" fill="#e0a84b"/><path d="M4 20L7.5 16.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    offHand: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M5 4H19V12C19 16.8 12 20.5 12 20.5C12 20.5 5 16.8 5 12V4Z" fill="currentColor" opacity="0.25" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="11" r="2.2" fill="#e0a84b"/></svg>`,
    head: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M5 14C5 8.5 8 5 12 5C16 5 19 8.5 19 14L18 19H6L5 14Z" fill="currentColor" opacity="0.25" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><line x1="8" y1="13" x2="16" y2="13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    body: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M8 4H16L20 8L17.5 10.5L16.5 9.5V20H7.5V9.5L6.5 10.5L4 8L8 4Z" fill="currentColor" opacity="0.25" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>`,
    pants: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M6.5 4H17.5L19 20H13.5L12 11.5L10.5 20H5L6.5 4Z" fill="currentColor" opacity="0.25" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>`,
    boots: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M7 4H13.5V13.5L19 15.5V20H6.5V4H7Z" fill="currentColor" opacity="0.25" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>`,
    ring: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="14" r="6" stroke="#e0a84b" stroke-width="2.2"/><polygon points="12,4 15,8 12,10.5 9,8" fill="#38bdf8"/></svg>`,
    ring1: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="14" r="6" stroke="#e0a84b" stroke-width="2.2"/><polygon points="12,4 15,8 12,10.5 9,8" fill="#38bdf8"/></svg>`,
    ring2: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="14" r="6" stroke="#e0a84b" stroke-width="2.2"/><polygon points="12,4 15,8 12,10.5 9,8" fill="#38bdf8"/></svg>`,
    amulet: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M6 5Q12 12 18 5" stroke="#e0a84b" stroke-width="2" fill="none"/><circle cx="12" cy="15.5" r="4.8" fill="#a774e8" stroke="currentColor" stroke-width="1.6"/></svg>`,
    compGear: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M12 3L14.5 9L21 9.8L16 14L17.5 20.5L12 17L6.5 20.5L8 14L3 9.8L9.5 9L12 3Z" fill="#e0a84b" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>`
  };
  return `<span class="slot-ico-badge" title="${(typeof SLOT_LABELS !== 'undefined' && SLOT_LABELS[slot]) ? SLOT_LABELS[slot] : slot}">${map[slot] || map.mainHand}</span>`;
}

/* ==================== M8.6 PNG-READY CORRIDOR TERRAIN PLATES ==================== */
function svgTerrainPlate(tId) {
  const def = typeof TERRAIN_TYPES !== 'undefined' ? TERRAIN_TYPES[tId] : null;
  if (!def) return '';
  let svg = '';
  if (tId === 'grease') {
    svg = `<svg viewBox="0 0 160 56" class="terrain-plate-svg" preserveAspectRatio="none">
      <ellipse cx="80" cy="34" rx="66" ry="15" fill="#78350f" opacity="0.72" stroke="#e0a84b" stroke-width="2"/>
      <ellipse cx="72" cy="31" rx="44" ry="8" fill="#d97706" opacity="0.55"/>
      <ellipse cx="56" cy="28" rx="16" ry="3.5" fill="#fef08a" opacity="0.65"/>
      <path d="M98 36 Q116 32 128 38" stroke="#fde047" stroke-width="2" fill="none" opacity="0.6"/>
    </svg>`;
  } else if (tId === 'spikes') {
    svg = `<svg viewBox="0 0 160 56" class="terrain-plate-svg" preserveAspectRatio="none">
      <rect x="14" y="34" width="132" height="14" rx="3" fill="#1e293b" stroke="#64748b" stroke-width="2"/>
      <polygon points="28,38 38,14 48,38" fill="#cbd5e1" stroke="#dc4c4c" stroke-width="1.8"/>
      <polygon points="56,38 66,10 76,38" fill="#e2e8f0" stroke="#dc4c4c" stroke-width="1.8"/>
      <polygon points="84,38 94,10 104,38" fill="#e2e8f0" stroke="#dc4c4c" stroke-width="1.8"/>
      <polygon points="112,38 122,14 132,38" fill="#cbd5e1" stroke="#dc4c4c" stroke-width="1.8"/>
    </svg>`;
  } else if (tId === 'moss_mn') {
    svg = `<svg viewBox="0 0 160 56" class="terrain-plate-svg" preserveAspectRatio="none">
      <ellipse cx="80" cy="38" rx="68" ry="13" fill="#0c4a6e" opacity="0.55"/>
      <path d="M18 44 Q40 20 64 34 Q84 16 106 32 Q126 22 142 44 Z" fill="#38bdf8" opacity="0.72" stroke="#0b1017" stroke-width="1.8"/>
      <circle cx="52" cy="30" r="3.2" fill="#e0f2fe"/><circle cx="88" cy="26" r="3.8" fill="#e0f2fe"/><circle cx="116" cy="33" r="2.8" fill="#bae6fd"/>
    </svg>`;
  } else if (tId === 'vent_hp') {
    svg = `<svg viewBox="0 0 160 56" class="terrain-plate-svg" preserveAspectRatio="none">
      <ellipse cx="80" cy="40" rx="58" ry="11" fill="#14532d" opacity="0.6" stroke="#45b572" stroke-width="2"/>
      <path d="M52 38 Q46 22 56 10" stroke="#86efac" stroke-width="3.2" fill="none" stroke-linecap="round" opacity="0.7"/>
      <path d="M80 38 Q72 20 82 6" stroke="#bbf7d0" stroke-width="3.6" fill="none" stroke-linecap="round" opacity="0.8"/>
      <path d="M108 38 Q102 24 112 12" stroke="#86efac" stroke-width="3.2" fill="none" stroke-linecap="round" opacity="0.7"/>
    </svg>`;
  } else if (tId === 'high_ground') {
    svg = `<svg viewBox="0 0 160 56" class="terrain-plate-svg" preserveAspectRatio="none">
      <polygon points="10,24 22,12 138,12 150,24" fill="#475569" stroke="#fde047" stroke-width="2"/>
      <rect x="10" y="24" width="140" height="28" fill="#334155" stroke="#0b1017" stroke-width="2"/>
      <line x1="52" y1="24" x2="52" y2="52" stroke="#1e293b" stroke-width="2"/>
      <line x1="108" y1="24" x2="108" y2="52" stroke="#1e293b" stroke-width="2"/>
    </svg>`;
  } else if (tId === 'low_ground') {
    svg = `<svg viewBox="0 0 160 56" class="terrain-plate-svg" preserveAspectRatio="none">
      <rect x="8" y="18" width="144" height="32" rx="4" fill="#090d14" stroke="#a774e8" stroke-width="2" stroke-dasharray="5 3"/>
      <line x1="36" y1="18" x2="36" y2="50" stroke="#2c1f44" stroke-width="3"/>
      <line x1="80" y1="18" x2="80" y2="50" stroke="#2c1f44" stroke-width="3"/>
      <line x1="124" y1="18" x2="124" y2="50" stroke="#2c1f44" stroke-width="3"/>
    </svg>`;
  } else if (tId === 'brass_vent') {
    svg = `<svg viewBox="0 0 160 56" class="terrain-plate-svg" preserveAspectRatio="none">
      <rect x="14" y="26" width="132" height="24" rx="4" fill="#291f12" stroke="#e0a84b" stroke-width="2.2"/>
      <circle cx="80" cy="38" r="11" fill="#132638" stroke="#fde047" stroke-width="2"/>
      <path d="M54 36 Q48 20 58 10 M80 34 Q74 18 82 6 M106 36 Q100 20 110 10" stroke="#fde047" stroke-width="2.6" fill="none" opacity="0.72" stroke-linecap="round"/>
    </svg>`;
  } else if (tId === 'scorched') {
    svg = `<svg viewBox="0 0 160 56" class="terrain-plate-svg" preserveAspectRatio="none">
      <rect x="12" y="28" width="136" height="22" rx="4" fill="#2b1209" stroke="#f97316" stroke-width="2.2"/>
      <path d="M28 42 Q42 18 56 42 M66 42 Q80 12 94 42 M104 42 Q118 18 132 42" fill="#f97316" opacity="0.82" stroke="#fde047" stroke-width="1.4"/>
    </svg>`;
  }
  const useWebpTile = ENABLE_PNG_TILES && AVAILABLE_TILE_ART.has(tId);
  const tUrl = ArtPreloader.url(def.png.replace('.png', '.webp'));
  if (!useWebpTile) return `<div class="terrain-plate" data-terrain="${tId}">${svg}</div>`;
  const readyCls = ArtPreloader.isReady(tUrl) ? 'is-ready' : '';
  return `<div class="terrain-plate" data-terrain="${tId}"><span class="svg-fb" style="display:none">${svg}</span><img src="${tUrl}" class="terrain-plate-png art-fade ${readyCls}" decoding="async" alt="" onload="this.classList.add('is-ready')" onerror="this.previousElementSibling?.setAttribute('style',''); this.remove()"/></div>`;
}

/* ==================== M8.6 MACRO VERTICAL CROSS-SECTION (MONARCH -> STARVED GARDENER) ==================== */
function renderVaultCrossSection() {
  if (!state || typeof CH1_DISTRICTS === 'undefined') return '';
  const prog1 = typeof getDistrictProgress === 'function' ? getDistrictProgress(1) : {};
  const prog2 = typeof getDistrictProgress === 'function' ? getDistrictProgress(2) : {};
  const sPct = prog1.sluices?.pct || 0;
  const cPct = prog1.cellblocks?.pct || 0;
  const rPct = prog1.crypts?.pct || 0;
  const sqPct = prog2.square?.pct || 0;
  const fnPct = prog2.foundry?.pct || 0;
  const leads = Math.min(9, state.discoveredLeads?.length || 0);
  const keyItems = (state.flags?.has_brass_seal ? 1 : 0) + (state.flags?.has_singing_chime ? 1 : 0);
  const gardenerReveal = Math.min(1, (leads + keyItems * 2 + ((state.chapter || 1) - 1) * 2) / 7);
  const unl = state.unlockedDistricts || ['sluices'];
  const hasSecret = !!state.flags?.dumbwaiter_found;
  const ch1Done = !!state.flags?.ch1_cleared || (state.chapter || 1) >= 2;
  const inCh2 = (state.chapter || 1) >= 2;
  const curD = state.currentDistrict || 'sluices';
  const curPos = { sluices: [120, 64], cellblocks: [270, 64], crypts: [420, 64], square: [185, 132], foundry: [365, 132] }[curD] || [120, 64];

  const distBox = (x, y, w, h, title, pct, col, locked, isCur) => {
    const fillW = Math.round(((w - 14) * Math.max(0, Math.min(100, pct))) / 100);
    return `
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="#101824" stroke="${isCur ? '#fde047' : col}" stroke-width="${isCur ? 2.4 : 1.4}" opacity="${locked ? 0.52 : 1}"/>
      <text x="${x + w/2}" y="${y + 14}" text-anchor="middle" fill="${col}" font-family="Inter,sans-serif" font-size="8.8" font-weight="800">${title}</text>
      <rect x="${x + 7}" y="${y + 20}" width="${w - 14}" height="6" rx="3" fill="#070b12" stroke="#243345" stroke-width="0.9"/>
      ${!locked && fillW > 0 ? `<rect x="${x + 7}" y="${y + 20}" width="${fillW}" height="6" rx="3" fill="${col}"/>` : ''}
      <text x="${x + w/2}" y="${y + 36}" text-anchor="middle" fill="#cbd5e1" font-family="Inter,sans-serif" font-size="8">${locked ? '🔒 Border Locked' : `${pct}% Explored`}</text>
    `;
  };

  return `
    <div class="cross-section-box">
      <div class="cs-head">
        <span class="display" style="color:var(--gold); font-size:11px;">🏔 VERTICAL VAULTS CROSS-SECTION • CH. ${state.chapter || 1}</span>
        <span style="font-size:10.5px; color:var(--muted);">🔑 Seal: ${state.flags?.has_brass_seal ? '✓' : '—'} • 🔔 Chime: ${state.flags?.has_singing_chime ? '✓' : '—'} • Evidence: ${leads}</span>
      </div>
      <svg viewBox="0 0 540 236" width="100%" style="display:block; border-radius:6px; border:1px solid var(--border); background:#080c12;">
        <rect x="0" y="0" width="540" height="42" fill="#231814"/>
        <line x1="0" y1="42" x2="540" y2="42" stroke="#e0a84b" stroke-width="2"/>
        <text x="12" y="15" fill="#e0a84b" font-family="Cinzel,serif" font-size="9" font-weight="700">0 FT • PALACE DINING HALL</text>
        <rect x="210" y="26" width="60" height="14" rx="2" fill="#5e3a1e" stroke="#0b1017" stroke-width="1.5"/>
        <ellipse cx="238" cy="22" rx="14" ry="7" fill="#d97706"/>
        <circle cx="294" cy="24" r="14" fill="#7c2d12" stroke="#e0a84b" stroke-width="1.4"/>
        <polygon points="286,11 290,3 294,8 298,3 302,11" fill="#fde047"/>
        <rect x="108" y="40" width="24" height="28" fill="#0c1118" stroke="#64748b" stroke-width="1.5"/>
        <line x1="120" y1="42" x2="120" y2="66" stroke="#e0a84b" stroke-width="1.5" stroke-dasharray="3 3"/>

        <rect x="0" y="43" width="540" height="75" fill="#101722"/>
        <text x="12" y="56" fill="#94a3b8" font-family="Cinzel,serif" font-size="8.5" font-weight="700">CH. I • THE KING'S PIT</text>
        <line x1="175" y1="88" x2="215" y2="88" stroke="#33455c" stroke-width="5"/>
        <line x1="325" y1="88" x2="365" y2="88" stroke="#33455c" stroke-width="5"/>

        ${distBox(65, 67, 110, 42, 'Kitchen Sluices', sPct, '#e0a84b', false, curD === 'sluices')}
        ${distBox(215, 67, 110, 42, 'Old Cellblocks', cPct, '#94a3b8', !unl.includes('cellblocks'), curD === 'cellblocks')}
        ${distBox(365, 67, 110, 42, 'Sunken Crypts', rPct, '#38bdf8', !unl.includes('crypts'), curD === 'crypts')}

        ${hasSecret ? `
          <path d="M58 42 L58 84 L65 84" fill="none" stroke="#dc4c4c" stroke-width="2" stroke-dasharray="3 2"/>
          <circle cx="58" cy="84" r="3.5" fill="#dc4c4c"/>
          <text x="54" y="64" text-anchor="end" fill="#fca5a5" font-family="Inter,sans-serif" font-size="7.5" font-weight="700">Lift</text>
        ` : ''}

        <rect x="0" y="119" width="540" height="62" fill="#0d131d"/>
        <line x1="0" y1="119" x2="540" y2="119" stroke="${ch1Done ? '#38bdf8' : '#243345'}" stroke-width="1.5" stroke-dasharray="6 4"/>
        <text x="12" y="131" fill="${ch1Done ? '#e0a84b' : '#475569'}" font-family="Cinzel,serif" font-size="8.5" font-weight="700">CH. II • THE BURIED STREETS ${inCh2 ? '(ACTIVE)' : (ch1Done ? '(UNSEALED)' : '(SEALED)')}</text>
        ${ch1Done ? `
          <line x1="255" y1="156" x2="295" y2="156" stroke="#33455c" stroke-width="5"/>
          ${distBox(115, 136, 140, 41, 'Sunken Square', sqPct, '#e0a84b', !unl.includes('square'), curD === 'square')}
          ${distBox(295, 136, 140, 41, 'Brass Foundry', fnPct, '#f97316', !unl.includes('foundry'), curD === 'foundry')}
        ` : `
          <g opacity="${0.18 + gardenerReveal * 0.5}" stroke="#e0a84b" stroke-width="1.4" fill="none">
            <path d="M130 176 V154 Q155 142 180 154 V176"/>
            <path d="M245 176 V150 Q270 136 295 150 V176"/>
            <path d="M360 176 V154 Q385 142 410 154 V176"/>
          </g>
        `}

        <circle cx="${curPos[0]}" cy="${curPos[1]}" r="4.5" fill="#fde047" stroke="#0b1017" stroke-width="1.3"/>

        <rect x="0" y="182" width="540" height="54" fill="#070a10"/>
        <g opacity="${0.10 + gardenerReveal * 0.85}">
          <path d="M270 205 Q210 186 120 119" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="4 3" opacity="0.55"/>
          <path d="M270 205 Q340 186 420 119" fill="none" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="4 3" opacity="0.5"/>
          <ellipse cx="270" cy="224" rx="165" ry="25" fill="#0c2438" stroke="#38bdf8" stroke-width="1.8"/>
          <circle cx="242" cy="215" r="3.5" fill="#38bdf8"/>
          <circle cx="270" cy="211" r="4.5" fill="#a774e8"/>
          <circle cx="298" cy="215" r="3.5" fill="#38bdf8"/>
          <text x="270" y="230" text-anchor="middle" fill="#7dd3fc" font-family="Cinzel,serif" font-size="8.5" font-weight="700">${(leads >= 4 || inCh2) ? 'THE STARVED GARDENER BREATHES BELOW' : '??? UNMAPPED DEEP STRATA ???'}</text>
        </g>
      </svg>
    </div>
  `;
}


/* ==================== M9.7 GLOBAL LIVE HERO VISUAL SYNC ==================== */
function refreshHeroVisuals() {
  if (typeof state === 'undefined' || !state?.hero || typeof svgHero !== 'function') return;
  const h = state.hero;

  // 1. Combat stage hero sprite (live in-place swap)
  const combatBox = document.getElementById('combat-hero-sprite');
  if (combatBox) {
    const pose = (typeof getHeroActivePose === 'function') ? getHeroActivePose() : 'idle';
    combatBox.innerHTML = svgHero(h.classId, h.raceId, h.equip, pose);
  }

  // 2. Active exploration scene hero mounts (#scene-layer [data-live-hero])
  document.querySelectorAll('#scene-layer [data-live-hero]').forEach(el => {
    const mode = el.getAttribute('data-live-hero');
    const heroSvg = svgHero(h.classId, h.raceId, h.equip, 'idle');
    if (mode === 'stage') {
      const hx = parseFloat(el.getAttribute('data-hx') || '178');
      const hy = parseFloat(el.getAttribute('data-hy') || '316');
      const hs = parseFloat(el.getAttribute('data-hs') || '1.26');
      el.innerHTML = placeStageActor(heroSvg, hx, hy, hs);
    } else {
      el.innerHTML = stripSvgWrap(heroSvg);
    }
  });

  // 3. Loadout paper-doll preview (if open)
  const dollBox = document.querySelector('#modal-body .doll-svg');
  if (dollBox) {
    dollBox.innerHTML = svgHero(h.classId, h.raceId, h.equip, 'idle');
  }

  // 4. Journal Hero & Passives portrait (if open)
  const journalBox = document.querySelector('[data-live-journal-hero]');
  if (journalBox) {
    journalBox.innerHTML = svgHero(h.classId, h.raceId, h.equip, 'idle');
  }
}
