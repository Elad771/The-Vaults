/* ============================================================================
   1. 32-BAR A-B-C-D EVOLVING WEB AUDIO SEQUENCER + SFX
   ============================================================================ */
const AudioEngine = (() => {
  let ctx = null, master = null, musicOn = true, sfxOn = true, vol = 0.55;
  let track = null, timer = null, step = 0;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) { ctx = new AC(); master = ctx.createGain(); master.gain.value = vol; master.connect(ctx.destination); }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }
  const freq = m => 440 * Math.pow(2, (m - 69) / 12);

  function tone(m, dur, type, v, slide = null, delay = 0, isMusic = false) {
    if ((isMusic && !musicOn) || (!isMusic && !sfxOn)) return;
    ensure(); if (!ctx || !master) return;
    const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq(m), t);
    if (slide !== null) o.frequency.exponentialRampToValueAtTime(freq(slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, v, delay = 0, isMusic = false) {
    if ((isMusic && !musicOn) || (!isMusic && !sfxOn)) return;
    ensure(); if (!ctx || !master) return;
    const t = ctx.currentTime + delay, len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource(); s.buffer = buf;
    const g = ctx.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(g); g.connect(master); s.start(t);
  }

  const TRACKS = {
    court: {
      ms: 360,
      chords: [
        [55,59,62],[55,59,62],[52,55,59],[50,54,57],[48,52,55],[50,54,57],[55,59,62],[50,54,57],
        [55,59,62],[52,55,59],[48,52,55],[50,54,57],[52,55,59],[48,52,55],[50,54,57],[55,59,62],
        [48,52,55],[48,52,55],[55,59,62],[55,59,62],[50,54,57],[50,54,57],[55,59,62],[50,54,57],
        [52,55,59],[48,52,55],[50,54,57],[55,59,62],[48,52,55],[50,54,57],[55,59,62],[55,59,62]
      ],
      melA: [71,0,74,0, 76,74,71,67, 69,0,71,0, 67,0,0,0],
      melB: [74,0,76,74, 72,71,69,67, 69,71,74,71, 67,0,0,0],
      melC: [72,0,76,0, 74,0,71,0, 74,72,71,69, 67,0,0,0],
      melD: [76,74,72,71, 69,71,74,71, 72,71,69,66, 67,0,0,0]
    },
    explore: {
      ms: 480,
      chords: [
        [50,53,57],[50,53,57],[46,50,53],[46,50,53],[43,46,50],[43,46,50],[45,49,52],[45,49,52],
        [53,57,60],[53,57,60],[48,52,55],[48,52,55],[43,46,50],[46,50,53],[50,53,57],[45,49,52],
        [46,50,53],[45,48,52],[43,46,50],[41,45,48],[46,50,53],[48,52,55],[50,53,57],[45,49,52],
        [51,55,58],[50,53,57],[43,46,50],[45,49,52],[46,50,53],[45,49,52],[50,53,57],[50,53,57]
      ],
      melA: [69,0,65,0, 67,0,65,62, 64,0,62,0, 61,0,0,0],
      melB: [74,0,72,69, 70,0,69,65, 67,0,64,0, 62,0,0,0],
      melC: [70,69,67,65, 67,0,69,0, 72,70,69,67, 69,0,0,0],
      melD: [75,0,74,70, 69,0,67,65, 64,67,65,64, 62,0,0,0]
    },
    battle: {
      ms: 215,
      chords: [
        [52,55,59],[52,55,59],[48,52,55],[50,54,57],[52,55,59],[47,51,54],[48,52,55],[47,51,54],
        [48,52,55],[48,52,55],[50,54,57],[50,54,57],[52,55,59],[55,59,62],[54,57,62],[47,51,54],
        [45,48,52],[45,48,52],[47,50,54],[47,50,54],[48,52,55],[50,54,57],[47,51,54],[47,51,54],
        [52,55,59],[55,59,62],[54,57,60],[47,51,54],[48,52,55],[50,54,57],[52,55,59],[47,51,54]
      ],
      melA: [64,67,71,67, 72,71,69,67, 66,69,71,66, 64,0,67,0],
      melB: [76,74,72,71, 69,71,72,69, 71,74,76,74, 71,0,0,0],
      melC: [69,72,76,72, 71,74,78,74, 72,71,69,67, 66,0,71,0],
      melD: [76,0,79,76, 74,72,71,69, 71,67,66,64, 66,71,75,0]
    }
  };

  function startMusic(name) {
    if (track === name && timer) return;
    stopMusic(); track = name; step = 0;
    const t = TRACKS[name]; if (!t) return;
    timer = setInterval(() => {
      if (!musicOn || !ctx || ctx.state !== 'running') return;
      const bar = Math.floor(step / 4) % 32, beat = step % 4, sec = Math.floor(bar / 8);
      const ch = t.chords[bar], melArr = [t.melA, t.melB, t.melC, t.melD][sec], mNote = melArr[step % 16];
      if (name === 'battle') {
        tone(ch[0] + (sec === 2 && beat % 2 === 1 ? 0 : -12), 0.16, 'sawtooth', 0.04, null, 0, true);
        if (beat === 0) noise(0.05, 0.03, 0, true);
        if (beat === 2) noise(0.03, 0.02, 0, true);
        if (bar % 8 === 7 && beat >= 2) noise(0.04, 0.038, 0, true);
        if (mNote) tone(mNote, 0.19, sec === 3 ? 'sawtooth' : 'square', 0.025, null, 0, true);
      } else {
        if (beat === 0) { tone(ch[0] - 12, 1.5, 'sine', 0.075, null, 0, true); ch.forEach(n => tone(n, 1.2, 'triangle', 0.02, null, 0, true)); }
        if (beat !== 2 || sec >= 2) tone(ch[(beat + bar) % 3] + 12, 0.32, 'triangle', 0.025, null, 0, true);
        if (mNote) tone(mNote, 0.5, sec === 2 ? 'triangle' : 'sine', 0.034, null, 0, true);
      }
      step = (step + 1) % 128;
    }, t.ms);
  }
  function stopMusic() { if (timer) clearInterval(timer); timer = null; track = null; }

  const sfx = {
    click: () => tone(72, 0.05, 'triangle', 0.06, 76),
    equip: () => { tone(64, 0.07, 'triangle', 0.07, 71); tone(76, 0.09, 'sine', 0.06, null, 0.05); },
    card: () => noise(0.05, 0.05),
    dice: () => { tone(74, 0.04, 'square', 0.04); tone(79, 0.05, 'square', 0.04, null, 0.05); },
    slash: () => { noise(0.11, 0.1); tone(66, 0.12, 'sawtooth', 0.07, 42); },
    thud: () => { noise(0.16, 0.14); tone(44, 0.2, 'sawtooth', 0.12, 28); },
    gun: () => { noise(0.22, 0.16); tone(54, 0.16, 'sawtooth', 0.11, 26); },
    chime: () => { tone(76, 0.2, 'sine', 0.08); tone(83, 0.26, 'triangle', 0.07, null, 0.08); },
    moss: () => { tone(58, 0.1, 'sine', 0.07, 65); noise(0.07, 0.04, 0.04); },
    drain: () => { tone(68, 0.22, 'sawtooth', 0.06, 50); tone(62, 0.2, 'triangle', 0.05, 45, 0.06); },
    whoosh: () => { noise(0.5, 0.09); tone(60, 0.55, 'sine', 0.08, 30); },
    lead: () => [64, 69, 73, 76].forEach((m, i) => tone(m, 0.28, 'sine', 0.08, null, i * 0.08)),
    victory: () => [69, 73, 76, 81].forEach((m, i) => tone(m, 0.22, 'triangle', 0.08, null, i * 0.09)),
    frog: () => {
      tone(42, 0.14, 'sawtooth', 0.09, 54, 0);
      tone(46, 0.18, 'square', 0.06, 38, 0.12);
      tone(44, 0.16, 'sawtooth', 0.08, 56, 0.28);
      noise(0.06, 0.03, 0.04);
      noise(0.06, 0.03, 0.30);
    },
    coin: () => { tone(84, 0.07, 'sine', 0.07, 88); tone(91, 0.12, 'triangle', 0.07, null, 0.06); },
    shatter: () => {
      noise(0.14, 0.11);
      tone(86, 0.09, 'triangle', 0.09, 64, 0);
      tone(79, 0.14, 'sawtooth', 0.07, 48, 0.04);
      tone(92, 0.08, 'sine', 0.06, 74, 0.06);
    },
    dodge: () => { noise(0.08, 0.05); tone(70, 0.1, 'sine', 0.05, 84); },
    block: () => { tone(56, 0.07, 'triangle', 0.09, 48); tone(74, 0.09, 'square', 0.04, 68, 0.02); },
    trapSnap: () => { noise(0.16, 0.16); tone(38, 0.22, 'sawtooth', 0.14, 24); tone(78, 0.07, 'square', 0.08, 42, 0.03); },
    steam: () => { noise(0.38, 0.13); tone(58, 0.32, 'triangle', 0.05, 44); },
    disarm: () => { tone(68, 0.06, 'triangle', 0.07, 74); tone(80, 0.1, 'sine', 0.07, 86, 0.06); }
  };

  return {
    ensure, startMusic, stopMusic, sfx,
    toggleMusic: () => { musicOn = !musicOn; if (musicOn) ensure(); return musicOn; },
    toggleSfx: () => { sfxOn = !sfxOn; if (sfxOn) ensure(); return sfxOn; },
    setVol: v => { vol = v; if (master) master.gain.value = v; }
  };
})();

