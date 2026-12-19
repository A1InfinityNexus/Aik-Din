/**
 * Aik-Din Control Room — full editing for every part of the site.
 * Reads/writes the same config the public site uses.
 */
const STORAGE_KEY = 'aik_din_config_v3';
const BACKUP_KEY = 'aik_din_config_v3_pre_publish_backup';
const GH_KEY = 'aik_din_github_v3';
const UNLOCK_KEY = 'aik_din_admin_unlocked_v3';

let state = null;
let pageIndex = 0;
let latestPublishedRevision = 0;

const revisionOf = (config) => Math.max(0, Number(config?.meta?.contentRevision) || 0);
function nextDraftRevision() {
  return Math.max(revisionOf(state), latestPublishedRevision) + 1;
}

const TYPES = [
  ['hero', 'Hero + countdown'],
  ['envelope', 'Sealed decree (click to open)'],
  ['letter-page', 'Letter / note page'],
  ['cake-ceremony', 'Cake + candles ceremony'],
  ['gallery-page', 'Photo gallery'],
  ['video-page', 'Video screening'],
  ['list-page', 'Editorial list'],
  ['quiz-page', 'Quiz game'],
  ['game-balloon', 'Game: balloon pop'],
  ['game-memory', 'Game: memory match'],
  ['game-catcher', 'Game: cake catcher'],
  ['game-wheel', 'Game: spin wheel'],
  ['game-candles', 'Game: light the candles'],
  ['game-scramble', 'Game: word scramble'],
  ['game-vault', 'Game: gift vault'],
  ['guestbook-page', 'Guestbook'],
  ['finale', 'Fireworks finale']
];

const FLORAL_IMAGES = Object.freeze([
  'assets/img/florals/01-crimson.png',
  'assets/img/florals/02-gold.png',
  'assets/img/florals/03-botanical.png',
  'assets/img/florals/04-roses.png',
  'assets/img/florals/05-carnations.png',
  'assets/img/florals/06-wisteria.png'
]);
const FLORAL_AREAS = Object.freeze([
  ['hero', 'Hero artwork panel', 0.94],
  ['editorial', 'Story artwork panel', 0.90],
  ['gallery', 'Gallery artwork panel', 0.78]
]);
const FLORAL_LAYOUTS = Object.freeze([
  ['center', 'Centered pair · second mirrored'],
  ['mirror', 'Mirrored pair · first mirrored'],
  ['top', 'Top-aligned pair'],
  ['stagger', 'Staggered pair'],
  ['left', 'Left-aligned pair'],
  ['right', 'Right-aligned pair']
]);

function floralFallback(pageIndex, areaIndex) {
  const index = Math.max(0, Number(pageIndex) || 0);
  const area = Math.max(0, Number(areaIndex) || 0);
  return {
    image: FLORAL_IMAGES[(index + area + Math.floor(index / 6) * 2) % FLORAL_IMAGES.length],
    layout: FLORAL_LAYOUTS[(index * 3 + area + Math.floor(index / 4)) % FLORAL_LAYOUTS.length][0]
  };
}

const $ = (id) => document.getElementById(id);

const COPY_GROUPS = [
  { title: 'Opening, header &amp; private door', fields: [
    ['introTagline', 'Curtain tagline', 'One birthday. Twenty-four chapters. No self control.'],
    ['introButton', 'Curtain button', 'Open the curtains'],
    ['headerSubline', 'Header subtitle', 'Celebrating {{name}}'],
    ['musicLabel', 'Music button', 'Music'],
    ['musicPauseLabel', 'Music button while playing', 'Pause'],
    ['mainMusicLabel', 'Main music accessibility label', 'Main music'],
    ['mainMusicPlayLabel', 'Main music play accessibility text', 'Play main music'],
    ['mainMusicPauseLabel', 'Main music pause accessibility text', 'Pause main music'],
    ['saluteLabel', 'Fireworks button', 'Salute'],
    ['gateEyebrow', 'Passcode eyebrow', 'Aik-Din • Private Celebration'],
    ['gateTitle', 'Passcode title', 'Oi. Password.'],
    ['gateCopy', 'Passcode message', 'Private party. Enter the passcode or go and think about what you have done.', 'textarea'],
    ['gateInputPlaceholder', 'Passcode field hint', 'Enter passcode'],
    ['gateButton', 'Passcode button', 'Let me in'],
    ['gateKeyboardTitle', 'Login keyboard heading', 'Birthday RGB Keyboard'],
    ['gateKeyboardHint', 'Login keyboard hint', 'A–Z + numpad · use the keys or type physically'],
    ['gateError', 'Wrong passcode message', 'Wrong. Try again, genius.']
  ]},
  { title: 'Chapter layout & navigation', fields: [
    ['heroDateLine', 'Date line below chapter title', '{{day}} of {{month}} — written for {{name}}.'],
    ['heroCta', 'Hero button', 'Dive in ↓'],
    ['heroNext', 'Hero skip button', 'Skip to next →'],
    ['heroCountdownLabel', 'Countdown accessibility label', 'Countdown to the birthday'],
    ['heroDaysLabel', 'Countdown: days', 'days'],
    ['heroHoursLabel', 'Countdown: hours', 'hrs'],
    ['heroMinutesLabel', 'Countdown: minutes', 'min'],
    ['heroSecondsLabel', 'Countdown: seconds', 'sec'],
    ['heroCountdownTail', 'Countdown ending', 'to the big day'],
    ['interactiveLabel', 'Interactive section label', 'Birthday moment'],
    ['storyLabel', 'Story section label', 'The story bit'],
    ['galleryLabel', 'Gallery section label', 'Look at this'],
    ['galleryHeading', 'Gallery heading', 'Birthday photos & videos'],
    ['gallerySub', 'Gallery subtitle', 'Five videos appear together. Use the outside arrows to slide to more items.', 'textarea'],
    ['timelineLabel', 'Timeline label', 'In order'],
    ['timelineHeading', 'Timeline heading', 'How this happened'],
    ['reflectionLabel', 'Reflection label', 'Serious bit'],
    ['factsLabel', 'Facts label', 'Small details'],
    ['factsHeading', 'Facts heading', 'Three things worth knowing'],
    ['nextLabel', 'Next section label', 'Keep going'],
    ['nextHeading', 'Next section heading', 'Next up'],
    ['prevLabel', 'Previous button', '← Previous'],
    ['nextLabel2', 'Next button', 'Next →'],
    ['chapterAboutHeading', 'Chapter rail heading', 'This chapter'],
    ['chapterWord', 'Chapter word', 'Chapter'],
    ['mediaCountWord', 'Media count word', 'media'],
    ['accentWord', 'Accent label', 'accent']
  ]},
  { title: 'Countdown, cake & ceremony', fields: [
    ['countdownHeading', 'Countdown module heading', 'The Countdown To Your Chaos'],
    ['countdownIntro', 'Countdown description', 'Time left until we are legally allowed to make this about you:'],
    ['countdownToday', 'Birthday-day message', 'Today is Aik-Din — Happy Birthday {{name}}!'],
    ['envelopeHeading', 'Royal scroll heading', 'Tap The Seal. Do Not Think About It.'],
    ['envelopeScrollTitle', 'Scroll title', 'Official Aik-Din Royal Scroll'],
    ['envelopeTapText', 'Scroll instruction', 'Click here to break the seal & unveil {{name}}’s royal proclamation!'],
    ['envelopeRevealedText', 'Scroll reveal message', '✨ SEAL BROKEN! Hear ye! Today is officially proclaimed Aik-Din in celebration of {{name}}! ✨', 'textarea'],
    ['cakeHeading', 'Cake ceremony heading', 'Ceremonial 5-Color Cake For {{name}}'],
    ['cakeInstructions', 'Cake instruction', 'Tap each flame — or shout at them with the mic — until the cake gives in.', 'textarea'],
    ['cakeTierLabel', 'Cake tier text', 'AIK-DIN ROYAL CAKE'],
    ['cakeBlowButton', 'Blow candles button', '🌬️ Blow All Candles'],
    ['cakeMicButton', 'Microphone button', '🎙️ Blow With Mic'],
    ['cakeRelightButton', 'Relight button', '🔥 Relight'],
    ['cakeWishMessage', 'Candles-out wish', '✨ Happy Birthday {{name}}! May every wish of Aik-Din come true! ✨', 'textarea']
  ]},
  { title: 'Games & interactive modules', fields: [
    ['balloonGameHeading', 'Balloon game heading', 'Pop Everything. Regret Nothing.'],
    ['balloonScoreLabel', 'Balloon score label', 'Score:'],
    ['balloonTimeLabel', 'Balloon timer label', 'Time Left:'],
    ['balloonStartButton', 'Balloon game button', '▶ Start 30s Balloon Challenge'],
    ['memoryHeading', 'Memory game heading', 'Memory Match: {{name}}’s Letters'],
    ['memoryInstructions', 'Memory game instructions', 'Tap one card to reveal its letter, then tap another to find the match.', 'textarea'],
    ['memoryMovesLabel', 'Memory moves label', 'Moves:'],
    ['memoryMatchedLabel', 'Memory pairs label', 'Matched:'],
    ['memoryResetButton', 'Memory reset button', '🔄 Shuffle Letter Cards'],
    ['catcherHeading', 'Cake catcher heading', 'Arcade Game #3: Royal Cake & Gift Catcher'],
    ['catcherInstructions', 'Cake catcher instructions', 'Move your mouse or finger inside the arena to catch cakes (🎂 +15) & gifts (🎁 +20) for {{name}}!'],
    ['catcherScoreLabel', 'Cake catcher score', 'Score:'],
    ['catcherTimeLabel', 'Cake catcher timer', 'Time:'],
    ['catcherStartButton', 'Cake catcher button', '▶ Start Cake Catcher'],
    ['wheelHeading', 'Wheel heading', 'Arcade Game #4: Spin The 5-Color Royal Wheel'],
    ['wheelSpinButton', 'Wheel button', '🎡 Spin For {{name}}'],
    ['quizHeading', 'Quiz heading', 'Arcade Game #5: The Aik-Din Celebration Quiz'],
    ['quizProgress', 'Quiz progress label', 'Question {{current}} of {{total}}'],
    ['quizPerfectHeading', 'Quiz finish heading', '🏆 Perfect Score: {{score}} / {{total}}!'],
    ['quizPerfectCopy', 'Quiz finish message', 'You are an official Aik-Din Champion for {{name}}!'],
    ['quizRestartButton', 'Quiz replay button', 'Play Again'],
    ['candlesHeading', 'Candle game heading', 'Light Every Candle, {{name}}'],
    ['candlesInstructions', 'Candle game instructions', 'You cannot lose this one. You can only be slow about it.'],
    ['candlesLitLabel', 'Candles lit label', 'Lit:'],
    ['candlesResetButton', 'Candle reset button', 'Reset {{total}} Candles'],
    ['candleButtonLabel', 'Unlit candle button', '🕯️ #{{number}}'],
    ['candleLitButtonLabel', 'Lit candle button', '🔥 LIT'],
    ['vaultHeading', 'Gift boxes heading', 'Four Boxes. You Will Open All Four.'],
    ['vaultClosedHint', 'Closed box hint', 'Tap to Unwrap Surprise'],
    ['vaultOpenedHint', 'Opened box hint', '✨ Unwrapped! ✨'],
    ['scrambleHeading', 'Word game heading', 'Arcade Game #7: Celebration Word Unscramble'],
    ['scrambleInstructions', 'Word game instructions', 'Unscramble the birthday word below:'],
    ['scramblePlaceholder', 'Word answer hint', 'Type answer...'],
    ['scrambleCheckButton', 'Word check button', 'Check'],
    ['scrambleNextButton', 'Next word button', 'Next Word'],
    ['scrambleCorrect', 'Correct answer message', '🎉 Correct! Royal Genius!'],
    ['scrambleRetry', 'Incorrect answer message', 'Try again! Check the hint above.'],
    ['blessingsHeading', 'Blessings heading', '✨ Click Any Of The {{pages}} Blessings To Illuminate'],
    ['blessingIndexLabel', 'Blessing number label', 'WISH #{{number}}'],
    ['guestbookHeading', 'Guestbook heading', '🥂 Aik-Din Tribute Wall For {{name}}'],
    ['guestbookAuthorPlaceholder', 'Guestbook name hint', 'Your Title / Initials *'],
    ['guestbookMessagePlaceholder', 'Guestbook wish hint', 'Write your birthday wish for {{name}}...'],
    ['guestbookButton', 'Guestbook post button', 'Post Wish To Aik-Din Wall'],
    ['finaleHeading', 'Finale heading', 'Launch The Grand 5-Color Finale Sky Show!'],
    ['finaleInstructions', 'Finale description', 'Celebrate {{name}} with a multi-wave burst of Red, White, Green & Gold fireworks!'],
    ['finaleButton', 'Finale button', '🎆 Launch Grand Aik-Din Sky Salute For {{name}}']
  ]},
  { title: 'Media & footer', fields: [
    ['mediaDefaultTitle', 'Media title when blank', 'Aik-Din Celebration'],
    ['mediaDefaultCaption', 'Media caption when blank', 'Exclusively for {{name}}'],
    ['mediaZoomBadge', 'Photo zoom hint', '🔍 Click to Enlarge'],
    ['photoGalleryHeading', 'Photo section heading', 'Birthday photos'],
    ['videoGalleryHeading', 'Video section heading', 'Birthday videos'],
    ['videoColumnLabel', 'Video carousel accessibility label', 'Videos'],
    ['videoPrevLabel', 'Previous video button accessibility text', 'Previous video'],
    ['videoNextLabel', 'Next video button accessibility text', 'Next video'],
    ['lightboxCloseLabel', 'Lightbox close button accessibility text', 'Close photo'],
    ['lightboxPrevLabel', 'Lightbox previous button accessibility text', 'Previous photo'],
    ['lightboxNextLabel', 'Lightbox next button accessibility text', 'Next photo'],
    ['footerHeading', 'Footer heading', 'Aik-Din • A celebration in chapters']
  ]}
];
const COPY_FIELDS = COPY_GROUPS.flatMap((g) => g.fields);
const COPY_DEFAULTS = Object.fromEntries(COPY_FIELDS.map(([key, label, value]) => [key, value]));
const MODULE_COPY_FIELDS = [
  ['heading', 'Module heading'],
  ['instructions', 'Instructions / supporting line'],
  ['primaryButton', 'Primary button'],
  ['secondaryButton', 'Secondary button'],
  ['successMessage', 'Success message'],
  ['failureMessage', 'Incorrect / alternate result message'],
  ['placeholder', 'Input placeholder / hint']
];

