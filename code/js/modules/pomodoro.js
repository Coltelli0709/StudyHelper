/**
 * Pomodoro Module — 番茄钟
 *
 * Lifecycle:
 *   init()    → bind events, restore stats
 *   render()  → animate fish tank
 *   destroy() → clean up interval
 *
 * Features:
 *   - 25 min focus / 5 min break countdown
 *   - Persist focus stats across sessions
 *   - Fish tank: 1 fish per hour of focus
 *   - Fish swim with GSAP animation
 */
const PomodoroModule = (() => {
  const store = Store.namespace('pomodoro');

  /* ---- DOM refs ---- */
  let els = {};
  let _interval = null;

  /* ---- State ---- */
  const FOCUS_TIME = 25 * 60;   /* seconds */
  const BREAK_TIME = 5 * 60;

  let _state = {
    mode: 'focus',          /* 'focus' | 'break' */
    timeLeft: FOCUS_TIME,
    isRunning: false,
    totalFocusMinutes: 0,   /* persisted */
    totalSessions: 0,       /* persisted */
  };

  /* ====== Persistence ====== */
  function loadStats() {
    _state.totalFocusMinutes = store.get('totalFocusMinutes', 0);
    _state.totalSessions = store.get('totalSessions', 0);
  }

  function saveStats() {
    store.set('totalFocusMinutes', _state.totalFocusMinutes);
    store.set('totalSessions', _state.totalSessions);
  }

  /* ====== Fish tank ====== */
  const FISH_TYPES = [
    { color: '#3b82f6', emoji: '🐟' },
    { color: '#22c55e', emoji: '🐠' },
    { color: '#f59e0b', emoji: '🐡' },
    { color: '#ec4899', emoji: '🐬' },
    { color: '#8b5cf6', emoji: '🐳' },
  ];

  /** Always show 2 demo fish + earned fish from focus time. */
  const DEMO_FISH_COUNT = 2;

  function renderFish() {
    const tank = els.fishTank;
    const earned = Math.floor(_state.totalFocusMinutes / 60);
    const total = DEMO_FISH_COUNT + earned;

    /* Show empty state only when no fish at all (shouldn't happen now) */
    const emptyEl = tank.querySelector('.tank-empty');
    if (emptyEl) {
      emptyEl.style.display = total === 0 ? 'block' : 'none';
    }

    /* Clear old fish */
    tank.querySelectorAll('.fish').forEach((f) => f.remove());

    for (let i = 0; i < Math.min(total, 30); i++) {
      const fish = document.createElement('div');
      fish.className = 'fish';
      fish._dir = Math.random() > 0.5 ? 1 : -1;
      /* First 2 are demo fish (half opaque), rest are earned */
      if (i < DEMO_FISH_COUNT) {
        fish.innerHTML = '🐟';
        fish.style.opacity = '0.5';
        fish.title = '展示鱼';
      } else {
        fish.innerHTML = FISH_TYPES[(i - DEMO_FISH_COUNT) % FISH_TYPES.length].emoji;
        fish.title = `第 ${i - DEMO_FISH_COUNT + 1} 小时专注`;
      }
      fish.style.fontSize = `${20 + Math.random() * 12}px`;
      fish.style.left = `${5 + Math.random() * 75}%`;
      fish.style.top = `${15 + Math.random() * 65}%`;
      fish.style.transform = fish._dir === -1 ? 'scaleX(-1)' : '';
      tank.appendChild(fish);

      GsapAnim.fishSwim(fish);
    }

    /* Update count display */
    const countEl = document.getElementById('fishCount');
    if (countEl) countEl.textContent = `(${earned} 条)`;
  }

  /* ====== UI update ====== */
  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function updateDisplay() {
    els.timerEl.textContent = formatTime(_state.timeLeft);
    els.modeEl.textContent = _state.mode === 'focus' ? '专注时间' : '休息时间';
    els.modeEl.style.color = _state.mode === 'focus' ? 'var(--blue-500)' : 'var(--green-500)';

    els.todayFocusEl.textContent = _state.totalFocusMinutes;
    els.totalSessionsEl.textContent = _state.totalSessions;

    els.startBtn.disabled = _state.isRunning;
    els.pauseBtn.disabled = !_state.isRunning;
  }

  /* ====== Timer logic ====== */
  function tick() {
    _state.timeLeft -= 1;

    if (_state.timeLeft <= 0) {
      /* Session complete */
      clearInterval(_interval);
      _interval = null;
      _state.isRunning = false;

      if (_state.mode === 'focus') {
        _state.totalFocusMinutes += 25;
        _state.totalSessions += 1;
        saveStats();
        renderFish();

        /* Notify history module */
        document.dispatchEvent(new CustomEvent('ai-pomodoro-complete', {
          detail: { totalSessions: _state.totalSessions, totalMinutes: _state.totalFocusMinutes },
        }));

        /* Switch to break */
        _state.mode = 'break';
        _state.timeLeft = BREAK_TIME;
        updateDisplay();

        /* Animate mode switch */
        GsapAnim.fadeIn(els.timerEl, 0);
        GsapAnim.fadeIn(els.pomodoroCard.querySelector('.pomodoro-stats'), 0.1);
      } else {
        /* Switch back to focus */
        _state.mode = 'focus';
        _state.timeLeft = FOCUS_TIME;
        updateDisplay();
      }

      /* Notify */
      try {
        if (Notification.permission === 'granted') {
          new Notification('番茄钟', {
            body: _state.mode === 'focus' ? '休息结束，开始新的专注！' : '专注完成，该休息一下了！',
          });
        }
      } catch (_) { /* ignore */ }

      return;
    }

    updateDisplay();
  }

  function startTimer() {
    if (_state.isRunning) return;
    _state.isRunning = true;

    /* Request notification permission */
    try {
      if (Notification.permission === 'default') Notification.requestPermission();
    } catch (_) { /* ignore */ }

    _interval = setInterval(tick, 1000);
    updateDisplay();
  }

  function pauseTimer() {
    if (!_state.isRunning) return;
    _state.isRunning = false;
    if (_interval) {
      clearInterval(_interval);
      _interval = null;
    }
    updateDisplay();
  }

  function resetTimer() {
    pauseTimer();
    _state.mode = 'focus';
    _state.timeLeft = FOCUS_TIME;
    updateDisplay();
  }

  /* ====== Init ====== */
  function init() {
    els = {
      timerEl: document.getElementById('pomodoroTimer'),
      modeEl: document.getElementById('pomodoroMode'),
      startBtn: document.getElementById('btnPomodoroStart'),
      pauseBtn: document.getElementById('btnPomodoroPause'),
      resetBtn: document.getElementById('btnPomodoroReset'),
      todayFocusEl: document.getElementById('todayFocus'),
      totalSessionsEl: document.getElementById('totalSessions'),
      fishTank: document.getElementById('fishTank'),
      pomodoroCard: document.querySelector('.pomodoro-card'),
    };

    loadStats();
    _state.mode = 'focus';
    _state.timeLeft = FOCUS_TIME;
    updateDisplay();

    els.startBtn.addEventListener('click', startTimer);
    els.pauseBtn.addEventListener('click', pauseTimer);
    els.resetBtn.addEventListener('click', resetTimer);
  }

  function render() {
    renderFish();
    updateDisplay();
    GsapAnim.fadeIn(els.pomodoroCard, 0);
    GsapAnim.fadeIn(document.querySelector('.fish-tank-card'), 0.1);
  }

  function destroy() {
    if (_interval) {
      clearInterval(_interval);
      _interval = null;
    }
    _state.isRunning = false;
  }

  return { init, render, destroy };
})();
