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
    cha: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"><path d="M4 5C4 5 8 3 12 3C16 3 20 5 20 5V12C20 17 16 20 12 21C8 20 4 17 4 12V5Z" fill="#5e4414" stroke="#e0a84b" stroke-width="2"/><circle cx="9" cy="10" r="1.5" fill="#fde047"/><circle cx="15" cy="10" r="1.5" fill="#fde047"/><path d="M8.5 14.5C10 16.5 14 16.5 15.5 14.5" stroke="#fde047" stroke-width="2" stroke-linecap="round"/></svg>`,
    // LUCK: Four-Point Star (Violet)
    luck: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"><path d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z" fill="#a774e8" stroke="#e8d5ff" stroke-width="1.5" stroke-linejoin="round"/></svg>`
  };
  return `<span class="ico-inline">${svgs[k] || ''}</span>`;
}

const STAT_META = {
  str: { name: 'Strength', desc: 'Scales Heavy weapons • +1 Block on Guard per 2 STR • +2 HP moss/rest healing per 2 STR • Physical checks.' },
  dex: { name: 'Dexterity', desc: 'Scales Light/Finesse weapons • +3% Dodge per point • Stealth, lockpicking & trap checks.' },
  wis: { name: 'Wisdom', desc: 'Scales Relics • +1 passive MN/turn per 3 WIS (off at 0 MN) • Scales against Room Secrecy (0-1: Aura, +2: Exact, +4: Insight Bonus).' },
  cha: { name: 'Charisma', desc: 'Scales Bard gear • Scales against Enemy Cunning (0-1: Type, +2: Exact Move, +4: Next-Turn Read & +10% Dodge) • Merchant Discount.' },
  luck: { name: 'Luck', desc: '+4% Crit Chance per point • Better loot drops & hallucinatory Lead visions.' }
};

function svgHero(classId, raceId, equip = {}) {
  const skin = raceId === 'orc' ? '#7b9c64' : (raceId === 'elf' ? '#eed2bd' : '#e0b494');
  const isK = classId === 'knight', isA = classId === 'anti_priest', isR = classId === 'rogue', isB = classId === 'bard';
  const bodyFill = isK ? '#6c8096' : (isA ? '#3d1f30' : (isR ? '#23313d' : (isB ? '#5c2a4a' : '#cfc7b8')));
  const accent = isK ? '#e0a84b' : (isA ? '#dc4c4c' : (isR ? '#45b572' : (isB ? '#e0a84b' : '#38bdf8')));
  const mh = equip.mainHand ? (typeof ITEMS !== 'undefined' ? ITEMS[equip.mainHand] : null) : null;
  const oh = equip.offHand ? (typeof ITEMS !== 'undefined' ? ITEMS[equip.offHand] : null) : null;

  let headArt = `<path d="M-15,-14 Q-15,-29 0,-29 Q15,-29 15,-14" fill="none" stroke="${bodyFill}" stroke-width="5"/>`;
  if (isK || equip.head) {
    headArt = `<path d="M-15,-14 Q-15,-30 0,-30 Q15,-30 15,-14 L13,-9 L-13,-9 Z" fill="#8094ab"/><rect x="-9" y="-17" width="18" height="4" fill="#141c27"/>`;
  } else if (isR) {
    headArt = `<path d="M-16,-12 Q-16,-31 0,-32 Q16,-31 16,-12 L12,-18 L-12,-18 Z" fill="#1c2733"/><rect x="-11" y="-12" width="22" height="5" rx="2" fill="#2d4052"/>`;
  } else if (isB) {
    headArt = `<path d="M-17,-20 Q0,-34 18,-20 L14,-14 L-14,-14 Z" fill="#6b2d56"/><path d="M10,-24 Q22,-38 25,-28" fill="none" stroke="#45b572" stroke-width="3.2" stroke-linecap="round"/>`;
  }

  let mhArt = `<polygon points="19,-18 23,-18 24,18 18,18" fill="#cbd5e1"/><rect x="14" y="16" width="14" height="3.5" fill="#e0a84b"/>`;
  if (mh?.icon === 'censer') {
    mhArt = `<line x1="20" y1="6" x2="20" y2="24" stroke="#e0a84b" stroke-width="2"/><polygon points="14,24 26,24 23,34 17,34" fill="#8094ab"/><circle cx="20" cy="29" r="3" fill="#38bdf8" stroke="none"/>`;
  } else if (mh?.icon === 'knife') {
    mhArt = `<polygon points="19,-4 24,4 22,18 18,18" fill="#e2e8f0"/><rect x="15" y="16" width="10" height="3" fill="#45b572"/>`;
  } else if (mh?.icon === 'lute') {
    mhArt = `<line x1="22" y1="-16" x2="22" y2="12" stroke="#87502c" stroke-width="3.5"/><ellipse cx="22" cy="18" rx="9" ry="11" fill="#c98a4b"/><circle cx="22" cy="18" r="3" fill="#2b1a10" stroke="none"/>`;
  } else if (mh?.icon === 'ladle') {
    mhArt = `<line x1="21" y1="-18" x2="21" y2="22" stroke="#64748b" stroke-width="4"/><ellipse cx="21" cy="-20" rx="8" ry="5" fill="#94a3b8"/>`;
  }

  let ohArt = '';
  if (oh) {
    if (oh.icon === 'knife') ohArt = `<polygon points="-22,-2 -18,5 -19,18 -23,18" fill="#e2e8f0"/><rect x="-25" y="16" width="9" height="3" fill="#e0a84b"/>`;
    else if (oh.icon === 'frog' || oh.icon === 'lute') ohArt = `<ellipse cx="-21" cy="16" rx="7" ry="5" fill="#e0a84b"/><rect x="-16" y="14" width="7" height="4" fill="#c98a4b"/>`;
    else ohArt = `<path d="M-26,6 L-12,6 L-12,22 Q-19,31 -26,22 Z" fill="#7c8ea3"/>`;
  }

  return `<svg viewBox="-55 -55 110 115" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="0" cy="50" rx="24" ry="6" fill="rgba(0,0,0,0.45)"/>
    <g stroke="#0b1017" stroke-width="2.2" stroke-linejoin="round">
      <rect x="-14" y="34" width="10" height="14" rx="2" fill="#473527"/><rect x="4" y="34" width="10" height="14" rx="2" fill="#473527"/>
      <path d="M-18 4 L18 4 L20 38 L-20 38 Z" fill="${bodyFill}"/>
      <path d="M-6 4 L6 4 L7 37 L-7 37 Z" fill="${accent}" opacity="0.85"/>
      ${raceId === 'elf' ? `<polygon points="-14,-16 -24,-22 -13,-10" fill="${skin}"/><polygon points="14,-16 24,-22 13,-10" fill="${skin}"/>` : ''}
      <circle cx="0" cy="-14" r="14" fill="${skin}"/>
      ${raceId === 'dwarf' ? `<path d="M-12,-8 Q0,10 12,-8 Q6,4 0,6 Q-6,4 -12,-8 Z" fill="#87502c"/>` : ''}
      ${raceId === 'orc' ? `<polygon points="-7,-7 -5,-12 -3,-7" fill="#f5f0e1"/><polygon points="7,-7 5,-12 3,-7" fill="#f5f0e1"/>` : ''}
      ${headArt}
      ${mhArt}
      ${ohArt}
    </g>
  </svg>`;
}

function svgCompanion(id) {
  if (id === 'ted') {
    return `<svg viewBox="-40 -40 80 85"><g stroke="#0b1017" stroke-width="2"><path d="M-12,8 L12,8 L14,34 L-14,34 Z" fill="#6b533e"/><ellipse cx="0" cy="-2" rx="11" ry="9" fill="#948273"/><circle cx="-9" cy="-10" r="4.5" fill="#d4a3a3"/><circle cx="9" cy="-10" r="4.5" fill="#d4a3a3"/><rect x="4" y="12" width="22" height="5" rx="1" fill="#475569"/><polygon points="24,9 32,7 32,20 24,18" fill="#e0a84b"/></g></svg>`;
  }
  return `<svg viewBox="-40 -40 80 85"><g stroke="#0b1017" stroke-width="2"><path d="M-13,4 L13,4 L16,35 L-16,35 Z" fill="#6e5034"/><circle cx="0" cy="-8" r="10" fill="#e0b494"/><rect x="10" y="10" width="10" height="13" rx="2" fill="#e0a84b"/></g></svg>`;
}

function svgEnemy(sprite) {
  const map = {
    ogre: `<svg viewBox="-45 -45 90 90"><g stroke="#0b1017" stroke-width="2.2"><ellipse cx="0" cy="14" rx="26" ry="24" fill="#c48a7b"/><circle cx="0" cy="-18" r="14" fill="#b57a6b"/><line x1="-32" y1="-26" x2="-16" y2="34" stroke="#64748b" stroke-width="5"/><ellipse cx="-34" cy="-28" rx="11" ry="7" fill="#94a3b8"/></g></svg>`,
    crawler: `<svg viewBox="-45 -45 90 90"><g stroke="#0b1017" stroke-width="2.2"><path d="M-30,26 Q-32,-8 0,-12 Q32,-8 30,26 Z" fill="#89a162"/><ellipse cx="-10" cy="14" rx="10" ry="7" fill="#6b1a22"/><circle cx="-12" cy="2" r="3" fill="#fde047" stroke="none"/></g></svg>`,
    brute: `<svg viewBox="-45 -45 90 90"><g stroke="#0b1017" stroke-width="2.2"><rect x="-20" y="-6" width="40" height="40" rx="5" fill="#526478"/><circle cx="0" cy="-18" r="13" fill="#8fa0b3"/><rect x="-32" y="-12" width="12" height="36" rx="2" fill="#7c8ea3"/></g></svg>`,
    spitter: `<svg viewBox="-45 -45 90 90"><g stroke="#0b1017" stroke-width="2.2"><ellipse cx="0" cy="12" rx="18" ry="22" fill="#4f3775"/><circle cx="0" cy="-12" r="11" fill="#a774e8"/><circle cx="-4" cy="-12" r="2.5" fill="#38bdf8" stroke="none"/><circle cx="4" cy="-12" r="2.5" fill="#38bdf8" stroke="none"/></g></svg>`,
    sniper: `<svg viewBox="-45 -45 90 90"><g stroke="#0b1017" stroke-width="2.2"><path d="M-14,4 L14,4 L16,34 L-16,34 Z" fill="#4a3c31"/><circle cx="0" cy="-8" r="11" fill="#8f7e70"/><circle cx="-9" cy="-16" r="4.5" fill="#d4a3a3"/><circle cx="9" cy="-16" r="4.5" fill="#d4a3a3"/><line x1="-26" y1="8" x2="10" y2="8" stroke="#cbd5e1" stroke-width="4"/></g></svg>`,
    clerk: `<svg viewBox="-45 -45 90 90"><g stroke="#0b1017" stroke-width="2.2"><path d="M-16,-4 L16,-4 L20,36 L-20,36 Z" fill="#2a3445"/><circle cx="0" cy="-18" r="12" fill="#d8dee9"/><rect x="-30" y="2" width="16" height="20" fill="#f5ebd6"/></g></svg>`,
    zealot: `<svg viewBox="-45 -45 90 90"><g stroke="#0b1017" stroke-width="2.2"><path d="M-18,-6 L18,-6 L22,36 L-22,36 Z" fill="#4a1d28"/><circle cx="0" cy="-18" r="12" fill="#d4b8a8"/><circle cx="24" cy="10" r="8" fill="#dc4c4c"/></g></svg>`,
    // Upgraded Drainage Auditor Boss (tall blindfolded cosmic-bureaucratic Auditor w/ brass ledger-staff & giant red Stamp)
    auditor: `<svg viewBox="-50 -52 100 100"><g stroke="#0b1017" stroke-width="2.2" stroke-linejoin="round">
      <path d="M-24,-12 L24,-12 L32,42 L-32,42 Z" fill="#1e193d"/>
      <path d="M-7,-12 L7,-12 L9,42 L-9,42 Z" fill="#e0a84b"/>
      <circle cx="0" cy="-26" r="14" fill="#dbe3ed"/>
      <!-- Blindfold -->
      <rect x="-15" y="-31" width="30" height="7" rx="2" fill="#a774e8"/>
      <!-- Halo / Scales -->
      <circle cx="0" cy="-26" r="21" fill="none" stroke="#e0a84b" stroke-width="1.8" stroke-dasharray="4 3"/>
      <!-- Brass Ledger-Staff -->
      <line x1="-34" y1="-38" x2="-34" y2="40" stroke="#e0a84b" stroke-width="4"/>
      <rect x="-43" y="-34" width="18" height="14" rx="2" fill="#f5ebd6"/>
      <!-- Giant Red Stamp -->
      <rect x="20" y="4" width="18" height="10" rx="2" fill="#dc4c4c"/>
      <rect x="26" y="-8" width="6" height="12" fill="#6b4c33"/>
    </g></svg>`
  };
  return map[sprite] || map.ogre;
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
    frog: `<svg viewBox="0 0 48 48"><ellipse cx="24" cy="29" rx="14" ry="10" fill="#45b572" stroke="#0b1017" stroke-width="2.5"/><circle cx="17" cy="18" r="5" fill="#45b572" stroke="#0b1017" stroke-width="2"/><circle cx="31" cy="18" r="5" fill="#45b572" stroke="#0b1017" stroke-width="2"/><circle cx="17" cy="18" r="2" fill="#fde047"/><circle cx="31" cy="18" r="2" fill="#fde047"/><path d="M15 31 Q24 36 33 31" fill="none" stroke="#0b1017" stroke-width="2.2" stroke-linecap="round"/></svg>`
  };
  return m[k] || m.sword;
}

/* ============================================================================
   3. VISUAL LEAD ARTIFACTS (5 CHAPTER I LEADS)
   ============================================================================ */
const LEAD_ARTIFACTS = [
  {
    id: 'lead_form42b', title: 'Stamped Form 42-B',
    summary: 'A waterlogged parchment predating the Fat Monarch\'s dynasty by 400 years.',
    insight: 'The Vaults were not built as a dungeon—they were filed as a "Municipal Penance Conduit."',
    svg: `<svg viewBox="0 0 120 120"><rect x="22" y="14" width="76" height="92" rx="4" fill="#e8dcc4" stroke="#0b1017" stroke-width="3"/><line x1="34" y1="34" x2="86" y2="34" stroke="#526478" stroke-width="3"/><line x1="34" y1="48" x2="78" y2="48" stroke="#526478" stroke-width="3"/><line x1="34" y1="62" x2="82" y2="62" stroke="#526478" stroke-width="3"/><circle cx="74" cy="82" r="16" fill="#dc4c4c" opacity="0.85" stroke="#591c1c" stroke-width="2.5"/><text x="74" y="86" text-anchor="middle" fill="#fff" font-size="9" font-weight="800">42-B</text></svg>`
  },
  {
    id: 'lead_larder', title: 'Royal Larder Blueprint',
    summary: 'An ink schematic showing grease chutes draining straight from the palace into the deep.',
    insight: 'His Roundness\'s kitchens literally feed something vast sleeping beneath the pipes.',
    svg: `<svg viewBox="0 0 120 120"><rect x="14" y="20" width="92" height="80" rx="4" fill="#15324a" stroke="#38bdf8" stroke-width="2.5"/><path d="M28 36 H92 M28 56 H64 V84 M64 56 H92 V74" stroke="#7cd8fc" stroke-width="3" fill="none"/><circle cx="64" cy="84" r="7" fill="#e0a84b"/></svg>`
  },
  {
    id: 'lead_root', title: 'Bioluminescent Root Sample',
    summary: 'Blue moss filaments pulsing in a rhythmic 4-beat cadence like a slow heartbeat.',
    insight: 'The moss isn\'t plant life—it\'s a nervous system threading through the stone.',
    svg: `<svg viewBox="0 0 120 120"><path d="M60 18 C60 44 34 52 28 96 M60 18 C60 46 86 54 92 96 M60 36 V100" stroke="#38bdf8" stroke-width="4.5" stroke-linecap="round" fill="none"/><circle cx="60" cy="24" r="10" fill="#7cd8fc" opacity="0.85"/><circle cx="34" cy="76" r="5" fill="#38bdf8"/><circle cx="86" cy="76" r="5" fill="#38bdf8"/></svg>`
  },
  {
    id: 'lead_seal', title: 'Cracked Archivist Seal',
    summary: 'A heavy brass wax-seal bearing blindfolded scales and a tiny engraved soup ladle.',
    insight: 'An entity called "The Drainage Auditor" collects unpaid spiritual tariffs below Sub-Level 2.',
    svg: `<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="40" fill="#5e4414" stroke="#e0a84b" stroke-width="4"/><circle cx="60" cy="60" r="28" fill="none" stroke="#e0a84b" stroke-width="2" stroke-dasharray="4 3"/><path d="M40 52 H80 M60 38 V80" stroke="#fde047" stroke-width="3"/><path d="M52 24 L64 62 L76 92" stroke="#0b1017" stroke-width="3" fill="none"/></svg>`
  },
  {
    id: 'lead_rubbing', title: 'Acoustic Ledger Rubbing',
    summary: 'Charcoal rubbings of geometric basalt glyphs that hum when held near your ear.',
    insight: 'The Fat Monarch is just a noisy tenant sitting on top of a cosmic filtration engine.',
    svg: `<svg viewBox="0 0 120 120"><rect x="20" y="16" width="80" height="88" rx="4" fill="#232c38" stroke="#a774e8" stroke-width="2.5"/><polygon points="60,28 84,60 60,92 36,60" fill="none" stroke="#a774e8" stroke-width="3"/><circle cx="60" cy="60" r="11" fill="#38bdf8" opacity="0.8"/></svg>`
  }
];


/* ============================================================================
   7. CANVAS FX LOOP & INTERACTIVE VISUAL VAULT INTERSECTIONS (1 / 2 / 3 PATHS)
   ============================================================================ */
const FX = {
  floats: [], anims: [], shake: 0,
  spores: Array.from({ length: 24 }, () => ({ x: Math.random() * 960, y: Math.random() * 360, vy: -0.25 - Math.random() * 0.3, r: 1.5 + Math.random() * 1.8, p: Math.random() * 6 }))
};
function spawnFloat(x, y, text, color) { FX.floats.push({ x, y, text, color, life: 48 }); }
function spawnWeaponAnim(type, x = 660, y = 180) { FX.anims.push({ type, x, y, life: 22, maxLife: 22 }); if (type === 'slam') FX.shake = 10; }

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
    FX.anims = FX.anims.filter(a => a.life > 0);
    FX.anims.forEach(a => {
      const p = 1 - a.life / a.maxLife; ctx.save(); ctx.globalAlpha = 1 - p;
      if (a.type === 'slash') { ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 6*(1-p)+2; ctx.beginPath(); ctx.arc(a.x, a.y, 48, -Math.PI*0.7+p*0.6, Math.PI*0.25+p*0.6); ctx.stroke(); }
      else if (a.type === 'slam') { ctx.strokeStyle = '#e0a84b'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(a.x, a.y, 18+p*55, 0, Math.PI*2); ctx.stroke(); }
      else if (a.type === 'projectile') {
        const px = 220 + (a.x - 220) * Math.min(1, p * 1.4);
        ctx.strokeStyle = '#e0a84b'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(px-40, a.y); ctx.lineTo(px, a.y); ctx.stroke();
        if (p > 0.65) { ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(a.x, a.y, 24*(1-p), 0, Math.PI*2); ctx.fill(); }
      } else if (a.type === 'shockwave') { ctx.strokeStyle = '#a774e8'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(a.x, a.y, 15+p*140, 0, Math.PI*2); ctx.stroke(); }
      ctx.restore(); a.life--;
    });
    ctx.font = '700 19px Inter, sans-serif';
    FX.floats = FX.floats.filter(f => f.life > 0);
    FX.floats.forEach(f => {
      f.y -= 0.85; f.life--; ctx.globalAlpha = Math.min(1, f.life / 16);
      ctx.fillStyle = '#0b1017'; ctx.fillText(f.text, f.x+2, f.y+2);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y); ctx.globalAlpha = 1;
    });
  }
  requestAnimationFrame(fxLoop);
}

function renderStageBg() {
  document.getElementById('stage-bg-svg').innerHTML = `
    <rect width="960" height="360" fill="#0d131c"/>
    <path d="M40 290 L40 120 Q165 25 290 120 L290 290 Z" fill="#090e15" stroke="#223144" stroke-width="5"/>
    <path d="M335 290 L335 100 Q480 5 625 100 L625 290 Z" fill="#080c12" stroke="#2d4057" stroke-width="6"/>
    <path d="M670 290 L670 120 Q795 25 920 120 L920 290 Z" fill="#090e15" stroke="#223144" stroke-width="5"/>
    <rect x="0" y="280" width="960" height="80" fill="#16202e" stroke="#0b1017" stroke-width="3"/>
  `;
}

// Renders dynamic 1-path (Vault Door/Stairs), 2-path (T-Junction), or 3-path (X-Junction) SVG Intersection
function renderVisualIntersection(picked) {
  const layer = document.getElementById('intersection-layer');
  if (!picked || !picked.length) { layer.classList.remove('active'); layer.innerHTML = ''; return; }
  layer.classList.add('active');

  const catColors = { combat: '#dc4c4c', salvage: '#38bdf8', safe: '#e0a84b', mystery: '#a774e8' };
  const catNames = { combat: 'DANGER', salvage: 'SALVAGE', safe: 'SANCTUARY', mystery: 'MYSTERY' };

  const cueArt = (cue, cx, cy) => {
    if (cue === 'moss') return `<path d="M${cx-42} ${cy+68} Q${cx-18} ${cy+42} ${cx+10} ${cy+56} Q${cx+30} ${cy+44} ${cx+46} ${cy+68} Z" fill="#38bdf8" opacity="0.8"/>`;
    if (cue === 'smoke') return `<path d="M${cx-12} ${cy+65} Q${cx-24} ${cy+35} ${cx-4} ${cy+15} Q${cx+14} ${cy-5} ${cx} ${cy-28}" stroke="#94a3b8" stroke-width="6" fill="none" opacity="0.45" stroke-linecap="round"/><circle cx="${cx}" cy="${cy+62}" r="10" fill="#df8538" opacity="0.75"/>`;
    if (cue === 'pipes') return `<rect x="${cx-44}" y="${cy-20}" width="88" height="10" rx="3" fill="#475569"/><rect x="${cx-34}" y="${cy+18}" width="12" height="50" fill="#64748b"/>`;
    if (cue === 'seals') return `<circle cx="${cx}" cy="${cy+22}" r="16" fill="#dc4c4c" opacity="0.8" stroke="#e0a84b" stroke-width="2.5"/><rect x="${cx-24}" y="${cy-14}" width="48" height="24" rx="2" fill="#e8dcc4" opacity="0.75"/>`;
    if (cue === 'candles') return `<rect x="${cx-20}" y="${cy+46}" width="8" height="22" fill="#e8dcc4"/><circle cx="${cx-16}" cy="${cy+40}" r="6" fill="#fde047" opacity="0.9"/><rect x="${cx+14}" y="${cy+50}" width="8" height="18" fill="#e8dcc4"/><circle cx="${cx+18}" cy="${cy+44}" r="5" fill="#fde047" opacity="0.9"/>`;
    return `<path d="M${cx-26} ${cy+6} L${cx-8} ${cy+44} M${cx-6} ${cy+2} L${cx+12} ${cy+40} M${cx+14} ${cy+8} L${cx+28} ${cy+44}" stroke="#dc4c4c" stroke-width="4" stroke-linecap="round" opacity="0.8"/>`;
  };

  let layoutTitle = picked.length === 1 ? 'SINGLE VAULT GATE' : (picked.length === 2 ? 'T-JUNCTION CORRIDOR' : 'X-JUNCTION CROSSROADS');
  const slots = picked.length === 1 ? [{ x: 480, w: 230, arr: '▲' }]
    : (picked.length === 2 ? [{ x: 270, w: 220, arr: '◄' }, { x: 690, w: 220, arr: '►' }]
    : [{ x: 185, w: 200, arr: '◄' }, { x: 480, w: 210, arr: '▲' }, { x: 775, w: 200, arr: '►' }]);

  const arches = picked.map((ev, i) => {
    const s = slots[i];
    const intel = getRoomIntel(ev);
    const showInsight = intel.tier >= 3;
    const showExact = intel.tier >= 2;
    const showCat = intel.tier >= 1;
    const strokeCol = showCat ? catColors[ev.cat] : '#3a4f69';
    const labelTop = showExact ? (showInsight ? `★ ${ev.title}` : ev.title) : (showCat ? catNames[ev.cat] : `PATH ${s.arr}`);
    const ttTitle = showExact ? ev.title : (showCat ? `${catNames[ev.cat]} Corridor` : 'Unknown Corridor');
    const ttSub = showInsight
      ? `★ WIS Insight (WIS ${intel.effWis} vs Secrecy ${intel.secrecy} • +15% XP)`
      : (showExact
        ? `Exact Read (WIS ${intel.effWis} vs Secrecy ${intel.secrecy})`
        : (showCat
          ? `Category Aura (WIS ${intel.effWis} vs Secrecy ${intel.secrecy})`
          : `Unidentified (WIS ${intel.effWis} vs Secrecy ${intel.secrecy})`));
    const ttBody = showInsight && ev.insightNote ? `${ev.clue} — ★ ${ev.insightNote}` : ev.clue;

    return `<g class="arch-hotspot" onclick="pickPathway(${i})" data-tt-title="${ttTitle}" data-tt-sub="${ttSub}" data-tt-body="${ttBody}">
      <path d="M${s.x - s.w/2} 290 L${s.x - s.w/2} 130 Q${s.x} 48 ${s.x + s.w/2} 130 L${s.x + s.w/2} 290 Z"
        fill="#090e15" stroke="${strokeCol}" stroke-width="${showInsight ? 5.5 : (showCat ? 4.5 : 3.5)}"/>
      ${showCat ? `<path d="M${s.x - s.w/2 + 8} 286 L${s.x - s.w/2 + 8} 134 Q${s.x} 60 ${s.x + s.w/2 - 8} 134 L${s.x + s.w/2 - 8} 286 Z" fill="${strokeCol}" opacity="${showInsight ? 0.17 : 0.11}"/>` : ''}
      ${picked.length === 1 ? `<line x1="${s.x-80}" y1="240" x2="${s.x+80}" y2="240" stroke="#2c3e54" stroke-width="5"/><line x1="${s.x-65}" y1="262" x2="${s.x+65}" y2="262" stroke="#2c3e54" stroke-width="5"/>` : ''}
      ${cueArt(ev.cue, s.x, 215)}
      <rect x="${s.x - 86}" y="300" width="172" height="24" rx="4" fill="#141c27" stroke="${strokeCol}" stroke-width="1.5"/>
      <text x="${s.x}" y="316" text-anchor="middle" fill="${showCat ? strokeCol : '#e8e2d5'}" font-family="Cinzel,serif" font-size="11" font-weight="700">${labelTop.slice(0, 22)}</text>
    </g>`;
  }).join('');

  layer.innerHTML = `<svg viewBox="0 0 960 360" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
    <rect width="960" height="360" fill="#0d131c"/>
    <rect x="0" y="288" width="960" height="72" fill="#151f2d" stroke="#0b1017" stroke-width="3"/>
    <rect x="370" y="12" width="220" height="24" rx="4" fill="rgba(14,19,27,0.88)" stroke="#33455c" stroke-width="1.5"/>
    <text x="480" y="28" text-anchor="middle" fill="#e0a84b" font-family="Cinzel,serif" font-size="11.5" font-weight="700">${layoutTitle}</text>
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
