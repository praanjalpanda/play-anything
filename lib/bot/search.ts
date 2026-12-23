// Alpha-beta over any two-sided game with nothing hidden. Sides don't always alternate, so who moves next is always read from the state.
export type Brain<S, M> = {
  moves: (s: S) => M[]; play: (s: S, m: M) => S;
  side: (s: S) => 1 | 2; win: (s: S) => 0 | 1 | 2 | 3;
  value: (s: S) => number;                  // side 1's lead, about 1 per man
  key: (s: S) => string;
  hot?: (s: S, m: M) => number;             // above 0 for captures, bigger ones first; these are followed past the horizon
  rank?: (s: S, m: M) => number;            // a first guess at how good a move is, best first
  width?: number;                           // look at only the best few by rank
  more?: (m: M) => boolean;                 // the same side carries on, as in a chain of jumps, so it costs no depth
  stale?: (s: S) => boolean;                // losing the king next move is a draw here, not a loss
  stuckWins?: boolean;                      // running out of moves is a win
};
export type Level = 1 | 2 | 3;
type Skill = { ms: number; depth: number; slip: number; blur: number };
export const SKILLS: Record<Level, Skill> = {
  1: { ms: 150, depth: 1, slip: 0.3, blur: 1.2 },
  2: { ms: 350, depth: 2, slip: 0.06, blur: 0.12 },
  3: { ms: 1400, depth: 60, slip: 0, blur: 0 },
};
const WON = 10000, LATE = Symbol("late");
type Entry = { depth: number; v: number; flag: -1 | 0 | 1; best: number };

export function think<S, M>(g: Brain<S, M>, root: S, level: Level, seen: string[] = [], skill = SKILLS[level]): M {
  const all = g.moves(root);
  if (all.length === 1 || Math.random() < skill.slip) return all[Math.floor(Math.random() * all.length)];
  const end = performance.now() + skill.ms, table = new Map<string, Entry>();

  const score = (s: S, ply: number): number | null => {
    const w = g.win(s);
    return w === 0 ? null : w === 3 ? 0 : w === g.side(s) ? WON - ply : ply - WON;
  };
  const lead = (s: S) => (g.side(s) === 1 ? g.value(s) : -g.value(s));
  const step = (s: S, m: M, depth: number, a: number, b: number, ply: number, f: typeof full): number => {
    const q = g.play(s, m), next = depth - (g.more?.(m) && g.side(q) === g.side(s) ? 0 : 1);
    return g.side(q) === g.side(s) ? f(q, next, a, b, ply + 1) : -f(q, next, -b, -a, ply + 1);
  };
  const calm = (s: S, depth: number, a: number, b: number, ply: number): number => {
    const over = score(s, ply);
    if (over !== null) return over;
    if (!g.hot || depth < -8) return lead(s);
    if (performance.now() > end) throw LATE;
    const list = g.moves(s), hits = list.map((m) => ({ m, h: g.hot!(s, m) })).filter((x) => x.h > 0).sort((x, y) => y.h - x.h);
    let top = hits.length && hits.length === list.length ? -Infinity : lead(s);
    if (top >= b) return top;
    for (const { m } of hits) {
      top = Math.max(top, step(s, m, depth, Math.max(a, top), b, ply, calm));
      if (top >= b) break;
    }
    return top;
  };
  const full = (s: S, depth: number, a: number, b: number, ply: number): number => {
    const over = score(s, ply);
    if (over !== null) return over;
    if (depth <= 0) return calm(s, depth, a, b, ply);
    if (performance.now() > end) throw LATE;
    const k = g.key(s), old = table.get(k);
    if (old && old.depth >= depth && Math.abs(old.v) < WON / 2 && (old.flag === 0 || (old.flag > 0 ? old.v >= b : old.v <= a))) return old.v;
    const list = ordered(s, old?.best);
    if (!list.length) return g.stuckWins ? WON - ply : ply - WON;
    let top = -Infinity, best = 0, low = a;
    for (const { m, i } of list) {
      const v = step(s, m, depth, low, b, ply, full);
      if (v > top) { top = v; best = i; }
      low = Math.max(low, top);
      if (low >= b) break;
    }
    if (top <= ply + 2 - WON && g.stale?.(s)) top = 0;
    table.set(k, { depth, v: top, flag: top >= b ? 1 : top <= a ? -1 : 0, best });
    return top;
  };
  const ordered = (s: S, first?: number) => {
    let list = g.moves(s).map((m, i) => ({ m, i, r: i === first ? Infinity : (g.hot?.(s, m) ?? 0) * 10 + (g.rank?.(s, m) ?? 0) }));
    list.sort((x, y) => y.r - x.r);
    if (g.width) list = list.slice(0, g.width);
    return list;
  };

  let list = ordered(root).map((x) => ({ ...x, v: 0, r: x.r + Math.random() * 1e-3 })).sort((x, y) => y.r - x.r);
  // going back to a position we've already had gets nowhere
  const been = (m: M) => (seen.includes(g.key(g.play(root, m))) ? 0.6 : 0);
  const bored = new Map(list.map((x) => [x.m, seen.length ? been(x.m) : 0]));
  for (let depth = 1; depth <= skill.depth; depth++) {
    const done: typeof list = [];
    let top = -Infinity;
    try {
      for (const x of list) {
        const dull = bored.get(x.m)!, v = step(root, x.m, depth, skill.blur ? -Infinity : top + dull, Infinity, 0, full) - dull;
        done.push({ ...x, v });
        top = Math.max(top, v);
      }
    } catch (e) {
      if (e !== LATE) throw e;
      // the old favourite is always tried first, so a part-finished pass can still be trusted when it found better
      if (done.length) list = [...done.sort((x, y) => y.v - x.v), ...list.filter((x) => !done.some((d) => d.m === x.m))];
      break;
    }
    list = done.sort((x, y) => y.v - x.v);
    if (Math.abs(list[0].v) > WON / 2) break;
  }
  if (skill.blur) list = list.map((x) => ({ ...x, v: x.v + (Math.random() - 0.5) * 2 * skill.blur })).sort((x, y) => y.v - x.v);
  return list[0].m;
}
