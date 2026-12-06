import { SHOTS, TOTAL_DURATION, getShotAtTime } from './data/shots.js';
import { createWorld } from './scene/world.js';
import { createHudRenderer } from './hud/hudRenderer.js';

async function init() {
  const appEl = document.getElementById('app');
  const canvas = document.getElementById('webgl-canvas');
  const stageEl = document.getElementById('hud-stage');
  const indexEl = document.getElementById('hud-shot-index');
  const topicEl = document.getElementById('hud-shot-topic');
  const progressEl = document.getElementById('global-progress-fill');

  const audioFull = document.getElementById('audio-full');
  const audioSfx = document.getElementById('audio-sfx');
  const unlockBanner = document.getElementById('sound-unlock-banner');

  const btnPlay = document.getElementById('btn-play');
  const playIcon = document.getElementById('play-icon');
  const playLabel = document.getElementById('play-label');
  const timeCurrent = document.getElementById('time-current');
  const scrubber = document.getElementById('timeline-scrubber');
  const btnAudioMode = document.getElementById('btn-audio-mode');
  const btnSpeed = document.getElementById('btn-speed');
  const btnClean = document.getElementById('btn-clean');
  const btnRestoreUi = document.getElementById('btn-restore-ui');
  const shotPillsEl = document.getElementById('shot-pills');

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = reducedMotionQuery.matches;
  reducedMotionQuery.addEventListener('change', (e) => {
    reducedMotion = e.matches;
  });

  const pillButtons = [];
  SHOTS.forEach((s) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'shot-pill';
    btn.innerHTML = `<strong>${s.shortTitle}</strong>`;
    btn.addEventListener('click', () => {
      audioUnlocked = true;
      seek(s.start + 0.12);
    });
    shotPillsEl.appendChild(btn);
    pillButtons.push({ id: s.id, el: btn });
  });

  const world = await createWorld(canvas);
  const hud = createHudRenderer({ stageEl, indexEl, topicEl, progressEl });

  let currentTime = 0;
  let paused = false;
  let audioUnlocked = false;
  // 'full' = 120BPM BGM + SFX, 'sfx' = SFX only, 'mute' = muted
  let audioMode = 'full';
  let speed = 1.0;
  let cleanMode = false;
  let lastNow = performance.now();

  function getActiveAudioEl() {
    if (audioMode === 'full') return audioFull;
    if (audioMode === 'sfx') return audioSfx;
    return null;
  }

  function updateAudioUi() {
    const blockedByBrowser = !audioUnlocked && audioMode !== 'mute' && !paused;
    if (unlockBanner) {
      unlockBanner.hidden = !blockedByBrowser;
    }

    if (audioMode === 'mute') {
      btnAudioMode.textContent = '🔇 已静音';
      btnAudioMode.classList.remove('primary');
    } else if (blockedByBrowser) {
      btnAudioMode.textContent = '🔈 点此开启声音';
      btnAudioMode.classList.add('primary');
    } else if (audioMode === 'full') {
      btnAudioMode.textContent = '🔊 配乐+音效';
      btnAudioMode.classList.add('primary');
    } else {
      btnAudioMode.textContent = '🔉 仅卡点音效';
      btnAudioMode.classList.add('primary');
    }
  }

  function syncAudioPlayback(forceSeek = false) {
    const active = getActiveAudioEl();
    const inactive = active === audioFull ? audioSfx : audioFull;
    if (inactive && !inactive.paused) inactive.pause();
    if (audioMode === 'mute' || !active) {
      audioFull.pause();
      audioSfx.pause();
      updateAudioUi();
      return;
    }

    active.playbackRate = speed;
    if (forceSeek || Math.abs(active.currentTime - currentTime) > 0.08) {
      try {
        active.currentTime = Math.min(TOTAL_DURATION - 0.02, Math.max(0, currentTime));
      } catch (_) {
        // Ignore before metadata ready
      }
    }

    if (paused) {
      if (!active.paused) active.pause();
      updateAudioUi();
    } else if (active.paused) {
      active
        .play()
        .then(() => {
          audioUnlocked = true;
          updateAudioUi();
        })
        .catch(() => {
          audioUnlocked = false;
          updateAudioUi();
        });
    } else {
      audioUnlocked = true;
      updateAudioUi();
    }
  }

  function unlockFromUserGesture(restartIfBanner = false) {
    if (audioUnlocked) return;
    audioUnlocked = true;
    if (restartIfBanner && currentTime > 1.5 && currentTime < 8.0) {
      currentTime = 0;
    }
    syncAudioPlayback(true);
  }

  if (unlockBanner) {
    unlockBanner.addEventListener('click', (e) => {
      e.stopPropagation();
      audioUnlocked = true;
      paused = false;
      seek(0);
    });
  }
  window.addEventListener('pointerdown', () => unlockFromUserGesture(false), { passive: true });

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${s.toFixed(1).padStart(4, '0')}`;
  }

  function syncUiState(activeShotId) {
    playIcon.textContent = paused ? '▶' : '❚❚';
    playLabel.textContent = paused ? '播放' : '暂停';
    timeCurrent.textContent = formatTime(currentTime);
    scrubber.value = currentTime.toFixed(2);
    pillButtons.forEach(({ id, el }) => {
      el.classList.toggle('active', id === activeShotId);
    });
    updateAudioUi();
  }

  function renderFrame(t) {
    currentTime = Math.max(0, Math.min(TOTAL_DURATION, t));
    const impact = world.update(currentTime, reducedMotion);
    const { shot } = hud.update(currentTime);
    if (impact && (Math.abs(impact.dx) > 0.0005 || Math.abs(impact.dy) > 0.0005)) {
      stageEl.style.transform = `translate3d(${(impact.dx * 38).toFixed(2)}px, ${(-impact.dy * 38).toFixed(2)}px, 0)`;
    } else {
      stageEl.style.transform = '';
    }
    syncUiState(shot.id);
  }

  function seek(t) {
    renderFrame(t);
    syncAudioPlayback(true);
  }

  function setPaused(next) {
    paused = Boolean(next);
    lastNow = performance.now();
    const shot = getShotAtTime(currentTime);
    syncUiState(shot.id);
    syncAudioPlayback(true);
  }

  function setCleanMode(next) {
    cleanMode = Boolean(next);
    appEl.classList.toggle('clean-mode', cleanMode);
  }

  btnPlay.addEventListener('click', () => {
    audioUnlocked = true;
    if (currentTime >= TOTAL_DURATION - 0.05 && paused) {
      currentTime = 0;
    }
    setPaused(!paused);
  });

  btnAudioMode.addEventListener('click', () => {
    if (!audioUnlocked && audioMode !== 'mute') {
      audioUnlocked = true;
      syncAudioPlayback(true);
      return;
    }
    const order = ['full', 'sfx', 'mute'];
    audioMode = order[(order.indexOf(audioMode) + 1) % order.length];
    syncAudioPlayback(true);
  });

  scrubber.addEventListener('input', (e) => {
    audioUnlocked = true;
    setPaused(true);
    seek(parseFloat(e.target.value));
  });

  const SPEEDS = [1.0, 1.5, 0.5];
  btnSpeed.addEventListener('click', () => {
    audioUnlocked = true;
    const idx = SPEEDS.indexOf(speed);
    speed = SPEEDS[(idx + 1) % SPEEDS.length];
    btnSpeed.textContent = `${speed.toFixed(1)}×`;
    syncAudioPlayback(false);
  });

  btnClean.addEventListener('click', () => setCleanMode(!cleanMode));
  btnRestoreUi.addEventListener('click', () => setCleanMode(false));

  window.addEventListener('keydown', (e) => {
    audioUnlocked = true;
    if (e.code === 'Space') {
      e.preventDefault();
      btnPlay.click();
    } else if (e.key === 'h' || e.key === 'H') {
      setCleanMode(!cleanMode);
    } else if (e.key === 'm' || e.key === 'M') {
      btnAudioMode.click();
    } else if (e.key === 'ArrowRight') {
      setPaused(true);
      seek(currentTime + 0.5);
    } else if (e.key === 'ArrowLeft') {
      setPaused(true);
      seek(currentTime - 0.5);
    } else if (e.key >= '1' && e.key <= '9') {
      const targetShot = SHOTS[Number(e.key) - 1];
      if (targetShot) seek(targetShot.start + 0.12);
    }
  });

  window.addEventListener('resize', () => {
    world.resize();
    renderFrame(currentTime);
  });

  window.__seek = (t) => {
    setPaused(true);
    seek(Number(t));
  };
  window.__setPaused = setPaused;
  window.__setCleanMode = setCleanMode;

  renderFrame(0);
  syncAudioPlayback(true);

  function tick(now) {
    const dt = Math.min(0.1, (now - lastNow) / 1000);
    lastNow = now;
    if (!paused) {
      // Lock visual clock directly to active <audio> sample clock for 0.0ms drift!
      const activeAudio = getActiveAudioEl();
      let next;
      if (activeAudio && !activeAudio.paused && audioUnlocked) {
        next = activeAudio.currentTime;
      } else {
        next = currentTime + dt * speed;
      }
      if (next >= TOTAL_DURATION) {
        next = TOTAL_DURATION;
        setPaused(true);
      }
      renderFrame(next);
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

init().catch((err) => {
  console.error('Failed to initialize 9-act promo showcase:', err);
});