function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), 2400);
}

function esc(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function b64(str) {
  return btoa(unescape(encodeURIComponent(str)));
}

function safePublicUrl(raw) {
  const u = String(raw || '').trim();
  if (!u) return '';
  if (/^data:(image|video)\//i.test(u)) return u;
  if (/^(assets\/|\.\/|\.\.\/|\/)/i.test(u)) return u;
  try {
    const parsed = new URL(u, window.location.href);
    return ['http:', 'https:'].includes(parsed.protocol) ? u : '';
  } catch { return ''; }
}

function safeMusicUrl(raw) {
  const url = String(raw || '').trim();
  if (!url) return '';
  if (/^data:audio\//i.test(url)) return url;
  if (/^(assets\/|\.\/|\.\.\/|\/)/i.test(url)) return url;
  try {
    const parsed = new URL(url, window.location.href);
    return ['http:', 'https:'].includes(parsed.protocol) ? url : '';
  } catch { return ''; }
}

function musicFileKind(file) {
  const name = String(file && file.name || '');
  const type = String(file && file.type || '');
  if (type.startsWith('audio/') || /\.(mp3|wav|ogg|oga|m4a|aac|flac|opus|weba)$/i.test(name)) return 'audio';
  return '';
}

function normalizedAudioDataUrl(value, file) {
  const url = String(value || '');
  if (/^data:audio\//i.test(url)) return url;
  const type = String(file && file.type || '').split(';')[0].toLowerCase();
  const extension = String(file && file.name || '').split('.').pop().toLowerCase();
  const mimeByExtension = {
    mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', oga: 'audio/ogg',
    m4a: 'audio/mp4', aac: 'audio/aac', flac: 'audio/flac', opus: 'audio/ogg', weba: 'audio/webm'
  };
  const mime = type.startsWith('audio/') ? type : (mimeByExtension[extension] || 'audio/mpeg');
  const comma = url.indexOf(',');
  if (!/^data:/i.test(url) || comma < 0) throw new Error('The browser did not return a readable audio data URL.');
  const encoding = /;base64/i.test(url.slice(5, comma)) ? ';base64' : '';
  return `data:${mime}${encoding},${url.slice(comma + 1)}`;
}

function normalizeMusicTrack(value) {
  const track = typeof value === 'string' ? { url: value } : (value && typeof value === 'object' ? { ...value } : {});
  track.name = String(track.name || '');
  track.url = String(track.url || '');
  track.source = /^data:audio\//i.test(track.url) ? 'upload' : (track.url ? 'url' : 'synth');
  return track;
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

function detect(url, hint = 'auto') {
  const u = safePublicUrl(url);
  if (!u) return { kind: 'invalid', label: 'ADD A PUBLIC LINK', cls: 'img', src: '' };
  const tiktokEmbed = allowedTikTokEmbed(u);
  if (tiktokEmbed) return { kind: 'iframe', label: 'TIKTOK · ALLOWED EMBED', cls: 'vid', src: tiktokEmbed, sourceUrl: u };
  if (hint === 'iframe' || hint === 'embed') return { kind: 'external', label: 'EMBED · NOT ALLOWED', cls: 'vid', src: u };
  const lower = u.toLowerCase();
  const yt = u.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?[^#]*?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-z0-9_-]{6,})/i);
  if (yt) return { kind: 'external', label: 'YOUTUBE · DISABLED', cls: 'vid', src: u };
  const vm = lower.match(/(?:player\.)?vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vm) return { kind: 'external', label: 'VIMEO · DISABLED', cls: 'vid', src: u };
  const drive = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([A-Za-z0-9_-]+)/i);
  if (drive) return { kind: 'external', label: 'GOOGLE DRIVE · DISABLED', cls: 'vid', src: u };
  const tiktok = u.match(/tiktok\.com\/(?:@[^/]+\/video\/|embed(?:\/v2)?\/|player\/v1\/)([0-9]+)/i);
  if (tiktok || /^https?:\/\/(?:vm|vt)\.tiktok\.com\//i.test(u)) return { kind: 'external', label: 'TIKTOK · DISABLED', cls: 'vid', src: u };
  if (/^data:video\//i.test(u)) return { kind: 'video', label: 'UPLOADED VIDEO', cls: 'vid', src: u };
  if (/^data:image\//i.test(u)) return { kind: 'image', label: 'UPLOADED IMAGE', cls: 'img', src: u };
  if (hint === 'video') return { kind: 'video', label: 'VIDEO', cls: 'vid', src: u };
  if (hint === 'image') return { kind: 'image', label: 'IMAGE', cls: 'img', src: u };
  let path = lower;
  try { path = new URL(u, window.location.href).pathname.toLowerCase(); } catch {}
  if (/\.(mp4|webm|ogg|mov|m4v|m3u8)$/.test(path)) return { kind: 'video', label: 'VIDEO', cls: 'vid', src: u };
  return { kind: 'image', label: 'IMAGE', cls: 'img', src: u };
}

function mediaPreviewHtml(url, hint = 'auto', title = 'Media preview') {
  const d = detect(url, hint);
  if (!url) return '<p class="tiny">Paste a public link to preview it here.</p>';
  if (!d.src) return '<p class="status bad">That link is not a valid public HTTP/HTTPS URL.</p>';
  if (d.kind === 'external') {
    const provider = d.label.includes('TIKTOK') ? 'This TikTok is not on the five-link allowlist' : 'Third-party embeds are not allowed';
    return `<p class="status bad">${provider}. Use one of the five approved TikTok links or a direct image/MP4/WebM file.</p>`;
  }
  if (d.kind === 'iframe') {
    return `<iframe class="admin-tiktok-preview" src="${esc(d.src)}" title="${esc(title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe><p class="tiny">Official TikTok light player — caption and music info are disabled; native playback controls and any watermark inside the video may remain.</p>`;
  }
  if (d.kind === 'video') return `<video src="${esc(d.src)}" controls playsinline preload="metadata"></video>`;
  return `<img src="${esc(d.src)}" alt="${esc(title)}" onerror="this.style.opacity=.3;this.alt='Preview unavailable — check that the link is public';" />`;
}

function mediaFileKind(file) {
  const name = String(file && file.name || '');
  const type = String(file && file.type || '');
  if (type.startsWith('video/') || /\.(mp4|webm|ogg|mov|m4v)$/i.test(name)) return 'video';
  if (type.startsWith('image/') || /\.(avif|bmp|gif|jpe?g|png|svg|webp)$/i.test(name)) return 'image';
  return '';
}

function readMediaFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error || new Error('Could not read this file.'));
    reader.readAsDataURL(file);
  });
}

/* ---------------- load ---------------- */
function normalizeFlorals(page, pageIndex) {
  const raw = page && page.florals && typeof page.florals === 'object' ? page.florals : {};
  const normalized = {};
  FLORAL_AREAS.forEach(([key, label, defaultOpacity], areaIndex) => {
    const value = raw[key] && typeof raw[key] === 'object' ? raw[key] : {};
    const fallback = floralFallback(pageIndex, areaIndex);
    const candidate = String(value.image || '').trim();
    const safe = /^data:(?!image\/)/i.test(candidate) ? '' : safePublicUrl(candidate);
    const parsedOpacity = Number(value.opacity);
    const candidateLayout = String(value.layout || '');
    normalized[key] = {
      enabled: value.enabled !== false,
      image: safe || fallback.image,
      opacity: value.opacity == null || value.opacity === '' || !Number.isFinite(parsedOpacity)
        ? defaultOpacity
        : Math.min(1, Math.max(0.05, parsedOpacity)),
      layout: FLORAL_LAYOUTS.some(([layout]) => layout === candidateLayout) ? candidateLayout : fallback.layout
    };
  });
  if (page) page.florals = normalized;
  return normalized;
}

function normalizeConfig(config) {
  const cfg = config && typeof config === 'object' ? config : {};
  cfg.meta = cfg.meta || {};
  cfg.ui = cfg.ui || {};
  cfg.pages = Array.isArray(cfg.pages) ? cfg.pages : [];
  const rawMusic = cfg.music && typeof cfg.music === 'object' ? cfg.music : {};
  const rawChapters = Array.isArray(rawMusic.chapters) ? rawMusic.chapters : [];
  cfg.music = {
    ...rawMusic,
    main: normalizeMusicTrack(rawMusic.main),
    chapters: cfg.pages.map((page, index) => normalizeMusicTrack(rawChapters[index] ?? page.music))
  };
  Object.entries(COPY_DEFAULTS).forEach(([key, value]) => {
    if (cfg.ui[key] == null || cfg.ui[key] === '') cfg.ui[key] = value;
  });
  ['pianoHeading', 'pianoInstructions', 'pianoAutoplayButton', 'tiktokOpenLabel'].forEach((key) => delete cfg.ui[key]);
  cfg.pages.forEach((page, index) => {
    normalizeFlorals(page, index);
    // Legacy drafts cannot resurrect the rejected piano/Play-with-this screen.
    if (page.type === 'game-piano' || page.type === 'piano') page.type = 'gallery-page';
    page.media = Array.isArray(page.media) ? page.media : [];
    migrateGeneratedMedia(page);
    page.media.forEach((item) => { if (!item.kind) item.kind = 'auto'; });
  });
  return cfg;
}

async function loadConfig() {
  const rawLocal = localStorage.getItem(STORAGE_KEY);
  let local = null;
  if (rawLocal) {
    try { local = JSON.parse(rawLocal); } catch (e) { /* ignore malformed drafts */ }
  }
  let remote = null;
  try {
    const res = await fetch(`data/config.json?t=${Date.now()}`);
    if (res.ok) remote = await res.json();
  } catch (e) { /* offline: use the local draft below */ }
  if (remote) {
    latestPublishedRevision = revisionOf(remote);
    if (local && revisionOf(local) >= latestPublishedRevision) return normalizeConfig(local);
    const normalizedRemote = normalizeConfig(remote);
    if (rawLocal) {
      // Never discard an older draft when a newer published revision wins.
      let backedUp = false;
      try { localStorage.setItem(BACKUP_KEY, rawLocal); backedUp = true; } catch (e) { /* storage may be full */ }
      // Keep Preview draft aligned with the Admin state. The old raw JSON is
      // already safe in BACKUP_KEY before the active draft slot is advanced.
      if (backedUp) {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizedRemote)); } catch (e) { /* keep the backup */ }
      }
    }
    return normalizedRemote;
  }
  return normalizeConfig(local || { meta: {}, pages: [] });
}

const ADMIN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function adminDateParts(value) {
  const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return { year, month, day, monthName: ADMIN_MONTHS[month - 1], iso: `${match[1]}-${match[2]}-${match[3]}` };
}

/* ---------------- global bindings ---------------- */
function renderSiteCopyEditor() {
  const host = $('site-copy-editor');
  if (!host) return;
  const ui = state.ui || (state.ui = {});
  host.innerHTML = COPY_GROUPS.map((group, gi) => `
    <details class="copy-group" ${gi === 0 ? 'open' : ''}>
      <summary>${group.title}</summary>
      <div class="copy-grid">
        ${group.fields.map(([key, label, fallback, type]) => {
          const value = ui[key] == null || ui[key] === '' ? fallback : ui[key];
          const field = type === 'textarea'
            ? `<textarea class="textarea" data-site-copy="${key}" rows="2">${esc(value)}</textarea>`
            : `<input class="input" data-site-copy="${key}" type="text" value="${esc(value)}" />`;
          return `<div class="field copy-field" data-copy-search="${esc(`${key} ${label}`.toLowerCase())}"><label>${label}</label>${field}</div>`;
        }).join('')}
      </div>
    </details>`).join('');
  const search = $('site-copy-search');
  if (search && !search.dataset.bound) {
    search.dataset.bound = 'true';
    search.addEventListener('input', () => {
      const query = search.value.trim().toLowerCase();
      host.querySelectorAll('.copy-group').forEach((group) => {
        let visible = 0;
        group.querySelectorAll('.copy-field').forEach((field) => {
          const show = !query || field.dataset.copySearch.includes(query);
          field.hidden = !show;
          if (show) visible++;
        });
        group.hidden = Boolean(query) && !visible;
        if (query && visible) group.open = true;
      });
    });
  }
}

function bindGlobals() {
  const m = state.meta || (state.meta = {});
  const pal = m.palette || (m.palette = {});
  const bal = m.balloons || (m.balloons = {});
  const anim = m.animations || (m.animations = {});
  const gate = m.privateSiteGate || (m.privateSiteGate = {});

  $('g-siteName').value = m.siteName || 'Aik-Din';
  $('g-logoWordmark').value = m.logoWordmark || 'Aik-Din';
  const storedLogo = m.logoUrl || 'assets/logo.svg';
  const logoInput = $('g-logoUrl');
  logoInput.dataset.embedded = /^data:image\//i.test(storedLogo) ? 'true' : '';
  logoInput.value = logoInput.dataset.embedded ? 'Uploaded image embedded in this draft' : storedLogo;
  $('logo-preview').src = storedLogo;
  $('g-recipientName').value = m.recipientName || 'A---A';
  $('g-siteTitle').value = m.siteTitle || '';
  $('g-siteDescription').value = m.siteDescription || '';
  $('g-footerText').value = m.footerText || '';

  const fallbackMonth = Math.max(0, ADMIN_MONTHS.indexOf(m.birthdayMonth || 'December')) + 1;
  const fallbackDate = `${new Date().getFullYear()}-${String(fallbackMonth).padStart(2, '0')}-${String(Number(m.birthdayDay) || 25).padStart(2, '0')}`;
  const selectedDate = adminDateParts(m.birthdayDate) || adminDateParts(fallbackDate);
  $('g-birthdayDate').value = selectedDate ? selectedDate.iso : '';

  $('g-gatePin').value = gate.accessPin || '2026';
  $('g-gateEnabled').value = gate.enabled ? 'yes' : 'no';

  $('g-balloonsEnabled').checked = bal.enabled !== false;
  $('g-balloonsPoppable').checked = bal.poppable !== false;
  $('g-balloonsCount').value = bal.count || 12;
  $('g-balloonsSpeed').value = bal.speed || 0.9;
  $('g-animEnabled').checked = anim.enabled !== false;
  $('g-animIntensity').value = anim.intensity || 'rich';
  $('g-musicEnabled').checked = m.musicEnabled !== false;

  $('c-red').value = pal.red || '#D90429';
  $('c-black').value = pal.black || '#080808';
  $('c-white').value = pal.white || '#FFFFFF';
  $('c-green').value = pal.green || '#008751';
  $('c-gold').value = pal.gold || '#D4AF37';

  $('g-adminPin').value = m.adminPin || '1234';

  state.ui = state.ui || {};
  Object.entries(COPY_DEFAULTS).forEach(([key, value]) => {
    if (state.ui[key] == null || state.ui[key] === '') state.ui[key] = value;
  });
  renderSiteCopyEditor();
  renderMusicManager();
  bindMusicManager();

  const gh = JSON.parse(localStorage.getItem(GH_KEY) || '{}');
  $('gh-owner').value = gh.owner || 'A1InfinityNexus';
  $('gh-repo').value = gh.repo || 'Aik-Din';
  $('gh-branch').value = gh.branch || 'main';
  $('gh-token').value = gh.token || '';

  buildSelector();
  renderPageEditor();
  buildMediaChapterSelector();
  renderMediaStudioLibrary();
  refreshAdvancedJson();
}

function collectGlobals() {
  const m = state.meta || (state.meta = {});
  m.siteName = $('g-siteName').value.trim() || 'Aik-Din';
  m.logoWordmark = $('g-logoWordmark').value.trim() || m.siteName;
  const logoInput = $('g-logoUrl');
  if (logoInput.dataset.embedded !== 'true') m.logoUrl = logoInput.value.trim() || 'assets/logo.svg';
  m.recipientName = $('g-recipientName').value.trim() || 'A---A';
  m.siteTitle = $('g-siteTitle').value.trim();
  m.siteDescription = $('g-siteDescription').value.trim();
  m.footerText = $('g-footerText').value.trim();

  const fallbackMonth = Math.max(0, ADMIN_MONTHS.indexOf(m.birthdayMonth || 'December')) + 1;
  const fallbackDate = `${new Date().getFullYear()}-${String(fallbackMonth).padStart(2, '0')}-${String(Number(m.birthdayDay) || 25).padStart(2, '0')}`;
  const chosenDate = adminDateParts($('g-birthdayDate').value) || adminDateParts(m.birthdayDate) || adminDateParts(fallbackDate) || adminDateParts('2026-12-25');
  m.birthdayDay = chosenDate.day;
  m.birthdayMonth = chosenDate.monthName;
  m.birthdayDate = `${chosenDate.iso}T00:00:00`;

  m.privateSiteGate = { enabled: $('g-gateEnabled').value === 'yes', accessPin: $('g-gatePin').value.trim() || '2026' };

  m.balloons = {
    enabled: $('g-balloonsEnabled').checked,
    poppable: $('g-balloonsPoppable').checked,
    count: Math.max(5, Math.min(40, Number($('g-balloonsCount').value) || 12)),
    speed: Math.max(0.4, Math.min(3, Number($('g-balloonsSpeed').value) || 0.9))
  };
  m.animations = { enabled: $('g-animEnabled').checked, intensity: $('g-animIntensity').value };
  m.musicEnabled = $('g-musicEnabled').checked;

  m.palette = {
    red: $('c-red').value,
    black: $('c-black').value,
    white: $('c-white').value,
    green: $('c-green').value,
    gold: $('c-gold').value
  };
  m.adminPin = $('g-adminPin').value.trim() || '1234';

  const ui = state.ui || (state.ui = {});
  COPY_FIELDS.forEach(([key, label, fallback]) => {
    const field = document.querySelector(`[data-site-copy="${key}"]`);
    if (field) ui[key] = field.value;
  });
  collectMusicTracks();
}

/* ---------------- chapter editor ---------------- */
function buildSelector() {
  const options = state.pages
    .map((p, i) => `<option value="${i}">${String(i + 1).padStart(2, '0')} — ${esc(p.title || 'Untitled')}</option>`)
    .join('');
  const sel = $('page-selector');
  if (sel) { sel.innerHTML = options; sel.value = String(pageIndex); }
  const mediaSel = $('ms-chapter');
  if (mediaSel) { mediaSel.innerHTML = options; mediaSel.value = String(pageIndex); }
}

function buildMediaChapterSelector() {
  buildSelector();
}

function renderPageEditor() {
  const page = state.pages[pageIndex];
  if (!page) { $('page-editor').innerHTML = '<p class="muted">No chapters in config.</p>'; return; }
  page.media = page.media || [];
  page.paragraphs = page.paragraphs || [];
  normalizeFlorals(page, pageIndex);

  $('page-editor').innerHTML = `
    <div class="grid2">
      <div class="field">
        <label>Interactive module type</label>
        <select id="pe-type" class="select">
          ${TYPES.map(([v, l]) => `<option value="${v}" ${page.type === v ? 'selected' : ''}>${l}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label>Accent colour</label>
        <select id="pe-accent" class="select">
          ${['gold', 'red', 'green'].map((a) => `<option value="${a}" ${page.accent === a ? 'selected' : ''}>${a}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="field"><label>Badge / kicker</label><input id="pe-badge" class="input" type="text" value="${esc(page.badge)}" /></div>
    <div class="field"><label>Title</label><input id="pe-title" class="input" type="text" value="${esc(page.title)}" /></div>
    <div class="field"><label>Subtitle</label><textarea id="pe-subtitle" class="textarea">${esc(page.subtitle)}</textarea></div>
    <div class="field"><label>Story heading</label><input id="pe-storyTitle" class="input" type="text" value="${esc(page.storyTitle)}" /></div>
    <div class="field">
      <label>Story paragraphs — one per line</label>
      <textarea id="pe-paragraphs" class="textarea" style="min-height:190px;">${esc(page.paragraphs.join('\n'))}</textarea>
    </div>
    <div class="field"><label>Quote</label><input id="pe-quote" class="input" type="text" value="${esc(page.quote)}" /></div>

    <div class="panel" style="background:rgba(212,175,55,0.06);">
      <h2 style="font-size:1.15rem;">Reflection block</h2>
      <div class="field"><label>Reflection heading</label><input id="pe-refTitle" class="input" type="text" value="${esc(page.reflection ? page.reflection.t : '')}" placeholder="Optional — leave empty to hide" /></div>
      <div class="field"><label>Reflection paragraphs — one per line</label>
        <textarea id="pe-refBody" class="textarea" style="min-height:110px;">${esc(page.reflection ? (page.reflection.p || []).join('\n') : '')}</textarea>
      </div>
    </div>

    <div class="field">
      <label>Timeline steps (label + description)</label>
      <div id="pe-timeline"></div>
      <button class="btn outline" id="pe-add-timeline" type="button">+ Add step</button>
    </div>

    <div class="field">
      <label>Details / facts (one per line)</label>
      <textarea id="pe-facts" class="textarea" style="min-height:90px;">${esc((page.funFacts || []).join('\n'))}</textarea>
    </div>

    <div class="panel module-copy-panel" style="background:rgba(0,135,81,0.07);">
      <h2 style="font-size:1.15rem;">Interactive module wording</h2>
      <p class="tiny">Optional chapter-specific overrides for this game or interactive panel. Leave a field blank to use the wording in Text &amp; Branding.</p>
      <div class="grid2">
        ${MODULE_COPY_FIELDS.map(([key, label]) => `
          <div class="field"><label>${label}</label>
          ${['instructions', 'successMessage', 'failureMessage'].includes(key)
            ? `<textarea class="textarea" rows="2" data-module-copy="${key}">${esc((page.moduleCopy || {})[key] || '')}</textarea>`
            : `<input class="input" type="text" data-module-copy="${key}" value="${esc((page.moduleCopy || {})[key] || '')}" />`}
          </div>`).join('')}
      </div>
    </div>
    <div class="field module-data-field">
      <label>Interactive game content JSON (memory letters come automatically from Admin recipient name)</label>
      <textarea id="pe-moduleData" class="textarea" spellcheck="false" style="min-height:160px;font-family:ui-monospace,SFMono-Regular,Consolas,monospace;font-size:.78rem;">${esc(JSON.stringify(page.moduleData || {}, null, 2))}</textarea>
      <p class="hint">Optional structured content for this chapter’s wheel outcomes, quiz questions, word puzzles, gift boxes or blessing list. JSON is checked before it is applied. Leave empty to use built-in content. Use <code>{{name}}</code> for the recipient’s name.</p>
      <details class="module-data-help"><summary>Show the supported formats</summary>
        <pre>{
  "quizQuestions": [{ "q": "Question?", "opts": ["Choice A", "Choice B"], "ans": 0 }],
  "wordScramble": [{ "w": "BIRTHDAY", "h": "Your hint" }],
  "wheelSlices": [{ "label": "GOLDEN YEAR", "bg": "#D4AF37", "fg": "#080808", "msg": "A wish for {{name}}" }],
  "blessings": ["Good health", "More cake"],
  "giftChests": [{ "color": "gold", "label": "Golden box", "title": "A surprise", "message": "For {{name}}" }]
}</pre>
      </details>
      <p id="pe-moduleData-status" class="status"></p>
    </div>

    <div class="panel floral-editor-panel">
      <h2 style="font-size:1.15rem;">Bounded floral artwork panels</h2>
      <p class="tiny">Each dedicated hero, story and gallery panel shows two complete copies of a transparent floral PNG with <code>contain</code> sizing—never cropped and never placed over text or videos. Choose a different arrangement per chapter, change the image/visibility/opacity, upload a replacement, or apply one design to all 24 chapters.</p>
      <div id="pe-florals"></div>
    </div>

    <div class="field" id="pe-media-section">
      <label>Media — unlimited URL or upload items; images and direct MP4/WebM videos</label>
      <div id="pe-media"></div>
      <button class="btn green" id="pe-add-media" type="button">+ Add media item</button>
    </div>
  `;

  renderFlorals(); renderTimeline(); renderMedia(); bindPageEditor();
}

function renderFlorals() {
  const page = state.pages[pageIndex];
  const wrap = $('pe-florals');
  if (!page || !wrap) return;
  normalizeFlorals(page, pageIndex);
  wrap.innerHTML = FLORAL_AREAS.map(([key, label], areaIndex) => {
    const floral = page.florals[key];
    const embedded = /^data:image\//i.test(floral.image);
    return `<section class="floral-edit-row" data-floral-row="${key}" data-floral-index="${areaIndex}">
      <div class="media-head">
        <strong>${esc(label)}</strong>
        <label class="tiny"><input type="checkbox" data-floral-enabled ${floral.enabled ? 'checked' : ''} /> Show</label>
      </div>
      <div class="grid2">
        <div class="field"><label>Image URL or site-relative path</label>
          <input class="input" type="text" data-floral-image value="${esc(embedded ? '' : floral.image)}" placeholder="${embedded ? 'Uploaded image embedded — paste a URL or choose a new file' : 'https://… or assets/img/florals/…'}" />
        </div>
        <div class="field"><label>Opacity (0.05–1)</label>
          <input class="input" type="number" min="0.05" max="1" step="0.05" data-floral-opacity value="${Number(floral.opacity).toFixed(2)}" />
        </div>
      </div>
      <div class="field"><label>Arrangement — complete, uncropped copies</label>
        <select class="select" data-floral-layout>${FLORAL_LAYOUTS.map(([value, text]) => `<option value="${value}" ${floral.layout === value ? 'selected' : ''}>${esc(text)}</option>`).join('')}</select>
      </div>
      <div class="field"><label>Upload a replacement floral image</label>
        <input class="input file-input" type="file" accept="image/*" data-floral-file />
      </div>
      <div class="floral-admin-preview floral-layout-${esc(floral.layout)}" data-floral-layout="${esc(floral.layout)}" style="opacity:${Number(floral.opacity).toFixed(2)};${floral.enabled ? '' : 'display:none;'}"><img src="${esc(floral.image)}" alt="${esc(label)} preview copy 1" loading="lazy" /><img src="${esc(floral.image)}" alt="${esc(label)} preview copy 2" loading="lazy" /></div>
      <button class="btn outline" type="button" data-floral-apply>Apply this design to all 24 chapters</button>
      <p class="tiny">Uploads are embedded in the draft/config; browser-storage and GitHub file-size limits apply.</p>
    </section>`;
  }).join('');

  wrap.querySelectorAll('[data-floral-row]').forEach((row) => {
    const key = row.dataset.floralRow;
    const areaIndex = Number(row.dataset.floralIndex);
    const label = FLORAL_AREAS[areaIndex][1];
    const fallback = floralFallback(pageIndex, areaIndex);
    const field = () => state.pages[pageIndex].florals[key];
    const previewBox = row.querySelector('.floral-admin-preview');
    const previewImages = Array.from(previewBox.querySelectorAll('img'));
    const imageInput = row.querySelector('[data-floral-image]');
    const opacityInput = row.querySelector('[data-floral-opacity]');
    const layoutInput = row.querySelector('select[data-floral-layout]');

    imageInput.addEventListener('input', (event) => {
      field().image = event.target.value.trim();
      previewImages.forEach((image) => { image.src = field().image || fallback.image; });
    });
    layoutInput.addEventListener('change', (event) => {
      const candidate = String(event.target.value || '');
      field().layout = FLORAL_LAYOUTS.some(([layout]) => layout === candidate) ? candidate : fallback.layout;
      FLORAL_LAYOUTS.forEach(([layout]) => previewBox.classList.remove(`floral-layout-${layout}`));
      previewBox.classList.add(`floral-layout-${field().layout}`);
      previewBox.dataset.floralLayout = field().layout;
    });
    opacityInput.addEventListener('input', (event) => {
      const value = Number(event.target.value);
      if (!Number.isFinite(value)) return;
      field().opacity = Math.min(1, Math.max(0.05, value));
      previewBox.style.opacity = String(field().opacity);
    });
    opacityInput.addEventListener('change', () => { opacityInput.value = Number(field().opacity).toFixed(2); });
    row.querySelector('[data-floral-enabled]').addEventListener('change', (event) => {
      field().enabled = event.target.checked;
      previewBox.style.display = field().enabled ? '' : 'none';
    });
    row.querySelector('[data-floral-file]').addEventListener('change', async (event) => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      if (mediaFileKind(file) !== 'image') { toast('Choose an image file for floral decor'); return; }
      const ownerIndex = pageIndex;
      try {
        const image = await readMediaFile(file);
        const owner = state.pages[ownerIndex];
        normalizeFlorals(owner, ownerIndex);
        owner.florals[key].image = image;
        if (pageIndex === ownerIndex) renderFlorals();
        scheduleAutoSave();
        toast('Floral image updated');
      } catch (error) {
        toast(error.message || 'Could not read that image');
      }
    });
    row.querySelector('[data-floral-apply]').addEventListener('click', () => {
      const snapshot = { ...field(), image: field().image || fallback.image };
      if (!confirm(`Apply ${label} to all 24 chapters?`)) return;
      state.pages.forEach((item, index) => {
        normalizeFlorals(item, index);
        item.florals[key] = { ...snapshot };
      });
      scheduleAutoSave();
      toast(`Applied ${label} to all 24 chapters`);
    });
  });
}

function renderTimeline() {
  const page = state.pages[pageIndex];
  page.timeline = page.timeline || [];
  const wrap = $('pe-timeline');
  wrap.innerHTML = page.timeline
    .map((t, i) => `
      <div class="row-item">
        <input class="input" data-tl-a="${i}" value="${esc(t[0])}" placeholder="Label" />
        <input class="input" data-tl-b="${i}" value="${esc(t[1])}" placeholder="Description" />
        <button class="del-btn" data-tl-del="${i}" type="button">✕</button>
      </div>`)
    .join('');

  wrap.querySelectorAll('[data-tl-a]').forEach((el) => el.addEventListener('input', (e) => {
    state.pages[pageIndex].timeline[Number(e.target.dataset.tlA)][0] = e.target.value;
  }));
  wrap.querySelectorAll('[data-tl-b]').forEach((el) => el.addEventListener('input', (e) => {
    state.pages[pageIndex].timeline[Number(e.target.dataset.tlB)][1] = e.target.value;
  }));
  wrap.querySelectorAll('[data-tl-del]').forEach((el) => el.addEventListener('click', (e) => {
    state.pages[pageIndex].timeline.splice(Number(e.target.dataset.tlDel), 1);
    renderTimeline();
    scheduleAutoSave();
  }));
}

function renderMedia() {
  const page = state.pages[pageIndex];
  const wrap = $('pe-media');
  if (!wrap) return;
  wrap.innerHTML = page.media
    .map((m, i) => {
      const d = detect(m.url, m.kind || 'auto');
      return `
      <div class="media-item">
        <div class="media-head">
          <span class="badge ${d.cls}">${esc(d.label)}</span>
          <button class="del-btn" data-media-del="${i}" type="button">Remove</button>
        </div>
        <div class="grid2">
          <div class="field"><label>Public link</label><input class="input" data-media-url="${i}" value="${esc(/^data:(image|video)\//i.test(m.url || '') ? 'Uploaded file embedded — paste a URL or choose a new file to replace it' : m.url)}" placeholder="https://…" /></div>
          <div class="field"><label>Link type</label><select class="select" data-media-kind="${i}">
            <option value="auto" ${(m.kind || 'auto') === 'auto' ? 'selected' : ''}>Auto-detect</option>
            <option value="image" ${m.kind === 'image' ? 'selected' : ''}>Image</option>
            <option value="video" ${m.kind === 'video' ? 'selected' : ''}>Direct video (MP4/WebM)</option>
            <option value="iframe" ${m.kind === 'iframe' ? 'selected' : ''}>Approved TikTok light player (five links only)</option>
          </select></div>
        </div>
        <div class="field">
          <label>Replace with an uploaded image / video</label>
          <input class="input file-input" type="file" data-media-file="${i}" accept="image/*,video/*,.mp4,.webm,.ogg,.mov,.m4v" />
        </div>
        <div class="grid2">
          <div class="field"><label>Title / accessible name</label><input class="input" data-media-title="${i}" value="${esc(m.title)}" /></div>
          <div class="field"><label>Internal caption (not shown in the viewer)</label><input class="input" data-media-caption="${i}" value="${esc(m.caption)}" /></div>
        </div>
        <div class="media-preview">${mediaPreviewHtml(m.url, m.kind || 'auto', m.title || 'Media preview')}</div>
        <p class="tiny">Photos fill five columns on wide screens. Videos appear below, five at a time on wide screens; outside arrows slide to more items. Direct MP4/WebM files and uploads remain supported. Only the five approved TikTok video IDs can use TikTok’s official light player; caption and music info are disabled, while native playback controls and any watermark inside the video may remain. Every other iframe/embed value is blocked.</p>
      </div>`;
    })
    .join('');

  wrap.querySelectorAll('[data-media-url]').forEach((el) => el.addEventListener('input', (e) => {
    const i = Number(e.target.dataset.mediaUrl);
    const item = state.pages[pageIndex].media[i];
    item.url = e.target.value.trim();
    const card = e.target.closest('.media-item');
    const d = detect(item.url, item.kind || 'auto');
    const badge = card.querySelector('.badge');
    badge.textContent = d.label;
    badge.className = `badge ${d.cls}`;
    card.querySelector('.media-preview').innerHTML = mediaPreviewHtml(item.url, item.kind || 'auto', item.title || 'Media preview');
    if (Number($('ms-chapter').value) === pageIndex) renderMediaStudioLibrary();
  }));
  wrap.querySelectorAll('[data-media-kind]').forEach((el) => el.addEventListener('change', (e) => {
    const i = Number(e.target.dataset.mediaKind);
    state.pages[pageIndex].media[i].kind = e.target.value;
    renderMedia();
    if (Number($('ms-chapter').value) === pageIndex) renderMediaStudioLibrary();
  }));
  wrap.querySelectorAll('[data-media-title]').forEach((el) => el.addEventListener('input', (e) => {
    const i = Number(e.target.dataset.mediaTitle);
    state.pages[pageIndex].media[i].title = e.target.value;
    if (Number($('ms-chapter').value) === pageIndex) renderMediaStudioLibrary();
  }));
  wrap.querySelectorAll('[data-media-caption]').forEach((el) => el.addEventListener('input', (e) => {
    const i = Number(e.target.dataset.mediaCaption);
    state.pages[pageIndex].media[i].caption = e.target.value;
    if (Number($('ms-chapter').value) === pageIndex) renderMediaStudioLibrary();
  }));
  wrap.querySelectorAll('[data-media-file]').forEach((el) => el.addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const kind = mediaFileKind(file);
    if (!kind) { toast('Choose an image or video file'); return; }
    const ownerIndex = pageIndex;
    const item = state.pages[ownerIndex].media[Number(e.target.dataset.mediaFile)];
    try {
      item.url = await readMediaFile(file);
      item.kind = kind;
      if (!item.title) item.title = file.name;
      if (pageIndex === ownerIndex) renderMedia();
      if (Number($('ms-chapter').value) === ownerIndex) renderMediaStudioLibrary();
      scheduleAutoSave();
      toast('File attached to local draft');
    } catch (err) {
      toast(`Upload failed: ${err.message}`);
    }
  }));
  wrap.querySelectorAll('[data-media-del]').forEach((el) => el.addEventListener('click', (e) => {
    state.pages[pageIndex].media.splice(Number(e.target.dataset.mediaDel), 1);
    renderMedia();
    renderMediaStudioLibrary();
    scheduleAutoSave();
  }));
}
function bindPageEditor() {
  const page = () => state.pages[pageIndex];
  document.querySelectorAll('[data-module-copy]').forEach((el) => el.addEventListener('input', (e) => {
    const pg = page();
    pg.moduleCopy = pg.moduleCopy || {};
    const key = e.target.dataset.moduleCopy;
    if (e.target.value.trim()) pg.moduleCopy[key] = e.target.value;
    else delete pg.moduleCopy[key];
    if (!Object.keys(pg.moduleCopy).length) delete pg.moduleCopy;
  }));
  $('pe-moduleData').addEventListener('input', (e) => {
    const status = $('pe-moduleData-status');
    try {
      const value = e.target.value.trim() ? JSON.parse(e.target.value) : {};
      if (!value || Array.isArray(value) || typeof value !== 'object') throw new Error('Use a JSON object with named keys.');
      if (Object.keys(value).length) page().moduleData = value;
      else delete page().moduleData;
      status.className = 'status ok';
      status.textContent = 'Valid JSON — game content is in this chapter draft.';
    } catch (err) {
      status.className = 'status bad';
      status.textContent = `Not applied yet: ${err.message}`;
    }
  });
  $('pe-type').addEventListener('change', (e) => { page().type = e.target.value; });
  $('pe-accent').addEventListener('change', (e) => { page().accent = e.target.value; });
  $('pe-badge').addEventListener('input', (e) => { page().badge = e.target.value; });
  $('pe-title').addEventListener('input', (e) => { page().title = e.target.value; buildSelector(); refreshMusicManagerTitles(); });
  $('pe-subtitle').addEventListener('input', (e) => { page().subtitle = e.target.value; });
  $('pe-storyTitle').addEventListener('input', (e) => { page().storyTitle = e.target.value; });
  $('pe-paragraphs').addEventListener('input', (e) => {
    page().paragraphs = e.target.value.split('\n').map((s) => s.trim()).filter(Boolean);
  });
  $('pe-quote').addEventListener('input', (e) => { page().quote = e.target.value; });
  $('pe-refTitle').addEventListener('input', (e) => {
    const pg = page();
    pg.reflection = pg.reflection || { t: '', p: [] };
    pg.reflection.t = e.target.value;
    if (!e.target.value && !(pg.reflection.p || []).length) delete pg.reflection;
  });
  $('pe-refBody').addEventListener('input', (e) => {
    const pg = page();
    pg.reflection = pg.reflection || { t: '', p: [] };
    pg.reflection.p = e.target.value.split('\n').map((s) => s.trim()).filter(Boolean);
  });
  $('pe-facts').addEventListener('input', (e) => {
    page().funFacts = e.target.value.split('\n').map((s) => s.trim()).filter(Boolean);
  });
  $('pe-add-timeline').addEventListener('click', () => {
    page().timeline = page().timeline || [];
    page().timeline.push(['New step', 'What happens']);
    renderTimeline();
    scheduleAutoSave();
  });
  $('pe-add-media').addEventListener('click', () => {
    page().media.push({ title: `Chapter ${pageIndex + 1} media`, caption: '', url: '', kind: 'auto' });
    renderMedia();
    renderMediaStudioLibrary();
    toast('Media slot added');
    scheduleAutoSave();
  });
}

