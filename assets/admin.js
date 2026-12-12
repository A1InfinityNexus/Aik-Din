/**
 * ============================================================================
 * Royal Black & Gold Admin Control Studio Engine
 * Features:
 * - Full visual editor for every section (Hero, Envelope, Letter, Cake,
 *   Memories Gallery + Photo Upload/URL, Tribute Cards, Gift Box, Wishes Wall,
 *   Theme Colors & Effects)
 * - Direct GitHub Repository Sync (Commits directly to `data/config.json` via
 *   GitHub Contents REST API so live GitHub Pages updates automatically!)
 * - Instant Local Preview Save + 1-Click Shareable Link Generator (?cfg=...)
 * - Import / Export `config.json`
 * ============================================================================
 */

const STORAGE_KEY = 'royal_bday_custom_config_v1';
const GH_SETTINGS_KEY = 'royal_bday_github_sync_v1';
const SESSION_UNLOCK_KEY = 'royal_bday_admin_unlocked';

let state = null;

function showToast(message) {
  const toast = document.getElementById('admin-toast');
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3400);
}

function encodeBase64Unicode(str) {
  return btoa(
    encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (_, p1) =>
      String.fromCharCode('0x' + p1)
    )
  );
}

async function fetchInitialConfig() {
  const local = localStorage.getItem(STORAGE_KEY);
  if (local) {
    try {
      return JSON.parse(local);
    } catch (e) {
      // continue to repo fetch
    }
  }
  try {
    const res = await fetch(`data/config.json?t=${Date.now()}`);
    if (res.ok) return await res.json();
  } catch (e) {
    // fallback
  }
  return {
    meta: {
      siteTitle: 'A Golden Celebration — Happy Birthday',
      adminPin: '1234',
      theme: {
        primaryGold: '#D4AF37',
        lightGold: '#F7E7CE',
        darkBg: '#060608',
        enableParticles: true,
        enableCursorTrail: true,
        enableMusic: true
      }
    },
    hero: {
      badge: 'A ROYAL CELEBRATION',
      greeting: 'Happy Birthday',
      recipientName: 'Zara',
      age: '24',
      showAgeBadge: true,
      subtitle: 'May your year ahead shimmer with golden moments and unforgettable elegance.',
      birthdayDate: '2026-12-25T00:00:00',
      showCountdown: true,
      ctaText: 'Unwrap Your Surprise'
    },
    envelope: {
      enabled: true,
      sealText: 'Z',
      frontLabel: 'Exclusively For You',
      tapHint: 'Click the Golden Wax Seal to Open'
    },
    letter: {
      enabled: true,
      heading: 'A Personal Note For You',
      salutation: 'Dearest Zara,',
      paragraphs: [
        'On this extraordinary day, the world celebrates the brilliance, warmth, and grace you bring into every room you enter.',
        'Here is to radiant health, timeless memories, and a celebration worthy of royalty.'
      ],
      signOff: 'With Endless Love & Warmest Wishes,',
      senderName: 'Your Loved Ones'
    },
    cake: {
      enabled: true,
      heading: 'Make a Golden Wish',
      instruction: 'Close your eyes, make a wish, and blow out the candles!',
      wishRevealedMessage: '✨ May every secret wish of your heart turn into reality this year! ✨',
      candleCount: 5
    },
    gallery: {
      enabled: true,
      heading: 'Cherished Golden Memories',
      subheading: 'Moments frozen in time that make life sparkle',
      items: []
    },
    timeline: {
      enabled: true,
      heading: 'Reasons We Celebrate You',
      items: []
    },
    giftBox: {
      enabled: true,
      heading: 'Your Royal Gift Awaits',
      subtitle: 'Tap the luxury gift box to reveal your special birthday surprise',
      surpriseTitle: 'VIP Birthday Experience!',
      surpriseMessage: 'Get ready for an unforgettable celebratory dinner curated exclusively for you!',
      couponCode: 'ROYAL-BDAY-2026'
    },
    wishesWall: {
      enabled: true,
      heading: 'Wall of Golden Wishes',
      allowVisitorPost: true,
      items: []
    },
    footer: {
      text: 'Crafted with Golden Love & Celebration',
      showAdminLink: true
    }
  };
}

/* ============================================================================
   Populate Form Fields from State
   ============================================================================ */
