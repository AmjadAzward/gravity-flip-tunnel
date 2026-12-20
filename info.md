# PROJECT: Gravity Flip Tunnel — a 3D browser game

Build a complete, production-ready, mobile-first 3D browser game called **Gravity Flip Tunnel**. It must run at a smooth 60 FPS on low-end phones, look sharp, load fast, and be easy to share. Work step by step, and make sure `npm run build` passes and the game runs before moving to the next phase.

## 1. TECH STACK (use exactly this)

- **Build tool:** Vite + TypeScript (vanilla, NO React, NO game engine)
- **3D:** Three.js (latest stable, import only what's needed so tree-shaking works)
- **Audio:** Web Audio API (synthesized sounds, no audio files)
- **Backend:** Supabase (Postgres + Row Level Security) for the leaderboard
- **Server logic:** Vercel Serverless Functions (`/api/submit-score.ts`, `/api/leaderboard.ts`) for score validation, so the Supabase service key is never exposed to the browser
- **Hosting:** Vercel
- **Storage:** localStorage for nickname, best score, settings
- **No other runtime dependencies** besides `three` and `@supabase/supabase-js` (server side only)
- Environment variables: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (server only), `VITE_SITE_URL`. Provide a `.env.example`.

## 2. GAME CONCEPT

An endless neon tunnel scrolls toward the player. The player is a glowing orb stuck to the tunnel wall. **One input flips gravity** so the orb jumps to the opposite side of the tunnel. Obstacles appear on the walls, floor, and ceiling. Dodge them, collect energy orbs, build combos, and survive as long as possible. Speed increases over time.

### Controls (one-input design)
- Tap / click / Space / any key = flip gravity to the opposite side
- Optional: swipe left/right (or A/D, arrow keys) = shift position around the tunnel ring
- Pause on tab blur; resume with a tap

### Core loop (30–90 sec per run)
Start screen → tap to play → run → crash → slow-motion replay of the last 2 seconds → score card with Share + Retry → **one-tap instant retry** (no menus between runs).

### Scoring
- Points per second survived (scales with speed)
- Energy orbs: +50 each
- Combo multiplier (up to x5) from consecutive orb pickups and near-miss dodges (passing within a small distance of an obstacle)
- Show: score, time survived, best combo

### Difficulty
- Speed ramps gradually and caps at a sane maximum
- Obstacles come from a library of ~20 hand-made **chunk patterns** (arrays describing obstacles on tunnel sectors), shuffled with a seeded RNG
- Always guarantee a survivable path (no impossible patterns); add a simple validator or design chunks so a safe route always exists

## 3. VISUAL STYLE

- Dark background, neon wireframe/flat-color look; no textures, no image assets
- Tunnel: ring of tile segments with emissive colors, subtle pulse tied to speed
- Theme (color palette) changes smoothly every 500 points
- Fog to hide the far end of the tunnel (also reduces rendering cost)
- Fake glow using emissive materials and a few additive-blended sprites/lines; **no real-time shadows, no bloom/post-processing passes**
- Player trail: simple additive line/particles with a small fixed pool
- Camera: slight roll and FOV increase with speed for a sense of velocity; smooth follow when gravity flips
- Clean minimal HUD in HTML/CSS over the canvas (score, combo, best); large readable fonts, safe-area insets for notched phones

## 4. PERFORMANCE REQUIREMENTS (critical)

- Target: 60 FPS on a budget Android phone; total production bundle (gzipped) under **3 MB**, ideally under 1 MB
- Use **InstancedMesh** for tunnel tiles and obstacles; one or two shared materials; merge static geometry
- **Object pooling**: recycle tunnel segments, obstacles, orbs, and particles; no allocations inside the render loop (avoid creating Vector3/Color objects per frame; reuse them) to prevent garbage-collection stutter
- Fixed-timestep game logic (e.g., 60 Hz) with interpolated rendering; clamp delta time after tab switches
- `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))` for sharpness
- **Adaptive quality system:** measure average FPS over a rolling window; if below ~45 FPS, step down in order: lower pixel ratio (down to ~1) → reduce tunnel draw distance/segment count → disable particles/trail. Step back up only if FPS stays high. Include a Low/Medium/High/Auto setting in a small settings panel (default Auto)
- Antialiasing off by default on low tiers; `powerPreference: 'high-performance'`
- Respect `prefers-reduced-motion` (reduce camera roll/shake) and offer a "Reduce effects" toggle
- Handle WebGL context loss and show a friendly fallback message if WebGL is unavailable
- Add a debug FPS overlay togglable with `?debug=1`

## 5. DAILY CHALLENGE + SHARE CARD

- Two modes on the start screen: **Daily** and **Endless**
- **Daily:** seed the RNG with the UTC date (`YYYY-MM-DD`) so every player gets the identical tunnel that day. Use a small deterministic PRNG (e.g., mulberry32). Show "Daily #N" where N = days since launch date (make the launch date a constant). Show a countdown to the next daily reset.
- **Endless:** random seed per run
- Store the best score per mode (and per day for Daily) in localStorage
- After each run show a **score card**: score, time survived, best combo, mode, Daily number, and a rank if the leaderboard is reachable
- **Share button:** use the Web Share API when available; fall back to copying text to the clipboard with a "Copied!" toast. Share text format:
  `Gravity Flip Tunnel #N — 4,820 pts, 47s ⚡ Beat me: <VITE_SITE_URL>`
- Also generate a **share image (PNG)** from an offscreen canvas (1200x630) with the score, mode, and neon branding, offered via "Save image" / included in the Web Share files when supported

## 6. GLOBAL LEADERBOARD (Supabase)

### Database (provide as `supabase/schema.sql`)
```sql
create table public.scores (
  id uuid primary key default gen_random_uuid(),
  player_name text not null check (char_length(player_name) between 1 and 16),
  score integer not null check (score >= 0),
  survival_ms integer not null check (survival_ms > 0),
  max_combo integer not null default 1,
  mode text not null check (mode in ('daily','endless')),
  daily_date date,
  created_at timestamptz not null default now()
);

create index scores_daily_idx on public.scores (mode, daily_date, score desc);
create index scores_alltime_idx on public.scores (mode, score desc);

alter table public.scores enable row level security;

-- Public can read; nobody can write directly from the browser.
create policy "public read" on public.scores for select using (true);
-- No insert/update/delete policies: writes happen only via the server using the service role key.
```

### API (Vercel functions)
- `POST /api/submit-score`: body `{ name, score, survivalMs, maxCombo, mode, dailyDate }`
  - Validate types and ranges; trim and sanitize name; simple profanity filter (small blocklist)
  - Plausibility check: score must be <= a maximum possible rate × survival time (derive from the scoring formula), `survivalMs` within sane bounds, `dailyDate` must equal today's UTC date for daily mode
  - Basic rate limit per IP (e.g., max 10 submissions/minute; in-memory or via a small Supabase table)
  - Insert using the service role key; return the player's rank
- `GET /api/leaderboard?mode=daily|endless&scope=today|alltime`: returns the top 50 (name, score, survival time) and, if given `?score=`, the rank of that score
- Cache leaderboard responses briefly (e.g., `s-maxage=15, stale-while-revalidate=60`)
- **The game must never block on the network.** Fetch the leaderboard only when the player opens it or finishes a run; if offline or failing, the game still works and shows a small "offline" note

### UI
- Leaderboard screen with tabs: Today (Daily) / All-time (Endless); highlight the player's row
- Nickname input (max 16 chars, saved locally, no login or signup)

## 7. REPLAY + CLIP-FRIENDLY FEATURES

- Keep a ring buffer of the last ~3 seconds of player/obstacle state (cheap: positions only, not frames)
- On crash, play a **slow-motion replay** of the last ~2 seconds with a short impact effect, then show the score card
- **Clip mode** (`?clip=1` or a toggle in settings): hides HUD clutter, steadier camera, optional auto-play demo bot so the title screen can run a good-looking attract mode in the background
- Attract mode on the start screen: the tunnel runs with a simple AI bot behind the menu

## 8. AUDIO

- Web Audio synthesis only: a short looping synth bass/arp track, flip sound, orb pickup (pitch rises with combo), crash sound
- Start audio only after the first user gesture; mute button always visible; remember mute state
- Keep audio CPU usage minimal

## 9. SEO / SOCIAL PREVIEW (for shareability)

- Complete `index.html` with title, description, theme-color, viewport (with `viewport-fit=cover`), favicon, and **Open Graph + Twitter Card** meta tags using an `og-image.png` (1200x630, generate it as a static asset)
- PWA basics: `manifest.webmanifest` and icons so it can be added to the home screen; a minimal service worker that caches the built assets for instant repeat loads (use a simple versioned cache; do not break updates)
- Fast first paint: show a lightweight CSS loading screen immediately; game ready in under ~3 seconds on a mid-range phone on 4G

## 10. PROJECT STRUCTURE

```
/src
  main.ts            // bootstrap, state machine (menu, playing, replay, gameover, leaderboard)
  game/              // loop, player, obstacles, chunks, scoring, rng, difficulty
  render/            // scene, tunnel, materials, camera, quality manager, effects
  ui/                // hud, menus, scorecard, leaderboard, settings, share
  audio/             // synth engine
  net/               // api client (fetch wrappers with timeouts)
  utils/             // pool, math helpers, storage
/api                 // Vercel functions
/supabase/schema.sql
/public              // og-image, icons, manifest
.env.example
vercel.json
README.md
```

## 11. QUALITY BAR

- TypeScript strict mode, no `any` in game code, clean modular structure, comments only where non-obvious
- Responsive from 320px phones to desktop; works in portrait and landscape; touch and keyboard
- No console errors; handle resize and orientation change; pause on `visibilitychange`
- Accessibility basics: buttons have labels, sufficient contrast for HUD text, reduced-motion respected
- Add a few unit tests (Vitest) for: seeded RNG determinism, chunk safe-path validation, score plausibility check

## 12. DELIVERABLES

1. Full working source code per the structure above
2. `README.md` with: setup steps, how to create the Supabase project and run `schema.sql`, env vars, local dev (`npm run dev`), build, and **Vercel deploy steps**
3. A **launch checklist** in the README: verify FPS on a low-end device, test the Daily seed gives identical tunnels on two devices, test share on Android/iOS, check OG preview with a link debugger, and record a 15-second clip

## BUILD ORDER (follow strictly, confirm each phase works)

1. Vite + TS + Three.js scaffold, tunnel rendering with instancing, fog, camera, 60 FPS
2. Player, gravity flip, obstacles from chunks, collisions, scoring, instant retry
3. Seeded RNG, Daily/Endless modes, difficulty ramp, theme changes
4. Adaptive quality manager, pooling audit, FPS debug overlay
5. HUD, menus, settings, audio
6. Crash replay, attract mode, clip mode
7. Score card, share text and share image
8. Supabase schema, Vercel API functions, leaderboard UI
9. OG/PWA/SEO polish, tests, README, deploy config
