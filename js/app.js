/* ============================================================================
   13. WIRING, MOBILE TAB HANDLERS & INIT
   ============================================================================ */
function switchScreen(n) {
  hideTT(); hideTouchInspector();
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('screen-' + n).classList.add('active');
  if (n === 'title') { AudioEngine.stopMusic(); document.getElementById('btn-continue').style.display = localStorage.getItem(SAVE_KEY) ? 'inline-flex' : 'none'; }
}
function openModal(title, tabs, body) {
  hideTT(); hideTouchInspector();
  document.getElementById('modal-title').textContent = title;
  const tb = document.getElementById('modal-tabs'); tb.innerHTML = '';
  tabs.forEach(t => { const b = document.createElement('button'); b.className = `btn btn-sm ${t.active?'btn-moss':''}`; b.textContent = t.label; b.onclick = () => { AudioEngine.sfx.click(); t.fn(); }; tb.appendChild(b); });
  document.getElementById('modal-body').innerHTML = body;
  document.getElementById('modal-backdrop').classList.add('active');
}
function closeModal() {
  document.getElementById('modal-backdrop').classList.remove('active');
  selectedGear = null;
  bagSlotFilter = null;
  hideTT();
  if (typeof refreshHeroVisuals === 'function') refreshHeroVisuals();
}

document.querySelectorAll('.diff-pill').forEach(p => {
  p.onclick = () => { AudioEngine.sfx.click(); document.querySelectorAll('.diff-pill').forEach(x => x.classList.remove('selected')); p.classList.add('selected'); selectedDiff = p.dataset.diff; };
});
document.querySelectorAll('.m-tab-btn').forEach(b => {
  b.onclick = () => { AudioEngine.sfx.click(); setMobileCombatTab(b.dataset.ctab); };
});

document.getElementById('btn-new-game').onclick = () => { AudioEngine.ensure(); AudioEngine.sfx.click(); draft.step = 'class'; showCreate(); };
document.getElementById('btn-continue').onclick = () => {
  AudioEngine.ensure();
  try { state = migrateState(JSON.parse(localStorage.getItem(SAVE_KEY))); switchScreen('game'); renderStageBg(); updateHUD(); AudioEngine.startMusic('explore'); presentPathways('Welcome back to The Moss-Choked Pipes.'); }
  catch { showToast('Save corrupted.'); }
};
document.getElementById('btn-title-import').onclick = () => openModal('SAVE JSON', [], `<textarea class="save-json" id="t-s">${localStorage.getItem(SAVE_KEY) || ''}</textarea><div style="display:flex; gap:8px; margin-top:8px;"><button class="btn btn-moss" onclick="loadSave('t-s')">Load JSON</button><button class="btn btn-gold" onclick="copySave('t-s')">Copy JSON</button></div>`);
document.getElementById('btn-title-ach').onclick = () => { const a = loadAch(); openModal('ACHIEVEMENTS', [], ACH_DEF.map(x => `<div class="panel-2" style="padding:7px 9px; margin-bottom:6px; border-color:${a.includes(x.id)?'var(--gold)':'var(--border)'};"><strong>${a.includes(x.id)?'🏆 ':'🔒 '}${x.name}</strong> — <span style="color:var(--muted);">${x.desc}</span></div>`).join('')); };

document.getElementById('btn-open-gear').onclick = () => { AudioEngine.sfx.click(); selectedGear = null; openGearDrawer(); };
document.getElementById('btn-combat-gear').onclick = () => { AudioEngine.sfx.click(); selectedGear = null; openGearDrawer(); };
document.getElementById('btn-open-journal').onclick = () => { AudioEngine.sfx.click(); openJournal('story'); };
document.getElementById('btn-end-turn').onclick = () => { AudioEngine.sfx.click(); endPlayerTurn(); };
document.getElementById('btn-close-modal').onclick = () => { AudioEngine.sfx.click(); closeModal(); };
document.getElementById('btn-music-toggle').onclick = e => e.target.textContent = AudioEngine.toggleMusic() ? '🎵' : '🔇';
document.getElementById('btn-sfx-toggle').onclick = e => e.target.textContent = AudioEngine.toggleSfx() ? '🔊' : '🔈';
document.getElementById('vol-slider').oninput = e => AudioEngine.setVol(parseFloat(e.target.value));

window.addEventListener('resize', () => {
  if (document.getElementById('screen-create').classList.contains('active') && document.querySelector('.create-grid')) {
    showCreate();
  }
});

window.addEventListener('error', e => {
  showToast(`⚠ Script Error: ${e.message}`);
});

window.onload = () => {
  document.getElementById('btn-continue').style.display = localStorage.getItem(SAVE_KEY) ? 'inline-flex' : 'none';
  requestAnimationFrame(fxLoop);
};

function isFullscreen() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement);
}
function updateFullscreenButtons() {
  const active = isFullscreen();
  const hudBtn = document.getElementById('btn-fs-toggle');
  if (hudBtn) hudBtn.textContent = active ? '⤢' : '⛶';
  const titleBtn = document.getElementById('btn-title-fs');
  if (titleBtn) titleBtn.textContent = active ? '⤢ Exit Fullscreen' : '⛶ Fullscreen';
}
function toggleFullscreen() {
  AudioEngine.sfx.click();
  const root = document.documentElement || document.body;
  if (!isFullscreen()) {
    const req = root.requestFullscreen || root.webkitRequestFullscreen || document.body?.requestFullscreen;
    if (req) {
      Promise.resolve(req.call(root)).catch(() => {
        showToast('Tip: Use Chrome menu (⋮) → Add to Home screen for permanent fullscreen!');
      });
    } else {
      showToast('Tip: Add to Home Screen from your browser menu to hide browser bars!');
    }
  } else {
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (exit) Promise.resolve(exit.call(document)).catch(() => {});
  }
}
document.addEventListener('fullscreenchange', updateFullscreenButtons);
document.addEventListener('webkitfullscreenchange', updateFullscreenButtons);
document.getElementById('btn-fs-toggle')?.addEventListener('click', toggleFullscreen);
document.getElementById('btn-title-fs')?.addEventListener('click', toggleFullscreen);
