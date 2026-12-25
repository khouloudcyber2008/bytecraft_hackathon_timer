/* ============================================================================
   BYTECRAFT HACKATHON — Countdown & Matrix Rain Script
   Pure Vanilla JavaScript (ES6+) • Zero Libraries • Beginner-Friendly
   ============================================================================ */

/* ----------------------------------------------------------------------------
   1. CONFIGURATION — EDIT THESE VALUES TO CUSTOMIZE YOUR EVENT
   ---------------------------------------------------------------------------- */
const CONFIG = {
  // Organizer & Title text displayed in the hero
  organizerName: 'BYTECRAFT',
  eventTitle: 'HACKATHON',
  eventMeta: '31/01/2027 • 4:00 PM | Library 1st Floor',

  // Event start date/time in ISO format (Algeria / CET is UTC+01:00)
  targetDateISO: '2027-01-31T16:00:00+01:00',

  // Registration form URL — REPLACE this placeholder with your real Google Form!
  registrationUrl: 'https://forms.gle/REPLACE_WITH_YOUR_FORM',

  // Official ByteCraft Instagram URL
  instagramUrl: 'https://www.instagram.com/bytecraft.club/',

  // CTA button labels
  ctaDefaultLabel: 'PARTICIPATE →',
  ctaZeroHourLabel: '> VIEW_SCHEDULE',

  // Default theme on very first visit ('dark' or 'light')
  defaultTheme: 'dark',

  // Zero-hour glitch duration in milliseconds
  glitchDurationMs: 1800,

  // LocalStorage keys so preferences persist across reloads
  storageKeys: {
    theme: 'bytecraft_theme',
    sound: 'bytecraft_sound_enabled',
  },

  // Evil laugh audio file — drop your real "laugh.mp3" in the same folder as index.html!
  // You can also change this path/filename if you name the file something else.
  laughAudioUrl: 'laugh.mp3',

  // Matrix Binary Rain appearance (ONLY '0' and '1' characters)
  rain: {
    fontSize: 15,            // Character size in pixels (smaller = denser columns)
    columnSpacing: 17,       // Horizontal distance between falling streams
    baseSpeedMin: 0.38,      // Normal falling speed (min)
    baseSpeedMax: 0.88,      // Normal falling speed (max)
    glitchSpeedMultiplier: 4.5, // Speed boost during the zero-hour glitch burst
    darkFadeAlpha: 0.085,    // Trail length in dark mode (lower = longer trails)
    lightFadeAlpha: 0.14,    // Trail length in light mode
  },
};

/* ----------------------------------------------------------------------------
   2. PURE TIME CALCULATION HELPERS
   ---------------------------------------------------------------------------- */

/**
 * Pads a non-negative integer with a leading zero so it is always 2+ digits.
 * Example: 7 -> "07", 37 -> "37"
 */
function padTwo(value) {
  return String(Math.max(0, Math.floor(value))).padStart(2, '0');
}

/**
 * Computes days, hours, minutes, seconds remaining between nowMs and targetMs.
 * Never returns negative values once the target timestamp is reached.
 */
function getTimeRemaining(nowMs, targetMs) {
  const diff = Math.max(0, targetMs - nowMs);
  const totalSeconds = Math.floor(diff / 1000);

  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    totalMs: diff,
    isZero: diff <= 0,
    days,
    hours,
    minutes,
    seconds,
  };
}

/* ----------------------------------------------------------------------------
   3. DOM ELEMENT REFERENCES
   ---------------------------------------------------------------------------- */
