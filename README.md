# ✨ Royal Black & Gold — Animated Birthday Wish Website + Full Admin Studio

A luxury **Black & Gold** fully animated birthday celebration website with a built-in **Admin Control Studio (`admin.html`)** and **1-Click Direct GitHub Repository Sync**.

---

## 🌟 Key Features

1. **Royal Golden Wax-Seal Envelope Intro** — Interactive 3D envelope that opens smoothly with sparkle chimes and golden fireworks.
2. **Animated Champagne Gold Dust & Cursor Trail** — Dual HTML5 Canvas particle layers with floating champagne bubbles, cursor sparkles, and celebration fireworks.
3. **Built-in "Happy Birthday" Music Box** — Synthesized polyphonic Web Audio music box (zero external MP3 dependencies!).
4. **Live Countdown Clock & Age Crest** — Real-time countdown to the birthday moment.
5. **Interactive 3D Birthday Cake & Candle Blow-Out** — Blow out candles by clicking each flame **or blowing into your microphone**!
6. **Personal Luxury Letter & Cherished Photo Gallery** — Supports custom image URLs or direct photo uploads inside the Admin Studio.
7. **3D Surprise Gift Box Unwrap** — Animated gift box reveal with custom surprise message & voucher code.
8. **Wall of Golden Wishes Guestbook** — Preloaded wishes + visitor wish form.
9. **Full Admin Control Panel (`/admin.html`)** — PIN-protected (`1234` by default) visual CMS to edit **every single text, photo, color, toggle, and wish**, plus:
   - **🚀 Direct GitHub Sync**: Enter your GitHub Username, Repo Name, and Personal Access Token once to push edits directly to `data/config.json` in your GitHub repo!
   - **🔗 Instant Shareable Link**: Generate a custom URL (`?cfg=...`) to send on WhatsApp/Instagram immediately.
   - **📥 Import / Export `config.json`**.

---

## 🚀 Deploy to Your GitHub Pages in 60 Seconds

### Option A: Upload via GitHub Web Interface (No Terminal Needed)
1. Create a new repository on [github.com/new](https://github.com/new) named `birthday-wish-website` (set to **Public**).
2. Upload all files from this folder (`index.html`, `admin.html`, `assets/`, `data/`, `.github/`).
3. Go to **Settings → Pages** → under **Build and deployment**, select **GitHub Actions** (or **Deploy from a branch → `main` / `/ (root)`**).
4. Your live website will be published at:
   `https://<your-github-username>.github.io/birthday-wish-website/`
   And your Admin Studio will be at:
   `https://<your-github-username>.github.io/birthday-wish-website/admin.html`

### Option B: Push via Git CLI
```bash
git remote add origin https://github.com/<your-username>/birthday-wish-website.git
git branch -M main
git push -u origin main
```

---

## 🔐 Connecting Admin Panel to Your GitHub Repo (Edit Anytime Live!)
1. Open `/admin.html` (Default PIN: `1234` — change this anytime in **Theme & Security**).
2. Open the **🚀 GitHub Sync & Share** tab.
3. Enter your **GitHub Username**, **Repository Name**, and a **Fine-Grained Personal Access Token** (with `Contents: Read and write` permission for this repo).
4. Click **Save & Push Directly to GitHub Repo** — your changes commit straight to `data/config.json` and update your live site automatically!
