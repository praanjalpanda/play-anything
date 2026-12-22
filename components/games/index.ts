import type { ComponentType } from "react";
import type { LookName } from "@/components/table/looks";
import DotsAndBoxes from "./DotsAndBoxes";
import { GameOfTheGoose, SnakesAndLadders } from "./track";
import Charades from "./Charades";
import Outsider from "./Outsider";
import Mafia from "./Mafia";
import { Fishbowl, ForbiddenWords, NeverHaveIEver, Werewolf, WhoAmI, WinkMurder, WouldYouRather, TwoTruths } from "./party";
import { Antakshari, Hangman, NamePlaceAnimalThing, Trivia, TwentyQuestions, WordChain } from "./words";
import { Sim, UltimateTicTacToe } from "./grids";
import { Congkak, Kalah, OAnQuan, Oware, Pallanguzhi, ToguzKorgool } from "./mancala";
import { Chaupar, ChowkaBhara, HoundsAndJackals, Ludo, Pachisi, RoyalGameOfUr, Senet, YutNori } from "./race";
import { Farkle, Generala, LiarsDice, Pig } from "./dice";
import Dominoes from "./dominoes";
import { Blackjack, Bluff, CrazyEights, GoFish, OldMaid, Speed, Spoons, War } from "./cards1";
import { GinRummy, Holdem, Rummy, TeenPatti } from "./cards2";
import { Ganjifa, Hearts, Spades, TwentyNine } from "./tricks";
import Backgammon from "./backgammon";
import SeaBattle from "./sea-battle";
import { SketchIt, SketchTelephone, Sprouts } from "./sketch";
import { CASTS } from "@/components/table/casts";

export const boards: Record<string, ComponentType> = {
  "dots-and-boxes": DotsAndBoxes,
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
  "ultimate-tic-tac-toe": UltimateTicTacToe,
  sim: Sim,
  kalah: Kalah,
  oware: Oware,
  pallanguzhi: Pallanguzhi,
  congkak: Congkak,
  "toguz-korgool": ToguzKorgool,
  "o-an-quan": OAnQuan,
  "game-of-the-goose": GameOfTheGoose,
  "yut-nori": YutNori,
  "hounds-and-jackals": HoundsAndJackals,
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
  backgammon: Backgammon,
  "sea-battle": SeaBattle,
  sprouts: Sprouts,
  "sketch-it": SketchIt,
  "sketch-telephone": SketchTelephone,
  spoons: Spoons,
};

// games drawn on a real table; the rest keep the plain layout
export const looks: Record<string, LookName> = {
  ...Object.fromEntries(CASTS.map(([id, look]) => [id, look])),
  "snakes-and-ladders": "jungle", "game-of-the-goose": "farm", ludo: "mela", pachisi: "mughal", chaupar: "rajput", "chowka-bhara": "mysore", senet: "nile", "royal-game-of-ur": "lapis", "yut-nori": "joseon", "hounds-and-jackals": "thebes",
  kalah: "walnut", oware: "ashanti", pallanguzhi: "chettinad", congkak: "melaka", "toguz-korgool": "steppe", "o-an-quan": "tet", backgammon: "tabla",
};