const dom = {
  html: document.documentElement,
  body: document.body,
  canvas: document.getElementById('matrix-canvas'),
  organizer: document.getElementById('organizer-name'),
  title: document.getElementById('event-title'),
  meta: document.getElementById('event-meta'),
  countdownGrid: document.getElementById('countdown-grid'),
  days: document.getElementById('days'),
  hours: document.getElementById('hours'),
  minutes: document.getElementById('minutes'),
  seconds: document.getElementById('seconds'),
  zeroPanel: document.getElementById('zero-hour-panel'),
  ctaButton: document.getElementById('cta-button'),
  scheduleScrollBtn: document.getElementById('schedule-scroll-btn'),
  backToTop: document.getElementById('back-to-top'),
  cursorSpotlight: document.getElementById('cursor-spotlight'),
  terminalWindow: document.querySelector('.terminal-window'),
  previewToggle: document.getElementById('preview-toggle'),
  themeToggle: document.getElementById('theme-toggle'),
  soundToggle: document.getElementById('sound-toggle'),
  instagramTop: document.getElementById('instagram-top-link'),
  instagramFooter: document.getElementById('instagram-footer-link'),
};

/* ----------------------------------------------------------------------------
   4. APPLICATION STATE
   ---------------------------------------------------------------------------- */
const state = {
  targetMs: new Date(CONFIG.targetDateISO).getTime(),
  theme: CONFIG.defaultTheme,
  soundEnabled: true,
  isZeroHour: false,
  isGlitching: false,
  lastSecondShown: null,
  rainSpeedMultiplier: 1,
  laughAudio: null,
  audioUnlocked: false,
  warnedMissingAudio: false,
};

const prefersReducedMotion = window.matchMedia
  ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
  : false;

/* ----------------------------------------------------------------------------
   5. INITIALIZE CONFIG CONTENT ON THE PAGE
   ---------------------------------------------------------------------------- */
function applyConfigContent() {
  if (dom.organizer) dom.organizer.textContent = CONFIG.organizerName;
  if (dom.title) {
    dom.title.textContent = CONFIG.eventTitle;
    dom.title.setAttribute('data-text', CONFIG.eventTitle);
    dom.title.setAttribute('aria-label', CONFIG.eventTitle);
  }
  if (dom.meta) dom.meta.textContent = CONFIG.eventMeta;
  if (dom.ctaButton) {
    dom.ctaButton.href = CONFIG.registrationUrl;
    dom.ctaButton.textContent = CONFIG.ctaDefaultLabel;
  }
  if (dom.instagramTop) dom.instagramTop.href = CONFIG.instagramUrl;
  if (dom.instagramFooter) dom.instagramFooter.href = CONFIG.instagramUrl;
}

/* ----------------------------------------------------------------------------
   6. THEME MANAGER (Dark Default + localStorage Persistence)
   ---------------------------------------------------------------------------- */
function loadSavedTheme() {
  try {
    const saved = localStorage.getItem(CONFIG.storageKeys.theme);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch (err) {
    /* Ignore storage errors */
  }
  return CONFIG.defaultTheme;
}

function setTheme(themeName) {
  state.theme = themeName === 'light' ? 'light' : 'dark';
  dom.html.setAttribute('data-theme', state.theme);

  // Update mobile browser address bar theme color
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', state.theme === 'dark' ? '#0A0F0D' : '#F2F7F4');
  }

  // Update accessibility label & pressed state
  if (dom.themeToggle) {
    const nextLabel = state.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    dom.themeToggle.setAttribute('aria-label', nextLabel);
    dom.themeToggle.setAttribute('title', nextLabel);
    dom.themeToggle.setAttribute('aria-pressed', String(state.theme === 'light'));
  }

  // Save user preference
  try {
    localStorage.setItem(CONFIG.storageKeys.theme, state.theme);
  } catch (err) {
    /* Ignore storage errors */
  }

  // Repaint the rain canvas immediately so switching themes keeps rain lush
  if (typeof drawStaticRainFrame === 'function' && rainColumns.length > 0) {
    drawStaticRainFrame();
  } else if (typeof resetRainBackdrop === 'function') {
    resetRainBackdrop();
  }
}

function toggleTheme() {
  setTheme(state.theme === 'dark' ? 'light' : 'dark');
}

/* ----------------------------------------------------------------------------
   7. AUDIO — REAL MP3 LAUGH PLAYBACK (HTML5 Audio, zero synthetic beeps)
   ---------------------------------------------------------------------------- */
