# Gravity Flip Tunnel

Play a one-input 3D runner built with Vite, strict TypeScript, Three.js and Web Audio. Tap, click or press a key to switch between floor and ceiling. Dodge red gates and collect gold orbs. Leaving the tab pauses a run. Tap to resume.

## Run locally

Use Node.js 24 LTS and npm. A browser with WebGL 2 is required.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Open the URL printed by Vite. The game runs without credentials. The leaderboard shows an offline notice until both Supabase variables are set. Restart Vite after editing the environment. Local development uses the same API handlers as Vercel. Use a separate development database to avoid posting test scores to production.

| Variable | Purpose |
| --- | --- |
| SUPABASE_URL | Server-only Supabase project URL |
| SUPABASE_SERVICE_ROLE_KEY | Server-only service role key. Keep this out of source control and browser code. |
| VITE_SITE_URL | Public origin without a trailing slash for share links and social metadata |

## Gameplay and structure

- `src/main.ts` coordinates menu, gameplay, pause, replay, score card and leaderboard. Settings include nickname, visual quality and reduced effects. Mute is always available.
- `src/game/` holds the 60 Hz simulation, seeded shuffle and replay buffer. Daily uses the UTC date. Day 1 is December 20, 2026. Change the launch constant in `rng.ts` before release if needed. Endless picks a new seed on retry.
- Each gate occupies one of the two playable lanes. At 36 units per second the free gap takes over half a second to cross. A flip takes one third of a second. The pilot follows this route on the title screen.
- Collect five charges for a single-use shield. Orbs grant one charge and near misses grant two. A shield shatters one gate and resets your combo. Tap during the replay to skip to the results.
- Score accrues at current speed times combo per second. Each pickup adds 50 points. Pickups and near misses increase combo to ×5. A gap longer than 2.5 seconds resets it.
- `src/render/` manages instanced geometry, adaptive resolution, draw distance and trail. Append `?debug=1` for FPS and quality level or `?clip=1` for a steadier view with less HUD.
- `src/ui/`, `src/net/`, `src/audio/` and `src/utils/` handle the interface, bounded requests, synthesized audio and local preferences.
- `api/` contains Vercel handlers. `server/` shares validation and database access. `scripts/` contains asset generation, browser checks and service worker generation.

## Supabase

1. Create a project in the Supabase dashboard. In SQL Editor, run [supabase/schema.sql](supabase/schema.sql) once against the new project.
2. Confirm the scores table has row level security enabled and only the public read policy. Confirm the service role can select and insert. Keep browser writes disabled.
3. Copy the project URL and service role key into the server variables in `.env.local`. Never prefix these with VITE_.
4. Start the dev server, choose a nickname in Settings, finish a run and check the leaderboard. Scores and nicknames are public. Blank names appear as Pilot.

POST `/api/submit-score` accepts name, score, survivalMs, maxCombo, mode and dailyDate. Use the current UTC date for Daily and null for Endless. GET `/api/leaderboard?mode=daily&scope=today&score=500` returns the top 50 and the requested rank. Omit score to skip ranking. Use mode=endless and scope=alltime for the Endless tab. Ties share a rank.

The score ceiling uses integrated speed, maximum combo and reachable pickups. Plausibility checks cannot prove that a client played honestly. The ten-submissions-per-minute limit is in memory per IP per server instance. Use shared counters for a deployment-wide limit. Failed uploads are not queued.

## Build and verify

```sh
npm test
npm run build
npx playwright install chromium --only-shell
npm run smoke
npm run preview
```

The production build type-checks code, bundles into dist and generates a versioned service worker. It caches the app shell and hashed assets and excludes API requests. Close existing tabs to activate a new worker. Preview serves static assets only. Use the dev server or Vercel to exercise the API.

Vitest checks seeded courses, reachable gates, replay, validation and API behavior. The Chromium smoke test mocks leaderboard responses and checks gameplay, pause, replay, score PNG dimensions, retry and offline reload. Use `npm run assets` to regenerate the committed icons and social preview after changing the branding.

## Deploy on Vercel

1. Push the source and lockfile to a Git repository. Exclude local environment files, node_modules and dist.
2. Import the repository as a Vercel project. Choose Vite, Node.js 24, the repository root, `npm run build` and output directory `dist`. Keep the root api directory for serverless functions.
3. Set the three environment variables for Production. Use the final HTTPS origin for VITE_SITE_URL. Configure Preview separately if needed.
4. Deploy. Rebuild if the domain changes. Check the social image URL in the deployed HTML, submit a test run and verify both leaderboard tabs and rank.

## Launch checklist

- [ ] Measure 60 FPS on a budget Android device with Auto quality and debug enabled. Test cold load on 4G and recovery after backgrounding.
- [ ] Compare the same Daily course on two devices and check the UTC rollover.
- [ ] Test native share, clipboard fallback and saved PNG on Android and iOS.
- [ ] Validate the production URL with a social link debugger and confirm the 1200 × 630 preview.
- [ ] Verify live Supabase ranks, blocked direct writes, offline play and installed app updates.
- [ ] Record a 15-second gameplay clip with clip mode enabled.