/* ---------------- Media Studio ---------------- */
function renderMediaStudioPreview() {
  const url = $('ms-url').value.trim();
  const kind = $('ms-kind').value || 'auto';
  const title = $('ms-title').value.trim() || 'Media preview';
  const d = detect(url, kind);
  const supported = d.kind === 'image' || d.kind === 'video' || d.kind === 'iframe';
  let loadFailed = false;
  $('ms-preview').innerHTML = mediaPreviewHtml(url, kind, title);
  const previewImage = $('ms-preview').querySelector('img');
  const previewVideo = $('ms-preview').querySelector('video');
  const mediaLoadError = () => {
    loadFailed = true;
    const status = $('ms-status');
    status.className = 'status bad';
    status.textContent = 'Could not load this media. Check that the URL is public and direct (and that the host allows playback).';
    $('ms-add').disabled = true;
  };
  if (previewImage) previewImage.addEventListener('error', mediaLoadError, { once: true });
  if (previewVideo) previewVideo.addEventListener('error', mediaLoadError, { once: true });
  const open = $('ms-open-link');
  const safe = safePublicUrl(url);
  if (safe && supported && /^https?:\/\//i.test(safe)) {
    open.href = safe;
    open.hidden = false;
  } else {
    open.hidden = true;
    open.removeAttribute('href');
  }
  $('ms-add').disabled = !safe || !supported || loadFailed;
  const status = $('ms-status');
  if (!url) {
    status.className = 'status';
    status.textContent = '';
  } else if (!safe) {
    status.className = 'status bad';
    status.textContent = 'Use a public http:// or https:// link (or a site-relative assets/ path).';
  } else if (!supported) {
    status.className = 'status bad';
    status.textContent = d.label.includes('TIKTOK')
      ? 'This TikTok is not one of the five approved links. Use an approved link or a direct MP4/WebM file.'
      : 'Only the five approved TikTok links may use iframes. Other embeds are blocked; use a direct image or MP4/WebM file.';
  } else if (d.kind === 'iframe') {
    status.className = 'status ok';
    status.textContent = 'Approved TikTok light player detected. Caption and music info are disabled; native controls and any video watermark may remain.';
  } else if (d.kind === 'video') {
    status.className = 'status ok';
    status.textContent = 'Direct video detected — five videos show together and outside arrows reveal more.';
  } else {
    status.className = 'status ok';
    status.textContent = 'Image detected — it will open in the site’s centered photo viewer.';
  }
}

