// White runs 23 → 0, Black runs 0 → 23. A checker further down the list sits higher on its pile.
export const BAR = -1, OFF = 99, NAMES = ["White", "Black"];
type Man = { id: number; side: 0 | 1; at: number };
export type Board = { men: Man[]; turn: 0 | 1; dice: number[]; sel: number | null; winner: -1 | 0 | 1; note: string };
export const start = (): Board => {
  const men = ([[0, 23, 2], [0, 12, 5], [0, 7, 3], [0, 5, 5], [1, 0, 2], [1, 11, 5], [1, 16, 3], [1, 18, 5]] as const).flatMap(([side, at, n]) => Array.from({ length: n }, () => ({ side, at })));
  return { men: men.map((m, id) => ({ ...m, id })), turn: 0, dice: [], sel: null, winner: -1, note: "" };
};
export const pile = (s: Board, side: number, at: number) => s.men.filter((m) => m.side === side && m.at === at);

function landing(s: Board, from: number, d: number): number | null {
  const me = s.turn, to = (from === BAR ? (me ? -1 : 24) : from) + (me ? d : -d), mine = s.men.filter((m) => m.side === me);
  if (to >= 0 && to < 24) return pile(s, 1 - me, to).length < 2 ? to : null;
  if (from === BAR || mine.some((m) => m.at === BAR || (m.at !== OFF && (me ? m.at < 18 : m.at > 5)))) return null;
  return to === (me ? 24 : -1) || !mine.some((m) => m.at !== OFF && (me ? m.at < from : m.at > from)) ? OFF : null;
}
export const options = (s: Board, from: number) => [...new Set(s.dice)].flatMap((d) => { const to = landing(s, from, d); return to === null ? [] : [{ d, to }]; });
export const sources = (s: Board) => (pile(s, s.turn, BAR).length ? [BAR] : [...new Set(s.men.filter((m) => m.side === s.turn && m.at !== OFF).map((m) => m.at))]).filter((at) => options(s, at).length);
// the picked checker lands; whose turn comes next is up to the caller
export const after = (s: Board, to: number, d: number): Board => {
  const me = s.turn, man = pile(s, me, s.sel!).at(-1)!, hit = to !== OFF && pile(s, 1 - me, to).length === 1, dice = [...s.dice];
  dice.splice(dice.indexOf(d), 1);
  return { ...s, dice, sel: null, note: hit ? `${NAMES[me]} hits.` : "", men: [...s.men.filter((m) => m !== man).map((m) => (hit && m.side !== me && m.at === to ? { ...m, at: BAR } : m)), { ...man, at: to }] };
};
