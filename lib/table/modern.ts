import { foe, fresh, lattice, own, settle, type Move, type Pos, type Side } from "./core";
import type { Table } from "./jumpers";

const shift = (p: Pos, m: Move): Pos => {
  const b = [...p.b], caps: [number, number] = [...p.caps], took = own(b[m.to]) === foe(p.turn);
  if (took) caps[p.turn - 1]++;
  b[m.to] = b[m.from];
  b[m.from] = "";
  return { ...p, b, caps, last: m, ply: p.ply + 1, quiet: took ? 0 : p.quiet + 1, turn: foe(p.turn), note: "" };
};
const mine = (p: Pos) => p.b.flatMap((c, i) => (own(c) === p.turn ? [i] : []));

const pawnRace = (n: number, deep: number, slant: boolean): Table => {
  const geo = lattice(n, n, { diag: "all", cells: "checker" });
  const start = Array.from({ length: n * n }, (_, i) => (i < n * deep ? "2" : i >= n * (n - deep) ? "1" : ""));
  const moves = (p: Pos): Move[] => p.win ? [] : mine(p).flatMap((i) => geo.rays[i].filter((r) => r.up === (p.turn === 1 ? -1 : 1)).map((r) => ({ from: i, to: r.p[0], k: r.k }))
    .filter(({ to, k }) => (k === "o" ? !p.b[to] : own(p.b[to]) === foe(p.turn) || (slant && !p.b[to]))).map(({ from, to }) => ({ from, to })));
  return { geo, rules: { start: () => fresh([...start]), moves, play: (p, m) => {
    const q = shift(p, m), home = Math.floor(m.to / n) === (p.turn === 1 ? 0 : n - 1);
    return home || !q.b.some((c) => own(c) === q.turn) ? { ...q, win: p.turn } : settle(q, moves, 400);
  } } };
};

const linesOfAction = (): Table => {
  const n = 8, geo = lattice(n, n, { diag: "all", cells: "checker" });
  const joined = (b: string[], s: Side) => {
    const all = b.flatMap((c, i) => (own(c) === s ? [i] : [])), seen = new Set([all[0]]);
    for (const i of seen) for (const { p: [j] } of geo.rays[i]) if (own(b[j]) === s) seen.add(j);
    return seen.size === all.length;
  };
  const moves = (p: Pos): Move[] => p.win ? [] : mine(p).flatMap((i) => geo.rays[i].flatMap((r) => {
    const back = geo.rays[i].find((q) => q.k === r.k && q.up === -r.up && q.rt === -r.rt)?.p ?? [];
    const far = 1 + [...r.p, ...back].filter((j) => p.b[j]).length, to = r.p[far - 1];
    return to === undefined || own(p.b[to]) === p.turn || r.p.slice(0, far - 1).some((j) => own(p.b[j]) === foe(p.turn)) ? [] : [{ from: i, to }];
  }));
  const start = geo.pts.map((_, i) => { const r = i >> 3, c = i % 8, a = r % 7 === 0, b = c % 7 === 0; return a === b ? "" : a ? "1" : "2"; });
  return { geo, rules: { start: () => fresh([...start]), moves, play: (p, m) => {
    const q = shift(p, m);
    return joined(q.b, p.turn) ? { ...q, win: p.turn, note: "All joined up." } : joined(q.b, q.turn) ? { ...q, win: q.turn, note: "That capture joined them up." } : settle(q, moves, 200);
  } } };
};

const clobber = (): Table => {
  const geo = lattice(6, 5, { cells: "plain" });
  const moves = (p: Pos): Move[] => p.win ? [] : mine(p).flatMap((i) => geo.rays[i].filter((r) => own(p.b[r.p[0]]) === foe(p.turn)).map((r) => ({ from: i, to: r.p[0] })));
  return { geo, rules: { start: () => fresh(geo.pts.map((_, i) => ((Math.floor(i / 6) + i) % 2 ? "2" : "1"))), moves, play: (p, m) => settle(shift(p, m), moves) } };
};

