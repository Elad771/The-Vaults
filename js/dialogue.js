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

  function go(nextNodeId) {
    if (!active) return;
    if (!nextNodeId || nextNodeId === 'END') {
      const done = active.ctx?.onDone;
      clear();
      if (typeof done === 'function') done();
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
                presentPathways('Old Mags shrugs and points down the corridor. "Don\'t say I didn\'t warn you about the Blind Warden."');
              }
            }
          ]
        }
      }
    };
  },

  // 0B. OLD MAGS AT THE EXILES' CAMP
  old_mags_camp: () => ({
    speaker: 'Old Mags',
    tag: 'Keeper of The Exiles\' Camp',
    start: 'hub',
    nodes: {
      hub: {
        text: `"Still breathing—already beats half the newcomers His Chubbiness drops down the chute. Need advice, or just warming your boots?"`,
        choices: [
          { text: '🔍 "How do we get deeper into the Vaults?"', next: 'warden_tip' },
          { text: '⚒ "What\'s past the Blind Warden\'s gate?"', next: 'ch2_hook' },
          {
            showIf: () => state.leads >= 2,
            text: '👁 "These carvings are centuries older than the palace. What IS this place?"',
            next: 'old_city_hint'
          },
          { text: '🚪 "Just checking in, Mags."', next: 'END' }
        ]
      },
      warden_tip: {
        beats: [
          {
            text: `"Gather <strong>5 Leads</strong> from the upper halls to map the lower gate. Behind it waits <strong>The Blind Warden</strong>."`,
            replies: ['💬 "Any tips before I face it?"', '💬 "Got it—five Leads."']
          }
        ],
        text: `"Bank your Scraps in the Stash Chest, cure any trap wounds or moss sickness by the campfire, and never walk in hungry."`,
        choices: [{ text: '← Back', next: 'hub' }]
      },
      ch2_hook: {
        beats: [
          {
            text: `"Buried streets older than the Empire. Word is a stubborn blacksmith named <strong>Gort</strong> set up a forge down there."`,
            replies: ['💬 "A blacksmith down here? Anyone else?"']
          }
        ],
        text: `"A strange <strong>Moss-Witch</strong>, too—brews tonics from monster parts. Hang onto any <strong>Raw Iron</strong> or creature parts you gather up here."`,
        choices: [{ text: '← Back', next: 'hub' }]
      },
      old_city_hint: {
        beats: [
          {
            text: `"Quiet now... Most exiles think this is just a royal cellar. Truth is, the Inner Ring was built right over something nobody upstairs talks about."`,
            replies: ['💬 "You mean the glowing moss?"', '💬 "And the Blind Warden guards it..."']
          }
        ],
        text: `"Keep digging—and be careful chewing unknown moss off the walls. Some strains bite back if you don't know how to peel 'em."`,
        choices: [{ text: '← Back', next: 'hub' }]
      }
    }
  }),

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
            effect: () => { state.flags.heist_unlocked = true; gainXP(20); showToast('Unlocked: The Smugglers\' Heist!'); },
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
  paperwork_scribe: () => ({
    speaker: 'Royal Jailer',
    tag: 'The Gatekeeper\'s Toll',
    start: 'halt',
    nodes: {
      halt: {
        beats: [
          {
            text: `"HALT! Nobody crosses the Lower Gate without a stamped <strong>Royal Transit Writ</strong>!"`,
            replies: ['💬 "You\'re seriously asking an exile for a pass?"', '💬 "Who\'s even checking down here?"']
          }
        ],
        text: `"Look, I've been sitting at this damp desk for nine years. Show me a writ—or don't make me wake the Pit Guard."`,
        choices: [
          {
            statGate: { stat: 'wis', rating: 3, label: 'spot old charter' },
            text: '👁 "Wait—that charter on your desk is four hundred years old. The Fat Monarch\'s dynasty didn\'t even write it."',
            nextSuccess: 'clause_win',
            nextFail: 'clause_fail'
          },
          {
            statGate: { stat: 'cha', rating: 4, label: 'bluff' },
            text: '💬 "Relax—I\'m carrying fresh dinner down for the Blind Warden. Want to explain why it arrived cold?"',
            nextSuccess: 'bluff_win',
            nextFail: 'bluff_fail'
          },
          {
            showIf: () => state.hero.classId === 'rogue',
            classTag: 'ROGUE',
            text: '🗝 Pretend to check your pockets while swiping the Sealed Vault Key off his belt [DEX 3+]',
            exitAction: () => statCheck('dex', 3, () => {
              state.flags.filed_42b = true; state.scraps += 10; AudioEngine.sfx.coin(); gainXP(35);
              SceneEngine.clear(); presentPathways('Swiped the Sealed Vault Key and 10 Scraps while he blinked!');
            }, () => { state.flags.filed_42b = true; SceneEngine.clear(); startCombat('clerk_blockade'); })
          },
          {
            showIf: () => state.hero.classId === 'bard',
            classTag: 'BARD',
            text: '🐸 Belt out a booming three-part Royal Gatekeeper Anthem [CHA 3+]',
            exitAction: () => statCheck('cha', 3, () => {
              state.flags.filed_42b = true; AudioEngine.sfx.frog(); gainXP(35);
              SceneEngine.clear(); awardNextLead();
              presentPathways('Moved to tears by the first applause in nine years, the Jailer hands you the Sealed Vault Key!');
            }, () => { state.flags.filed_42b = true; SceneEngine.clear(); startCombat('clerk_blockade'); })
          },
          {
            text: '⚔ Flip the desk straight into the Pit Guard!',
            exitAction: () => { state.flags.filed_42b = true; SceneEngine.clear(); startCombat('clerk_blockade'); }
          }
        ]
      },
      clause_win: {
        beats: [
          {
            text: `"W-wait... four hundred years?! Let me squint at this wax seal—oh dear."`,
            replies: ['💬 "You\'ve been guarding a pre-Empire door."']
          }
        ],
        text: `"I've been sitting at a forgotten gate for a king who doesn't remember my name! Take the spare key to the <strong>Sealed Vault</strong> and pretend we never met!"`,
        choices: [
          {
            text: '🔍 Take the old Charter & Key (Lead + Unlocks The Sealed Vault!)',
            exitAction: () => {
              state.flags.filed_42b = true; gainXP(35); SceneEngine.clear(); awardNextLead();
              presentPathways('The Jailer hands over the old charter and points toward The Sealed Vault.');
            }
          }
        ]
      },
      clause_fail: {
        text: `"Old charter, new charter—my orders are to keep the gate shut! Guard—seize this troublemaker!"`,
        choices: [{ text: '⚔ Draw weapon!', exitAction: () => { state.flags.filed_42b = true; SceneEngine.clear(); startCombat('clerk_blockade'); } }]
      },
      bluff_win: {
        text: `"Cold dinner for the Blind Warden?! I am NOT getting blamed for that! Here—take the <strong>Sealed Vault</strong> shortcut key and run!"`,
        choices: [{ text: '🔑 Pocket the Sealed Vault Key & move on (+30 XP)', exitAction: () => { state.flags.filed_42b = true; gainXP(30); SceneEngine.clear(); presentPathways('Waved straight past with the key to The Sealed Vault!'); } }]
      },
      bluff_fail: {
        text: `"Nice try—the Blind Warden hasn't eaten a meal in two hundred years! Guard, grab them!"`,
        choices: [{ text: '⚔ Defend yourself!', exitAction: () => { state.flags.filed_42b = true; SceneEngine.clear(); startCombat('clerk_blockade'); } }]
      }
    }
  }),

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
  auditor_boss: () => ({
    speaker: 'The Blind Warden',
    tag: 'Chapter I Boss • The Lower Gate',
    start: 'summons',
    nodes: {
      summons: {
        beats: [
          {
            text: `"TRESPASSER. FIVE RELICS OF THE OLD CITY HUM IN YOUR HANDS."`,
            replies: ['💬 "Who are you? Do you serve the Fat Monarch?"', '💬 "What are you guarding behind this gate?"']
          }
        ],
        text: `"NONE OF THE SURFACE FOLK MAY DESCEND PAST THIS ARCH. THE SLEEPER BELOW MUST NOT BE DISTURBED."`,
        choices: [
          {
            statGate: { stat: 'wis', rating: 4, label: 'expose the truth' },
            text: '👁 "You\'re already failing. The Church harvests its glowing moss upstairs, and the Fat Monarch dumps his refuse straight onto your seal!"',
            nextSuccess: 'wis_rattle',
            nextFail: 'boss_dismiss'
          },
          {
            statGate: { stat: 'cha', rating: 4, label: 'challenge its oath' },
            text: '💬 "How can a blindfolded Warden guard a gate when you don\'t even know who sits on the throne above you?"',
            nextSuccess: 'cha_stall',
            nextFail: 'boss_dismiss'
          },
          { text: '⚔ "Step aside—I\'m going down." (Begin Boss Fight)', exitAction: () => { SceneEngine.clear(); startCombat('auditor_boss'); } },
          { text: '🚪 Step back from the singing stone arch to prepare', exitAction: () => { SceneEngine.clear(); presentPathways('You step back from the humming stone arch.'); } }
        ]
      },
      wis_rattle: {
        text: `"WHAT?! THE SURFACE PRIESTS HARVEST THE BREATH OF THE DEEP?! NO... THE SEAL IS CRACKING FROM ABOVE! MY SCALES—THEY ARE SHAKING!"`,
        choices: [{ text: '⚔ Strike while the Warden is shaken! (Enemies start -8 Manergy!)', exitAction: () => { SceneEngine.clear(); startCombat('auditor_boss', { enemyMnPenalty: 8, openerNote: 'WIS Truth Exposed: Enemies start -8 Manergy!' }); } }]
      },
      cha_stall: {
        text: `"A NEW DYNASTY?! FOUR CENTURIES ALREADY?! ...HOLD, GUARD—WAIT—MY BLINDFOLD WAS NEVER MEANT TO BE REMOVED, YET—"`,
        choices: [{ text: '⚔ Seize the opening! (Start with +7 Block & Foes Rattled 2T!)', exitAction: () => { SceneEngine.clear(); startCombat('auditor_boss', { startBlock: 7, startRattled: true, openerNote: 'CHA Doubt Sown: +7 Block & Foes Rattled!' }); } }]
      },
      boss_dismiss: {
        text: `"WORDS MEAN NOTHING TO STONE. TURN BACK OR BE SEALED FOREVER."`,
        choices: [{ text: '⚔ Confront The Blind Warden!', exitAction: () => { SceneEngine.clear(); startCombat('auditor_boss'); } }]
      }
    }
  }),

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
                effect: () => { g.arcStage = 3; healHero(8, 8); gainXP(35); if (state.leads < 5) awardNextLead(); },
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
  }
};
