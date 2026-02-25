# Proof of Vibe · Pro

A premium, zero-cost single-page app that analyzes **public GitHub repos** and returns a **Vibe Score (0–100)** + badges + a witty technical commentary.

## What makes this better
- **Real scoring signals** from GitHub repo **file tree** (not just README keywords)
- **Rate-limit friendly**: in-memory cache + client localStorage cache
- **Shareable OG image** (Vercel OG / `next/og`) generated **server-side** from `?repo=owner/repo`
- Premium neon terminal UI (Next.js + Tailwind + Framer Motion)

## Run locally
```bash
npm install
npm run dev
```

Open: http://localhost:3000

## Use
- Paste `owner/repo` or a GitHub URL
- Or open directly:
  - `http://localhost:3000/?repo=vercel/next.js`

## Share / OG image
- OG image route:
  - `/api/og?repo=owner/repo`

When deployed on Vercel, metadata uses `VERCEL_URL` automatically.

## Notes
- Unauthenticated GitHub API is rate-limited; the app handles 429 errors gracefully.
- No API keys required.
