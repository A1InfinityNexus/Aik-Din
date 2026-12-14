/**
 * Aik-Din Control Room — full editing for every part of the site.
 * Reads/writes the same config the public site uses.
 */
const STORAGE_KEY = 'aik_din_config_v3';
const GH_KEY = 'aik_din_github_v3';
const UNLOCK_KEY = 'aik_din_admin_unlocked_v3';

let state = null;
let pageIndex = 0;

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
  ['game-piano', 'Game: royal piano'],
  ['game-scramble', 'Game: word scramble'],
  ['game-vault', 'Game: gift vault'],
  ['guestbook-page', 'Guestbook'],
  ['finale', 'Fireworks finale']
];

const $ = (id) => document.getElementById(id);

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

function detect(url) {
  const u = String(url || '').trim();
  if (!u) return { kind: 'img', label: 'IMAGE', cls: 'img' };
  if (/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i.test(u)) {
    const id = u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i)[1];
    return { kind: 'iframe', label: 'YOUTUBE', cls: 'vid', src: `https://www.youtube.com/embed/${id}?rel=0` };
  }
  const vm = u.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vm) return { kind: 'iframe', label: 'VIMEO', cls: 'vid', src: `https://player.vimeo.com/video/${vm[1]}` };
  if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(u) || /^data:video\//i.test(u)) return { kind: 'video', label: 'VIDEO', cls: 'vid', src: u };
  return { kind: 'img', label: 'IMAGE', cls: 'img', src: u };
}

/* ---------------- load ---------------- */
async function loadConfig() {
  const local = localStorage.getItem(STORAGE_KEY);
  if (local) {
    try { return JSON.parse(local); } catch (e) { /* ignore */ }
  }
  try {
    const res = await fetch(`data/config.json?t=${Date.now()}`);
    if (res.ok) return await res.json();
  } catch (e) { /* offline */ }
  return { meta: {}, pages: [] };
}

/* ---------------- global bindings ---------------- */
function bindGlobals() {
  const m = state.meta || (state.meta = {});
  const pal = m.palette || (m.palette = {});
  const bal = m.balloons || (m.balloons = {});
  const anim = m.animations || (m.animations = {});
  const gate = m.privateSiteGate || (m.privateSiteGate = {});

  $('g-siteName').value = m.siteName || 'Aik-Din';
  $('g-logoWordmark').value = m.logoWordmark || 'Aik-Din';
  $('g-logoUrl').value = m.logoUrl || 'assets/logo.svg';
  $('logo-preview').src = m.logoUrl || 'assets/logo.svg';
  $('g-recipientName').value = m.recipientName || 'A---A';
  $('g-siteTitle').value = m.siteTitle || '';
  $('g-footerText').value = m.footerText || '';

  $('g-birthdayDay').value = m.birthdayDay || 25;
  $('g-birthdayMonth').value = m.birthdayMonth || 'December';
  $('g-year').value = m.birthdayDate ? Number(String(m.birthdayDate).slice(0, 4)) : new Date().getFullYear();

  $('g-gatePin').value = gate.accessPin || '2026';
  $('g-gateEnabled').value = gate.enabled ? 'yes' : 'no';

  $('g-balloonsEnabled').checked = bal.enabled !== false;
  $('g-balloonsPoppable').checked = bal.poppable !== false;
  $('g-balloonsCount').value = bal.count || 12;
  $('g-balloonsSpeed').value = bal.speed || 0.9;
  $('g-animEnabled').checked = anim.enabled !== false;
  $('g-animIntensity').value = anim.intensity || 'rich';

  $('c-red').value = pal.red || '#D90429';
  $('c-black').value = pal.black || '#080808';
  $('c-white').value = pal.white || '#FFFFFF';
  $('c-green').value = pal.green || '#008751';
  $('c-gold').value = pal.gold || '#D4AF37';

  $('g-adminPin').value = m.adminPin || '1234';

  const ui = state.ui || (state.ui = {});
  const uiFields = {
    'ui-introTagline': ui.introTagline,
    'ui-introButton': ui.introButton,
    'ui-gateTitle': ui.gateTitle,
    'ui-gateCopy': ui.gateCopy,
    'ui-gateButton': ui.gateButton,
    'ui-gateError': ui.gateError,
    'ui-heroCta': ui.heroCta,
    'ui-heroNext': ui.heroNext,
    'ui-interactiveLabel': ui.interactiveLabel,
    'ui-storyLabel': ui.storyLabel,
    'ui-galleryHeading': ui.galleryHeading,
    'ui-gallerySub': ui.gallerySub,
    'ui-timelineHeading': ui.timelineHeading,
    'ui-reflectionLabel': ui.reflectionLabel,
    'ui-factsHeading': ui.factsHeading,
    'ui-nextHeading': ui.nextHeading,
    'ui-prevLabel': ui.prevLabel,
    'ui-nextLabel2': ui.nextLabel2
  };
  Object.entries(uiFields).forEach(([id, val]) => {
    const el = $(id);
    if (el) el.value = val || '';
  });

  const gh = JSON.parse(localStorage.getItem(GH_KEY) || '{}');
  $('gh-owner').value = gh.owner || 'A1InfinityNexus';
  $('gh-repo').value = gh.repo || 'Aik-Din';
  $('gh-branch').value = gh.branch || 'main';
  $('gh-token').value = gh.token || '';

  buildSelector();
  renderPageEditor();
}

