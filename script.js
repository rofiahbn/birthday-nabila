/**
 * ============================================================
 * script.js — Birthday Surprise Website
 * All interactivity, animations, audio engine, games
 * Vanilla JS · No frameworks · 60fps smooth
 * ============================================================
 */

'use strict';

/* ── Boot data from PHP ─────────────────────────────────────── */
const BD = window.BIRTHDAY_DATA || {
  name:         'Aurelia',
  senderName:   'Your Secret Admirer',
  birthdayDate: '2025-05-12',
  messages: [
    "To the one who makes ordinary days extraordinary...",
    "To the girl who laughs at her own jokes...",
    "To the dreamer, the wanderer, the light...",
    "Today, the universe celebrates YOU. 🌸",
  ],
  isToday: false,
};

/* ── Utility helpers ────────────────────────────────────────── */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const rand = (min, max) => Math.random() * (max - min) + min;
const randInt = (min, max) => Math.floor(rand(min, max + 1));
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

/* ================================================================
   1. LOADING SCREEN
================================================================ */
(function initLoading() {
  const screen  = $('#loadingScreen');
  const bar     = $('#loadingBar');
  if (!screen || !bar) return;

  let progress = 0;
  const interval = setInterval(() => {
    progress += rand(4, 14);
    bar.style.width = clamp(progress, 0, 95) + '%';
    if (progress >= 95) {
      clearInterval(interval);
      bar.style.width = '100%';
      setTimeout(() => {
        screen.classList.add('hidden');
        document.body.style.overflow = '';
        initAfterLoad();
      }, 500);
    }
  }, 80);

  document.body.style.overflow = 'hidden';
})();

/* Things that init after loading is done */
function initAfterLoad() {
  initParticles();
  initTyping();
  initCountdown();
  initScrollReveal();
  initAudio();
}

/* ================================================================
   2. CUSTOM SPARKLE CURSOR
================================================================ */
(function initCursor() {
  const cursor = $('#cursorSparkle');
  if (!cursor) return;

  const colors = ['#f9c5d1','#d8c5f0','#c5dff0','#f6d365','#ffffff'];
  let mx = -100, my = -100;

  document.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    cursor.style.left = mx + 'px';
    cursor.style.top  = my + 'px';
    spawnTrail(mx, my);
  });

  document.addEventListener('mouseleave', () => { cursor.style.opacity = '0'; });
  document.addEventListener('mouseenter', () => { cursor.style.opacity = '1'; });

  let trailThrottle = 0;
  function spawnTrail(x, y) {
    if (Date.now() - trailThrottle < 40) return;
    trailThrottle = Date.now();
    const dot = document.createElement('div');
    dot.className = 'sparkle-dot';
    dot.style.cssText = `
      left:${x + rand(-8,8)}px;
      top:${y + rand(-8,8)}px;
      background:${colors[randInt(0, colors.length-1)]};
      width:${rand(4,8)}px;
      height:${rand(4,8)}px;
    `;
    document.body.appendChild(dot);
    setTimeout(() => dot.remove(), 650);
  }
})();

/* ================================================================
   3. FLOATING PARTICLES (background canvas)
================================================================ */
function initParticles() {
  const canvas = $('#particleCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const resize = () => {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener('resize', resize);

  const COUNT = 70;
  const emojis = ['✦','·','✧','*','⋆'];

  const particles = Array.from({ length: COUNT }, () => ({
    x:    rand(0, canvas.width),
    y:    rand(0, canvas.height),
    size: rand(0.5, 2.5),
    spd:  rand(0.15, 0.55),
    opa:  rand(0.1, 0.5),
    drift:rand(-0.2, 0.2),
  }));

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = p.opa + Math.sin(Date.now() * 0.001 + p.x) * 0.1;
      ctx.fillStyle = `hsl(${320 + Math.sin(p.x * 0.01) * 40},60%,80%)`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      p.y -= p.spd;
      p.x += p.drift;
      if (p.y < -10) { p.y = canvas.height + 10; p.x = rand(0, canvas.width); }
    });
    requestAnimationFrame(draw);
  }
  draw();
}

