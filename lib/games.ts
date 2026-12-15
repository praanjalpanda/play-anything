import type { SpriteName } from "@/lib/sprites";

export type GameInfo = {
  id: string;
  name: string;
  min: number;
  max: number;
  blurb: string;
  icon: SpriteName;
  color: string;
  color2: string;
  vibe: string;
  rules: string[];
};

export const games: GameInfo[] = [
  { id: "tic-tac-toe", name: "Tic-Tac-Toe", min: 2, max: 2, blurb: "Three in a row wins.", icon: "tic-tac-toe", color: "#FF3D8B", color2: "#A855F7", vibe: "Quick", rules: ["Players take turns placing X and O.", "Get three in a row, across, down or diagonal.", "A full board with no line is a draw."] },
  { id: "four-in-a-row", name: "Four in a Row", min: 2, max: 2, blurb: "Drop discs, line up four.", icon: "four-in-a-row", color: "#FF7518", color2: "#FFB900", vibe: "Brainy", rules: ["Click a column to drop your disc to the lowest free slot.", "Connect four in a row in any direction.", "Block your opponent's lines while building your own."] },
  { id: "dots-and-boxes", name: "Dots and Boxes", min: 2, max: 2, blurb: "Close a box, steal another turn.", icon: "dots-and-boxes", color: "#00CABA", color2: "#0476C6", vibe: "Brainy", rules: ["Take turns drawing one line between two dots.", "Close the fourth side of a box to claim it and move again.", "Most boxes when the grid is full wins."] },
  { id: "flip", name: "Flip", min: 2, max: 2, blurb: "Trap discs to flip them to your color.", icon: "flip", color: "#2EE59D", color2: "#0E9F6E", vibe: "Strategy", rules: ["Place a disc so it traps a line of the other colour.", "Every trapped disc flips to your colour.", "No legal move? You pass. Most discs at the end wins."] },
  { id: "snakes-and-ladders", name: "Snakes and Ladders", min: 2, max: 4, blurb: "Pure luck race to 100.", icon: "snakes-and-ladders", color: "#A3E635", color2: "#16A34A", vibe: "Luck", rules: ["Roll the die and move that many squares.", "Ladders climb, snakes slide you down.", "You need the exact roll to land on 100."] },
  { id: "charades", name: "Charades", min: 4, max: 20, blurb: "Two teams, act it out, beat the clock.", icon: "charades", color: "#D063FF", color2: "#7F00FF", vibe: "Chaos", rules: ["Split into Team A and Team B.", "One actor mimes the word, no talking or pointing at objects.", "Each correct guess in 60 seconds scores a point."] },
  { id: "outsider", name: "Outsider", min: 3, max: 12, blurb: "Everyone knows the place except one.", icon: "outsider", color: "#4BD7FF", color2: "#2F6BFF", vibe: "Bluff", rules: ["Everyone but one player sees the same secret place.", "Ask each other questions to find who doesn't know it.", "Catch the outsider before they work out the place."] },
  { id: "mafia", name: "Mafia", min: 5, max: 20, blurb: "Hidden roles. Find the mafia before it's too late.", icon: "mafia", color: "#FE366C", color2: "#CF0000", vibe: "Bluff", rules: ["A moderator runs the game and doesn't play.", "Mafia kill at night, the town votes someone out by day.", "Town wins when the mafia is gone, mafia wins at parity."] },
];

export const playersLabel = (g: GameInfo) => (g.min === g.max ? `${g.min}` : `${g.min}–${g.max}`);

