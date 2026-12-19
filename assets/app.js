/**
 * ============================================================================
 * Aik-Din — 24-Page Long-Scroll Animated Celebration Engine for A---A
 * STRICT 5-COLOR PALETTE: Red, Black, White, Green, Gold
 * Features:
 * 1. Windows Vista/7 Screensaver-Style 3D Glossy Floating & Bouncing Balloons
 *    active on ALL 24 pages (plus pop-on-click!)
 * 2. 24 Full-Length Pages with Hash Routing (#page-1 .. #page-24)
 * 3. Smart Media Detector: images and direct MP4/WebM files render locally;
 *    Only five explicit TikTok video links use iframes; all other third-party frames stay blocked.
 * 4. Every Single Image is Clickable -> Opens Full-Screen Lightbox
 * 5. 8 Interactive Mini-Games & Widgets across the 24 Pages
 * ============================================================================
 */

const STORAGE_KEY = 'aik_din_config_v3';
const GUESTBOOK_KEY = 'aik_din_wishes_v2';

let CONFIG = null;
let currentPageNum = 1;
let activeGameInterval = null;
let activeCountdownInterval = null;
let activeMemoryCleanup = null;
let activeVideoCarouselCleanup = null;

/* ============================================================================
   1. Smart Auto-Media Link Detector (Image vs YouTube vs Vimeo vs Direct Video)
   ============================================================================ */
function safeMediaUrl(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!url) return '';
  if (/^data:(image|video)\//i.test(url)) return url;
  if (/^(assets\/|\.\/|\.\.\/|\/)/i.test(url)) return url;
  try {
    const parsed = new URL(url, window.location.href);
    return ['http:', 'https:'].includes(parsed.protocol) ? url : '';
  } catch { return ''; }
}

const ALLOWED_TIKTOK_IDS = Object.freeze([
  '7695383954202840323',
  '7609316454269259030',
  '7674152190298131734',
  '7719155967530700054',
  '7664484432111291670'
]);
const ORIGINAL_TIKTOK_CAPTION = 'Replace this public TikTok URL in Admin. TikTok embeds may include a platform watermark.';
const LEGACY_APPROVED_TIKTOK_CAPTION = 'Approved TikTok embed · TikTok controls, branding and watermark may appear.';
// TikTok's official light Embed Player, not the legacy social card. Caption,
// music info, timestamps and related-video end screens stay out of the layout;
// native play/progress/volume/fullscreen controls remain available.
const TIKTOK_PLAYER_PARAMETERS = 'controls=1&progress_bar=1&play_button=1&volume_control=1&fullscreen_button=1&timestamp=0&loop=1&autoplay=0&music_info=0&description=0&rel=0&native_context_menu=0&closed_caption=0&force_muted=0';
const RECOVERED_TIKTOK_MEDIA = Object.freeze([
  ['https://www.tiktok.com/@royalalphabetart/video/7695383954202840323', 'Featured TikTok · Royal Alphabet Art'],
  ['https://www.tiktok.com/@anamevdio1/video/7609316454269259030?lang=en', 'Celebration TikTok · 1'],
  ['https://www.tiktok.com/@lifeline_4646/video/7674152190298131734?lang=en', 'Celebration TikTok · 2'],
  ['https://www.tiktok.com/@pyari_larki96/video/7719155967530700054?lang=en', 'Celebration TikTok · 3'],
  ['https://www.tiktok.com/@musawer217/video/7664484432111291670', 'Celebration TikTok · 5']
].map(([url, title]) => Object.freeze({
  url,
  kind: 'iframe',
  title,
  caption: ORIGINAL_TIKTOK_CAPTION
})));

function tikTokIdForUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || ''), window.location.href);
    if (!/(^|\.)tiktok\.com$/i.test(parsed.hostname)) return '';
    const match = parsed.pathname.match(/^\/(?:@[^/]+\/video\/|embed(?:\/v2)?\/|player\/v1\/)([0-9]+)/i);
    return match ? match[1] : '';
  } catch { return ''; }
}

function allowedTikTokEmbed(rawUrl) {
  const id = tikTokIdForUrl(rawUrl);
  return id && ALLOWED_TIKTOK_IDS.includes(id)
    ? `https://www.tiktok.com/player/v1/${id}?${TIKTOK_PLAYER_PARAMETERS}`
    : '';
}

function migrateGeneratedMedia(page) {
  if (!page || !Array.isArray(page.media)) return;
  // Repair the temporary revision-5 caption without overwriting any custom
  // caption a site owner may have entered for the same allowlisted video.
  page.media.forEach((item) => {
    const id = tikTokIdForUrl(item?.url);
    if (!ALLOWED_TIKTOK_IDS.includes(id) || item.caption !== LEGACY_APPROVED_TIKTOK_CAPTION) return;
    const original = RECOVERED_TIKTOK_MEDIA.find((entry) => tikTokIdForUrl(entry.url) === id);
    if (original) item.caption = original.caption;
  });
  const placeholder = (item) => /^assets\/videos\/birthday-0[1-8]\.mp4$/.test(item?.url || '');
  const first = page.media.findIndex(placeholder);
  if (first < 0) return;
  const hasRecovered = page.media.some((item) => allowedTikTokEmbed(item.url));
  const recovered = hasRecovered ? [] : RECOVERED_TIKTOK_MEDIA.map((item) => ({ ...item }));
  page.media = page.media.filter((item) => !placeholder(item));
  page.media.splice(first, 0, ...recovered);
}

function migrateGeneratedMediaConfig(config) {
  if (Array.isArray(config?.pages)) config.pages.forEach(migrateGeneratedMedia);
  return config;
}

function detectMediaType(rawUrl, hint = 'auto') {
  const url = safeMediaUrl(rawUrl);
  if (!url) return { kind: 'image', src: '' };
  const lower = url.toLowerCase();

  const ytMatch = url.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?[^#]*?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-z0-9_-]{6,})/i);
  if (ytMatch) return { kind: 'external', src: url, provider: 'youtube' };
  const vimeoMatch = lower.match(/(?:player\.)?vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vimeoMatch) return { kind: 'external', src: url, provider: 'vimeo' };
  const driveMatch = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([A-Za-z0-9_-]+)/i);
  if (driveMatch) return { kind: 'external', src: url, provider: 'drive' };
  const tiktokEmbed = allowedTikTokEmbed(url);
  if (tiktokEmbed) return { kind: 'iframe', src: tiktokEmbed, provider: 'tiktok', sourceUrl: url };
  const tiktokMatch = url.match(/tiktok\.com\/(?:@[^/]+\/video\/|embed(?:\/v2)?\/|player\/v1\/)([0-9]+)/i);
  if (tiktokMatch || /^https?:\/\/(?:vm|vt)\.tiktok\.com\//i.test(url)) {
    return { kind: 'external', src: url, provider: 'tiktok' };
  }

  if (/^data:video\//i.test(url)) return { kind: 'video', src: url, provider: 'upload' };
  if (/^data:image\//i.test(url)) return { kind: 'image', src: url, provider: 'upload' };
  if (hint === 'iframe' || hint === 'embed') return { kind: 'external', src: url, provider: 'embed' };
  if (hint === 'video') return { kind: 'video', src: url, provider: 'video' };
  if (hint === 'image') return { kind: 'image', src: url, provider: 'image' };
  let path = lower;
  try { path = new URL(url, window.location.href).pathname.toLowerCase(); } catch {}
  if (/\.(mp4|webm|ogg|mov|m4v|m3u8)$/.test(path)) return { kind: 'video', src: url, provider: 'video' };
  return { kind: 'image', src: url, provider: 'image' };
}

/* ============================================================================
   Dynamic celebration date + text token replacement
   Admin controls meta.birthdayDay / birthdayMonth once — the whole site follows.
   ============================================================================ */
function ordinal(n) {
  const num = Number(n) || 1;
  const s = ['th', 'st', 'nd', 'rd'];
  const v = num % 100;
  return num + (s[(v - 20) % 10] || s[v] || s[0]);
}

function applyTokens(text) {
  if (typeof text !== 'string') return text;
  const meta = (CONFIG && CONFIG.meta) || {};
  const day = ordinal(meta.birthdayDay || 25);
  const month = meta.birthdayMonth || 'December';
  const pages = (CONFIG && CONFIG.pages ? CONFIG.pages.length : 24);
  return text
    .replace(/\{\{day\}\}/g, day)
    .replace(/\{\{daynum\}\}/g, String(meta.birthdayDay || 25))
    .replace(/\{\{month\}\}/g, month)
    .replace(/\{\{pages\}\}/g, String(pages))
    .replace(/\{\{name\}\}/g, meta.recipientName || 'A---A');
}


/* The single Admin date is parsed as local time, avoiding UTC day shifts. */
function celebrationTimestamp() {
  const meta = CONFIG.meta || {};
  const match = String(meta.birthdayDate || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (match) {
    const [, y, m, d, hh = '0', mm = '0', ss = '0'] = match;
    const date = new Date(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss));
    if (date.getFullYear() === Number(y) && date.getMonth() === Number(m) - 1 && date.getDate() === Number(d)) {
      return date.getTime();
    }
  }
  const now = new Date();
  const day = Number(meta.birthdayDay) || 25;
  const monthName = meta.birthdayMonth || 'December';
  const monthIdx = new Date(`${monthName} 1, ${now.getFullYear()}`).getMonth();
  return new Date(now.getFullYear(), monthIdx, day, 0, 0, 0).getTime();
}

function esc(text) {
  return escapeHtml(applyTokens(text));
}

function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* Rizwan becomes R-I-Z-W-A-N. Repeated letters remain valid matching pairs. */
function memoryLetters(recipient) {
  const normalized = String(recipient || '').normalize('NFKD').toUpperCase();
  const letters = Array.from(normalized).filter((char) => /[\p{L}\p{N}]/u.test(char));
  return letters.length ? letters : Array.from('AIKDIN');
}

function shuffled(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function preferredScrollBehavior() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

function siteCopy(key, fallback = '') {
  const value = CONFIG && CONFIG.ui && CONFIG.ui[key];
  return applyTokens(typeof value === 'string' && value.length ? value : fallback);
}

function moduleCopy(page, field, globalKey, fallback = '') {
  const pageValue = page && page.moduleCopy && page.moduleCopy[field];
  const globalValue = CONFIG && CONFIG.ui && CONFIG.ui[globalKey];
  return applyTokens((typeof pageValue === 'string' && pageValue.trim()) ||
    (typeof globalValue === 'string' && globalValue.length) || fallback);
}

function moduleHtml(page, field, globalKey, fallback = '') {
  return escapeHtml(moduleCopy(page, field, globalKey, fallback));
}

const FLORAL_IMAGES = Object.freeze([
  'assets/img/florals/01-crimson.png',
  'assets/img/florals/02-gold.png',
  'assets/img/florals/03-botanical.png',
  'assets/img/florals/04-roses.png',
  'assets/img/florals/05-carnations.png',
  'assets/img/florals/06-wisteria.png'
]);
const FLORAL_AREA_KEYS = Object.freeze(['hero', 'editorial', 'gallery']);
const FLORAL_LAYOUTS = Object.freeze(['center', 'mirror', 'top', 'stagger', 'left', 'right']);
const FLORAL_DEFAULT_OPACITY = Object.freeze({ hero: 0.94, editorial: 0.90, gallery: 0.78 });

function floralFallback(pageIndex, areaIndex) {
  const index = Math.max(0, Number(pageIndex) || 0);
  const area = Math.max(0, Number(areaIndex) || 0);
  return {
    image: FLORAL_IMAGES[(index + area + Math.floor(index / 6) * 2) % FLORAL_IMAGES.length],
    layout: FLORAL_LAYOUTS[(index * 3 + area + Math.floor(index / 4)) % FLORAL_LAYOUTS.length]
  };
}

function floralFor(page, area, pageIndex) {
  const areaIndex = Math.max(0, FLORAL_AREA_KEYS.indexOf(area));
  const fallback = floralFallback(pageIndex, areaIndex);
  const raw = page && page.florals && page.florals[area] && typeof page.florals[area] === 'object'
    ? page.florals[area]
    : {};
  const candidate = String(raw.image || '').trim();
  const image = /^data:(?!image\/)/i.test(candidate) ? '' : safeMediaUrl(candidate);
  const parsedOpacity = Number(raw.opacity);
  const defaultOpacity = FLORAL_DEFAULT_OPACITY[area] ?? 0.70;
  const opacity = raw.opacity == null || raw.opacity === '' || !Number.isFinite(parsedOpacity)
    ? defaultOpacity
    : Math.min(1, Math.max(0.05, parsedOpacity));
  const candidateLayout = String(raw.layout || '');
  return {
    enabled: raw.enabled !== false,
    image: image || fallback.image,
    opacity,
    layout: FLORAL_LAYOUTS.includes(candidateLayout) ? candidateLayout : fallback.layout
  };
}

function floralPanelHtml(page, area, pageIndex, className) {
  const floral = floralFor(page, area, pageIndex);
  if (!floral.enabled || !floral.image) return '';
  const loading = area === 'hero' ? 'eager' : 'lazy';
  const copies = [1, 2].map((copy) => `<img data-floral-copy="${copy}" src="${esc(floral.image)}" alt="" loading="${loading}" decoding="async" />`).join('');
  return `<div class="floral-panel ${esc(className)} floral-layout-${esc(floral.layout)}" data-floral-area="${esc(area)}" data-floral-layout="${esc(floral.layout)}" style="opacity:${floral.opacity.toFixed(2)};" aria-hidden="true">${copies}</div>`;
}

/* ============================================================================
   2. Admin-assigned public/uploaded HTML audio + original Web Audio fallback
   Empty rows use the synthesized instrumentals; balloon/arcade effects stay separate.
   ============================================================================ */
class AikDinSoundEngine {
  constructor() {
    this.ctx = null;
    this.melody = [
      [523.25, 0.32], [523.25, 0.2], [587.33, 0.5], [523.25, 0.5], [698.46, 0.5], [659.25, 0.95],
      [523.25, 0.32], [523.25, 0.2], [587.33, 0.5], [523.25, 0.5], [783.99, 0.5], [698.46, 0.95]
    ];
  }

  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      const resumed = this.ctx.resume();
      if (resumed && resumed.catch) resumed.catch(() => {});
    }
    return this.ctx;
  }

  note(freq, dur = 0.45, vol = 0.09) {
    const ctx = this.init();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  popSound() {
    const ctx = this.init();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(80, now + 0.11);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  fanfare() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => this.note(f, 0.6, 0.09), i * 80);
    });
  }
}

const sfx = new AikDinSoundEngine();
const midiToFreq = (note) => 440 * (2 ** ((note - 69) / 12));
const makeTune = (name, bpm, root, wave, melody, bass = [0, -5, -3, -7], bassEvery = 4, gap = 0.5) =>
  ({ name, bpm, root, wave, melody, bass, bassEvery, gap });

/* One quiet, shared Happy Birthday instrumental that continues across all 24 chapters. */
const MAIN_TUNE = makeTune('Happy Birthday — Shared Wish', 76, 60, 'sine', [
  [0, 0.5], [0, 0.25], [2, 0.75], [0, 0.75], [5, 0.75], [4, 1.5],
  [0, 0.5], [0, 0.25], [2, 0.75], [0, 0.75], [7, 0.75], [5, 1.5],
  [0, 0.5], [0, 0.25], [12, 0.75], [9, 0.75], [5, 0.75], [4, 0.75], [2, 1.5],
  [10, 0.5], [10, 0.25], [9, 0.75], [5, 0.75], [7, 0.75], [5, 1.5]
], [0, -5, -3, -7], 6, 1);

