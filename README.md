# Play Anything

Party and board games you play on one device. Open the site, pick a game, play. Group games use pass-and-play: each player takes the phone to see their secret card.

## Games

| Game | Players |
| --- | --- |
| Tic-Tac-Toe | 2 |
| Four in a Row | 2 |
| Dots and Boxes | 2 |
| Flip (disc-flipping strategy) | 2 |
| Snakes and Ladders | 2–4 |
| Outsider (find who doesn't know the place) | 3–12 |
| Charades (two teams, timed rounds) | 4–20 |
| Mafia (hidden roles, with a moderator script) | 5–20 |

All of these are traditional or folk games, or original takes on common mechanics. No brand names, art or rule text from commercial games is used.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Install as an app

The site ships a web app manifest, so it can be installed like an app. On Android Chrome: menu → **Add to Home screen**. On iOS Safari: Share → **Add to Home Screen**. On desktop Chrome/Edge: the install icon in the address bar.

## Adding a game

1. Add a component in `components/games/`.
2. Add its entry to `lib/games.ts`.
3. Map its id to the component in `app/play/[id]/page.tsx`.

Built with Next.js.