function bindStateToInputs() {
  // Hero & Envelope
  document.getElementById('f-site-title').value = state.meta?.siteTitle || '';
  document.getElementById('f-hero-badge').value = state.hero?.badge || '';
  document.getElementById('f-hero-greeting').value = state.hero?.greeting || '';
  document.getElementById('f-hero-name').value = state.hero?.recipientName || '';
  document.getElementById('f-hero-age').value = state.hero?.age || '';
  document.getElementById('f-hero-show-age').checked = state.hero?.showAgeBadge !== false;
  document.getElementById('f-hero-subtitle').value = state.hero?.subtitle || '';
  document.getElementById('f-hero-date').value = (state.hero?.birthdayDate || '').slice(0, 16);
  document.getElementById('f-hero-show-cd').checked = state.hero?.showCountdown !== false;
  document.getElementById('f-hero-cta').value = state.hero?.ctaText || '';

  document.getElementById('f-env-enabled').checked = state.envelope?.enabled !== false;
  document.getElementById('f-env-seal').value = state.envelope?.sealText || '';
  document.getElementById('f-env-label').value = state.envelope?.frontLabel || '';
  document.getElementById('f-env-hint').value = state.envelope?.tapHint || '';

  // Letter
  document.getElementById('f-letter-enabled').checked = state.letter?.enabled !== false;
  document.getElementById('f-letter-heading').value = state.letter?.heading || '';
  document.getElementById('f-letter-salutation').value = state.letter?.salutation || '';
  document.getElementById('f-letter-paragraphs').value = (state.letter?.paragraphs || []).join('\n\n');
  document.getElementById('f-letter-signoff').value = state.letter?.signOff || '';
  document.getElementById('f-letter-sender').value = state.letter?.senderName || '';

  // Cake & Gift Box
  document.getElementById('f-cake-enabled').checked = state.cake?.enabled !== false;
  document.getElementById('f-cake-heading').value = state.cake?.heading || '';
  document.getElementById('f-cake-instruction').value = state.cake?.instruction || '';
  document.getElementById('f-cake-reveal').value = state.cake?.wishRevealedMessage || '';
  document.getElementById('f-cake-candles').value = state.cake?.candleCount || 5;

  document.getElementById('f-gift-enabled').checked = state.giftBox?.enabled !== false;
  document.getElementById('f-gift-heading').value = state.giftBox?.heading || '';
  document.getElementById('f-gift-subtitle').value = state.giftBox?.subtitle || '';
  document.getElementById('f-gift-title').value = state.giftBox?.surpriseTitle || '';
  document.getElementById('f-gift-msg').value = state.giftBox?.surpriseMessage || '';
  document.getElementById('f-gift-coupon').value = state.giftBox?.couponCode || '';

  // Gallery
  document.getElementById('f-gallery-enabled').checked = state.gallery?.enabled !== false;
  document.getElementById('f-gallery-heading').value = state.gallery?.heading || '';
  document.getElementById('f-gallery-sub').value = state.gallery?.subheading || '';
  renderGalleryRepeater();

  // Timeline / Reasons
  document.getElementById('f-tl-enabled').checked = state.timeline?.enabled !== false;
  document.getElementById('f-tl-heading').value = state.timeline?.heading || '';
  renderTimelineRepeater();

  // Wishes Wall
  document.getElementById('f-wishes-enabled').checked = state.wishesWall?.enabled !== false;
  document.getElementById('f-wishes-heading').value = state.wishesWall?.heading || '';
  document.getElementById('f-wishes-visitor').checked = state.wishesWall?.allowVisitorPost !== false;
  renderWishesRepeater();

  // Theme & Security
  document.getElementById('f-theme-gold').value = state.meta?.theme?.primaryGold || '#D4AF37';
  document.getElementById('f-theme-light').value = state.meta?.theme?.lightGold || '#F7E7CE';
  document.getElementById('f-theme-bg').value = state.meta?.theme?.darkBg || '#060608';
  document.getElementById('f-theme-particles').checked = state.meta?.theme?.enableParticles !== false;
  document.getElementById('f-theme-cursor').checked = state.meta?.theme?.enableCursorTrail !== false;
  document.getElementById('f-theme-music').checked = state.meta?.theme?.enableMusic !== false;
  document.getElementById('f-footer-text').value = state.footer?.text || '';
  document.getElementById('f-footer-admin').checked = state.footer?.showAdminLink !== false;
  document.getElementById('f-admin-pin').value = state.meta?.adminPin || '1234';
  document.getElementById('f-private-gate-enabled').checked = state.meta?.privateSiteGate?.enabled === true;
  document.getElementById('f-private-gate-pin').value = state.meta?.privateSiteGate?.accessPin || '2026';

  // Load saved GitHub Repo Connection settings
  try {
    const gh = JSON.parse(localStorage.getItem(GH_SETTINGS_KEY) || '{}');
    if (gh.owner) document.getElementById('gh-owner').value = gh.owner;
    if (gh.repo) document.getElementById('gh-repo').value = gh.repo;
    if (gh.branch) document.getElementById('gh-branch').value = gh.branch;
    if (gh.token) document.getElementById('gh-token').value = gh.token;
  } catch {}
}

