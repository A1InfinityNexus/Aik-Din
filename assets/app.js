/**
 * ============================================================================
 * Royal Black & Gold Luxury Birthday Website — Core Interactive Engine
 * Supports:
 * 1. Config resolution: Shareable URL (?cfg=...) -> Local Admin Draft -> data/config.json
 * 2. Golden Champagne Dust & Cursor Sparkle Trail Canvas
 * 3. Golden Fireworks & Confetti Cannon Canvas
 * 4. Web Audio Synthesizer ("Happy Birthday" Music Box Chime + Celebration SFX)
 * 5. 3D Wax-Seal Envelope Intro, Cake Candle Blow-Out (Click + Mic), 3D Gift Box
 * ============================================================================
 */

const STORAGE_KEY = 'royal_bday_custom_config_v1';
const LOCAL_WISHES_KEY = 'royal_bday_visitor_wishes_v1';

// Built-in fallback config so the HTML also works standalone offline
const FALLBACK_CONFIG = {
  meta: {
    siteTitle: "A Golden Celebration — Happy Birthday",
    adminPin: "1234",
    theme: {
      primaryGold: "#D4AF37",
      lightGold: "#F7E7CE",
      darkBg: "#060608",
      enableParticles: true,
      enableCursorTrail: true,
      enableMusic: true
    }
  },
  hero: {
    badge: "A ROYAL CELEBRATION",
    greeting: "Happy Birthday",
    recipientName: "Zara",
    age: "24",
    showAgeBadge: true,
    subtitle: "May your year ahead shimmer with golden moments, boundless joy, and unforgettable elegance.",
    birthdayDate: "2026-12-25T00:00:00",
    showCountdown: true,
    ctaText: "Explore Your Surprise"
  },
  envelope: {
    enabled: true,
    sealText: "Z",
    frontLabel: "Exclusively For You",
    tapHint: "Click the Golden Wax Seal to Unveil"
  },
  letter: {
    enabled: true,
    heading: "A Personal Note For You",
    salutation: "Dearest Zara,",
    paragraphs: [
      "On this extraordinary day, the world celebrates the brilliance, warmth, and grace you bring into every room you enter.",
      "Every laugh shared, every milestone conquered, and every quiet moment of kindness makes your story truly one of a kind. May this chapter bring bold dreams to life and surround you with endless love.",
      "Here is to radiant health, timeless memories, and a celebration worthy of royalty."
    ],
    signOff: "With Endless Love & Warmest Wishes,",
    senderName: "Your Loved Ones"
  },
  cake: {
    enabled: true,
    heading: "Make a Golden Wish",
    instruction: "Close your eyes, make a wish, and blow out the candles (click each flame or use your microphone!)",
    wishRevealedMessage: "✨ May every secret wish of your heart turn into reality this year! ✨",
    candleCount: 5
  },
  gallery: {
    enabled: true,
    heading: "Cherished Golden Memories",
    subheading: "Moments frozen in time that make life sparkle",
    items: [
      {
        id: "mem-1",
        title: "Golden Hour Glow",
        date: "Summer Memories",
        caption: "Laughter that lights up even the quietest evenings.",
        imageUrl: "https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=900&q=80"
      },
      {
        id: "mem-2",
        title: "Midnight Toast",
        date: "Unforgettable Night",
        caption: "Celebrating milestones under a canopy of city lights.",
        imageUrl: "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?auto=format&fit=crop&w=900&q=80"
      },
      {
        id: "mem-3",
        title: "Sweetest Celebrations",
        date: "Pure Joy",
        caption: "Every year gets brighter, bolder, and sweeter.",
        imageUrl: "https://images.unsplash.com/photo-1464349153735-7db50ed83c84?auto=format&fit=crop&w=900&q=80"
      },
      {
        id: "mem-4",
        title: "Sparkling Horizons",
        date: "New Adventures",
        caption: "Here is to all the places you have yet to conquer.",
        imageUrl: "https://images.unsplash.com/photo-1527529482837-4698179dc6ce?auto=format&fit=crop&w=900&q=80"
      }
    ]
  },
  timeline: {
    enabled: true,
    heading: "Reasons We Celebrate You",
    items: [
      {
        id: "tl-1",
        tag: "01 • RADIANCE",
        title: "Unmatched Warmth & Grace",
        description: "You have a rare gift of making everyone around you feel valued, heard, and inspired."
      },
      {
        id: "tl-2",
        tag: "02 • AMBITION",
        title: "Fearless Pursuit of Dreams",
        description: "Watching your dedication turn visions into reality inspires everyone lucky enough to know you."
      },
      {
        id: "tl-3",
        tag: "03 • LOYALTY",
        title: "A Heart of Pure Gold",
        description: "Through every season of life, your kindness and genuine spirit remain timeless."
      }
    ]
  },
  giftBox: {
    enabled: true,
    heading: "Your Royal Gift Awaits",
    subtitle: "Tap the luxury gift box to reveal your special birthday surprise",
    surpriseTitle: "VIP Birthday Experience!",
    surpriseMessage: "Get ready for an unforgettable celebratory dinner & surprise treat curated exclusively for you!",
    couponCode: "ROYAL-BDAY-2026"
  },
  wishesWall: {
    enabled: true,
    heading: "Wall of Golden Wishes",
    allowVisitorPost: true,
    items: [
      {
        id: "w-1",
        author: "Ahsan",
        relation: "Best Friend",
        message: "Wishing you the happiest of birthdays! May this year bring nonstop success and happiness."
      },
      {
        id: "w-2",
        author: "Sara",
        relation: "Sister",
        message: "Happy Birthday to the brightest star in our family! Keep shining effortlessly."
      },
      {
        id: "w-3",
        author: "Bilal",
        relation: "Colleague",
        message: "Cheers to another year of greatness, laughter, and big wins!"
      }
    ]
  },
  footer: {
    text: "Crafted with Golden Love & Celebration",
    showAdminLink: true
  }
};

