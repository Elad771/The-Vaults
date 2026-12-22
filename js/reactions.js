/* ============================================================================
   16. 3-FRAME ILLUSTRATED PROLOGUES, HERO THOUGHT BUBBLES & INTERNAL DILEMMAS
   ============================================================================ */
const PROLOGUE_FRAMES = {
  knight: [
    {
      title: 'I. Lady Margaret\'s Guard',
      caption: 'Born to the upper-lower class, your strength won you a squire\'s place in Lady Margaret\'s Guard—the one order in the Empire open to anyone with a straight spine.',
      svg: `<svg viewBox="0 0 640 240" xmlns="http://www.w3.org/2000/svg">
        <rect width="640" height="240" fill="#121a26"/>
        <rect x="0" y="185" width="640" height="55" fill="#1b2636"/>
        <path d="M120 185 L120 75 Q220 20 320 75 L320 185 Z" fill="#0d141f" stroke="#33455c" stroke-width="4"/>
        <path d="M265 66 L375 66 L375 135 Q320 198 265 135 Z" fill="#526478" stroke="#e0a84b" stroke-width="4"/>
        <path d="M320 82 L320 162 M288 118 L352 118" stroke="#e0a84b" stroke-width="5" stroke-linecap="round"/>
        <circle cx="320" cy="118" r="14" fill="none" stroke="#f8fafc" stroke-width="2.5"/>
        <circle cx="475" cy="95" r="18" fill="#e0b494" stroke="#0b1017" stroke-width="3"/>
        <path d="M450 118 L500 118 L508 188 L442 188 Z" fill="#6c8096" stroke="#0b1017" stroke-width="3"/>
        <polygon points="512,62 518,62 520,145 510,145" fill="#cbd5e1" stroke="#0b1017" stroke-width="2.5"/>
        <rect x="502" y="142" width="26" height="5" fill="#e0a84b"/>
      </svg>`
    },
    {
      title: 'II. Two Weeks Ago',
      caption: 'Two years after your knighting, the Fat Monarch had dear Lady Margaret beheaded without trial. One by one, her loyal guards were hunted down.',
      svg: `<svg viewBox="0 0 640 240" xmlns="http://www.w3.org/2000/svg">
        <rect width="640" height="240" fill="#18121a"/>
        <rect x="0" y="180" width="640" height="60" fill="#211a24"/>
        <polygon points="85,0 175,0 175,135 130,165 85,135" fill="#7f1d1d" stroke="#0b1017" stroke-width="3"/>
        <polygon points="465,0 555,0 555,135 510,165 465,135" fill="#7f1d1d" stroke="#0b1017" stroke-width="3"/>
        <g transform="translate(320,175) rotate(-18)">
          <path d="M-42 -28 L42 -28 L42 12 Q0 42 -42 12 Z" fill="#475569" stroke="#e0a84b" stroke-width="3"/>
          <line x1="-22" y1="-22" x2="26" y2="26" stroke="#dc4c4c" stroke-width="5"/>
        </g>
        <g stroke="#64748b" stroke-width="2" opacity="0.45">
          <line x1="180" y1="20" x2="165" y2="65"/><line x1="290" y1="35" x2="275" y2="80"/>
          <line x1="410" y1="15" x2="395" y2="60"/><line x1="350" y1="75" x2="335" y2="120"/>
        </g>
      </svg>`
    },
    {
      title: 'III. Before the Throne',
      caption: 'They caught you still wearing her chipped blade. Now you stand in chains before His Chubbiness—ruining the mood of his roast duck.',
      svg: `<svg viewBox="0 0 640 240" xmlns="http://www.w3.org/2000/svg">
        <rect width="640" height="240" fill="#17141f"/>
        <rect x="0" y="180" width="640" height="60" fill="#29211b"/>
        <path d="M230 155 Q320 120 410 155" fill="none" stroke="#94a3b8" stroke-width="6" stroke-dasharray="10 6"/>
        <rect x="195" y="142" width="44" height="32" rx="6" fill="#64748b" stroke="#0b1017" stroke-width="3"/>
        <rect x="401" y="142" width="44" height="32" rx="6" fill="#64748b" stroke="#0b1017" stroke-width="3"/>
        <polygon points="315,42 325,42 328,175 312,175" fill="#cbd5e1" stroke="#0b1017" stroke-width="3"/>
        <rect x="292" y="138" width="56" height="8" rx="2" fill="#e0a84b" stroke="#0b1017" stroke-width="2.5"/>
        <polygon points="300,14 308,30 320,18 332,30 340,14 338,38 302,38" fill="#e0a84b" opacity="0.5"/>
      </svg>`
    }
  ],
  rogue: [
    {
      title: 'I. The Orphanage Soup',
      caption: 'Abandoned at birth, you learned early that Ted always got more soup than you—and that wasn\'t fair. So you started stealing your own.',
      svg: `<svg viewBox="0 0 640 240" xmlns="http://www.w3.org/2000/svg">
        <rect width="640" height="240" fill="#131720"/>
        <rect x="60" y="155" width="520" height="85" fill="#3a281c" stroke="#0b1017" stroke-width="3"/>
        <ellipse cx="215" cy="145" rx="68" ry="24" fill="#64748b" stroke="#0b1017" stroke-width="3"/>
        <ellipse cx="215" cy="142" rx="56" ry="16" fill="#d97706"/>
        <path d="M195 112 Q205 90 198 70 M228 110 Q238 88 230 66" stroke="#fde68a" stroke-width="4" fill="none" opacity="0.65" stroke-linecap="round"/>
        <text x="215" y="198" text-anchor="middle" fill="#e0a84b" font-family="Cinzel,serif" font-size="13" font-weight="700">TED\'S BOWL</text>
        <ellipse cx="445" cy="152" rx="46" ry="15" fill="#475569" stroke="#0b1017" stroke-width="3"/>
        <ellipse cx="445" cy="152" rx="34" ry="9" fill="#1e293b"/>
        <text x="445" y="198" text-anchor="middle" fill="#94a3b8" font-family="Cinzel,serif" font-size="13" font-weight="700">YOURS</text>
      </svg>`
    },
    {
      title: 'II. Pies, Tarts & Pastry Knives',
      caption: 'Hot pies off balconies became quiches and strudels in the Outer City. When the guard closed in, you learned pastry knives cut flesh just as neatly.',
      svg: `<svg viewBox="0 0 640 240" xmlns="http://www.w3.org/2000/svg">
        <rect width="640" height="240" fill="#0d1420"/>
        <circle cx="520" cy="54" r="28" fill="#e2e8f0" opacity="0.85"/>
        <polygon points="0,240 160,125 320,240" fill="#182230" stroke="#0b1017" stroke-width="3"/>
        <polygon points="240,240 430,115 640,240" fill="#1c2938" stroke="#0b1017" stroke-width="3"/>
        <ellipse cx="320" cy="152" rx="46" ry="18" fill="#d99b52" stroke="#0b1017" stroke-width="3"/>
        <path d="M276 150 Q320 120 364 150" fill="#f5c96b" stroke="#0b1017" stroke-width="2.5"/>
        <path d="M355 128 L420 75 L402 128 Z" fill="#e2e8f0" stroke="#0b1017" stroke-width="2.5"/>
        <rect x="342" y="122" width="20" height="7" transform="rotate(35 352 125)" fill="#45b572"/>
      </svg>`
    },
    {
      title: 'III. The Royal Kitchen Heist',
      caption: 'Yesterday you pulled your biggest gig yet—breaking into the Fat Monarch\'s own kitchens. That bastard had more pastries stored than you\'d stolen in your whole life.',
      svg: `<svg viewBox="0 0 640 240" xmlns="http://www.w3.org/2000/svg">
        <rect width="640" height="240" fill="#121622"/>
        <polygon points="320,10 155,240 485,240" fill="#fde047" opacity="0.12"/>
        <rect x="190" y="140" width="260" height="65" rx="6" fill="#4f3520" stroke="#0b1017" stroke-width="3"/>
        <ellipse cx="250" cy="136" rx="34" ry="14" fill="#e0a84b" stroke="#0b1017" stroke-width="2.5"/>
        <ellipse cx="320" cy="128" rx="40" ry="16" fill="#f5c96b" stroke="#0b1017" stroke-width="2.5"/>
        <ellipse cx="390" cy="136" rx="34" ry="14" fill="#d97706" stroke="#0b1017" stroke-width="2.5"/>
        <line x1="110" y1="45" x2="210" y2="175" stroke="#94a3b8" stroke-width="5"/>
        <line x1="530" y1="45" x2="430" y2="175" stroke="#94a3b8" stroke-width="5"/>
      </svg>`
    }
  ],
  true_priest: [
    {
      title: 'I. Before the Fire',
      caption: 'You hated prayer—priests smelled weird, and you were happy enough complaining about dirty crops beside your beloved Angela. Then the Church burned her as a witch.',
      svg: `<svg viewBox="0 0 640 240" xmlns="http://www.w3.org/2000/svg">
        <rect width="640" height="240" fill="#18202c"/>
        <circle cx="150" cy="64" r="32" fill="#fde047" opacity="0.8"/>
        <rect x="0" y="165" width="640" height="75" fill="#273626"/>
        <path d="M445 190 Q440 110 485 74 Q532 115 525 190 Z" fill="#f97316" opacity="0.9"/>
        <path d="M465 190 Q485 120 505 190 Z" fill="#fde047"/>
        <circle cx="215" cy="122" r="14" fill="#e0b494"/><rect x="203" y="138" width="24" height="36" rx="4" fill="#64748b"/>
        <circle cx="260" cy="125" r="13" fill="#eed2bd"/><rect x="249" y="140" width="22" height="34" rx="4" fill="#a774e8"/>
      </svg>`
    },
    {
      title: 'II. Solitary Confinement',
      caption: 'Blinded by grief, you fought the priests and were locked in pitch-black solitary until pain, strange church smoke, and forced confession finally broke the dark.',
      svg: `<svg viewBox="0 0 640 240" xmlns="http://www.w3.org/2000/svg">
        <rect width="640" height="240" fill="#080a10"/>
        <g stroke="#33455c" stroke-width="8">
          <line x1="210" y1="20" x2="210" y2="220"/><line x1="265" y1="20" x2="265" y2="220"/>
          <line x1="320" y1="20" x2="320" y2="220"/><line x1="375" y1="20" x2="375" y2="220"/>
          <line x1="430" y1="20" x2="430" y2="220"/>
        </g>
        <path d="M120 225 Q220 175 320 190 Q420 205 520 155" stroke="#a774e8" stroke-width="10" fill="none" opacity="0.45" stroke-linecap="round"/>
        <path d="M160 200 Q270 140 380 165 Q460 180 540 120" stroke="#38bdf8" stroke-width="6" fill="none" opacity="0.4" stroke-linecap="round"/>
      </svg>`
    },
    {
      title: 'III. Reborn Under Blue Sky',
      caption: 'Stepping back into sunlight, you knew Angela was innocent. You marched to the Inner Ring to beg the Fat Monarch to reform the corrupt Church—and feed the poor.',
      svg: `<svg viewBox="0 0 640 240" xmlns="http://www.w3.org/2000/svg">
        <rect width="640" height="240" fill="#132c45"/>
        <circle cx="320" cy="72" r="44" fill="#fde047" opacity="0.9"/>
        <path d="M0 180 Q320 140 640 180 L640 240 L0 240 Z" fill="#1b2636"/>
        <rect x="275" y="118" width="90" height="95" rx="6" fill="#e8dcc4" stroke="#0b1017" stroke-width="3"/>
        <line x1="292" y1="142" x2="348" y2="142" stroke="#38bdf8" stroke-width="4"/>
        <line x1="292" y1="162" x2="342" y2="162" stroke="#526478" stroke-width="3.5"/>
        <line x1="292" y1="180" x2="338" y2="180" stroke="#526478" stroke-width="3.5"/>
      </svg>`
    }
  ],
  anti_priest: [
    {
      title: 'I. Before the Fire',
      caption: 'You hated prayer—priests smelled weird, and you complained about dirty crops beside Angela. Then the Church burned her as a witch and dragged you away.',
      svg: `<svg viewBox="0 0 640 240" xmlns="http://www.w3.org/2000/svg">
        <rect width="640" height="240" fill="#1c1218"/>
        <rect x="0" y="170" width="640" height="70" fill="#26181f"/>
        <path d="M270 190 Q275 88 320 48 Q365 92 370 190 Z" fill="#dc4c4c"/>
        <path d="M294 190 Q320 96 346 190 Z" fill="#fde047"/>
      </svg>`
    },
    {
      title: 'II. The Confession',
      caption: 'In pitch-black solitary, pain and sacred mind-altering smoke made everything make sense. Confession silenced the hurt—you finally found G-O-D.',
      svg: `<svg viewBox="0 0 640 240" xmlns="http://www.w3.org/2000/svg">
        <rect width="640" height="240" fill="#09070d"/>
        <circle cx="320" cy="115" r="72" fill="#a774e8" opacity="0.2"/>
        <circle cx="320" cy="115" r="42" fill="none" stroke="#e0a84b" stroke-width="3" stroke-dasharray="6 4"/>
        <polygon points="320,65 344,125 296,125" fill="#dc4c4c" stroke="#0b1017" stroke-width="3"/>
        <circle cx="320" cy="108" r="8" fill="#fde047"/>
      </svg>`
    },
    {
      title: 'III. Missionary to the Inner Ring',
      caption: 'Climbing from prisoner to inquisitor, you volunteered for the one mission every other priest feared: demanding more royal gold from the Fat Monarch himself.',
      svg: `<svg viewBox="0 0 640 240" xmlns="http://www.w3.org/2000/svg">
        <rect width="640" height="240" fill="#1b101c"/>
        <line x1="320" y1="22" x2="320" y2="92" stroke="#e0a84b" stroke-width="4" stroke-dasharray="5 3"/>
        <polygon points="278,92 362,92 346,162 294,162" fill="#4a3d59" stroke="#0b1017" stroke-width="3.5"/>
        <circle cx="320" cy="126" r="14" fill="#dc4c4c"/>
        <path d="M220 198 Q320 142 420 198" fill="none" stroke="#a774e8" stroke-width="7" opacity="0.55"/>
      </svg>`
    }
  ],
  bard: [
    {
      title: 'I. A World of Dying Frogs',
      caption: 'Born deaf from colossal earwax in a village on the Empire\'s edge, every voice sounded like a muffled frog—so you mastered reading faces at the speed of sight.',
      svg: `<svg viewBox="0 0 640 240" xmlns="http://www.w3.org/2000/svg">
        <rect width="640" height="240" fill="#131c24"/>
        <rect x="0" y="176" width="640" height="64" fill="#233026"/>
        <circle cx="195" cy="132" r="22" fill="#e0b494" stroke="#0b1017" stroke-width="3"/>
        <ellipse cx="320" cy="86" rx="74" ry="42" fill="#1b2636" stroke="#45b572" stroke-width="3"/>
        <ellipse cx="320" cy="92" rx="28" ry="18" fill="#45b572" stroke="#0b1017" stroke-width="2.5"/>
        <circle cx="308" cy="74" r="8" fill="#45b572" stroke="#0b1017" stroke-width="2"/><circle cx="332" cy="74" r="8" fill="#45b572" stroke="#0b1017" stroke-width="2"/>
        <circle cx="308" cy="74" r="3" fill="#fde047"/><circle cx="332" cy="74" r="3" fill="#fde047"/>
        <circle cx="445" cy="132" r="22" fill="#eed2bd" stroke="#0b1017" stroke-width="3"/>
      </svg>`
    },
    {
      title: 'II. The Monk from The Weast',
      caption: 'A strange monk from The Weast (Snorth of town) peered in with a tele-device and brewed yummy-tummy-ear-soup. The wax melted—and suddenly you could hear everything!',
      svg: `<svg viewBox="0 0 640 240" xmlns="http://www.w3.org/2000/svg">
        <rect width="640" height="240" fill="#161426"/>
        <circle cx="245" cy="112" r="22" fill="#6b2d56" stroke="#e0a84b" stroke-width="3"/>
        <line x1="270" y1="112" x2="345" y2="112" stroke="#e0a84b" stroke-width="8" stroke-linecap="round"/>
        <circle cx="352" cy="112" r="14" fill="#38bdf8" stroke="#0b1017" stroke-width="3"/>
        <ellipse cx="445" cy="155" rx="46" ry="18" fill="#87502c" stroke="#0b1017" stroke-width="3"/>
        <ellipse cx="445" cy="152" rx="36" ry="11" fill="#45b572"/>
        <path d="M430 124 Q445 96 460 124" fill="none" stroke="#fde047" stroke-width="3.5" opacity="0.8"/>
      </svg>`
    },
    {
      title: 'III. Playing for the Wrong Crowd',
      caption: 'Obsessed with making up for lost sound, you marched into the Royal Hall to perform an enthusiastic lute-and-frog recital. Nobody clapped—they called the guards.',
      svg: `<svg viewBox="0 0 640 240" xmlns="http://www.w3.org/2000/svg">
        <rect width="640" height="240" fill="#1c1220"/>
        <ellipse cx="265" cy="135" rx="38" ry="48" transform="rotate(24 265 135)" fill="#c98a4b" stroke="#0b1017" stroke-width="3.5"/>
        <line x1="280" y1="112" x2="342" y2="42" stroke="#87502c" stroke-width="9" stroke-linecap="round"/>
        <circle cx="265" cy="135" r="12" fill="#1e120a"/>
        <path d="M365 78 Q405 118 365 158" fill="none" stroke="#38bdf8" stroke-width="5" stroke-linecap="round"/>
        <path d="M395 56 Q448 118 395 180" fill="none" stroke="#a774e8" stroke-width="5" stroke-linecap="round"/>
        <path d="M428 38 Q490 118 428 198" fill="none" stroke="#e0a84b" stroke-width="4" stroke-linecap="round"/>
      </svg>`
    }
  ]
};

