import type { SpriteName } from "@/lib/sprites";

export type GameInfo = {
  id: string;
  name: string;
  min: number;
  max: number;
  blurb: string;
  icon: SpriteName;
  color: string;
  vibe: string;
};

export const games: GameInfo[] = [
  { id: "tic-tac-toe", name: "Tic-Tac-Toe", min: 2, max: 2, blurb: "Three in a row wins.", icon: "tic-tac-toe", color: "#ff3d8b", vibe: "Quick" },
  { id: "four-in-a-row", name: "Four in a Row", min: 2, max: 2, blurb: "Drop discs, line up four.", icon: "four-in-a-row", color: "#ff8a00", vibe: "Brainy" },
  { id: "dots-and-boxes", name: "Dots and Boxes", min: 2, max: 2, blurb: "Close a box, steal another turn.", icon: "dots-and-boxes", color: "#22d3ee", vibe: "Brainy" },
  { id: "flip", name: "Flip", min: 2, max: 2, blurb: "Trap discs to flip them to your color.", icon: "flip", color: "#2ee59d", vibe: "Strategy" },
  { id: "snakes-and-ladders", name: "Snakes and Ladders", min: 2, max: 4, blurb: "Pure luck race to 100.", icon: "snakes-and-ladders", color: "#a3e635", vibe: "Luck" },
  { id: "charades", name: "Charades", min: 4, max: 20, blurb: "Two teams, act it out, beat the clock.", icon: "charades", color: "#c084fc", vibe: "Chaos" },
  { id: "outsider", name: "Outsider", min: 3, max: 12, blurb: "Everyone knows the place except one.", icon: "outsider", color: "#38bdf8", vibe: "Bluff" },
  { id: "mafia", name: "Mafia", min: 5, max: 20, blurb: "Hidden roles. Find the mafia before it's too late.", icon: "mafia", color: "#f43f5e", vibe: "Bluff" },
];

export const playersLabel = (g: GameInfo) => (g.min === g.max ? `${g.min}` : `${g.min}–${g.max}`);

export const filters = [
  { id: "all", label: "All games", fits: () => true },
  { id: "2", label: "1v1", fits: (g: GameInfo) => g.min <= 2 },
  { id: "3-4", label: "3–4 players", fits: (g: GameInfo) => g.min <= 4 && g.max >= 3 },
  { id: "group", label: "Squad 5+", fits: (g: GameInfo) => g.max >= 5 },
];