let APP_CONFIG = null;
let countdownTimer = null;

/* ============================================================================
   1. Configuration Loader (URL ?cfg -> LocalStorage Draft -> data/config.json)
   ============================================================================ */
function decodeBase64Unicode(str) {
  try {
    return decodeURIComponent(
      Array.prototype.map
        .call(atob(str), (c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
  } catch (e) {
    return null;
  }
}

async function loadSiteConfig() {
  const params = new URLSearchParams(window.location.search);

  // 1. Check URL ?cfg= encoded shareable config
  if (params.has('cfg')) {
    const raw = decodeBase64Unicode(params.get('cfg'));
    if (raw) {
      try {
        return { config: JSON.parse(raw), source: 'url' };
      } catch (e) {
        console.warn('Invalid URL cfg parameter, falling back.');
      }
    }
  }

  // 2. Check LocalStorage preview/override (unless ?source=repo is set)
  if (params.get('source') !== 'repo') {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return { config: JSON.parse(saved), source: 'local' };
      } catch (e) {
        console.warn('Corrupt local config, falling back to repo config.json');
      }
    }
  }

  // 3. Fetch data/config.json from repository
  try {
    const res = await fetch(`data/config.json?t=${Date.now()}`);
    if (res.ok) {
      const json = await res.json();
      return { config: json, source: 'repo' };
    }
  } catch (e) {
    // Offline file:// fallback
  }

  return { config: FALLBACK_CONFIG, source: 'fallback' };
}

/* ============================================================================
   2. Web Audio Music Box Synthesizer ("Happy Birthday" + Sparkle Chimes)
   ============================================================================ */
class RoyalMusicBox {
  constructor() {
    this.ctx = null;
    this.isPlaying = false;
    this.loopTimeout = null;
    this.noteIndex = 0;

    // Classic "Happy Birthday" melody in F Major (luxury music-box register)
    this.melody = [
      { f: 523.25, d: 0.35 }, // C5
      { f: 523.25, d: 0.20 }, // C5
      { f: 587.33, d: 0.55 }, // D5
      { f: 523.25, d: 0.55 }, // C5
      { f: 698.46, d: 0.55 }, // F5
      { f: 659.25, d: 1.05 }, // E5

      { f: 523.25, d: 0.35 }, // C5
      { f: 523.25, d: 0.20 }, // C5
      { f: 587.33, d: 0.55 }, // D5
      { f: 523.25, d: 0.55 }, // C5
      { f: 783.99, d: 0.55 }, // G5
      { f: 698.46, d: 1.05 }, // F5

      { f: 523.25, d: 0.35 }, // C5
      { f: 523.25, d: 0.20 }, // C5
      { f: 1046.5, d: 0.55 }, // C6
      { f: 880.00, d: 0.55 }, // A5
      { f: 698.46, d: 0.55 }, // F5
      { f: 659.25, d: 0.55 }, // E5
      { f: 587.33, d: 0.95 }, // D5

      { f: 932.33, d: 0.35 }, // Bb5
      { f: 932.33, d: 0.20 }, // Bb5
      { f: 880.00, d: 0.55 }, // A5
      { f: 698.46, d: 0.55 }, // F5
      { f: 783.99, d: 0.55 }, // G5
      { f: 698.46, d: 1.25 }  // F5
    ];
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playBellNote(freq, duration = 0.6, volume = 0.1) {
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const harmonic = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, now);

    const harmGain = this.ctx.createGain();
    harmGain.gain.setValueAtTime(volume * 0.22, now);
    harmGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.8);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration * 1.45);

    osc.connect(gain);
    harmonic.connect(harmGain);
    harmGain.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + duration * 1.5);
    harmonic.stop(now + duration * 1.5);
  }

  playSparkleChord() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playBellNote(n, 0.85, 0.08), idx * 75);
    });
  }

  startMelody() {
    if (this.isPlaying) return;
    this.ensureContext();
    this.isPlaying = true;
    this.stepMelody();
  }

  stepMelody() {
    if (!this.isPlaying) return;
    const note = this.melody[this.noteIndex];
    this.playBellNote(note.f, note.d, 0.085);

    this.noteIndex = (this.noteIndex + 1) % this.melody.length;
    const pause = this.noteIndex === 0 ? 1400 : note.d * 1000;
    this.loopTimeout = setTimeout(() => this.stepMelody(), pause);
  }

  stopMelody() {
    this.isPlaying = false;
    if (this.loopTimeout) clearTimeout(this.loopTimeout);
  }

  toggle() {
    if (this.isPlaying) {
      this.stopMelody();
      return false;
    } else {
      this.startMelody();
      return true;
    }
  }
}

