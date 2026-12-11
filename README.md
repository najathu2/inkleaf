# Inkleaf · reading tracker

A shared web app (installable PWA) for readers: a library (reading, want to read, finished, stopped), "I'm on page…" logging in two taps, a yearly goal with pace, reading streaks, the month and the year "in pixels", stats by month and genre, ratings, reviews and quotes, series, and reading challenges shared with up to 4 people.

Built from the Hometide codebase (React + Vite + Tailwind, Dexie offline-first, Supabase sync through `wedding_rows`). It shares the Vowday/Seatwell/Hometide Supabase project: everything uses product `inkleaf` (`access_codes.product`, `weddings.product`, `my_wedding(p)`, `create_wedding(p)`, `redeem_code(code)`), so an Inkleaf code never opens the other apps.

- `npm run dev` · `npm run build` · `npm run check` · `npm test`
- Deploy: Vercel project `inkleaf`, connected to this repo (every push to `main` deploys) → https://inkleaf-app.vercel.app