function loadSavedSoundPref() {
  try {
    const saved = localStorage.getItem(CONFIG.storageKeys.sound);
    if (saved === 'false') return false;
    if (saved === 'true') return true;
  } catch (err) {
    /* Ignore storage errors */
  }
  return true;
}

function updateSoundButtonUI() {
  if (!dom.soundToggle) return;
  dom.soundToggle.classList.toggle('is-muted', !state.soundEnabled);
  dom.soundToggle.setAttribute('aria-pressed', String(state.soundEnabled));
  const label = state.soundEnabled ? 'Mute sound effects' : 'Enable sound effects';
  dom.soundToggle.setAttribute('aria-label', label);
  dom.soundToggle.setAttribute('title', label);
}

function setSoundEnabled(enabled) {
  state.soundEnabled = Boolean(enabled);
  updateSoundButtonUI();

  if (!state.soundEnabled) {
    stopEvilLaugh();
  }

  try {
    localStorage.setItem(CONFIG.storageKeys.sound, String(state.soundEnabled));
  } catch (err) {
    /* Ignore storage errors */
  }
}

/**
 * Logs one friendly warning if laugh.mp3 is missing or cannot be loaded,
 * without crashing the page or spamming the console on repeated clicks.
 */
function warnMissingLaughAudio(reason) {
  if (state.warnedMissingAudio) return;
  state.warnedMissingAudio = true;
  const detail = reason && reason.message ? ` (${reason.message})` : '';
  console.warn(
    `[ByteCraft Hackathon] Could not play "${CONFIG.laughAudioUrl}". ` +
      `Make sure laugh.mp3 is placed in the same folder as index.html.${detail}`
  );
}

/**
 * Creates the single reusable HTML5 Audio element pointing to CONFIG.laughAudioUrl.
 */
function getLaughAudio() {
  if (state.laughAudio) return state.laughAudio;

  try {
    const audio = new Audio(CONFIG.laughAudioUrl);
    audio.preload = 'auto';
    audio.volume = 0.85;
    audio.addEventListener('error', () => {
      warnMissingLaughAudio();
    });
    state.laughAudio = audio;
    return audio;
  } catch (err) {
    warnMissingLaughAudio(err);
    return null;
  }
}

/**
 * Primes the MP3 Audio element on the first user gesture so browsers allow
 * playback smoothly when the zero-hour finale triggers.
 */
function unlockAudio() {
  if (state.audioUnlocked) return;
  state.audioUnlocked = true;

  const audio = getLaughAudio();
  if (!audio) return;

  try {
    audio.load();
  } catch (err) {
    /* Ignore preload restrictions */
  }
}

/**
 * Plays laugh.mp3 from the beginning (resets currentTime so repeated
 * > test_zero clicks replay cleanly). Respects the Mute/Unmute toggle.
 */
function playEvilLaugh() {
  if (!state.soundEnabled) return;

  const audio = getLaughAudio();
  if (!audio) return;

  try {
    audio.pause();
    audio.currentTime = 0;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err) => {
        warnMissingLaughAudio(err);
      });
    }
  } catch (err) {
    warnMissingLaughAudio(err);
  }
}

/**
 * Stops and rewinds laugh.mp3 cleanly when muted or reset.
 */
function stopEvilLaugh() {
  if (!state.laughAudio) return;
  try {
    state.laughAudio.pause();
    state.laughAudio.currentTime = 0;
  } catch (err) {
    /* Ignore reset errors */
  }
}

/* ----------------------------------------------------------------------------
   8. COUNTDOWN RENDERING & ZERO-HOUR FINALE
   ---------------------------------------------------------------------------- */