const musicBox = new RoyalMusicBox();

/* ============================================================================
   3. Ambient Golden Champagne Dust & Cursor Trail Canvas
   ============================================================================ */
function initAmbientCanvas(themeConfig = {}) {
  const canvas = document.getElementById('ambient-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  const enableParticles = themeConfig.enableParticles !== false;
  const enableCursor = themeConfig.enableCursorTrail !== false;

  const dust = [];
  const count = enableParticles ? Math.min(75, Math.floor(width / 18)) : 0;

  for (let i = 0; i < count; i++) {
    dust.push({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 2.2 + 0.5,
      vy: -(Math.random() * 0.45 + 0.12),
      vx: (Math.random() - 0.5) * 0.3,
      alpha: Math.random() * 0.65 + 0.15,
      pulse: Math.random() * Math.PI * 2
    });
  }

  const cursorSparkles = [];
  if (enableCursor) {
    window.addEventListener('mousemove', (e) => {
      if (Math.random() > 0.45) return;
      cursorSparkles.push({
        x: e.clientX,
        y: e.clientY,
        vx: (Math.random() - 0.5) * 1.4,
        vy: (Math.random() - 0.5) * 1.4 + 0.4,
        r: Math.random() * 2.4 + 1,
        life: 1
      });
    });
  }

  function animate() {
    ctx.clearRect(0, 0, width, height);

    // Floating Champagne Bubbles / Gold Dust
    for (const p of dust) {
      p.x += p.vx;
      p.y += p.vy;
      p.pulse += 0.03;

      if (p.y < -10) {
        p.y = height + 10;
        p.x = Math.random() * width;
      }
      if (p.x < -10) p.x = width + 10;
      if (p.x > width + 10) p.x = -10;

      const glowAlpha = p.alpha * (0.65 + 0.35 * Math.sin(p.pulse));
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(245, 222, 147, ${glowAlpha})`;
      ctx.fill();
    }

    // Cursor Sparkle Trail
    for (let i = cursorSparkles.length - 1; i >= 0; i--) {
      const s = cursorSparkles[i];
      s.x += s.vx;
      s.y += s.vy;
      s.life -= 0.028;
      if (s.life <= 0) {
        cursorSparkles.splice(i, 1);
        continue;
      }
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * s.life, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 228, 132, ${s.life})`;
      ctx.fill();
    }

    requestAnimationFrame(animate);
  }

  animate();
}

/* ============================================================================
   4. Golden Fireworks & Confetti Celebration Engine
   ============================================================================ */
class CelebrationEngine {
  constructor() {
    this.canvas = document.getElementById('fireworks-canvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.particles = [];
    this.running = false;

    if (this.canvas) {
      this.resize();
      window.addEventListener('resize', () => this.resize());
    }
  }

  resize() {
    if (!this.canvas) return;
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  burst(x, y, count = 75) {
    if (!this.ctx) return;
    const palette = ['#D4AF37', '#FCF6BA', '#FFE082', '#F59E0B', '#FFFFFF', '#E6C27A'];

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const speed = Math.random() * 6.5 + 2.2;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        gravity: 0.09,
        drag: 0.985,
        size: Math.random() * 4 + 2,
        color: palette[Math.floor(Math.random() * palette.length)],
        alpha: 1,
        decay: Math.random() * 0.014 + 0.01,
        tilt: Math.random() * Math.PI
      });
    }

    if (!this.running) {
      this.running = true;
      this.loop();
    }
  }

  grandSalute() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.burst(w * 0.5, h * 0.35, 95);
    setTimeout(() => this.burst(w * 0.25, h * 0.42, 70), 260);
    setTimeout(() => this.burst(w * 0.75, h * 0.40, 70), 520);
    setTimeout(() => this.burst(w * 0.5, h * 0.28, 110), 820);
  }

  loop() {
    if (!this.ctx) return;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.tilt += 0.1;
      p.alpha -= p.decay;

      if (p.alpha <= 0) {
        this.particles.splice(i, 1);
        continue;
      }

      this.ctx.save();
      this.ctx.globalAlpha = p.alpha;
      this.ctx.translate(p.x, p.y);
      this.ctx.rotate(p.tilt);
      this.ctx.fillStyle = p.color;
      this.ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
      this.ctx.restore();
    }

    if (this.particles.length > 0) {
      requestAnimationFrame(() => this.loop());
    } else {
      this.running = false;
    }
  }
}

