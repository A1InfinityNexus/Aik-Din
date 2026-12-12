# Aik-Din — 24-Page Interactive Birthday Celebration for A---A

A grand, long-scroll celebration website built exclusively for **A---A**, using **only 5 colors**:
**Red `#D90429` · Black `#080808` · White `#FFFFFF` · Green `#008751` · Gold `#D4AF37`**.

- 🌐 **Live site:** https://a1infinitynexus.github.io/Aik-Din/
- ⚙️ **Admin Studio:** https://a1infinitynexus.github.io/Aik-Din/admin.html (PIN `1234`)

## First visit flow

1. **Passcode screen** — the “first password” (default `2026`, changeable in Admin).
2. **Sealed letter** — a letter written for A---A; *the whole website lives inside it*.
3. **The celebration** — the long interactive pages open after pressing the letter's button.

## What's inside

| Feature | Details |
| --- | --- |
| Long editorial pages | `#page-1` … `#page-24`, styled after A1InfinityNexus.com: white background, Times headline with red italic second line, full-width sections and tidy 24px gutters |
| One date, everywhere | Admin has a single *Birthday Day / Month / Year* control — every headline, badge, letter line and countdown follows it automatically |
| Windows Screensaver balloons | Glossy 3D radial-shaded balloons float, bounce and collide on **all 24 pages** — click one to pop it with sparkles |
| Games & ceremonies | Balloon Pop Frenzy, Memory Match, Cake & Gift Catcher, 5-Color Spin Wheel, Aik-Din Quiz, Ignite 24 Candles, Word Unscramble, Royal Piano + candle blow-out, Gift Vault, 24 Blessings, Guestbook, Grand Finale |
| Cakes, photos & videos | Every page carries cake photography and/or video media |
| Clickable images | Every image opens a full-screen lightbox |
| Admin Panel placement | **No Admin link in the public header** — it lives only in the bottom footer |
| No number strip | The public header has only Brand · Previous · Page x / y · Next · Music · Salute |
| Smart media paste | In Admin, paste **any** link (JPG/PNG/WebP, MP4/WebM/MOV, YouTube, Shorts, Vimeo) and the site auto-detects and renders it as an image or a video, with a live badge + preview |
| GitHub sync | Admin pushes `data/config.json` straight to `A1InfinityNexus/Aik-Din` via the GitHub contents API — no server, no cost |

## Structure

```
index.html            public 24-page site
admin.html            Admin Studio (footer-linked only)
assets/style.css      A1InfinityNexus-style public stylesheet (Red/White/Black lead, Green/Gold accents)
assets/app.js         24-page engine, balloon screensaver, lightbox, games, media auto-detect
assets/admin.css      5-color admin stylesheet
assets/admin.js       Admin logic (aik_din_config_v2), auto-detect, GitHub push
data/config.json      all content for meta + pages[0..23]
```

## Editing

1. Open `admin.html`, unlock with PIN `1234`.
2. Edit any of the 24 pages, paste image/video links, tweak balloons and palette.
3. **Save Changes** stores locally as a draft (`aik_din_config_v2`) for instant preview.
4. Add your GitHub PAT in the *GitHub Direct Push* tab and press **Save & Push** to publish to the live site (~1 minute for GitHub Pages to rebuild).

Keys used by both app and admin: `aik_din_config_v2` (config draft), `aik_din_wishes_v2` (guestbook).
