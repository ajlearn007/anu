# Anu — a private wellness companion (frontend-only MVP)

A mobile-first, installable PWA: cycle tracker, water, hair care, measurements, journal and sweet reminders.
**No server and no account.** All data lives in this phone's browser storage (localStorage).

MADE WITH LOVE, ANU ❤️

## Run it

```bash
npm install
npm run dev        # http://localhost:5173 (also reachable on your LAN)
npm test           # cycle-engine and reminder-rule tests
npm run build      # type-checks, then builds to dist/
npm run preview    # serve the production build locally
```

## Deploy (free, HTTPS required for PWA features)

Any static host works. Easiest: **Cloudflare Pages**, **Netlify** or **Vercel**.
Build command `npm run build`, output directory `dist`. Single-page-app fallback to `index.html`
is needed so `/cycle`, `/profile` etc. load directly (Netlify: add `public/_redirects` containing `/* /index.html 200`;
Vercel and Cloudflare Pages handle it automatically for Vite apps). Check each host's current free limits before choosing.

Share the resulting URL on WhatsApp. Because there is no login, **anyone with the URL gets their own empty copy of the app,
never her data** (data is stored per-device, not on the server).

## Install on iPhone

1. Open the URL in **Safari** (not inside WhatsApp's browser).
2. Tap Share, then **Add to Home Screen**.
3. Open Anu from the Home Screen. Notifications only work from there (iOS 16.4+).

## What works / what doesn't (honest limits)

| Area | Status |
|---|---|
| Cycle logging, edit, calendar, estimates with confidence | Works |
| Water, hair care, routines, measurements + chart, journal | Works |
| Tasks, recurrence, reschedule, "Little Things for Her" | Works |
| Export / restore backup, delete all | Works |
| Reminders while the app is open or just used | Works (checked every 30 s) |
| **Reminders when the app is fully closed** | **Not possible without a server** |
| Sync across devices | No (single device) |
| Login / PIN lock | No. Privacy relies on her phone passcode |
| Boyfriend sharing | Not built; data model has a task `owner` field ready |

Why closed-app reminders need a server: iOS can only wake a web app through Web Push, and Web Push needs a server
holding VAPID keys that sends the message at the right time. Browser timers stop when the app is closed, and
iOS doesn't support scheduled local notifications for web apps.

Data can be lost if she clears Safari website data, removes the app, or changes phone. Use **Profile → Export backup** regularly.
Safari may also evict storage of sites that aren't used for a long time; the app asks the browser for persistent storage, which helps but isn't a guarantee.

## Privacy notes

- Nothing is sent anywhere: no analytics, no third-party scripts, no remote fonts.
- Notifications say "A little reminder for you 💜" by default so nothing private shows on the lock screen.
- Cycle reminders stay generic even if details are turned on.
- Health disclaimer is on the Cycle and About screens; no day is ever called "safe".

## Upgrading to real push + sync later (not built yet)

Add a small backend that stores reminders and a Web Push subscription and runs a cron every minute.
Options to evaluate (verify current free-tier terms first):

- **Supabase** (Postgres, Auth, RLS, Edge Functions, `pg_cron`). Free projects pause after a week of inactivity, so Pro may be needed for dependable reminders.
- **Cloudflare** (Pages + Workers + D1 + Cron Triggers). No project pausing on its face, but web-push signing must be done with Web Crypto in a Worker.
- **Firebase** (Auth, Firestore, scheduled Cloud Functions). Scheduled functions may require a billing-enabled plan.

The state shape in `src/lib/store.ts` maps one-to-one onto tables, and `computeDue()` in `src/lib/notify.ts`
is the rule engine the server job would reuse.

## Project layout

```
src/lib/dates.ts     local-date helpers (no time-zone drift)
src/lib/cycle.ts     cycle engine (tested)
src/lib/store.ts     state, persistence, units
src/lib/notify.ts    permission, display, due-reminder rules (tested)
src/pages/           Home, Cycle, SelfCare, Reminders, Profile
src/components/ui.tsx  sheets, rings, charts, nav, toast
```

## Troubleshooting

- **No notification option on iPhone:** the app must be opened from the Home Screen, on iOS 16.4 or later.
- **Permission "blocked":** iOS Settings → Notifications → Anu.
- **Old version showing:** close and reopen the app; the service worker updates automatically.
- **Data gone:** restore from a backup file via Profile → Restore backup.