const fireworks = new CelebrationEngine();

/* ============================================================================
   5. Render Website Sections Dynamically from Config
   ============================================================================ */
function applyThemeColors(theme = {}) {
  const root = document.documentElement;
  if (theme.primaryGold) root.style.setProperty('--gold-primary', theme.primaryGold);
  if (theme.lightGold) root.style.setProperty('--gold-light', theme.lightGold);
  if (theme.darkBg) root.style.setProperty('--bg-deep', theme.darkBg);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderSite(cfg, source) {
  APP_CONFIG = cfg;
  document.title = cfg.meta?.siteTitle || 'Happy Birthday';
  applyThemeColors(cfg.meta?.theme);

  // Show local preview indicator if user saved local changes not yet pushed to GitHub
  const previewBanner = document.getElementById('local-preview-banner');
  if (previewBanner && source === 'local') {
    previewBanner.style.display = 'inline-flex';
  }

  // Optional Private VIP Access Gate
  const siteGate = document.getElementById('site-private-gate');
  if (siteGate && cfg.meta?.privateSiteGate?.enabled) {
    const unlocked = sessionStorage.getItem('royal_bday_vip_unlocked') === 'true';
    if (!unlocked) {
      siteGate.style.display = 'flex';
      const gateForm = document.getElementById('site-gate-form');
      gateForm.onsubmit = (ev) => {
        ev.preventDefault();
        const entered = document.getElementById('site-gate-input').value.trim();
        if (entered === String(cfg.meta.privateSiteGate.accessPin || '2026')) {
          sessionStorage.setItem('royal_bday_vip_unlocked', 'true');
          siteGate.style.display = 'none';
        } else {
          document.getElementById('site-gate-error').textContent = 'Invalid VIP Access Code.';
        }
      };
    }
  }

  // 1. Envelope Overlay
  const envOverlay = document.getElementById('envelope-overlay');
  if (cfg.envelope?.enabled === false) {
    envOverlay.classList.add('opened');
  } else {
    document.getElementById('env-seal-letter').textContent =
      cfg.envelope?.sealText || (cfg.hero?.recipientName || 'B').charAt(0).toUpperCase();
    document.getElementById('env-preview-name').textContent =
      `${cfg.hero?.greeting || 'Happy Birthday'}, ${cfg.hero?.recipientName || 'You'}!`;
    document.getElementById('env-front-label').textContent =
      cfg.envelope?.frontLabel || 'Exclusively For You';
    document.getElementById('env-tap-hint').textContent =
      cfg.envelope?.tapHint || 'Click the Golden Wax Seal to Open';
  }

  // 2. Hero Section
  document.getElementById('hero-badge').textContent = `✦  ${cfg.hero?.badge || 'A ROYAL CELEBRATION'}  ✦`;
  document.getElementById('hero-greeting').textContent = cfg.hero?.greeting || 'Happy Birthday';
  document.getElementById('hero-name').textContent = cfg.hero?.recipientName || 'Dear Friend';
  document.getElementById('hero-subtitle').textContent = cfg.hero?.subtitle || '';
  document.getElementById('hero-cta-btn').textContent = cfg.hero?.ctaText || 'Explore Your Surprise';

  const ageCrest = document.getElementById('hero-age-crest');
  if (cfg.hero?.showAgeBadge && cfg.hero?.age) {
    ageCrest.style.display = 'inline-flex';
    document.getElementById('hero-age-num').textContent = cfg.hero.age;
  } else {
    ageCrest.style.display = 'none';
  }

  // Countdown
  const countdownEl = document.getElementById('countdown-wrap');
  if (cfg.hero?.showCountdown && cfg.hero?.birthdayDate) {
    countdownEl.style.display = 'flex';
    startCountdown(cfg.hero.birthdayDate);
  } else {
    countdownEl.style.display = 'none';
  }

  // 3. Personal Letter Section
  const letterSec = document.getElementById('section-letter');
  if (cfg.letter?.enabled === false) {
    letterSec.style.display = 'none';
  } else {
    letterSec.style.display = 'block';
    document.getElementById('letter-heading').textContent = cfg.letter?.heading || 'A Personal Note For You';
    document.getElementById('letter-salutation').textContent = cfg.letter?.salutation || 'Dearest,';
    const bodyEl = document.getElementById('letter-paragraphs');
    bodyEl.innerHTML = (cfg.letter?.paragraphs || [])
      .map((p) => `<p>${escapeHtml(p)}</p>`)
      .join('');
    document.getElementById('letter-signoff').textContent = cfg.letter?.signOff || 'With Warmest Wishes,';
    document.getElementById('letter-sender').textContent = cfg.letter?.senderName || 'Your Loved Ones';
  }

  // 4. Interactive Cake Section
  const cakeSec = document.getElementById('section-cake');
  if (cfg.cake?.enabled === false) {
    cakeSec.style.display = 'none';
  } else {
    cakeSec.style.display = 'block';
    document.getElementById('cake-heading').textContent = cfg.cake?.heading || 'Make a Golden Wish';
    document.getElementById('cake-instruction').textContent = cfg.cake?.instruction || '';
    document.getElementById('wish-revealed-msg').textContent =
      cfg.cake?.wishRevealedMessage || '✨ May all your wishes come true! ✨';
    renderCandles(Math.min(9, Math.max(1, Number(cfg.cake?.candleCount) || 5)));
  }

  // 5. Memories Gallery Section
  const gallerySec = document.getElementById('section-gallery');
  if (cfg.gallery?.enabled === false) {
    gallerySec.style.display = 'none';
  } else {
    gallerySec.style.display = 'block';
    document.getElementById('gallery-heading').textContent = cfg.gallery?.heading || 'Golden Memories';
    document.getElementById('gallery-subheading').textContent = cfg.gallery?.subheading || '';
    const grid = document.getElementById('gallery-grid');
    grid.innerHTML = (cfg.gallery?.items || [])
      .map(
        (item) => `
      <article class="memory-card">
        <div class="memory-img-wrap">
          <img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.title)}" loading="lazy"
               onerror="this.src='data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22600%22 height=%22450%22><rect width=%22100%25%22 height=%22100%25%22 fill=%22%2314121a%22/><text x=%2250%25%22 y=%2250%25%22 fill=%22%23D4AF37%22 font-family=%22Georgia%22 font-size=%2224%22 text-anchor=%22middle%22>✦ Golden Memory ✦</text></svg>'" />
          ${item.date ? `<span class="memory-date-tag">${escapeHtml(item.date)}</span>` : ''}
        </div>
        <div class="memory-content">
          <h3 class="memory-title">${escapeHtml(item.title)}</h3>
          <p class="memory-caption">${escapeHtml(item.caption)}</p>
        </div>
      </article>`
      )
      .join('');
  }

  // 6. Reasons / Timeline Tribute Section
  const timelineSec = document.getElementById('section-timeline');
  if (cfg.timeline?.enabled === false) {
    timelineSec.style.display = 'none';
  } else {
    timelineSec.style.display = 'block';
    document.getElementById('timeline-heading').textContent =
      cfg.timeline?.heading || 'Reasons We Celebrate You';
    const tlGrid = document.getElementById('timeline-grid');
    tlGrid.innerHTML = (cfg.timeline?.items || [])
      .map(
        (t) => `
      <div class="tribute-card">
        <span class="tribute-tag">${escapeHtml(t.tag)}</span>
        <h3 class="tribute-title">${escapeHtml(t.title)}</h3>
        <p class="tribute-desc">${escapeHtml(t.description)}</p>
      </div>`
      )
      .join('');
  }

  // 7. Surprise Gift Box Section
  const giftSec = document.getElementById('section-gift');
  if (cfg.giftBox?.enabled === false) {
    giftSec.style.display = 'none';
  } else {
    giftSec.style.display = 'block';
    document.getElementById('gift-heading').textContent = cfg.giftBox?.heading || 'Your Royal Gift Awaits';
    document.getElementById('gift-subtitle').textContent = cfg.giftBox?.subtitle || '';
    document.getElementById('gift-surprise-title').textContent = cfg.giftBox?.surpriseTitle || 'Surprise!';
    document.getElementById('gift-surprise-msg').textContent = cfg.giftBox?.surpriseMessage || '';
    const couponEl = document.getElementById('gift-coupon-code');
    if (cfg.giftBox?.couponCode) {
      couponEl.style.display = 'inline-block';
      couponEl.textContent = cfg.giftBox.couponCode;
    } else {
      couponEl.style.display = 'none';
    }
  }

  // 8. Wishes Wall Section
  const wishesSec = document.getElementById('section-wishes');
  if (cfg.wishesWall?.enabled === false) {
    wishesSec.style.display = 'none';
  } else {
    wishesSec.style.display = 'block';
    document.getElementById('wishes-heading').textContent =
      cfg.wishesWall?.heading || 'Wall of Golden Wishes';
    renderWishesList(cfg.wishesWall?.items || []);
    const formCard = document.getElementById('visitor-wish-form-card');
    formCard.style.display = cfg.wishesWall?.allowVisitorPost !== false ? 'block' : 'none';
  }

  // 9. Footer
  document.getElementById('footer-text').textContent =
    cfg.footer?.text || 'Crafted with Golden Love & Celebration';
  const adminBtnTop = document.getElementById('top-admin-link');
  const adminBtnFooter = document.getElementById('footer-admin-link');
  const showAdmin = cfg.footer?.showAdminLink !== false;
  if (adminBtnTop) adminBtnTop.style.display = showAdmin ? 'inline-flex' : 'none';
  if (adminBtnFooter) adminBtnFooter.style.display = showAdmin ? 'inline-block' : 'none';
}

/* ============================================================================
   6. Live Countdown Timer
   ============================================================================ */
function startCountdown(dateStr) {
  if (countdownTimer) clearInterval(countdownTimer);

  const update = () => {
    const target = new Date(dateStr).getTime();
    const now = Date.now();
    let diff = target - now;

    // If birthday date has already arrived or passed today, show celebratory zeroes or next occurrence
    if (isNaN(target) || diff <= 0) {
      document.getElementById('cd-days').textContent = '00';
      document.getElementById('cd-hours').textContent = '00';
      document.getElementById('cd-mins').textContent = '00';
      document.getElementById('cd-secs').textContent = '00';
      document.getElementById('countdown-status-note').textContent = "🎉 Today is the Celebration Day! 🎉";
      return;
    }

    document.getElementById('countdown-status-note').textContent = '';
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);

    document.getElementById('cd-days').textContent = String(days).padStart(2, '0');
    document.getElementById('cd-hours').textContent = String(hours).padStart(2, '0');
    document.getElementById('cd-mins').textContent = String(mins).padStart(2, '0');
    document.getElementById('cd-secs').textContent = String(secs).padStart(2, '0');
  };

  update();
  countdownTimer = setInterval(update, 1000);
}