/* ================================================================
   4. TYPING TEXT ANIMATION
================================================================ */
function initTyping() {
  const el = $('#typingText');
  if (!el) return;

  const msgs = BD.messages;
  let msgIdx = 0, charIdx = 0, deleting = false;

  function tick() {
    const current = msgs[msgIdx];
    if (!deleting) {
      charIdx++;
      el.textContent = current.slice(0, charIdx);
      if (charIdx >= current.length) {
        deleting = true;
        setTimeout(tick, 2200);
        return;
      }
      setTimeout(tick, rand(40, 80));
    } else {
      charIdx--;
      el.textContent = current.slice(0, charIdx);
      if (charIdx === 0) {
        deleting = false;
        msgIdx = (msgIdx + 1) % msgs.length;
        setTimeout(tick, 400);
        return;
      }
      setTimeout(tick, rand(20, 45));
    }
  }
  setTimeout(tick, 800);
}

/* ================================================================
   5. COUNTDOWN TIMER (live JS ticking)
================================================================ */
function initCountdown() {
  const daysEl  = $('#cd-days');
  const hoursEl = $('#cd-hours');
  const minsEl  = $('#cd-mins');
  const secsEl  = $('#cd-secs');
  if (!daysEl) return; // birthday-today branch — no timer shown

  const birthdayRaw = BD.birthdayDate; // "YYYY-MM-DD"

  function getTarget() {
    const now  = new Date();
    const parts = birthdayRaw.split('-');
    let target  = new Date(now.getFullYear(), +parts[1]-1, +parts[2], 0, 0, 0);
    if (target <= now) target.setFullYear(target.getFullYear() + 1);
    return target;
  }

  function pad(n) { return String(n).padStart(2, '0'); }

  function tick() {
    const diff = getTarget() - Date.now();
    if (diff <= 0) {
      [daysEl, hoursEl, minsEl, secsEl].forEach(e => e.textContent = '00');
      return;
    }
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);

    function update(el, val) {
      const str = pad(val);
      if (el.textContent !== str) {
        el.classList.add('bump');
        el.textContent = str;
        setTimeout(() => el.classList.remove('bump'), 200);
      }
    }

    update(daysEl,  d);
    update(hoursEl, h);
    update(minsEl,  m);
    update(secsEl,  s);
  }

  tick();
  setInterval(tick, 1000);
}

/* ================================================================
   6. SCROLL REVEAL (IntersectionObserver)
================================================================ */
function initScrollReveal() {
  const items = $$('.reveal-item');
  if (!items.length) return;

  const obs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

  items.forEach((el, i) => {
    el.style.transitionDelay = (i % 3) * 0.1 + 's';
    obs.observe(el);
  });
}

/* ================================================================
   7. WEB AUDIO — ambient lofi-style music (no file needed)
================================================================ */
let audioCtx, audioMuted = false, masterGain;

function initAudio() {
  const btn  = $('#musicBtn');
  const icon = $('#musicIcon');
  if (!btn) return;

  // Ganti URL ini dengan link musik kamu
  const audio = new Audio('assets/dorothea.mp3');
  audio.loop   = true;
  audio.volume = 0.5;

  btn.addEventListener('click', () => {
    if (audio.paused) {
      audio.play();
      audioMuted = false;
    } else {
      audio.pause();
      audioMuted = true;
    }
    icon.textContent = audioMuted ? '🔇' : '🎵';
    btn.title        = audioMuted ? 'Unmute music' : 'Mute music';
  });
}

function startAudio() {} // kosongkan, tidak dipakai lagi

function schedulePings(ctx, dest, reverb) {
  const scale = [261.63, 293.66, 329.63, 349.23, 392, 440, 493.88, 523.25];
  let t = ctx.currentTime + 1;

  function ping() {
    const freq = scale[randInt(0, scale.length - 1)] * (Math.random() > 0.5 ? 2 : 1);
    const osc  = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.07, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    osc.connect(gain);
    gain.connect(dest);
    gain.connect(reverb);
    osc.start(t);
    osc.stop(t + 1.6);
    t += rand(0.6, 2.2);
    if (!audioMuted) setTimeout(ping, rand(600, 2200));
    else setTimeout(ping, 1000); // keep scheduling silently
  }
  ping();
}

function createReverb(ctx, duration) {
  const convolver = ctx.createConvolver();
  const rate      = ctx.sampleRate;
  const len       = rate * duration;
  const buffer    = ctx.createBuffer(2, len, rate);
  for (let c = 0; c < 2; c++) {
    const ch = buffer.getChannelData(c);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
    }
  }
  convolver.buffer = buffer;
  return convolver;
}

