import type { Move, Pos } from "@/lib/table/core";
import type { Table } from "@/lib/table/jumpers";
import type { Level } from "./search";

// Go and Hex are too hard to judge by looking, so these bots play thousands of quick random games from each move and keep what wins most.
const PASS = -1;
type Sim = { b: Int8Array; turn: 1 | 2; ko: number; passed: boolean; win: 0 | 1 | 2; last: number };
type Fast = {
  options: (s: Sim) => number[]; play: (s: Sim, i: number) => void;
  // plays on at random and says who won; log keeps the first side to use each point
  rollout: (s: Sim, log: Int8Array) => 1 | 2;
};
type Node = { move: number; n: number; w: number; rn: number; rw: number; kids: Node[] | null };
const pickOne = (l: number[]) => l[Math.floor(Math.random() * l.length)];

function goFast(size: number, near: number[][], race: boolean): Fast {
  const N = size * size, mark = new Int32Array(N), group = new Int16Array(N);
  let stamp = 0, stones = 0, free = -1;
  // leaves the group in group[0..stones); stops once it has seen want liberties
  const air = (b: Int8Array, i: number, want: number) => {
    stamp++;
    stones = 1;
    group[0] = i;
    mark[i] = stamp;
    let n = 0;
    for (let k = 0; k < stones; k++) for (const j of near[group[k]]) {
      if (mark[j] === stamp) continue;
      if (!b[j]) { mark[j] = stamp; free = j; if (++n >= want) return n; }
      else if (b[j] === b[i]) { mark[j] = stamp; group[stones++] = j; }
    }
    return n;
  };
  const put = (s: Sim, i: number): boolean => {
    const { b, turn } = s, them = 3 - turn;
    if (b[i] || i === s.ko) return false;
    b[i] = turn;
    let dead = 0, spot = -1;
    for (const j of near[i]) if (b[j] === them && !air(b, j, 1)) { for (let k = 0; k < stones; k++) b[group[k]] = 0; dead += stones; spot = j; }
    if (!dead && !air(b, i, 1)) { b[i] = 0; return false; }
    s.ko = dead === 1 && air(b, i, 2) === 1 && stones === 1 ? spot : -1;
    if (race && dead) s.win = turn;
    return true;
  };
  const eye = (b: Int8Array, i: number, s: number) => near[i].every((j) => b[j] === s);
  const area = (b: Int8Array): 1 | 2 => {
    let v = -6.5;
    for (let i = 0; i < N; i++) {
      if (b[i]) { v += b[i] === 1 ? 1 : -1; continue; }
      const own = b[near[i][0]];
      if (own && eye(b, i, own)) v += own === 1 ? 1 : -1;
    }
    return v > 0 ? 1 : 2;
  };
  // true scoring, for when both sides pass with open space left
  const settled = (b: Int8Array): 1 | 2 => {
    let v = -6.5;
    const seen = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      if (b[i]) { v += b[i] === 1 ? 1 : -1; continue; }
      if (seen[i]) continue;
      const land = [i];
      let by = 0;
      seen[i] = 1;
      for (const k of land) for (const j of near[k]) { if (b[j]) by |= b[j]; else if (!seen[j]) { seen[j] = 1; land.push(j); } }
      if (by === 1) v += land.length;
      if (by === 2) v -= land.length;
    }
    return v > 0 ? 1 : 2;
  };
  const play = (s: Sim, i: number) => {
    if (i === PASS) { if (s.passed) s.win = settled(s.b); s.passed = true; s.ko = -1; s.last = -1; }
    else { put(s, i); s.passed = false; s.last = i; }
    s.turn = s.turn === 1 ? 2 : 1;
  };
  return {
    play,
    options: (s) => {
      const out: number[] = [];
      for (let i = 0; i < N; i++) if (!s.b[i] && !eye(s.b, i, s.turn)) { const t = { ...s, b: s.b.slice() }; if (put(t, i)) out.push(i); }
      if (!race) out.push(PASS);
      return out;
    },
    rollout: (s, log) => {
      const { b } = s, empty: number[] = [];
      for (let move = 0, quiet = 0; move < N * 2 && quiet < 2 && !s.win; move++) {
        let at = -1;
        // take a stone that just walked into capture, or save our own that is about to be taken
        if (s.last >= 0) {
          if (b[s.last] && air(b, s.last, 2) === 1 && !b[free] && free !== s.ko) at = free;
          else for (const j of near[s.last]) if (b[j] === s.turn && air(b, j, 2) === 1) { const out = free; b[out] = s.turn; const ok = air(b, out, 2) > 1; b[out] = 0; if (ok) { at = out; break; } }
          if (at >= 0 && !put(s, at)) at = -1;
        }
        if (at < 0) {
          empty.length = 0;
          for (let i = 0; i < N; i++) if (!b[i] && i !== s.ko) empty.push(i);
          while (empty.length) {
            const k = Math.floor(Math.random() * empty.length), i = empty[k];
            empty[k] = empty[empty.length - 1];
            empty.pop();
            if (!eye(b, i, s.turn) && put(s, i)) { at = i; break; }
          }
        }
        if (at < 0) { quiet++; s.ko = -1; } else { quiet = 0; if (!log[at]) log[at] = s.turn; }
        s.last = at;
        s.turn = s.turn === 1 ? 2 : 1;
      }
      return s.win || area(b);
    },
  };
}