/* ============================================================================
   7. Interactive Candles & Microphone Blow-Out Detection
   ============================================================================ */
function renderCandles(count) {
  const row = document.getElementById('candles-row');
  const banner = document.getElementById('wish-revealed-banner');
  banner.classList.remove('active');

  row.innerHTML = '';
  for (let i = 0; i < count; i++) {
    const candle = document.createElement('div');
    candle.className = 'candle';
    candle.title = 'Click to blow out candle';
    candle.innerHTML = `
      <div class="candle-wick"></div>
      <div class="flame"></div>
      <div class="smoke"></div>
    `;
    candle.addEventListener('click', () => blowOutSingleCandle(candle));
    row.appendChild(candle);
  }
}

function blowOutSingleCandle(candleEl) {
  if (candleEl.classList.contains('blown')) return;
  candleEl.classList.add('blown');
  musicBox.playBellNote(783.99 + Math.random() * 250, 0.35, 0.07);
  checkAllCandlesBlown();
}

function blowOutAllCandles() {
  const candles = document.querySelectorAll('#candles-row .candle');
  candles.forEach((c, idx) => {
    setTimeout(() => {
      c.classList.add('blown');
      if (idx === candles.length - 1) checkAllCandlesBlown();
    }, idx * 110);
  });
}

function checkAllCandlesBlown() {
  const remaining = document.querySelectorAll('#candles-row .candle:not(.blown)');
  if (remaining.length === 0) {
    const banner = document.getElementById('wish-revealed-banner');
    banner.classList.add('active');
    musicBox.playSparkleChord();
    fireworks.grandSalute();
  }
}