// Two clicks a turn: chain holds the queen that just moved while she shoots
const amazons = (): Table => {
  const geo = lattice(10, 10, { diag: "all", cells: "checker" });
  const reach = (b: string[], i: number) => geo.rays[i].flatMap((r) => { const k = r.p.findIndex((j) => b[j]); return k < 0 ? r.p : r.p.slice(0, k); });
  const moves = (p: Pos): Move[] => p.win ? [] : (p.chain >= 0 ? [p.chain] : mine(p)).flatMap((i) => reach(p.b, i).map((to) => ({ from: i, to })));
  const start = geo.pts.map((_, i) => ([3, 6, 30, 39].includes(i) ? "2Q" : [60, 69, 93, 96].includes(i) ? "1Q" : ""));
  return { geo, rules: { start: () => fresh([...start]), moves, play: (p, m) => {
    if (p.chain < 0) return { ...shift(p, m), turn: p.turn, chain: m.to, quiet: 0, note: "Now shoot. The square you hit is blocked for good." };
    const b = [...p.b];
    b[m.to] = "3";
    return settle({ ...p, b, chain: -1, last: { from: -1, to: m.to }, ply: p.ply + 1, turn: foe(p.turn), note: "" }, moves);
  } } };
};

const musketeers = (): Table => {
  const geo = lattice(5, 5, { cells: "checker" }), at = (b: string[]) => b.flatMap((c, i) => (own(c) === 1 ? [i] : []));
  const moves = (p: Pos): Move[] => p.win ? [] : mine(p).flatMap((i) => geo.rays[i].filter((r) => (p.turn === 1 ? own(p.b[r.p[0]]) === 2 : !p.b[r.p[0]])).map((r) => ({ from: i, to: r.p[0] })));
  return { geo, sides: ["Musketeers", "Guards"], rules: { start: () => fresh(geo.pts.map((_, i) => ([4, 12, 20].includes(i) ? "1M" : "2G"))), moves, play: (p, m) => {
    const q = shift(p, m), three = at(q.b);
    if (new Set(three.map((i) => i % 5)).size === 1 || new Set(three.map((i) => Math.floor(i / 5))).size === 1) return { ...q, win: 2, note: "All three in one line." };
    if (moves(q).length) return q;
    return q.turn === 1 ? { ...q, win: 1, note: "Nobody left within reach." } : { ...q, win: 1 };
  } } };
};

const domineering = (): Table => {
  const n = 8, geo = lattice(n, n, { cells: "checker" });
  const pair = (i: number, s: Side) => (s === 1 ? (i < n * (n - 1) ? i + n : -1) : i % n < n - 1 ? i + 1 : -1);
  const moves = (p: Pos): Move[] => p.win ? [] : p.b.flatMap((c, i) => { const j = pair(i, p.turn); return c || j < 0 || p.b[j] ? [] : [{ from: -1, to: i }]; });
  return { geo: { ...geo, r: 4.6 }, sides: ["Upright", "Flat"], rules: { start: () => fresh(Array(n * n).fill("")), moves, play: (p, m) => {
    const b = [...p.b];
    b[m.to] = b[pair(m.to, p.turn)] = String(p.turn);
    return settle({ ...p, b, last: m, ply: p.ply + 1, turn: foe(p.turn), note: "" }, moves);
  } } };
};

const chomp = (): Table => {
  const w = 7, h = 4, geo = lattice(w, h, { cells: "plain" }), poison = w * (h - 1);
  const bite = (p: Pos, i: number) => p.b.flatMap((c, j) => (c && j % w >= i % w && Math.floor(j / w) <= Math.floor(i / w) ? [j] : []));
  return { geo: { ...geo, r: 4.6 }, tally: "eaten", sides: ["Near player", "Far player"], rules: {
    start: () => fresh(geo.pts.map((_, i) => (i === poison ? "2" : "1"))),
    moves: (p) => p.win ? [] : p.b.flatMap((c, i) => (c ? [{ from: -1, to: i, cap: bite(p, i) }] : [])),
    play: (p, m) => {
      const b = [...p.b], caps: [number, number] = [...p.caps];
      m.cap!.forEach((j) => (b[j] = ""));
      caps[p.turn - 1] += m.cap!.length;
      return { ...p, b, caps, ply: p.ply + 1, turn: foe(p.turn), win: b.some(Boolean) ? 0 : foe(p.turn), note: b.some(Boolean) ? "" : "Ate the poisoned square." };
    },
  } };
};

export const MODERNS: Record<string, () => Table> = {
  breakthrough: () => pawnRace(8, 2, true), hexapawn: () => pawnRace(3, 1, false),
  "lines-of-action": linesOfAction, clobber, amazons, "three-musketeers": musketeers, domineering, chomp,
};