/* ================================================================
   8. CLICK-TO-SPAWN FLOATING HEARTS
================================================================ */
(function initClickHearts() {
  const hearts = ['💕','💖','💗','🌸','✨','💫','⭐'];
  document.addEventListener('click', e => {
    if (e.target.closest('.music-btn, button, a, .candle, .mg-heart')) return;
    spawnHeart(e.clientX, e.clientY);
  });

  document.addEventListener('touchstart', e => {
    const t = e.touches[0];
    spawnHeart(t.clientX, t.clientY);
  }, { passive: true });

  function spawnHeart(x, y) {
    const h = document.createElement('div');
    h.className = 'click-heart';
    h.textContent = hearts[randInt(0, hearts.length - 1)];
    h.style.cssText = `
      left:${x + rand(-20, 20)}px;
      top:${y}px;
      font-size:${rand(1.2, 2.4)}rem;
    `;
    document.body.appendChild(h);
    h.addEventListener('animationend', () => h.remove());
  }
})();

/* ================================================================
   9. BIRTHDAY CAKE — clickable candles
================================================================ */
(function initCake() {
  const candles = $$('.candle');
  const hint    = $('#cakeHint');
  const wish    = $('#cakeWish');
  if (!candles.length) return;

  let litCount = candles.length;

  candles.forEach(candle => {
    candle.addEventListener('click', () => blowCandle(candle));
    // Touch support
    candle.addEventListener('touchstart', e => {
      e.preventDefault();
      blowCandle(candle);
    }, { passive: false });
  });

  function blowCandle(candle) {
    if (candle.dataset.lit !== 'true') return;
    candle.dataset.lit = 'false';
    const flame = candle.querySelector('.flame');
    if (flame) flame.classList.add('out');
    litCount--;
    if (litCount === 0) {
      if (hint) hint.classList.add('hidden');
      if (wish) wish.classList.remove('hidden');
      launchConfetti();
    }
  }
})();

/* ================================================================
   10. CONFETTI LAUNCHER
================================================================ */
function launchConfetti() {
  const container = $('#confettiContainer');
  if (!container) return;

  const colors = ['#f9c5d1','#d8c5f0','#c5dff0','#f6d365','#84fab0','#fda085','#ffffff'];
  const count  = 150;

  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      const piece = document.createElement('div');
      piece.className = 'confetti-piece';
      const size = rand(6, 14);
      piece.style.cssText = `
        left:${rand(0, 100)}vw;
        top:-20px;
        width:${size}px;
        height:${size}px;
        background:${colors[randInt(0, colors.length-1)]};
        border-radius:${Math.random() > 0.5 ? '50%' : '2px'};
        animation-duration:${rand(2, 4.5)}s;
        animation-delay:0s;
        transform:rotate(${rand(0,360)}deg);
      `;
      container.appendChild(piece);
      piece.addEventListener('animationend', () => piece.remove());
    }, i * 20);
  }
}