let micStream = null;
async function enableMicBlowDetection() {
  const micBtn = document.getElementById('btn-mic-blow');
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    blowOutAllCandles();
    return;
  }

  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    micBtn.textContent = '🎙️ Blow Gently Into Mic Now...';

    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const source = audioCtx.createMediaStreamSource(micStream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);

    const data = new Uint8Array(analyser.frequencyBinCount);

    const checkVolume = () => {
      if (!micStream) return;
      analyser.getByteFrequencyData(data);
      const avg = data.reduce((a, b) => a + b, 0) / data.length;

      if (avg > 48) {
        blowOutAllCandles();
        micStream.getTracks().forEach((t) => t.stop());
        micStream = null;
        micBtn.textContent = '✨ Candles Blown! ✨';
        audioCtx.close();
        return;
      }
      requestAnimationFrame(checkVolume);
    };

    checkVolume();
  } catch (err) {
    // Fallback if mic permission declined in sandbox/browser
    blowOutAllCandles();
  }
}

/* ============================================================================
   8. Visitor Wishes Wall (Merged Config + Visitor Submissions)
   ============================================================================ */
function getLocalVisitorWishes() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_WISHES_KEY) || '[]');
  } catch {
    return [];
  }
}

function renderWishesList(baseItems) {
  const grid = document.getElementById('wishes-grid');
  const visitorItems = getLocalVisitorWishes();
  const combined = [...baseItems, ...visitorItems];

  grid.innerHTML = combined
    .map((w) => {
      const initial = (w.author || 'G').trim().charAt(0).toUpperCase();
      return `
      <div class="wish-card">
        <p class="wish-msg">"${escapeHtml(w.message)}"</p>
        <div class="wish-author-row">
          <div class="wish-avatar">${escapeHtml(initial)}</div>
          <div class="wish-author-meta">
            <strong>${escapeHtml(w.author)}</strong>
            <span>${escapeHtml(w.relation || 'Celebration Guest')}</span>
          </div>
        </div>
      </div>`;
    })
    .join('');
}

