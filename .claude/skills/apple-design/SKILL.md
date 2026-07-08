---
name: apple-design
description: Apple-grade visual design system for this project. Use whenever creating or modifying any UI — HTML, CSS, components, layouts, colors, typography, spacing, icons, or themes. Encodes the exact design tokens, light/dark palettes, type scale, and component standards the InternRoomie frontend must follow.
---

# Apple-Grade Design System

The bar: every screen should feel like Apple shipped it. Calm, precise, inevitable.
If a screen feels busy, remove things until it doesn't.

## Philosophy (non-negotiable)

1. **Content first, chrome last.** The UI recedes; photos, names, and numbers lead.
2. **One accent color.** Blue does all interactive work. Green/red appear only for like/nope and success/destructive.
3. **Space is the design.** When in doubt, double the whitespace. Never shrink type to fit; cut words instead.
4. **Hierarchy through weight and size, never through decoration.** No borders where a shadow or spacing can separate. No gradients on text except the single hero moment.
5. **Both themes are first-class.** Every token has a light and dark value. Never hardcode a hex in component CSS — tokens only.

## Typography

Font stack (never load a webfont for UI when the system font is SF):

```css
font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text",
             "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
```

Type scale (desktop → mobile scales via clamp):

| Role | Size | Weight | Tracking | Notes |
|---|---|---|---|---|
| Hero display | clamp(44px, 7vw, 88px) | 700 | -0.03em | Landing only. line-height 1.05 |
| Title 1 | clamp(32px, 4vw, 48px) | 700 | -0.022em | Section heads. line-height 1.1 |
| Title 2 | 28px | 700 | -0.021em | Page heads inside app |
| Title 3 | 21px | 600 | -0.018em | Card names, modal titles |
| Headline | 17px | 600 | -0.014em | List titles, buttons |
| Body | 17px | 400 | -0.014em | Default. line-height 1.47 |
| Callout | 15px | 400 | -0.01em | Secondary rows |
| Footnote | 13px | 400 | 0 | Meta, timestamps |
| Caption | 11px | 500 | +0.06em uppercase | Eyebrows, chips |

Rules: max 2 weights per screen region. Numbers that matter (scores, prices) get `font-variant-numeric: tabular-nums`.

## Color tokens

```css
:root {
  --bg: #ffffff;            /* page */
  --bg-alt: #f5f5f7;        /* Apple's signature section gray */
  --surface: #ffffff;       /* cards */
  --surface-2: #f5f5f7;     /* inset fields, chips */
  --text: #1d1d1f;
  --text-2: #6e6e73;        /* secondary */
  --text-3: #86868b;        /* tertiary/meta */
  --separator: rgba(0,0,0,.08);
  --accent: #0071e3;        /* Apple blue — links, primary buttons */
  --accent-hover: #0077ed;
  --green: #248a3d;  --red: #d70015;  --orange: #c93400;
  --like: #30d158;   --nope: #ff453a; /* stamps, action ring colors both themes */
  --shadow-card: 0 4px 20px rgba(0,0,0,.08);
  --shadow-pop: 0 24px 80px rgba(0,0,0,.2);
  --glass: rgba(255,255,255,.72);
}
[data-theme="dark"] {
  --bg: #000000;
  --bg-alt: #101013;
  --surface: #1d1d1f;
  --surface-2: #2c2c2e;
  --text: #f5f5f7;
  --text-2: #a1a1a6;
  --text-3: #86868b;
  --separator: rgba(255,255,255,.12);
  --accent: #2997ff;
  --accent-hover: #45a5ff;
  --green: #30d158;  --red: #ff453a;  --orange: #ff9f0a;
  --shadow-card: 0 4px 24px rgba(0,0,0,.5);
  --shadow-pop: 0 24px 80px rgba(0,0,0,.7);
  --glass: rgba(22,22,23,.72);
}
```

Theme mechanics: default follows `prefers-color-scheme`; a toggle sets `data-theme` on `<html>` and persists to `localStorage`. Set `color-scheme: light dark` so form controls follow.

## Materials

- **Glass nav / bars:** `background: var(--glass); backdrop-filter: saturate(180%) blur(20px);` + 1px bottom separator. This is THE Apple nav. Height 48–52px, content max-width 1024px.
- **Cards:** radius 18px, `--shadow-card`, no border in light; in dark add `1px solid var(--separator)` instead of heavier shadow.
- **Modals/popovers:** radius 20px, `--shadow-pop`, scale-in from 0.96.
- **Buttons:** pill (radius 980px, Apple's trick). Primary = accent fill, white text, 17px/600, padding 12px 24px. Secondary = `--surface-2` fill, `--text`. Quiet = accent text, no fill. Hover: slight brightness, never underline buttons.
- **Inputs:** 12px radius, `--surface-2` fill, no visible border until focus; focus = 3px accent ring at 25% alpha. Labels 13px/500 above, never placeholder-as-label.

## Layout

- Content column: 1024px max (marketing), 980px (app), 680px (forms/chat).
- Spacing scale: 4 8 12 16 24 32 48 64 96 128. Section padding on landing: 120px top/bottom (72px mobile).
- Grid gaps: 24px cards, 16px lists.
- Fully responsive at 1440 / 1024 / 768 / 390. The swipe deck is a phone-shaped column (~380px) centered even on desktop.

## Iconography

Inline SVG only, 1.8px stroke, round caps/joins, 24px grid (SF Symbols feel). Never emoji as UI icons. Icon + label in nav; icon-only requires aria-label.

## Component standards for this app

- **Swipe card:** photo fills top ~72%, name/age/company overlay on a bottom gradient scrim (`linear-gradient(transparent, rgba(0,0,0,.75))`), white text on scrim in both themes. Compatibility score = small ring (SVG, 44px) top-right with tabular number. "Why you match" = up to 3 chips, glass material on photo.
- **Action buttons under deck:** circular 56px (nope, info) / 64px (like), surface fill + shadow, icon-colored (`--nope`/`--accent`/`--like`). Scale 1.06 on hover, 0.92 active.
- **Chat:** iMessage exactly. My bubbles = accent fill white text, right-aligned; theirs = `--surface-2`; radius 18px with 4px tail corner; max-width 68%; timestamp groups, not per-bubble. "Delivered/Read" footnote under last own bubble.
- **Stats/admin:** big tabular numbers (Title 1), caption labels above in `--text-3` uppercase.
- **Empty states:** one icon (48px, `--text-3`), Title 3, one Body line, one primary action. Centered, generous padding.

## Accessibility floor

Contrast ≥ 4.5:1 body / 3:1 large text in BOTH themes. Focus-visible ring on everything interactive. Hit targets ≥ 44px. `prefers-reduced-motion` honored (see apple-motion skill).