function renderMediaStudioLibrary() {
  const host = $('ms-library');
  if (!host || !state || !state.pages.length) return;
  const idx = Math.max(0, Math.min(state.pages.length - 1, Number($('ms-chapter')?.value ?? pageIndex)));
  const page = state.pages[idx];
  if (!page) { host.innerHTML = '<p class="muted">No chapter selected.</p>'; return; }
  const items = page.media || [];
  if (!items.length) {
    host.innerHTML = '<p class="muted">No media in this chapter yet. Add a public link above.</p>';
    return;
  }
  host.innerHTML = items.map((m, i) => {
    const d = detect(m.url, m.kind || 'auto');
    return `<article class="studio-media-item">
      <div class="media-head"><span class="badge ${d.cls}">${esc(d.label)}</span><div class="media-studio-actions" style="margin:0;"><button class="btn outline" data-ms-edit="${i}" type="button">Edit details</button><button class="del-btn" data-ms-remove="${i}" type="button">Remove</button></div></div>
      <strong>${esc(m.title || 'Untitled media')}</strong>
      <p class="tiny">${esc(m.caption || (/^data:(image|video)\//i.test(m.url || '') ? 'Uploaded file embedded in this draft' : m.url) || 'No caption or link yet')}</p>
      ${m.url ? `<details class="studio-preview"><summary>Preview / play</summary><div class="media-preview">${mediaPreviewHtml(m.url, m.kind || 'auto', m.title || 'Media preview')}</div></details>` : ''}
    </article>`;
  }).join('');
  host.querySelectorAll('[data-ms-edit]').forEach((btn) => btn.addEventListener('click', (e) => {
    const i = Number(e.currentTarget.dataset.msEdit);
    pageIndex = idx;
    $('page-selector').value = String(pageIndex);
    $('ms-chapter').value = String(pageIndex);
    renderPageEditor();
    activateTab('tab-chapters');
    const mediaSection = $('pe-media-section');
    mediaSection?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    setTimeout(() => mediaSection?.querySelector(`[data-media-url="${i}"]`)?.focus(), 250);
  }));
  host.querySelectorAll('[data-ms-remove]').forEach((btn) => btn.addEventListener('click', (e) => {
    const i = Number(e.currentTarget.dataset.msRemove);
    page.media.splice(i, 1);
    renderMediaStudioLibrary();
    if (idx === pageIndex) renderPageEditor();
    scheduleAutoSave();
    toast('Removed from chapter draft');
  }));
}