/* ============================================================================
   Collect Form Inputs Back Into State Object
   ============================================================================ */
function collectInputsToState() {
  state.meta = state.meta || {};
  state.meta.siteTitle = document.getElementById('f-site-title').value.trim();
  state.meta.adminPin = document.getElementById('f-admin-pin').value.trim() || '1234';
  state.meta.privateSiteGate = {
    enabled: document.getElementById('f-private-gate-enabled').checked,
    accessPin: document.getElementById('f-private-gate-pin').value.trim() || '2026'
  };
  state.meta.theme = {
    primaryGold: document.getElementById('f-theme-gold').value,
    lightGold: document.getElementById('f-theme-light').value,
    darkBg: document.getElementById('f-theme-bg').value,
    enableParticles: document.getElementById('f-theme-particles').checked,
    enableCursorTrail: document.getElementById('f-theme-cursor').checked,
    enableMusic: document.getElementById('f-theme-music').checked
  };

  state.hero = {
    badge: document.getElementById('f-hero-badge').value.trim(),
    greeting: document.getElementById('f-hero-greeting').value.trim(),
    recipientName: document.getElementById('f-hero-name').value.trim(),
    age: document.getElementById('f-hero-age').value.trim(),
    showAgeBadge: document.getElementById('f-hero-show-age').checked,
    subtitle: document.getElementById('f-hero-subtitle').value.trim(),
    birthdayDate: document.getElementById('f-hero-date').value,
    showCountdown: document.getElementById('f-hero-show-cd').checked,
    ctaText: document.getElementById('f-hero-cta').value.trim()
  };

  state.envelope = {
    enabled: document.getElementById('f-env-enabled').checked,
    sealText: document.getElementById('f-env-seal').value.trim(),
    frontLabel: document.getElementById('f-env-label').value.trim(),
    tapHint: document.getElementById('f-env-hint').value.trim()
  };

  state.letter = {
    enabled: document.getElementById('f-letter-enabled').checked,
    heading: document.getElementById('f-letter-heading').value.trim(),
    salutation: document.getElementById('f-letter-salutation').value.trim(),
    paragraphs: document
      .getElementById('f-letter-paragraphs')
      .value.split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean),
    signOff: document.getElementById('f-letter-signoff').value.trim(),
    senderName: document.getElementById('f-letter-sender').value.trim()
  };

  state.cake = {
    enabled: document.getElementById('f-cake-enabled').checked,
    heading: document.getElementById('f-cake-heading').value.trim(),
    instruction: document.getElementById('f-cake-instruction').value.trim(),
    wishRevealedMessage: document.getElementById('f-cake-reveal').value.trim(),
    candleCount: Number(document.getElementById('f-cake-candles').value) || 5
  };

  state.giftBox = {
    enabled: document.getElementById('f-gift-enabled').checked,
    heading: document.getElementById('f-gift-heading').value.trim(),
    subtitle: document.getElementById('f-gift-subtitle').value.trim(),
    surpriseTitle: document.getElementById('f-gift-title').value.trim(),
    surpriseMessage: document.getElementById('f-gift-msg').value.trim(),
    couponCode: document.getElementById('f-gift-coupon').value.trim()
  };

  state.gallery.enabled = document.getElementById('f-gallery-enabled').checked;
  state.gallery.heading = document.getElementById('f-gallery-heading').value.trim();
  state.gallery.subheading = document.getElementById('f-gallery-sub').value.trim();

  state.timeline.enabled = document.getElementById('f-tl-enabled').checked;
  state.timeline.heading = document.getElementById('f-tl-heading').value.trim();

  state.wishesWall.enabled = document.getElementById('f-wishes-enabled').checked;
  state.wishesWall.heading = document.getElementById('f-wishes-heading').value.trim();
  state.wishesWall.allowVisitorPost = document.getElementById('f-wishes-visitor').checked;

  state.footer = {
    text: document.getElementById('f-footer-text').value.trim(),
    showAdminLink: document.getElementById('f-footer-admin').checked
  };

  return state;
}

