export type GameInfo = {
  id: string;
  name: string;
  min: number;
  max: number;
  blurb: string;
};

export const games: GameInfo[] = [
  { id: "tic-tac-toe", name: "Tic-Tac-Toe", min: 2, max: 2, blurb: "Three in a row wins." },
  { id: "four-in-a-row", name: "Four in a Row", min: 2, max: 2, blurb: "Drop discs, line up four." },
  { id: "dots-and-boxes", name: "Dots and Boxes", min: 2, max: 2, blurb: "Close a box, take another turn." },
  { id: "flip", name: "Flip", min: 2, max: 2, blurb: "Trap discs to flip them to your color." },
  { id: "snakes-and-ladders", name: "Snakes and Ladders", min: 2, max: 4, blurb: "Pure luck race to 100." },
  { id: "charades", name: "Charades", min: 4, max: 20, blurb: "Two teams, act it out, beat the clock." },
  { id: "outsider", name: "Outsider", min: 3, max: 12, blurb: "Everyone knows the place except one." },
  { id: "mafia", name: "Mafia", min: 5, max: 20, blurb: "Hidden roles. Find the mafia before it's too late." },
];

export const filters = [
  { id: "all", label: "All", fits: () => true },
  { id: "2", label: "2 players", fits: (g: GameInfo) => g.min <= 2 },
  { id: "3-4", label: "3–4 players", fits: (g: GameInfo) => g.min <= 4 && g.max >= 3 },
  { id: "group", label: "Group (5+)", fits: (g: GameInfo) => g.max >= 5 },
];