function bindMediaStudio() {
  const chapterSelect = $('ms-chapter');
  chapterSelect.addEventListener('change', (e) => {
    pageIndex = Number(e.target.value);
    $('page-selector').value = String(pageIndex);
    renderPageEditor();
    renderMediaStudioLibrary();
  });
  let previewTimer = null;
  const updatePreview = () => {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(renderMediaStudioPreview, 240);
  };
  ['ms-url', 'ms-title', 'ms-caption'].forEach((id) => $(id).addEventListener('input', updatePreview));
  $('ms-kind').addEventListener('change', renderMediaStudioPreview);
  $('ms-add').addEventListener('click', () => {
    const url = safePublicUrl($('ms-url').value);
    if (!url) {
      $('ms-status').className = 'status bad';
      $('ms-status').textContent = 'Add a valid public link first.';
      return;
    }
    const detected = detect(url, $('ms-kind').value || 'auto');
    if (!['image', 'video', 'iframe'].includes(detected.kind)) {
      $('ms-status').className = 'status bad';
      $('ms-status').textContent = detected.label.includes('TIKTOK')
        ? 'This TikTok is not one of the five approved links. Use an approved link or direct MP4/WebM file.'
        : 'Use a direct image/MP4/WebM file or one of the five approved TikTok links; other embeds are not added.';
      return;
    }
    const page = state.pages[pageIndex];
    page.media = page.media || [];
    page.media.push({
      url,
      kind: $('ms-kind').value || 'auto',
      title: $('ms-title').value.trim() || `Chapter ${pageIndex + 1} media`,
      caption: $('ms-caption').value.trim()
    });
    renderPageEditor();
    renderMediaStudioLibrary();
    scheduleAutoSave();
    $('ms-url').value = '';
    $('ms-title').value = '';
    $('ms-caption').value = '';
    renderMediaStudioPreview();
    $('ms-status').className = 'status ok';
    $('ms-status').textContent = `Added to Chapter ${pageIndex + 1}. Draft saved in this browser — preview or publish when ready.`;
    toast(`Added to Chapter ${pageIndex + 1}`);
  });

  const fileInput = $('ms-files');
  const fileButton = $('ms-add-files');
  fileInput.addEventListener('change', () => {
    const count = fileInput.files ? fileInput.files.length : 0;
    fileButton.disabled = count === 0;
    $('ms-status').className = 'status';
    $('ms-status').textContent = count ? `${count} file${count === 1 ? '' : 's'} ready to add — no item-count limit.` : '';
  });
  fileButton.addEventListener('click', async () => {
    const files = Array.from(fileInput.files || []);
    if (!files.length) return;
    const ownerIndex = Number(chapterSelect.value);
    const page = state.pages[ownerIndex];
    page.media = page.media || [];
    let added = 0;
    fileButton.disabled = true;
    fileInput.disabled = true;
    try {
      for (const file of files) {
        const kind = mediaFileKind(file);
        if (!kind) throw new Error(`${file.name}: choose an image or video file.`);
        $('ms-status').className = 'status working';
        $('ms-status').textContent = `Reading file ${added + 1} of ${files.length}: ${file.name}`;
        const url = await readMediaFile(file);
        page.media.push({ url, kind, title: file.name, caption: '' });
        added++;
      }
      if (pageIndex === ownerIndex) renderPageEditor();
      renderMediaStudioLibrary();
      scheduleAutoSave();
      $('ms-status').className = 'status ok';
      $('ms-status').textContent = `Added ${added} upload${added === 1 ? '' : 's'} to Chapter ${ownerIndex + 1}. No item-count cap was applied.`;
      toast(`Added ${added} file${added === 1 ? '' : 's'} to Chapter ${ownerIndex + 1}`);
      fileInput.value = '';
    } catch (err) {
      if (added) {
        if (pageIndex === ownerIndex) renderPageEditor();
        renderMediaStudioLibrary();
        scheduleAutoSave();
      }
      $('ms-status').className = 'status bad';
      $('ms-status').textContent = `${err.message}${added ? ` ${added} earlier file${added === 1 ? ' was' : 's were'} kept in the draft.` : ''}`;
    } finally {
      fileInput.disabled = false;
      fileButton.disabled = !fileInput.files || fileInput.files.length === 0;
    }
  });
  renderMediaStudioPreview();
}

