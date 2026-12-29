# Treasure Kingdom — Slot Game Demo

A mobile-first 5x3 browser slot-game visual demo built with PixiJS 8 and Vite.

## Included

- 5 reels × 3 visible rows
- Responsive mobile portrait and desktop layout
- PixiJS-rendered symbol tiles
- Spin animation with staggered reel stops
- Demo paylines and Scatter-style celebration
- Virtual demo credits only
- Bet controls, auto-play toggle, sound toggle
- Big Win overlay
- No backend, payments, deposits, withdrawals, or cash-value prizes

## Requirements

- Node.js 20 or newer recommended
- npm

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Production build

```bash
npm run build
npm run preview
```

The production site is generated in `dist/`.

## Deploy

This is a static Vite site. Deploy the `dist/` folder to a static hosting provider such as Netlify, Vercel, Cloudflare Pages, or your own web server.

Typical build settings:

- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm install`

## Important scope and limitations

This is a playable visual demo using virtual credits. Its demo outcome generation runs in the browser and is not suitable for real-money gambling, cash prizes, or production wagering.

For a regulated production game, implement a separately audited server-side game outcome provider, secure session and wallet services, idempotent spin transactions, certified RNG and payout math, logging, player-protection controls, jurisdictional licensing, and independent compliance testing. Never use the demo client-side outcome logic for real-money play.

The current payline implementation is intentionally simplified for demonstration and is not a certified paytable or RTP model.
