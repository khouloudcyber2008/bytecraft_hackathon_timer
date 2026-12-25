# ByteCraft Hackathon — Countdown Page

A responsive, Matrix-inspired countdown page built for **BYTECRAFT HACKATHON** using pure vanilla **HTML5**, **CSS3**, and **JavaScript** — zero frameworks, zero build tools, and zero external JavaScript libraries. Open `index.html` directly in any browser or deploy straight to GitHub Pages, Netlify, or Vercel.

## Live Demo

`https://khouloudcyber2008.github.io/bytecraft_hackathon_timer/`

## Features

- **Full-Screen Dense Matrix Binary Rain** — Smooth `<canvas>` animation featuring falling streams of only `0` and `1` characters across the entire viewport with a subtle radial vignette to keep text razor-sharp.
- **Dark & Light Mode (`localStorage`)** — Defaults to classic Matrix Dark Mode and smoothly toggles to a crisp emerald Light Mode. Your choice is saved automatically in `localStorage`.
- **Live Zero-Padded Countdown** — Real-time `DAYS`, `HOURS`, `MINUTES`, and `SECONDS` timer with a subtle pulse tick every second and a clean `2 × 2` mobile grid layout.
- **Zero-Hour Finale (Glitch + Evil Laugh)** — When the timer hits `00:00:00:00`, triggers a ~1.8s chromatic glitch burst, accelerated binary rain, a sharp two-line finale message (`TIME'S UP.` / `NO ESCAPE. ONLY CODE.`), plays your `laugh.mp3` audio file, and swaps the CTA button to `> VIEW_SCHEDULE`.
- **Zero-Hour Preview Mode** — Click the tiny `> test_zero` button at the bottom-right anytime to preview the finale before event day, and `> reset_timer` to return to the live countdown (the `SCHEDULE ↓` shortcut auto-hides while `> VIEW_SCHEDULE` is active).
- **Hacker Terminal Schedule & Smooth Navigation** — Scroll down via the floating `SCHEDULE ↓` button to a staggered-reveal bash terminal window with HUD corner brackets, live status dot, and `↑ BACK_TO_TOP` link. Hero icon controls scroll naturally away with the hero section.
- **Refined Visual Polish** — Desktop cursor spotlight, subtle hero scan beam, diagonal shimmer on `PARTICIPATE →`, RGB hover glitch on `HACKATHON`, and glowing 4-corner L-brackets on countdown cards.
- **Accessible & Motion-Friendly** — Semantic HTML, keyboard focus rings, ARIA labels, strong contrast in both themes, and full `prefers-reduced-motion` support.

## Event Details

- **Event:** ByteCraft Hackathon
- **Date & Time:** `31/01/2027 • 4:00 PM` (Sunday, January 31, 2027 at 4:00 PM Algeria / CET)
- **Location:** Library 1st Floor
- **Instagram:** [@bytecraft.club](https://www.instagram.com/bytecraft.club/)

## How to Customize

Open **`script.js`** and edit the clearly marked `CONFIG` object at the very top:

1. **Change the Event Date & Time:**
   Update `targetDateISO` using ISO 8601 format (including timezone offset):
   ```js
   targetDateISO: '2027-01-31T16:00:00+01:00',
   ```

2. **Replace the Placeholder Registration Link:**
   Swap the default Google Form URL with your real link:
   ```js
   registrationUrl: 'https://forms.gle/YOUR_REAL_FORM_ID',
   ```

3. **Add Your `laugh.mp3` Audio File:**
   Place a real **`laugh.mp3`** file in the **same folder as `index.html`** so the zero-hour finale plays your evil laugh audio (respects the Mute/Unmute icon toggle). If you use a different filename, update `laughAudioUrl` inside `CONFIG` in `script.js`:
   ```js
   laughAudioUrl: 'laugh.mp3',
   ```
   *(If `laugh.mp3` is not present yet, the page still runs cleanly with a friendly console warning and no fallback beeps.)*

4. **Adjust Colors:**
   Open **`style.css`** and edit the CSS custom properties inside `:root` (Dark Mode) and `[data-theme="light"]` (Light Mode).

## Built With

- `HTML5`
- `CSS3`
- `JavaScript (Vanilla)`

## Credits

Created by maroua khouloud zizine
