# Aik-Din — A Celebration In Twenty-Four Chapters

A fully animated, long-form birthday celebration site for **A---A**, styled in **Red, Black and White** with **Green and Gold** as accents. The recipient name and every chapter remain editable in the Control Room.

- **Site:** https://a1infinitynexus.github.io/Aik-Din/
- **Control Room:** https://a1infinitynexus.github.io/Aik-Din/admin-panel-aikdin.html — default PIN `1234`
- `admin.html` redirects there for older bookmarks.

## Entry flow
1. The cinema curtains open.
2. The private passcode gate (default `2026`, changeable in the Control Room), with a birthday RGB-style **A–Z + numpad** on-screen keyboard and physical keyboard support.
3. Twenty-four long, distinct birthday chapters. The rejected piano/“Play with this” module is not available; legacy Admin drafts normalize it to a gallery chapter.

## Music
- The Control Room’s **Music** tab manages **Shared Main + Page 01–24**. Every row has an editable music name, direct public audio URL, audio upload, preview and **Clear & use fallback** action.
- Empty rows use gentle, browser-generated arrangements of the recognizable **Happy Birthday** melody. Main and all 24 chapters have separate arrangements, so the defaults do not depend on remote MP3 hosts or unrelated fallback loops.
- After the first valid visitor gesture, **Shared Main only** starts when the browser permits. The header **Music** button manually starts the current chapter and pauses Main. One compact header **🔊 / 🔇 emoji** pauses or resumes Main; the former floating Shared Main/chapter status box has been removed. Only one destination is audible at a time.
- Pausing a chapter returns to Main unless Main was manually paused. Changing chapters switches the chapter arrangement only when chapter playback was already active. Main and chapter gain levels were raised for clearer playback without changing the approved music manager.
- Browsers do not allow reliable audio autoplay before a user gesture. Direct URLs must remain publicly accessible and permit hotlinking; webpage links such as YouTube or Spotify are not direct audio files. Only upload music you have the right to share.
- Uploads are embedded as audio data URLs in the local draft/config, so they can be previewed in the same browser and included when the config is published. Browser-storage and GitHub file-size limits apply; use a public URL for large files. A local draft is not public until published.

## Chapters, header and countdown
- Animated hero with editable badge, title, Admin-driven date line and subtitle
- An interactive module (cake ceremony, games, quiz, gifts, guestbook, finale and more)
- Editable story, quote, reflection, timeline, facts and media gallery
- End-of-chapter Previous / Next buttons and chapter dots (no page navigation in the header)
- The shared header appears on every chapter with the logo, a **center countdown**, chapter Music, one Main-music emoji and Salute. Its countdown and the chapter countdowns use the exact local date set in Admin.
- The header hides after downward scrolling and returns on upward scrolling, at the top of the page, on pointer press or keyboard focus. Pointer movement alone does not force it open.
- The memory game builds stylish letter cards from the Admin recipient name: **Rizwan → R-I-Z-W-A-N**. One tap reveals a card and the next tap selects its match; rapid taps and resets are handled safely.

## Media, flowers and video carousel
- Photos use **five columns per row on wide screens**, then responsive smaller grids. Items retain their Admin order and new items append into the next available row. Frames use `contain`, not cropping.
- Videos have a **separate heading below the photos** and show **five at a time on wide screens** (four/three/two/one as space requires). Outside previous/next buttons and keyboard arrows slide the window when more items exist: 1–5, then 2–6, 3–7, and so on. Hidden direct videos pause; hidden TikTok frames have their `src` removed, and resize/page cleanup removes old listeners.
- The five recovered original TikTok links, titles, captions and order are restored in every chapter (120 assignments total), replacing the generated birthday-card MP4 assignments. They use a strict five-video-ID allowlist and TikTok’s official **`/player/v1/` light Embed Player**, not the legacy `/embed/v2/` profile/likes/comments social card. Caption and music info are disabled, and looping avoids a related-video end screen. Native play/progress/volume/fullscreen controls and any watermark inside the source video may remain; cross-origin player content cannot be restyled or made watermark-free. Other TikToks, YouTube, Vimeo, Drive and arbitrary iframe/embed draft values remain blocked.
- Direct MP4/WebM URLs and image/video uploads remain supported in the public renderer and Admin. Admin provides allowlisted light-player previews and an **Approved TikTok light player** link-type option; unapproved embed values receive a warning and cannot be added. The unused generated birthday MP4/poster placeholders have been removed. Known generated placeholders and the temporary revision-5 caption in older local drafts are migrated on load without deleting the draft’s other photos, direct videos or custom captions.
- The public gallery has no right-side video rail or captions. Remote TikTok/photo availability depends on the visitor’s network and those providers. Every chapter has **dedicated, bounded floral panels** in normal layout flow: beside hero copy, inside the story rail and beside the video row on wide screens (stacked on smaller screens). Two large copies use `object-fit: contain`, so the complete transparent PNG stays inside its allotted panel without cropping or covering text/videos. Six floral designs and six alignment/mirroring arrangements form 24 distinct chapter combinations rather than repeating a six-page sequence.
- Admin’s chapter editor controls each floral area independently: **show/hide, image URL or site path, image upload, opacity, arrangement and Apply to all 24 chapters**. Uploads remain embedded in the draft/config subject to storage limits. Legacy drafts receive normalized image/layout defaults. Mobile panels stack after their associated content and retain the selected opacity instead of becoming full-screen overlays.
- Admin supports multiple image/video uploads as well as URLs, with **no arbitrary item-count cap**. Embedded uploads remain subject to browser-storage and GitHub file-size limits, so public URLs are recommended for large videos.
- The centered photo viewer includes previous/next buttons and keyboard arrows, with no visible filename or caption.

## Control Room, drafts and publishing
The Admin edits all 24 chapters’ prose and interactive module copy, per-area floral decorations, shared site wording, game data, logo/wordmark/recipient, browser title and description, footer, one birthday date/countdown, passcode gate, balloons, animations, the 25-destination music manager and the five-color palette. It also supports advanced full-config JSON editing, import/export, preview and GitHub publishing.

Edits auto-save as a draft in the current browser. **Preview draft** opens `index.html?preview=draft` and explicitly uses that saved draft. Normal public visits load the published `data/config.json`, so an old browser draft cannot hide new GitHub updates; the local draft is used only as an offline fallback. **Published site** opens the normal public URL.

Admin drafts and publishes carry a monotonic `meta.contentRevision`. A newer published revision loads instead of an older Admin draft, while a newer local draft remains preferred. Before an older draft is set aside, its raw JSON is preserved in browser storage under `aik_din_config_v3_pre_publish_backup`; no draft is intentionally deleted. Imports, manual saves, auto-saves and GitHub publishes advance the revision so other browsers receive the newer work.

**Publish site** sends the config to GitHub; the public GitHub Pages site updates after its rebuild (usually around a minute). Code and asset changes are published through the repository branch/PR workflow. A local draft is not public until it is published.

The PIN gate is client-side because this is a static GitHub Pages site; it is a convenience lock, not server-side authentication. Keep any GitHub token private and only enter it in your own browser.

## Design and motion
Dark luxury, the approved five-color palette and approved birthday media, transparent floating balloons behind readable content, pop-triggered confetti, candle effects and interactive mini-games. Reduced-motion preferences disable non-essential animation and smooth scrolling. Balloon transparency is unchanged.

Files: `index.html`, `admin-panel-aikdin.html`, `assets/{style,admin}.css`, `assets/{app,admin}.js`, `assets/logo.svg`, `assets/img/flowers-{crimson,gold}.png`, `assets/img/florals/`, `data/config.json`.
