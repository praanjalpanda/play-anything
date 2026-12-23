import { after, BAR, OFF, options, pile, sources, type Board } from "@/lib/table/backgammon";
import type { Cell, Race, raceRules, RaceState } from "@/lib/table/race";

type Odds = Map<number, number> & { wait?: number };
const odds = new WeakMap<Race, Odds>();
// how often each throw comes up, found by throwing; wait is the ground lost, on average, waiting for a throw that lets a piece in
const oddsOf = (cfg: Race) => {
  let o = odds.get(cfg);
  if (!o) {
    o = new Map() as Odds;
    let ground = 0, open = 0;
    for (let k = 0; k < 600; k++) { const { value: v, grace } = cfg.roll(); o.set(v, (o.get(v) ?? 0) + 1 / 600); ground += v; if (grace) open++; }
    o.wait = cfg.needGrace ? ground / open : 6;
    odds.set(cfg, o);
  }
  return o;
};

// Tries each piece it could move and keeps the one that leaves it furthest ahead, counting captures, safety and extra throws
export function raceMove(cfg: Race, R: ReturnType<typeof raceRules>, s: RaceState): number {
  const me = s.turn, walk = (i: number, n: number) => { for (let k = 0; k < n && i < R.L; k++) i = cfg.next ? cfg.next(i, k === 0) : i + 1; return i; };
  const left = (i: number) => { if (i < 0) return R.L + oddsOf(cfg).wait!; let n = 0; for (; i < R.L; n++) i = cfg.next ? cfg.next(i, n === 0) : i + 1; return n; };
  const at = (p: number, i: number): Cell | undefined => R.paths[p][i], same = (a?: Cell, b?: Cell) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
  const rate = (k: number) => {
    const { hit, ...q } = R.move(s, k);
    if (q.winner === me) return 1e6;
    let v = (q.turn === me ? 5 : 0) + (hit && !s.captured[me] && cfg.captureBefore ? 15 : 0);
    q.pos.forEach((pp, p) => pp.forEach((i) => {
      if (p !== me) { v += (left(i) * 0.7) / (q.pos.length - 1); return; }
      v -= left(i);
      if (i >= R.L) { v += 4; return; }
      const here = at(me, i);
      if (i < 0 || cfg.swap) return;
      if (cfg.safe.some((c) => same(c, here))) { v += 1.5; return; }
      q.pos.forEach((foe, f) => { if (f !== me) for (const j of foe) if (j >= 0 && j < R.L) for (const [n, chance] of oddsOf(cfg)) if (n && same(at(f, walk(j, n)), here)) v -= chance * (left(-1) - left(i)); });
    }));
    return v;
  };
  return R.movable(s).map((k) => ({ k, v: rate(k) })).reduce((a, b) => (b.v > a.v ? b : a)).k;
}

const judge = (s: Board, me: 0 | 1): number => {
  const gone = (side: number, at: number) => (at === OFF ? 0 : at === BAR ? 25 : side ? 24 - at : at + 1);
  let v = 0, wall = 0;
  for (const m of s.men) v += (m.side === me ? -1 : 1) * gone(m.side, m.at) + (m.at === OFF ? (m.side === me ? 2 : 0) : 0);
  const foes = s.men.filter((m) => m.side !== me && m.at !== OFF), home = (i: number) => (me ? i > 17 : i < 6);
  for (let i = 0; i < 24; i++) {
    const n = pile(s, me, i).length;
    if (n > 1) { wall++; v += (home(i) ? 4 : 1.2) + wall * 0.8 - Math.max(0, n - 3); } else wall = 0;
    if (n === 1) for (const f of foes) { const d = f.at === BAR ? (me ? 24 - i : i + 1) : me ? f.at - i : i - f.at; if (d > 0 && d < 13) v -= (d < 7 ? (10 + d) / 36 : 0.08) * (26 - gone(me, i)) * 0.9; }
  }
  const shut = Array.from({ length: 24 }, (_, i) => i).filter((i) => home(i) && pile(s, me, i).length > 1).length;
  return v + foes.filter((f) => f.at === BAR).length * (4 + shut * 3);
};
export function tablaMove(s: Board): { from: number; to: number; d: number } {
  const me = s.turn, seen = new Set<string>();
  let top = -Infinity, best = { from: 0, to: 0, d: 0 };
  const go = (q: Board, first?: typeof best) => {
    const k = q.men.map((m) => m.side * 100 + m.at).sort().join() + q.dice;
    if (seen.has(k)) return;
    seen.add(k);
    const from = q.dice.length ? sources(q) : [];
    if (!from.length) { const v = judge(q, me); if (v > top && first) { top = v; best = first; } return; }
    for (const at of from) for (const { d, to } of options(q, at)) go(after({ ...q, sel: at }, to, d), first ?? { from: at, to, d });
  };
  go(s);
  return best;
}