/* Every chapter uses the recognizable Happy Birthday melody, with its own
   gentle browser-generated arrangement. No remote audio is required. */
const BIRTHDAY_MELODY = MAIN_TUNE.melody.map(([offset, beats]) => [offset, beats]);
const BIRTHDAY_ARRANGEMENTS = [
  ['Golden Welcome', 88, 60, 'triangle', [0, -5, -3, -7], 6, 0.8],
  ['Royal Ribbon', 92, 62, 'sine', [0, -3, 5, -5], 4, 0.7],
  ['Midnight Wishes', 76, 57, 'sine', [0, -2, -5, -7], 6, 0.9],
  ['Candle Waltz', 96, 60, 'triangle', [0, 5, -3, -5], 6, 0.7],
  ['Crimson Spark', 100, 64, 'triangle', [0, -5, 3, -2], 4, 0.6],
  ['Green Gold Day', 84, 59, 'sine', [0, 5, -2, -7], 6, 0.8],
  ['Velvet Victory', 80, 55, 'sine', [0, -5, -2, -7], 6, 0.9],
  ['Golden Hour', 90, 62, 'triangle', [0, 5, 7, -5], 4, 0.7],
  ['Letter Light', 94, 60, 'sine', [0, 4, 5, -3], 6, 0.8],
  ['Ten Bright Reasons', 86, 65, 'triangle', [0, 5, -3, -5], 6, 0.8],
  ['Peaceful Protocol', 74, 57, 'sine', [0, -2, -5, -7], 6, 1],
  ['Royal Spin', 98, 60, 'triangle', [0, 6, -3, 5], 4, 0.6],
  ['Twenty Four Stars', 90, 62, 'sine', [0, 5, 7, 12], 6, 0.8],
  ['Falling Confetti', 96, 67, 'triangle', [0, -5, -3, -7], 4, 0.7],
  ['Wish Upon Gold', 82, 60, 'sine', [0, 5, -3, -5], 6, 0.9],
  ['Emerald Echo', 88, 55, 'triangle', [0, -2, 3, -5], 6, 0.8],
  ['Sweet Surprise', 92, 64, 'sine', [0, 5, -5, -3], 4, 0.7],
  ['Cake And Candlelight', 80, 59, 'triangle', [0, -5, -3, -7], 6, 0.9],
  ['Vault Of Wishes', 90, 60, 'sine', [0, 7, -3, 5], 6, 0.8],
  ['Quiet Candle Court', 76, 57, 'sine', [0, -5, -2, -7], 6, 1],
  ['Golden Blessings', 86, 62, 'triangle', [0, 5, 9, -3], 6, 0.8],
  ['Warm Wishing Wall', 78, 60, 'sine', [0, -3, -5, -7], 6, 0.9],
  ['Guestbook Glow', 84, 65, 'triangle', [0, 5, -5, -3], 6, 0.8],
  ['Grand Aik-Din Finale', 100, 60, 'triangle', [0, 7, 12, 0], 6, 1]
];
const CHAPTER_TUNES = BIRTHDAY_ARRANGEMENTS.map(([name, bpm, root, wave, bass, bassEvery, gap]) =>
  makeTune(`Happy Birthday — ${name}`, bpm, root, wave,
    BIRTHDAY_MELODY.map(([offset, beats]) => [offset, beats]), bass, bassEvery, gap)
);

function safeMusicUrl(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!url) return '';
  if (/^data:audio\//i.test(url)) return url;
  if (/^(assets\/|\.\/|\.\.\/|\/)/i.test(url)) return url;
  try {
    const parsed = new URL(url, window.location.href);
    return ['http:', 'https:'].includes(parsed.protocol) ? url : '';
  } catch { return ''; }
}

class AikDinMusicEngine {
  constructor() {
    this.enabled = true;
    this.chapterNumber = 1;
    this.library = {};
    this.playing = { main: false, chapter: false };
    this.userPaused = { main: false, chapter: false };
    this.timers = { main: null, chapter: null };
    this.indices = { main: 0, chapter: 0 };
    this.active = { main: new Set(), chapter: new Set() };
    this.mainGain = null;
    this.chapterGain = null;
    this.audio = { main: null, chapter: null };
    this.audioUrls = { main: '', chapter: '' };
    this.errors = { main: '', chapter: '' };
    this.playTokens = { main: 0, chapter: 0 };
    this.hasAutoStarted = false;
    this.onChange = null;
  }

  configure(library) {
    const previous = ['main', 'chapter'].map((track) => ({
      track,
      url: this.audioUrls[track],
      playing: this.playing[track]
    }));
    this.library = library && typeof library === 'object' ? library : {};
    previous.forEach(({ track, url: previousUrl, playing }) => {
      const nextUrl = safeMusicUrl(this.getTrack(track)?.url);
      // audioUrls also catches an in-place config edit made by a draft preview.
      if (previousUrl !== nextUrl) {
        this.haltTrack(track);
        this.clearAudio(track);
        this.errors[track] = '';
        if (playing && this.enabled) this.startTrack(track, false);
      }
    });
    this.emit();
  }

  getTrack(track) {
    if (track === 'main') {
      const main = this.library.main;
      return main && typeof main === 'object' ? main : null;
    }
    const chapters = Array.isArray(this.library.chapters) ? this.library.chapters : [];
    const chapter = chapters[this.chapterNumber - 1];
    return chapter && typeof chapter === 'object' ? chapter : null;
  }

  init() {
    const ctx = sfx.init();
    if (!ctx) return null;
    if (!this.mainGain) {
      this.mainGain = ctx.createGain();
      this.chapterGain = ctx.createGain();
      this.mainGain.gain.value = 0.48;
      this.chapterGain.gain.value = 0.78;
      this.mainGain.connect(ctx.destination);
      this.chapterGain.connect(ctx.destination);
    }
    return ctx;
  }

  emit() {
    if (typeof this.onChange === 'function') this.onChange(this.getState());
  }

  getState() {
    const fallbackChapter = CHAPTER_TUNES[this.chapterNumber - 1] || CHAPTER_TUNES[0];
    const chapterTrack = this.getTrack('chapter');
    const mainTrack = this.getTrack('main');
    const chapterUrl = safeMusicUrl(chapterTrack?.url);
    const mainUrl = safeMusicUrl(mainTrack?.url);
    return {
      chapterPlaying: this.playing.chapter,
      mainPlaying: this.playing.main,
      chapterUserPaused: this.userPaused.chapter,
      mainUserPaused: this.userPaused.main,
      chapterNumber: this.chapterNumber,
      chapterTune: String(chapterTrack?.name || '').trim() || (chapterUrl ? 'Chapter audio' : fallbackChapter.name),
      mainTune: String(mainTrack?.name || '').trim() || (mainUrl ? 'Shared main audio' : MAIN_TUNE.name),
      chapterUrl,
      mainUrl,
      chapterKind: chapterUrl ? 'audio' : 'synth',
      mainKind: mainUrl ? 'audio' : 'synth',
      chapterCredit: chapterUrl ? String(chapterTrack.credit || '') : '',
      mainCredit: mainUrl ? String(mainTrack.credit || '') : '',
      chapterError: this.errors.chapter,
      mainError: this.errors.main,
      enabled: this.enabled
    };
  }

  clearAudio(track) {
    const audio = this.audio[track];
    if (audio) {
      try { audio.pause(); } catch {}
      try { audio.removeAttribute('src'); } catch {}
    }
    this.audio[track] = null;
    this.audioUrls[track] = '';
  }

  audioFor(track, url) {
    if (this.audio[track] && this.audioUrls[track] === url) return this.audio[track];
    this.clearAudio(track);
    const audio = document.createElement('audio');
    audio.preload = 'auto';
    audio.loop = true;
    audio.volume = track === 'main' ? 0.72 : 0.90;
    audio.src = url;
    audio.addEventListener('error', () => {
      if (this.audio[track] !== audio) return;
      this.playing[track] = false;
      this.errors[track] = 'This audio URL could not be loaded. Check the direct link and its public permissions.';
      this.emit();
    });
    audio.addEventListener('ended', () => {
      if (this.audio[track] !== audio) return;
      this.playing[track] = false;
      this.emit();
    });
    this.audio[track] = audio;
    this.audioUrls[track] = url;
    return audio;
  }

  failPlayback(track, token, error) {
    if (token !== this.playTokens[track]) return;
    this.playing[track] = false;
    const reason = error && error.name === 'NotAllowedError'
      ? 'The browser blocked playback. Press the music button again.'
      : 'Playback failed. Check that this is a direct, public audio file URL.';
    this.errors[track] = reason;
    this.emit();
  }

  tone(track, freq, duration, volume, wave) {
    const ctx = this.ctx || sfx.ctx;
    const destination = track === 'main' ? this.mainGain : this.chapterGain;
    if (!ctx || !destination) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.06, duration));
    osc.connect(gain);
    gain.connect(destination);
    this.active[track].add(osc);
    osc.onended = () => this.active[track].delete(osc);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  scheduleTrack(track) {
    if (!this.playing[track] || !this.enabled || safeMusicUrl(this.getTrack(track)?.url)) return;
    const tune = track === 'main' ? MAIN_TUNE : (CHAPTER_TUNES[this.chapterNumber - 1] || CHAPTER_TUNES[0]);
    const index = this.indices[track];
    const [offset, beats] = tune.melody[index];
    const beatSeconds = 60 / tune.bpm;
    const stepSeconds = beats * beatSeconds;
    this.tone(track, midiToFreq(tune.root + offset), Math.max(0.09, stepSeconds * 0.82), 0.18, tune.wave);
    if (index % tune.bassEvery === 0) {
      const bassIndex = Math.floor(index / tune.bassEvery) % tune.bass.length;
      this.tone(track, midiToFreq(tune.root + tune.bass[bassIndex] - 12), Math.min(1.8, stepSeconds * tune.bassEvery * 0.8), 0.075, 'sine');
    }
    this.indices[track] = (index + 1) % tune.melody.length;
    const loopGap = this.indices[track] === 0 ? tune.gap * beatSeconds : 0;
    this.timers[track] = setTimeout(() => this.scheduleTrack(track), Math.max(70, (stepSeconds + loopGap) * 1000));
  }

  haltTrack(track) {
    this.playTokens[track] += 1;
    this.playing[track] = false;
    clearTimeout(this.timers[track]);
    this.timers[track] = null;
    this.active[track].forEach((osc) => { try { osc.stop(); } catch {} });
    this.active[track].clear();
    if (this.audio[track]) {
      try { this.audio[track].pause(); } catch {}
    }
  }

  startTrack(track, resume = false) {
    if (!this.enabled) return false;
    // Only one destination may be audible: Shared Main or the current chapter.
    const otherTrack = track === 'main' ? 'chapter' : 'main';
    if (this.playing[otherTrack]) this.haltTrack(otherTrack);
    this.haltTrack(track);
    const token = ++this.playTokens[track];
    this.errors[track] = '';
    const url = safeMusicUrl(this.getTrack(track)?.url);
    this.playing[track] = true;

    if (url) {
      const audio = this.audioFor(track, url);
      if (!resume) {
        try { audio.currentTime = 0; } catch {}
      }
      this.emit();
      try {
        const playback = audio.play();
        if (playback && typeof playback.then === 'function') {
          playback.then(() => {
            if (token === this.playTokens[track]) this.emit();
          }).catch((error) => this.failPlayback(track, token, error));
        }
      } catch (error) {
        this.failPlayback(track, token, error);
      }
      return true;
    }

    if (!this.init()) {
      this.playing[track] = false;
      this.errors[track] = 'Audio is not supported by this browser.';
      this.emit();
      return false;
    }
    if (!resume) this.indices[track] = 0;
    this.scheduleTrack(track);
    this.emit();
    return true;
  }

  toggleTrack(track) {
    if (this.playing[track]) {
      this.userPaused[track] = true;
      this.haltTrack(track);
      // Chapter pause returns to the default Main unless Main was manually paused.
      if (track === 'chapter' && !this.userPaused.main) this.startTrack('main', true);
      this.emit();
      return false;
    }
    this.userPaused[track] = false;
    // An explicit Main choice keeps the chapter paused during later navigation.
    if (track === 'main') this.userPaused.chapter = true;
    return this.startTrack(track, true);
  }

  autoStart() {
    if (!this.enabled || this.hasAutoStarted) return false;
    this.hasAutoStarted = true;
    // The first valid gesture starts Main only. Chapter music is always manual.
    if (this.playing.main || this.playing.chapter || this.userPaused.main) return false;
    return this.startTrack('main', false);
  }

  setChapter(number) {
    const next = Math.min(24, Math.max(1, Number(number) || 1));
    if (next === this.chapterNumber) {
      this.emit();
      return;
    }
    const wasPlaying = this.playing.chapter;
    this.chapterNumber = next;
    this.indices.chapter = 0;
    this.haltTrack('chapter');
    this.clearAudio('chapter');
    this.errors.chapter = '';
    if (wasPlaying) {
      this.userPaused.chapter = false;
      this.startTrack('chapter', false);
    } else this.emit();
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) {
      this.haltTrack('main');
      this.haltTrack('chapter');
    }
    this.emit();
  }
}

const musicEngine = new AikDinMusicEngine();

/* ============================================================================
   3. Windows Screensaver Style 3D Glossy Balloons Engine (All 24 Pages!)
   Strictly in the 5 Colors: Red, Black, White, Green, Gold
   ============================================================================ */