/* ---------------- Music manager ---------------- */
function currentMusicTrack(card) {
  if (!card || !state || !state.music) return null;
  if (card.dataset.musicScope === 'main') return state.music.main;
  return state.music.chapters[Number(card.dataset.musicIndex)] || null;
}

function clearMusicMetadata(track) {
  ['credit', 'license', 'licenseUrl', 'sourcePage', 'fileName'].forEach((key) => delete track[key]);
}

function musicSourceHtml(track) {
  if (!track.url) return 'Birthday melody synthesized in this browser · no external audio file required.';
  if (/^data:audio\//i.test(track.url)) {
    return `Uploaded audio · ${esc(track.fileName || 'embedded file')} · saved inside this draft/config.`;
  }
  const credit = [track.credit, track.license].filter(Boolean).map(esc).join(' · ');
  const source = /^https?:\/\//i.test(track.sourcePage || '')
    ? ` <a href="${esc(track.sourcePage)}" target="_blank" rel="noopener noreferrer">Source &amp; license</a>`
    : '';
  return `${credit || 'Public audio URL'}${source}`;
}

function musicPreviewHtml(track) {
  if (!track.url) return '<p class="tiny">No file assigned. This row’s Happy Birthday browser arrangement is ready.</p>';
  const url = safeMusicUrl(track.url);
  if (!url) return '<p class="status bad">Enter a valid public HTTP/HTTPS audio URL, a site-relative audio path, or upload a file.</p>';
  const label = track.name || 'Assigned music';
  return `<audio data-music-preview-audio class="music-audio-preview" controls preload="none" src="${esc(url)}" aria-label="Preview ${esc(label)}">Your browser does not support audio playback.</audio>`;
}