function updateCountdownDisplay() {
  if (state.isZeroHour) return;

  const remaining = getTimeRemaining(Date.now(), state.targetMs);

  if (dom.days) dom.days.textContent = padTwo(remaining.days);
  if (dom.hours) dom.hours.textContent = padTwo(remaining.hours);
  if (dom.minutes) dom.minutes.textContent = padTwo(remaining.minutes);

  if (dom.seconds) {
    const newSec = padTwo(remaining.seconds);
    dom.seconds.textContent = newSec;

    // Trigger subtle pulse animation whenever the seconds digit changes
    if (state.lastSecondShown !== null && state.lastSecondShown !== newSec) {
      dom.seconds.classList.remove('is-ticking');
      // Force reflow so the CSS animation restarts cleanly each second
      void dom.seconds.offsetWidth;
      dom.seconds.classList.add('is-ticking');
    }
    state.lastSecondShown = newSec;
  }

  // Trigger zero-hour finale automatically when the real target arrives
  if (remaining.isZero) {
    triggerZeroHour();
  }
}

function swapCtaToSchedule() {
  if (!dom.ctaButton) return;
  dom.ctaButton.textContent = CONFIG.ctaZeroHourLabel;
  dom.ctaButton.href = '#schedule';
  dom.ctaButton.removeAttribute('target');
  dom.ctaButton.removeAttribute('rel');
  dom.ctaButton.classList.add('is-schedule-mode');
}

function swapCtaToParticipate() {
  if (!dom.ctaButton) return;
  dom.ctaButton.textContent = CONFIG.ctaDefaultLabel;
  dom.ctaButton.href = CONFIG.registrationUrl;
  dom.ctaButton.setAttribute('target', '_blank');
  dom.ctaButton.setAttribute('rel', 'noopener noreferrer');
  dom.ctaButton.classList.remove('is-schedule-mode');
}

function triggerZeroHour() {
  state.isZeroHour = true;

  // 1. Replace countdown cards with cinematic zero-hour message
  if (dom.countdownGrid) dom.countdownGrid.hidden = true;
  if (dom.zeroPanel) dom.zeroPanel.hidden = false;

  // 2. Swap CTA button to > VIEW_SCHEDULE & hide duplicate SCHEDULE ↓ button
  swapCtaToSchedule();
  if (dom.scheduleScrollBtn) dom.scheduleScrollBtn.hidden = true;

  // 3. Update preview control button to > reset_timer
  if (dom.previewToggle) {
    dom.previewToggle.textContent = '> reset_timer';
    dom.previewToggle.classList.add('is-reset');
    dom.previewToggle.setAttribute('aria-label', 'Reset countdown back to live timer');
  }

  // 4. Play laugh.mp3 audio (respects mute state & fails gracefully if missing)
  playEvilLaugh();

  // 5. Run ~1.8s glitch sequence + temporarily accelerate binary rain
  if (glitchTimeoutId) {
    clearTimeout(glitchTimeoutId);
  }

  if (!prefersReducedMotion) {
    state.isGlitching = true;
    state.rainSpeedMultiplier = CONFIG.rain.glitchSpeedMultiplier;
    dom.body.classList.add('is-glitching');

    glitchTimeoutId = setTimeout(() => {
      state.isGlitching = false;
      state.rainSpeedMultiplier = 1;
      dom.body.classList.remove('is-glitching');
    }, CONFIG.glitchDurationMs);
  }
}

function resetToLiveCountdown() {
  if (glitchTimeoutId) {
    clearTimeout(glitchTimeoutId);
    glitchTimeoutId = null;
  }

  stopEvilLaugh();
  state.isZeroHour = false;
  state.isGlitching = false;
  state.rainSpeedMultiplier = 1;
  state.lastSecondShown = null;
  dom.body.classList.remove('is-glitching');

  if (dom.zeroPanel) dom.zeroPanel.hidden = true;
  if (dom.countdownGrid) dom.countdownGrid.hidden = false;

  swapCtaToParticipate();
  if (dom.scheduleScrollBtn) dom.scheduleScrollBtn.hidden = false;

  if (dom.previewToggle) {
    dom.previewToggle.textContent = '> test_zero';
    dom.previewToggle.classList.remove('is-reset');
    dom.previewToggle.setAttribute('aria-label', 'Preview zero-hour finale animation and sound');
  }

  updateCountdownDisplay();
}

