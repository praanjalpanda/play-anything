# Play Anything

Party and board games you play on one device. Open the site, pick a game, play. Group games use pass-and-play: each player takes the phone to see their secret card.

## Games

There are 147 games. The number in brackets is how many people can play.

**Strategy (26)**

Dots and Boxes (2), Flip (2), Pong Hau K'i (2), Hex (2), Sim (2), Go (2), Ugolki (2), Halma (2), Sea Battle (2), Sprouts (2), Seega (2), Hasami Shogi (2), Mak-yek (2), Ludus Latrunculorum (2), Mū Tōrere (2), Four Field Kono (2), Five Field Kono (2), Chinese Checkers (2), Nim (2), Peg Solitaire (1), Atari Go (2), Lines of Action (2), Clobber (2), Game of the Amazons (2), Domineering (2), Chomp (2)

**Rows and mills (16)**

Tic-Tac-Toe (2), Four in a Row (2), Nine Men's Morris (2), Morabaraba (2), Achi (2), Tapatan (2), Dara (2), Gomoku (2), Ultimate Tic-Tac-Toe (2), Six Men's Morris (2), Twelve Men's Morris (2), Shax (2), Nine Holes (2), Tant Fant (2), Picaria (2), Connect6 (2)

**Chess family (11)**

Chess (2), Shatranj (2), Chaturanga (2), Makruk (2), Los Alamos Chess (2), Xiangqi (2), Shogi (2), Minishogi (2), Antichess (2), Breakthrough (2), Hexapawn (2)

**Draughts (21)**

Checkers (2), Alquerque (2), Fanorona (2), International Draughts (2), Brazilian Draughts (2), Canadian Draughts (2), Russian Draughts (2), Italian Draughts (2), Turkish Draughts (2), Konane (2), Surakarta (2), Sixteen Soldiers (2), Lau Kata Kati (2), Felli (2), Peralikatuma (2), Kharbaga (2), Zamma (2), Pretwa (2), Gol Ekuish (2), Choko (2), Yoté (2)

**Hunts and sieges (16)**

Tablut (2), Bagh Chal (2), Aadu Puli Attam (2), Fox and Geese (2), Asalto (2), Hare and Hounds (2), Adugo (2), Coyote and Chickens (2), Catch the Hare (2), Wolf and Sheep (2), Kaooa (2), Hnefatafl (2), Tawlbwrdd (2), Brandub (2), Ard Ri (2), Three Musketeers (2)

**Mancala (6)**

Kalah (2), Oware (2), Pallanguzhi (2), Congkak (2), Toguz Korgool (2), Ô Ăn Quan (2)

**Race and dice (16)**

Snakes and Ladders (2–4), Ludo (2–4), Pachisi (2–4), Chaupar (2–4), Chowka Bhara (2–4), Senet (2), Royal Game of Ur (2), Pig (2–6), Farkle (2–6), Generala (1–4), Liar's Dice (2–6), Dominoes (2), Backgammon (2), Game of the Goose (2–4), Yut Nori (2–4), Hounds and Jackals (2)

**Cards (16)**

Teen Patti (3–6), Texas Hold'em (2–6), Blackjack (1–5), War (2), Crazy Eights (2–5), Go Fish (2–5), Old Maid (2–6), Bluff (3–6), Speed (2), Rummy (2–4), Gin Rummy (2), Hearts (4), Spades (4), 29 (4), Ganjifa (4), Spoons (3–6)

**Party (12)**

Charades (4–20), Outsider (3–12), Mafia (5–20), Would You Rather (2–20), Never Have I Ever (3–20), Two Truths and a Lie (3–20), Who Am I (3–20), Fishbowl (4–20), Werewolf (6–20), Wink Murder (5–20), Sketch It (4–20), Sketch Telephone (3–8)

**Words (7)**

Twenty Questions (2–12), Forbidden Words (4–20), Name Place Animal Thing (2–20), Antakshari (4–20), Word Chain (2–10), Hangman (2), Trivia Night (1–8)

Most of these are traditional or folk games. The rest are published abstract games by modern designers, such as Hex, Amazons and Lines of Action, credited on their own pages. Rule text and art are written and drawn for this project.

Some rules are simpler than the full versions:

- Texas Hold'em has no side pots.
- Gin Rummy has no laying off after a knock.
- Hearts has no card passing.
- Spades has no nil bids or bag penalties.
- 29 has one bid per player.
- Go is 9×9 only.
- Chinese Checkers is for two players.
- Pachisi and Chaupar pieces come home on any throw that reaches the centre, not only the exact one.
- In Yut Nori you move each throw before making the next.
- In Congkak players take turns from the start instead of opening together.
- In Shax a player who is blocked in loses.
- The rules of Hounds and Jackals are lost, so that one is a reconstruction. Senet and the Royal Game of Ur are partly reconstructed too.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Install as an app

The site ships a web app manifest, so it can be installed like an app. On Android Chrome: menu → **Add to Home screen**. On iOS Safari: Share → **Add to Home Screen**. On desktop Chrome/Edge: the install icon in the address bar.

## Android app

`npm run apk` builds `dist/play-anything.apk`, which holds the whole site and works offline. It needs a JDK (17 or newer) and `ANDROID_HOME` with `platforms/android-35` and `build-tools/35.0.0`.

It signs with your local debug key unless you set `APK_KEYSTORE` and `APK_KEYSTORE_PASS`. Keep using the same key, or phones will refuse the update.

## Adding a game

For a two-player board game:

1. Write its rules in one of the engines in `lib/table/` (`jumpers`, `trap`, `war`, `place` or `modern`).
2. Pick a table and pieces for it in `components/table/casts.ts`.
3. Add its entry to `lib/world.ts`.

For anything else, add a component in `components/games/`, map its id in `components/games/index.ts` and add its entry to `lib/games.ts`.

Every game also needs a few lines in `lib/history.ts`. The ⓘ button on its page shows them with the rules.

The pictures on the home page are renders of each board, saved as `public/boards/<id>.webp`.

Built with Next.js, three.js and GSAP.
