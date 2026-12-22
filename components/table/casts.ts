import type { Cast } from "./Figure";
import type { LookName } from "./looks";

const disc: Cast = { style: "disc" }, stone: Cast = { style: "stone" }, men: Cast = { style: "men" }, shield: Cast = { style: "shield" };
const beasts = (as: Record<string, string>): Cast => ({ style: "disc", as });

// id, look, how its pieces are drawn, and what to call them out loud
export const CASTS: [string, LookName, Cast, Record<string, string>?][] = [
  ["bagh-chal", "nepal", beasts({ T: "tiger", G: "goat" }), { T: "tiger", G: "goat" }],
  ["aadu-puli-attam", "tamil", beasts({ T: "tiger", G: "goat" }), { T: "tiger", G: "goat" }],
  ["fox-and-geese", "tavern", beasts({ F: "fox", G: "goose" }), { F: "fox", G: "goose" }],
  ["asalto", "regiment", beasts({ O: "officer", S: "rebel" }), { O: "officer", S: "rebel" }],
  ["hare-and-hounds", "paris", beasts({ D: "hound", R: "hare" }), { D: "hound", R: "hare" }],
  ["adugo", "amazon", beasts({ J: "jaguar", D: "hound" }), { J: "jaguar", D: "dog" }],
  ["coyote", "prairie", beasts({ W: "coyote", C: "chicken" }), { W: "coyote", C: "chicken" }],
  ["catch-the-hare", "paris", beasts({ R: "hare", P: "hunter" }), { R: "hare", P: "hunter" }],
  ["wolf-and-sheep", "tavern", beasts({ W: "wolf", S: "sheep" }), { W: "wolf", S: "sheep" }],
  ["kaooa", "bengal", beasts({ V: "vulture", C: "crow" }), { V: "vulture", C: "crow" }],
  ["international-draughts", "dutch", disc], ["brazilian-draughts", "brazil", disc], ["canadian-draughts", "canada", disc],
  ["russian-draughts", "russia", disc], ["italian-draughts", "italy", disc], ["turkish-draughts", "ottoman", disc],
  ["konane", "hawaii", stone], ["surakarta", "java", stone],
  ["sixteen-soldiers", "bengal", stone], ["lau-kata-kati", "bengal", stone], ["felli", "maghreb", stone], ["peralikatuma", "ceylon", stone],
  ["kharbaga", "maghreb", disc], ["zamma", "sahel", disc], ["pretwa", "tamil", stone], ["gol-ekuish", "gupta", stone],
  ["choko", "sahel", { style: "stick" }], ["yote", "sahel", { style: "shell" }],
  ["hnefatafl", "norse", shield], ["tawlbwrdd", "norse", shield], ["brandub", "norse", shield], ["ard-ri", "norse", shield],
  ["seega", "egypt", stone], ["hasami-shogi", "japan", stone], ["mak-yek", "siam", disc], ["ludus-latrunculorum", "rome", stone],
  ["shatranj", "persia", men], ["chaturanga", "gupta", men], ["makruk", "siam", men], ["los-alamos-chess", "lab", men],
  ["xiangqi", "china", { style: "xiangqi" }], ["shogi", "japan", { style: "shogi" }], ["minishogi", "japan", { style: "shogi" }],
];
