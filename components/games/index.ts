import type { ComponentType } from "react";
import type { Category } from "@/lib/games";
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

// what the games without a board are played on
const PAPER = ["dots-and-boxes", "sim", "ultimate-tic-tac-toe", "sprouts", "hangman", "name-place-animal-thing", "word-chain", "sketch-it", "sketch-telephone"], TRAY = ["pig", "farkle", "generala", "liars-dice", "dominoes"];
export const sceneOf = (id: string, cat: Category) => (PAPER.includes(id) ? "paper" : TRAY.includes(id) ? "tray" : id === "sea-battle" ? "sea" : cat === "cards" ? "baize" : "poster");