function hexFast(n: number): Fast {
  const N = n * n, ring = Array.from({ length: N }, (_, i) => { const r = Math.floor(i / n), c = i % n; return [[-1, 0], [-1, 1], [0, 1], [1, 0], [1, -1], [0, -1]].map(([a, b]) => (r + a < 0 || c + b < 0 || r + a >= n || c + b >= n ? -1 : (r + a) * n + c + b)); });
  const todo = new Int16Array(N), seen = new Uint8Array(N);
  const joined = (b: Int8Array): boolean => {
    let k = 0;
    seen.fill(0);
    for (let c = 0; c < n; c++) if (b[c] === 1) { todo[k++] = c; seen[c] = 1; }
    while (k) { const i = todo[--k]; if (i >= N - n) return true; for (const j of ring[i]) if (j >= 0 && b[j] === 1 && !seen[j]) { seen[j] = 1; todo[k++] = j; } }
    return false;
  };
  return {
    play: (s, i) => { s.b[i] = s.turn; s.turn = s.turn === 1 ? 2 : 1; s.last = i; },
    options: (s) => { const out: number[] = []; for (let i = 0; i < N; i++) if (!s.b[i]) out.push(i); return out; },
    rollout: (s, log) => {
      const { b } = s, left: number[] = [];
      for (let i = 0; i < N; i++) if (!b[i]) left.push(i);
      for (let i = left.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)), t = left[i]; left[i] = left[k]; left[k] = t; }
      let last = s.last, k = 0;
      for (;;) {
        let at = -1;
        // a stone played into our two-way link gets answered on the other side
        if (last >= 0) for (let d = 0; d < 6; d++) { const e = ring[last][d], a = ring[last][(d + 5) % 6], c = ring[last][(d + 1) % 6]; if (e >= 0 && a >= 0 && c >= 0 && !b[e] && b[a] === s.turn && b[c] === s.turn) { at = e; break; } }
        if (at < 0) { while (k < left.length && b[left[k]]) k++; if (k >= left.length) break; at = left[k]; }
        b[at] = s.turn;
        if (!log[at]) log[at] = s.turn;
        last = at;
        s.turn = s.turn === 1 ? 2 : 1;
      }
      return joined(b) ? 1 : 2;
    },
  };
}

const BUDGET: Record<Level, { ms: number; games: number; slip: number }> = { 1: { ms: 200, games: 40, slip: 0.25 }, 2: { ms: 500, games: 500, slip: 0 }, 3: { ms: 1700, games: 1e9, slip: 0 } };
const fasts: Record<string, Fast> = {};
export const ROLLERS = ["go", "atari-go", "hex"];

export function rollMove(id: string, t: Table, p: Pos, level: Level, budget = BUDGET[level]): Move {
  const size = Math.sqrt(p.b.length), fast = (fasts[id] ??= id === "hex" ? hexFast(size) : goFast(size, t.geo.rays.map((l) => l.map((r) => r.p[0])), id === "atari-go"));
  const legal = t.rules.moves(p).map((m) => m.to), STOP: Move = { from: -2, to: -2 };
  const root: Sim = { b: Int8Array.from(p.b, Number), turn: p.turn, ko: -1, passed: !!p.x, win: 0, last: p.last?.to ?? -1 };
  const open = fast.options(root).filter((i) => (i === PASS ? p.ply > 24 : legal.includes(i)));
  if (!open.length) return legal.length && id !== "go" ? { from: -1, to: pickOne(legal) } : STOP;
  // they passed and we're ahead as it stands: pass too and take the win
  if (root.passed && t.rules.stop!(p).win === p.turn) return STOP;
  if (open.every((i) => i === PASS)) return STOP;
  if (Math.random() < budget.slip) return { from: -1, to: pickOne(open.filter((i) => i !== PASS)) };
  const leaf = (move: number): Node => ({ move, n: 0, w: 0, rn: 0, rw: 0, kids: null });
  const top: Node = { ...leaf(PASS), kids: open.map(leaf) }, end = performance.now() + budget.ms, log = new Int8Array(p.b.length);
  for (let g = 0; g < budget.games && performance.now() < end; g++) {
    const s: Sim = { ...root, b: root.b.slice() }, way: { node: Node; side: number }[] = [];
    let at = top;
    log.fill(0);
    while (at.kids && !s.win) {
      let best = at.kids[0], high = -1;
      const ln = Math.log(at.n + 1);
      for (const k of at.kids) {
        const trust = k.rn / (k.rn + k.n + (k.rn * k.n) / 900 + 1e-9), q = k.n ? k.w / k.n : 0.5, r = k.rn ? k.rw / k.rn : 0.55;
        const v = (k.n || k.rn ? (1 - trust) * q + trust * r : 0.6) + 0.18 * Math.sqrt(ln / (k.n + 1)) + Math.random() * 1e-4;
        if (v > high) { high = v; best = k; }
      }
      way.push({ node: best, side: s.turn });
      if (best.move !== PASS && !log[best.move]) log[best.move] = s.turn;
      fast.play(s, best.move);
      if (!best.kids && best.n > 3 && !s.win) best.kids = fast.options(s).map(leaf);
      at = best;
    }
    const won = s.win || fast.rollout(s, log);
    let above = top;
    top.n++;
    for (const { node, side } of way) {
      node.w += won === side ? 1 : 0;
      node.n++;
      for (const k of above.kids!) if (k.move !== PASS && log[k.move] === side) { k.rn++; k.rw += won === side ? 1 : 0; }
      above = node;
    }
  }
  const best = top.kids!.reduce((a, b) => (b.n > a.n ? b : a)), rest = top.kids!.find((k) => k.move === PASS);
  // stop filling in our own land once passing wins just as often
  return best.move === PASS || (rest && rest.n > 20 && rest.w / rest.n > 0.8 && rest.w / rest.n > best.w / best.n - 0.03) ? STOP : { from: -1, to: best.move };
}
