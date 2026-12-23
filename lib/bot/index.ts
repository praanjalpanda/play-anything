import { sproutLine } from "@/lib/sprouts";
import { dots, nine, six, tally, TRIANGLES, type Dots, type Nine, type Six } from "@/lib/paper";
import type { Pos } from "@/lib/table/core";
import { SOWS, total, type Option, type Sow } from "@/lib/table/sow";
import { ROLLERS, rollMove } from "./rollout";
import { SKILLS, think, type Brain, type Level } from "./search";
import { HUNTS, legalMoves, MAKERS, stops, tableBrain } from "./table";

type Thinker = (s: never, level: Level, seen: string[]) => unknown;
const plain = <S, M>(g: Brain<S, M>): Thinker => (s: S, level: Level, seen: string[]) => think(g, s, level, seen);

const sowing = (id: string): Thinker => {
  const g = SOWS[id], near = 2 * g.n, half = Array.from({ length: g.n }, (_, i) => i);
  return plain<Sow, Option>({
    moves: g.legal, play: g.play, side: (s) => (s.turn + 1) as 1 | 2, win: (s) => (s.win < 0 ? 0 : ((s.win + 1) as 1 | 2 | 3)),
    key: (s) => `${s.holes.map((h) => h.length)}|${s.turn}${s.tuz}`,
    value: (s) => { const store = total(g, s, near) - total(g, s, near + 1), seeds = half.reduce((v, i) => v + s.holes[i].length - s.holes[i + g.n].length, 0); return store + seeds * 0.15 + (s.tuz[0] >= 0 ? 6 : 0) - (s.tuz[1] >= 0 ? 6 : 0); },
  });
};
const NINE: Brain<Nine, number> = {
  moves: nine.moves, play: nine.play, side: (s) => s.turn, win: (s) => s.win, key: (s) => `${s.cells.join("")}${s.turn}${s.next}`,
  value: (s) => {
    const line = (b: number[], from: number) => nine.lines.reduce((v, l) => { let a = 0, z = 0; for (const i of l) { const c = b[from + i]; if (c === 1) a++; else if (c) { z++; if (c === 3) a++; } } return v + (z ? 0 : [0, 0.1, 0.45, 0][a]) - (a ? 0 : [0, 0.1, 0.45, 0][z]); }, 0);
    let v = line(s.boards, 0) * 9;
    s.boards.forEach((w, b) => { const worth = b === 4 ? 1.4 : b % 2 ? 1 : 1.2; v += w === 1 ? 2 * worth : w === 2 ? -2 * worth : w ? 0 : (line(s.cells, b * 9) + (s.cells[b * 9 + 4] === 1 ? 0.1 : s.cells[b * 9 + 4] === 2 ? -0.1 : 0)) * worth; });
    return v + (s.next < 0 ? (s.turn === 1 ? 0.7 : -0.7) : 0);
  },
};
const SIX: Brain<Six, number> = {
  moves: six.moves, play: six.play, side: (s) => s.turn, win: (s) => s.win, key: (s) => s.owner.join("") + s.turn,
  value: (s) => { const safe = (p: number) => s.owner.reduce((n, o, e) => n + (!o && !TRIANGLES.some((t) => t.includes(e) && t.every((x) => x === e || s.owner[x] === p)) ? 1 : 0), 0); return (safe(1) - safe(2)) * 0.6; },
};
const DOTS: Brain<Dots, number> = {
  moves: (s) => { const l = dots.moves(s), need = dots.need(s), safe = l.filter((x) => dots.beside[x].every((b) => need[b] !== 2)), hits = l.filter((x) => dots.beside[x].some((b) => need[b] === 1)); return hits.length ? [...new Set([...hits, ...safe, ...(l.length < 14 ? l : l.filter((x) => dots.beside[x].some((b) => need[b] === 2)).slice(0, 6))])] : safe.length > 6 ? safe : l; },
  play: dots.play, side: (s) => s.turn, win: (s) => s.win, key: (s) => s.lines.map((v) => (v ? 1 : 0)).join("") + s.turn + tally(s),
  more: () => true, hot: (s, l) => dots.beside[l].filter((b) => dots.need(s)[b] === 1).length,
  value: (s) => { const [a, z] = tally(s); return a - z; },
};

const table = (id: string): Thinker => {
  const t = MAKERS[id]();
  if (ROLLERS.includes(id)) return (p: Pos, level: Level) => { const m = rollMove(id, t, p, level); return stops(m) ? null : m; };
  const brain = tableBrain(id), legal = legalMoves(id), deep = id === "nim" || id === "chomp", pack = !HUNTS.includes(id) && id !== "three-musketeers" ? 0 : id === "hare-and-hounds" ? 1 : 2;
  return (p: Pos, level: Level, seen: string[]) => {
    // hemming something in takes more foresight than running from it, so the pack looks further on the lower levels
    const s = SKILLS[level], skill = level === 3 ? s : p.turn === pack ? { ...s, depth: level * 2, slip: s.slip / 2, blur: s.blur / 2 } : deep && level === 2 ? { ...s, depth: 4 } : s;
    // looking ahead may use looser rules, but the move played has to come from the real ones
    const m = think({ ...brain, moves: (x) => (x === p ? legal(p) : brain.moves(x)) }, p, level, seen, skill);
    return stops(m) ? null : m;
  };
};
const made: Record<string, Thinker> = { "ultimate-tic-tac-toe": plain(NINE), sim: plain(SIX), "dots-and-boxes": plain(DOTS), sprouts: sproutLine };
// null means stop here, or pass, or give up
export function choose(id: string, state: unknown, level: Level, seen: string[] = []) {
  made[id] ??= SOWS[id] ? sowing(id) : table(id);
  return made[id](state as never, level, seen);
}