/* ----------------------------------------------------------------------------
   9. PERIODIC MICRO-GLITCH ON THE MAIN "HACKATHON" TITLE
   ---------------------------------------------------------------------------- */
let glitchTimeoutId = null;

function scheduleMicroGlitch() {
  if (prefersReducedMotion || !dom.title) return;

  const delay = 4200 + Math.random() * 5200; // Every ~4.2s to 9.4s
  setTimeout(() => {
    if (!state.isGlitching) {
      dom.title.classList.add('is-micro-glitch');
      setTimeout(() => {
        dom.title.classList.remove('is-micro-glitch');
      }, 240);
    }
    scheduleMicroGlitch();
  }, delay);
}

/* ----------------------------------------------------------------------------
   10. FULL-SCREEN DENSE MATRIX BINARY RAIN (<canvas>, ONLY '0' and '1')
   ---------------------------------------------------------------------------- */
const rainCtx = dom.canvas ? dom.canvas.getContext('2d') : null;
let rainColumns = [];
let viewportW = 0;
let viewportH = 0;
let lastFrameTime = 0;

function createColumn(x, startRandomY) {
  const { baseSpeedMin, baseSpeedMax, fontSize } = CONFIG.rain;
  const maxRows = Math.max(1, Math.ceil(viewportH / fontSize));
  return {
    x,
    // Store continuous vertical position and snap to discrete rows when drawing
    y: startRandomY ? Math.random() * maxRows * fontSize : -Math.random() * fontSize * 18,
    lastRow: -1,
    speed: baseSpeedMin + Math.random() * (baseSpeedMax - baseSpeedMin),
    // Soft opacity variation so streams feel deep and layered
    alpha: 0.48 + Math.random() * 0.52,
  };
}

function resetRainBackdrop() {
  if (!rainCtx) return;
  rainCtx.fillStyle = state.theme === 'dark' ? '#0A0F0D' : '#F2F7F4';
  rainCtx.fillRect(0, 0, viewportW, viewportH);
}

