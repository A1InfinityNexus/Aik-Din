# Aik-Din — A Celebration In Twenty-Four Chapters

A fully animated, long-form birthday celebration site for **A---A**, styled in **Red, Black and White** with **Green and Gold** as accents. The recipient name and every chapter remain editable in the Control Room.

- **Site:** https://a1infinitynexus.github.io/Aik-Din/
- **Control Room:** https://a1infinitynexus.github.io/Aik-Din/admin-panel-aikdin.html — default PIN `1234`
- `admin.html` redirects there for older bookmarks.

## Entry flow
1. The cinema curtains open.
2. The private passcode gate (default `2026`, changeable in the Control Room), with a birthday RGB-style **A–Z + numpad** on-screen keyboard and physical keyboard support.
3. Twenty-four long, distinct birthday chapters.

## Music
- The Control Room’s **Music** tab manages **Shared Main + Page 01–24**. Every row has an editable music name, direct public audio URL, audio upload, preview and **Clear & use fallback** action.
- Defaults use 18 birthday-related MP3 styles from [VOLE.wtf](https://vole.wtf/happy-birthday/), whose recordings are released by Tom Kincaid under **CC0/public domain**. The 25 assignments use 18 distinct styles, with seven styles repeated; source and license details are stored in `data/config.json`.
- After the first valid visitor gesture (gate entry, curtain entry or a site click/keypress), the quieter **Shared Main** and current chapter track start together when the browser permits. The header **Music** and separate **Main** controls pause/resume independently. Changing chapters switches only the chapter track and never force-restarts a manually paused Main.
- Clearing a row restores the original synthesized Web Audio fallback: 24 chapter loops plus a shared main loop. URL and uploaded tracks use ordinary HTML audio and loop until paused.
- Browsers do not allow reliable audio autoplay before a user gesture. Direct URLs must remain publicly accessible and permit hotlinking; webpage links such as YouTube or Spotify are not direct audio files. Only upload music you have the right to share.
- Uploads are embedded as audio data URLs in the local draft/config, so they can be previewed in the same browser and included when the config is published. Browser-storage and GitHub file-size limits apply; use a public URL for large files. A local draft is not public until published.

## Chapters and games
- Animated hero with editable badge, title, Admin-driven date line and subtitle
- An interactive module (cake ceremony, games, quiz, gifts, guestbook, finale and more)
- Editable story, quote, reflection, timeline, facts and media gallery
- End-of-chapter Previous / Next buttons and chapter dots (no page navigation in the header)
- The memory game builds stylish letter cards from the Admin recipient name: **Rizwan → R-I-Z-W-A-N**. One tap reveals a card and the next tap selects its match; rapid taps and resets are handled safely.

## Media and photo viewer
- Photos are centered and uncropped; videos use a responsive right-side rail that stacks on smaller screens. Image/video frames use `contain`, not cropping.
- Paste public image/video URLs, direct MP4/WebM files, YouTube, Vimeo, TikTok or public Google Drive links. Full TikTok `/video/` URLs embed; short links open in a new tab.
- Five supplied TikTok URLs are duplicated across all 24 pages as replaceable Admin media items, with the Royal Alphabet Art link featured first. Every embed also has an **Open TikTok** fallback. TikTok may add its own watermark; guaranteed watermark-free playback requires an original clean video file/upload.
- Admin supports multiple image/video uploads as well as URLs, with **no arbitrary item-count cap**. Embedded uploads remain subject to browser-storage and GitHub file-size limits, so public URLs are recommended for large videos.
- The centered photo viewer includes previous/next buttons and keyboard arrows, with no visible filename or caption.

## Control Room
The Admin edits all 24 chapters’ prose and interactive module copy, shared site wording, game data, logo/wordmark/recipient, browser title and description, footer, one birthday date/countdown, passcode gate, balloons, animations, the 25-destination music manager and the five-color palette. It also supports advanced full-config JSON editing, import/export, preview and GitHub publishing.

Edits auto-save as a draft in the current browser and can be previewed immediately there. **Publish site** sends the config to GitHub; the public GitHub Pages site updates after its rebuild (usually around a minute). A local draft is not public until it is published.

The PIN gate is client-side because this is a static GitHub Pages site; it is a convenience lock, not server-side authentication. Keep any GitHub token private and only enter it in your own browser.

## Design and motion
Dark luxury, the approved five-color palette and approved birthday media, transparent floating balloons behind readable content, pop-triggered confetti, candle effects and interactive mini-games. The header contains only the logo, Music and Salute; it hides on downward scroll and returns on upward scroll or pointer movement. Reduced-motion preferences disable non-essential animation and smooth scrolling.

Files: `index.html`, `admin-panel-aikdin.html`, `assets/{style,admin}.css`, `assets/{app,admin}.js`, `assets/logo.svg`, `data/config.json`.
