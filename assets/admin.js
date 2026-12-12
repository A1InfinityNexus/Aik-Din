/**
 * ============================================================================
 * Aik-Din — 24-Page Admin Control Studio
 * Manages the SAME schema as assets/app.js:
 *   STORAGE_KEY  = 'aik_din_config_v2'
 * Strict 5-Color Palette: Red, Black, White, Green, Gold
 * Smart Media Manager: paste ANY link -> auto-detect Image / Video / YouTube
 * ============================================================================
 */

const STORAGE_KEY = 'aik_din_config_v2';
const GH_SETTINGS_KEY = 'aik_din_github_sync_v2';
const SESSION_UNLOCK_KEY = 'aik_din_admin_unlocked_v2';

let state = null;
let activePageIndex = 0;

/* ---------------------------------------------------------------------------
   Helpers
   --------------------------------------------------------------------------- */
function showToast(message) {
  const toast = document.getElementById('admin-toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.remove('show'), 2800);
}

function escapeAttr(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function encodeBase64Unicode(str) {
  return btoa(unescape(encodeURIComponent(str)));
}

/** Same auto-detector as the public site so previews always match. */
function detectMediaType(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!url) return { kind: 'image', label: '🖼️ IMAGE', badge: 'badge-img' };

  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i);
  if (yt) {
    return {
      kind: 'iframe',
      label: '🎬 YOUTUBE VIDEO',
      badge: 'badge-vid',
      src: `https://www.youtube.com/embed/${yt[1]}?rel=0`
    };
  }
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vm) {
    return {
      kind: 'iframe',
      label: '🎬 VIMEO VIDEO',
      badge: 'badge-vid',
      src: `https://player.vimeo.com/video/${vm[1]}`
    };
  }
  if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url) || /^data:video\//i.test(url)) {
    return { kind: 'video', label: '🎬 VIDEO FILE', badge: 'badge-vid', src: url };
  }
  return { kind: 'image', label: '🖼️ IMAGE', badge: 'badge-img', src: url };
}

/* ---------------------------------------------------------------------------
   Load config (local draft first, then data/config.json)
   --------------------------------------------------------------------------- */
async function fetchInitialConfig() {
  const local = localStorage.getItem(STORAGE_KEY);
  if (local) {
    try {
      return JSON.parse(local);
    } catch (e) {
      /* ignore corrupted draft */
    }
  }
  try {
    const res = await fetch(`data/config.json?t=${Date.now()}`);
    if (res.ok) return await res.json();
  } catch (e) {
    /* offline */
  }
  return {
    meta: {
      siteName: 'Aik-Din',
      siteTitle: 'Aik-Din — 24-Page Celebration for A---A',
      recipientName: 'A---A',
      adminPin: '1234',
      privateSiteGate: { enabled: false, accessPin: '2026' },
      palette: { red: '#D90429', black: '#080808', white: '#FFFFFF', green: '#008751', gold: '#D4AF37' },
      balloons: { enabled: true, count: 14, speed: 1, poppable: true },
      birthdayDay: 25,
      birthdayMonth: 'December',
      birthdayDate: '2026-12-25T00:00:00',
      letterTitle: 'A Sealed Letter For A---A',
      letterBody: '',
      letterButton: 'Open the Celebration →',
      footerText: 'Aik-Din • Crafted Exclusively For A---A'
    },
    pages: []
  };
}

/* ---------------------------------------------------------------------------
   Global fields <-> state
   --------------------------------------------------------------------------- */