function musicCardHtml(scope, index, page) {
  const track = scope === 'main' ? state.music.main : state.music.chapters[index];
  const key = scope === 'main' ? 'main' : String(index + 1);
  const embedded = /^data:audio\//i.test(track.url || '');
  const hasAudio = Boolean(safeMusicUrl(track.url));
  const eyebrow = scope === 'main' ? 'SHARED MAIN' : `PAGE ${String(index + 1).padStart(2, '0')}`;
  const title = scope === 'main' ? 'Shared background music' : (page.title || `Chapter ${index + 1}`);
  const badge = embedded ? 'UPLOADED AUDIO' : (hasAudio ? 'PUBLIC AUDIO URL' : (track.url ? 'CHECK URL' : 'BIRTHDAY SYNTH'));
  return `<article class="music-track-card" data-music-track data-music-scope="${scope}" data-music-index="${index}">
    <div class="music-track-head">
      <div><span class="music-page-number">${eyebrow}</span><h3>${esc(title)}</h3></div>
      <span class="badge music-state${hasAudio ? ' assigned' : ''}" data-music-badge>${badge}</span>
    </div>
    <div class="grid2">
      <div class="field">
        <label for="music-name-${key}">Music name</label>
        <input id="music-name-${key}" class="input" type="text" data-music-name value="${esc(track.name)}" placeholder="e.g. Birthday acoustic guitar" />
      </div>
      <div class="field">
        <label for="music-url-${key}">Public music URL</label>
        <input id="music-url-${key}" class="input" type="text" inputmode="url" data-music-url data-embedded="${embedded ? 'true' : 'false'}" value="${esc(embedded ? '' : track.url)}" placeholder="${embedded ? 'Uploaded file embedded — paste a URL to replace it' : 'https://example.com/birthday-music.mp3'}" autocomplete="url" />
      </div>
    </div>
    <div class="music-upload-row">
      <div class="field">
        <label for="music-file-${key}">Or upload replacement music</label>
        <input id="music-file-${key}" class="input file-input" type="file" data-music-file accept="audio/*,.mp3,.wav,.ogg,.oga,.m4a,.aac,.flac,.opus,.weba" />
      </div>
      <button class="btn outline music-clear" type="button" data-music-clear ${!track.url && !track.name ? 'disabled' : ''}>Clear &amp; use fallback</button>
    </div>
    <div class="music-preview" data-music-preview>${musicPreviewHtml(track)}</div>
    <p class="tiny music-source" data-music-source>${musicSourceHtml(track)}</p>
    <p class="status" data-music-card-status role="status" aria-live="polite"></p>
  </article>`;
}

function refreshMusicManagerTitles() {
  if (!state) return;
  document.querySelectorAll('[data-music-track][data-music-scope="chapter"]').forEach((card) => {
    const index = Number(card.dataset.musicIndex);
    const page = state.pages[index];
    const heading = card.querySelector('h3');
    if (page && heading) heading.textContent = page.title || `Chapter ${index + 1}`;
  });
}

function renderMusicManager() {
  const host = $('music-track-list');
  if (!host || !state) return;
  const rawMusic = state.music && typeof state.music === 'object' ? state.music : {};
  const rawChapters = Array.isArray(rawMusic.chapters) ? rawMusic.chapters : [];
  state.music = {
    ...rawMusic,
    main: normalizeMusicTrack(rawMusic.main),
    chapters: state.pages.map((page, index) => normalizeMusicTrack(rawChapters[index] ?? page.music))
  };
  host.innerHTML = [
    musicCardHtml('main', -1, null),
    ...state.pages.map((page, index) => musicCardHtml('chapter', index, page))
  ].join('');
}

function setMusicMessage(card, message, tone = '', validation = false) {
  const status = card.querySelector('[data-music-card-status]');
  if (!status) return;
  status.className = `status ${tone}`.trim();
  status.textContent = message;
  status.dataset.validation = validation ? 'true' : 'false';
}

function refreshMusicCard(card, syncInputs = false) {
  const track = currentMusicTrack(card);
  if (!track) return;
  const embedded = /^data:audio\//i.test(track.url || '');
  const nameInput = card.querySelector('[data-music-name]');
  const urlInput = card.querySelector('[data-music-url]');
  if (syncInputs) {
    nameInput.value = track.name;
    urlInput.value = embedded ? '' : track.url;
    urlInput.placeholder = embedded ? 'Uploaded file embedded — paste a URL to replace it' : 'https://example.com/birthday-music.mp3';
  }
  urlInput.dataset.embedded = embedded ? 'true' : 'false';
  const badge = card.querySelector('[data-music-badge]');
  const hasAudio = Boolean(safeMusicUrl(track.url));
  badge.textContent = embedded ? 'UPLOADED AUDIO' : (hasAudio ? 'PUBLIC AUDIO URL' : (track.url ? 'CHECK URL' : 'BIRTHDAY SYNTH'));
  badge.classList.toggle('assigned', hasAudio);
  card.querySelector('[data-music-preview]').innerHTML = musicPreviewHtml(track);
  card.querySelector('[data-music-source]').innerHTML = musicSourceHtml(track);
  card.querySelector('[data-music-clear]').disabled = !track.url && !track.name;
  if (track.url && !safeMusicUrl(track.url)) {
    setMusicMessage(card, 'This URL is not valid for audio. Use public HTTP/HTTPS, a relative audio path, or an upload.', 'bad', true);
  } else if (card.querySelector('[data-music-card-status]').dataset.validation === 'true') {
    setMusicMessage(card, '');
  }
}

function collectMusicTracks() {
  if (!state || !state.music) return;
  document.querySelectorAll('[data-music-track]').forEach((card) => {
    const track = currentMusicTrack(card);
    if (!track) return;
    track.name = card.querySelector('[data-music-name]').value.trim();
    const urlInput = card.querySelector('[data-music-url]');
    if (urlInput.dataset.embedded !== 'true') {
      const nextUrl = urlInput.value.trim();
      if (nextUrl !== track.url) clearMusicMetadata(track);
      track.url = nextUrl;
      track.source = nextUrl ? 'url' : 'synth';
    }
  });
}

function bindMusicManager() {
  const host = $('music-track-list');
  if (!host || host.dataset.bound) return;
  host.dataset.bound = 'true';

  host.addEventListener('input', (event) => {
    const card = event.target.closest('[data-music-track]');
    if (!card) return;
    const track = currentMusicTrack(card);
    if (!track) return;
    if (event.target.matches('[data-music-name]')) {
      track.name = event.target.value;
      card.querySelector('[data-music-clear]').disabled = !track.url && !track.name;
      scheduleAutoSave();
    } else if (event.target.matches('[data-music-url]')) {
      setMusicMessage(card, '');
      clearMusicMetadata(track);
      track.url = event.target.value.trim();
      track.source = track.url ? 'url' : 'synth';
      event.target.dataset.embedded = 'false';
      refreshMusicCard(card);
      scheduleAutoSave();
    }
  });

  host.addEventListener('change', async (event) => {
    if (!event.target.matches('[data-music-file]')) return;
    const card = event.target.closest('[data-music-track]');
    const input = event.target;
    const file = input.files && input.files[0];
    if (!card || !file) return;
    if (!musicFileKind(file)) {
      setMusicMessage(card, 'Choose an audio file such as MP3, OGG, WAV, M4A, AAC, FLAC or Opus.', 'bad', true);
      input.value = '';
      return;
    }
    const token = String(Number(card.dataset.uploadToken || 0) + 1);
    card.dataset.uploadToken = token;
    input.disabled = true;
    setMusicMessage(card, `Reading ${file.name}…`, 'working');
    try {
      const dataUrl = await readMediaFile(file);
      const url = normalizedAudioDataUrl(dataUrl, file);
      if (!card.isConnected || card.dataset.uploadToken !== token) return;
      const track = currentMusicTrack(card);
      if (!track) throw new Error('This music row is no longer available.');
      clearMusicMetadata(track);
      track.url = url;
      track.source = 'upload';
      track.fileName = file.name;
      track.name = file.name.replace(/\.[^.]+$/, '');
      refreshMusicCard(card, true);
      setMusicMessage(card, `${file.name} is assigned to this row. Preview it here, then preview the public page or publish the config.`, 'ok');
      scheduleAutoSave();
      toast('Music uploaded to local draft');
    } catch (error) {
      setMusicMessage(card, `Upload failed: ${error.message}`, 'bad', true);
    } finally {
      input.disabled = false;
      input.value = '';
    }
  });

  host.addEventListener('click', (event) => {
    const button = event.target.closest('[data-music-clear]');
    if (!button) return;
    const card = button.closest('[data-music-track]');
    const track = currentMusicTrack(card);
    if (!track) return;
    clearMusicMetadata(track);
    track.name = '';
    track.url = '';
    track.source = 'synth';
    card.dataset.uploadToken = String(Number(card.dataset.uploadToken || 0) + 1);
    refreshMusicCard(card, true);
    setMusicMessage(card, 'Assigned audio cleared. This row now uses its Happy Birthday browser arrangement.', 'ok');
    scheduleAutoSave();
  });

  host.addEventListener('error', (event) => {
    if (!event.target.matches('audio[data-music-preview-audio]')) return;
    const card = event.target.closest('[data-music-track]');
    if (card) setMusicMessage(card, 'The preview could not load. Check that the file is valid, public and allows direct hotlinking.', 'bad', true);
  }, true);
}

