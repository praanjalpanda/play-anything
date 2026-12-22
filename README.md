# Play Anything

Party and board games you play on one device. Open the site, pick a game, play. Group games use pass-and-play: each player takes the phone to see their secret card.

## Games

There are 75 games. The number in brackets is how many people can play.

**Strategy (27)**

Tic-Tac-Toe (2), Four in a Row (2), Dots and Boxes (2), Flip (2), Nine Men's Morris (2), Morabaraba (2), Achi (2), Tapatan (2), Dara (2), Pong Hau K'i (2), Gomoku (2), Ultimate Tic-Tac-Toe (2), Hex (2), Sim (2), Kalah (2), Oware (2), Pallanguzhi (2), Checkers (2), Chess (2), Go (2), Alquerque (2), Fanorona (2), Ugolki (2), Halma (2), Tablut (2), Sea Battle (2), Sprouts (2)

**Race and dice (13)**

Snakes and Ladders (2–4), Ludo (2–4), Pachisi (2–4), Chaupar (2–4), Chowka Bhara (2–4), Senet (2), Royal Game of Ur (2), Pig (2–6), Farkle (2–6), Generala (1–4), Liar's Dice (2–6), Dominoes (2), Backgammon (2)

**Cards (16)**

Teen Patti (3–6), Texas Hold'em (2–6), Blackjack (1–5), War (2), Crazy Eights (2–5), Go Fish (2–5), Old Maid (2–6), Bluff (3–6), Speed (2), Rummy (2–4), Gin Rummy (2), Hearts (4), Spades (4), 29 (4), Ganjifa (4), Spoons (3–6)

**Party (12)**

Charades (4–20), Outsider (3–12), Mafia (5–20), Would You Rather (2–20), Never Have I Ever (3–20), Two Truths and a Lie (3–20), Who Am I (3–20), Fishbowl (4–20), Werewolf (6–20), Wink Murder (5–20), Sketch It (4–20), Sketch Telephone (3–8)

**Words (7)**

Twenty Questions (2–12), Forbidden Words (4–20), Name Place Animal Thing (2–20), Antakshari (4–20), Word Chain (2–10), Hangman (2), Trivia Night (1–8)

All of these are traditional or folk games, or original takes on common mechanics. No brand names, art or rule text from commercial games is used.

Some rules are simpler than the full versions:

- Texas Hold'em has no side pots.
- Gin Rummy has no laying off after a knock.
- Hearts has no card passing.
- Spades has no nil bids or bag penalties.
- 29 has one bid per player.
- Chess pawns always promote to a queen.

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
3. Map its id to the component in `components/games/index.ts`.

Built with Next.js.