function collectGlobals() {
  const m = state.meta || (state.meta = {});
  m.siteName = $('g-siteName').value.trim() || 'Aik-Din';
  m.logoWordmark = $('g-logoWordmark').value.trim() || m.siteName;
  m.logoUrl = $('g-logoUrl').value.trim() || 'assets/logo.svg';
  m.recipientName = $('g-recipientName').value.trim() || 'A---A';
  m.siteTitle = $('g-siteTitle').value.trim();
  m.footerText = $('g-footerText').value.trim();

  const day = Math.max(1, Math.min(31, Number($('g-birthdayDay').value) || 25));
  const month = $('g-birthdayMonth').value || 'December';
  const year = Number($('g-year').value) || new Date().getFullYear();
  const mIdx = new Date(`${month} 1, ${year}`).getMonth();
  const pad = (n) => String(n).padStart(2, '0');

  m.birthdayDay = day;
  m.birthdayMonth = month;
  m.birthdayDate = `${year}-${pad(mIdx + 1)}-${pad(day)}T00:00:00`;

  m.privateSiteGate = { enabled: $('g-gateEnabled').value === 'yes', accessPin: $('g-gatePin').value.trim() || '2026' };

  m.balloons = {
    enabled: $('g-balloonsEnabled').checked,
    poppable: $('g-balloonsPoppable').checked,
    count: Math.max(5, Math.min(40, Number($('g-balloonsCount').value) || 12)),
    speed: Math.max(0.4, Math.min(3, Number($('g-balloonsSpeed').value) || 0.9))
  };
  m.animations = { enabled: $('g-animEnabled').checked, intensity: $('g-animIntensity').value };

  m.palette = {
    red: $('c-red').value,
    black: $('c-black').value,
    white: $('c-white').value,
    green: $('c-green').value,
    gold: $('c-gold').value
  };
  m.adminPin = $('g-adminPin').value.trim() || '1234';

  const ui = state.ui || (state.ui = {});
  [
    'introTagline', 'introButton', 'gateTitle', 'gateCopy', 'gateButton', 'gateError',
    'heroCta', 'heroNext', 'interactiveLabel', 'storyLabel', 'galleryHeading', 'gallerySub',
    'timelineHeading', 'reflectionLabel', 'factsHeading', 'nextHeading', 'prevLabel', 'nextLabel2'
  ].forEach((key) => {
    const el = $('ui-' + key);
    if (el) ui[key] = el.value;
  });
}

/* ---------------- chapter editor ---------------- */
function buildSelector() {
  const sel = $('page-selector');
  sel.innerHTML = state.pages
    .map((p, i) => `<option value="${i}">${String(i + 1).padStart(2, '0')} — ${esc(p.title || 'Untitled')}</option>`)
    .join('');
  sel.value = String(pageIndex);
}

