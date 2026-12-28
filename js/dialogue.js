/* ============================================================================
   15. CONVERSATIONAL DIALOGUE ENGINE (MULTI-BEAT PACING + FLAVOR REPLIES + ARCS)
   ============================================================================ */
const DialogueEngine = (() => {
  let active = null; // { treeId, ctx, tree, nodeId, beatIdx }

  function clear() {
    active = null;
    if (typeof SceneEngine !== 'undefined') SceneEngine.hideBubble();
  }

  function start(treeId, ctx = {}) {
    const builder = DIALOGUE_TREES[treeId];
    if (!builder) return;
    const tree = builder(ctx);
    if (!tree) return;
    active = { treeId, ctx, tree, nodeId: tree.start || 'start', beatIdx: 0 };
    renderNode();
  }

  function safeRecover(ctx) {
    if (typeof SceneEngine !== 'undefined') SceneEngine.clear();
    if (ctx?.inCamp) {
      const hubId = (state?.chapter || 1) >= 2 ? 'ch2_square_hub' : 'sanctuary';
      const hubEv = typeof EVENTS !== 'undefined' ? EVENTS.find(e => e.id === hubId) : null;
      if (hubEv) { hubEv.run(); return; }
    }
    if (state?.activeChain && typeof bailOutActiveChain === 'function') {
      bailOutActiveChain();
      return;
    }
    if (typeof presentPathways === 'function') {
      presentPathways('You finish speaking and look back toward the corridors.');
    }
  }

  function go(nextNodeId) {
    if (!active) { safeRecover(null); return; }
    if (!nextNodeId || nextNodeId === 'END') {
      const ctx = active.ctx;
      const done = ctx?.onDone;
      clear();
      if (typeof done === 'function') done();
      else safeRecover(ctx);
      return;
    }
    active.nodeId = nextNodeId;
    active.beatIdx = 0;
    renderNode();
  }

  function nextBeat() {
    if (!active) return;
    active.beatIdx++;
    renderNode();
  }

  function renderNode() {
    if (!active) return;
    const { tree, ctx, nodeId, beatIdx } = active;
    const rawNode = tree.nodes[nodeId];
    if (!rawNode) { go('END'); return; }
    const node = typeof rawNode === 'function' ? rawNode(ctx) : rawNode;
    if (beatIdx === 0 && node.onEnter) node.onEnter(ctx);

    const speaker = node.speaker || tree.speaker || 'Stranger';
    const tag = node.tag || tree.tag || 'Conversation';
    const beats = Array.isArray(node.beats) ? node.beats : null;

    // Step through intermediate conversational beats with player flavor replies before final choices!
    if (beats && beatIdx < beats.length) {
      const beat = beats[beatIdx];
      const bText = typeof beat === 'string' ? beat : beat.text;
      const bSpeaker = (typeof beat === 'object' && beat.speaker) ? beat.speaker : speaker;
      const replies = (typeof beat === 'object' && Array.isArray(beat.replies) && beat.replies.length)
        ? beat.replies
        : [(typeof beat === 'object' && beat.nextLabel) ? beat.nextLabel : '💬 Continue...'];

      if (typeof SceneEngine !== 'undefined' && ctx.speakerX && ctx.speakerY) {
        SceneEngine.showBubble(ctx.speakerX, ctx.speakerY, bSpeaker, bText.replace(/<[^>]+>/g, ''));
      }

      const beatDockChoices = replies.map(r => {
        const label = typeof r === 'string' ? r : r.text;
        return {
          text: label,
          badge: '<span class="cat-tag cat-safe">REPLY</span>',
          fn: () => nextBeat()
        };
      });

      setEventUI(bSpeaker, `${tag} • (${beatIdx + 1}/${beats.length + 1})`, bText, beatDockChoices, tree.linkedTo || null);
      const rHead = document.getElementById('ui-right-head');
      if (rHead) rHead.textContent = 'YOUR REPLY';
      return;
    }

    const text = node.text || '';
    if (typeof SceneEngine !== 'undefined' && ctx.speakerX && ctx.speakerY) {
      const bubbleLine = node.bubble || text.replace(/<[^>]+>/g, '');
      SceneEngine.showBubble(ctx.speakerX, ctx.speakerY, speaker, bubbleLine);
    }

    const rawChoices = typeof node.choices === 'function' ? node.choices(ctx) : (node.choices || []);
    const dockChoices = [];

    rawChoices.forEach(ch => {
      if (ch.showIf && !ch.showIf(ctx)) return;
      let badge = '';
      let disabled = !!ch.disabled;
      let hint = ch.hint || '';

      if (ch.statGate) {
        const { stat, rating, label } = ch.statGate;
        const val = getStat(stat) + (stat === 'cha' && state.hero.classId === 'bard' ? 2 : 0);
        const margin = val - rating;
        const met = margin >= 0;
        const statUp = stat.toUpperCase();
        const effRating = getEffectiveCheckDc(rating, { highValue: rating >= 4 });
        const effMargin = val - effRating;
        const effMet = effMargin >= 0;
        const delta = Math.max(0, effRating - val);
        const gritCanPass = !effMet && delta === 1 && state.hero.raceId === 'human' && state.humanGrit;
        const canPush = !ch.hardLock && !effMet && !gritCanPass && delta <= 2;
        const resLbl = (stat === 'str' || stat === 'dex') ? 'HP' : 'MN';
        badge = `<span class="cat-tag ${effMet || gritCanPass ? 'cat-salvage' : (canPush ? 'cat-safe' : 'cat-combat')}">${effMet ? '✓ ' : (canPush ? '⚠ ' : '🔒 ')}${statUp} ${val}/${effRating}${canPush ? ` (Δ${delta})` : ''}</span>`;
        if (!effMet && !gritCanPass && !canPush) disabled = true;
        if (!hint) hint = effMet
          ? `✓ ${statUp} ${val} ≥ ${effRating}: Clean ${label || 'success'}!`
          : (gritCanPass
            ? `★ Human Grit: Clean ${label || 'success'} (uses Grit)!`
            : (canPush
              ? `⚠ Press through (Δ${delta} short): Succeeds at ${label || 'check'}, costing -${delta * getDiffCfg().strainMult} ${resLbl}${delta >= 2 ? ' & -1 Satiety' : ''} strain!`
              : `🔒 Too far short (Δ${delta}) — requires ${statUp} ${effRating}+.`));
      } else if (ch.classTag) {
        badge = `<span class="cat-tag cat-mystery">${ch.classTag}</span>`;
      } else if (ch.arcTag) {
        badge = `<span class="cat-tag cat-safe">${ch.arcTag}</span>`;
      }

      dockChoices.push({
        text: ch.text,
        badge,
        hint,
        disabled,
        fn: () => {
          if (ch.statGate && !ch.hardLock) {
            const { stat, rating } = ch.statGate;
            const effRating = getEffectiveCheckDc(rating, { highValue: rating >= 4 });
            const val = getStat(stat) + (stat === 'cha' && state.hero.classId === 'bard' ? 2 : 0);
            const delta = effRating - val;
            if (delta <= 0) {
              AudioEngine.sfx.chime();
              if (ch.onSuccess) ch.onSuccess(ctx);
              go(ch.nextSuccess || ch.next);
            } else if (delta === 1 && state.hero.raceId === 'human' && state.humanGrit) {
              state.humanGrit = false;
              AudioEngine.sfx.chime();
              showToast(`★ Human Grit: Passed ${stat.toUpperCase()} ${effRating}+ check!`);
              if (ch.onSuccess) ch.onSuccess(ctx);
              go(ch.nextSuccess || ch.next);
            } else if (delta <= 2) {
              const strain = delta * getDiffCfg().strainMult;
              const isPhys = (stat === 'str' || stat === 'dex');
              if (isPhys) damageHero(strain);
              else state.hero.mn = Math.max(0, state.hero.mn - strain);
              if (delta >= 2) state.satiety = Math.max(1, state.satiety - 1);
              AudioEngine.sfx.thud();
              updateHUD();
              showToast(`⚠ Pressed through (Δ${delta}): Succeeded, paying -${strain} ${isPhys ? 'HP' : 'MN'}${delta >= 2 ? ' & -1 Satiety' : ''} strain!`);
              if (state.hero.hp <= 0) { clear(); triggerStrike('Collapsed from overexertion!'); return; }
              if (ch.onSuccess) ch.onSuccess(ctx);
              go(ch.nextSuccess || ch.next);
            }
            return;
          }
          if (ch.effect) ch.effect(ctx);
          if (ch.exitAction) {
            clear();
            ch.exitAction(ctx);
            return;
          }
          go(ch.next || 'END');
        }
      });
    });

    setEventUI(speaker, tag, text, dockChoices, tree.linkedTo || null);
    const rHead = document.getElementById('ui-right-head');
    if (rHead) rHead.textContent = 'DIALOGUE RESPONSES';
  }

  return { start, go, clear, nextBeat };
})();