class WindowsScreensaverBalloons {
  constructor() {
    this.canvas = document.getElementById('balloons-canvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.balloons = [];
    this.enabled = true;
    this.poppable = true;
    this.speedMult = 1.0;

    // Only the approved five colours; transparency creates the softer shades.
    this.styles = [
      { name: 'red',   a1: '#D90429', a1d: '#D90429', a2: '#D90429', a2d: '#080808', hi: '#FFFFFF' },
      { name: 'gold',  a1: '#D4AF37', a1d: '#D4AF37', a2: '#D4AF37', a2d: '#080808', hi: '#FFFFFF' },
      { name: 'green', a1: '#008751', a1d: '#008751', a2: '#008751', a2d: '#080808', hi: '#FFFFFF' },
      { name: 'white', a1: '#FFFFFF', a1d: '#FFFFFF', a2: '#FFFFFF', a2d: '#080808', hi: '#FFFFFF' },
      { name: 'black', a1: '#080808', a1d: '#080808', a2: '#080808', a2d: '#080808', hi: '#FFFFFF' }
    ];
    this.motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    if (this.canvas) {
      this.resize();
      window.addEventListener('resize', () => this.resize());
      const motionChanged = () => {
        cancelAnimationFrame(this.frame);
        this._animating = false;
        this.animate();
      };
      if (this.motionQuery.addEventListener) this.motionQuery.addEventListener('change', motionChanged);
      else if (this.motionQuery.addListener) this.motionQuery.addListener(motionChanged);
      this.bindPopClick();
    }
  }

  resize() {
    if (!this.canvas) return;
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  configure(balloonCfg = {}) {
    this.enabled = balloonCfg.enabled !== false;
    this.poppable = balloonCfg.poppable !== false;
    this.speedMult = Number(balloonCfg.speed) || 1.0;
    const count = Math.min(40, Math.max(5, Number(balloonCfg.count) || 14));
    this.maxBalloons = count;

    this.balloons = [];
    for (let i = 0; i < count; i++) {
      this.balloons.push(this.createBalloon(true));
    }
    if (!this._animating) {
      this._animating = true;
      this.animate();
    }
  }

  createBalloon(randomY = false) {
    const w = window.innerWidth || 1200;
    const h = window.innerHeight || 800;
    const r = Math.random() * 18 + 30; // 30px - 48px plump 3D sphere/oval
    const style = this.styles[Math.floor(Math.random() * this.styles.length)];
    return {
      x: Math.random() * (w - r * 2) + r,
      y: randomY ? Math.random() * h : h + r * 2,
      vx: ((Math.random() - 0.5) * 1.7 || 0.7) * this.speedMult,
      vy: -(Math.random() * 1.15 + 0.65) * this.speedMult,
      r,
      style,
      wobble: Math.random() * Math.PI * 2,
      wobbleSpeed: Math.random() * 0.03 + 0.015
    };
  }

  bindPopClick() {
    window.addEventListener('click', (e) => {
      if (!this.enabled || !this.poppable) return;
      // Do not intercept clicks on interactive UI elements
      const target = e.target && e.target.closest ? e.target : document.body;
      if (target.closest('button, a, input, select, textarea, video, .clickable-photo, .mem-tile')) {
        return;
      }
      const mx = e.clientX;
      const my = e.clientY;
      for (let i = this.balloons.length - 1; i >= 0; i--) {
        const b = this.balloons[i];
        const dx = mx - b.x;
        const dy = my - b.y;
        if (dx * dx + dy * dy <= b.r * b.r * 1.2) {
          sfx.popSound();
          this.popBalloon(i, b);
          break;
        }
      }
    });
  }

  drawGlossyBalloon(ctx, b) {
    const { x, y, r, style, wobble } = b;
    const rx = r * 0.94;
    const ry = r * 1.12;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(wobble) * 0.06);

    /* 1. Faint wavy ribbon string */
    ctx.beginPath();
    ctx.moveTo(0, ry + 4);
    ctx.bezierCurveTo(
      Math.sin(wobble) * 10, ry + 24,
      -Math.sin(wobble) * 10, ry + 46,
      Math.sin(wobble) * 5, ry + 66
    );
    ctx.strokeStyle = style.a1;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.12;
    ctx.stroke();

    /* 2. Extra-clear glass: text remains readable through every balloon. */
    const body = ctx.createRadialGradient(-rx * 0.3, -ry * 0.34, r * 0.05, 0, 0, ry * 1.15);
    body.addColorStop(0, this.withAlpha(style.a1, 0.20));
    body.addColorStop(0.45, this.withAlpha(style.a2, 0.09));
    body.addColorStop(1, this.withAlpha(style.a2d, 0.025));

    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = body;
    ctx.fill();

    /* 3. A faint rim keeps the glass visible without covering the words. */
    ctx.lineWidth = 1;
    ctx.strokeStyle = this.withAlpha(style.name === 'black' ? style.hi : style.a1, 0.32);
    ctx.stroke();

    /* 5. Soft specular highlight (the classic screensaver glass gleam) */
    const gleam = ctx.createRadialGradient(-rx * 0.36, -ry * 0.4, 0, -rx * 0.36, -ry * 0.4, rx * 0.42);
    gleam.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
    gleam.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.beginPath();
    ctx.ellipse(-rx * 0.36, -ry * 0.4, rx * 0.3, ry * 0.2, -0.55, 0, Math.PI * 2);
    ctx.fillStyle = gleam;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(-rx * 0.22, -ry * 0.52, r * 0.04, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fill();

    /* 6. Translucent tie knot */
    ctx.globalAlpha = 0.16;
    ctx.beginPath();
    ctx.moveTo(-4, ry - 1);
    ctx.lineTo(4, ry - 1);
    ctx.lineTo(0, ry + 6);
    ctx.closePath();
    ctx.fillStyle = style.a1;
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  /** One pop => three brand-new balloons + a full-screen colour explosion */
  popBalloon(index, balloon) {
    const cap = Math.min(46, this.maxBalloons + 18);
    const make = () => {
      const nb = this.createBalloon(false);
      nb.x = balloon.x + (Math.random() - 0.5) * 80;
      nb.y = balloon.y + (Math.random() - 0.5) * 60;
      return nb;
    };
    this.balloons[index] = make();
    for (let k = 0; k < 2; k++) {
      if (this.balloons.length < cap) this.balloons.push(make());
    }
    fireworks.burst(balloon.x, balloon.y, 90, true);
  }

  withAlpha(hex, alpha) {
    const h = String(hex).replace('#', '');
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    const num = parseInt(full, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const bl = num & 255;
    return `rgba(${r}, ${g}, ${bl}, ${alpha})`;
  }

  animate() {
    if (!this.ctx) return;
    const w = this.canvas.width;
    const h = this.canvas.height;
    this.ctx.clearRect(0, 0, w, h);

    if (this.motionQuery.matches) {
      this._animating = false;
      if (this.enabled) this.balloons.forEach((balloon) => this.drawGlossyBalloon(this.ctx, balloon));
      return;
    }
    this._animating = true;

    if (this.enabled) {
      // Soft balloon-to-balloon elastic bounce (just like Windows 3D Balloons screensaver!)
      for (let i = 0; i < this.balloons.length; i++) {
        const a = this.balloons[i];
        a.wobble += a.wobbleSpeed;
        a.x += a.vx + Math.sin(a.wobble) * 0.35;
        a.y += a.vy;

        // Bounce off left/right screen edges
        if (a.x - a.r < 0) {
          a.x = a.r;
          a.vx = Math.abs(a.vx);
        } else if (a.x + a.r > w) {
          a.x = w - a.r;
          a.vx = -Math.abs(a.vx);
        }

        // Elastic bounce off the top edge (true Windows Screensaver behaviour)
        if (a.y - a.r * 1.1 < 0) {
          a.y = a.r * 1.1;
          a.vy = Math.abs(a.vy) * 0.92;
        }

        // Elastic bounce off the bottom edge so balloons stay in view forever
        if (a.y + a.r * 1.1 > h) {
          a.y = h - a.r * 1.1;
          a.vy = -Math.abs(a.vy) * 0.92;
        }

        for (let j = i + 1; j < this.balloons.length; j++) {
          const b = this.balloons[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minDist = a.r + b.r;
          const distSq = dx * dx + dy * dy;
          if (distSq > 0 && distSq < minDist * minDist) {
            const dist = Math.sqrt(distSq);
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = (minDist - dist) * 0.5;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;
            const swapVx = a.vx;
            a.vx = b.vx;
            b.vx = swapVx;
          }
        }

        this.drawGlossyBalloon(this.ctx, a);
      }
    }

    this.frame = requestAnimationFrame(() => this.animate());
  }
}

const balloonsEngine = new WindowsScreensaverBalloons();

/* ============================================================================
   4. Strictly 5-Color Celebration Fireworks Engine
   ============================================================================ */
class FiveColorFireworks {
  constructor() {
    this.canvas = document.getElementById('fireworks-canvas');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.particles = [];
    this.running = false;
    this.colors = ['#D90429', '#080808', '#FFFFFF', '#008751', '#D4AF37'];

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

  burst(x, y, count = 65, fullScreen = false) {
    if (!this.ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const W = this.canvas.width;
    const H = this.canvas.height;

    for (let i = 0; i < count; i++) {
      if (fullScreen) {
        /* one pop floods the whole screen with colour */
        const sx = Math.random() * W;
        const sy = Math.random() * H * 0.85;
        this.particles.push({
          x: sx,
          y: sy,
          vx: (Math.random() - 0.5) * 6,
          vy: (Math.random() - 0.5) * 6 - 1.4,
          size: Math.random() * 9 + 4,
          w: Math.random() * 7 + 3,
          h: Math.random() * 12 + 5,
          spin: (Math.random() - 0.5) * 0.28,
          rot: Math.random() * Math.PI,
          shape: Math.random() > 0.45 ? 'strip' : 'dot',
          color: this.colors[Math.floor(Math.random() * this.colors.length)],
          alpha: 1,
          decay: Math.random() * 0.006 + 0.004
        });
      } else {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
        const spd = Math.random() * 6 + 2;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1,
          size: Math.random() * 4.5 + 2.5,
          w: 4, h: 4, rot: 0, spin: 0, shape: 'dot',
          color: this.colors[Math.floor(Math.random() * this.colors.length)],
          alpha: 1,
          decay: Math.random() * 0.015 + 0.012
        });
      }
    }
    if (!this.running) {
      this.running = true;
      this.loop();
    }
  }

  salute() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.burst(w * 0.5, h * 0.32, 85);
    setTimeout(() => this.burst(w * 0.25, h * 0.4, 65), 250);
    setTimeout(() => this.burst(w * 0.75, h * 0.38, 65), 500);
  }

  loop() {
    if (!this.ctx) return;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.09;
      p.alpha -= p.decay;
      if (p.alpha <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      this.ctx.globalAlpha = p.alpha;
      this.ctx.fillStyle = p.color;
      if (p.shape === 'strip') {
        p.rot += p.spin;
        this.ctx.save();
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate(p.rot);
        this.ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        this.ctx.restore();
      } else {
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
        this.ctx.fill();
      }
    }
    this.ctx.globalAlpha = 1;
    if (this.particles.length > 0) requestAnimationFrame(() => this.loop());
    else this.running = false;
  }
}

const fireworks = new FiveColorFireworks();

/* ============================================================================
   5. Centered photo viewer with previous/next and no visible caption/filename
   ============================================================================ */
let lightboxItems = [];
let lightboxIndex = 0;
let lightboxReturnFocus = null;

function updateLightbox() {
  const modal = document.getElementById('image-lightbox');
  const image = document.getElementById('lightbox-img');
  if (!modal || !image || !lightboxItems.length) return;
  lightboxIndex = (lightboxIndex + lightboxItems.length) % lightboxItems.length;
  image.src = lightboxItems[lightboxIndex];
  image.alt = `Photo ${lightboxIndex + 1} of ${lightboxItems.length}`;
  const multiple = lightboxItems.length > 1;
  document.getElementById('lightbox-prev-btn').hidden = !multiple;
  document.getElementById('lightbox-next-btn').hidden = !multiple;
  [-1, 1].forEach((step) => {
    const next = new Image();
    next.src = lightboxItems[(lightboxIndex + step + lightboxItems.length) % lightboxItems.length];
  });
}

function openLightbox(sourceImage) {
  const images = Array.from(document.querySelectorAll('#page-stage .clickable-photo'));
  const index = images.indexOf(sourceImage);
  if (index < 0) return;
  lightboxItems = images.map((img) => img.currentSrc || img.src);
  lightboxIndex = index;
  lightboxReturnFocus = document.activeElement;
  const modal = document.getElementById('image-lightbox');
  modal.classList.add('open');
  document.body.classList.add('lightbox-open');
  updateLightbox();
  document.getElementById('lightbox-close-btn').focus();
}

function closeLightbox(restoreFocus = true) {
  const modal = document.getElementById('image-lightbox');
  if (!modal || !modal.classList.contains('open')) return;
  modal.classList.remove('open');
  document.body.classList.remove('lightbox-open');
  document.getElementById('lightbox-img').removeAttribute('src');
  if (restoreFocus && lightboxReturnFocus && document.contains(lightboxReturnFocus)) lightboxReturnFocus.focus();
  lightboxReturnFocus = null;
}

function stepLightbox(direction) {
  if (lightboxItems.length < 2) return;
  lightboxIndex = (lightboxIndex + direction + lightboxItems.length) % lightboxItems.length;
  updateLightbox();
}

function initLightbox() {
  const modal = document.getElementById('image-lightbox');
  if (!modal || modal.dataset.bound) return;
  modal.dataset.bound = 'true';
  document.getElementById('lightbox-close-btn').addEventListener('click', () => closeLightbox());
  document.getElementById('lightbox-prev-btn').addEventListener('click', () => stepLightbox(-1));
  document.getElementById('lightbox-next-btn').addEventListener('click', () => stepLightbox(1));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeLightbox();
  });
  document.addEventListener('click', (e) => {
    const img = e.target.closest && e.target.closest('.clickable-photo');
    if (img) openLightbox(img);
  });
  document.addEventListener('keydown', (e) => {
    if (!modal.classList.contains('open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') stepLightbox(-1);
    if (e.key === 'ArrowRight') stepLightbox(1);
    if (e.key === 'Tab') {
      const controls = Array.from(modal.querySelectorAll('button:not([hidden])'));
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
}

/* ============================================================================
   6. Five-column photo grid + five-at-a-time direct/allowlisted-TikTok carousel
   ============================================================================ */
function renderMediaGridHTML(mediaItems = [], page = null, pageIndex = 0) {
  const photos = [];
  const videos = [];
  mediaItems.forEach((item) => {
    const detected = detectMediaType(item.url, item.kind || 'auto');
    if (!detected.src) return;
    const entry = { item, detected };
    if (detected.kind === 'image') photos.push(entry);
    // Direct files plus only the five explicitly allowlisted TikTok embeds.
    // Every other third-party frame remains blocked.
    else if (detected.kind === 'video' || detected.kind === 'iframe') videos.push(entry);
  });
  if (!photos.length && !videos.length) return '';

  const photoCards = photos.map(({ item, detected }) => `
    <article class="media-card photo-card">
      <div class="media-thumb-wrap">
        <img class="clickable-photo" src="${esc(detected.src)}"
             alt="${esc(item.title || siteCopy('mediaDefaultTitle', 'Aik-Din Celebration'))}"
             loading="lazy"
             onerror="this.style.opacity=.35;this.setAttribute('data-load-error','true');" />
        <span class="zoom-badge">${esc(siteCopy('mediaZoomBadge', '🔍 Click to Enlarge'))}</span>
      </div>
    </article>`).join('');

  const videoCards = videos.map(({ item, detected }, index) => {
    const visible = index < 5;
    let player = '';
    if (detected.kind === 'iframe') {
      // bindVideoCarousels assigns src only to the responsive visible window.
      player = `<iframe class="media-iframe" data-video-src="${esc(detected.src)}" title="${esc(item.title || 'TikTok video player')}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    } else if (detected.kind === 'video') {
      const poster = safeMediaUrl(item.poster || '');
      const posterAttribute = poster ? ` poster="${esc(poster)}"` : '';
      player = `<video class="media-video-player" src="${esc(detected.src)}"${posterAttribute} controls playsinline preload="metadata" aria-label="${esc(item.title || 'Birthday video')}"></video>`;
    }
    if (!player) return '';
    const provider = detected.kind === 'video' ? 'direct' : (detected.provider || '');
    return `
    <article class="media-card video-card ${detected.provider === 'tiktok' ? 'tiktok-card' : ''} ${visible ? 'active' : ''}" data-video-slide data-media-provider="${esc(provider)}" data-media-kind="${esc(detected.kind)}" aria-hidden="${visible ? 'false' : 'true'}" ${visible ? '' : 'hidden'}>
      <div class="media-thumb-wrap">${player}</div>
    </article>`;
  }).join('');

  const galleryFloral = floralPanelHtml(page, 'gallery', pageIndex, 'gallery-floral-panel');
  return `<div class="media-layout ${photos.length ? 'has-photos' : ''} ${videos.length ? 'has-videos' : ''} ${galleryFloral ? 'has-floral' : ''}">
    ${galleryFloral}
    ${photos.length ? `<section class="photo-column" aria-label="${esc(siteCopy('photoGalleryHeading', 'Birthday photos'))}">
      <div class="media-section-heading"><h3>${esc(siteCopy('photoGalleryHeading', 'Birthday photos'))}</h3></div>
      <div class="photo-grid">${photoCards}</div>
    </section>` : ''}
    ${videos.length ? `<section class="video-column" aria-label="${esc(siteCopy('videoColumnLabel', 'Videos'))}">
      <div class="media-section-heading"><h3>${esc(siteCopy('videoGalleryHeading', 'Birthday videos'))}</h3></div>
      <div class="video-carousel" data-video-carousel tabindex="0" role="region" aria-roledescription="carousel" aria-label="${esc(siteCopy('videoColumnLabel', 'Videos'))}">
        <button type="button" class="video-nav video-prev" data-video-prev aria-label="${esc(siteCopy('videoPrevLabel', 'Previous video'))}">‹</button>
        <div class="video-stage"><div class="video-track" style="--video-visible:5;">${videoCards}</div></div>
        <button type="button" class="video-nav video-next" data-video-next aria-label="${esc(siteCopy('videoNextLabel', 'Next video'))}">›</button>
      </div>
      <p class="sr-only" data-video-status aria-live="polite"></p>
    </section>` : ''}
  </div>`;
}

function videoVisibleCount() {
  const width = window.innerWidth || document.documentElement.clientWidth || 1440;
  if (width >= 1200) return 5;
  if (width >= 960) return 4;
  if (width >= 720) return 3;
  if (width >= 480) return 2;
  return 1;
}

function bindVideoCarousels() {
  // renderPage cleans up the previous page before replacing its DOM. This
  // guard also makes repeated binding on the same page harmless.
  if (activeVideoCarouselCleanup) return;
  const cleanups = [];
  document.querySelectorAll('[data-video-carousel]').forEach((carousel) => {
    if (carousel.dataset.bound === 'true') return;
    const cards = Array.from(carousel.querySelectorAll('[data-video-slide]'));
    const track = carousel.querySelector('.video-track');
    const previous = carousel.querySelector('[data-video-prev]');
    const next = carousel.querySelector('[data-video-next]');
    const status = carousel.parentElement.querySelector('[data-video-status]');
    if (!cards.length || !track || !previous || !next) return;
    let startIndex = 0;

    const activate = (requestedStart) => {
      const visible = Math.min(videoVisibleCount(), cards.length);
      const maxStart = Math.max(0, cards.length - visible);
      const positions = maxStart + 1;
      startIndex = maxStart ? ((requestedStart % positions) + positions) % positions : 0;
      const endIndex = Math.min(cards.length, startIndex + visible);
      cards.forEach((card, cardIndex) => {
        const selected = cardIndex >= startIndex && cardIndex < endIndex;
        card.hidden = !selected;
        card.classList.toggle('active', selected);
        card.setAttribute('aria-hidden', String(!selected));
        card.querySelectorAll('video').forEach((video) => {
          if (!selected) video.pause();
        });
        card.querySelectorAll('iframe').forEach((frame) => {
          if (!selected) frame.removeAttribute('src');
          else if (!frame.hasAttribute('src')) frame.src = frame.dataset.videoSrc;
        });
      });
      track.style.setProperty('--video-visible', String(visible));
      const multiple = cards.length > visible;
      previous.disabled = !multiple;
      next.disabled = !multiple;
      carousel.dataset.videoStart = String(startIndex);
      carousel.dataset.videoVisible = String(visible);
      if (status) status.textContent = `Videos ${startIndex + 1}–${endIndex} of ${cards.length}`;
    };

    previous.addEventListener('click', () => activate(startIndex - 1));
    next.addEventListener('click', () => activate(startIndex + 1));
    carousel.addEventListener('keydown', (event) => {
      if (event.target !== carousel) return;
      if (event.key === 'ArrowLeft') { event.preventDefault(); activate(startIndex - 1); }
      if (event.key === 'ArrowRight') { event.preventDefault(); activate(startIndex + 1); }
    });
    const onResize = () => activate(startIndex);
    window.addEventListener('resize', onResize, { passive: true });
    cleanups.push(() => window.removeEventListener('resize', onResize));
    cleanups.push(() => cards.forEach((card) => {
      card.querySelectorAll('video').forEach((video) => video.pause());
      card.querySelectorAll('iframe').forEach((frame) => frame.removeAttribute('src'));
    }));
    carousel.dataset.bound = 'true';
    activate(0);
  });
  activeVideoCarouselCleanup = () => {
    cleanups.forEach((cleanup) => cleanup());
    activeVideoCarouselCleanup = null;
  };
}

/* ============================================================================
   7. Render Interactive Feature / Game Modules Per Page Type
   ============================================================================ */
function renderInteractiveFeatureHTML(page) {
  const recipientName = CONFIG.meta?.recipientName || 'A---A';
  const recipient = esc(recipientName);
  const TOTAL = CONFIG.pages ? CONFIG.pages.length : 24;
  const memoryCards = memoryLetters(recipientName);
  const memoryPairs = memoryCards.length;

  const timelineHTML = (page.timeline && page.timeline.length)
    ? `<div class="long-section-block"><span class="section-kicker">${esc(siteCopy('timelineLabel', 'In order'))}</span>
         <div class="chapter-timeline">
           ${page.timeline.map((t) => `<div class="timeline-item"><strong>${esc(t[0])}</strong><span>${esc(t[1])}</span></div>`).join('')}
         </div></div>`
    : '';

  const factsHTML = (page.funFacts && page.funFacts.length)
    ? `<div class="long-section-block border-green"><span class="section-kicker">${esc(siteCopy('factsLabel', 'Small details'))}</span>
         <ul class="fact-list">${page.funFacts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></div>`
    : '';

  switch (page.type) {
    case 'hero':
    case 'countdown-page':
      return `
        <div class="long-section-block border-green" style="text-align:center;">
          <h2 class="block-heading">${moduleHtml(page, 'heading', 'countdownHeading', '⏳ The Countdown To Your Chaos')}</h2>
          <p style="margin-bottom:14px;">${moduleHtml(page, 'instructions', 'countdownIntro', 'Time left until we are legally allowed to make this about you:')}</p>
          <div class="countdown-row">
            <div class="cd-card"><strong id="cd-d">00</strong><span>${esc(siteCopy('heroDaysLabel', 'days'))}</span></div>
            <div class="cd-card"><strong id="cd-h">00</strong><span>${esc(siteCopy('heroHoursLabel', 'hrs'))}</span></div>
            <div class="cd-card"><strong id="cd-m">00</strong><span>${esc(siteCopy('heroMinutesLabel', 'min'))}</span></div>
            <div class="cd-card"><strong id="cd-s">00</strong><span>${esc(siteCopy('heroSecondsLabel', 'sec'))}</span></div>
          </div>
          <p id="cd-note" style="color:var(--c-red);font-weight:700;margin-top:10px;"></p>
        </div>`;

    case 'envelope':
      return `
        <div class="long-section-block border-red" style="text-align:center;">
          <h2 class="block-heading">${moduleHtml(page, 'heading', 'envelopeHeading', '✉️ Tap The Seal. Do Not Think About It.')}</h2>
          <div id="interactive-scroll-box" style="max-width:520px;margin:24px auto;padding:38px 26px;border:3px solid var(--c-gold);border-radius:22px;background:var(--c-red);cursor:pointer;transition:transform 0.3s ease;">
            <div style="padding:0 16px;min-width:96px;height:74px;border-radius:999px;background:var(--c-gold);color:var(--c-black);font-family:var(--font-serif);font-size:1.7rem;font-weight:700;display:flex;align-items:center;justify-content:center;margin:0 auto 14px;border:3px solid var(--c-white);">${recipient}</div>
            <h3 style="font-family:var(--font-serif);font-size:2rem;color:var(--c-white);">${esc(siteCopy('envelopeScrollTitle', 'Official Aik-Din Royal Scroll'))}</h3>
            <p id="scroll-reveal-text" style="margin-top:10px;color:var(--c-white);font-weight:600;">${moduleHtml(page, 'instructions', 'envelopeTapText', 'Click here to break the seal & unveil {{name}}’s royal proclamation!')}</p>
          </div>
        </div>`;

    case 'cake-ceremony':
      return `
        <div class="long-section-block">
          <h2 class="block-heading" style="text-align:center;">${moduleHtml(page, 'heading', 'cakeHeading', '🎂 Ceremonial 5-Color Cake For {{name}}')}</h2>
          <p style="text-align:center;margin-bottom:10px;">${moduleHtml(page, 'instructions', 'cakeInstructions', 'Tap each flame — or shout at them with the mic — until the cake gives in.')}</p>
          <div class="royal-cake-box">
            <div id="ceremony-candles" class="cake-candles-wrap">
              ${[1, 2, 3, 4, 5].map(() => `<div class="cake-candle"><div class="cake-flame"></div></div>`).join('')}
            </div>
            <div class="tier-1"></div>
            <div class="tier-2">${esc(siteCopy('cakeTierLabel', 'AIK-DIN ROYAL CAKE'))}</div>
            <div class="tier-3">${recipient}</div>
            <div class="cake-platter"></div>
          </div>
          <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">
            <button id="btn-blow-cake" type="button" class="btn-action red">${moduleHtml(page, 'primaryButton', 'cakeBlowButton', '🌬️ Blow All Candles')}</button>
            <button id="btn-mic-cake" type="button" class="btn-action green">${moduleHtml(page, 'secondaryButton', 'cakeMicButton', '🎙️ Blow With Mic')}</button>
            <button id="btn-relight-cake" type="button" class="btn-action outline">${esc(siteCopy('cakeRelightButton', '🔥 Relight'))}</button>
          </div>
          <p id="cake-wish-msg" style="display:none;text-align:center;margin-top:20px;padding:16px;border:2px solid var(--c-gold);border-radius:14px;color:var(--c-gold);font-family:var(--font-serif);font-size:1.6rem;">
            ${moduleHtml(page, 'successMessage', 'cakeWishMessage', '✨ Happy Birthday {{name}}! May every wish of Aik-Din come true! ✨')}
          </p>
        </div>`;

    case 'game-balloon':
      return `
        <div class="long-section-block border-red">
          <div class="game-arena">
            <h2 class="block-heading">${moduleHtml(page, 'heading', 'balloonGameHeading', '🎈 Pop Everything. Regret Nothing.')}</h2>
            <div class="game-hud">
              <span class="hud-pill">${esc(siteCopy('balloonScoreLabel', 'Score:'))} <strong id="bp-score" style="color:var(--c-gold);">0</strong></span>
              <span class="hud-pill">${esc(siteCopy('balloonTimeLabel', 'Time Left:'))} <strong id="bp-time" style="color:var(--c-red);">30s</strong></span>
            </div>
            <canvas id="bp-game-canvas" width="760" height="380" style="width:100%;max-width:760px;background:#080808;border:2px solid var(--c-gold);border-radius:16px;cursor:crosshair;"></canvas>
            <div style="margin-top:16px;">
              <button id="bp-start-btn" type="button" class="btn-action">${moduleHtml(page, 'primaryButton', 'balloonStartButton', '▶ Start 30s Balloon Challenge')}</button>
            </div>
          </div>
        </div>`;

    case 'game-memory':
      return `
        <div class="long-section-block memory-panel">
          <div class="game-arena">
            <h2 class="block-heading">${moduleHtml(page, 'heading', 'memoryHeading', '🃏 Memory Match: {{name}}’s Letters')}</h2>
            <p class="memory-instructions">${moduleHtml(page, 'instructions', 'memoryInstructions', 'Tap one card to reveal its letter, then tap another to find the match.')}</p>
            <p id="mm-name-sequence" class="memory-name-sequence"></p>
            <div class="game-hud">
              <span class="hud-pill">${esc(siteCopy('memoryMovesLabel', 'Moves:'))} <strong id="mm-moves">0</strong></span>
              <span class="hud-pill">${esc(siteCopy('memoryMatchedLabel', 'Matched:'))} <strong id="mm-pairs">0 / ${memoryPairs}</strong></span>
            </div>
            <div id="mm-board" class="memory-board" role="group" aria-label="Memory letter cards"></div>
            <p id="mm-feedback" class="sr-only" aria-live="polite"></p>
            <button id="mm-reset-btn" type="button" class="btn-action outline">${moduleHtml(page, 'primaryButton', 'memoryResetButton', '🔄 Shuffle Letter Cards')}</button>
          </div>
        </div>`;

    case 'game-catcher':
      return `
        <div class="long-section-block border-green">
          <div class="game-arena">
            <h2 class="block-heading">${moduleHtml(page, 'heading', 'catcherHeading', '🍰 Arcade Game #3: Royal Cake & Gift Catcher')}</h2>
            <p style="margin-bottom:12px;">${moduleHtml(page, 'instructions', 'catcherInstructions', 'Move your mouse or finger inside the arena to catch cakes (🎂 +15) & gifts (🎁 +20) for {{name}}!')}</p>
            <div class="game-hud">
              <span class="hud-pill">${esc(siteCopy('catcherScoreLabel', 'Score:'))} <strong id="cc-score" style="color:var(--c-gold);">0</strong></span>
              <span class="hud-pill">${esc(siteCopy('catcherTimeLabel', 'Time:'))} <strong id="cc-time" style="color:var(--c-green);">30s</strong></span>
            </div>
            <canvas id="cc-canvas" width="760" height="380" style="width:100%;max-width:760px;background:#080808;border:2px solid var(--c-green);border-radius:16px;touch-action:none;"></canvas>
            <div style="margin-top:16px;">
              <button id="cc-start-btn" type="button" class="btn-action green">${moduleHtml(page, 'primaryButton', 'catcherStartButton', '▶ Start Cake Catcher')}</button>
            </div>
          </div>
        </div>`;

    case 'game-wheel':
      return `
        <div class="long-section-block border-red">
          <div class="game-arena">
            <h2 class="block-heading">${moduleHtml(page, 'heading', 'wheelHeading', '🎡 Arcade Game #4: Spin The 5-Color Royal Wheel')}</h2>
            <div style="position:relative;width:300px;height:300px;margin:20px auto;">
              <div style="position:absolute;top:-16px;left:50%;transform:translateX(-50%);z-index:5;font-size:2rem;color:var(--c-gold);">▼</div>
              <canvas id="wheel-canvas" width="300" height="300" style="transition:transform 3.6s cubic-bezier(0.18, 0.89, 0.24, 1);border-radius:50%;border:4px solid var(--c-gold);"></canvas>
            </div>
            <button id="wheel-spin-btn" type="button" class="btn-action red">${moduleHtml(page, 'primaryButton', 'wheelSpinButton', '🎡 Spin For {{name}}')}</button>
            <p id="wheel-result" style="margin-top:18px;font-family:var(--font-serif);font-size:1.6rem;color:var(--c-gold);min-height:2.2rem;"></p>
          </div>
        </div>`;

    case 'game-quiz':
    case 'quiz-page':
      return `
        <div class="long-section-block">
          <div class="game-arena" id="quiz-arena">
            <h2 class="block-heading">${moduleHtml(page, 'heading', 'quizHeading', '🏆 Arcade Game #5: The Aik-Din Celebration Quiz')}</h2>
            <div id="quiz-box" style="max-width:620px;margin:0 auto;"></div>
          </div>
        </div>`;

    case 'game-candles':
      return `
        <div class="long-section-block border-green">
          <div class="game-arena">
            <h2 class="block-heading">${moduleHtml(page, 'heading', 'candlesHeading', '🕯️ Light Every Candle, {{name}}')}</h2>
            <p style="margin-bottom:14px;">${moduleHtml(page, 'instructions', 'candlesInstructions', 'You cannot lose this one. You can only be slow about it.')}</p>
            <div class="game-hud">
              <span class="hud-pill">${esc(siteCopy('candlesLitLabel', 'Lit:'))} <strong id="c24-count" style="color:var(--c-red);">0 / ${TOTAL}</strong></span>
            </div>
            <div id="c24-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(58px,1fr));gap:12px;max-width:680px;margin:18px auto;"></div>
            <button id="c24-reset" type="button" class="btn-action outline">${esc(siteCopy('candlesResetButton', 'Reset {{total}} Candles').replace(/\{\{total\}\}/g, String(TOTAL)))}</button>
          </div>
        </div>`;

    case 'gift-vault':
    case 'game-vault': {
      const customChests = page.moduleData?.giftChests || page.giftChests;
      const chests = (Array.isArray(customChests) ? customChests.filter((item) => item && typeof item === 'object') : []).length
        ? customChests.filter((item) => item && typeof item === 'object')
        : [
        { color: 'red', label: 'Crimson Chest', title: 'Royal Passion', message: `Endless joy for ${recipient}!` },
        { color: 'green', label: 'Emerald Chest', title: 'Royal Peace', message: `Boundless prosperity for ${recipient}!` },
        { color: 'gold', label: 'Golden Chest', title: 'VIP Honor', message: `All 24 chapters shine for ${recipient}!` }
      ];
      return `
        <div class="long-section-block">
          <h2 class="block-heading" style="text-align:center;">${moduleHtml(page, 'heading', 'vaultHeading', '🎁 Four Boxes. You Will Open All Four.')}</h2>
          <div class="media-grid" style="margin-top:20px;">
            ${chests
              .map(
                (c, idx) => `
              <div class="gift-chest-card" data-chest="${idx}" style="border:2px solid var(--c-${c.color === 'red' ? 'red' : c.color === 'green' ? 'green' : 'gold'});border-radius:20px;padding:28px;text-align:center;cursor:pointer;background:#080808;">
                <div style="font-size:3.2rem;margin-bottom:10px;">🎁</div>
                <h3 style="font-family:var(--font-serif);font-size:1.6rem;color:var(--c-gold);">${esc(c.label)}</h3>
                <p class="chest-hint" style="margin-top:8px;font-size:0.9rem;">${esc(siteCopy('vaultClosedHint', 'Tap to Unwrap Surprise'))}</p>
                <div class="chest-secret" style="display:none;margin-top:14px;padding-top:14px;border-top:1px solid var(--c-gold);">
                  <strong style="color:var(--c-gold);display:block;margin-bottom:6px;">${esc(c.title)}</strong>
                  <p>${esc(c.message)}</p>
                </div>
              </div>`
              )
              .join('')}
          </div>
        </div>`;
    }

    case 'game-word':
    case 'game-scramble':
      return `
        <div class="long-section-block border-red">
          <div class="game-arena">
            <h2 class="block-heading">${moduleHtml(page, 'heading', 'scrambleHeading', '🔤 Arcade Game #7: Celebration Word Unscramble')}</h2>
            <p>${moduleHtml(page, 'instructions', 'scrambleInstructions', 'Unscramble the birthday word below:')}</p>
            <div id="ws-scrambled" style="font-family:var(--font-serif);font-size:2.8rem;letter-spacing:0.28em;color:var(--c-gold);margin:18px 0;"></div>
            <p id="ws-hint" style="color:var(--c-white);margin-bottom:14px;"></p>
            <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
              <input id="ws-input" type="text" placeholder="${esc(siteCopy('scramblePlaceholder', 'Type answer...'))}" style="background:#080808;border:2px solid var(--c-gold);color:#FFFFFF;padding:12px 18px;border-radius:99px;font-size:1rem;text-align:center;text-transform:uppercase;" />
              <button id="ws-check-btn" type="button" class="btn-action green">${esc(siteCopy('scrambleCheckButton', 'Check'))}</button>
              <button id="ws-next-btn" type="button" class="btn-action outline">${esc(siteCopy('scrambleNextButton', 'Next Word'))}</button>
            </div>
            <p id="ws-feedback" style="margin-top:14px;font-weight:700;color:var(--c-gold);"></p>
          </div>
        </div>`;

    case 'blessings':
    case 'list-page':
    case 'guestbook-page':
    case 'letter-page':
    case 'gallery-page':
    case 'video-page': {
      const defaultBlessings = [
        'Radiant Health', 'Unstoppable Joy', 'Golden Prosperity', 'Deep Serenity',
        'Bold Courage', 'True Laughter', 'Creative Spark', 'Timeless Grace',
        'Loyal Companions', 'Peaceful Mornings', 'Victorious Goals', 'Sweet Memories',
        'Endless Inspiration', 'Warm Kindness', 'Fearless Dreams', 'Bright Horizons',
        'Inner Strength', 'Pure Gratitude', 'Festive Spirit', 'Abundant Energy',
        'Clear Wisdom', 'Elevated Purpose', 'Unforgettable Celebrations', `A Legendary Year For ${recipient}`
      ];
      const customBlessings = page.moduleData?.blessings;
      const validBlessings = Array.isArray(customBlessings) ? customBlessings.filter((item) => typeof item === 'string') : [];
      const list = validBlessings.length ? validBlessings : defaultBlessings.slice(0, TOTAL);
      return `
        <div class="long-section-block border-red">
          <h2 class="block-heading" style="text-align:center;">${esc(siteCopy('blessingsHeading', '✨ Click Any Of The {{pages}} Blessings To Illuminate').replace(/\{\{pages\}\}/g, String(TOTAL)))}</h2>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px;margin-top:20px;">
            ${list
              .map(
                (b, idx) => `
              <div class="blessing-tile" style="padding:18px;border:1.5px solid var(--c-gold);border-radius:14px;cursor:pointer;text-align:center;transition:all 0.25s ease;">
                <strong style="color:var(--c-gold);display:block;font-size:0.8rem;">${esc(siteCopy('blessingIndexLabel', 'WISH #{{number}}').replace(/\{\{number\}\}/g, String(idx + 1).padStart(2, '0')))}</strong>
                <span style="font-family:var(--font-serif);font-size:1.3rem;">${esc(b)}</span>
              </div>`
              )
              .join('')}
          </div>
        </div>`;
    }

    case 'guestbook':
      return `
        <div class="long-section-block border-green">
          <h2 class="block-heading" style="text-align:center;">${moduleHtml(page, 'heading', 'guestbookHeading', '🥂 Aik-Din Tribute Wall For {{name}}')}</h2>
          <div id="guestbook-cards" class="media-grid" style="margin-bottom:28px;"></div>
          <form id="guestbook-form" style="max-width:600px;margin:0 auto;display:flex;flex-direction:column;gap:12px;">
            <input id="gb-author" type="text" placeholder="${esc(siteCopy('guestbookAuthorPlaceholder', 'Your Title / Initials *'))}" required style="background:#080808;border:2px solid var(--c-gold);color:#FFFFFF;padding:13px 16px;border-radius:12px;" />
            <textarea id="gb-msg" placeholder="${esc(siteCopy('guestbookMessagePlaceholder', 'Write your birthday wish for {{name}}...'))}" required style="background:#080808;border:2px solid var(--c-gold);color:#FFFFFF;padding:13px 16px;border-radius:12px;min-height:95px;"></textarea>
            <button type="submit" class="btn-action">${moduleHtml(page, 'primaryButton', 'guestbookButton', 'Post Wish To Aik-Din Wall')}</button>
          </form>
        </div>`;

    case 'finale':
      return `
        <div class="long-section-block" style="text-align:center;">
          <h2 class="block-heading">${moduleHtml(page, 'heading', 'finaleHeading', '🎆 Launch The Grand 5-Color Finale Sky Show!')}</h2>
          <p style="margin-bottom:22px;">${moduleHtml(page, 'instructions', 'finaleInstructions', 'Celebrate {{name}} with a multi-wave burst of Red, White, Green & Gold fireworks!')}</p>
          <button id="btn-mega-finale" type="button" class="btn-action red" style="font-size:1.05rem;padding:18px 36px;">
            ${moduleHtml(page, 'primaryButton', 'finaleButton', '🎆 Launch Grand Aik-Din Sky Salute For {{name}}')}
          </button>
        </div>`;

    default:
      return '';
  }
}


/* ============================================================================
   Scroll reveal + progress bar (site-wide animation layer)
   ============================================================================ */
let revealObserver = null;
function initScrollReveals() {
  if (!('IntersectionObserver' in window)) {
    document.querySelectorAll('.page-section, .reveal').forEach((el) => el.classList.add('in-view'));
    return;
  }
  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add('in-view');
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -60px 0px' }
    );
  }
  document.querySelectorAll('.page-section, .reveal').forEach((el) => {
    if (!el.classList.contains('in-view')) revealObserver.observe(el);
  });

  if (!initScrollReveals._bound) {
    initScrollReveals._bound = true;
    const sweep = () => {
      const limit = window.innerHeight * 0.94;
      document.querySelectorAll('.page-section:not(.in-view), .reveal:not(.in-view)').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.top < limit) el.classList.add('in-view');
      });
    };
    window.addEventListener('scroll', sweep, { passive: true });
    window.addEventListener('resize', sweep);
    // safety: never leave content invisible
    setTimeout(sweep, 600);
    setTimeout(() => {
      document.querySelectorAll('.page-section, .reveal').forEach((el) => el.classList.add('in-view'));
    }, 2600);
  }
  setTimeout(() => {
    document.querySelectorAll('.page-section:not(.in-view), .reveal:not(.in-view)').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.94) el.classList.add('in-view');
    });
  }, 60);
}


/* ============================================================================
   Cursor-reactive motion layer
   ============================================================================ */
function initCursorLayer() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (window.matchMedia('(hover: none)').matches) return;

  const spot = document.getElementById('cursor-spotlight');
  const dot = document.getElementById('cursor-dot');
  let tx = 0, ty = 0, cx = 0, cy = 0;

  window.addEventListener('mousemove', (e) => {
    tx = e.clientX;
    ty = e.clientY;
    if (spot) {
      spot.style.setProperty('--mx', `${tx}px`);
      spot.style.setProperty('--my', `${ty}px`);
    }
    if (dot) dot.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
    const hot = e.target.closest('a, button, .media-card, .mem-tile, .gift-chest-card, .blessing-tile');
    if (dot) dot.classList.toggle('hot', Boolean(hot));
  }, { passive: true });

  /* subtle parallax tilt on cards following the cursor */
  let current = null;
  document.addEventListener('mousemove', (e) => {
    if (current) {
      current.style.transform = '';
      current = null;
    }
    const card = e.target.closest('.media-card, .cd-card, .gift-chest-card, .mem-tile');
    if (!card) return;
    const r = card.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    card.style.transform = `perspective(760px) rotateX(${(-py * 7).toFixed(2)}deg) rotateY(${(px * 9).toFixed(2)}deg) translateY(-4px)`;
    current = card;
  }, { passive: true });

  /* cursor-following glow inside each section */
  document.addEventListener('mousemove', (e) => {
    const block = e.target.closest('.long-section-block, .page-section');
    if (!block) return;
    const r = block.getBoundingClientRect();
    block.style.setProperty('--gx', `${e.clientX - r.left}px`);
    block.style.setProperty('--gy', `${e.clientY - r.top}px`);
  }, { passive: true });

  requestAnimationFrame(function loop() {
    cx += (tx - cx) * 0.16;
    cy += (ty - cy) * 0.16;
    if (dot) dot.style.left = `${cx}px`, dot.style.top = `${cy}px`;
    requestAnimationFrame(loop);
  });
}

function initScrollProgress() {
  const bar = document.getElementById('scroll-progress');
  if (!bar) return;
  const update = () => {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    bar.style.width = `${max > 0 ? (h.scrollTop / max) * 100 : 0}%`;
  };
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}

function initHeaderBehavior() {
  const header = document.querySelector('.site-header');
  if (!header || header.dataset.scrollBound) return;
  header.dataset.scrollBound = 'true';
  let directionY = Math.max(0, window.scrollY || 0);
  let ticking = false;
  const show = () => header.classList.remove('header-hidden');
  const update = () => {
    ticking = false;
    const y = Math.max(0, window.scrollY || 0);
    const modalOpen = Boolean(document.querySelector('.lightbox-modal.open'));
    if (y < 80 || modalOpen) {
      show();
      directionY = y;
    } else if (y > directionY + 6) {
      header.classList.add('header-hidden');
      directionY = y;
    } else if (y < directionY - 6) {
      show();
      directionY = y;
    }
  };
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }, { passive: true });
  // Pointer movement alone no longer defeats the intentional hide-on-scroll.
  window.addEventListener('pointerdown', show, { passive: true });
  header.addEventListener('focusin', show);
}

/* ============================================================================
   8. Render Full Long Page (1 of 24) + Activate Interactive Logic
   ============================================================================ */
function renderPage(pageNum) {
  if (activeGameInterval) { clearInterval(activeGameInterval); activeGameInterval = null; }
  if (activeCountdownInterval) { clearInterval(activeCountdownInterval); activeCountdownInterval = null; }
  if (activeMemoryCleanup) { activeMemoryCleanup(); activeMemoryCleanup = null; }
  if (activeVideoCarouselCleanup) activeVideoCarouselCleanup();
  closeLightbox(false);

  const total = CONFIG.pages.length;
  currentPageNum = Math.min(total, Math.max(1, Number(pageNum) || 1));
  musicEngine.setChapter(currentPageNum);
  const page = CONFIG.pages[currentPageNum - 1];
  const recipient = esc(CONFIG.meta?.recipientName || 'A---A');
  const dayLabel = `${ordinal(CONFIG.meta?.birthdayDay || 25)} of ${CONFIG.meta?.birthdayMonth || 'December'}`;

  if (window.location.hash !== `#page-${currentPageNum}`) {
    history.replaceState(null, '', `#page-${currentPageNum}`);
  }

  const prevNum = currentPageNum > 1 ? currentPageNum - 1 : total;
  const nextNum = currentPageNum < total ? currentPageNum + 1 : 1;
  const ui = CONFIG.ui || {};

  const timelineHTML = (page.timeline && page.timeline.length)
    ? `<section class="page-section">
         <span class="section-kicker">${esc(ui.timelineLabel || 'In order')}</span>
         <h2 class="block-heading">${esc(ui.timelineHeading || 'How this happened')}</h2>
         <div class="chapter-timeline">
           ${page.timeline.map((t) => `<div class="timeline-item"><strong>${esc(t[0])}</strong><span>${esc(t[1])}</span></div>`).join('')}
         </div>
       </section>`
    : '';

  const factsHTML = (page.funFacts && page.funFacts.length)
    ? `<section class="page-section">
         <span class="section-kicker">${esc(ui.factsLabel || 'Small details')}</span>
         <h2 class="block-heading">${esc(ui.factsHeading || 'Three things worth knowing')}</h2>
         <ul class="fact-list">${page.funFacts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
       </section>`
    : '';

  const paragraphsHTML = (page.paragraphs || []).map((p) => `<p>${esc(p)}</p>`).join('');

  const stage = document.getElementById('page-stage');
  const heroFloral = floralPanelHtml(page, 'hero', currentPageNum - 1, 'hero-floral-panel');
  stage.innerHTML = `
    <article class="chapter">

      <header class="page-hero ${heroFloral ? 'has-floral' : ''}">
        <div class="hero-copy">
          <span class="eyebrow-pill">${esc(page.badge || `Chapter ${currentPageNum} of ${total}`)}</span>
          <h1 class="page-main-title">
            ${esc(page.title)}
            <em>${esc(siteCopy('heroDateLine', '{{day}} of {{month}} — written for {{name}}.'))}</em>
          </h1>
          <p class="page-main-subtitle">${esc(page.subtitle)}</p>
          <div class="hero-countdown" aria-label="${esc(siteCopy('heroCountdownLabel', 'Countdown to the birthday'))}">
            <span class="hc-item"><strong id="hc-d">00</strong> ${esc(siteCopy('heroDaysLabel', 'days'))}</span>
            <span class="hc-dot"></span>
            <span class="hc-item"><strong id="hc-h">00</strong> ${esc(siteCopy('heroHoursLabel', 'hrs'))}</span>
            <span class="hc-dot"></span>
            <span class="hc-item"><strong id="hc-m">00</strong> ${esc(siteCopy('heroMinutesLabel', 'min'))}</span>
            <span class="hc-dot"></span>
            <span class="hc-item"><strong id="hc-s">00</strong> ${esc(siteCopy('heroSecondsLabel', 'sec'))}</span>
            <span class="hc-label">${esc(siteCopy('heroCountdownTail', 'to the big day'))}</span>
          </div>
          <div class="hero-actions">
            <a href="#chapter-interactive" class="btn-action">${esc(ui.heroCta || 'Dive in ↓')}</a>
            <button type="button" class="btn-action outline" id="hero-next">${esc(ui.heroNext || 'Next chapter →')}</button>
          </div>
        </div>
        ${heroFloral}
      </header>

      <section class="page-section" id="chapter-interactive">
        <span class="section-kicker">${esc(ui.interactiveLabel || 'Interactive')}</span>
        ${renderInteractiveFeatureHTML(page)}
      </section>

      <section class="page-section">
        <div class="editorial-grid">
          <div class="editorial-main">
            <span class="section-kicker">${esc(ui.storyLabel || 'Chapter')} ${String(currentPageNum).padStart(2, '0')}</span>
            <h2 class="block-heading">${esc(page.storyTitle || `Celebrating ${recipient}`)}</h2>
            <div class="story-paragraphs">${paragraphsHTML}</div>
            ${page.quote ? `<div class="royal-quote-banner"><blockquote>${esc(page.quote)}</blockquote></div>` : ''}

            ${page.reflection ? `<div style="margin-top:34px;">
              <span class="section-kicker">${esc(ui.reflectionLabel || 'Reflection')}</span>
              <h2 class="block-heading" style="font-size:clamp(1.4rem,2.4vw,1.9rem);">${esc(page.reflection.t)}</h2>
              <div class="reflection-grid">${(page.reflection.p || []).map((t) => `<p>${esc(t)}</p>`).join('')}</div>
            </div>` : ''}

            ${(page.funFacts && page.funFacts.length) ? `<div style="margin-top:34px;">
              <span class="section-kicker">${esc(ui.factsLabel || 'Details')}</span>
              <h2 class="block-heading" style="font-size:clamp(1.4rem,2.4vw,1.9rem);">${esc(ui.factsHeading || 'Three things worth knowing')}</h2>
              <div class="fact-grid">${page.funFacts.map((f) => `<div class="fact-card">${esc(f)}</div>`).join('')}</div>
            </div>` : ''}
          </div>

          <aside class="editorial-rail">
            ${floralPanelHtml(page, 'editorial', currentPageNum - 1, 'editorial-floral-panel')}
            ${(page.timeline && page.timeline.length) ? `<div class="rail-card">
              <h3>${esc(ui.timelineHeading || 'Timeline')}</h3>
              <div class="chapter-timeline">
                ${page.timeline.map((t) => `<div class="timeline-item"><strong>${esc(t[0])}</strong><span>${esc(t[1])}</span></div>`).join('')}
              </div>
            </div>` : ''}
            <div class="rail-card">
              <h3>${esc(ui.chapterAboutHeading || 'This chapter')}</h3>
              <div class="game-hud" style="margin:0;">
                <span class="hud-pill">${esc(ui.chapterWord || 'Chapter')} <strong>${String(currentPageNum).padStart(2, '0')}</strong></span>
                <span class="hud-pill">${esc((page.media || []).length)} ${esc(ui.mediaCountWord || 'media')}</span>
                <span class="hud-pill green">${esc(ui.accentWord || 'accent')}: ${esc(page.accent || 'gold')}</span>
              </div>
              <p class="tiny" style="margin-top:12px;">${esc(page.subtitle)}</p>
            </div>
          </aside>
        </div>
      </section>

      <section class="page-section">
        <span class="section-kicker">${esc(ui.galleryLabel || 'Gallery')}</span>
        <h2 class="block-heading">${esc(ui.galleryHeading || 'Birthday photos & videos')}</h2>
        <p class="page-main-subtitle" style="margin-bottom:0;">${esc(ui.gallerySub || 'Photos open full screen. Use the outside arrows to browse videos without opening a new page.')}</p>
        ${renderMediaGridHTML(page.media || [], page, currentPageNum - 1)}
      </section>

      <section class="page-section">
        <span class="section-kicker">${esc(ui.nextLabel || 'Keep going')}</span>
        <h2 class="block-heading">${esc(ui.nextHeading || 'Next in Aik-Din')}</h2>
        <div class="next-grid">
          ${[1, 2, 3].map((step) => {
            const target = CONFIG.pages[(currentPageNum - 1 + step) % total];
            return `<button type="button" class="next-card" data-goto="${target.id}">
              <span class="next-num">${String(target.id).padStart(2, '0')}</span>
              <strong>${esc(target.title)}</strong>
              <small>${esc((target.reflection && target.reflection.t) || target.storyTitle || '')}</small>
            </button>`;
          }).join('')}
        </div>
      </section>

      <nav class="chapter-endnav" aria-label="Chapter navigation">
        <div class="endnav-pair">
          <button type="button" class="btn-action outline" data-goto="${prevNum}">${esc(ui.prevLabel || '← Previous')}</button>
          <button type="button" class="btn-action" data-goto="${nextNum}">${esc(ui.nextLabel2 || 'Next →')}</button>
        </div>
        <div class="chapter-dots">
          ${CONFIG.pages.map((p) => `<button type="button" class="chapter-dots__dot ${p.id === currentPageNum ? 'active' : ''}" data-goto="${p.id}" title="${esc(p.title)}">${p.id}</button>`).join('')}
        </div>
      </nav>

    </article>
  `;

  bindVideoCarousels();
  stage.querySelectorAll('[data-goto]').forEach((btn) => {
    btn.addEventListener('click', () => {
      renderPage(Number(btn.dataset.goto));
      window.scrollTo({ top: 0, behavior: preferredScrollBehavior() });
    });
  });
  const heroNext = document.getElementById('hero-next');
  if (heroNext) heroNext.addEventListener('click', () => { renderPage(nextNum); window.scrollTo({ top: 0, behavior: preferredScrollBehavior() }); });

  bindPageInteractiveWidgets(page);
  initScrollReveals();
}

/* ============================================================================
   9. Interactive Mini-Games & Ceremony Logic Binding
   ============================================================================ */
function bindPageInteractiveWidgets(page) {
  const recipient = CONFIG.meta?.recipientName || 'A---A';

  // One Admin-date timer updates both countdown layouts without duplicate intervals.
  {
    const tickCountdown = () => {
      const target = celebrationTimestamp();
      const diff = target - Date.now();
      const validFuture = Number.isFinite(target) && diff > 0;
      const values = validFuture ? {
        d: String(Math.floor(diff / 86400000)).padStart(2, '0'),
        h: String(Math.floor((diff / 3600000) % 24)).padStart(2, '0'),
        m: String(Math.floor((diff / 60000) % 60)).padStart(2, '0'),
        s: String(Math.floor((diff / 1000) % 60)).padStart(2, '0')
      } : { d: '00', h: '00', m: '00', s: '00' };
      ['hc', 'cd', 'hd'].forEach((prefix) => {
        Object.entries(values).forEach(([key, value]) => {
          const el = document.getElementById(`${prefix}-${key}`);
          if (el) el.textContent = value;
        });
      });
      const note = document.getElementById('cd-note');
      if (note) note.textContent = validFuture ? '' : moduleCopy(page, 'successMessage', 'countdownToday', 'Today is Aik-Din — Happy Birthday {{name}}!');
    };
    tickCountdown();
    activeCountdownInterval = setInterval(tickCountdown, 1000);
  }

  // Royal Envelope Scroll
  const scrollBox = document.getElementById('interactive-scroll-box');
  if (scrollBox) {
    scrollBox.addEventListener('click', () => {
      sfx.fanfare();
      fireworks.salute();
      scrollBox.style.background = '#008751';
      document.getElementById('scroll-reveal-text').textContent = moduleCopy(page, 'successMessage', 'envelopeRevealedText', '✨ SEAL BROKEN! Hear ye! Today is officially proclaimed Aik-Din in celebration of {{name}}! ✨');
    });
  }

  // Cake Ceremony
  const candlesWrap = document.getElementById('ceremony-candles');
  if (candlesWrap) {
    const checkDone = () => {
      if (!candlesWrap.querySelector('.cake-candle:not(.out)')) {
        document.getElementById('cake-wish-msg').style.display = 'block';
        document.getElementById('cake-wish-msg').textContent = moduleCopy(page, 'successMessage', 'cakeWishMessage', '✨ Happy Birthday {{name}}! May every wish of Aik-Din come true! ✨');
        sfx.fanfare();
        fireworks.salute();
      }
    };
    candlesWrap.querySelectorAll('.cake-candle').forEach((c) => {
      c.addEventListener('click', () => {
        c.classList.add('out');
        sfx.popSound();
        checkDone();
      });
    });
    document.getElementById('btn-blow-cake').addEventListener('click', () => {
      candlesWrap.querySelectorAll('.cake-candle').forEach((c, i) => {
        setTimeout(() => {
          c.classList.add('out');
          if (i === 4) checkDone();
        }, i * 100);
      });
    });
    document.getElementById('btn-relight-cake').addEventListener('click', () => {
      candlesWrap.querySelectorAll('.cake-candle').forEach((c) => c.classList.remove('out'));
      document.getElementById('cake-wish-msg').style.display = 'none';
    });
    document.getElementById('btn-mic-cake').addEventListener('click', async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        document.getElementById('btn-blow-cake').click();
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const ac = new (window.AudioContext || window.webkitAudioContext)();
        const src = ac.createMediaStreamSource(stream);
        const an = ac.createAnalyser();
        an.fftSize = 256;
        src.connect(an);
        const buf = new Uint8Array(an.frequencyBinCount);
        const poll = () => {
          an.getByteFrequencyData(buf);
          const avg = buf.reduce((a, b) => a + b, 0) / buf.length;
          if (avg > 45) {
            document.getElementById('btn-blow-cake').click();
            stream.getTracks().forEach((t) => t.stop());
            ac.close();
          } else requestAnimationFrame(poll);
        };
        poll();
      } catch {
        document.getElementById('btn-blow-cake').click();
      }
    });
  }

  // Game 1: Balloon Pop Frenzy
  const bpCanvas = document.getElementById('bp-game-canvas');
  if (bpCanvas) {
    const ctx = bpCanvas.getContext('2d');
    let score = 0;
    let timeLeft = 30;
    let targets = [];
    let running = false;
    const colors = ['#D90429', '#008751', '#D4AF37', '#FFFFFF'];

    const spawn = () => ({
      x: Math.random() * 680 + 40,
      y: 410,
      r: Math.random() * 14 + 22,
      vy: -(Math.random() * 2.6 + 1.8),
      color: colors[Math.floor(Math.random() * colors.length)]
    });

    const drawLoop = () => {
      if (!running || !document.getElementById('bp-game-canvas')) return;
      ctx.clearRect(0, 0, bpCanvas.width, bpCanvas.height);
      targets.forEach((t, idx) => {
        t.y += t.vy;
        if (t.y < -40) targets[idx] = spawn();
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
        ctx.fillStyle = t.color;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#D4AF37';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(t.x - t.r * 0.3, t.y - t.r * 0.3, t.r * 0.22, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fill();
      });
      requestAnimationFrame(drawLoop);
    };

    bpCanvas.addEventListener('click', (e) => {
      if (!running) return;
      const rect = bpCanvas.getBoundingClientRect();
      const sx = bpCanvas.width / rect.width;
      const sy = bpCanvas.height / rect.height;
      const mx = (e.clientX - rect.left) * sx;
      const my = (e.clientY - rect.top) * sy;
      for (let i = targets.length - 1; i >= 0; i--) {
        const t = targets[i];
        if ((mx - t.x) ** 2 + (my - t.y) ** 2 <= t.r ** 2 * 1.3) {
          score += t.color === '#D4AF37' ? 25 : 10;
          document.getElementById('bp-score').textContent = score;
          sfx.popSound();
          targets[i] = spawn();
          break;
        }
      }
    });

    document.getElementById('bp-start-btn').addEventListener('click', () => {
      score = 0;
      timeLeft = 30;
      document.getElementById('bp-score').textContent = '0';
      document.getElementById('bp-time').textContent = '30s';
      targets = Array.from({ length: 9 }, spawn);
      running = true;
      drawLoop();
      if (activeGameInterval) clearInterval(activeGameInterval);
      activeGameInterval = setInterval(() => {
        timeLeft--;
        const tEl = document.getElementById('bp-time');
        if (tEl) tEl.textContent = `${timeLeft}s`;
        if (timeLeft <= 0) {
          running = false;
          clearInterval(activeGameInterval);
          sfx.fanfare();
          fireworks.salute();
        }
      }, 1000);
    });
  }

  // Game 2: reliable recipient-name letter memory match
  const mmBoard = document.getElementById('mm-board');
  if (mmBoard) {
    const letters = memoryLetters(recipient);
    const totalPairs = letters.length;
    let firstCard = null;
    let lockBoard = false;
    let moves = 0;
    let pairs = 0;
    let mismatchTimer = null;
    let gameVersion = 0;
    const feedback = document.getElementById('mm-feedback');

    document.getElementById('mm-name-sequence').textContent = letters.join('-');
    const columns = Math.min(6, Math.max(2, Math.ceil(Math.sqrt(totalPairs * 2))));
    mmBoard.style.setProperty('--memory-columns', String(columns));

    const revealCard = (tile, reveal) => {
      tile.classList.toggle('flipped', reveal);
      tile.setAttribute('aria-pressed', String(reveal));
      tile.setAttribute('aria-label', reveal ? `Letter ${tile.dataset.letter}` : 'Hidden letter card');
    };

    const setupMemory = () => {
      gameVersion++;
      clearTimeout(mismatchTimer);
      mismatchTimer = null;
      firstCard = null;
      lockBoard = false;
      moves = 0;
      pairs = 0;
      document.getElementById('mm-moves').textContent = '0';
      document.getElementById('mm-pairs').textContent = `0 / ${totalPairs}`;
      feedback.textContent = '';
      const deck = shuffled([...letters, ...letters]);
      mmBoard.innerHTML = deck.map((letter, index) => `
        <button type="button" class="mem-tile" data-letter="${esc(letter)}" data-card="${index}" aria-pressed="false" aria-label="Hidden letter card">
          <span class="mem-tile-inner" aria-hidden="true">
            <span class="mem-tile-face mem-tile-back">✦</span>
            <span class="mem-tile-face mem-tile-front">${esc(letter)}</span>
          </span>
        </button>`).join('');
    };

    mmBoard.onclick = (event) => {
      const tile = event.target.closest && event.target.closest('.mem-tile');
      if (!tile || !mmBoard.contains(tile) || lockBoard || tile.classList.contains('matched') || tile.classList.contains('flipped')) return;
      revealCard(tile, true);
      sfx.note(600, 0.15, 0.06);
      if (!firstCard) {
        firstCard = tile;
        feedback.textContent = `${tile.dataset.letter} revealed. Choose its match.`;
        return;
      }

      const secondCard = tile;
      const first = firstCard;
      moves++;
      lockBoard = true;
      document.getElementById('mm-moves').textContent = String(moves);
      if (first.dataset.letter === secondCard.dataset.letter) {
        first.classList.add('matched');
        secondCard.classList.add('matched');
        first.setAttribute('aria-disabled', 'true');
        secondCard.setAttribute('aria-disabled', 'true');
        pairs++;
        firstCard = null;
        lockBoard = false;
        document.getElementById('mm-pairs').textContent = `${pairs} / ${totalPairs}`;
        feedback.textContent = `${first.dataset.letter} matched.`;
        if (pairs === totalPairs) {
          feedback.textContent = 'Every letter matched. Beautiful work!';
          sfx.fanfare();
          fireworks.salute();
        }
      } else {
        const version = gameVersion;
        feedback.textContent = 'Not a match. Remember these letters.';
        mismatchTimer = setTimeout(() => {
          if (version !== gameVersion) return;
          revealCard(first, false);
          revealCard(secondCard, false);
          firstCard = null;
          lockBoard = false;
          mismatchTimer = null;
          feedback.textContent = 'Cards hidden. Try another pair.';
        }, 850);
      }
    };

    activeMemoryCleanup = () => {
      gameVersion++;
      clearTimeout(mismatchTimer);
      mmBoard.onclick = null;
    };
    setupMemory();
    document.getElementById('mm-reset-btn').onclick = setupMemory;
  }

  // Game 3: Cake & Gift Catcher
  const ccCanvas = document.getElementById('cc-canvas');
  if (ccCanvas) {
    const ctx = ccCanvas.getContext('2d');
    let trayX = 320;
    let score = 0;
    let secs = 30;
    let running = false;
    let items = [];

    const moveTray = (clientX) => {
      const rect = ccCanvas.getBoundingClientRect();
      trayX = ((clientX - rect.left) * (ccCanvas.width / rect.width)) - 55;
      trayX = Math.max(0, Math.min(ccCanvas.width - 110, trayX));
    };
    ccCanvas.addEventListener('mousemove', (e) => moveTray(e.clientX));
    ccCanvas.addEventListener('touchmove', (e) => {
      if (e.touches[0]) moveTray(e.touches[0].clientX);
    });

    const spawnDrop = () => ({
      x: Math.random() * 700 + 30,
      y: -20,
      vy: Math.random() * 2.5 + 2.2,
      emoji: Math.random() > 0.2 ? (Math.random() > 0.5 ? '🎂' : '🎁') : '💥',
      bad: false
    });

    const loop = () => {
      if (!running || !document.getElementById('cc-canvas')) return;
      ctx.clearRect(0, 0, ccCanvas.width, ccCanvas.height);
      // Golden Platter
      ctx.fillStyle = '#D4AF37';
      ctx.fillRect(trayX, 345, 110, 16);
      ctx.strokeStyle = '#FFFFFF';
      ctx.strokeRect(trayX, 345, 110, 16);

      ctx.font = '28px serif';
      items.forEach((it, idx) => {
        it.y += it.vy;
        ctx.fillText(it.emoji, it.x, it.y);
        if (it.y >= 335 && it.y <= 365 && it.x >= trayX - 15 && it.x <= trayX + 110) {
          if (it.emoji === '💥') score = Math.max(0, score - 10);
          else score += 15;
          document.getElementById('cc-score').textContent = score;
          sfx.popSound();
          items[idx] = spawnDrop();
        } else if (it.y > 390) {
          items[idx] = spawnDrop();
        }
      });
      requestAnimationFrame(loop);
    };

    document.getElementById('cc-start-btn').addEventListener('click', () => {
      score = 0;
      secs = 30;
      document.getElementById('cc-score').textContent = '0';
      document.getElementById('cc-time').textContent = '30s';
      items = Array.from({ length: 6 }, spawnDrop);
      running = true;
      loop();
      if (activeGameInterval) clearInterval(activeGameInterval);
      activeGameInterval = setInterval(() => {
        secs--;
        const el = document.getElementById('cc-time');
        if (el) el.textContent = `${secs}s`;
        if (secs <= 0) {
          running = false;
          clearInterval(activeGameInterval);
          sfx.fanfare();
          fireworks.salute();
        }
      }, 1000);
    });
  }

  // Game 4: 5-Color Royal Wheel
  const wheelCanvas = document.getElementById('wheel-canvas');
  if (wheelCanvas) {
    const wctx = wheelCanvas.getContext('2d');
    const defaultSlices = [
      { label: 'GOLDEN YEAR', bg: '#D4AF37', fg: '#080808', msg: `✨ Royal Gold Blessing for ${recipient}: Unstoppable Victory!` },
      { label: 'CRIMSON JOY', bg: '#D90429', fg: '#FFFFFF', msg: `❤️ Crimson Blessing for ${recipient}: Boundless Joy & Passion!` },
      { label: 'EMERALD PEACE', bg: '#008751', fg: '#FFFFFF', msg: `💚 Emerald Blessing for ${recipient}: Prosperity & Serenity!` },
      { label: 'PURE LIGHT', bg: '#FFFFFF', fg: '#080808', msg: `🤍 Pure Light Blessing for ${recipient}: Clarity & Brilliant Milestones!` },
      { label: 'ROYAL CROWN', bg: '#080808', fg: '#D4AF37', msg: `👑 Obsidian Crown Blessing for ${recipient}: Timeless Strength!` }
    ];
    const customSlices = page.moduleData?.wheelSlices;
    const validSlices = Array.isArray(customSlices) ? customSlices.filter((item) => item && typeof item === 'object') : [];
    const slices = validSlices.length
      ? validSlices.map((item, i) => ({
          ...defaultSlices[i % defaultSlices.length],
          ...item,
          msg: applyTokens(item.msg || item.message || defaultSlices[i % defaultSlices.length].msg)
        }))
      : defaultSlices;
    const arc = (Math.PI * 2) / slices.length;
    slices.forEach((s, i) => {
      wctx.beginPath();
      wctx.moveTo(150, 150);
      wctx.arc(150, 150, 146, i * arc, (i + 1) * arc);
      wctx.fillStyle = s.bg;
      wctx.fill();
      wctx.strokeStyle = '#D4AF37';
      wctx.lineWidth = 2;
      wctx.stroke();
      wctx.save();
      wctx.translate(150, 150);
      wctx.rotate(i * arc + arc / 2);
      wctx.fillStyle = s.fg;
      wctx.font = 'bold 12px sans-serif';
      wctx.fillText(s.label, 42, 5);
      wctx.restore();
    });

    let deg = 0;
    document.getElementById('wheel-spin-btn').addEventListener('click', () => {
      deg += 1440 + Math.floor(Math.random() * 360);
      wheelCanvas.style.transform = `rotate(${deg}deg)`;
      sfx.note(523.25, 0.3, 0.08);
      setTimeout(() => {
        const pick = slices[Math.floor(Math.random() * slices.length)];
        document.getElementById('wheel-result').textContent = pick.msg;
        sfx.fanfare();
        fireworks.salute();
      }, 3650);
    });
  }

  // Game 5: Celebration Quiz
  const quizBox = document.getElementById('quiz-box');
  if (quizBox) {
    const defaultQuestions = [
      { q: 'What is the official title of this celebration website?', opts: ['Aik-Din', 'Ordinary Day', 'Midnight Club'], ans: 0 },
      { q: 'Who is the exclusive star celebrated across every chapter?', opts: [recipient, 'Nobody', 'Random Guest'], ans: 0 },
      { q: 'Which 5 signature royal colors power Aik-Din?', opts: ['Red, Black, White, Green & Gold', 'Pink & Blue', 'Grey & Brown'], ans: 0 },
      { q: 'How many full-length celebration chapters are inside Aik-Din?', opts: ['24 Grand Pages', '3 Pages', '10 Pages'], ans: 0 },
      { q: `What do we wish for ${recipient} today?`, opts: ['Health, Joy, Victory & Golden Memories!', 'Homework', 'Traffic Jams'], ans: 0 }
    ];
    const customQuestions = page.moduleData?.quizQuestions;
    const validQuestions = Array.isArray(customQuestions)
      ? customQuestions.filter((item) => item && typeof item.q === 'string' && Array.isArray(item.opts) && item.opts.length > 1 && Number.isInteger(Number(item.ans)) && Number(item.ans) >= 0 && Number(item.ans) < item.opts.length)
      : [];
    const qs = validQuestions.length ? validQuestions : defaultQuestions;
    let qi = 0;
    let qScore = 0;
    const renderQ = () => {
      if (qi >= qs.length) {
        const perfectTitle = siteCopy('quizPerfectHeading', '🏆 Perfect Score: {{score}} / {{total}}!').replace(/\{\{score\}\}/g, String(qScore)).replace(/\{\{total\}\}/g, String(qs.length));
        const perfectCopy = moduleCopy(page, 'successMessage', 'quizPerfectCopy', 'You are an official Aik-Din Champion for {{name}}!');
        quizBox.innerHTML = `<h3 style="font-family:var(--font-serif);font-size:2rem;color:var(--c-gold);margin-bottom:12px;">${escapeHtml(perfectTitle)}</h3><p style="margin-bottom:16px;">${escapeHtml(perfectCopy)}</p><button type="button" id="q-restart" class="btn-action">${escapeHtml(siteCopy('quizRestartButton', 'Play Again'))}</button>`;
        sfx.fanfare();
        fireworks.salute();
        document.getElementById('q-restart').onclick = () => { qi = 0; qScore = 0; renderQ(); };
        return;
      }
      const cur = qs[qi];
      quizBox.innerHTML = `
        <p style="color:var(--c-gold);font-weight:700;margin-bottom:8px;">${escapeHtml(siteCopy('quizProgress', 'Question {{current}} of {{total}}').replace(/\{\{current\}\}/g, String(qi + 1)).replace(/\{\{total\}\}/g, String(qs.length)))}</p>
        <h3 style="font-size:1.35rem;margin-bottom:18px;">${esc(cur.q)}</h3>
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${cur.opts.map((o, idx) => `<button type="button" class="btn-action outline q-opt" data-idx="${idx}" style="justify-content:center;">${esc(o)}</button>`).join('')}
        </div>`;
      quizBox.querySelectorAll('.q-opt').forEach((b) => {
        b.onclick = () => {
          if (Number(b.dataset.idx) === cur.ans) qScore++;
          sfx.popSound();
          qi++;
          renderQ();
        };
      });
    };
    renderQ();
  }

  // Game 6: Light 24 Candles
  const c24Grid = document.getElementById('c24-grid');
  if (c24Grid) {
    const build24 = () => {
      let lit = 0;
      document.getElementById('c24-count').textContent = `0 / ${CONFIG.pages.length}`;
      c24Grid.innerHTML = Array.from(
        { length: 24 },
        (_, i) =>
          `<button type="button" class="c24-btn" style="padding:14px 6px;background:#080808;border:1.5px solid var(--c-gold);border-radius:12px;color:#FFFFFF;cursor:pointer;font-weight:700;">${escapeHtml(siteCopy('candleButtonLabel', '🕯️ #{{number}}').replace(/\{\{number\}\}/g, String(i + 1)))}</button>`
      ).join('');
      c24Grid.querySelectorAll('.c24-btn').forEach((btn) => {
        btn.onclick = () => {
          if (btn.dataset.lit) return;
          btn.dataset.lit = '1';
          btn.style.background = '#D4AF37';
          btn.style.color = '#080808';
          btn.textContent = siteCopy('candleLitButtonLabel', '🔥 LIT');
          lit++;
          sfx.note(440 + lit * 22, 0.2, 0.06);
          document.getElementById('c24-count').textContent = `${lit} / ${CONFIG.pages.length}`;
          if (lit === 24) {
            sfx.fanfare();
            fireworks.salute();
          }
        };
      });
    };
    build24();
    document.getElementById('c24-reset').onclick = build24;
  }

  // Gift Vault Chests
  document.querySelectorAll('.gift-chest-card').forEach((card) => {
    card.addEventListener('click', () => {
      const secret = card.querySelector('.chest-secret');
      secret.style.display = 'block';
      card.querySelector('.chest-hint').textContent = siteCopy('vaultOpenedHint', '✨ Unwrapped! ✨');
      sfx.fanfare();
      fireworks.salute();
    });
  });

  // Game 7: Word Unscramble
  const wsScrambled = document.getElementById('ws-scrambled');
  if (wsScrambled) {
    const defaultWords = [
      { w: 'AIKDIN', h: 'Hint: The official name of this 24-page celebration!' },
      { w: 'BALLOONS', h: 'Hint: Glossy 3D spheres floating on every page!' },
      { w: 'BIRTHDAY', h: `Hint: Today's special occasion for ${recipient}!` },
      { w: 'GOLDEN', h: 'Hint: The royal metallic color in our 5-color palette!' }
    ];
    const customWords = page.moduleData?.wordScramble;
    const validWords = Array.isArray(customWords)
      ? customWords.filter((item) => item && typeof item.w === 'string' && item.w.length && typeof item.h === 'string')
      : [];
    const words = validWords.length ? validWords : defaultWords;
    let wi = 0;
    const loadW = () => {
      const cur = words[wi % words.length];
      wsScrambled.textContent = cur.w.split('').sort(() => Math.random() - 0.5).join('');
      document.getElementById('ws-hint').textContent = applyTokens(cur.h || '');
      document.getElementById('ws-input').value = '';
      document.getElementById('ws-feedback').textContent = '';
    };
    loadW();
    document.getElementById('ws-check-btn').onclick = () => {
      const val = document.getElementById('ws-input').value.trim().toUpperCase().replace(/[^A-Z]/g, '');
      if (val === words[wi % words.length].w) {
        document.getElementById('ws-feedback').textContent = moduleCopy(page, 'successMessage', 'scrambleCorrect', '🎉 Correct! Royal Genius!');
        sfx.fanfare();
        fireworks.salute();
      } else {
        document.getElementById('ws-feedback').textContent = moduleCopy(page, 'failureMessage', 'scrambleRetry', 'Try again! Check the hint above.');
      }
    };
    document.getElementById('ws-next-btn').onclick = () => {
      wi++;
      loadW();
    };
  }

  // Page 22: Blessings Illuminate
  document.querySelectorAll('.blessing-tile').forEach((tile) => {
    tile.addEventListener('click', () => {
      tile.style.background = '#008751';
      tile.style.borderColor = '#FFFFFF';
      sfx.popSound();
    });
  });

  // Page 23: Guestbook Wall
  const gbCards = document.getElementById('guestbook-cards');
  if (gbCards) {
    const renderGB = () => {
      const saved = JSON.parse(localStorage.getItem(GUESTBOOK_KEY) || '[]');
      const all = [...(page.wishes || []), ...saved];
      gbCards.innerHTML = all
        .map(
          (w) => `
        <div style="border:2px solid var(--c-gold);border-radius:18px;padding:22px;background:#080808;">
          <p style="font-style:italic;margin-bottom:12px;">"${esc(w.message)}"</p>
          <strong style="color:var(--c-gold);">${esc(w.author)}</strong>
        </div>`
        )
        .join('');
    };
    renderGB();
    document.getElementById('guestbook-form').onsubmit = (e) => {
      e.preventDefault();
      const author = document.getElementById('gb-author').value.trim();
      const message = document.getElementById('gb-msg').value.trim();
      if (!author || !message) return;
      const saved = JSON.parse(localStorage.getItem(GUESTBOOK_KEY) || '[]');
      saved.push({ author, message });
      localStorage.setItem(GUESTBOOK_KEY, JSON.stringify(saved));
      renderGB();
      e.target.reset();
      sfx.fanfare();
      fireworks.salute();
    };
  }

  // Page 24: Grand Finale Button
  const finaleBtn = document.getElementById('btn-mega-finale');
  if (finaleBtn) {
    finaleBtn.onclick = () => {
      sfx.fanfare();
      fireworks.salute();
      setTimeout(() => fireworks.salute(), 700);
      setTimeout(() => fireworks.salute(), 1400);
    };
  }
}

/* --------------------------------------------------------------------------
   Birthday login keyboard: physical input and on-screen A–Z + numpad share
   the same password field, so Admin's existing gate validation still applies.
   -------------------------------------------------------------------------- */
function buildGateKeyboard() {
  const host = document.getElementById('gate-keyboard');
  if (!host || host.dataset.ready === 'true') return;
  const letters = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  const numbers = Array.from('1234567890');
  const birthdayLetters = new Set(Array.from('HAPPYBIRTHDAY'));
  const keyHtml = (key, label, extra = '') => `<button type="button" class="gate-key${birthdayLetters.has(key) ? ' birthday-key' : ''}${extra}" data-key="${key}" aria-label="${label}">${key}</button>`;
  host.innerHTML = `
    <div class="gate-keyboard-decks">
      <div class="gate-letter-keys" role="group" aria-label="A to Z letter keys">
        ${letters.map((key) => keyHtml(key, `Letter ${key}`)).join('')}
      </div>
      <div class="gate-numpad" role="group" aria-label="Number pad">
        ${numbers.map((key) => keyHtml(key, `Number ${key}`, key === '0' ? ' gate-key-zero' : '')).join('')}
      </div>
    </div>
    <div class="gate-key-actions" role="group" aria-label="Keyboard actions">
      <button type="button" class="gate-key-action" data-key-action="backspace" aria-label="Backspace">⌫ Backspace</button>
      <button type="button" class="gate-key-action" data-key-action="clear">Clear</button>
      <button type="button" class="gate-key-action gate-key-enter" data-key-action="enter">Enter ↵</button>
    </div>`;
  host.dataset.ready = 'true';
}

function bindGateKeyboard() {
  const host = document.getElementById('gate-keyboard');
  if (!host || host.dataset.bound === 'true') return;
  buildGateKeyboard();
  host.dataset.bound = 'true';
  host.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-key], button[data-key-action]');
    if (!button || !host.contains(button)) return;
    const input = document.getElementById('site-gate-input');
    const form = document.getElementById('site-gate-form');
    const error = document.getElementById('site-gate-error');
    if (!input || !form) return;
    const action = button.dataset.keyAction;
    if (action === 'enter') {
      if (typeof form.requestSubmit === 'function') form.requestSubmit();
      else form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      return;
    }
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? start;
    if (button.dataset.key) {
      const key = button.dataset.key;
      input.value = input.value.slice(0, start) + key + input.value.slice(end);
      try { input.setSelectionRange(start + key.length, start + key.length); } catch {}
    } else if (action === 'backspace') {
      const from = start === end ? Math.max(0, start - 1) : start;
      input.value = input.value.slice(0, from) + input.value.slice(end);
      try { input.setSelectionRange(from, from); } catch {}
    } else if (action === 'clear') {
      input.value = '';
      try { input.setSelectionRange(0, 0); } catch {}
    } else {
      return;
    }
    if (error) error.textContent = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

/* ============================================================================
   10. Load Configuration & Boot All 24 Pages
   ============================================================================ */
async function loadConfig() {
  let local = null;
  try { local = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch {}
  const previewDraft = new URLSearchParams(window.location.search).get('preview') === 'draft';
  // Normal visitors always receive the published GitHub config. Only the
  // Admin's explicit Preview draft link may opt into the browser draft.
  if (previewDraft && local) return migrateGeneratedMediaConfig(local);
  try {
    const res = await fetch(`data/config.json?t=${Date.now()}`);
    if (res.ok) return migrateGeneratedMediaConfig(await res.json());
  } catch {}
  // Offline fallback still works, without letting a stale draft hide updates.
  if (local) return migrateGeneratedMediaConfig(local);
  return { meta: { siteName: 'Aik-Din', recipientName: 'A---A' }, pages: [] };
}

document.addEventListener('DOMContentLoaded', async () => {
  CONFIG = await loadConfig();

  /* Apply palette (Red, White & Black lead; Green & Gold accent) */
  const pal = CONFIG.meta?.palette || {};
  const root = document.documentElement;
  if (pal.red) root.style.setProperty('--c-red', pal.red);
  if (pal.black) root.style.setProperty('--c-black', pal.black);
  if (pal.white) root.style.setProperty('--c-white', pal.white);
  if (pal.green) root.style.setProperty('--c-green', pal.green);
  if (pal.gold) root.style.setProperty('--c-gold', pal.gold);

  const siteName = CONFIG.meta?.siteName || 'Aik-Din';
  const recipient = CONFIG.meta?.recipientName || 'A---A';
  const uiCopy = CONFIG.ui || {};
  document.title = applyTokens(CONFIG.meta?.siteTitle || `${siteName} — Celebrating ${recipient}`);
  const description = document.getElementById('site-meta-description');
  if (description && CONFIG.meta?.siteDescription) description.content = applyTokens(CONFIG.meta.siteDescription);
  const logoUrl = CONFIG.meta?.logoUrl || 'assets/logo.svg';
  document.querySelectorAll('[data-logo]').forEach((img) => {
    img.src = logoUrl;
    img.alt = `${siteName} logo`;
  });
  const subline = document.getElementById('header-subline');
  if (subline) subline.textContent = siteCopy('headerSubline', 'Celebrating {{name}}');
  const headerCountdown = document.getElementById('header-countdown');
  if (headerCountdown) {
    headerCountdown.setAttribute('aria-label', siteCopy('heroCountdownLabel', 'Countdown to the birthday'));
    [
      ['hd-days-label', 'heroDaysLabel', 'days'],
      ['hd-hours-label', 'heroHoursLabel', 'hrs'],
      ['hd-minutes-label', 'heroMinutesLabel', 'min'],
      ['hd-seconds-label', 'heroSecondsLabel', 'sec']
    ].forEach(([id, key, fallback]) => {
      const label = document.getElementById(id);
      if (label) label.textContent = siteCopy(key, fallback);
    });
  }
  const curtainName = document.getElementById('curtain-site-name');
  if (curtainName) curtainName.textContent = CONFIG.meta?.logoWordmark || siteName;
  const gateEyebrow = document.getElementById('gate-eyebrow');
  if (gateEyebrow) gateEyebrow.textContent = siteCopy('gateEyebrow', 'Aik-Din • Private Celebration');
  const gateTitleEl = document.querySelector('.gate-title');
  if (gateTitleEl) gateTitleEl.textContent = siteCopy('gateTitle', 'Oi. Password.');
  const gateCopy = document.getElementById('gate-copy');
  if (gateCopy) gateCopy.textContent = siteCopy('gateCopy', 'Private party. Enter the passcode or go and think about what you have done.');
  const gateInput = document.getElementById('site-gate-input');
  if (gateInput) gateInput.placeholder = siteCopy('gateInputPlaceholder', 'Enter passcode');
  const gateButton = document.getElementById('site-gate-submit');
  if (gateButton) gateButton.textContent = siteCopy('gateButton', 'Let me in');
  const gateKeyboardTitle = document.getElementById('gate-keyboard-title');
  if (gateKeyboardTitle) gateKeyboardTitle.textContent = siteCopy('gateKeyboardTitle', 'Birthday RGB Keyboard');
  const gateKeyboardHint = document.getElementById('gate-keyboard-hint');
  if (gateKeyboardHint) gateKeyboardHint.textContent = siteCopy('gateKeyboardHint', 'A–Z + numpad · use the keys or type physically');
  bindGateKeyboard();
  const introTagline = document.getElementById('intro-tagline');
  if (introTagline) introTagline.textContent = siteCopy('introTagline', 'One birthday. Twenty-four chapters. No self control.');
  const curtainBtn = document.getElementById('cinema-enter');
  if (curtainBtn) curtainBtn.textContent = siteCopy('introButton', 'Open the curtains');
  const musicBtn = document.getElementById('btn-music-toggle');
  if (musicBtn) musicBtn.textContent = siteCopy('musicLabel', 'Music');
  const saluteBtn = document.getElementById('btn-fireworks-burst');
  if (saluteBtn) saluteBtn.textContent = siteCopy('saluteLabel', 'Salute');
  const lightboxClose = document.getElementById('lightbox-close-btn');
  if (lightboxClose) lightboxClose.setAttribute('aria-label', siteCopy('lightboxCloseLabel', 'Close photo'));
  const lightboxPrev = document.getElementById('lightbox-prev-btn');
  if (lightboxPrev) lightboxPrev.setAttribute('aria-label', siteCopy('lightboxPrevLabel', 'Previous photo'));
  const lightboxNext = document.getElementById('lightbox-next-btn');
  if (lightboxNext) lightboxNext.setAttribute('aria-label', siteCopy('lightboxNextLabel', 'Next photo'));
  const wordmark = document.getElementById('header-site-name');
  if (wordmark) wordmark.textContent = CONFIG.meta?.logoWordmark || siteName;
  const footerHeading = document.getElementById('footer-brand-heading');
  if (footerHeading) footerHeading.textContent = siteCopy('footerHeading', `${siteName} • A celebration in chapters`);
  const footerCopy = document.getElementById('footer-copy-text');
  if (footerCopy) footerCopy.textContent = applyTokens(CONFIG.meta?.footerText || `Made for {{name}}`);

  const animCfg = CONFIG.meta?.animations || {};
  if (animCfg.enabled === false) document.body.classList.add('animations-off');

  balloonsEngine.configure(CONFIG.meta?.balloons);
  initLightbox();
  initScrollProgress();
  initHeaderBehavior();
  initCursorLayer();
  document.body.classList.add('release');

  /* reflection section support is rendered in renderPage */

  /* ---- Header controls ---- */
  const prevBtn = document.getElementById('btn-prev-page');
  const nextBtn = document.getElementById('btn-next-page');
  if (prevBtn) prevBtn.addEventListener('click', () => {
    renderPage(currentPageNum > 1 ? currentPageNum - 1 : CONFIG.pages.length);
    window.scrollTo({ top: 0, behavior: preferredScrollBehavior() });
  });
  if (nextBtn) nextBtn.addEventListener('click', () => {
    renderPage(currentPageNum < CONFIG.pages.length ? currentPageNum + 1 : 1);
    window.scrollTo({ top: 0, behavior: preferredScrollBehavior() });
  });
  document.getElementById('brand-home-link').addEventListener('click', (e) => {
    e.preventDefault();
    renderPage(1);
    window.scrollTo({ top: 0, behavior: preferredScrollBehavior() });
  });

  const mainMusicBtn = document.getElementById('btn-main-music-toggle');
  const updateMusicControls = (state) => {
    musicBtn.textContent = state.chapterPlaying ? siteCopy('musicPauseLabel', 'Pause') : siteCopy('musicLabel', 'Music');
    musicBtn.setAttribute('aria-pressed', String(state.chapterPlaying));
    musicBtn.disabled = !state.enabled;
    musicBtn.title = [state.chapterTune, state.chapterCredit, state.chapterError].filter(Boolean).join(' — ');
    musicBtn.setAttribute('aria-label', `${state.chapterPlaying ? 'Pause' : 'Play'} chapter ${state.chapterNumber} music: ${state.chapterTune}`);
    // One compact header emoji replaces the former floating status panel.
    mainMusicBtn.textContent = state.mainError ? '⚠️' : state.mainPlaying ? '🔊' : '🔇';
    mainMusicBtn.setAttribute('aria-pressed', String(state.mainPlaying));
    mainMusicBtn.disabled = !state.enabled;
    mainMusicBtn.hidden = !state.enabled;
    mainMusicBtn.classList.toggle('music-error', Boolean(state.mainError));
    mainMusicBtn.title = [state.mainTune, state.mainCredit, state.mainError].filter(Boolean).join(' — ');
    mainMusicBtn.setAttribute('aria-label', `${state.mainPlaying ? 'Pause' : 'Play'} main music: ${state.mainTune}${state.mainError ? ` — ${state.mainError}` : ''}`);
  };
  musicEngine.onChange = updateMusicControls;
  musicEngine.configure(CONFIG.music || {});
  musicEngine.setEnabled(CONFIG.meta?.musicEnabled !== false);
  musicBtn.addEventListener('click', () => musicEngine.toggleTrack('chapter'));
  mainMusicBtn.addEventListener('click', () => musicEngine.toggleTrack('main'));
  updateMusicControls(musicEngine.getState());
  document.getElementById('btn-fireworks-burst').addEventListener('click', () => {
    sfx.fanfare();
    fireworks.salute();
  });

  /* ---- First visit: passcode (if enabled) -> website ---- */
  const gateModal = document.getElementById('site-private-gate');
  const gateCfg = CONFIG.meta?.privateSiteGate || {};
  let gateUnlocked = sessionStorage.getItem('aik_din_gate_unlocked') === 'true';

  const gateForm = document.getElementById('site-gate-form');
  if (gateForm) {
    gateForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = document.getElementById('site-gate-input').value.trim();
      if (code === String(gateCfg.accessPin || '2026')) {
        gateUnlocked = true;
        sessionStorage.setItem('aik_din_gate_unlocked', 'true');
        gateModal.classList.remove('open');
        document.getElementById('site-gate-error').textContent = '';
        // This submit is a user gesture, so browser audio policies allow it.
        musicEngine.autoStart();
      } else {
        document.getElementById('site-gate-error').textContent = siteCopy('gateError', 'Wrong. Try again, genius.');
      }
    });
  }

  /* Cinematic opening: curtains part, then passcode (if enabled) */
  const intro = document.getElementById('cinema-intro');
  const enterBtn = document.getElementById('cinema-enter');
  const seenIntro = sessionStorage.getItem('aik_din_intro_seen') === 'true';

  function afterCurtains() {
    if (gateCfg.enabled && !gateUnlocked) gateModal.classList.add('open');
  }

  if (intro) {
    if (seenIntro) {
      intro.classList.add('done');
      afterCurtains();
    } else {
      enterBtn.addEventListener('click', () => {
        sessionStorage.setItem('aik_din_intro_seen', 'true');
        if (!gateCfg.enabled || gateUnlocked) musicEngine.autoStart();
        document.body.classList.add('cinema-bars');
        intro.classList.add('open');
        setTimeout(() => {
          intro.classList.add('done');
          afterCurtains();
        }, 1450);
        setTimeout(() => document.body.classList.add('release'), 700);
      });
    }
  } else {
    afterCurtains();
  }

  /* ---- Render the first page ---- */
  const hashMatch = window.location.hash.match(/#page-(\d+)/);
  renderPage(hashMatch ? Number(hashMatch[1]) : 1);

  // Browsers require a gesture before audio. Run in the gesture itself (not a
  // timer), after the target's click handler has applied any explicit pause.
  const startMusicAfterGesture = (event) => {
    if (gateCfg.enabled && !gateUnlocked) return;
    if (intro && !seenIntro && !intro.classList.contains('done')) return;
    if (event.type === 'keydown' && event.target.closest?.('button, a, input, select, textarea')) return;
    musicEngine.autoStart();
  };
  document.addEventListener('click', startMusicAfterGesture);
  document.addEventListener('keydown', startMusicAfterGesture);

  window.addEventListener('hashchange', () => {
    const m = window.location.hash.match(/#page-(\d+)/);
    if (m && Number(m[1]) !== currentPageNum) renderPage(Number(m[1]));
  });
});