/* ============================================================================
   9. Event Listeners & Lifecycle Initialization
   ============================================================================ */
document.addEventListener('DOMContentLoaded', async () => {
  const { config, source } = await loadSiteConfig();
  renderSite(config, source);
  initAmbientCanvas(config.meta?.theme);

  // Scroll Reveal Observer
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
        }
      });
    },
    { threshold: 0.14 }
  );
  document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

  // Music Toggle Button
  const musicBtn = document.getElementById('music-toggle-btn');
  const musicLabel = document.getElementById('music-btn-label');
  musicBtn.addEventListener('click', () => {
    const playing = musicBox.toggle();
    musicBtn.classList.toggle('playing', playing);
    musicLabel.textContent = playing ? 'Pause Melody' : 'Play Melody';
  });

  // Fireworks Trigger Button
  document.getElementById('celebrate-now-btn').addEventListener('click', () => {
    musicBox.playSparkleChord();
    fireworks.grandSalute();
  });

  // Envelope Wax Seal Unveil
  const envelopeBox = document.getElementById('luxury-envelope');
  const envelopeOverlay = document.getElementById('envelope-overlay');
  envelopeBox.addEventListener('click', () => {
    if (envelopeBox.classList.contains('opening')) return;
    envelopeBox.classList.add('opening');
    musicBox.playSparkleChord();

    if (APP_CONFIG?.meta?.theme?.enableMusic !== false) {
      setTimeout(() => {
        musicBox.startMelody();
        musicBtn.classList.add('playing');
        musicLabel.textContent = 'Pause Melody';
      }, 650);
    }

    setTimeout(() => {
      envelopeOverlay.classList.add('opened');
      fireworks.grandSalute();
    }, 1050);
  });

  // Cake Controls
  document.getElementById('btn-blow-all').addEventListener('click', () => blowOutAllCandles());
  document.getElementById('btn-mic-blow').addEventListener('click', () => enableMicBlowDetection());
  document.getElementById('btn-relight').addEventListener('click', () => {
    renderCandles(Number(APP_CONFIG?.cake?.candleCount) || 5);
  });

  // Gift Box Unwrap
  const giftBox = document.getElementById('gift-box-interactive');
  const giftReveal = document.getElementById('gift-reveal-card');
  giftBox.addEventListener('click', () => {
    if (giftBox.classList.contains('unwrapped')) return;
    giftBox.classList.add('unwrapped');
    giftReveal.classList.add('active');
    musicBox.playSparkleChord();
    const rect = giftBox.getBoundingClientRect();
    fireworks.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 95);
  });

  // Visitor Wish Submission
  const wishForm = document.getElementById('visitor-wish-form');
  wishForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const author = document.getElementById('wish-input-name').value.trim();
    const relation = document.getElementById('wish-input-relation').value.trim();
    const message = document.getElementById('wish-input-message').value.trim();
    if (!author || !message) return;

    const current = getLocalVisitorWishes();
    current.push({
      id: `vw-${Date.now()}`,
      author,
      relation: relation || 'Friend',
      message
    });
    localStorage.setItem(LOCAL_WISHES_KEY, JSON.stringify(current));
    renderWishesList(APP_CONFIG?.wishesWall?.items || []);
    wishForm.reset();
    musicBox.playSparkleChord();
    fireworks.burst(window.innerWidth / 2, window.innerHeight * 0.6, 60);
  });

  // Clear local preview button
  const resetPreviewBtn = document.getElementById('clear-local-preview-btn');
  if (resetPreviewBtn) {
    resetPreviewBtn.addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEY);
      window.location.reload();
    });
  }
});