/* ============================================================================
   DIALOGUE TREES (SPLIT INTO NATURAL CONVERSATIONAL BEATS + FLAVOR REPLIES)
   ============================================================================ */
const DIALOGUE_TREES = {
  // 0A. OLD MAGS — POST-FALL CHUTE-WATCHER GUIDE (Bite-Sized Natural Flow!)
  old_mags_intro: (ctx) => {
    const clsId = state.hero.classId;
    const choiceKey = ctx.openingChoice || 'moss';
    const openers = {
      moss: `"Smart. First rule of the King's Pit: don't step on dinner. That blue moss cushioned your spine—and it's the only thing keeping exiles alive down here."`,
      weapon: `"Whoa, easy with the steel! Royal guards never climb down this chute, and nobody else down here is worth stabbing on an empty stomach."`,
      shout: `"Keep it down! You want every starving crawler in the upper vaults thinking His Chubbiness just dropped a fresh roast?"`
    };
    const classQuips = {
      knight: `"Hold on—that's Lady Margaret's Guard crest on your blade. Rough two weeks, eh? Keep your chin up; down here, nobody bows."`,
      rogue: `"Nice pastry knife. Let me guess—made it all the way into the Monarch's kitchens before the guards caught up?"`,
      true_priest: `"Smell like church smoke and wet fields. If you came to preach charity to the fat bastard upstairs, welcome to the club."`,
      anti_priest: `"Whew—strong incense. Look, whatever G-O-D told you upstairs, down here the dark doesn't care who's devout."`,
      bard: `"A cracked lute and a brass kazoo? Please tell me you didn't try playing during His Roundness's dinner."`
    };
    const classReplies = {
      knight: ['💬 "Lady Margaret deserved better than that butcher."', '💬 "Who are you, and where exactly am I?"'],
      rogue: ['💬 "Almost made it out with a warm strudel, too."', '💬 "Who are you, and is there a way out of this pit?"'],
      true_priest: ['💬 "Someone had to speak for the poor."', '💬 "Who are you? Have others survived down here?"'],
      anti_priest: ['💬 "The dark always yields to faith—eventually."', '💬 "Who are you, stranger?"'],
      bard: ['💬 "It was a frog symphony! They didn\'t even wait for the chorus!"', '💬 "Who are you—and do you like live music?"']
    };

    return {
      speaker: 'Old Mags',
      tag: 'Chute-Watcher • The King\'s Pit',
      start: 'greet',
      nodes: {
        greet: {
          beats: [
            {
              text: openers[choiceKey],
              replies: ['💬 "Wait—who\'s there?"', '💬 "Did you just come out of the wall?"']
            },
            {
              text: classQuips[clsId] || `"Tough landing, huh? Happens to everyone the first time."`,
              replies: classReplies[clsId] || ['💬 "Who are you, and how does this place work?"']
            }
          ],
          text: `"Name's <strong>Old Mags</strong>. I watch the drop-zone whenever the trapdoor slams. Want the quick survival tour before you wander into the dark?"`,
          choices: [
            {
              arcTag: 'GUIDE',
              text: '🌿 "Show me how things work down here." (Interactive Moss & Combat Warm-Up)',
              exitAction: () => startMagsMossStep()
            },
            {
              text: '⏭ "I\'ll figure it out myself." (Skip Tutorial & Explore Immediately)',
              exitAction: () => {
                state.tutorialDone = true;
                SceneEngine.clear();
                presentPathways('Old Mags shrugs and taps a wall sign. "Chute\'s greased—only way out is down past The Blind Warden. Track down Brother Gregory through the <strong>Iron Sluice-Gate</strong> into <strong>The Old Cellblocks</strong>."');
              }
            }
          ]
        }
      }
    };
  },

  // 0B. OLD MAGS AT THE EXILES' CAMP
  old_mags_camp: () => {
    const mq = getMainQuestStatus();
    const ev = getWardenEvidence();
    return {
      speaker: 'Old Mags',
      tag: 'Keeper of The Exiles\' Camp',
      start: 'hub',
      nodes: {
        hub: {
          text: `"Still breathing—already beats the last three court musicians His Chubbiness dropped down here. Need directions, or just warming your boots?"`,
          choices: [
            { text: '📜 "Remind me how we actually get past The Blind Warden?"', next: 'relay_brief' },
            { text: '🗺 "What\'s the deal with the border crossings & other Districts?"', next: 'district_tips' },
            {
              showIf: () => ev.kitchen || ev.cellblocks || ev.crypts,
              text: '👁 "I found strange evidence down here—ancient writs, church crates, pastry slips..."',
              next: 'evidence_chat'
            },
            { text: '⚒ "What waits past the Blind Warden\'s gate?"', next: 'ch2_hook' },
            { text: '🚪 "Just checking in, Mags."', next: 'END' }
          ]
        },
        relay_brief: {
          beats: [
            {
              text: mq.gateOpen
                ? `"You've got BOTH the <strong>Brass Seal</strong> and Gregory's <strong>Singing Chime</strong>! The Blind Warden's Gate is wide open whenever you're ready to rattle its blindfold."`
                : `"The trapdoor upstairs is greased with duck fat—nobody climbs back out. Only way out is <strong>down</strong>, past <strong>The Blind Warden's Gate</strong>."`,
              replies: [mq.gateOpen ? '💬 "Wish me luck, Mags."' : '💬 "So where do I start?"']
            }
          ],
          text: mq.gateOpen
            ? `"Shove any optional Evidence you've dug up right in its face—nothing rattles a 400-year-old sentinel like bureaucratic humiliation."`
            : `"A jumpy monk named <strong>Brother Gregory</strong> marched through <strong>The Iron Sluice-Gate</strong> into <strong>The Old Cellblocks</strong> carrying a brass seal and a pickle barrel. Break through the border crossing, track him down, and don't forget rations!"`,
          choices: [{ text: '← Back', next: 'hub' }]
        },
        district_tips: {
          text: `"First trip into a new District is a proper <strong>Border-Crossing Journey</strong>—once you clear it, a direct shortcut unlocks (costs Satiety, so pack <strong>Oily Wall-Moss</strong> or Rocco's <strong>Expedition Pack</strong>!). Cellblocks foes start with <strong>+4 Block</strong> & <strong>Spikes</strong>; Crypts hum in <strong>4/4 time</strong> with <strong>Glowing Moss</strong>!"`,
          choices: [{ text: '← Back', next: 'hub' }]
        },
        evidence_chat: {
          beats: [
            {
              text: `"Ha! So you noticed! The Fat Monarch dumps whole pastry carts onto a sunken city, and the Church scrapes its glowing moss for altar smoke."`,
              replies: ['💬 "Will The Blind Warden even care?"']
            }
          ],
          text: `"That blindfolded relic has guarded a seal for four centuries without realizing the ceiling is leaking strudels! Bring every <strong>Proof</strong> you find to the Gate."`,
          choices: [{ text: '← Back', next: 'hub' }]
        },
        ch2_hook: {
          beats: [
            {
              text: `"<strong>The Buried Streets</strong>—a whole sunken city older than the Empire. Word is a stubborn blacksmith named <strong>Gort</strong> runs a forge down there."`,
              replies: ['💬 "A blacksmith underground? Anyone else?"']
            }
          ],
          text: `"An exiled surface Guild wizard with a revoked license, plus a <strong>Moss-Witch</strong> who brews monster parts. Hang onto your <strong>Raw Iron</strong>, <strong>Sun-Brass</strong>, and creature parts!"`,
          choices: [{ text: '← Back', next: 'hub' }]
        }
      }
    };
  },

  // 1. RAT MARKET FENCE (Crisp Beats + Haggling & Lore)
  rat_fence: () => ({
    speaker: 'Rat Market Fence',
    tag: 'The Rat Market',
    linkedTo: 'Rocco the Gun-Rat',
    start: 'greet',
    nodes: {
      greet: {
        text: `"Keep your boots off the velvet, surface-dweller. Rocco vouched for you, so I only charge <em>moderate</em> extortion. What's your business?"`,
        choices: [
          {
            showIf: () => !state.flags.heist_unlocked,
            arcTag: 'SMUGGLER JOB',
            text: '🗺 "Rocco mentioned the Pit Guards seized a contraband stash nearby."',
            next: 'heist_pitch'
          },
          {
            showIf: () => !state.flags.fence_haggled,
            statGate: { stat: 'cha', rating: 4, label: 'haggle' },
            text: '💬 "For a rat sitting on stolen royal silverware, your prices are awfully bold."',
            onSuccess: () => { state.flags.fence_haggled = true; AudioEngine.sfx.coin(); gainXP(20); showToast('★ Permanent +8% Rat Market Discount!'); },
            nextSuccess: 'haggle_win',
            nextFail: 'haggle_fail'
          },
          {
            showIf: () => !state.flags.fence_lore,
            statGate: { stat: 'wis', rating: 4, label: 'spot provenance' },
            text: '👁 "Wait—half this crate has Inner Ring wax seals. How are you getting fresh palace gear down here?"',
            onSuccess: () => { state.flags.fence_lore = true; gainXP(25); },
            nextSuccess: 'lore_reveal',
            nextFail: 'lore_brushoff'
          },
          { text: '🛒 "Just browsing the crate."', next: 'END' }
        ]
      },
      heist_pitch: {
        beats: [
          {
            text: `"Oh, you've got nerve. Two Pit Guards impounded Rocco's custom <strong>Sawed-Off Brass Barrel</strong> behind a locked iron grate."`,
            replies: ['💬 "And you want me to steal it back?"', '💬 "Where is this grate?"']
          }
        ],
        text: `"Take this grease-stained map. Pry that barrel back off the guards and you can keep it for Rocco."`,
        choices: [
          {
            text: '🗺 Take the Heist Map (+20 XP • Unlocks The Smugglers\' Heist)',
            effect: () => { state.flags.heist_unlocked = true; if (typeof upsertQuest === 'function') upsertQuest('side_rocco', 'Rocco\'s Brass Heist', 'Raid The Smugglers\' Heist in The Kitchen Sluices to recover Rocco\'s Sawed-Off Brass Barrel!', 'side'); gainXP(20); showToast('Unlocked: The Smugglers\' Heist!'); },
            next: 'heist_done'
          },
          { text: '🤔 "Why did the Pit Guards even care about a rat\'s blunderbuss?"', next: 'heist_joke' }
        ]
      },
      heist_joke: {
        text: `"Because Rocco fired it in the pantry stairwell and ruined a tray of royal duck tarts! Nobody down here gets forgiven for ruining the Monarch's dessert."`,
        choices: [
          {
            text: '🗺 "Fair enough—hand over the map." (+20 XP)',
            effect: () => { state.flags.heist_unlocked = true; gainXP(20); showToast('Unlocked: The Smugglers\' Heist!'); },
            next: 'END'
          }
        ]
      },
      heist_done: {
        text: `"Good hunting. Look for a guarded brass crate smelling of black powder and warm crust."`,
        choices: [{ text: '🛒 Back to the crate', next: 'END' }]
      },
      haggle_win: {
        text: `"Hah! Sharp tongue—I respect a hustler. Fine: permanent <strong>8% Rat Market Discount</strong> on this crate, and don't tell Rocco I went soft."`,
        choices: [{ text: '🛒 Browse with new discount', next: 'END' }]
      },
      haggle_fail: {
        text: `"Bold? Try hauling a halberd down three flights of wet dungeon stone! Prices stay firm, pal."`,
        choices: [{ text: '🛒 Back to the crate', next: 'END' }]
      },
      lore_reveal: {
        beats: [
          {
            text: `"Lower your voice! Stuff falls down the palace chutes every night—leftovers, forgotten prisoners, even bags of church incense."`,
            replies: ['💬 "Wait—church incense?"', '💬 "Where does it all go?"']
          }
        ],
        text: `"Stranger still: heavy brass and glowing moss keep drifting <em>downward</em> past the Blind Warden's gate, like something below is pulling them in."`,
        choices: [
          {
            text: '📖 "Noted. Thanks for the tip." (+25 XP)',
            effect: () => { state.understanding = 'Even the Rat Market smugglers notice that magic and fallen palace relics drift deeper toward something buried beneath the city.'; },
            next: 'END'
          }
        ]
      },
      lore_brushoff: {
        text: `"Trade secret, friend. Ask fewer questions and buy a blade."`,
        choices: [{ text: '🛒 Back to the crate', next: 'END' }]
      }
    }
  }),

  // 2. ROYAL JAILER (The Gatekeeper's Toll)
  paperwork_scribe: () => {
    const metEarly = !!state.flags.has_singing_chime;
    const commitM1 = (choiceId, msg, xp = 30, awardCharter = false) => {
      state.flags.filed_42b = true;
      const cd = getChainData('m1_seal');
      cd.committedChoice = choiceId;
      if (!cd.seenSteps.includes(0)) cd.seenSteps.push(0);
      gainXP(xp);
      SceneEngine.clear();
      if (awardCharter && !state.discoveredLeads.includes('lead_form42b')) awardNextLead('lead_form42b');
      if (typeof syncMainQuestEntry === 'function') syncMainQuestEntry();
      showToast(msg);
      advanceActiveChain();
    };
    return {
      speaker: 'Royal Jailer',
      tag: 'Main Chain 1/5 • The Gatekeeper\'s Toll',
      start: 'halt',
      nodes: {
        halt: {
          beats: [
            {
              text: `"HALT! Nobody marches past this turnkey desk without a notarized <strong>Form 42-B Transit Writ</strong>!"`,
              replies: [
                metEarly ? '💬 "Hand over Brother Gregory\'s Brass Seal, desk-jockey."' : '💬 "Did a jittery monk in a pickle barrel come through here?"',
                '💬 "You\'re seriously checking paperwork in a sewer?"'
              ]
            },
            {
              text: `"Oh, THAT monk! Tried to pay his corridor toll with a lukewarm turnip and three Latin verbs! I chased him straight toward <strong>The Sunken Crypts</strong> and locked his shiny <strong>Brass Seal</strong> inside <strong>The Sealed Vault</strong> down this wing!"`,
              replies: ['💬 "Give me the hall-pass before I flip this desk."', '💬 "Who even signed your orders down here?"']
            }
          ],
          text: `"Nine years behind this damp desk waiting for a promotion. Convince me to stamp a hall-pass—or face the full Cellblock Shift!" <em>(Your choice locks permanently for this chain!)</em>`,
          choices: [
            {
              statGate: { stat: 'wis', rating: 3, label: 'expose 400-year charter' },
              text: '👁 "Wait—that charter pinned to your desk is four hundred years old. The Fat Monarch\'s dynasty didn\'t even write it."',
              nextSuccess: 'clause_win',
              nextFail: 'clause_fail'
            },
            {
              statGate: { stat: 'cha', rating: 4, label: 'Warden dinner bluff' },
              text: '💬 "Relax—I\'m delivering warm duck gravy to The Blind Warden. Want to sign the form explaining why it arrived congealed?"',
              nextSuccess: 'bluff_win',
              nextFail: 'bluff_fail'
            },
            {
              showIf: () => state.hero.classId === 'rogue',
              classTag: 'ROGUE',
              text: '🗝 Swipe the stamped Hall-Pass & 10 Scraps off his belt while blinking innocently [DEX 3+]',
              exitAction: () => statCheck('dex', 3, () => {
                state.scraps += 10; AudioEngine.sfx.coin();
                commitM1('rogue', '🗝 Swiped his Hall-Pass & 10 Scraps! Fewer guards ahead!', 35, true);
              }, () => commitM1('fight', 'Alarm sounded! Full Cellblock Shift ahead!', 10, false))
            },
            {
              showIf: () => state.hero.classId === 'bard',
              classTag: 'BARD',
              text: '🐸 Belt out a booming three-part Royal Gatekeeper Appreciation Anthem [CHA 3+]',
              exitAction: () => statCheck('cha', 3, () => {
                AudioEngine.sfx.frog();
                commitM1('bard', '🐸 Moved to tears! He stamps your Hall-Pass & hands over his old charter!', 35, true);
              }, () => commitM1('fight', 'He hated the chorus! Full Cellblock Shift ahead!', 10, false))
            },
            {
              text: '⚔ "Enough paperwork!" Flip his desk & charge straight down the cellblock!',
              exitAction: () => commitM1('fight', '⚔ Desk flipped! Full Cellblock Shift alerted ahead!', 15, false)
            }
          ]
        },
        clause_win: {
          beats: [
            {
              text: `"W-wait... four hundred years?! Signed by a king who predates soup spoons?! Nine years of damp ankles for unpaid overtime?!"`,
              replies: ['💬 "Stamp my hall-pass and take the afternoon off."']
            }
          ],
          text: `"Fine! Take my <strong>Hall-Pass</strong>, take this cursed charter, and tell that barrel-monk he can keep his turnip! Half the shift won't even bother stopping you!"`,
          choices: [{ text: '🔑 Take Hall-Pass & 400-Yr Charter → Proceed down the Cellblock!', exitAction: () => commitM1('outsmart', '📜 Hall-Pass & 400-Yr Charter secured! Lighter guard patrol ahead!', 35, true) }]
        },
        clause_fail: {
          text: `"Nobody disrespects Form 42-B on my shift! Full patrol—block the Vault corridor!"`,
          choices: [{ text: '⚔ Push down the corridor anyway!', exitAction: () => commitM1('fight', '⚔ Full Cellblock Shift alerted ahead!', 10, false) }]
        },
        bluff_win: {
          text: `"Congealed duck gravy?! Do you know the paperwork for a poultry incident?! Take a stamped <strong>Hall-Pass</strong> and run!"`,
          choices: [{ text: '🔑 Grab Hall-Pass → Proceed down the Cellblock!', exitAction: () => commitM1('bluff', '🔑 Hall-Pass stamped! Lighter guard patrol ahead!', 30, false) }]
        },
        bluff_fail: {
          text: `"Nice try—The Blind Warden hasn't eaten solid food in two centuries! Full shift, grab them!"`,
          choices: [{ text: '⚔ Push down the corridor!', exitAction: () => commitM1('fight', '⚔ Full Cellblock Shift alerted ahead!', 10, false) }]
        }
      }
    };
  },

  // 3. SOUP-SPOON OGRE
  ogre_toll: () => ({
    speaker: 'Soup-Spoon Ogre',
    tag: 'Cellar Checkpoint',
    start: 'halt',
    nodes: {
      halt: {
        beats: [
          {
            text: `"STOP, TINY SNACK! Eight Scraps to cross my hall—or I stir you with the big ladle!"`,
            replies: ['💬 "Is that a soup ladle...?"', '💬 "Who\'s the rat behind you?"']
          }
        ],
        text: `"Don't stare at Ricky on the ledge—he gets nervous with his crossbow. Pay up or get stirred!"`,
        choices: [
          {
            statGate: { stat: 'cha', rating: 4, label: 'soup critic bluff' },
            text: '💬 "Wait—is that ladle seasoned iron? I\'m the Royal Kitchen Inspector, and this stew smells under-salted."',
            nextSuccess: 'inspector_win',
            nextFail: 'inspector_fail'
          },
          {
            statGate: { stat: 'wis', rating: 3, label: 'spot blind spot' },
            text: '👁 Study Ricky the Crossbow Rat\'s sightline while keeping the Ogre talking.',
            nextSuccess: 'tactical_edge',
            nextFail: 'inspector_fail'
          },
          {
            showIf: () => state.hero.classId === 'rogue',
            classTag: 'ROGUE',
            text: '🥧 Offer to "taste the pot" while lifting his coin pouch [DEX 3+]',
            exitAction: () => statCheck('dex', 3, () => {
              state.scraps += 14; AudioEngine.sfx.coin(); gainXP(30); SceneEngine.clear();
              presentPathways('Lifted 14 Scraps right off the Ogre\'s apron and slipped past!');
            }, () => { SceneEngine.clear(); startCombat('ogre_toll'); })
          },
          {
            showIf: () => state.hero.classId === 'bard',
            classTag: 'BARD',
            text: '🐸 Croak a heartbreaking ballad about a lonely ladle & cold soup [CHA 3+]',
            exitAction: () => statCheck('cha', 3, () => {
              AudioEngine.sfx.frog(); gainXP(35); SceneEngine.clear();
              presentPathways('The Ogre wipes away a tear with his apron and waves you through!');
            }, () => { SceneEngine.clear(); startCombat('ogre_toll'); })
          },
          {
            text: '🪙 Toss 8 Scraps into his ladle and walk past',
            disabled: state.scraps < 8,
            exitAction: () => { state.scraps -= 8; AudioEngine.sfx.coin(); SceneEngine.clear(); presentPathways('Paid the soup toll without bloodshed.'); }
          },
          { text: '⚔ "Keep your ladle—let\'s fight!"', exitAction: () => { SceneEngine.clear(); startCombat('ogre_toll'); } }
        ]
      },
      inspector_win: {
        text: `"U-UNDER-SALTED?! Ricky, hide the mystery turnips! Look, Inspector, pass right through—we'll add garlic, I swear!"`,
        choices: [{ text: '🚶 Stride past majestically (+35 XP)', exitAction: () => { gainXP(35); SceneEngine.clear(); presentPathways('They panic about kitchen standards and wave you through!'); } }]
      },
      tactical_edge: {
        text: `While the Ogre brags about his turnip-broth reduction, you spot a stone pillar blocking Ricky's opening shot. You can charge in with cover—or still pay the toll.`,
        choices: [
          {
            text: '⚔ Ambush from cover! (Start combat with +6 Block & Enemies Rattled!)',
            exitAction: () => { SceneEngine.clear(); startCombat('ogre_toll', { startBlock: 6, startRattled: true, openerNote: 'WIS Tactical Opener: +6 Block & Foes Rattled!' }); }
          },
          { text: '🪙 Still just pay 8 Scraps', disabled: state.scraps < 8, exitAction: () => { state.scraps -= 8; AudioEngine.sfx.coin(); SceneEngine.clear(); presentPathways('Paid the toll.'); } }
        ]
      },
      inspector_fail: {
        text: `"Nobody insults my stew! Ricky—shoot their knees!"`,
        choices: [{ text: '⚔ Roll into combat!', exitAction: () => { SceneEngine.clear(); startCombat('ogre_toll'); } }]
      }
    }
  }),

  // 4. THE BLIND WARDEN (Chapter I Boss)
  auditor_boss: () => {
    const ev = getWardenEvidence();
    const used = state.flags.wardenProofs || {};
    state.flags.wardenProofs = used;

    const buildBossOpts = (extra = {}) => {
      const opts = { ...extra };
      const notes = [];
      if (used.kitchen) { opts.startRattled = true; opts.addGreaseTile = true; notes.push('🥐 Kitchen Proof: Foes Rattled & Tile 2 Grease!'); }
      if (used.cellblocks) { opts.soloBoss = true; opts.bossSoundZero = true; notes.push('📜 Cellblock Proof: Guard quit (1v1) & Sound 0/3!'); }
      if (used.crypts) { opts.enemyMnPenalty = (opts.enemyMnPenalty || 0) + 12; notes.push('🌿 Crypt Proof: Warden starts -12 MN!'); }
      if (extra.openerNote) notes.push(extra.openerNote);
      if (notes.length) opts.openerNote = notes.join(' | ');
      return opts;
    };

    const launchBoss = (extra = {}) => {
      SceneEngine.clear();
      startCombat('auditor_boss', buildBossOpts(extra));
    };

    const proofCount = (used.kitchen ? 1 : 0) + (used.cellblocks ? 1 : 0) + (used.crypts ? 1 : 0);

    return {
      speaker: 'The Blind Warden',
      tag: `Chapter I Climax • Active Proofs: ${proofCount}`,
      start: 'summons',
      nodes: {
        summons: {
          beats: [
            {
              text: `"HALT, TRESPASSER. A FOUR-HUNDRED-YEAR BRASS SEAL... AND A SINGING CHIME SMELLING STRONGLY OF PICKLE BRINE?"`,
              replies: ['💬 "Brother Gregory sends his regards. Open the Gate."', '💬 "Who are you? Do you work for the Fat Monarch?"']
            }
          ],
          text: `"I SERVE NO SURFACE GLUTTON. NONE MAY DESCEND PAST THIS ARCH—THE STARVED ONE BELOW MUST STAY SEALED!"${proofCount ? `<br><br><em style="color:var(--gold);">★ ${proofCount} Evidence Proof(s) already rattled the Warden!</em>` : ''}`,
          choices: [
            ...(ev.kitchen && !used.kitchen ? [{
              arcTag: 'KITCHEN PROOF',
              text: '🥐 Slap the Royal Kitchen Note onto its scales: "The Fat Monarch dumps 300 gooseberry strudels a week straight onto your seal!"',
              effect: () => { used.kitchen = true; gainXP(25); },
              next: 'proof_kitchen'
            }] : []),
            ...(ev.cellblocks && !used.cellblocks ? [{
              arcTag: 'CELLBLOCK PROOF',
              text: '📜 Read the 400-Year Builder Charter aloud: "Your charter expired four centuries ago—and your Pit Guard isn\'t even on payroll!"',
              effect: () => { used.cellblocks = true; gainXP(25); },
              next: 'proof_cellblocks'
            }] : []),
            ...(ev.crypts && !used.crypts ? [{
              arcTag: 'CRYPT PROOF',
              text: '🌿 Present the Church Harvester Manifest: "Surface inquisitors have been scraping your glowing moss and selling it as altar incense!"',
              effect: () => { used.crypts = true; gainXP(25); },
              next: 'proof_crypts'
            }] : []),
            {
              statGate: { stat: 'wis', rating: 4, label: 'spot acoustic flaw' },
              text: '👁 "Your blindfold forces you to hunt by sound—staying quiet turns your seal against you!"',
              nextSuccess: 'wis_rattle',
              nextFail: 'boss_dismiss'
            },
            {
              statGate: { stat: 'cha', rating: 4, label: 'challenge its oath' },
              text: '💬 "Four centuries in the dark, and you never once checked if the ceiling was leaking?"',
              nextSuccess: 'cha_stall',
              nextFail: 'boss_dismiss'
            },
            { text: `⚔ "Step aside—I'm going down." (Begin Boss Fight${proofCount ? ` with ${proofCount} Proof Bonus!` : ''})`, exitAction: () => launchBoss() },
            { text: '🚪 Step back to prepare or gather more Evidence', exitAction: () => { SceneEngine.clear(); presentPathways('You step back from the humming brass arch.'); } }
          ]
        },
        proof_kitchen: {
          text: `"GOOSEBERRY STRUDELS?! ON A CONTAINMENT SEAL?! MY SCALES ARE STICKY WITH ROYAL GRAVY! THIS IS AN ABOMINATION!" <em>(All foes start Rattled 2T & Tile 2 spawns a Grease Slick!)</em>`,
          choices: [
            { text: '📜 Present another Proof or press the advantage →', next: 'summons' },
            { text: '⚔ Strike while the Warden sputters!', exitAction: () => launchBoss() }
          ]
        },
        proof_cellblocks: {
          text: `"EXPIRED?! IMPOSSIBLE!" Behind the Warden, the Pit Guard squints at the charter, mutters "Four hundred years without dental? I'm out," and walks straight off the corridor! <em>(1-on-1 Boss Duel & Sound Lock starts at 0/3 Quiet!)</em>`,
          choices: [
            { text: '📜 Present another Proof or press the advantage →', next: 'summons' },
            { text: '⚔ Duel The Blind Warden 1-on-1!', exitAction: () => launchBoss() }
          ]
        },
        proof_crypts: {
          text: `"THE SURFACE CLERGY ARE BOTTLING THE BREATH OF THE DEEP?! NO... THE SEALS ARE CRACKING FROM ABOVE! MY RESOLVE—SHATTERING..." <em>(The Blind Warden starts at -12 Manergy — primed for Spare or Shatter!)</em>`,
          choices: [
            { text: '📜 Present another Proof or press the advantage →', next: 'summons' },
            { text: '⚔ Confront the shaken Warden!', exitAction: () => launchBoss() }
          ]
        },
        wis_rattle: {
          text: `"CLEVER MORTAL... YOU HEAR THE SILENCE BETWEEN THE STONES. YET DUTY DEMANDS BLOOD!"`,
          choices: [{ text: '⚔ Begin Fight (Enemies start -6 Manergy & Sound Lock 0/3!)', exitAction: () => launchBoss({ enemyMnPenalty: 6, bossSoundZero: true, openerNote: 'WIS Quiet Opening: -6 MN & Sound 0/3!' }) }]
        },
        cha_stall: {
          text: `"A NEW DYNASTY?! FOUR CENTURIES ALREADY?! ...HOLD—MY BLINDFOLD WAS NEVER MEANT TO SLIP, YET—"`,
          choices: [{ text: '⚔ Seize the opening! (+7 Opening Block & Foes Rattled 2T!)', exitAction: () => launchBoss({ startBlock: 7, startRattled: true, openerNote: 'CHA Doubt Sown: +7 Block & Foes Rattled!' }) }]
        },
        boss_dismiss: {
          text: `"WORDS MEAN NOTHING TO STONE. TURN BACK OR BE SEALED FOREVER."`,
          choices: [{ text: '⚔ Confront The Blind Warden!', exitAction: () => launchBoss() }]
        }
      }
    };
  },

  // 5. ROCCO'S MULTI-VISIT COMPANION STORY ARC (Split into Punchy Exchanges!)
  ted_arc: (ctx) => {
    const t = state.companions.ted;
    const stage = t.arcStage || 0;
    const isCamp = !!ctx.inCamp;

    if (stage === 0) {
      return {
        speaker: 'Rocco',
        tag: `Companion Arc 1/3 • Bond ${t.bond}/2`,
        start: 'standoff',
        nodes: {
          standoff: {
            beats: [
              {
                text: `"Easy there, tall-stuff. One more step and this blunderbuss turns your kneecaps into confetti."`,
                replies: ['💬 "Whoa—a rat with a brass blunderbuss?"', '💬 "Easy, I\'m not a royal guard!"']
              }
            ],
            text: `"Nobody gave Rocco a fair share of soup upstairs, so I'm not feeling charitable down here. State your business."`,
            choices: [
              { text: '🤔 "Wait—the Fat Monarch threw you down the chute over soup?"', next: 'gravy_story' },
              {
                text: '🌿 Hold out 1 Blue Moss peacefully (+1 Bond)',
                disabled: state.mossBag.blue < 1,
                effect: () => { state.mossBag.blue--; state.flags.spared_gun_rat = true; t.arcStage = 1; bondComp('ted', 1); gainXP(25); },
                next: 'moss_accept'
              },
              {
                statGate: { stat: 'cha', rating: 3, label: 'banter' },
                text: '💬 "Between us, his roast duck was dry anyway. What else is he hoarding up there?"',
                onSuccess: () => { state.flags.spared_gun_rat = true; t.arcStage = 1; bondComp('ted', 1); gainXP(25); },
                nextSuccess: 'banter_win',
                onFail: () => damageHero(4),
                nextFail: 'banter_fail'
              },
              { text: '🚪 Back away slowly', next: 'END' }
            ]
          },
          gravy_story: {
            text: `"I chewed <em>one</em> tiny hole into the Royal Larder! Suddenly it's 'treason' and 'call the guards.' If you've got moss or decent manners, maybe we don't shoot each other."`,
            choices: [
              {
                text: '🌿 Toss him 1 Blue Moss (+1 Bond • Unlocks The Rat Market)',
                disabled: state.mossBag.blue < 1,
                effect: () => { state.mossBag.blue--; state.flags.spared_gun_rat = true; t.arcStage = 1; bondComp('ted', 1); gainXP(25); },
                next: 'moss_accept'
              },
              {
                statGate: { stat: 'cha', rating: 3, label: 'win him over' },
                text: '💬 "Anyone brave enough to raid the Royal Larder is a friend of mine."',
                onSuccess: () => { state.flags.spared_gun_rat = true; t.arcStage = 1; bondComp('ted', 1); gainXP(25); },
                nextSuccess: 'banter_win',
                onFail: () => damageHero(4),
                nextFail: 'banter_fail'
              },
              { text: '🚪 Leave him be for now', next: 'END' }
            ]
          },
          moss_accept: {
            text: `"Huh. Fresh blue stuff, too. Alright, boss—tell the boys behind the iron grate that Rocco sent you; they'll open <strong>The Rat Market</strong>."`,
            choices: [{ text: '🤝 "See you around, Rocco." (Continue)', next: 'END' }]
          },
          banter_win: {
            text: `"Ha! Finally someone with taste. Tell the boys behind the iron grate that Rocco cleared your name—they'll open <strong>The Rat Market</strong> for you."`,
            choices: [{ text: '🤝 "Appreciate it, Rocco." (Continue)', next: 'END' }]
          },
          banter_fail: {
            text: `"Don't butter me up, surface-slick!" <em>(BOOM! A warning blast grazes your boot for -4 HP.)</em>`,
            choices: [{ text: '🏃 Retreat down the hall', next: 'END' }]
          }
        }
      };
    }

    if (stage === 1) {
      return {
        speaker: 'Rocco',
        tag: `Companion Arc 2/3 • Bond ${t.bond}/2`,
        start: 'gun_talk',
        nodes: {
          gun_talk: {
            beats: [
              {
                text: `"Look who survived the upper cells. Pull up a brick—I'm polishing the brass blunderbuss I lifted off a sleeping palace watchman."`,
                replies: ['💬 "Impressive piece. Still working?"', '💬 "You\'re looking weirdly serious today, Rocco."']
              }
            ],
            text: `"Ever notice how the stone walls hum louder the deeper you walk?"`,
            choices: [
              { text: '👁 "I\'ve been finding old clues. This place wasn\'t built as a dungeon."', next: 'deep_truth' },
              { text: '🔫 "How does a vault rat even reload a blunderbuss?"', next: 'reload_joke' }
            ]
          },
          reload_joke: {
            text: `"Thumb dexterity, black powder, and pure spite, boss. ${state.flags.heist_done ? 'Especially now that you rescued my Sawed-Off Brass Barrel!' : 'Though if you find my seized Brass Barrel at the Smugglers\' Heist, I can clear whole rooms.'}"`,
            choices: [{ text: '🤝 "Watch my back down here, and I\'ll watch yours."', next: 'bond_seal' }]
          },
          deep_truth: {
            beats: [
              {
                text: `"Smart. My cousins dug past the lower gate once—said there's whole buried streets down there, stone arches still lit by blue moss."`,
                replies: ['💬 "A whole buried city..."']
              }
            ],
            text: `"Whatever's sleeping under the capital, I don't fancy facing it solo."`,
            choices: [{ text: '🤝 "Then stick with me. We\'re getting through this together."', next: 'bond_seal' }]
          },
          bond_seal: {
            onEnter: () => { t.arcStage = 2; bondComp('ted', 2 - t.bond); gainXP(30); },
            text: `"Deal, boss. Rocco's officially on your payroll—payable in strudel once we pass the Blind Warden. My Gunshot card is now in your deck whenever I'm active!"`,
            choices: [{ text: '★ "Welcome aboard, Rocco."', next: 'END' }]
          }
        }
      };
    }

    if (stage === 2) {
      return {
        speaker: 'Rocco',
        tag: 'Companion Arc 3/3 • Bonded Climax',
        start: 'biscuit',
        nodes: {
          biscuit: {
            text: `"Hey, boss. Quiet minute before the dark starts howling again. Saved an intact royal biscuit from the kitchen chute—didn't even touch the floor. Mostly."`,
            choices: [{ text: '🍪 Split the biscuit and sit beside him', next: 'heart_to_heart' }]
          },
          heart_to_heart: {
            beats: [
              {
                text: `"Look, I'm a vault rat with a firearm—I don't do mushy speeches."`,
                replies: ['💬 "You\'re doing fine, Rocco."', '💬 "Go on—I\'m listening."']
              }
            ],
            text: `"...Still, nobody's ever looked out for me like you have. If we make it past the Blind Warden, what's the plan?"`,
            choices: [
              {
                arcTag: 'ROMANCE',
                text: '♥ "We steal the Monarch\'s best strudel and split it—just the two of us."',
                effect: () => { t.arcStage = 3; t.romanced = true; unlockAch('heartbreaker'); healHero(6, 6); gainXP(35); },
                next: 'romance_end'
              },
              {
                arcTag: 'SWORN ALLIES',
                text: '🤝 "We crack open the Vaults, rob the royal larder blind, and retire rich."',
                effect: () => { t.arcStage = 3; state.scraps += 20; AudioEngine.sfx.coin(); gainXP(35); },
                next: 'partner_end'
              }
            ]
          },
          romance_end: {
            text: `${COMPANIONS.ted.romanceLine} <em>(+6 HP, +6 MN, +35 XP)</em>`,
            choices: [{ text: '♥ "It\'s a date, Rocco."', next: 'END' }]
          },
          partner_end: {
            text: `"Now you're speaking my language! Here—my emergency rainy-day stash: <strong>+20 Scraps</strong>. Let's go ruin the Blind Warden's century."`,
            choices: [{ text: '🪙 "Let\'s move."', next: 'END' }]
          }
        }
      };
    }

    return {
      speaker: 'Rocco',
      tag: t.romanced ? 'Bonded • Strudel Partner' : 'Bonded Companion',
      start: 'camp_hub',
      nodes: {
        camp_hub: {
          text: t.romanced ? `${COMPANIONS.ted.romanceLine}` : `"Blunderbuss is dry and powder's fresh, boss. Need something?"`,
          choices: [
            ...(isCamp && state.activeCompanion !== 'ted' ? [{
              arcTag: 'PARTY',
              text: '★ Make Rocco your Active Companion',
              effect: () => { state.activeCompanion = 'ted'; AudioEngine.sfx.equip(); showToast('★ Rocco is now active!'); },
              next: 'swapped'
            }] : []),
            { text: '💬 "What do you make of the Blind Warden?"', next: 'lore_warden' },
            { text: '🚪 "Catch you in a minute."', next: 'END' }
          ]
        },
        swapped: { text: `"Locked and loaded, boss. Lead the way."`, choices: [{ text: '← Back to Camp', next: 'END' }] },
        lore_warden: { text: `"Tall blindfolded creep guarding the lower stairs. Keep draining its Manergy—once it hits zero, every extra drop shatters right through its armor."`, choices: [{ text: '← Back', next: 'camp_hub' }] }
      }
    };
  },

  // 5B. M2 MAIN STORY CHAIN STEP 1 — BROTHER GREGORY IN HIS PICKLE BARREL (Dedicated, Never Gets Stuck!)
  m2_gregory_intro: () => {
    const g = state.companions.gregory;
    const hasSeal = !!state.flags.has_brass_seal;
    const isPriest = state.hero.classId === 'true_priest' || state.hero.classId === 'anti_priest';
    const commitM2 = (choiceId, msg) => {
      state.flags.met_gregory = true;
      const cd = getChainData('m2_chime');
      cd.committedChoice = choiceId;
      if (!cd.seenSteps.includes(0)) cd.seenSteps.push(0);
      if ((g.arcStage || 0) < 1) g.arcStage = 1;
      bondComp('gregory', 1);
      if (typeof syncMainQuestEntry === 'function') syncMainQuestEntry();
      if (typeof updateHUD === 'function') updateHUD();
      SceneEngine.clear();
      showToast(msg);
      if (state.activeChain?.id === 'm2_chime') advanceActiveChain();
      else presentPathways('Brother Gregory rolls his barrel excitedly behind you.');
    };
    return {
      speaker: 'Brother Gregory',
      tag: 'Main Chain 1/5 • The Confused Confessional',
      start: 'barrel',
      nodes: {
        barrel: {
          beats: [
            {
              text: `"Oh! Blessings upon your—uh—remarkably damp boots! Don't mind the pickle barrel; monastic canon considers any oak cylinder over three feet tall a <strong>mobile cloister</strong>."`,
              replies: [
                hasSeal ? '💬 "Old Mags sent me—and I got your Brass Seal back from the Jailer!"' : '💬 "Old Mags sent me looking for you! You know how to open the Warden\'s Gate?"',
                '💬 "Are you hiding in vinegar because of the Royal Jailer?"'
              ]
            },
            {
              text: hasSeal
                ? `"WAIT—you actually pried my <strong>Warden's Brass Seal</strong> away from that Form-42-B menace?! Then help me escort my barrel down this catacomb—I hid my <strong>🔔 Singing Chime</strong> in the resonant alcove ahead!"`
                : `"Strictly speaking, it is <em>dill-scented contemplation</em>! That goblin in <strong>The Old Cellblocks</strong> took my Brass Seal, but I stashed my <strong>🔔 Singing Chime</strong> right down this humming catacomb! Escort me there and it's yours!"`,
              replies: ['💬 "Let\'s go grab that Chime, Gregory."', '💬 "Wait—why is the stone humming?"']
            }
          ],
          text: `"Just settle one urgent theological question before we walk: if blue wall-moss glows in the dark, does eating it break a vow of fasting?" <em>(Your choice locks permanently!)</em>`,
          choices: [
            {
              statGate: { stat: 'wis', rating: 3, label: 'theological ruling' },
              text: '👁 "If it grows on stone rather than soil, monastic canon classifies it as mineral—fasting intact."',
              onSuccess: () => gainXP(25),
              nextSuccess: 'debate_win',
              nextFail: 'debate_fail'
            },
            {
              text: '🌿 Offer him 1 Blue Moss to "inspect spiritually" (+1 extra Bond at Alcove)',
              disabled: state.mossBag.blue < 1,
              effect: () => { state.mossBag.blue--; gainXP(25); },
              next: 'moss_gift'
            },
            ...(isPriest ? [{
              classTag: 'PRIEST',
              text: state.hero.classId === 'true_priest'
                ? '✝ "Mercy comes before fasting, brother. Eat, survive, and lead the way."'
                : '🔥 "The high clergy burned brighter things than moss. Eat it and march for G-O-D."',
              effect: () => gainXP(25),
              next: 'priest_kin'
            }] : []),
            {
              text: '🔔 "Skip the sermon—let\'s march down the catacomb!"',
              next: 'quick_march'
            },
            {
              text: '► Step back out to The Sunken Crypts for now',
              exitAction: () => bailOutActiveChain()
            }
          ]
        },
        debate_win: {
          text: `"A <em>mineral</em>! Brilliant! Lead on—I'll roll right behind you and shield you if the moss-crawlers jump us!"`,
          choices: [{ text: '▲ Escort Gregory into the Humming Catacomb →', exitAction: () => commitM2('mineral', '✝ Gregory delighted! (+1 extra Bond at Alcove)') }]
        },
        debate_fail: {
          text: `"Hmm... that sounds suspiciously like turnip-based heresy. Still, I'd rather not face those crawlers alone—lead on!"`,
          choices: [{ text: '▲ Escort Gregory into the Humming Catacomb →', exitAction: () => commitM2('quick', '✝ Gregory rolls cautiously behind you.') }]
        },
        moss_gift: {
          text: `"<em>(crunch)</em> Tastes like minty chalk and high-altar smoke! Lead on—I've got your back!"`,
          choices: [{ text: '▲ Escort Gregory into the Humming Catacomb →', exitAction: () => commitM2('moss', '🌿 Gregory cheered up! (+1 extra Bond at Alcove)') }]
        },
        priest_kin: {
          text: `"You wear the collar! After what the high clergy became, walking the dark beside a true soul... lead on, friend!"`,
          choices: [{ text: '▲ Escort Gregory into the Humming Catacomb →', exitAction: () => commitM2('priest', '✝ Kindred spirit! (+1 extra Bond at Alcove)') }]
        },
        quick_march: {
          text: `"Fair enough! Keep your ears peeled—the Church harvesters patrol right past the next niche!"`,
          choices: [{ text: '▲ Escort Gregory into the Humming Catacomb →', exitAction: () => commitM2('quick', '✝ Heading down the Humming Catacomb!') }]
        }
      }
    };
  },

  // 6. BROTHER GREGORY'S MULTI-VISIT COMPANION STORY ARC (Split into Punchy Exchanges!)
  gregory_arc: (ctx) => {
    const g = state.companions.gregory;
    const stage = g.arcStage || 0;
    const isCamp = !!ctx.inCamp;
    const isPriest = state.hero.classId === 'true_priest' || state.hero.classId === 'anti_priest';

    if (stage === 0) {
      return {
        speaker: 'Brother Gregory',
        tag: `Companion Arc 1/3 • Bond ${g.bond}/2`,
        start: 'barrel',
        nodes: {
          barrel: {
            beats: [
              {
                text: `"Oh! Blessings upon your—uh—damp boots! I've been meditating inside this pickle barrel for three days."`,
                replies: ['💬 "A pickle barrel? Is that... comfortable?"', '💬 "Are you alright in there, brother?"']
              }
            ],
            text: `"Tell me honestly: if blue wall-moss glows in the dark, does eating it break a vow of fasting?"`,
            choices: [
              {
                statGate: { stat: 'wis', rating: 3, label: 'theological ruling' },
                text: '👁 "If it grows on stone rather than soil, monastic canon classifies it as mineral—fasting intact."',
                onSuccess: () => { state.flags.met_gregory = true; g.arcStage = 1; bondComp('gregory', 1); gainXP(25); },
                nextSuccess: 'debate_win',
                nextFail: 'debate_fail'
              },
              {
                text: '🌿 Offer him 1 Blue Moss to "inspect spiritually" (+1 Bond)',
                disabled: state.mossBag.blue < 1,
                effect: () => { state.mossBag.blue--; state.flags.met_gregory = true; g.arcStage = 1; bondComp('gregory', 1); gainXP(20); },
                next: 'moss_gift'
              },
              ...(isPriest ? [{
                classTag: 'PRIEST',
                text: state.hero.classId === 'true_priest'
                  ? '✝ "Mercy comes before fasting, brother. Eat, survive, and tend the forgotten."'
                  : '🔥 "The high clergy burned brighter things than moss. Eat it and stay strong for G-O-D."',
                effect: () => { state.flags.met_gregory = true; g.arcStage = 1; bondComp('gregory', 1); gainXP(25); },
                next: 'priest_kin'
              }] : []),
              { text: '🚪 "Best of luck with the barrel."', next: 'END' }
            ]
          },
          debate_win: {
            text: `"A <em>mineral</em>! Brilliant! If you spot <strong>The Weeping Shrine</strong> down these halls, meditate by the statue—it hides an old sealed reliquary."`,
            choices: [{ text: '🙏 "I\'ll look for the shrine, Gregory."', next: 'END' }]
          },
          debate_fail: {
            text: `"Hmm... that sounds suspiciously like turnip-based heresy. Let me re-read my soggy pamphlets first."`,
            choices: [{ text: '🚪 Leave him to his pamphlets', next: 'END' }]
          },
          moss_gift: {
            text: `"For purely... theological inspection! <em>(crunch)</em> Heavens, it tastes like minty chalk—and oddly like high-altar smoke. Seek out <strong>The Weeping Shrine</strong> if you can!"`,
            choices: [{ text: '🙏 "Stay safe, Gregory."', next: 'END' }]
          },
          priest_kin: {
            text: `"Wait—you wear the collar! After what the high clergy became, finding another soul who still walks the dark... please, let me walk beside you soon."`,
            choices: [{ text: '✝ "We\'ll speak again soon, brother."', next: 'END' }]
          }
        }
      };
    }

    if (stage === 1) {
      return {
        speaker: 'Brother Gregory',
        tag: `Companion Arc 2/3 • Bond ${g.bond}/2`,
        start: 'ledgers',
        nodes: {
          ledgers: {
            beats: [
              {
                text: `"Ah, my friend! I've been translating the old margins of my abbey hymnal by moss-light."`,
                replies: ['💬 "Find anything useful?"', '💬 "What do the margins say?"']
              }
            ],
            text: `"Do you know why the Fat Monarch never sends soldiers past the Blind Warden's gate?"`,
            choices: [
              { text: '👁 "Because the deeper Vaults don\'t belong to him."', next: 'abbey_secret' },
              { text: '💬 "Because stairs are terrible for his knees?"', next: 'knees_joke' }
            ]
          },
          knees_joke: {
            beats: [
              {
                text: `"Well, yes, primarily the stairs! <em>And</em> because our abbey records whisper that the Inner Ring was built atop a sunken kingdom."`,
                replies: ['💬 "Wait—what else do the records say?"']
              }
            ],
            text: `"They say the Church's sacred, mind-altering incense is scraped right out of the glowing moss down here..."`,
            choices: [{ text: '🤝 "Come with me, Gregory. We\'ll uncover the rest of it."', next: 'bond_seal' }]
          },
          abbey_secret: {
            beats: [
              {
                text: `"Precisely! Our oldest abbey margins say the Church's mind-altering incense comes straight from the deep Vaults—from the breath of something ancient sleeping below."`,
                replies: ['💬 "That explains so much..."']
              }
            ],
            text: `"You carry real courage in the dark; let me share the burden."`,
            choices: [{ text: '🤝 "I\'d be glad to have you at my side."', next: 'bond_seal' }]
          },
          bond_seal: {
            onEnter: () => { g.arcStage = 2; bondComp('gregory', 2 - g.bond); gainXP(30); },
            text: `"Then I swear my pack and prayers to your cause! Whenever I'm active, my <strong>Martyr's Burden</strong> card joins your deck to shield you and restore Manergy!"`,
            choices: [{ text: '★ "Welcome to the party, Brother Gregory."', next: 'END' }]
          }
        }
      };
    }

    if (stage === 2) {
      return {
        speaker: 'Brother Gregory',
        tag: 'Companion Arc 3/3 • Bonded Climax',
        start: 'tea',
        nodes: {
          tea: {
            text: `"I boiled a tin cup of lukewarm moss-water over a candle. It smells like wet parchment, yet somehow it feels like home down here with you."`,
            choices: [{ text: '☕ Take a cup and toast to surviving the chute', next: 'confession' }]
          },
          confession: {
            beats: [
              {
                text: `"Before I fell down here, I thought faith meant sitting quietly in a cold stone pew."`,
                replies: ['💬 "And now?"', '💬 "It\'s good tea, Gregory."']
              }
            ],
            text: `"Now I think faith is simply sharing the last glowing moss with the person who keeps you breathing."`,
            choices: [
              {
                arcTag: 'ROMANCE',
                text: '♥ "Then let\'s call this moss-water a miracle between us."',
                effect: () => { g.arcStage = 3; g.romanced = true; unlockAch('heartbreaker'); healHero(8, 8); gainXP(35); },
                next: 'romance_end'
              },
              {
                arcTag: 'FELLOWSHIP',
                text: '✝ "To true fellowship—and to uncovering what sleeps beneath the palace."',
                effect: () => { g.arcStage = 3; healHero(8, 8); gainXP(35); awardNextLead('lead_rubbing'); },
                next: 'fellow_end'
              }
            ]
          },
          romance_end: {
            text: `${COMPANIONS.gregory.romanceLine} <em>(+8 HP, +8 MN, +35 XP)</em>`,
            choices: [{ text: '♥ "Cheers, Gregory."', next: 'END' }]
          },
          fellow_end: {
            text: `"To fellowship! Look—I even kept an old charcoal rubbing tucked in my robe for you. (+8 HP, +8 MN, +35 XP)"`,
            choices: [{ text: '🙏 "Thank you, brother."', next: 'END' }]
          }
        }
      };
    }

    return {
      speaker: 'Brother Gregory',
      tag: g.romanced ? 'Bonded • Miracle Companion' : 'Bonded Companion',
      start: 'camp_hub',
      nodes: {
        camp_hub: {
          text: g.romanced ? `${COMPANIONS.gregory.romanceLine}` : `"Peace be upon this camp! The fire keeps the chill off our bones—and keeps the humming stone quiet."`,
          choices: [
            ...(isCamp && state.activeCompanion !== 'gregory' ? [{
              arcTag: 'PARTY',
              text: '★ Make Brother Gregory your Active Companion',
              effect: () => { state.activeCompanion = 'gregory'; AudioEngine.sfx.equip(); showToast('★ Brother Gregory is now active!'); },
              next: 'swapped'
            }] : []),
            { text: '💬 "Any advice for the halls ahead?"', next: 'lore_advice' },
            { text: '🚪 "Rest easy, brother."', next: 'END' }
          ]
        },
        swapped: { text: `"My pack is strapped—may mercy watch our boots."`, choices: [{ text: '← Back to Camp', next: 'END' }] },
        lore_advice: { text: `"Never let your Manergy hit zero if you can help it—and remember The Weeping Shrine refills your Holy Grease vial and cures afflictions for free!"`, choices: [{ text: '← Back', next: 'camp_hub' }] }
      }
    };
  },

  ch2_pindle: () => ({
    speaker: 'Magister Pindle',
    tag: 'The Sunken Square • Revoked Guild License',
    start: 'greet',
    nodes: {
      greet: {
        beats: [
          {
            text: `"Aha! Fresh boots from upstairs! Mind the chalk circle—the Surface Guild revoked my license for 'unsanctioned tea-kettle levitation,' and the brass down here hums loud enough to boil soup without a wand!"`,
            replies: ['💬 "What happened to this buried city?"', '💬 "How do we get deeper toward Chapter III?"']
          }
        ],
        text: `"Two <strong>Brass Counterweights</strong> lock the <strong>Grand Aqueduct Lift</strong> in <strong>The Brass Foundry</strong>. Grab one here in the Square, cross <strong>The Molten Sluice</strong> into the Foundry for the second—and mind your shrinking stomach!"`,
        choices: [
          {
            showIf: () => !state.flags.pindle_lesson,
            statGate: { stat: 'wis', rating: 4, label: 'attune Guild resonance' },
            text: '👁 "Teach me how the buried brass amplifies Manergy." (+2 Max Manergy & +30 XP)',
            onSuccess: () => { state.flags.pindle_lesson = true; state.hero.maxMn += 2; state.hero.mn = Math.min(state.hero.maxMn, state.hero.mn + 2); gainXP(30); },
            nextSuccess: 'lesson_ok',
            nextFail: 'lesson_fail'
          },
          { text: '🏺 "Tell me about that Royal Provision Sash you\'re selling."', next: 'sash_tip' },
          { text: '🚪 "Back to the Sunken Square."', next: 'END' }
        ]
      },
      lesson_ok: {
        text: `"Splendid ear! Four beats in, exhale on the fifth—your veins just tuned to the Buried Streets! <em>(+2 permanent Max Manergy!)</em>"`,
        choices: [{ text: '✨ "Thanks, Magister."', next: 'END' }]
      },
      lesson_fail: {
        text: `"Close! Almost singed my eyebrows, though. Come back when your mind's steadier!"`,
        choices: [{ text: '← Back', next: 'greet' }]
      },
      sash_tip: {
        text: `"Clever trade-off! Wearing the <strong>Royal Provision Sash</strong> gives you <strong>+2 Max Satiety</strong> for painless cross-district travel—but stretches your Well-Fed aura 2 notches away from Hollow. Comfort or the Sweet Spot? Your call!"`,
        choices: [{ text: '← Back', next: 'greet' }]
      }
    }
  })
};