/* ============================================================================
   Dynamic Repeaters (Memories Gallery, Reasons Cards, Wishes Wall)
   ============================================================================ */
function escapeAttr(s) {
  return String(s ?? '').replace(/"/g, '&quot;');
}

function renderGalleryRepeater() {
  const wrap = document.getElementById('gallery-repeater-list');
  const items = state.gallery?.items || [];
  wrap.innerHTML = items
    .map(
      (item, idx) => `
    <div class="repeater-item">
      <div class="repeater-header">
        <strong>📸 Memory Card #${idx + 1}</strong>
        <button type="button" class="btn btn-danger" data-del-gallery="${idx}">Delete</button>
      </div>
      <div class="field-grid">
        <div class="field">
          <label>Memory Title</label>
          <input type="text" class="input" value="${escapeAttr(item.title)}" data-g-field="title" data-idx="${idx}" />
        </div>
        <div class="field">
          <label>Date / Moment Label</label>
          <input type="text" class="input" value="${escapeAttr(item.date)}" data-g-field="date" data-idx="${idx}" />
        </div>
      </div>
      <div class="field">
        <label>Image URL (or upload photo below)</label>
        <input type="text" class="input" value="${escapeAttr(item.imageUrl)}" data-g-field="imageUrl" data-idx="${idx}" />
        <div style="margin-top:8px;display:flex;align-items:center;gap:12px;">
          <input type="file" accept="image/*" data-g-upload="${idx}" style="font-size:0.8rem;color:#ccc;" />
        </div>
      </div>
      <div class="field" style="margin-bottom:0;">
        <label>Short Caption</label>
        <input type="text" class="input" value="${escapeAttr(item.caption)}" data-g-field="caption" data-idx="${idx}" />
      </div>
    </div>`
    )
    .join('');

  wrap.querySelectorAll('[data-g-field]').forEach((input) => {
    input.addEventListener('input', (e) => {
      const i = Number(e.target.dataset.idx);
      const field = e.target.dataset.gField;
      state.gallery.items[i][field] = e.target.value;
    });
  });

  wrap.querySelectorAll('[data-g-upload]').forEach((fileInput) => {
    fileInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const i = Number(e.target.dataset.gUpload);
      const reader = new FileReader();
      reader.onload = () => {
        state.gallery.items[i].imageUrl = reader.result;
        renderGalleryRepeater();
        showToast('Photo embedded! Click Save Changes to apply.');
      };
      reader.readAsDataURL(file);
    });
  });

  wrap.querySelectorAll('[data-del-gallery]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.delGallery);
      state.gallery.items.splice(i, 1);
      renderGalleryRepeater();
    });
  });
}

function renderTimelineRepeater() {
  const wrap = document.getElementById('tl-repeater-list');
  const items = state.timeline?.items || [];
  wrap.innerHTML = items
    .map(
      (item, idx) => `
    <div class="repeater-item">
      <div class="repeater-header">
        <strong>✦ Tribute Card #${idx + 1}</strong>
        <button type="button" class="btn btn-danger" data-del-tl="${idx}">Delete</button>
      </div>
      <div class="field-grid">
        <div class="field">
          <label>Badge Tag (e.g. 01 • RADIANCE)</label>
          <input type="text" class="input" value="${escapeAttr(item.tag)}" data-tl-field="tag" data-idx="${idx}" />
        </div>
        <div class="field">
          <label>Headline</label>
          <input type="text" class="input" value="${escapeAttr(item.title)}" data-tl-field="title" data-idx="${idx}" />
        </div>
      </div>
      <div class="field" style="margin-bottom:0;">
        <label>Description</label>
        <input type="text" class="input" value="${escapeAttr(item.description)}" data-tl-field="description" data-idx="${idx}" />
      </div>
    </div>`
    )
    .join('');

  wrap.querySelectorAll('[data-tl-field]').forEach((input) => {
    input.addEventListener('input', (e) => {
      const i = Number(e.target.dataset.idx);
      state.timeline.items[i][e.target.dataset.tlField] = e.target.value;
    });
  });

  wrap.querySelectorAll('[data-del-tl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.timeline.items.splice(Number(btn.dataset.delTl), 1);
      renderTimelineRepeater();
    });
  });
}

