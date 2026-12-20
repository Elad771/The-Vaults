/* ============================================================================
   15. BRANCHING DIALOGUE ENGINE (PLAYER-PACED, RELATIVE CHA/WIS & COMPANION ARCS)
   ============================================================================ */
const DialogueEngine = (() => {
  let active = null; // { treeId, ctx, nodeId }

  function clear() {
    active = null;
    if (typeof SceneEngine !== 'undefined') SceneEngine.hideBubble();
  }

  function start(treeId, ctx = {}) {
    const builder = DIALOGUE_TREES[treeId];
    if (!builder) return;
    const tree = builder(ctx);
    if (!tree) return;
    active = { treeId, ctx, tree, nodeId: tree.start || 'start' };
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
    renderNode();
  }

  function renderNode() {
    if (!active) return;
    const { tree, ctx, nodeId } = active;
    const rawNode = tree.nodes[nodeId];
    if (!rawNode) { go('END'); return; }
    const node = typeof rawNode === 'function' ? rawNode(ctx) : rawNode;
    if (node.onEnter) node.onEnter(ctx);

    const speaker = node.speaker || tree.speaker || 'Stranger';
    const tag = node.tag || tree.tag || 'Conversation';
    const text = node.text || '';

    // Persistent speech bubble on stage (stays visible until player clicks a choice!)
    if (typeof SceneEngine !== 'undefined' && ctx.speakerX && ctx.speakerY) {
      const bubbleLine = node.bubble || text.replace(/<[^>]+>/g, '');
      SceneEngine.showBubble(ctx.speakerX, ctx.speakerY, speaker, bubbleLine);
    }

    // Build player choices (evaluating relative WIS/CHA/Class visibility & gates)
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
        badge = `<span class="cat-tag ${met ? 'cat-salvage' : 'cat-combat'}">${statUp} ${val} vs ${rating}</span>`;
        if (!met && ch.hardLock) disabled = true;
        if (!hint) hint = met ? `✓ Margin +${margin}: Guaranteed ${label || 'success'}!` : `Needs ${statUp} ${rating}+ (or roll 1d20 check).`;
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
            const val = getStat(stat) + (stat === 'cha' && state.hero.classId === 'bard' ? 2 : 0);
            if (val >= rating) {
              if (ch.onSuccess) ch.onSuccess(ctx);
              go(ch.nextSuccess || ch.next);
            } else {
              statCheck(stat, Math.max(2, rating - 1), () => {
                if (ch.onSuccess) ch.onSuccess(ctx);
                go(ch.nextSuccess || ch.next);
              }, () => {
                if (ch.onFail) ch.onFail(ctx);
                go(ch.nextFail || 'END');
              });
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

  return { start, go, clear };
})();

/* ============================================================================
   DIALOGUE TREES:
   - NON-COMPANIONS (2–3 Turn Comedic Exchanges w/ Relative CHA & WIS Scaling)
   - COMPANIONS (Full 3-Stage Multi-Visit Story Arcs + Campfire Hub)
   ============================================================================ */
const DIALOGUE_TREES = {
  // 1. SYNDICATE RAT FENCE (Black Market — 3-Turn Comedic Haggling & Lore)
  rat_fence: () => ({
    speaker: 'Syndicate Rat Fence',
    tag: 'Rodent Black Market',
    linkedTo: 'Rat with a Blunderbuss',
    start: 'greet',
    nodes: {
      greet: {
        text: `"Keep your boots off the velvet, surface-dweller. Ted vouched for you, which means I only charge <em>moderate</em> extortion. What's your business?"`,
        choices: [
          {
            showIf: () => !state.flags.heist_unlocked,
            arcTag: 'SYNDICATE JOB',
            text: '🗺 "Ted mentioned the guards seized a syndicate stash nearby."',
            next: 'heist_pitch'
          },
          {
            showIf: () => !state.flags.fence_haggled,
            statGate: { stat: 'cha', rating: 4, label: 'haggle' },
            text: '💬 "For a rat sitting on stolen royal silverware, your prices are awfully bold."',
            onSuccess: () => { state.flags.fence_haggled = true; AudioEngine.sfx.coin(); gainXP(20); showToast('★ Permanent +8% Black Market Discount!'); },
            nextSuccess: 'haggle_win',
            nextFail: 'haggle_fail'
          },
          {
            showIf: () => !state.flags.fence_lore,
            statGate: { stat: 'wis', rating: 4, label: 'spot provenance' },
            text: '👁 "Wait—that crate has Palace Larder wax seals on it. How are you getting fresh palace gear down here?"',
            onSuccess: () => { state.flags.fence_lore = true; gainXP(25); },
            nextSuccess: 'lore_reveal',
            nextFail: 'lore_brushoff'
          },
          { text: '🛒 "Just browsing the crate."', next: 'END' }
        ]
      },
      heist_pitch: {
        text: `"Oh, you've got nerve. Two Pipe-Sentries impounded Ted's custom <strong>Sawed-Off Brass Barrel</strong> behind a locked supply grate. Take the grease-stained map—if you pry it back, it's yours."`,
        choices: [
          {
            text: '🗺 Take the Heist Map (+20 XP • Unlocks Contraband Pipe Heist)',
            effect: () => { state.flags.heist_unlocked = true; gainXP(20); showToast('Unlocked: Contraband Pipe Heist!'); },
            next: 'heist_done'
          },
          { text: '🤔 "What does the Fat Monarch even want with rat gunpowder?"', next: 'heist_joke' }
        ]
      },
      heist_joke: {
        text: `"Nothing! His clerks just stamped 'CONFISCATED' on it because Ted forgot to pay the <em>Sub-Sewer Blunderbuss Tax</em>. Bureaucracy down here is worse than the crocodiles."`,
        choices: [
          {
            text: '🗺 "Fair enough—hand over the map." (+20 XP)',
            effect: () => { state.flags.heist_unlocked = true; gainXP(20); showToast('Unlocked: Contraband Pipe Heist!'); },
            next: 'END'
          }
        ]
      },
      heist_done: {
        text: `"Good hunting. Look for a guarded brass crate smelling of gunpowder and fresh strudel."`,
        choices: [{ text: '🛒 Back to the crate', next: 'END' }]
      },
      haggle_win: {
        text: `"Hah! Sharp tongue—I respect a hustler. Fine: permanent <strong>8% Syndicate Discount</strong> on this crate, and don't tell Ted I went soft."`,
        choices: [{ text: '🛒 Browse with new discount', next: 'END' }]
      },
      haggle_fail: {
        text: `"Bold? Try hauling a halberd down three flights of slick turnip-sludge! Prices stay firm, pal."`,
        choices: [{ text: '🛒 Back to the crate', next: 'END' }]
      },
      lore_reveal: {
        text: `"Lower your voice! The Monarch's kitchen chutes don't just dump leftovers—something <em>ancient</em> below Sub-Level 2 pulls heavy brass and magic downward like a drain. We just skim the top before the Auditor collects it."`,
        choices: [
          {
            text: '📖 "Noted. Thanks for the tip." (+25 XP)',
            effect: () => { state.understanding = 'Even the Rat Syndicate knows the Vaults pull magic and metal downward toward something older than the palace.'; },
            next: 'END'
          }
        ]
      },
      lore_brushoff: {
        text: `"Trade secret, friend. Ask fewer questions and buy a knife."`,
        choices: [{ text: '🛒 Back to the crate', next: 'END' }]
      }
    }
  }),

  // 2. BUREAUCRATIC SCRIBE (Paperwork Blockade — 2–3 Turn Kafkaesque Exchange)
  paperwork_scribe: () => ({
    speaker: 'Bureaucratic Scribe',
    tag: 'Chain 2 • Form 42-B Tribunal',
    start: 'halt',
    nodes: {
      halt: {
        text: `"HALT! Unregistered Detainee detected in Sluice Corridor 7-B! Present stamped <strong>Form 42-B (Inmate Transit Waiver)</strong> in triplicate immediately!"`,
        choices: [
          {
            statGate: { stat: 'wis', rating: 3, label: 'counter-audit' },
            text: '👁 "Sub-Clause 9 exempts detainees dropped via royal trapdoor without a receipt."',
            nextSuccess: 'clause_win',
            nextFail: 'clause_fail'
          },
          {
            statGate: { stat: 'cha', rating: 4, label: 'bluff' },
            text: '💬 "I\'m not a detainee—I\'m delivering the Auditor\'s warm soup. Want to sign for it going cold?"',
            nextSuccess: 'bluff_win',
            nextFail: 'bluff_fail'
          },
          {
            showIf: () => state.hero.classId === 'rogue',
            classTag: 'ROGUE',
            text: '🗝 Pretend to reach for forms while swiping the Sluice Key off his belt [DEX 3+]',
            exitAction: () => statCheck('dex', 3, () => {
              state.flags.filed_42b = true; state.scraps += 10; AudioEngine.sfx.coin(); gainXP(35);
              SceneEngine.clear(); presentPathways('Swiped the Sluice Key and 10 Scraps while he adjusted his spectacles!');
            }, () => { state.flags.filed_42b = true; SceneEngine.clear(); startCombat('clerk_blockade'); })
          },
          {
            showIf: () => state.hero.classId === 'bard',
            classTag: 'BARD',
            text: '🐸 Break into a booming three-part Gregorian Audit Chant [CHA 3+]',
            exitAction: () => statCheck('cha', 3, () => {
              state.flags.filed_42b = true; AudioEngine.sfx.frog(); gainXP(35);
              SceneEngine.clear(); awardNextLead();
              presentPathways('The Scribe applauds in triplicate and hands over the Sluice Key!');
            }, () => { state.flags.filed_42b = true; SceneEngine.clear(); startCombat('clerk_blockade'); })
          },
          {
            text: '⚔ Flip the desk straight into the Pipe-Sentry!',
            exitAction: () => { state.flags.filed_42b = true; SceneEngine.clear(); startCombat('clerk_blockade'); }
          }
        ]
      },
      clause_win: {
        text: `"W-wait... Sub-Clause 9?! Let me check the binder—by the Great Ledger, you're right! We're liable for an <em>Improper Chute Grievance</em>! Take this archive stamp and please don't report us!"`,
        choices: [
          {
            text: '🔍 Claim the stamped Form 42-B (Lead + Unlocks Forgotten Filing Sluice!)',
            exitAction: () => {
              state.flags.filed_42b = true; gainXP(35); SceneEngine.clear(); awardNextLead();
              presentPathways('Stamped in awe! They point you toward the Forgotten Filing Sluice.');
            }
          }
        ]
      },
      clause_fail: {
        text: `"Sub-Clause 9 was repealed four hundred years ago! Sentry—issue this fraud a physical citation!"`,
        choices: [
          {
            text: '⚔ Draw weapon!',
            exitAction: () => { state.flags.filed_42b = true; SceneEngine.clear(); startCombat('clerk_blockade'); }
          }
        ]
      },
      bluff_win: {
        text: `"Cold soup?! The Drainage Auditor would dock my pension for a century! Go, go—here's the Filing Sluice shortcut key, run!"`,
        choices: [
          {
            text: '🔑 Pocket the Sluice Key & move on (+30 XP)',
            exitAction: () => {
              state.flags.filed_42b = true; gainXP(30); SceneEngine.clear();
              presentPathways('Waved past with the Forgotten Filing Sluice key!');
            }
          }
        ]
      },
      bluff_fail: {
        text: `"Nice try—the Auditor only consumes dry receipts and ozone! Sentry, seize them!"`,
        choices: [
          {
            text: '⚔ Defend yourself!',
            exitAction: () => { state.flags.filed_42b = true; SceneEngine.clear(); startCombat('clerk_blockade'); }
          }
        ]
      }
    }
  }),

  // 3. SOUP-SPOON OGRE (The Soup-Spoon Toll — 2–3 Turn Comedic Culinary Debate)
  ogre_toll: () => ({
    speaker: 'Soup-Spoon Ogre',
    tag: 'Valve Checkpoint',
    start: 'halt',
    nodes: {
      halt: {
        text: `"STOP, TINY SNACK! Eight Scraps to cross the Gravy Valve—or I stir you with the big ladle! And don't look at Ricky up on the pipe, he gets shy with his rifle."`,
        choices: [
          {
            statGate: { stat: 'cha', rating: 4, label: 'soup inspector bluff' },
            text: '💬 "Wait—is that ladle regulation bronze? I\'m the Royal Soup Inspector, and this broth smells under-seasoned."',
            nextSuccess: 'inspector_win',
            nextFail: 'inspector_fail'
          },
          {
            statGate: { stat: 'wis', rating: 3, label: 'spot blind spot' },
            text: '👁 Study Ricky the Sniper Rat\'s sightline while keeping the Ogre talking.',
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
          {
            text: '⚔ "Keep your ladle—let\'s fight!"',
            exitAction: () => { SceneEngine.clear(); startCombat('ogre_toll'); }
          }
        ]
      },
      inspector_win: {
        text: `"U-UNDER-SEASONED?! Ricky, hide the mystery meat! Look, Inspector, just pass right through—we'll add garlic, I swear!"`,
        choices: [
          {
            text: '🚶 Stride past majestically (+35 XP)',
            exitAction: () => { gainXP(35); SceneEngine.clear(); presentPathways('They panic about royal health codes and wave you through!'); }
          }
        ]
      },
      tactical_edge: {
        text: `While the Ogre brags about his turnip-water reduction, you spot a rusted support pillar blocking Ricky's opening shot. You can charge in with cover—or still pay the toll.`,
        choices: [
          {
            text: '⚔ Ambush from cover! (Start combat with +6 Block & Enemies Rattled!)',
            exitAction: () => {
              SceneEngine.clear();
              startCombat('ogre_toll', { startBlock: 6, startRattled: true, openerNote: 'WIS Tactical Opener: +6 Block & Foes Rattled!' });
            }
          },
          {
            text: '🪙 Still just pay 8 Scraps',
            disabled: state.scraps < 8,
            exitAction: () => { state.scraps -= 8; AudioEngine.sfx.coin(); SceneEngine.clear(); presentPathways('Paid the toll.'); }
          }
        ]
      },
      inspector_fail: {
        text: `"Nobody insults my stew! Ricky—shoot their knees!"`,
        choices: [
          {
            text: '⚔ Roll into combat!',
            exitAction: () => { SceneEngine.clear(); startCombat('ogre_toll'); }
          }
        ]
      }
    }
  }),

  // 4. THE DRAINAGE AUDITOR (Chapter I Boss Pre-Fight Tribunal)
  auditor_boss: () => ({
    speaker: 'The Drainage Auditor',
    tag: 'Chapter I Finale • Cosmic Audit',
    start: 'summons',
    nodes: {
      summons: {
        text: `"DETAINEE. FIVE ARCHIVE LEADS DETECTED IN YOUR POSSESSION. BY MUNICIPAL STATUTE ZERO, YOUR MOSS CONSUMPTION, BREATHING, AND EXISTENCE ARE OVERDUE FOR LIQUIDATION."`,
        choices: [
          {
            statGate: { stat: 'wis', rating: 4, label: 'expose filtration truth' },
            text: '👁 "You don\'t work for the Fat Monarch. These vaults are an ancient filtration engine—and he\'s clogging your pipes."',
            nextSuccess: 'wis_rattle',
            nextFail: 'boss_dismiss'
          },
          {
            statGate: { stat: 'cha', rating: 4, label: 'file recess motion' },
            text: '💬 "Objection! I demand a 30-second procedural recess to inspect your blindfold\'s calibration certificate!"',
            nextSuccess: 'cha_stall',
            nextFail: 'boss_dismiss'
          },
          {
            text: '⚔ "Audit THIS." (Begin Boss Fight)',
            exitAction: () => { SceneEngine.clear(); startCombat('auditor_boss'); }
          },
          {
            text: '🚪 Step back from the basalt arch to prepare',
            exitAction: () => { SceneEngine.clear(); presentPathways('You step back from the humming basalt arch.'); }
          }
        ]
      },
      wis_rattle: {
        text: `"SILENCE! ...HOW DO YOU KNOW THE FILTRATION MANDATE?! HIS ROUNDNESS'S GRAVY RUNOFF IS A TEMPORARY CLERICAL ANOMALY! MY LEDGER—IT'S VIBRATING!"`,
        choices: [
          {
            text: '⚔ Strike while the Auditor is shaken! (Enemies start -8 Manergy!)',
            exitAction: () => {
              SceneEngine.clear();
              startCombat('auditor_boss', { enemyMnPenalty: 8, openerNote: 'WIS Truth Exposed: Enemies start -8 Manergy!' });
            }
          }
        ]
      },
      cha_stall: {
        text: `"A... PROCEDURAL RECESS?! THE BLINDFOLD WAS CALIBRATED IN THE THIRD AGE—WAIT, WHERE IS MY STAMP?! SENTRY, HOLD POSITION WHILE I CHECK!"`,
        choices: [
          {
            text: '⚔ Seize the opening! (Start with +7 Block & Foes Rattled 2T!)',
            exitAction: () => {
              SceneEngine.clear();
              startCombat('auditor_boss', { startBlock: 7, startRattled: true, openerNote: 'CHA Procedural Stall: +7 Block & Foes Rattled!' });
            }
          }
        ]
      },
      boss_dismiss: {
        text: `"APPEAL DENIED IN TRIPLICATE. COMMENCING PHYSICAL LIQUIDATION."`,
        choices: [
          {
            text: '⚔ Confront The Drainage Auditor!',
            exitAction: () => { SceneEngine.clear(); startCombat('auditor_boss'); }
          }
        ]
      }
    }
  }),

  // 5. TED'S MULTI-VISIT COMPANION STORY ARC (3 Full Chapters + Campfire Hub)
  ted_arc: (ctx) => {
    const t = state.companions.ted;
    const stage = t.arcStage || 0;
    const isCamp = !!ctx.inCamp;

    if (stage === 0) {
      return {
        speaker: 'Ted',
        tag: `Companion Arc 1/3 • Bond ${t.bond}/2`,
        start: 'standoff',
        nodes: {
          standoff: {
            text: `"Easy there, tall-stuff. One more step and this blunderbuss turns your kneecaps into confetti. Nobody gave Ted enough soup upstairs, so I'm not feeling charitable down here."`,
            choices: [
              { text: '🤔 "Wait—the Fat Monarch threw a rat down the chute over soup?"', next: 'gravy_story' },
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
            text: `"I chewed <em>one</em> tiny hole in the Royal Gravy Pipe! Suddenly it's 'treason' and 'call the exterminator.' If you've got moss or decent manners, maybe we don't shoot each other."`,
            choices: [
              {
                text: '🌿 Toss him 1 Blue Moss (+1 Bond • Unlocks Black Market)',
                disabled: state.mossBag.blue < 1,
                effect: () => { state.mossBag.blue--; state.flags.spared_gun_rat = true; t.arcStage = 1; bondComp('ted', 1); gainXP(25); },
                next: 'moss_accept'
              },
              {
                statGate: { stat: 'cha', rating: 3, label: 'win him over' },
                text: '💬 "Any rat brave enough to tap the Royal Gravy Pipe is a friend of mine."',
                onSuccess: () => { state.flags.spared_gun_rat = true; t.arcStage = 1; bondComp('ted', 1); gainXP(25); },
                nextSuccess: 'banter_win',
                onFail: () => damageHero(4),
                nextFail: 'banter_fail'
              },
              { text: '🚪 Leave him be for now', next: 'END' }
            ]
          },
          moss_accept: {
            text: `"Huh. Fresh blue stuff, too. Alright, boss—you're alright. Tell the boys behind the storm grate that Ted sent you; they'll open the <strong>Rodent Black Market</strong>."`,
            choices: [{ text: '🤝 "See you around, Ted." (Continue)', next: 'END' }]
          },
          banter_win: {
            text: `"Ha! Finally someone with taste. Tell the syndicate behind the storm grate that Ted cleared your name—they'll open the <strong>Rodent Black Market</strong> for you."`,
            choices: [{ text: '🤝 "Appreciate it, Ted." (Continue)', next: 'END' }]
          },
          banter_fail: {
            text: `"Don't butter me up, surface-slick!" <em>(BOOM! A warning blast grazes your boot for -4 HP.)</em>`,
            choices: [{ text: '🏃 Retreat down the pipe', next: 'END' }]
          }
        }
      };
    }

    if (stage === 1) {
      return {
        speaker: 'Ted',
        tag: `Companion Arc 2/3 • Bond ${t.bond}/2`,
        start: 'gun_talk',
        nodes: {
          gun_talk: {
            text: `"Look who survived the pipes. Pull up a brick—I'm polishing the brass blunderbuss I lifted off a sleeping palace watchman. Ever wonder why the pipes hum louder the deeper we go?"`,
            choices: [
              { text: '👁 "I\'ve been finding old blueprints. This place wasn\'t built as a dungeon."', next: 'deep_truth' },
              { text: '🔫 "How does a sewer rat even reload a blunderbuss?"', next: 'reload_joke' }
            ]
          },
          reload_joke: {
            text: `"Thumb dexterity, black powder, and pure spite, boss. ${state.flags.heist_done ? 'Especially now that you rescued my Sawed-Off Brass Barrel!' : 'Though if you find my seized Brass Barrel at the Pipe Heist, I can clear whole rooms.'}"`,
            choices: [{ text: '🤝 "Watch my back down here, and I\'ll watch yours."', next: 'bond_seal' }]
          },
          deep_truth: {
            text: `"Smart. My cousins chewed down near Sub-Level 2 once—said the stone walls aren't mortar at all, just giant brass gears ticking under the moss. Whatever's down there, I don't fancy facing it solo."`,
            choices: [{ text: '🤝 "Then stick with me. We\'re getting out together."', next: 'bond_seal' }]
          },
          bond_seal: {
            onEnter: () => { t.arcStage = 2; bondComp('ted', 2 - t.bond); gainXP(30); },
            text: `"Deal, boss. Ted's officially on your payroll—payable in strudel once we topple the Auditor. My Gunshot card is now in your deck whenever I'm your active companion!"`,
            choices: [{ text: '★ "Welcome aboard, Ted."', next: 'END' }]
          }
        }
      };
    }

    if (stage === 2) {
      return {
        speaker: 'Ted',
        tag: 'Companion Arc 3/3 • Bonded Climax',
        start: 'biscuit',
        nodes: {
          biscuit: {
            text: `"Hey, boss. Quiet minute before the pipes start screaming again. Saved an intact royal biscuit from the grease chute—didn't even touch the floor. Mostly."`,
            choices: [
              { text: '🍪 Split the biscuit and sit beside him', next: 'heart_to_heart' }
            ]
          },
          heart_to_heart: {
            text: `"Look, I'm a sewer rat with a firearm—I don't do mushy speeches. ...Still, nobody's ever looked out for me like you have. If we make it past the Auditor, what's the plan?"`,
            choices: [
              {
                arcTag: 'ROMANCE',
                text: '♥ "We steal the Monarch\'s best strudel and split it—just the two of us."',
                effect: () => { t.arcStage = 3; t.romanced = true; unlockAch('heartbreaker'); healHero(6, 6); gainXP(35); },
                next: 'romance_end'
              },
              {
                arcTag: 'SWORN ALLIES',
                text: '🤝 "We crack open the Vaults, rob the royal pantry blind, and retire rich."',
                effect: () => { t.arcStage = 3; state.scraps += 20; AudioEngine.sfx.coin(); gainXP(35); },
                next: 'partner_end'
              }
            ]
          },
          romance_end: {
            text: `${COMPANIONS.ted.romanceLine} <em>(+6 HP, +6 MN, +35 XP)</em>`,
            choices: [{ text: '♥ "It\'s a date, Ted."', next: 'END' }]
          },
          partner_end: {
            text: `"Now you're speaking my language! Here—my emergency rainy-day stash: <strong>+20 Scraps</strong>. Let's go ruin the Auditor's afternoon."`,
            choices: [{ text: '🪙 "Let\'s move."', next: 'END' }]
          }
        }
      };
    }

    // Stage 3: Persistent Campfire Hub
    return {
      speaker: 'Ted',
      tag: t.romanced ? 'Bonded • Strudel Partner' : 'Bonded Companion',
      start: 'camp_hub',
      nodes: {
        camp_hub: {
          text: t.romanced
            ? `${COMPANIONS.ted.romanceLine}`
            : `"Blunderbuss is dry and powder's fresh, boss. Need something?"`,
          choices: [
            ...(isCamp && state.activeCompanion !== 'ted' ? [{
              arcTag: 'PARTY',
              text: '★ Make Ted your Active Companion',
              effect: () => { state.activeCompanion = 'ted'; AudioEngine.sfx.equip(); showToast('★ Ted is now active!'); },
              next: 'swapped'
            }] : []),
            { text: '💬 "What do you make of the Drainage Auditor?"', next: 'lore_auditor' },
            { text: '🚪 "Catch you in a minute."', next: 'END' }
          ]
        },
        swapped: {
          text: `"Locked and loaded, boss. Lead the way."`,
          choices: [{ text: '← Back to Camp', next: 'END' }]
        },
        lore_auditor: {
          text: `"Blindfolded creep with a giant red stamp. Keep draining his Manergy—once he hits zero, every extra drop shatters right through his pompous robes."`,
          choices: [{ text: '← Back', next: 'camp_hub' }]
        }
      }
    };
  },

  // 6. BROTHER GREGORY'S MULTI-VISIT COMPANION STORY ARC (3 Full Chapters + Campfire Hub)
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
            text: `"Oh! Blessings upon your—uh—damp boots! I've been meditating inside this pickle barrel for three days. Tell me honestly: if blue wall-moss glows in the dark, does eating it break a vow of fasting?"`,
            choices: [
              {
                statGate: { stat: 'wis', rating: 3, label: 'theological ruling' },
                text: '👁 "If it grows on masonry rather than soil, monastic canon classifies it as mineral—fasting intact."',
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
                  : '🔥 "The church burned brighter things than moss. Eat it and fuel your vengeance."',
                effect: () => { state.flags.met_gregory = true; g.arcStage = 1; bondComp('gregory', 1); gainXP(25); },
                next: 'priest_kin'
              }] : []),
              { text: '🚪 "Best of luck with the barrel."', next: 'END' }
            ]
          },
          debate_win: {
            text: `"A <em>mineral</em>! Brilliant! Saint Soggy himself would weep with relief! If you spot his shrine down the pipes, meditate by the statue—it hides an old reliquary."`,
            choices: [{ text: '🙏 "I\'ll look for the shrine, Gregory."', next: 'END' }]
          },
          debate_fail: {
            text: `"Hmm... that sounds suspiciously like turnip-based heresy. Let me re-read my soggy pamphlets first."`,
            choices: [{ text: '🚪 Leave him to his pamphlets', next: 'END' }]
          },
          moss_gift: {
            text: `"For purely... theological inspection! <em>(crunch)</em> Heavens, it tastes like minty drywall. Thank you, friend—seek out the Shrine of Saint Soggy if you can!"`,
            choices: [{ text: '🙏 "Stay safe, Gregory."', next: 'END' }]
          },
          priest_kin: {
            text: `"Wait—you wear the collar! After what the high clergy did, finding another soul who still walks the dark... please, let me walk beside you soon."`,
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
            text: `"Ah, my friend! I've been translating the scratched margins of my abbey hymnal. Do you know why the Fat Monarch never sends soldiers past Sub-Level 1?"`,
            choices: [
              { text: '👁 "Because the Vaults don\'t belong to him."', next: 'abbey_secret' },
              { text: '💬 "Because the stairs are bad for his knees?"', next: 'knees_joke' }
            ]
          },
          knees_joke: {
            text: `"Well, yes, primarily the stairs! <em>And</em> because our abbey records show this entire conduit was built four centuries before his dynasty to filter stray magic out of the city."`,
            choices: [{ text: '🤝 "Come with me, Gregory. We\'ll uncover the rest of it."', next: 'bond_seal' }]
          },
          abbey_secret: {
            text: `"Precisely! The abbey records call it the Municipal Penance Conduit—and the blue moss is its living wick. You carry yourself with real purpose; let me carry part of the burden."`,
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
            text: `"Before I fell down here, I thought faith meant sitting quietly in a cold stone pew. Now I think it's simply sharing the last glowing moss with the person who keeps you breathing."`,
            choices: [
              {
                arcTag: 'ROMANCE',
                text: '♥ "Then let\'s call this moss-water a miracle between us."',
                effect: () => { g.arcStage = 3; g.romanced = true; unlockAch('heartbreaker'); healHero(8, 8); gainXP(35); },
                next: 'romance_end'
              },
              {
                arcTag: 'FELLOWSHIP',
                text: '✝ "To true fellowship—and to uncovering the truth beneath the palace."',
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
            text: `"To fellowship! Look—I even kept an old wax-sealed rubbing tucked in my robe for you. (+8 HP, +8 MN, +35 XP)"`,
            choices: [{ text: '🙏 "Thank you, brother."', next: 'END' }]
          }
        }
      };
    }

    // Stage 3: Persistent Campfire Hub
    return {
      speaker: 'Brother Gregory',
      tag: g.romanced ? 'Bonded • Miracle Companion' : 'Bonded Companion',
      start: 'camp_hub',
      nodes: {
        camp_hub: {
          text: g.romanced
            ? `${COMPANIONS.gregory.romanceLine}`
            : `"Peace be upon this camp! Burning unpaid tax ledgers gives off a remarkably righteous warmth."`,
          choices: [
            ...(isCamp && state.activeCompanion !== 'gregory' ? [{
              arcTag: 'PARTY',
              text: '★ Make Brother Gregory your Active Companion',
              effect: () => { state.activeCompanion = 'gregory'; AudioEngine.sfx.equip(); showToast('★ Brother Gregory is now active!'); },
              next: 'swapped'
            }] : []),
            { text: '💬 "Any advice for the deeper pipes?"', next: 'lore_advice' },
            { text: '🚪 "Rest easy, brother."', next: 'END' }
          ]
        },
        swapped: {
          text: `"My pack is strapped—may Saint Soggy watch our boots."`,
          choices: [{ text: '← Back to Camp', next: 'END' }]
        },
        lore_advice: {
          text: `"Never let your Manergy hit zero if you can help it—and remember that the Shrine of Saint Soggy always refills your Holy Grease vial for free!"`,
          choices: [{ text: '← Back', next: 'camp_hub' }]
        }
      }
    };
  }
};
