<div align="center">

<a href="https://gravity-flip-tunnel.vercel.app/"><img src="docs/assets/banner.svg" alt="Gravity Flip Tunnel" width="100%" /></a>

[**Play now**](https://gravity-flip-tunnel.vercel.app/) · [How to play](#how-to-play) · [Local setup](#local-setup) · [Leaderboard](#leaderboard) · [Deployment](#deployment)

![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-WebGL_2-6841DA?style=for-the-badge&logo=threedotjs&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-AD3CCE?style=for-the-badge&logo=vite&logoColor=white)
![Neon](https://img.shields.io/badge/Neon-Postgres-087F66?style=for-the-badge&logo=postgresql&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-Live-11122E?style=for-the-badge&logo=vercel&logoColor=white)

</div>

# Gravity Flip Tunnel

One tap sends your orb from floor to ceiling. Dodge red gates, collect gold orbs and keep your combo alive as the tunnel speeds up. Play in a browser on your phone or computer without an account.

| Mode        | Course                                               | Best score            |
| ----------- | ---------------------------------------------------- | --------------------- |
| **Daily**   | Everyone gets the same tunnel until midnight UTC.    | Resets each day       |
| **Endless** | Each retry shuffles the gates.                       | Persists across runs  |
| **Sprint**  | Race a fixed 30-second course against your best run. | Local ghost and score |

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

A new power-up replaces the previous one. **Settings → Style** has four tunnel palettes and trails that unlock at levels 1, 2, 3 and 5. Low graphics and reduced effects hide particles. **Missions → Profile** tracks lifetime stats and six badges on this device from the first run after this update.

## Sprint challenges

[Try a 1,000-point challenge](https://gravity-flip-tunnel.vercel.app/?sprint=999). Every Sprint lasts 30 seconds. An unshielded hit breaks the gate, resets your combo and costs up to 100 points. The pink ring follows your best recorded run. Toggle it with **Ghost** before you play.

Bronze starts at 1,000 points, Silver at 2,500 and Gold at 4,000. Use **Share** after a Sprint to send a link that sets your score as the target. Only the target travels with the link. Your ghost stays on your device. Sprint scores are separate from global rankings.

## Levels, missions and balls

Open **Missions** to see three goals that rotate at midnight UTC. All modes count. Earn 5 XP per completed run, 1 per second survived, 3 per orb and 40 per completed mission. Tap the XP row on the results card or open **Missions → Balls** to equip a ball. Levels use lifetime XP and never reset with the Daily course. Your XP and collection stay in this browser and do not affect rankings.

| Level | XP    | Ball    |
| ----- | ----- | ------- |
| 2     | 50    | Bolt    |
| 3     | 200   | Nova    |
| 4     | 450   | Prism   |
| 5     | 800   | Heart   |
| 6     | 1,250 | Crown   |
| 8     | 2,450 | Eclipse |

The six original colors are still available at their original XP thresholds. Levels continue after the last unlock.

## Soundtrack

Press Play to start the original 128 BPM synth loop. Higher combos add echoes, extra percussion and a second melody. Adjust **Settings → Music** independently of game sounds, or use the speaker button to mute everything.

[Clip mode](https://gravity-flip-tunnel.vercel.app/?clip=1) hides the HUD and steadies the camera. [FPS mode](https://gravity-flip-tunnel.vercel.app/?debug=1) shows performance and quality level. Settings include nickname, graphics quality and reduced effects.

## Local setup

Use Node.js 24 or later, npm and a WebGL 2 browser.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Open the address Vite prints. Local scores, preferences and gameplay work without a database.

| Command                                        | Purpose                                                                             |
| ---------------------------------------------- | ----------------------------------------------------------------------------------- |
| `npm test`                                     | Check Daily courses, gate layouts, shields, replay and score validation             |
| `npm run build`                                | Type-check, bundle and generate the offline cache                                   |
| `npm run preview`                              | Serve the static production build                                                   |
| `npx playwright install chromium --only-shell` | Install the browser for smoke tests                                                 |
| `npm run smoke`                                | Test the built game, retry, score image and offline reload with mocked rankings     |
| `npm run mobile`                               | Test touch controls, viewport sizing and rotation across ten phone and tablet sizes |

## Leaderboard

Production uses Neon Postgres. Daily shows the top 50 runs for the current UTC day. Endless shows the top 50 for the week starting Monday at 00:00 UTC and across all time. Tied scores share a rank. Set a nickname in Settings before playing. If the server is unavailable, the board shows up to ten local runs per mode and Daily date. Local runs are not uploaded retroactively.

For your own deployment, create a Neon or Supabase database and run [schema.sql](supabase/schema.sql) once in its SQL editor. Use DATABASE_URL for Neon or both Supabase variables for Supabase. Row level security allows public reads. The [server functions](api/) validate submissions and write scores. Nicknames and scores are public.

| Variable                    | Where to set it                                                 |
| --------------------------- | --------------------------------------------------------------- |
| `VITE_SITE_URL`             | Public HTTPS origin for sharing and link previews               |
| `DATABASE_URL`              | Server only, Neon connection string from the Vercel integration |
| `SUPABASE_URL`              | Server only, the Supabase project URL                           |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only, the service role key                               |

Set these in `.env.local` for development and in Vercel for production. Keep credentials out of Git and never give it a `VITE_` prefix. Restart Vite or redeploy after changing variables. Without database credentials, the game displays an offline notice for global rankings.

## Deployment

Import the repository into Vercel using the Vite preset. Build with `npm run build` and serve `dist`. This repository deploys from `main`. Set the production variables above, then verify the live game, browser icon and social preview.

Before release, compare the Daily course on two devices, check FPS on a budget Android phone, test sharing on Android and iOS, verify the preview in a link debugger and record a 15-second clip.