function bindStateToInputs() {
  const m = state.meta || (state.meta = {});
  const pal = m.palette || (m.palette = {});
  const bal = m.balloons || (m.balloons = {});
  const gate = m.privateSiteGate || (m.privateSiteGate = {});

  document.getElementById('g-site-name').value = m.siteName || 'Aik-Din';
  document.getElementById('g-recipient').value = m.recipientName || 'A---A';
  document.getElementById('g-site-title').value = m.siteTitle || '';
  document.getElementById('g-footer-text').value = m.footerText || '';

  document.getElementById('g-bday-day').value = m.birthdayDay || 25;
  document.getElementById('g-bday-month').value = m.birthdayMonth || 'December';
  const yearFromDate = m.birthdayDate ? Number(String(m.birthdayDate).slice(0, 4)) : new Date().getFullYear();
  document.getElementById('g-bday-year').value = yearFromDate || new Date().getFullYear();

  document.getElementById('g-letter-title').value = m.letterTitle || '';
  document.getElementById('g-letter-body').value = m.letterBody || '';
  document.getElementById('g-letter-button').value = m.letterButton || 'Open the Celebration →';
  document.getElementById('s-vip-pin-2').value = m.privateSiteGate?.accessPin || '2026';
  document.getElementById('s-vip-enabled-2').value = m.privateSiteGate?.enabled ? 'yes' : 'no';

  document.getElementById('g-balloons-enabled').checked = bal.enabled !== false;
  document.getElementById('g-balloons-pop').checked = bal.poppable !== false;
  document.getElementById('g-balloons-count').value = bal.count != null ? bal.count : 14;
  document.getElementById('g-balloons-speed').value = bal.speed != null ? bal.speed : 1;

  document.getElementById('c-red').value = pal.red || '#D90429';
  document.getElementById('c-black').value = pal.black || '#080808';
  document.getElementById('c-white').value = pal.white || '#FFFFFF';
  document.getElementById('c-green').value = pal.green || '#008751';
  document.getElementById('c-gold').value = pal.gold || '#D4AF37';

  document.getElementById('s-admin-pin').value = m.adminPin || '1234';

  const gh = JSON.parse(localStorage.getItem(GH_SETTINGS_KEY) || '{}');
  if (gh.owner) document.getElementById('gh-owner').value = gh.owner;
  if (gh.repo) document.getElementById('gh-repo').value = gh.repo;
  if (gh.branch) document.getElementById('gh-branch').value = gh.branch;
  if (gh.token) document.getElementById('gh-token').value = gh.token;

  buildPageSelector();
  loadActivePageIntoForm();
}

function collectGlobalInputs() {
  const m = state.meta || (state.meta = {});
  m.siteName = document.getElementById('g-site-name').value.trim() || 'Aik-Din';
  m.recipientName = document.getElementById('g-recipient').value.trim() || 'A---A';
  m.siteTitle = document.getElementById('g-site-title').value.trim();
  m.footerText = document.getElementById('g-footer-text').value.trim();

  const day = Math.max(1, Math.min(31, Number(document.getElementById('g-bday-day').value) || 25));
  const month = document.getElementById('g-bday-month').value || 'December';
  const year = Number(document.getElementById('g-bday-year').value) || new Date().getFullYear();
  const monthIdx = new Date(`${month} 1, ${year}`).getMonth();
  const pad = (n) => String(n).padStart(2, '0');

  m.birthdayDay = day;
  m.birthdayMonth = month;
  m.birthdayDate = `${year}-${pad(monthIdx + 1)}-${pad(day)}T00:00:00`;

  m.letterTitle = document.getElementById('g-letter-title').value.trim();
  m.letterBody = document.getElementById('g-letter-body').value;
  m.letterButton = document.getElementById('g-letter-button').value.trim() || 'Open the Celebration →';

  m.balloons = m.balloons || {};
  m.balloons.enabled = document.getElementById('g-balloons-enabled').checked;
  m.balloons.poppable = document.getElementById('g-balloons-pop').checked;
  m.balloons.count = Math.max(5, Math.min(28, Number(document.getElementById('g-balloons-count').value) || 14));
  m.balloons.speed = Math.max(0.4, Math.min(3, Number(document.getElementById('g-balloons-speed').value) || 1));

  m.palette = {
    red: document.getElementById('c-red').value,
    black: document.getElementById('c-black').value,
    white: document.getElementById('c-white').value,
    green: document.getElementById('c-green').value,
    gold: document.getElementById('c-gold').value
  };

  m.adminPin = document.getElementById('s-admin-pin').value.trim() || '1234';
  m.privateSiteGate = {
    enabled: document.getElementById('s-vip-enabled-2').value === 'yes',
    accessPin: document.getElementById('s-vip-pin-2').value.trim() || '2026'
  };
}

