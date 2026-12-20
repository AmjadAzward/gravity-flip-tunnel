<div align="center">

<a href="https://gravity-flip-tunnel.vercel.app/"><img src="docs/assets/banner.svg" alt="Gravity Flip Tunnel" width="100%" /></a>

[**Play now**](https://gravity-flip-tunnel.vercel.app/) · [How to play](#how-to-play) · [Accounts](#accounts-and-cloud-saves) · [Unlocks](#unlocks-and-badges) · [Settings](#settings) · [Leaderboard](#leaderboard) · [Local setup](#local-setup) · [Deployment](#deployment)

![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-WebGL_2-6841DA?style=for-the-badge&logo=threedotjs&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-AD3CCE?style=for-the-badge&logo=vite&logoColor=white)
![Neon](https://img.shields.io/badge/Neon-Postgres-087F66?style=for-the-badge&logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-Live-11122E?style=for-the-badge&logo=vercel&logoColor=white)

</div>

# Gravity Flip Tunnel

One tap sends your orb from floor to ceiling. Dodge red gates, collect gold orbs and keep your combo alive as the tunnel speeds up. Play in a browser on your phone or computer without an account.

| Mode        | Course                                               | Best score               |
| ----------- | ---------------------------------------------------- | ------------------------ |
| **Daily**   | Everyone gets the same tunnel until midnight UTC.    | Resets each day          |
| **Endless** | Each retry shuffles the gates.                       | Persists across runs     |
| **Sprint**  | Race a fixed 30-second course against your best run. | Personal ghost and score |

## How to play

- **Flip** with a tap, click or Space. Switching tabs pauses the run.
- **Score** 50 points per orb. Pickups and close calls increase your survival multiplier up to ×5. After 2.5 seconds without either, it returns to ×1.
- **Charge a shield** with five charges. An orb gives one and a close call gives two. A shield absorbs one hit and resets your combo.
- **Watch the replay** or tap to skip. Retry immediately, share your score or save a 1200 × 630 PNG.

## Fever and power-ups

Collect ten consecutive orbs for six seconds of **Fever**, a rainbow trail, an extra melody and 25 bonus XP. Orange gates extend inward. Follow the orb to the clear side.

| Orb    | Effect                                             |
| ------ | -------------------------------------------------- |
| Cyan   | Magnet collects across the safe half for 4 seconds |
| Pink   | Double XP from time and orbs for 4 seconds         |
| Mint   | Phase through gates for 2.5 seconds                |
| Purple | Slow motion for 4 seconds outside Sprint           |

Power-ups start on the fourth gate and appear every five gates after that. Each replaces the previous one. Sprint skips slow motion so your ghost stays in sync.

## Sprint challenges

[Try a 1,000-point challenge](https://gravity-flip-tunnel.vercel.app/?sprint=999). Every Sprint lasts 30 seconds. An unshielded hit breaks the gate, resets your combo and costs up to 100 points. The pink ring follows your best recorded run. Toggle it with **Ghost** before you play.

Bronze starts at 1,000 points, Silver at 2,500 and Gold at 4,000. Use **Share** after a Sprint to send a link that sets your score as the target. Only the target travels with the link. Sprint scores are separate from global rankings.

## Unlocks and badges

Open **Missions** for three goals that refresh at midnight UTC. All modes count. Earn 5 XP per finished run, 1 per full second, 3 per orb, 25 per Fever and 40 per completed mission.

Equip a ball in **Missions → Balls** and a particle trail in **Settings → Style**. Unlocks use total XP, so equipping an item costs nothing.

| Level | Total XP | Ball    | Trail   |
| ----- | -------- | ------- | ------- |
| 1     | 0        | Ice     | Classic |
| 2     | 50       | Bolt    | Ember   |
| 3     | 200      | Nova    | Helix   |
| 4     | 450      | Prism   | —       |
| 5     | 800      | Heart   | Prism   |
| 6     | 1,250    | Crown   | —       |
| 8     | 2,450    | Eclipse | —       |

Five more balls unlock between levels. Earn **Rose** at 100 XP, **Solar** at 300, **Violet** at 650, **Lime** at 1,100 and **Ember** at 1,800.

**Missions → Profile** shows your total runs, points, orbs, Fever activations, shield saves and power-ups, plus your best combo and longest run.

| Badge     | How to earn it                |
| --------- | ----------------------------- |
| Launch    | Finish a run                  |
| Surge     | Reach a ×5 combo              |
| Rescue    | Absorb a hit with a shield    |
| Ignition  | Trigger Fever                 |
| Collector | Collect 100 orbs across runs  |
| Endurance | Survive 60 seconds in one run |

## Accounts and cloud saves

Play immediately as a guest. Open the **player icon** beside Settings to create a passkey or sign back in. Your first cloud save includes your guest progress. Keep access to the passkey in your password manager so you can sign in on another device.

| Feature              | How it works                                                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cloud save           | Syncs XP, mission progress, profile stats, cosmetics, best scores and your best Sprint ghost.                                                     |
| Daily reward         | Claim 20 XP once per UTC day under **My pilot**.                                                                                                  |
| Friends              | Exchange 12-character codes to follow a rival, compare linked Endless scores and race their Sprint target. Each player adds the other separately. |
| Import guest records | Keeps the higher XP, stats and best scores when you already have an account.                                                                      |
| Sign out             | Returns to this browser's separate guest save.                                                                                                    |

Guest progress lives in this browser. Clearing site data deletes guest records and unsynced changes. If you play offline, reconnect and check **My pilot → Sync progress** before switching devices. Friends with your code can see your pilot name, avatar, level and scores.

## Settings

Open the gear during a run to pause and adjust your settings.

- **Gameplay** lets you edit your pilot name, set graphics to Auto, High, Medium or Low, adjust music volume and reduce effects.
- **Style** lets you choose **Neon**, **Magma**, **Abyss** or **Orbit** and equip a trail. Low graphics and reduced effects hide trails.
- **Audio** starts when you press Play. The 128 BPM synth track adds layers as your combo rises. Set Music to zero to keep sound effects, or use the speaker button to mute everything.

[Clip mode](https://gravity-flip-tunnel.vercel.app/?clip=1) hides the HUD and steadies the camera. [FPS mode](https://gravity-flip-tunnel.vercel.app/?debug=1) shows frame rate and graphics quality.

## Local setup

Use Node.js 24 or later, npm and a WebGL 2 browser.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Open the address Vite prints. Local scores, preferences and gameplay work without a database. Run `npm run build` before previewing or running the browser tests.

| Command                                        | Purpose                                                                             |
| ---------------------------------------------- | ----------------------------------------------------------------------------------- |
| `npm test`                                     | Check gameplay, Fever, power-ups, profile stats, weekly resets and score validation |
| `npm run build`                                | Type-check, bundle and generate the offline cache                                   |
| `npm run preview`                              | Serve the static production build                                                   |
| `npx playwright install chromium --only-shell` | Install the browser for smoke tests                                                 |
| `npm run smoke`                                | Test the built game, retry, score image and offline reload with mocked rankings     |
| `npm run mobile`                               | Test touch controls, settings, profile layout and rotation on phones and tablets    |

## Leaderboard

A check mark identifies a score submitted from a signed-in account. Scores are checked for plausibility. The server does not replay runs. Each global board shows the top 50 runs. Tied scores share a rank. Your pilot name and score are public.

| Board    | Mode    | Reset               |
| -------- | ------- | ------------------- |
| Daily    | Daily   | Midnight UTC        |
| Weekly   | Endless | Monday at 00:00 UTC |
| All-time | Endless | Never               |

If the server is unavailable, the board shows up to ten runs saved in this browser for the selected period. Offline scores stay local.

### Database setup

The live game uses Neon Postgres. For accounts, run [accounts.sql](supabase/accounts.sql) after [schema.sql](supabase/schema.sql) and configure `DATABASE_URL`. Use the same HTTPS origin for `VITE_SITE_URL` and your live game. For local passkey testing use localhost. The Supabase-only configuration supports guest rankings.

Choose **Google or email** in the player profile to use Clerk. The Vercel-hosted game currently uses a Clerk development instance. For production, connect an owned domain and configure production keys using the [Clerk Vercel guide](https://clerk.com/docs/guides/development/deployment/vercel). Enable Google in your Clerk application, configure the game origin, and set `VITE_CLERK_PUBLISHABLE_KEY` and the server-only `CLERK_SECRET_KEY` before building. Passkeys and Clerk identities have separate saves.

For your own deployment, create a Neon or Supabase database and run [schema.sql](supabase/schema.sql) once in its SQL editor. Use `DATABASE_URL` for Neon or both Supabase variables for Supabase. Row level security allows public reads. The [server functions](api/) validate submissions and write scores. Nicknames and scores are public.

| Variable                    | Where to set it                                                 |
| --------------------------- | --------------------------------------------------------------- |
| `VITE_SITE_URL`             | Public HTTPS origin for sharing and link previews               |
| `DATABASE_URL`              | Server only, Neon connection string from the Vercel integration |
| `SUPABASE_URL`              | Server only, the Supabase project URL                           |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only, the service role key                               |

Set these in `.env.local` for development and in Vercel for production. Keep credentials out of Git and never give them a `VITE_` prefix. Restart Vite or redeploy after changing variables. Without database credentials, the game displays an offline notice for global rankings.

## Deployment

Import the repository into Vercel using the Vite preset. Build with `npm run build` and serve `dist`. This repository deploys from `main`. Set the production variables above, then verify the live game, browser icon and social preview.