/* ---------------- save / backup ---------------- */
let draftTimer = null;
function setDraftStatus(message, tone = '') {
  const el = $('draft-status');
  if (!el) return;
  el.textContent = message;
  el.className = `draft-status ${tone}`;
}

function refreshAdvancedJson() {
  const editor = $('advanced-json');
  if (!editor || !state || document.activeElement === editor) return;
  editor.value = JSON.stringify(state, null, 2);
}

function scheduleAutoSave() {
  if (!state) return;
  setDraftStatus('Saving draft…', 'working');
  clearTimeout(draftTimer);
  draftTimer = setTimeout(() => {
    try {
      collectGlobals();
      state.meta.contentRevision = nextDraftRevision();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      refreshAdvancedJson();
      setDraftStatus(`Draft saved in this browser at ${new Date().toLocaleTimeString()}. Publish to update the public site.`, 'saved');
    } catch (err) {
      setDraftStatus(`Could not save draft: ${err.message}`, 'error');
    }
  }, 450);
}

function applyAdvancedJson() {
  const out = $('json-status');
  try {
    const parsed = JSON.parse($('advanced-json').value);
    if (!parsed.meta || !Array.isArray(parsed.pages)) throw new Error('Config must contain meta and a pages array.');
    if (parsed.pages.length !== 24) throw new Error('Aik-Din must keep all 24 chapters.');
    state = normalizeConfig(parsed);
    state.meta.contentRevision = nextDraftRevision();
    pageIndex = Math.min(pageIndex, Math.max(0, state.pages.length - 1));
    bindGlobals();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    $('advanced-json').value = JSON.stringify(state, null, 2);
    out.className = 'status ok';
    out.textContent = 'Valid JSON applied and saved as a local draft. Preview it or publish when ready.';
    setDraftStatus('Advanced JSON applied and saved locally. Publish to update the public site.', 'saved');
    toast('Config applied');
  } catch (err) {
    out.className = 'status bad';
    out.textContent = `Not applied: ${err.message}`;
  }
}

function saveLocal() {
  collectGlobals();
  try {
    state.meta.contentRevision = nextDraftRevision();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    refreshAdvancedJson();
    setDraftStatus(`Draft saved in this browser at ${new Date().toLocaleTimeString()}. Publish to update the public site.`, 'saved');
    toast('Draft saved — preview or publish');
  } catch (err) {
    setDraftStatus(`Could not save draft: ${err.message}. Try public URLs instead of large embedded uploads.`, 'error');
    toast('Browser storage is full — draft not saved');
  }
}

function exportJson() {
  collectGlobals();
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'config.json';
  a.click();
  URL.revokeObjectURL(a.href);
}

async function pushToGitHub() {
  collectGlobals();
  const owner = $('gh-owner').value.trim();
  const repo = $('gh-repo').value.trim();
  const branch = $('gh-branch').value.trim() || 'main';
  const token = $('gh-token').value.trim();
  const out = $('gh-status');
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    out.className = 'status bad';
    out.textContent = `Draft could not be saved in this browser: ${err.message}`;
    setDraftStatus('Publishing stopped because the local draft could not be saved.', 'error');
    return;
  }

  if (!owner || !repo || !token) {
    out.className = 'status bad';
    out.textContent = 'Add the GitHub owner, repository and a token with permission to update this repository.';
    setDraftStatus('Draft saved locally. Add GitHub publishing details to make it public.', 'working');
    activateTab('tab-publish');
    return;
  }
  localStorage.setItem(GH_KEY, JSON.stringify({ owner, repo, branch, token }));

  const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/data/config.json`;
  const headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' };

  try {
    out.className = 'status working';
    out.textContent = 'Reading current file…';
    setDraftStatus('Publishing your draft to GitHub…', 'working');
    let sha = null;
    const get = await fetch(`${url}?ref=${encodeURIComponent(branch)}`, { headers });
    if (get.ok) {
      const current = await get.json();
      sha = current.sha;
      if (current.content) {
        try {
          const binary = atob(String(current.content).replace(/\s/g, ''));
          const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
          const currentConfig = JSON.parse(new TextDecoder().decode(bytes));
          latestPublishedRevision = Math.max(latestPublishedRevision, revisionOf(currentConfig));
        } catch (e) { /* large GitHub responses may omit inline content */ }
      }
    } else if (get.status !== 404) throw new Error(`read failed (${get.status})`);

    // Monotonic revisions let every browser distinguish a newer publish from
    // an older local draft without deleting that draft.
    state.meta.contentRevision = nextDraftRevision();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    out.textContent = 'Pushing…';
    const put = await fetch(url, {
      method: 'PUT',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: `Aik-Din: update content via Control Room (${new Date().toISOString()})`,
        content: b64(JSON.stringify(state, null, 2)),
        branch,
        ...(sha ? { sha } : {})
      })
    });
    if (!put.ok) {
      const err = await put.json().catch(() => ({}));
      throw new Error(err.message || `push failed (${put.status})`);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    refreshAdvancedJson();
    const live = `https://${owner.toLowerCase()}.github.io/${repo}/`;
    out.className = 'status ok';
    out.innerHTML = `Config published to GitHub. Pages will update after its rebuild: <a href="${live}" target="_blank" rel="noopener" style="color:#D4AF37">${live}</a>`;
    setDraftStatus('Published to GitHub. Public Pages site is rebuilding now.', 'saved');
  } catch (err) {
    out.className = 'status bad';
    out.textContent = `Failed: ${err.message}`;
    setDraftStatus(`Publish failed: ${err.message}`, 'error');
  }
}

function activateTab(tabId) {
  document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabId));
  document.querySelectorAll('.tab-pane').forEach((pane) => pane.classList.toggle('active', pane.id === tabId));
  if (tabId === 'tab-music') refreshMusicManagerTitles();
}

/* ---------------- boot ---------------- */
document.addEventListener('DOMContentLoaded', async () => {
  state = await loadConfig();

  const gate = $('pin-gate');
  const expected = String(state.meta?.adminPin || '1234');
  if (sessionStorage.getItem(UNLOCK_KEY) === 'true') gate.classList.add('hidden');

  $('pin-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if ($('pin-input').value.trim() === expected) {
      sessionStorage.setItem(UNLOCK_KEY, 'true');
      gate.classList.add('hidden');
    } else {
      $('pin-error').textContent = 'Wrong PIN.';
    }
  });

  bindGlobals();
  setDraftStatus('Draft ready. Changes auto-save in this browser; publish to update the public site.', 'saved');

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activateTab(btn.dataset.tab);
      if (btn.dataset.tab === 'tab-media') renderMediaStudioLibrary();
    });
  });

  $('page-selector').addEventListener('change', (e) => {
    pageIndex = Number(e.target.value);
    $('ms-chapter').value = String(pageIndex);
    renderPageEditor();
    renderMediaStudioLibrary();
  });
  bindMediaStudio();

  $('logo-upload').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      state.meta.logoUrl = String(reader.result);
      $('g-logoUrl').dataset.embedded = 'true';
      $('g-logoUrl').value = 'Uploaded image embedded in this draft';
      $('logo-preview').src = String(reader.result);
      scheduleAutoSave();
      toast('Logo attached to draft');
    };
    reader.readAsDataURL(file);
  });

  $('g-logoUrl').addEventListener('input', (e) => {
    e.target.dataset.embedded = '';
    $('logo-preview').src = e.target.value;
  });
  $('btn-save').addEventListener('click', saveLocal);
  $('btn-export').addEventListener('click', exportJson);
  $('btn-push').addEventListener('click', pushToGitHub);
  $('btn-publish-top').addEventListener('click', pushToGitHub);
  $('json-refresh').addEventListener('click', () => { collectGlobals(); refreshAdvancedJson(); $('json-status').textContent = 'Current form values copied into the JSON editor.'; $('json-status').className = 'status ok'; });
  $('json-apply').addEventListener('click', applyAdvancedJson);
  document.addEventListener('input', (e) => {
    if (!e.target.closest('.admin-content')) return;
    if (e.target.id === 'advanced-json' || e.target.type === 'file' || e.target.type === 'password') return;
    scheduleAutoSave();
  });
  document.addEventListener('change', (e) => {
    if (!e.target.closest('.admin-content')) return;
    if (e.target.id === 'advanced-json' || e.target.type === 'file' || e.target.type === 'password') return;
    scheduleAutoSave();
  });
  $('btn-reset').addEventListener('click', () => {
    if (!confirm('Discard the local draft and reload the published config?')) return;
    localStorage.removeItem(STORAGE_KEY);
    location.reload();
  });
  $('import-file').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed.meta || !Array.isArray(parsed.pages) || parsed.pages.length !== 24) throw new Error('bad file');
        state = normalizeConfig(parsed);
        state.meta.contentRevision = nextDraftRevision();
        pageIndex = 0;
        bindGlobals();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        setDraftStatus('Imported config saved as a local draft. Publish to update the public site.', 'saved');
        toast('Imported');
      } catch (err) {
        alert('That file is not a valid config.json');
      }
    };
    reader.readAsText(file);
  });
});