function resizeRainCanvas() {
  if (!dom.canvas || !rainCtx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  viewportW = window.innerWidth;
  viewportH = window.innerHeight;

  dom.canvas.width = Math.floor(viewportW * dpr);
  dom.canvas.height = Math.floor(viewportH * dpr);
  dom.canvas.style.width = `${viewportW}px`;
  dom.canvas.style.height = `${viewportH}px`;
  rainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Fill the entire viewport width with crisp, non-overlapping binary columns
  const spacing = CONFIG.rain.columnSpacing;
  const colCount = Math.ceil(viewportW / spacing);
  rainColumns = [];

  for (let i = 0; i < colCount; i++) {
    const x = i * spacing + 2;
    rainColumns.push(createColumn(x, true));
  }

  resetRainBackdrop();
  drawStaticRainFrame();
}

function drawStaticRainFrame() {
  if (!rainCtx) return;
  const isDark = state.theme === 'dark';
  const fontSize = CONFIG.rain.fontSize;

  resetRainBackdrop();
  rainCtx.font = `600 ${fontSize}px "JetBrains Mono", monospace`;
  rainCtx.textBaseline = 'top';

  for (let i = 0; i < rainColumns.length; i++) {
    const col = rainColumns[i];
    const headRow = Math.floor(col.y / fontSize);
    const rows = 10;
    for (let r = 0; r < rows; r++) {
      const charY = (headRow - r) * fontSize;
      if (charY < -fontSize || charY > viewportH) continue;
      const bit = Math.random() > 0.5 ? '1' : '0';
      const fade = (rows - r) / rows;
      if (isDark) {
        rainCtx.fillStyle = r === 0
          ? `rgba(230, 255, 242, ${0.86 * col.alpha})`
          : `rgba(0, 255, 136, ${0.46 * fade * col.alpha})`;
      } else {
        rainCtx.fillStyle = `rgba(4, 120, 87, ${(0.14 + 0.14 * fade) * col.alpha})`;
      }
      rainCtx.fillText(bit, col.x, charY);
    }
  }
}

function animateRain(timestamp) {
  if (!rainCtx) return;

  // Throttle smoothly to ~30fps equivalent step scaling for crisp trails
  if (!lastFrameTime) lastFrameTime = timestamp;
  const elapsed = timestamp - lastFrameTime;

  // Keep updates consistent across 60Hz / 120Hz displays
  if (elapsed < 26 && !state.isGlitching) {
    requestAnimationFrame(animateRain);
    return;
  }

  const delta = Math.min(elapsed, 48);
  lastFrameTime = timestamp;

  const isDark = state.theme === 'dark';
  const { fontSize, darkFadeAlpha, lightFadeAlpha } = CONFIG.rain;

  // Fade previous frame slightly to leave glowing vertical trails
  rainCtx.fillStyle = isDark
    ? `rgba(10, 15, 13, ${state.isGlitching ? 0.14 : darkFadeAlpha})`
    : `rgba(242, 247, 244, ${state.isGlitching ? 0.18 : lightFadeAlpha})`;
  rainCtx.fillRect(0, 0, viewportW, viewportH);

  rainCtx.font = `600 ${fontSize}px "JetBrains Mono", monospace`;
  rainCtx.textBaseline = 'top';

  const stepFactor = (delta / 32) * state.rainSpeedMultiplier;

  for (let i = 0; i < rainColumns.length; i++) {
    const col = rainColumns[i];
    const currentRow = Math.floor(col.y / fontSize);

    // Only draw when stepping into a new row so characters stay razor sharp
    if (currentRow !== col.lastRow) {
      col.lastRow = currentRow;
      const drawY = currentRow * fontSize;
      const bit = Math.random() > 0.5 ? '1' : '0';

      if (isDark) {
        if (state.isGlitching && Math.random() > 0.72) {
          rainCtx.fillStyle = `rgba(255, 42, 84, ${0.86 * col.alpha})`;
          rainCtx.fillText(bit, col.x, drawY);
        } else {
          // Draw crisp neon green character right behind the head
          rainCtx.fillStyle = `rgba(0, 255, 136, ${0.78 * col.alpha})`;
          rainCtx.fillText(Math.random() > 0.5 ? '1' : '0', col.x, drawY - fontSize);
          // Bright mint-white leading character
          rainCtx.fillStyle = `rgba(230, 255, 242, ${0.95 * col.alpha})`;
          rainCtx.fillText(bit, col.x, drawY);
        }
      } else {
        if (state.isGlitching && Math.random() > 0.75) {
          rainCtx.fillStyle = `rgba(190, 18, 60, ${0.28 * col.alpha})`;
        } else {
          const lightOpacity = 0.14 + 0.14 * col.alpha;
          rainCtx.fillStyle = `rgba(4, 120, 87, ${lightOpacity.toFixed(3)})`;
        }
        rainCtx.fillText(bit, col.x, drawY);
      }
    }

    // Move drop downward
    col.y += fontSize * col.speed * stepFactor;

    // Reset column back above top edge with randomized timing once past bottom
    if (col.y > viewportH + fontSize * 2 && Math.random() > 0.92) {
      col.y = -Math.random() * fontSize * 12;
      col.lastRow = -1;
      col.speed = CONFIG.rain.baseSpeedMin + Math.random() * (CONFIG.rain.baseSpeedMax - CONFIG.rain.baseSpeedMin);
      col.alpha = 0.48 + Math.random() * 0.52;
    }
  }

  requestAnimationFrame(animateRain);
}

/* ----------------------------------------------------------------------------
   11. POLISH EFFECTS (Cursor Spotlight & Staggered Terminal Scroll Reveal)
   ---------------------------------------------------------------------------- */
function initCursorSpotlight() {
  const el = dom.cursorSpotlight;
  if (!el || prefersReducedMotion || !window.matchMedia) return;

  const isDesktopPointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!isDesktopPointer) return;

  let rafPending = false;
  let pointerX = 0;
  let pointerY = 0;

  window.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType !== 'mouse') return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      el.classList.add('is-active');

      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(() => {
          el.style.setProperty('--mx', `${pointerX}px`);
          el.style.setProperty('--my', `${pointerY}px`);
          rafPending = false;
        });
      }
    },
    { passive: true }
  );

  document.addEventListener('pointerleave', () => {
    el.classList.remove('is-active');
  });
}