/* ---------------------------------------------------------------------------
   Per-page editing (1 of 24)
   --------------------------------------------------------------------------- */
function buildPageSelector() {
  const sel = document.getElementById('admin-page-selector');
  const pages = state.pages || [];
  sel.innerHTML = pages
    .map(
      (p, i) =>
        `<option value="${i}">Page ${String(i + 1).padStart(2, '0')} / ${pages.length} — ${escapeAttr(
          p.title || 'Untitled'
        )}</option>`
    )
    .join('');
  sel.value = String(activePageIndex);
}

function loadActivePageIntoForm() {
  const page = (state.pages || [])[activePageIndex];
  if (!page) return;

  document.getElementById('p-badge').value = page.badge || `PAGE ${String(activePageIndex + 1).padStart(2, '0')} / ${state.pages.length}`;
  document.getElementById('p-accent').value = page.accent || 'gold';
  document.getElementById('p-title').value = page.title || '';
  document.getElementById('p-subtitle').value = page.subtitle || '';
  document.getElementById('p-story-title').value = page.storyTitle || '';
  document.getElementById('p-paragraphs').value = (page.paragraphs || []).join('\n\n');
  document.getElementById('p-quote').value = page.quote || '';

  renderPageMediaList();
}

function collectActivePageFromForm() {
  const page = (state.pages || [])[activePageIndex];
  if (!page) return;

  page.badge = document.getElementById('p-badge').value.trim();
  page.accent = document.getElementById('p-accent').value;
  page.title = document.getElementById('p-title').value.trim() || `Page ${activePageIndex + 1}`;
  page.subtitle = document.getElementById('p-subtitle').value.trim();
  page.storyTitle = document.getElementById('p-story-title').value.trim();
  page.paragraphs = document
    .getElementById('p-paragraphs')
    .value.split(/\n\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  page.quote = document.getElementById('p-quote').value.trim();
}

/* ---------------------------------------------------------------------------
   Smart Media Manager with live Image / Video auto-detection
   --------------------------------------------------------------------------- */
function renderPageMediaList() {
  const page = (state.pages || [])[activePageIndex];
  const wrap = document.getElementById('page-media-list');
  if (!page || !wrap) return;

  const media = page.media || (page.media = []);

  wrap.innerHTML = media
    .map((item, i) => {
      const det = detectMediaType(item.url);
      let preview = `<div style="padding:22px;text-align:center;color:var(--c-gold);border:1px dashed var(--c-gold);border-radius:12px;">Paste a link below — an <strong>Image</strong> or <strong>Video</strong> preview will appear here instantly.</div>`;
      if (item.url) {
        if (det.kind === 'iframe') {
          preview = `<iframe src="${escapeAttr(det.src)}" style="width:100%;aspect-ratio:16/9;border:0;border-radius:12px;" allowfullscreen></iframe>`;
        } else if (det.kind === 'video') {
          preview = `<video src="${escapeAttr(det.src)}" controls preload="metadata" style="width:100%;max-height:260px;background:#000;border-radius:12px;"></video>`;
        } else {
          preview = `<img src="${escapeAttr(det.src)}" alt="preview" style="width:100%;max-height:260px;object-fit:cover;border-radius:12px;border:1px solid var(--c-gold);" onerror="this.style.display='none';this.nextElementSibling.style.display='block';" /><div style="display:none;padding:14px;text-align:center;color:var(--c-red);font-weight:700;">⚠️ Link could not load as an image — check the URL.</div>`;
        }
      }

      return `
      <div class="media-editor-item" data-media-idx="${i}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;">
          <span class="auto-type-badge ${det.badge}">${det.label}</span>
          <button type="button" class="btn btn-red" data-del-media="${i}" style="padding:6px 14px;font-size:0.75rem;">✕ Remove</button>
        </div>

        <div class="field">
          <label>Paste ANY Link (Image · MP4/WebM · YouTube · Shorts · Vimeo)</label>
          <input type="text" class="input" data-media-url="${i}" value="${escapeAttr(item.url || '')}"
                 placeholder="https://... .jpg / .mp4 / youtube.com/watch?v=..." />
        </div>

        <div class="field-grid">
          <div class="field">
            <label>Media Title</label>
            <input type="text" class="input" data-media-title="${i}" value="${escapeAttr(item.title || '')}" placeholder="Royal Cake for A---A" />
          </div>
          <div class="field">
            <label>Caption</label>
            <input type="text" class="input" data-media-caption="${i}" value="${escapeAttr(item.caption || '')}" placeholder="Click to view full-screen" />
          </div>
        </div>

        <div style="margin-bottom:12px;">
          <label style="display:block;font-size:0.78rem;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:var(--c-gold);margin-bottom:6px;">Upload From Device (optional)</label>
          <input type="file" accept="image/*,video/*" data-media-upload="${i}" style="color:var(--c-white);font-size:0.82rem;" />
        </div>

        <div class="media-preview-slot">${preview}</div>
      </div>`;
    })
    .join('');

  bindMediaListEvents(wrap);
}

function bindMediaListEvents(wrap) {
  wrap.querySelectorAll('[data-media-url]').forEach((input) => {
    input.addEventListener('input', (e) => {
      const i = Number(e.target.dataset.mediaUrl);
      const val = e.target.value.trim();
      state.pages[activePageIndex].media[i].url = val;

      const itemEl = e.target.closest('.media-editor-item');
      const badge = itemEl.querySelector('.auto-type-badge');
      const det = detectMediaType(val);
      badge.className = `auto-type-badge ${det.badge}`;
      badge.textContent = det.label;

      const slot = itemEl.querySelector('.media-preview-slot');
      if (!val) {
        slot.innerHTML = `<div style="padding:22px;text-align:center;color:var(--c-gold);border:1px dashed var(--c-gold);border-radius:12px;">Paste a link — preview appears instantly.</div>`;
      } else if (det.kind === 'iframe') {
        slot.innerHTML = `<iframe src="${escapeAttr(det.src)}" style="width:100%;aspect-ratio:16/9;border:0;border-radius:12px;" allowfullscreen></iframe>`;
      } else if (det.kind === 'video') {
        slot.innerHTML = `<video src="${escapeAttr(det.src)}" controls preload="metadata" style="width:100%;max-height:260px;background:#000;border-radius:12px;"></video>`;
      } else {
        slot.innerHTML = `<img src="${escapeAttr(det.src)}" style="width:100%;max-height:260px;object-fit:cover;border-radius:12px;border:1px solid var(--c-gold);" onerror="this.style.display='none';this.nextElementSibling.style.display='block';" /><div style="display:none;padding:14px;text-align:center;color:var(--c-red);font-weight:700;">⚠️ Could not load as image — check the URL.</div>`;
      }
    });
  });

  wrap.querySelectorAll('[data-media-title]').forEach((input) => {
    input.addEventListener('input', (e) => {
      state.pages[activePageIndex].media[Number(e.target.dataset.mediaTitle)].title = e.target.value;
    });
  });

  wrap.querySelectorAll('[data-media-caption]').forEach((input) => {
    input.addEventListener('input', (e) => {
      state.pages[activePageIndex].media[Number(e.target.dataset.mediaCaption)].caption = e.target.value;
    });
  });

  wrap.querySelectorAll('[data-media-upload]').forEach((input) => {
    input.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const idx = Number(e.target.dataset.mediaUpload);
      const reader = new FileReader();
      reader.onload = () => {
        state.pages[activePageIndex].media[idx].url = String(reader.result);
        renderPageMediaList();
        showToast('Media uploaded & auto-detected');
      };
      reader.readAsDataURL(file);
    });
  });

  wrap.querySelectorAll('[data-del-media]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.pages[activePageIndex].media.splice(Number(btn.dataset.delMedia), 1);
      renderPageMediaList();
    });
  });
}

