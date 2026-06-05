/* ===========================
   SCT_WD_2 — Stopwatch App
   =========================== */

// ── State ──────────────────────────────────────────────
let startTime      = 0;       // timestamp when last started
let elapsedMs      = 0;       // total ms accumulated before last pause
let timerInterval  = null;    // setInterval handle
let isRunning      = false;
let laps           = [];      // array of { total, split } in ms

// ── DOM References ──────────────────────────────────────
const timeDisplay    = document.getElementById('timeDisplay');
const statusLabel    = document.getElementById('statusLabel');
const startStopBtn   = document.getElementById('startStopBtn');
const btnLabel       = document.getElementById('btnLabel');
const resetBtn       = document.getElementById('resetBtn');
const lapBtn         = document.getElementById('lapBtn');
const lapsList       = document.getElementById('lapsList');
const lapCount       = document.getElementById('lapCount');
const ringProgress   = document.getElementById('ringProgress');
const iconPlay       = startStopBtn.querySelector('.icon-play');
const iconPause      = startStopBtn.querySelector('.icon-pause');

// Ring circumference (r=130 → 2πr ≈ 816.81)
const CIRCUMFERENCE = 2 * Math.PI * 130;

// ── Helpers ─────────────────────────────────────────────

/**
 * Format milliseconds → "MM:SS.mmm"
 */
function formatTime(ms) {
  const totalSec = Math.floor(ms / 1000);
  const minutes  = Math.floor(totalSec / 60);
  const seconds  = totalSec % 60;
  const millis   = ms % 1000;

  const mm  = String(minutes).padStart(2, '0');
  const ss  = String(seconds).padStart(2, '0');
  const mmm = String(millis).padStart(3, '0');
  return { mm, ss, mmm };
}

/**
 * Update the main clock display and ring animation.
 */
function updateDisplay(ms) {
  const { mm, ss, mmm } = formatTime(ms);
  timeDisplay.innerHTML = `${mm}:${ss}<span class="time-ms">.${mmm}</span>`;

  // Rotate the ring every 60 seconds
  const secondsFraction = (ms % 60000) / 60000;
  const offset = CIRCUMFERENCE - secondsFraction * CIRCUMFERENCE;
  ringProgress.style.strokeDashoffset = offset;
}

/**
 * Get current elapsed ms (running or stopped).
 */
function getCurrentMs() {
  return isRunning ? elapsedMs + (Date.now() - startTime) : elapsedMs;
}

// ── Core Actions ─────────────────────────────────────────

function start() {
  startTime    = Date.now();
  isRunning    = true;

  timerInterval = setInterval(() => {
    updateDisplay(getCurrentMs());
  }, 10);

  // UI updates
  btnLabel.textContent = 'PAUSE';
  iconPlay.classList.add('hidden');
  iconPause.classList.remove('hidden');
  startStopBtn.classList.add('paused');
  statusLabel.textContent = 'RUNNING';
  statusLabel.className   = 'time-label running';
  ringProgress.classList.add('running');
  lapBtn.disabled         = false;
}

function pause() {
  elapsedMs += Date.now() - startTime;
  clearInterval(timerInterval);
  isRunning = false;

  btnLabel.textContent = 'START';
  iconPlay.classList.remove('hidden');
  iconPause.classList.add('hidden');
  startStopBtn.classList.remove('paused');
  statusLabel.textContent = 'PAUSED';
  statusLabel.className   = 'time-label paused';
  ringProgress.classList.remove('running');
}

function reset() {
  clearInterval(timerInterval);
  isRunning  = false;
  elapsedMs  = 0;
  startTime  = 0;
  laps       = [];

  updateDisplay(0);
  btnLabel.textContent = 'START';
  iconPlay.classList.remove('hidden');
  iconPause.classList.add('hidden');
  startStopBtn.classList.remove('paused');
  statusLabel.textContent = 'READY';
  statusLabel.className   = 'time-label';
  ringProgress.classList.remove('running');
  ringProgress.style.strokeDashoffset = CIRCUMFERENCE;
  lapBtn.disabled = true;
  renderLaps();
}

function recordLap() {
  const total = getCurrentMs();
  const prev  = laps.length > 0 ? laps[laps.length - 1].total : 0;
  const split = total - prev;
  laps.push({ total, split });
  renderLaps();
}

// ── Lap Rendering ─────────────────────────────────────────

function renderLaps() {
  lapCount.textContent = `${laps.length} lap${laps.length !== 1 ? 's' : ''}`;

  if (laps.length === 0) {
    lapsList.innerHTML = '<div class="no-laps">No laps recorded yet</div>';
    return;
  }

  // Find best and worst split
  const splits   = laps.map(l => l.split);
  const bestMs   = Math.min(...splits);
  const worstMs  = Math.max(...splits);

  // Render newest lap first
  lapsList.innerHTML = [...laps].reverse().map((lap, revIdx) => {
    const idx      = laps.length - revIdx;           // lap number (1-based)
    const isBest   = lap.split === bestMs  && laps.length > 1;
    const isWorst  = lap.split === worstMs && laps.length > 1;
    const rowClass = isBest ? 'lap-row best' : isWorst ? 'lap-row worst' : 'lap-row';
    const badge    = isBest
      ? '<span class="lap-badge">BEST</span>'
      : isWorst
      ? '<span class="lap-badge">SLOW</span>'
      : '';

    const { mm: tm, ss: ts, mmm: tms } = formatTime(lap.total);
    const { mm: sm, ss: ss2, mmm: sms } = formatTime(lap.split);

    return `
      <div class="${rowClass}">
        <span class="lap-num">LAP ${String(idx).padStart(2,'0')}</span>
        <span class="lap-time">${tm}:${ts}.${tms}</span>
        ${badge}
        <span class="lap-delta">+${sm}:${ss2}.${sms}</span>
      </div>`;
  }).join('');
}

// ── Event Listeners ──────────────────────────────────────

startStopBtn.addEventListener('click', () => {
  isRunning ? pause() : start();
});

resetBtn.addEventListener('click', reset);

lapBtn.addEventListener('click', () => {
  if (isRunning) recordLap();
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  switch (e.code) {
    case 'Space':
      e.preventDefault();
      isRunning ? pause() : start();
      break;
    case 'KeyL':
      if (isRunning) recordLap();
      break;
    case 'KeyR':
      reset();
      break;
  }
});

// ── Init ─────────────────────────────────────────────────
updateDisplay(0);
renderLaps();