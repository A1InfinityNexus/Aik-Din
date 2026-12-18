# Aik-Din — A Celebration In Twenty-Four Chapters

A fully animated, long-form birthday celebration site for **A---A**, styled in **Red, Black and White** with **Green and Gold** as accents.

- **Site:** https://a1infinitynexus.github.io/Aik-Din/
- **Control Room:** https://a1infinitynexus.github.io/Aik-Din/admin-panel-aikdin.html — default PIN `1234`
- `admin.html` redirects there for older bookmarks.

## Entry flow
1. The cinema curtains open.
2. The private passcode gate (default `2026`, changeable in the Control Room).
3. Twenty-four long, distinct birthday chapters.

## What every chapter has
- Animated hero with editable badge, title, date line and subtitle
- An interactive module (cake ceremony, games, quiz, gifts, guestbook, finale and more)
- Editable story, quote, reflection, timeline, facts and media gallery
- End-of-chapter Previous / Next buttons and chapter dots (no page navigation in the header)

## Media Studio
Paste a **public URL** for an image or video, preview it in the Control Room, then add it to any chapter’s gallery. The site auto-detects images and direct MP4/WebM files; YouTube, Vimeo and public Google Drive links open as embedded players. Direct videos have playback controls. The media must be publicly accessible; a private link cannot play for visitors.

Edits auto-save as a draft in the current browser and can be previewed immediately there. **Publish site** sends the config to GitHub; the public GitHub Pages site updates after its rebuild (usually around a minute). A local draft is not public until it is published.

## Control Room
The Admin edits all 24 chapters’ prose and interactive module copy, the complete shared site wording, module game data (quiz questions, wheel outcomes, word puzzles, gift-box messages, blessings and memory icons), logo/wordmark/recipient, browser title and description, footer, birthday date/countdown, passcode gate, balloons, animations and the five-color palette. It also supports advanced full-config JSON editing, import/export, preview and GitHub publishing.

The PIN gate is client-side because this is a static GitHub Pages site; it is a convenience lock, not server-side authentication. Keep any GitHub token private and only enter it in your own browser.

## Animation layer
Animated background, cursor response, scroll progress and reveals, transparent floating balloons, pop-triggered full-screen confetti, candle effects and interactive mini-games. Reduced-motion preferences are respected.

Files: `index.html`, `admin-panel-aikdin.html`, `assets/{style,admin}.css`, `assets/{app,admin}.js`, `assets/logo.svg`, `data/config.json`.