/* ================================================================
   11. SURPRISE BUTTON — reveal birthday letter
================================================================ */
(function initSurprise() {
  const btn = $('#surpriseBtn');
  const msg = $('#hiddenMessage');
  if (!btn || !msg) return;

  btn.addEventListener('click', () => {
    msg.classList.add('show');
    launchConfetti();
    btn.style.display = 'none';
    msg.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
})();

/* ================================================================
   12. MINI GAME — "Catch the Hearts"
================================================================ */
(function initMiniGame() {
  const board    = $('#minigameBoard');
  const startBtn = $('#mgStartBtn');
  const scoreEl  = $('#mgScore');
  const timerEl  = $('#mgTimer');
  if (!board || !startBtn) return;

  let score = 0, timeLeft = 30, gameActive = false;
  let heartInterval, countdownInterval;
  const heartEmojis = ['💖','💕','💗','💝','💘','🌸'];

  startBtn.addEventListener('click', startGame);

  function startGame() {
    score = 0; timeLeft = 30; gameActive = true;
    scoreEl.textContent = 0;
    timerEl.textContent = 30;
    startBtn.style.display = 'none';

    // Remove any old end msg
    const oldEnd = board.querySelector('.mg-end-msg');
    if (oldEnd) oldEnd.remove();

    heartInterval    = setInterval(spawnHeart, 900);
    countdownInterval = setInterval(tick, 1000);
  }

  function tick() {
    timeLeft--;
    timerEl.textContent = timeLeft;
    if (timeLeft <= 0) endGame();
  }

  function spawnHeart() {
    if (!gameActive) return;
    const h       = document.createElement('div');
    h.className   = 'mg-heart';
    h.textContent = heartEmojis[randInt(0, heartEmojis.length - 1)];
    const boardRect = board.getBoundingClientRect();
    const left      = rand(20, boardRect.width - 60);
    const duration  = rand(2.2, 4.5);
    h.style.cssText = `left:${left}px; animation-duration:${duration}s;`;
    board.appendChild(h);

    h.addEventListener('click', () => {
      if (!gameActive) return;
      score++;
      scoreEl.textContent = score;
      h.style.transform   = 'scale(1.6)';
      h.style.opacity     = '0';
      setTimeout(() => h.remove(), 200);
    });

    h.addEventListener('animationend', () => h.remove());
  }

  function endGame() {
    gameActive = false;
    clearInterval(heartInterval);
    clearInterval(countdownInterval);

    // Remove remaining hearts
    $$('.mg-heart', board).forEach(h => h.remove());

    // Show result
    const end = document.createElement('div');
    end.className = 'mg-end-msg';
    let msg = score < 5  ? "Keep trying! 🌸"
            : score < 15 ? "Not bad! 💕"
            : score < 25 ? "Amazing! 💖"
            :               "You're a heart-catching legend! 🌟";
    end.innerHTML = `
      <h4>Time's up!</h4>
      <p>You caught <strong>${score}</strong> hearts · ${msg}</p>
      <button class="mg-start-btn" id="mgRestartBtn">Play Again 💖</button>
    `;
    board.appendChild(end);

    // Rebind restart
    const restart = $('#mgRestartBtn');
    if (restart) restart.addEventListener('click', () => {
      end.remove();
      startBtn.style.display = '';
      scoreEl.textContent = 0;
      timerEl.textContent = 30;
      startGame();
    });
  }
})();

/* ================================================================
   13. ENDING SECTION — starfield canvas
================================================================ */
(function initEndingCanvas() {
  const canvas = $('#endingCanvas');
  if (!canvas) return;

  const ctx    = canvas.getContext('2d');
  const resize = () => {
    canvas.width  = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
  };

  const obs = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) {
      resize();
      startStarfield();
      obs.disconnect();
    }
  });
  obs.observe(canvas);

  window.addEventListener('resize', resize);

  function startStarfield() {
    const stars = Array.from({ length: 200 }, () => ({
      x:    rand(0, canvas.width),
      y:    rand(0, canvas.height),
      r:    rand(0.3, 2.2),
      opa:  rand(0.1, 0.9),
      spd:  rand(0.003, 0.012),
      twinkle: rand(0, Math.PI * 2),
    }));

    // Shooting stars
    const shooting = [];
    setInterval(() => {
      if (Math.random() > 0.6) {
        shooting.push({
          x:  rand(0, canvas.width * 0.7),
          y:  rand(0, canvas.height * 0.4),
          vx: rand(3, 7),
          vy: rand(1.5, 4),
          len:rand(80, 160),
          opa:1,
        });
      }
    }, 1500);

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Stars
      stars.forEach(s => {
        s.twinkle += s.spd;
        const alpha = s.opa * (0.7 + 0.3 * Math.sin(s.twinkle));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Shooting stars
      for (let i = shooting.length - 1; i >= 0; i--) {
        const s = shooting[i];
        ctx.save();
        ctx.globalAlpha = s.opa;
        const grad = ctx.createLinearGradient(s.x, s.y, s.x - s.len, s.y - s.len * 0.4);
        grad.addColorStop(0, 'rgba(255,255,255,0.9)');
        grad.addColorStop(1, 'rgba(249,197,209,0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth   = 1.5;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.len, s.y - s.len * 0.4);
        ctx.stroke();
        ctx.restore();

        s.x += s.vx; s.y += s.vy;
        s.opa -= 0.015;
        if (s.opa <= 0) shooting.splice(i, 1);
      }

      // Pink/lavender nebula glows
      const glows = [
        { x: canvas.width * 0.2, y: canvas.height * 0.3, r: 180, c: 'rgba(249,197,209,0.06)' },
        { x: canvas.width * 0.8, y: canvas.height * 0.6, r: 220, c: 'rgba(216,197,240,0.05)' },
      ];
      glows.forEach(g => {
        const grad = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, g.r);
        grad.addColorStop(0, g.c);
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
        ctx.fill();
      });

      requestAnimationFrame(draw);
    }
    draw();
  }
})();