function renderWishesRepeater() {
  const wrap = document.getElementById('wishes-repeater-list');
  const items = state.wishesWall?.items || [];
  wrap.innerHTML = items
    .map(
      (item, idx) => `
    <div class="repeater-item">
      <div class="repeater-header">
        <strong>💌 Wish #${idx + 1}</strong>
        <button type="button" class="btn btn-danger" data-del-wish="${idx}">Delete</button>
      </div>
      <div class="field-grid">
        <div class="field">
          <label>Sender Name</label>
          <input type="text" class="input" value="${escapeAttr(item.author)}" data-w-field="author" data-idx="${idx}" />
        </div>
        <div class="field">
          <label>Relation</label>
          <input type="text" class="input" value="${escapeAttr(item.relation)}" data-w-field="relation" data-idx="${idx}" />
        </div>
      </div>
      <div class="field" style="margin-bottom:0;">
        <label>Wish Message</label>
        <input type="text" class="input" value="${escapeAttr(item.message)}" data-w-field="message" data-idx="${idx}" />
      </div>
    </div>`
    )
    .join('');

  wrap.querySelectorAll('[data-w-field]').forEach((input) => {
    input.addEventListener('input', (e) => {
      const i = Number(e.target.dataset.idx);
      state.wishesWall.items[i][e.target.dataset.wField] = e.target.value;
    });
  });

  wrap.querySelectorAll('[data-del-wish]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.wishesWall.items.splice(Number(btn.dataset.delWish), 1);
      renderWishesRepeater();
    });
  });
}

/* ============================================================================
   Direct GitHub Repository Commit Sync (GitHub REST API)
   ============================================================================ */
async function publishDirectlyToGitHub() {
  collectInputsToState();

  const owner = document.getElementById('gh-owner').value.trim();
  const repo = document.getElementById('gh-repo').value.trim();
  const branch = document.getElementById('gh-branch').value.trim() || 'main';
  const token = document.getElementById('gh-token').value.trim();
  const statusEl = document.getElementById('gh-sync-status');

  if (!owner || !repo || !token) {
    statusEl.style.color = '#FCA5A5';
    statusEl.textContent = '⚠️ Please fill in your GitHub Username, Repo Name, and Personal Access Token.';
    return;
  }

  // Save connection details locally for convenience
  localStorage.setItem(GH_SETTINGS_KEY, JSON.stringify({ owner, repo, branch, token }));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));

  statusEl.style.color = '#FFE082';
  statusEl.textContent = '⏳ Connecting to GitHub & pushing updated data/config.json...';

  const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/data/config.json`;

  try {
    // Step 1: Get current file SHA if it exists
    let sha = undefined;
    const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json'
      }
    });

    if (getRes.ok) {
      const existing = await getRes.json();
      sha = existing.sha;
    }

    // Step 2: Commit updated config.json directly to GitHub
    const prettyJson = JSON.stringify(state, null, 2);
    const putRes = await fetch(apiUrl, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        message: `✨ Update birthday website content via Admin Studio`,
        content: encodeBase64Unicode(prettyJson),
        branch,
        ...(sha ? { sha } : {})
      })
    });

    if (!putRes.ok) {
      const errJson = await putRes.json().catch(() => ({}));
      throw new Error(errJson.message || `GitHub API returned ${putRes.status}`);
    }

    const liveUrl = `https://${owner}.github.io/${repo}/`;
    statusEl.style.color = '#34D399';
    statusEl.innerHTML = `✅ Pushed directly to GitHub! Live URL: <a href="${liveUrl}" target="_blank" style="color:#FFE082;text-decoration:underline;">${liveUrl}</a>`;
    showToast('🚀 Published directly to your GitHub repository!');
  } catch (err) {
    statusEl.style.color = '#FCA5A5';
    statusEl.textContent = `❌ GitHub Sync Error: ${err.message}`;
  }
}