// Non-Interrupting Class & Race Hero Thought Bubbles
const CLASS_REACTIONS = {
  satiety_low: {
    rogue: '"Empty stomach. Same tight knot as the orphanage—except down here there isn\'t even a Ted to steal a ladle from."',
    knight: '"I\'ve stood double watch without supper before. Still, a knight cannot hold a shield on an empty belly."',
    true_priest: '"So this is the hunger the poor face every winter while the Inner Ring feasts. I must find moss soon."',
    anti_priest: '"Hunger sharpens devotion. Still—even a servant of G-O-D needs fuel to swing a censer."',
    bard: '"My stomach just hit a resonant low C. Impressive acoustic depth, terrible survival sign."'
  },
  satiety_full: {
    rogue: '"Full belly. Almost heavy enough to wear plate armor. Almost."',
    knight: '"Not exactly castle fare, yet warm enough to keep my sword arm steady."',
    true_priest: '"Strange how glowing dungeon moss sustains life when the palace above hoards bread."',
    anti_priest: '"Strength returns. G-O-D provides—even in the dark."',
    bard: '"Tastes like wet mint and thunder, yet somehow my humming sounds clearer."'
  },
  moss_neon_first: {
    true_priest: '"Wait... that sharp, sweet smoke behind my eyes. I know this scent! The inquisitors burned it in my solitary cell before every confession. They weren\'t channeling heaven—they were scraping this pit!"',
    anti_priest: '"That dizzying, radiant scent... just like the high altar! The Fat Monarch thought he cast me out, yet he dropped me straight into G-O-D\'s own cellar!"',
    knight: '"Ugh—my head is swimming. Why does dungeon moss smell like the high cathedral\'s incense?"',
    rogue: '"Whoa. That stuff hits harder than cheap Outer City gin—and the shadows just started glowing."',
    bard: '"Did the stone walls just harmonize with my heartbeat?! Oh, I HAVE to write this down."'
  },
  dirty_ambush_first: {
    knight: '"A ranged shot from behind cover? No herald? No challenge? Honestly, the martial standards down here are appalling."',
    rogue: '"Two on one from the shadows? Hey, that\'s MY move!"',
    true_priest: '"Even down here, fear turns desperate souls against one another."',
    anti_priest: '"Cowards hiding in the backline. Sacred fire reaches everywhere."',
    bard: '"Two critics already? At least let me tune the kazoo before you start booing!"'
  },
  shatter_kill_first: {
    bard: '"He just fainted mid-verse! Tough crowd. I spent twenty years thinking everyone sounded like frogs—the least you could do is clap."',
    true_priest: '"When a foe\'s spirit empties out completely, the Vaults themselves seem to crush what remains..."',
    anti_priest: '"Break their will to zero, and their flesh shatters right after. Now THAT is proper doctrine."',
    knight: '"Their spirit snapped cleanly through their guard. Strange magic down here."',
    rogue: '"Drained \'em dry and watched their guard crumble. Handy trick."'
  },
  rat_market_first: {
    knight: '"I cannot condone fencing stolen royal silverware—though I appreciate a tidy stall. Anything balanced for a proper grip?"',
    rogue: '"Now THIS feels like home. Half the Monarch\'s pantry is probably sitting under that velvet."',
    true_priest: '"Even the rats build a neighborhood down here while the Inner Ring pretends nobody exists below."',
    anti_priest: '"A den of thieves trading beneath the palace. Useful—for now."',
    bard: '"Lanterns, clinking coins, tiny whispering merchants—the acoustics in this grate are phenomenal."'
  },
  lead_3_heartbeat: {
    knight: '"These stones are centuries older than the Monarch\'s throne... Was this what Lady Margaret discovered before they took her head?"',
    rogue: '"Hold on. This isn\'t a prison cellar—there\'s an entire buried world down here, and the palace sits right on top of its roof."',
    true_priest: '"Every clue points deeper. The Church, the moss, the old carvings—Angela died because someone feared what sleeps down here."',
    anti_priest: '"Four hundred years older than the crown... The throne above is merely a cushion atop G-O-D\'s true temple."',
    bard: '"The carvings aren\'t decoration—they\'re tuning forks. Something huge down below is humming back."'
  }
};