function renderPageEditor() {
  const page = state.pages[pageIndex];
  if (!page) { $('page-editor').innerHTML = '<p class="muted">No chapters in config.</p>'; return; }
  page.media = page.media || [];
  page.paragraphs = page.paragraphs || [];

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

    <div class="field">
      <label>Media — paste any image, MP4/WebM, YouTube, Shorts or Vimeo link</label>
      <div id="pe-media"></div>
      <button class="btn green" id="pe-add-media" type="button">+ Add media item</button>
    </div>
  `;

  renderTimeline(); renderMedia(); bindPageEditor();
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
  }));
}

function renderMedia() {
  const page = state.pages[pageIndex];
  const wrap = $('pe-media');
  wrap.innerHTML = page.media
    .map((m, i) => {
      const d = detect(m.url);
      let preview = '<p class="tiny">Paste a link to see a live preview.</p>';
      if (m.url) {
        if (d.kind === 'iframe') preview = `<iframe src="${esc(d.src)}" allowfullscreen></iframe>`;
        else if (d.kind === 'video') preview = `<video src="${esc(d.src)}" controls preload="metadata"></video>`;
        else preview = `<img src="${esc(d.src)}" alt="preview" onerror="this.style.opacity=.3" />`;
      }
      return `
      <div class="media-item">
        <div class="media-head">
          <span class="badge ${d.cls}">${d.label}</span>
          <button class="del-btn" data-media-del="${i}" type="button">Remove</button>
        </div>
        <div class="field"><label>Link</label><input class="input" data-media-url="${i}" value="${esc(m.url)}" placeholder="https://…" /></div>
        <div class="grid2">
          <div class="field"><label>Title</label><input class="input" data-media-title="${i}" value="${esc(m.title)}" /></div>
          <div class="field"><label>Caption</label><input class="input" data-media-caption="${i}" value="${esc(m.caption)}" /></div>
        </div>
        <div class="field"><label>Or upload a file</label><input type="file" data-media-file="${i}" accept="image/*,video/*" /></div>
        <div class="media-preview">${preview}</div>
      </div>`;
    })
    .join('');

  wrap.querySelectorAll('[data-media-url]').forEach((el) => el.addEventListener('input', (e) => {
    const i = Number(e.target.dataset.mediaUrl);
    state.pages[pageIndex].media[i].url = e.target.value.trim();
    const d = detect(e.target.value);
    const item = e.target.closest('.media-item');
    const badge = item.querySelector('.badge');
    badge.textContent = d.label;
    badge.className = `badge ${d.cls}`;
    const slot = item.querySelector('.media-preview');
    if (!e.target.value.trim()) slot.innerHTML = '<p class="tiny">Paste a link to see a live preview.</p>';
    else if (d.kind === 'iframe') slot.innerHTML = `<iframe src="${esc(d.src)}" allowfullscreen></iframe>`;
    else if (d.kind === 'video') slot.innerHTML = `<video src="${esc(d.src)}" controls preload="metadata"></video>`;
    else slot.innerHTML = `<img src="${esc(d.src)}" alt="preview" onerror="this.style.opacity=.3" />`;
  }));
  wrap.querySelectorAll('[data-media-title]').forEach((el) => el.addEventListener('input', (e) => {
    state.pages[pageIndex].media[Number(e.target.dataset.mediaTitle)].title = e.target.value;
  }));
  wrap.querySelectorAll('[data-media-caption]').forEach((el) => el.addEventListener('input', (e) => {
    state.pages[pageIndex].media[Number(e.target.dataset.mediaCaption)].caption = e.target.value;
  }));
  wrap.querySelectorAll('[data-media-file]').forEach((el) => el.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const i = Number(e.target.dataset.mediaFile);
    const reader = new FileReader();
    reader.onload = () => {
      state.pages[pageIndex].media[i].url = String(reader.result);
      renderMedia();
      toast('File attached');
    };
    reader.readAsDataURL(file);
  }));
  wrap.querySelectorAll('[data-media-del]').forEach((el) => el.addEventListener('click', (e) => {
    state.pages[pageIndex].media.splice(Number(e.target.dataset.mediaDel), 1);
    renderMedia();
  }));
}

function bindPageEditor() {
  const page = () => state.pages[pageIndex];
  $('pe-type').addEventListener('change', (e) => { page().type = e.target.value; });
  $('pe-accent').addEventListener('change', (e) => { page().accent = e.target.value; });
  $('pe-badge').addEventListener('input', (e) => { page().badge = e.target.value; });
  $('pe-title').addEventListener('input', (e) => { page().title = e.target.value; buildSelector(); });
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
  });
  $('pe-add-media').addEventListener('click', () => {
    page().media.push({ title: `Chapter ${pageIndex + 1} media`, caption: 'For A---A', url: '' });
    renderMedia();
    toast('Media slot added');
  });
}

/* ---------------- save / backup ---------------- */
function saveLocal() {
  collectGlobals();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  toast('Saved locally — preview the site');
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

  if (!owner || !repo || !token) {
    out.className = 'status bad';
    out.textContent = 'Owner, repository and token are required.';
    return;
  }
  localStorage.setItem(GH_KEY, JSON.stringify({ owner, repo, branch, token }));

  const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/data/config.json`;
  const headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' };

  try {
    out.className = 'status working';
    out.textContent = 'Reading current file…';
    let sha = null;
    const get = await fetch(`${url}?ref=${encodeURIComponent(branch)}`, { headers });
    if (get.ok) sha = (await get.json()).sha;
    else if (get.status !== 404) throw new Error(`read failed (${get.status})`);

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
    const live = `https://${owner.toLowerCase()}.github.io/${repo}/`;
    out.className = 'status ok';
    out.innerHTML = `Pushed. Live in about a minute: <a href="${live}" target="_blank" rel="noopener" style="color:#D4AF37">${live}</a>`;
  } catch (err) {
    out.className = 'status bad';
    out.textContent = `Failed: ${err.message}`;
  }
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

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      $(btn.dataset.tab).classList.add('active');
    });
  });

  $('page-selector').addEventListener('change', (e) => {
    pageIndex = Number(e.target.value);
    renderPageEditor();
  });

  $('logo-upload').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      state.meta.logoUrl = String(reader.result);
      $('g-logoUrl').value = 'embedded (uploaded image)';
      $('logo-preview').src = String(reader.result);
      toast('Logo attached — remember to save');
    };
    reader.readAsDataURL(file);
  });

  $('g-logoUrl').addEventListener('input', (e) => { $('logo-preview').src = e.target.value; });
  $('btn-save').addEventListener('click', saveLocal);
  $('btn-export').addEventListener('click', exportJson);
  $('btn-push').addEventListener('click', pushToGitHub);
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
        if (!parsed.meta || !Array.isArray(parsed.pages)) throw new Error('bad file');
        state = parsed;
        pageIndex = 0;
        bindGlobals();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        toast('Imported');
      } catch (err) {
        alert('That file is not a valid config.json');
      }
    };
    reader.readAsText(file);
  });
});
