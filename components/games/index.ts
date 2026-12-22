import type { ComponentType } from "react";
import type { LookName } from "@/components/table/looks";
import TicTacToe from "./TicTacToe";
import FourInARow from "./FourInARow";
import DotsAndBoxes from "./DotsAndBoxes";
import Flip from "./Flip";
import SnakesAndLadders from "./SnakesAndLadders";
import Charades from "./Charades";
import Outsider from "./Outsider";
import Mafia from "./Mafia";
import { Fishbowl, ForbiddenWords, NeverHaveIEver, Werewolf, WhoAmI, WinkMurder, WouldYouRather, TwoTruths } from "./party";
import { Antakshari, Hangman, NamePlaceAnimalThing, Trivia, TwentyQuestions, WordChain } from "./words";
import { Achi, Dara, Morabaraba, NineMensMorris, PongHauKi, Tapatan } from "./mill";
import { Gomoku, Hex, Sim, UltimateTicTacToe } from "./grids";
import { Kalah, Oware, Pallanguzhi } from "./mancala";
import { Chaupar, ChowkaBhara, Ludo, Pachisi, RoyalGameOfUr, Senet } from "./race";
import { Farkle, Generala, LiarsDice, Pig } from "./dice";
import Dominoes from "./dominoes";
import { Blackjack, Bluff, CrazyEights, GoFish, OldMaid, Speed, Spoons, War } from "./cards1";
import { GinRummy, Holdem, Rummy, TeenPatti } from "./cards2";
import { Ganjifa, Hearts, Spades, TwentyNine } from "./tricks";
import { Checkers, Halma, Tablut, Ugolki } from "./boards";
import { Alquerque, Fanorona } from "./lines";
import Chess from "./chess";
import Go from "./go";
import Backgammon from "./backgammon";
import SeaBattle from "./sea-battle";
import { SketchIt, SketchTelephone, Sprouts } from "./sketch";
import { CASTS } from "@/components/table/casts";

export const boards: Record<string, ComponentType> = {
  "tic-tac-toe": TicTacToe,
  "four-in-a-row": FourInARow,
  "dots-and-boxes": DotsAndBoxes,
  flip: Flip,
  "snakes-and-ladders": SnakesAndLadders,
  charades: Charades,
  outsider: Outsider,
  mafia: Mafia,
  "would-you-rather": WouldYouRather,
  "never-have-i-ever": NeverHaveIEver,
  "two-truths-and-a-lie": TwoTruths,
  "twenty-questions": TwentyQuestions,
  "who-am-i": WhoAmI,
  fishbowl: Fishbowl,
  "forbidden-words": ForbiddenWords,
  "name-place-animal-thing": NamePlaceAnimalThing,
  antakshari: Antakshari,
  "word-chain": WordChain,
  hangman: Hangman,
  trivia: Trivia,
  werewolf: Werewolf,
  "wink-murder": WinkMurder,
  "nine-mens-morris": NineMensMorris,
  morabaraba: Morabaraba,
  achi: Achi,
  tapatan: Tapatan,
  dara: Dara,
  "pong-hau-ki": PongHauKi,
  gomoku: Gomoku,
  "ultimate-tic-tac-toe": UltimateTicTacToe,
  hex: Hex,
  sim: Sim,
  kalah: Kalah,
  oware: Oware,
  pallanguzhi: Pallanguzhi,
  ludo: Ludo,
  pachisi: Pachisi,
  chaupar: Chaupar,
  "chowka-bhara": ChowkaBhara,
  senet: Senet,
  "royal-game-of-ur": RoyalGameOfUr,
  pig: Pig,
  farkle: Farkle,
  generala: Generala,
  "liars-dice": LiarsDice,
  dominoes: Dominoes,
  "teen-patti": TeenPatti,
  "texas-holdem": Holdem,
  blackjack: Blackjack,
  war: War,
  "crazy-eights": CrazyEights,
  "go-fish": GoFish,
  "old-maid": OldMaid,
  bluff: Bluff,
  speed: Speed,
  rummy: Rummy,
  "gin-rummy": GinRummy,
  hearts: Hearts,
  spades: Spades,
  "twenty-nine": TwentyNine,
  ganjifa: Ganjifa,
  checkers: Checkers,
  chess: Chess,
  go: Go,
  alquerque: Alquerque,
  fanorona: Fanorona,
  ugolki: Ugolki,
  halma: Halma,
  tablut: Tablut,
  backgammon: Backgammon,
  "sea-battle": SeaBattle,
  sprouts: Sprouts,
  "sketch-it": SketchIt,
  "sketch-telephone": SketchTelephone,
  spoons: Spoons,
};

// games drawn on a real table; the rest keep the plain layout
export const looks: Record<string, LookName> = Object.fromEntries(CASTS.map(([id, look]) => [id, look]));