const RACE_REACTIONS = {
  race_stonework: {
    dwarf: '"Four-hundred-year-old dry-fit vaulting with zero mortar? Whoever built this put the palace masons to shame."'
  },
  race_ancient_script: {
    elf: '"I recognize this old script. My great-grandmother warned us never to build a city over singing stone."'
  },
  race_ambush: {
    orc: '"Tight corridors, noisy guards. Good—nowhere for them to run."'
  },
  race_cosmic: {
    human: '"Right. Ancient singing stone hidden beneath the palace. Honestly, still better than paying Inner Ring rent."'
  }
};

const Reactions = (() => {
  function showBubble(text, label = 'THOUGHT') {
    const el = document.getElementById('hero-thought-bubble');
    if (!el) return;
    el.innerHTML = `
      <div class="htb-head">
        <span>💭 ${label}</span>
        <button class="htb-close" onclick="Reactions.hide()" title="Dismiss">✕</button>
      </div>
      <div class="htb-text">${text}</div>
    `;
    el.classList.add('active');
  }

  function hide() {
    const el = document.getElementById('hero-thought-bubble');
    if (el) el.classList.remove('active');
  }

  function trigger(key) {
    if (!state || !state.hero) return false;
    state.seenReactions = state.seenReactions || [];
    if (state.seenReactions.includes(key)) return false;

    let text = null;
    let label = CLASSES[state.hero.classId]?.name || 'Hero';

    if (CLASS_REACTIONS[key] && CLASS_REACTIONS[key][state.hero.classId]) {
      text = CLASS_REACTIONS[key][state.hero.classId];
    } else if (RACE_REACTIONS[key] && RACE_REACTIONS[key][state.hero.raceId]) {
      text = RACE_REACTIONS[key][state.hero.raceId];
      label = RACES[state.hero.raceId]?.name || label;
    }
    if (!text) return false;

    state.seenReactions.push(key);
    state.reflections = state.reflections || [];
    state.reflections.push({ key, label, text });
    showBubble(text, label);
    return true;
  }

  function checkSatiety(wasEating = false) {
    if (!state) return;
    if (state.satiety <= 3) trigger('satiety_low');
    else if (wasEating && state.satiety >= 10) trigger('satiety_full');
  }

  function showDilemma1(onComplete) {
    const clsId = state.hero.classId;
    const isTrue = clsId === 'true_priest';
    const isAnti = clsId === 'anti_priest';
    const introByClass = {
      knight: 'Standing beside the shattered seal of the Blind Warden, the blue moss beneath your boots pulses in a slow, living rhythm. The stairs ahead lead into streets far older than the Fat Monarch\'s palace—and suddenly Lady Margaret\'s sudden execution feels connected to this pit.',
      rogue: 'With the Blind Warden down, a warm updraft rises from the stairs below, carrying the sweet, dizzying scent of the glowing blue moss. This isn\'t a king\'s cellar anymore—it\'s an entire sunken world.',
      true_priest: 'As the Blind Warden falls, a wave of glowing blue spores drifts up from the deeper stairs. That sharp, dizzying scent is unmistakable: the exact mind-bending smoke the inquisitors burned in your solitary cell. The Church has been harvesting this deep pit and calling it heaven.',
      anti_priest: 'With the Blind Warden broken, a warm tide of luminous blue spores rises from the buried stairs below—carrying the exact sacred, dizzying aroma of the high altar. Everything the inquisitors whispered in the dark lives down here.',
      bard: 'Silence settles over the chamber—except it isn\'t silent at all. The ancient stone stairs below are humming a vast, patient chord, and for the first time since your ears opened, the glowing moss seems to be listening right back.'
    };

    const optA = isAnti
      ? {
        label: '🔥 Pragmatic: "Use the Vaults\' power to break the hypocrites above—bow to no stone."',
        choiceKey: 'pragmatic',
        summary: 'You refuse to let the glowing deep cloud your purpose: it is fuel, nothing more.',
        reward: () => { healHero(8, 6); }
      }
      : {
        label: '🛡 Pragmatic: "Treat the moss and ruins strictly as tools to survive and expose the truth."',
        choiceKey: 'pragmatic',
        summary: 'You keep your head clear and your guard raised. Survival first; answers second.',
        reward: () => { healHero(8, 6); }
      };

    const optB = isTrue
      ? {
        label: '👁 Attuned: "Listen closely to the calm hum beneath the stone—understand what the Church stole."',
        choiceKey: 'attuned',
        summary: 'You steady your breathing and listen to the ancient pulse, swearing to learn its true name.',
        reward: () => { healHero(4, 10); state.trueSight = Math.max(state.trueSight, 3); }
      }
      : (isAnti
        ? {
          label: '👁 Attuned: "Open your mind to the living scent below—answer the true voice of G-O-D."',
          choiceKey: 'attuned',
          summary: 'You inhale deeply and welcome the pulsing calm. The deeper Vaults feel like home.',
          reward: () => { healHero(4, 10); state.trueSight = Math.max(state.trueSight, 3); }
        }
        : {
          label: '👁 Attuned: "Pause and listen to the strange calm pulsing inside the glowing moss."',
          choiceKey: 'attuned',
          summary: 'For a quiet moment, the pit stops feeling like a prison—and feels like something waking up.',
          reward: () => { healHero(4, 10); state.trueSight = Math.max(state.trueSight, 3); }
        });

    const pickDilemma = (opt) => {
      state.dilemmas = state.dilemmas || {};
      state.dilemmas.scent_in_moss = { choice: opt.choiceKey, summary: opt.summary };
      opt.reward();
      saveCampaign(true);
      if (typeof onComplete === 'function') onComplete(opt);
    };

    setEventUI(
      'Internal Dilemma I: The Scent in the Moss',
      'Turning Point • Shapes Future Chapters',
      `${introByClass[clsId] || introByClass.knight}<br><br><em>Before descending past the Blind Warden\'s gate, how do you meet what waits below?</em>`,
      [
        { text: optA.label, badge: '<span class="cat-tag cat-safe">PRAGMATIC</span>', hint: '+8 HP, +6 MN • Keeps a guarded stance toward the deep.', fn: () => pickDilemma(optA) },
        { text: optB.label, badge: '<span class="cat-tag cat-mystery">ATTUNED</span>', hint: '+4 HP, +10 MN, True Sight (3 rooms) • Opens your senses to the Old Sleeper.', fn: () => pickDilemma(optB) }
      ]
    );
  }

  return { trigger, showBubble, hide, checkSatiety, showDilemma1 };
})();