/* ============================================================================
   Initialization & Event Wiring
   ============================================================================ */
document.addEventListener('DOMContentLoaded', async () => {
  state = await fetchInitialConfig();
  bindStateToInputs();

  // Admin PIN Gate Logic
  const pinGate = document.getElementById('pin-gate');
  const expectedPin = String(state.meta?.adminPin || '1234');
  if (sessionStorage.getItem(SESSION_UNLOCK_KEY) === 'true') {
    pinGate.classList.add('unlocked');
  }

  document.getElementById('pin-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const entered = document.getElementById('pin-input').value.trim();
    if (entered === expectedPin) {
      sessionStorage.setItem(SESSION_UNLOCK_KEY, 'true');
      pinGate.classList.add('unlocked');
    } else {
      document.getElementById('pin-error').textContent = 'Incorrect PIN. Default PIN is 1234.';
    }
  });

  // Sidebar Tab Switching
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).classList.add('active');
    });
  });

  // Add Repeater Items
  document.getElementById('btn-add-gallery').addEventListener('click', () => {
    state.gallery.items.push({
      id: `mem-${Date.now()}`,
      title: 'New Golden Memory',
      date: 'Special Day',
      caption: 'A moment worth celebrating forever.',
      imageUrl: 'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=900&q=80'
    });
    renderGalleryRepeater();
  });

  document.getElementById('btn-add-tl').addEventListener('click', () => {
    const num = String((state.timeline.items.length || 0) + 1).padStart(2, '0');
    state.timeline.items.push({
      id: `tl-${Date.now()}`,
      tag: `${num} • BRILLIANCE`,
      title: 'Another Reason You Shine',
      description: 'Write why this person means the world to you.'
    });
    renderTimelineRepeater();
  });

  document.getElementById('btn-add-wish').addEventListener('click', () => {
    state.wishesWall.items.push({
      id: `w-${Date.now()}`,
      author: 'New Friend',
      relation: 'Close Friend',
      message: 'Wishing you endless joy, love, and golden memories!'
    });
    renderWishesRepeater();
  });

  // Save Changes Locally & Preview
  document.getElementById('btn-save-preview').addEventListener('click', () => {
    collectInputsToState();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    showToast('✨ Saved! Opening live website preview...');
  });

  // Generate Instant Shareable Link (?cfg=...)
  document.getElementById('btn-copy-share-link').addEventListener('click', async () => {
    collectInputsToState();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    const encoded = encodeBase64Unicode(JSON.stringify(state));
    const baseUrl = window.location.href.replace(/admin\.html.*$/, 'index.html');
    const shareUrl = `${baseUrl}?cfg=${encodeURIComponent(encoded)}`;
    const outInput = document.getElementById('share-url-output');
    outInput.value = shareUrl;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('🔗 Shareable Personalized Link copied to clipboard!');
    } catch {
      showToast('🔗 Shareable Link generated below!');
    }
  });

  // Download config.json for GitHub repo commit
  document.getElementById('btn-download-json').addEventListener('click', () => {
    collectInputsToState();
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'config.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('📥 Downloaded config.json! Place it in data/config.json');
  });

  // Import config.json
  document.getElementById('import-json-input').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        state = JSON.parse(reader.result);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        bindStateToInputs();
        showToast('✅ Imported config.json successfully!');
      } catch {
        showToast('❌ Invalid JSON file.');
      }
    };
    reader.readAsText(file);
  });

  // Reset Local Draft to Repo Default
  document.getElementById('btn-reset-default').addEventListener('click', async () => {
    localStorage.removeItem(STORAGE_KEY);
    const res = await fetch(`data/config.json?t=${Date.now()}`).catch(() => null);
    if (res && res.ok) {
      state = await res.json();
      bindStateToInputs();
    }
    showToast('♻️ Reset to repository default config.json');
  });

  // Direct GitHub Push Button
  document.getElementById('btn-github-push').addEventListener('click', publishDirectlyToGitHub);
});