/* ---------------------------------------------------------------------------
   Save / Reset / Export / Import
   --------------------------------------------------------------------------- */
function saveToLocal() {
  collectGlobalInputs();
  collectActivePageFromForm();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  showToast('✅ Saved! Open index.html to preview all 24 pages.');
}

function resetLocalDraft() {
  if (!confirm('Discard local draft and reload the published data/config.json?')) return;
  localStorage.removeItem(STORAGE_KEY);
  location.reload();
}

function exportJson() {
  collectGlobalInputs();
  collectActivePageFromForm();
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'config.json';
  a.click();
  URL.revokeObjectURL(a.href);
}

function importJson(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      if (!parsed.meta || !Array.isArray(parsed.pages)) throw new Error('Invalid config');
      state = parsed;
      activePageIndex = 0;
      bindStateToInputs();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      showToast('✅ config.json imported');
    } catch (err) {
      alert('Invalid config.json file.');
    }
  };
  reader.readAsText(file);
}

/* ---------------------------------------------------------------------------
   Direct GitHub Push (contents API)
   --------------------------------------------------------------------------- */
async function publishDirectlyToGitHub() {
  collectGlobalInputs();
  collectActivePageFromForm();

  const owner = document.getElementById('gh-owner').value.trim();
  const repo = document.getElementById('gh-repo').value.trim();
  const branch = document.getElementById('gh-branch').value.trim() || 'main';
  const token = document.getElementById('gh-token').value.trim();
  const statusEl = document.getElementById('gh-status');

  if (!owner || !repo || !token) {
    statusEl.style.color = 'var(--c-red)';
    statusEl.textContent = '⚠️ Owner, repo and personal access token are required.';
    return;
  }

  localStorage.setItem(GH_SETTINGS_KEY, JSON.stringify({ owner, repo, branch, token }));
  statusEl.style.color = 'var(--c-gold)';
  statusEl.textContent = '⏳ Fetching current file SHA…';

  const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/data/config.json`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json'
  };

  try {
    let sha = null;
    const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, { headers });
    if (getRes.ok) {
      const existing = await getRes.json();
      sha = existing.sha;
    } else if (getRes.status !== 404) {
      throw new Error(`GitHub read failed (${getRes.status})`);
    }

    statusEl.textContent = '🚀 Pushing all 24 pages…';
    const putRes = await fetch(apiUrl, {
      method: 'PUT',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: `Aik-Din: update 24 pages & media via Admin Studio (${new Date().toISOString()})`,
        content: encodeBase64Unicode(JSON.stringify(state, null, 2)),
        branch,
        ...(sha ? { sha } : {})
      })
    });

    if (!putRes.ok) {
      const errJson = await putRes.json().catch(() => ({}));
      throw new Error(errJson.message || `Push failed (${putRes.status})`);
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    const liveUrl = `https://${owner.toLowerCase()}.github.io/${repo}/`;
    statusEl.style.color = 'var(--c-green)';
    statusEl.innerHTML = `✅ Pushed to GitHub! Live in ~1 minute at <a href="${liveUrl}" target="_blank" style="color:var(--c-gold);">${liveUrl}</a>`;
  } catch (err) {
    statusEl.style.color = 'var(--c-red)';
    statusEl.textContent = `❌ ${err.message}`;
  }
}

/* ---------------------------------------------------------------------------
   Boot
   --------------------------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', async () => {
  state = await fetchInitialConfig();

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
      document.getElementById('pin-error').textContent = 'Incorrect PIN. Try 1234.';
    }
  });

  bindStateToInputs();

  // Sidebar tabs
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).classList.add('active');
    });
  });

  // Page selector
  document.getElementById('admin-page-selector').addEventListener('change', (e) => {
    collectActivePageFromForm();
    activePageIndex = Number(e.target.value);
    loadActivePageIntoForm();
  });

  document.getElementById('btn-add-media').addEventListener('click', () => {
    const page = state.pages[activePageIndex];
    page.media = page.media || [];
    page.media.push({ title: `Aik-Din Media ${page.media.length + 1}`, caption: 'For A---A', url: '' });
    renderPageMediaList();
    showToast('Media slot added — paste your link');
  });

  document.getElementById('btn-save-local').addEventListener('click', saveToLocal);
  document.getElementById('btn-reset-local').addEventListener('click', resetLocalDraft);
  document.getElementById('btn-export-json').addEventListener('click', exportJson);
  document.getElementById('btn-push-github').addEventListener('click', publishDirectlyToGitHub);

  document.getElementById('import-json-file').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) importJson(file);
  });
});