function initTerminalReveal() {
  const win = dom.terminalWindow;
  if (!win) return;

  // Immediately show when reduced motion is preferred or Observer is unsupported
  if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
    win.classList.add('is-revealed');
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          win.classList.add('is-revealed');
          observer.disconnect();
          break;
        }
      }
    },
    { threshold: 0.16, rootMargin: '0px 0px -40px 0px' }
  );

  observer.observe(win);
}

/* ----------------------------------------------------------------------------
   12. EVENT LISTENERS & INITIALIZATION
   ---------------------------------------------------------------------------- */
function scrollToElement(selector) {
  const target = document.querySelector(selector);
  if (!target) return;
  target.scrollIntoView({
    behavior: prefersReducedMotion ? 'auto' : 'smooth',
  });
}

function bindEvents() {
  // Prime MP3 audio on the first user click/tap anywhere on the page
  document.addEventListener('pointerdown', unlockAudio, { once: true, passive: true });
  document.addEventListener('keydown', unlockAudio, { once: true, passive: true });

  // Theme toggle button
  if (dom.themeToggle) {
    dom.themeToggle.addEventListener('click', toggleTheme);
  }

  // Sound toggle button
  if (dom.soundToggle) {
    dom.soundToggle.addEventListener('click', () => {
      unlockAudio();
      setSoundEnabled(!state.soundEnabled);
    });
  }

  // Zero-hour preview / reset toggle
  if (dom.previewToggle) {
    dom.previewToggle.addEventListener('click', () => {
      unlockAudio();
      if (state.isZeroHour) {
        resetToLiveCountdown();
      } else {
        triggerZeroHour();
      }
    });
  }

  // Smooth scroll when CTA is in > VIEW_SCHEDULE mode
  if (dom.ctaButton) {
    dom.ctaButton.addEventListener('click', (event) => {
      if (state.isZeroHour) {
        event.preventDefault();
        scrollToElement('#schedule');
      }
    });
  }

  // Secondary SCHEDULE ↓ smooth-scroll button
  if (dom.scheduleScrollBtn) {
    dom.scheduleScrollBtn.addEventListener('click', (event) => {
      event.preventDefault();
      scrollToElement('#schedule');
    });
  }

  // Terminal ↑ BACK_TO_TOP smooth-scroll button
  if (dom.backToTop) {
    dom.backToTop.addEventListener('click', (event) => {
      event.preventDefault();
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    });
  }

  // Debounced window resize handler for crisp full-width rain
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resizeRainCanvas, 120);
  });
}

function init() {
  applyConfigContent();

  // Restore saved theme & sound preferences
  setTheme(loadSavedTheme());
  setSoundEnabled(loadSavedSoundPref());

  // Initialize Matrix binary rain canvas
  resizeRainCanvas();
  if (!prefersReducedMotion && dom.canvas && rainCtx) {
    requestAnimationFrame(animateRain);
  }

  // Render countdown immediately and update every second
  updateCountdownDisplay();
  setInterval(updateCountdownDisplay, 1000);

  // Periodic subtle glitch on the HACKATHON heading
  scheduleMicroGlitch();

  // Subtle polish effects
  initCursorSpotlight();
  initTerminalReveal();

  // Attach interactive handlers
  bindEvents();
}

// Start the page once the DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
