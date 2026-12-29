/* ============================================================================
   TITLE SCREEN SYMPHONIC SOUNDTRACK (~107s 4-Movement Procedural Composition)
   + Unified Settings Popover Controller (Title Screen & In-Game HUD)
   ============================================================================ */
const TitleMusic = (() => {
  let ctx = null;
  let masterGain = null;
  let dryBus = null;
  let wetBus = null;
  let timer = null;
  let playing = false;
  let muted = false;
  let volume = 0.55;
  let stepIdx = 0;
  let nextStepTime = 0;
  let pendingUnlock = false;

  // 72 BPM -> quarter note = 0.8333s, eighth note = 0.41667s
  // 32 bars of 4/4 = 256 eighth-note steps -> 106.67 seconds per full evolving loop!
  const STEP_SEC = 60 / 72 / 2;
  const TOTAL_STEPS = 256;

  const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();

      masterGain = ctx.createGain();
      masterGain.gain.value = 0.0001;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 14;
      comp.ratio.value = 3.5;

      dryBus = ctx.createGain();
      dryBus.gain.value = 0.82;

      // Cavernous stereo-like feedback delay reverb (zero external files!)
      wetBus = ctx.createGain();
      wetBus.gain.value = 0.36;
      const delayA = ctx.createDelay(1.5);
      const delayB = ctx.createDelay(1.5);
      delayA.delayTime.value = 0.34;
      delayB.delayTime.value = 0.53;
      const fbA = ctx.createGain();
      const fbB = ctx.createGain();
      fbA.gain.value = 0.42;
      fbB.gain.value = 0.38;
      const revFilter = ctx.createBiquadFilter();
      revFilter.type = 'lowpass';
      revFilter.frequency.value = 1750;

      wetBus.connect(delayA);
      wetBus.connect(delayB);
      delayA.connect(revFilter);
      delayB.connect(revFilter);
      revFilter.connect(fbA);
      fbA.connect(delayB);
      revFilter.connect(fbB);
      fbB.connect(delayA);
      revFilter.connect(comp);

      dryBus.connect(comp);
      comp.connect(masterGain);
      masterGain.connect(ctx.destination);
    }
    return ctx;
  }

  function applyGain(ramp = 0.35) {
    if (!ctx || !masterGain) return;
    const target = (playing && !muted) ? Math.max(0.0001, volume * 0.48) : 0.0001;
    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
    masterGain.gain.exponentialRampToValueAtTime(target, now + ramp);
  }

  // Voice 1: Warm Low Cello / Subterranean Organ Drone
  function playPad(midi, time, dur, amp = 0.16, bright = 460) {
    if (!ctx) return;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    const hz = midiToHz(midi);
    osc1.frequency.setValueAtTime(hz, time);
    osc2.frequency.setValueAtTime(hz * 1.0035, time); // warm slow chorus detune

    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(bright * 0.65, time);
    flt.frequency.linearRampToValueAtTime(bright, time + dur * 0.4);
    flt.frequency.linearRampToValueAtTime(bright * 0.55, time + dur);
    flt.Q.value = 1.2;

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(amp, time + Math.min(0.65, dur * 0.32));
    g.gain.setValueAtTime(amp * 0.86, time + dur * 0.72);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.12);

    osc1.connect(flt);
    osc2.connect(flt);
    flt.connect(g);
    g.connect(dryBus);
    g.connect(wetBus);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.18);
    osc2.stop(time + dur + 0.18);
  }

  // Voice 2: Royal Harpsichord / Lute Pluck (Banquet Gluttony Motif)
  function playPluck(midi, time, dur = 0.75, amp = 0.14) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const over = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    const hz = midiToHz(midi);
    osc.type = 'sawtooth';
    over.type = 'triangle';
    osc.frequency.setValueAtTime(hz, time);
    over.frequency.setValueAtTime(hz * 2, time);

    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(2400, time);
    flt.frequency.exponentialRampToValueAtTime(420, time + dur);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(amp, time + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(flt);
    over.connect(flt);
    flt.connect(g);
    g.connect(dryBus);
    g.connect(wetBus);

    osc.start(time);
    over.start(time);
    osc.stop(time + dur + 0.05);
    over.stop(time + dur + 0.05);
  }

  // Voice 3: Singing Stone Celesta / Vault Glass Bell (Eldritch Moss Motif)
  function playBell(midi, time, dur = 2.4, amp = 0.12) {
    if (!ctx) return;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    const hz = midiToHz(midi);
    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(hz, time);
    osc2.frequency.setValueAtTime(hz * 2.756, time); // glass-bell partial

    g1.gain.setValueAtTime(0.0001, time);
    g1.gain.linearRampToValueAtTime(amp, time + 0.02);
    g1.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    g2.gain.setValueAtTime(0.0001, time);
    g2.gain.linearRampToValueAtTime(amp * 0.24, time + 0.012);
    g2.gain.exponentialRampToValueAtTime(0.0001, time + dur * 0.42);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(dryBus);
    g1.connect(wetBus);
    g2.connect(wetBus);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.08);
    osc2.stop(time + dur * 0.48 + 0.08);
  }

  // Voice 4: Subterranean 4/4 Stone Heartbeat / Deep Timpani
  function playPulse(midi, time, amp = 0.22) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const hz = midiToHz(midi);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(hz * 1.45, time);
    osc.frequency.exponentialRampToValueAtTime(hz, time + 0.14);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(amp, time + 0.016);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.72);

    osc.connect(g);
    g.connect(dryBus);
    g.connect(wetBus);
    osc.start(time);
    osc.stop(time + 0.78);
  }

  // 32-Bar Chord Progression (D Dorian / D Minor Gothic-Industrial Vaults)
  // Each bar = [bassMidi, chordMidis[], pluckMelody(8 steps, null=rest), bellMelody(8 steps)]
  const PROGRESSION = [
    // --- MOVEMENT I: THE BANQUET ABOVE (Bars 0–7) ---
    { bass: 38, ch: [50, 57, 62, 65], pluck: [62, null, 65, 69, 67, null, 65, 64], bell: [null, null, null, null, 74, null, null, null] },
    { bass: 34, ch: [46, 53, 58, 62], pluck: [62, null, 58, 62, 65, null, 64, 62], bell: [null, null, null, null, null, null, 70, null] },
    { bass: 31, ch: [43, 50, 55, 58], pluck: [67, null, 65, 62, 64, null, 62, 57], bell: [null, null, null, null, 74, null, null, null] },
    { bass: 33, ch: [45, 52, 57, 61], pluck: [61, null, 64, 67, 69, null, 67, 64], bell: [null, null, null, null, null, null, 73, null] },
    { bass: 38, ch: [50, 57, 62, 65], pluck: [74, null, 72, 69, 67, 65, 64, null], bell: [81, null, null, null, null, null, null, null] },
    { bass: 36, ch: [48, 55, 60, 64], pluck: [72, null, 69, 67, 64, null, 67, 69], bell: [null, null, null, null, 76, null, null, null] },
    { bass: 34, ch: [46, 53, 58, 62], pluck: [70, null, 69, 67, 65, 64, 62, null], bell: [null, null, 74, null, null, null, null, null] },
    { bass: 33, ch: [45, 52, 57, 60], pluck: [64, null, 62, 61, 57, null, null, null], bell: [76, null, null, null, 73, null, null, null] },

    // --- MOVEMENT II: THE CHUTE & THE DARK (Bars 8–15) ---
    { bass: 38, ch: [50, 57, 60, 64], pluck: [69, null, null, 65, null, null, 62, null], bell: [null, null, 74, null, null, null, 81, null] },
    { bass: 36, ch: [48, 55, 59, 62], pluck: [67, null, null, 64, null, null, 59, null], bell: [null, null, 79, null, null, null, 76, null] },
    { bass: 34, ch: [46, 53, 57, 62], pluck: [65, null, null, 62, null, null, 57, null], bell: [null, null, 74, null, 77, null, null, null] },
    { bass: 33, ch: [45, 52, 57, 60], pluck: [64, null, null, 60, null, null, 57, null], bell: [null, null, 76, null, null, null, 72, null] },
    { bass: 31, ch: [43, 50, 55, 62], pluck: [62, null, 58, null, 55, null, null, null], bell: [79, null, null, null, 74, null, 77, null] },
    { bass: 34, ch: [46, 53, 58, 65], pluck: [65, null, 62, null, 58, null, null, null], bell: [82, null, null, null, 77, null, 74, null] },
    { bass: 33, ch: [45, 52, 57, 62], pluck: [62, null, null, 61, null, null, null, null], bell: [81, null, 76, null, 74, null, 73, null] },
    { bass: 33, ch: [45, 52, 57, 61], pluck: [57, null, null, null, null, null, null, null], bell: [null, null, null, null, 69, null, 76, null] },

    // --- MOVEMENT III: THE 4/4 MOSS HUM (Bars 16–23) ---
    { bass: 38, ch: [50, 57, 62, 69], pluck: [null, 62, null, 65, null, 69, null, 65], bell: [74, null, 81, null, 77, null, 76, null] },
    { bass: 34, ch: [46, 53, 58, 65], pluck: [null, 58, null, 62, null, 65, null, 62], bell: [70, null, 77, null, 74, null, 72, null] },
    { bass: 36, ch: [48, 55, 60, 67], pluck: [null, 60, null, 64, null, 67, null, 64], bell: [72, null, 79, null, 76, null, 74, null] },
    { bass: 38, ch: [50, 57, 62, 65], pluck: [null, 62, null, 65, null, 69, null, 72], bell: [74, null, 81, null, 84, null, 81, null] },
    { bass: 31, ch: [43, 50, 58, 62], pluck: [null, 58, null, 62, null, 67, null, 65], bell: [79, null, 77, null, 74, null, 70, null] },
    { bass: 34, ch: [46, 53, 60, 65], pluck: [null, 60, null, 65, null, 69, null, 67], bell: [81, null, 79, null, 77, null, 74, null] },
    { bass: 33, ch: [45, 52, 57, 62], pluck: [null, 62, null, 64, null, 62, null, 61], bell: [76, null, 74, null, 73, null, 69, null] },
    { bass: 33, ch: [45, 52, 57, 61], pluck: [null, 57, null, 61, null, 64, null, 67], bell: [73, null, 76, null, 81, null, null, null] },

    // --- MOVEMENT IV: THE STARVED GARDENER STIRS (Bars 24–31) ---
    { bass: 38, ch: [50, 57, 62, 65, 69], pluck: [74, 69, 65, 69, 76, 69, 65, 69], bell: [86, null, null, null, 81, null, 77, null] },
    { bass: 34, ch: [46, 53, 58, 62, 65], pluck: [74, 70, 65, 70, 77, 70, 65, 70], bell: [82, null, null, null, 77, null, 74, null] },
    { bass: 31, ch: [43, 50, 55, 58, 62], pluck: [74, 70, 67, 70, 79, 70, 67, 70], bell: [86, null, 82, null, 79, null, 74, null] },
    { bass: 33, ch: [45, 52, 57, 61, 64], pluck: [76, 73, 69, 73, 81, 73, 69, 64], bell: [85, null, null, null, 81, null, 76, null] },
    { bass: 38, ch: [50, 57, 62, 65, 69], pluck: [77, 74, 69, 65, 76, 72, 69, 64], bell: [89, null, 86, null, 84, null, 81, null] },
    { bass: 34, ch: [46, 53, 58, 62],     pluck: [74, 70, 65, 62, 72, 69, 65, 62], bell: [82, null, 77, null, 74, null, null, null] },
    { bass: 33, ch: [45, 52, 57, 62],     pluck: [69, null, 65, null, 64, null, 62, null], bell: [81, null, null, null, 76, null, 74, null] },
    { bass: 33, ch: [45, 52, 57, 61],     pluck: [61, null, null, 64, null, null, 61, null], bell: [73, null, null, null, null, null, 69, null] }
  ];

  function scheduleStep(idx, time) {
    const bar = Math.floor(idx / 8) % PROGRESSION.length;
    const beat = idx % 8;
    const movement = Math.floor(bar / 8); // 0, 1, 2, 3
    const row = PROGRESSION[bar];
    const barDur = STEP_SEC * 8;

    // Bar downbeat: deep cello bass & soft organ chord
    if (beat === 0) {
      const bright = movement === 0 ? 520 : (movement === 1 ? 340 : (movement === 2 ? 440 : 620));
      const padAmp = movement === 3 ? 0.145 : (movement === 1 ? 0.11 : 0.125);
      playPad(row.bass, time, barDur * 0.98, padAmp * 1.15, bright * 0.85);
      row.ch.forEach((n, ci) => {
        if (movement === 1 && ci > 2) return;
        playPad(n, time + ci * 0.03, barDur * 0.95, padAmp / (row.ch.length * 0.65), bright);
      });
    }

    // Subterranean 4/4 pulse (gentle in Mvmt I/II, unmistakable 4/4 heartbeat in Mvmt III/IV)
    if (movement >= 2) {
      if (beat === 0 || beat === 4) playPulse(row.bass, time, movement === 3 ? 0.25 : 0.19);
      if (movement === 3 && (beat === 2 || beat === 6)) playPulse(row.bass + 7, time, 0.10);
    } else if (movement === 0 && beat === 0) {
      playPulse(row.bass, time, 0.12);
    }

    // Royal Harpsichord / Lute voice
    const pNote = row.pluck[beat];
    if (pNote !== null && pNote !== undefined) {
      const pAmp = movement === 1 ? 0.075 : (movement === 3 ? 0.11 : 0.105);
      playPluck(pNote, time, movement === 1 ? 1.15 : 0.72, pAmp);
    }

    // Singing Stone Celesta / Vault Bell voice
    const bNote = row.bell[beat];
    if (bNote !== null && bNote !== undefined) {
      const bAmp = movement === 0 ? 0.065 : (movement === 2 ? 0.115 : 0.125);
      playBell(bNote, time, 2.6, bAmp);
    }
  }

  function scheduler() {
    if (!playing || !ctx) return;
    while (nextStepTime < ctx.currentTime + 0.22) {
      scheduleStep(stepIdx, nextStepTime);
      stepIdx = (stepIdx + 1) % TOTAL_STEPS;
      nextStepTime += STEP_SEC;
    }
  }

  let inCourt = false;

  function isOpeningScreenActive() {
    const onTitle = document.getElementById('screen-title')?.classList.contains('active');
    const onCreate = document.getElementById('screen-create')?.classList.contains('active');
    return !!(onTitle || onCreate);
  }

  function shouldPlayHere() {
    const onTitle = document.getElementById('screen-title')?.classList.contains('active');
    const onCreate = document.getElementById('screen-create')?.classList.contains('active');
    return !!(onTitle || (onCreate && !inCourt));
  }

  function syncOpeningCornerVisibility() {
    const corner = document.getElementById('opening-settings-corner');
    if (corner) corner.style.display = isOpeningScreenActive() ? 'inline-flex' : 'none';
  }

  function updateHintUi() {
    const hint = document.getElementById('title-audio-hint');
    if (!hint) return;
    const onTitle = document.getElementById('screen-title')?.classList.contains('active');
    const show = onTitle && !muted && pendingUnlock && (!ctx || ctx.state !== 'running');
    hint.classList.toggle('visible', show);
  }

  function start() {
    if (!shouldPlayHere()) return;
    const c = ensureCtx();
    if (!c) return;
    if (c.state === 'suspended') {
      c.resume().then(() => {
        pendingUnlock = false;
        if (shouldPlayHere()) beginLoop();
        updateHintUi();
      }).catch(() => {
        pendingUnlock = true;
        updateHintUi();
      });
      if (c.state === 'suspended') {
        pendingUnlock = true;
        updateHintUi();
        return;
      }
    }
    pendingUnlock = false;
    beginLoop();
    updateHintUi();
  }

  function beginLoop() {
    if (!ctx || ctx.state !== 'running') return;
    if (!playing) {
      playing = true;
      nextStepTime = ctx.currentTime + 0.08;
      if (timer) clearInterval(timer);
      timer = setInterval(scheduler, 65);
    }
    applyGain(0.65);
  }

  function stop() {
    playing = false;
    if (timer) { clearInterval(timer); timer = null; }
    applyGain(0.35);
    updateHintUi();
  }

  function onCreationView() {
    inCourt = false;
    syncOpeningCornerVisibility();
    if (!muted && !playing) start();
  }

  function setMuted(isMuted) {
    muted = !!isMuted;
    applyGain(0.2);
    if (!muted && shouldPlayHere() && !playing) start();
    syncSettingsUI();
    updateHintUi();
  }

  function setVolume(v) {
    const nv = Math.max(0, Math.min(1, Number(v)));
    if (!Number.isNaN(nv)) volume = nv;
    applyGain(0.12);
    syncSettingsUI();
  }

  function readGameMusicMuted() {
    const gmBtn = document.getElementById('btn-music-toggle');
    if (typeof AudioEngine !== 'undefined' && typeof AudioEngine.musicMuted === 'boolean') return AudioEngine.musicMuted;
    return !!(gmBtn && (gmBtn.textContent.includes('🔇') || gmBtn.classList.contains('muted')));
  }

  function syncSettingsUI() {
    const tmBtn = document.getElementById('btn-title-music');
    const tsBtn = document.getElementById('btn-title-sfx');
    const tvEl = document.getElementById('title-vol-slider');
    const gmBtn = document.getElementById('btn-music-toggle');
    const gsBtn = document.getElementById('btn-sfx-toggle');
    if (tmBtn) {
      tmBtn.textContent = muted ? '🔇 Music: Off' : '🎵 Music: On';
      tmBtn.classList.toggle('btn-moss', !muted);
    }
    if (tsBtn && gsBtn) {
      const sfxMuted = gsBtn.textContent.includes('🔇') || gsBtn.classList.contains('muted');
      tsBtn.textContent = sfxMuted ? '🔇 SFX: Off' : '🔊 SFX: On';
      tsBtn.classList.toggle('btn-moss', !sfxMuted);
    }
    if (tvEl && Math.abs(Number(tvEl.value) - volume) > 0.01) {
      tvEl.value = String(volume);
    }
    if (gmBtn && !gmBtn.dataset._tmInit) {
      gmBtn.dataset._tmInit = '1';
      gmBtn.addEventListener('click', () => {
        setTimeout(() => {
          const gMuted = readGameMusicMuted();
          if (gMuted !== muted) setMuted(gMuted);
        }, 25);
      });
    }
  }

  function init() {
    const gVol = document.getElementById('vol-slider');
    if (gVol) {
      volume = Number(gVol.value) || 0.55;
      gVol.addEventListener('input', () => setVolume(gVol.value));
    }

    // Wrap AudioEngine.startMusic so TitleMusic fades out cleanly when Court / Explore / Battle starts
    if (typeof AudioEngine !== 'undefined' && typeof AudioEngine.startMusic === 'function' && !AudioEngine._tmWrapped) {
      const origStart = AudioEngine.startMusic.bind(AudioEngine);
      AudioEngine.startMusic = function(track) {
        if (track === 'court') { inCourt = true; stop(); }
        else if (track && track !== 'title') { inCourt = false; stop(); }
        return origStart(track);
      };
      AudioEngine._tmWrapped = true;
    }

    // Observe all 3 screens so TitleMusic continues seamlessly from Title -> Creation -> Backstories,
    // stops cleanly in Game, and keeps the top-right Settings button visible across all opening screens!
    const handleScreenChange = () => {
      const onTitle = document.getElementById('screen-title')?.classList.contains('active');
      const onGame = document.getElementById('screen-game')?.classList.contains('active');
      if (onTitle) {
        inCourt = false;
        if (!playing && !muted) start();
      } else if (onGame) {
        inCourt = false;
        stop();
        closeAllSettingsPopovers();
      }
      syncOpeningCornerVisibility();
      updateHintUi();
    };

    if (typeof MutationObserver !== 'undefined') {
      ['screen-title', 'screen-create', 'screen-game'].forEach(sid => {
        const el = document.getElementById(sid);
        if (!el) return;
        const obs = new MutationObserver(handleScreenChange);
        obs.observe(el, { attributes: true, attributeFilter: ['class'] });
      });
    }

    const unlockOnce = () => {
      if (shouldPlayHere() && !muted && (!ctx || ctx.state !== 'running' || !playing)) {
        start();
      }
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });

    const tmBtn = document.getElementById('btn-title-music');
    if (tmBtn) {
      tmBtn.addEventListener('click', () => {
        const nextMuted = !muted;
        setMuted(nextMuted);
        const gmBtn = document.getElementById('btn-music-toggle');
        if (gmBtn && readGameMusicMuted() !== nextMuted) gmBtn.click();
      });
    }
    const tsBtn = document.getElementById('btn-title-sfx');
    if (tsBtn) {
      tsBtn.addEventListener('click', () => {
        const gsBtn = document.getElementById('btn-sfx-toggle');
        if (gsBtn) gsBtn.click();
        setTimeout(syncSettingsUI, 25);
      });
    }
    const tvEl = document.getElementById('title-vol-slider');
    if (tvEl) {
      tvEl.addEventListener('input', () => {
        setVolume(tvEl.value);
        if (gVol) {
          gVol.value = tvEl.value;
          gVol.dispatchEvent(new Event('input', { bubbles: true }));
        }
      });
    }

    syncOpeningCornerVisibility();
    syncSettingsUI();
    if (shouldPlayHere()) start();
  }

  return { init, start, stop, onCreationView, setMuted, setVolume, isPlaying: () => playing };
})();

function closeAllSettingsPopovers() {
  document.querySelectorAll('.settings-popover.open').forEach(p => p.classList.remove('open'));
}

window.toggleSettingsPopover = (popId, ev) => {
  if (ev) ev.stopPropagation();
  const el = document.getElementById(popId);
  if (!el) return;
  const willOpen = !el.classList.contains('open');
  closeAllSettingsPopovers();
  if (willOpen) el.classList.add('open');
  if (typeof AudioEngine !== 'undefined' && AudioEngine.sfx?.click) AudioEngine.sfx.click();
};

document.addEventListener('click', (e) => {
  if (!e.target.closest('.settings-wrap')) closeAllSettingsPopovers();
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => TitleMusic.init());
} else {
  TitleMusic.init();
}