/* ================================================================
   14. SMOOTH SCROLL for anchor links
================================================================ */
$$('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const target = document.querySelector(a.getAttribute('href'));
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

/* ================================================================
   15. PLAYLIST item hover glow
================================================================ */
$$('.playlist-item').forEach(item => {
  item.addEventListener('mouseenter', () => {
    item.style.background = 'rgba(255,255,255,0.55)';
  });
  item.addEventListener('mouseleave', () => {
    item.style.background = '';
  });
});

/* ================================================================
   16. POLAROID tilt on mouse move (desktop)
================================================================ */
$$('.polaroid').forEach(pol => {
  pol.addEventListener('mousemove', e => {
    const rect = pol.getBoundingClientRect();
    const cx   = rect.left + rect.width / 2;
    const cy   = rect.top  + rect.height / 2;
    const rx   = ((e.clientY - cy) / (rect.height / 2)) * 6;
    const ry   = ((e.clientX - cx) / (rect.width  / 2)) * -6;
    pol.style.transform = `rotate(0deg) rotateX(${rx}deg) rotateY(${ry}deg) scale(1.05) translateY(-6px)`;
  });
  pol.addEventListener('mouseleave', () => {
    pol.style.transform = '';
    pol.style.transition = 'transform 0.5s cubic-bezier(0.22,0.61,0.36,1)';
  });
});

/* ================================================================
   17. SECTION LABEL FADE-IN with slight delay
================================================================ */
const labelObs = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.style.opacity    = '1';
      e.target.style.transform  = 'translateY(0)';
      labelObs.unobserve(e.target);
    }
  });
}, { threshold: 0.5 });

$$('.section-label').forEach(el => {
  el.style.cssText += 'opacity:0;transform:translateY(10px);transition:opacity 0.6s ease,transform 0.6s ease;';
  labelObs.observe(el);
});

/* ================================================================
   18. REASON CARD — stagger on scroll
================================================================ */
const reasonObs = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      $$('.reason-card').forEach((card, i) => {
        setTimeout(() => card.classList.add('revealed'), i * 100);
      });
      reasonObs.disconnect();
    }
  });
}, { threshold: 0.2 });

const reasonsSection = $('#reasons');
if (reasonsSection) reasonObs.observe(reasonsSection);

/* ================================================================
   19. TIMELINE stagger
================================================================ */
const tlObs = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      $$('.timeline-item').forEach((item, i) => {
        setTimeout(() => item.classList.add('revealed'), i * 160);
      });
      tlObs.disconnect();
    }
  });
}, { threshold: 0.15 });

const tlSection = $('#timeline');
if (tlSection) tlObs.observe(tlSection);

/* ================================================================
   20. GALLERY polaroid stagger
================================================================ */
const galObs = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      $$('.polaroid').forEach((card, i) => {
        setTimeout(() => card.classList.add('revealed'), i * 120);
      });
      galObs.disconnect();
    }
  });
}, { threshold: 0.15 });

const galSection = $('#gallery');
if (galSection) galObs.observe(galSection);

/* ================================================================
   21. PLAYLIST stagger
================================================================ */
const plObs = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      $$('.playlist-item').forEach((item, i) => {
        setTimeout(() => item.classList.add('revealed'), i * 100);
      });
      plObs.disconnect();
    }
  });
}, { threshold: 0.2 });

const plSection = $('#playlist');
if (plSection) plObs.observe(plSection);

// Also add reveal-item class to these elements so they animate
$$('.polaroid, .reason-card, .timeline-item, .playlist-item').forEach(el => {
  el.classList.add('reveal-item');
});

/* ================================================================
   22. MOBILE — disable cursor sparkle
================================================================ */
if ('ontouchstart' in window) {
  const cur = $('#cursorSparkle');
  if (cur) cur.style.display = 'none';
}