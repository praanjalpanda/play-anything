import { foe, fresh, lattice, own, setup, shape, type Geo, type Move, type Pos, type Row, type Rules, type Side } from "./core";
import { any, diag, fwd, fwdDiag, fwdSide, leapGame, none, ortho, orthoFwdSide, type LeapCfg } from "./leap";

// without names of their own, the sides are called after the colour of their pieces
// tap turns a click anywhere into the point it means, for boards where pieces fall into place; tally is what the score counts
// quick is a cheaper set of rules for looking ahead, where taking the king ends the game
export type Table = { geo: Geo; rules: Rules; sides?: [string, string]; tap?: (p: Pos, i: number) => number; tally?: string; solo?: boolean; quick?: { moves: (p: Pos) => Move[]; play: (p: Pos, m: Move) => Pos; checked: (p: Pos) => boolean } };
const table = (cfg: LeapCfg, sides?: [string, string]): Table => ({ geo: cfg.geo, rules: leapGame(cfg), sides });
const men = (step = any, leap = any) => ({ "": { step, leap } });
const count = (p: Pos, s: Side) => p.b.filter((c) => own(c) === s).length;

const alq5 = lattice(5, 5, { diag: "even" });
const alqStart = setup("22222 22222 22.11 11111 11111");

// Triangles hang off the middle of a side. Points run outwards, three to a row.
const tip = (n: number, side: "top" | "bottom" | "left" | "right", from: number): { pts: [number, number][]; rows: Row[] } => {
  const m = 2, out = (d: number, off: number): [number, number] =>
    side === "top" ? [m + off, -d] : side === "bottom" ? [m + off, 4 + d] : side === "left" ? [-d, m + off] : [4 + d, m + off];
  const pts = [1, 2].flatMap((d) => [-0.9 * d, 0, 0.9 * d].map((o) => out(d, o)));
  const apex = side === "top" ? 2 : side === "bottom" ? 22 : side === "left" ? 10 : 14;
  const inward = side === "top" ? [2, 7, 12, 17, 22] : side === "bottom" ? [22, 17, 12, 7, 2] : side === "left" ? [10, 11, 12, 13, 14] : [14, 13, 12, 11, 10];
  const i = (k: number) => from + k;
  return { pts, rows: [{ k: "d", p: [apex, i(0), i(3)] }, { k: "o", p: [i(4), i(1), ...inward] }, { k: "d", p: [apex, i(2), i(5)] }, { k: "o", p: [i(0), i(1), i(2)] }, { k: "o", p: [i(3), i(4), i(5)] }] };
};
const tipped = (...sides: ("top" | "bottom" | "left" | "right")[]) => {
  const tips = sides.map((s, k) => tip(k, s, 25 + 6 * k));
  return lattice(5, 5, { diag: "even", extra: { pts: tips.flatMap((t) => t.pts), rows: tips.flatMap((t) => t.rows) } });
};

// Two triangles sharing an apex, d levels deep, lying on their sides like a butterfly
const butterfly = (d: number) => {
  const pts: [number, number][] = [[50, 50]], rows: Row[] = [], step = 42 / d;
  const id = (s: number, l: number, k: number) => 1 + (s * d + l) * 3 + k;
  for (const s of [0, 1]) for (let l = 0; l < d; l++) {
    for (const k of [-1, 0, 1]) pts.push([50 + k * (l + 1) * step, 50 + (s ? -1 : 1) * (l + 1) * step]);
    rows.push({ k: "o", p: [id(s, l, 0), id(s, l, 1), id(s, l, 2)] });
  }
  for (const k of [0, 1, 2]) rows.push({ k: k === 1 ? "o" : "d", p: [...Array.from({ length: d }, (_, l) => id(1, d - 1 - l, 2 - k)), 0, ...Array.from({ length: d }, (_, l) => id(0, l, k))] });
  return shape(pts, rows, 100, 100, 5);
};

const rings = (n: number, spokes: number, r: number) => {
  const pts: [number, number][] = [[50, 50]], rows: Row[] = [];
  for (let k = 0; k < n; k++) for (let s = 0; s < spokes; s++) {
    const a = (Math.PI * 2 * s) / spokes, R = (44 * (k + 1)) / n;
    pts.push([+(50 + R * Math.cos(a)).toFixed(3), +(50 + R * Math.sin(a)).toFixed(3)]);
  }
  const id = (k: number, s: number) => 1 + k * spokes + (s % spokes);
  for (let s = 0; s < spokes / 2; s++) rows.push({ k: "o", p: [...Array.from({ length: n }, (_, k) => id(n - 1 - k, s + spokes / 2)), 0, ...Array.from({ length: n }, (_, k) => id(k, s))] });
  for (let k = 0; k < n; k++) rows.push({ k: "d", loop: true, hide: true, p: Array.from({ length: spokes }, (_, s) => id(k, s)) });
  const geo = shape(pts, rows, 100, 100, r);
  return { ...geo, marks: Array.from({ length: n }, (_, k) => { const R = (44 * (k + 1)) / n; return { d: `M${50 - R} 50a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0` }; }) };
};
// lower half to player 1, upper half to player 2, whatever the shape
const halves = (geo: Geo, mid: number[] = []) => geo.pts.map(([, y], i) => (mid.includes(i) ? "" : y > geo.h / 2 ? "1" : "2"));

const draughts = (n: number, rowsEach: number) => {
  const geo = lattice(n, n, { ortho: false, diag: "all", cells: "checker" });
  const start = Array.from({ length: n * n }, (_, i) => { const r = Math.floor(i / n), c = i % n; return (r + c) % 2 === 0 ? "" : r < rowsEach ? "2" : r >= n - rowsEach ? "1" : ""; });
  return { geo, start, far: (s: Side, i: number) => Math.floor(i / n) === (s === 1 ? 0 : n - 1) };
};
const flying = { step: diag, leap: diag, fly: true };
const international = (n: number, rows: number): LeapCfg => {
  const d = draughts(n, rows);
  return { geo: d.geo, start: d.start, kinds: { "": { step: fwdDiag, leap: diag }, K: flying }, must: true, most: true, defer: true, promote: { at: d.far, to: "K", midway: "pass" } };
};

const turkish = (): LeapCfg => {
  const geo = lattice(8, 8, { cells: "plain" }), row = (i: number) => Math.floor(i / 8);
  return {
    geo, start: Array.from({ length: 64 }, (_, i) => ([1, 2].includes(row(i)) ? "2" : [5, 6].includes(row(i)) ? "1" : "")),
    kinds: { "": { step: orthoFwdSide, leap: orthoFwdSide }, K: { step: ortho, leap: ortho, fly: true } },
    must: true, most: true, no180: true, promote: { at: (s, i) => row(i) === (s === 1 ? 0 : 7), to: "K", midway: "go" },
  };
};

const cross = (d: "none" | "even") => lattice(7, 7, { diag: d, has: (r, c) => (r > 1 && r < 5) || (c > 1 && c < 5) });
const crossRow = (geo: Geo, i: number) => Math.round((geo.pts[i][1] - 9) / 10);

const puliBoard = () => {
  const L = [0, 1, 2, 3], pts: [number, number][] = [[50, 6]], ys = [38, 54, 70];
  const slant = (k: number, y: number) => 50 + ((k - 1.5) / 1.5) * 44 * ((y - 6) / 88);
  ys.forEach((y) => pts.push([6, y], ...L.map((k): [number, number] => [slant(k, y), y]), [94, y]));
  L.forEach((k) => pts.push([slant(k, 94), 94]));
  const at = (r: number, c: number) => 1 + r * 6 + c;
  return shape(pts, [
    ...[0, 1, 2].map((r): Row => ({ k: "o", p: [0, 1, 2, 3, 4, 5].map((c) => at(r, c)) })),
    { k: "o", p: [19, 20, 21, 22] }, { k: "o", p: [at(0, 0), at(1, 0), at(2, 0)] }, { k: "o", p: [at(0, 5), at(1, 5), at(2, 5)] },
    ...L.map((k): Row => ({ k: "d", p: [0, at(0, k + 1), at(1, k + 1), at(2, k + 1), 19 + k] })),
  ], 100, 100, 4.7);
};

const star = () => {
  const ring = (R: number, a0: number) => Array.from({ length: 5 }, (_, k): [number, number] => [50 + R * Math.cos(((a0 + 72 * k) * Math.PI) / 180), 54 + R * Math.sin(((a0 + 72 * k) * Math.PI) / 180)]);
  return shape([...ring(46, -90), ...ring(46 * 0.381966, -54)], [0, 1, 2, 3, 4].map((k): Row => ({ k: "d", p: [k, 5 + k, 5 + ((k + 1) % 5), (k + 2) % 5] })), 100, 100, 5.5);
};

const haresBoard = () => {
  const x = [8, 29, 50, 71, 92], y = [12, 33, 54], pts: [number, number][] = [[x[0], y[1]], ...[1, 2, 3].flatMap((c) => y.map((v): [number, number] => [x[c], v])), [x[4], y[1]]];
  const o = (...p: number[]): Row => ({ k: "o", p }), d = (...p: number[]): Row => ({ k: "d", p });
  return shape(pts, [o(0, 2, 5, 8, 10), o(1, 4, 7), o(3, 6, 9), o(1, 2, 3), o(4, 5, 6), o(7, 8, 9), d(0, 1), d(0, 3), d(7, 10), d(9, 10), d(1, 5, 9), d(3, 5, 7)], 100, 66, 5.5);
};

const hunter = { step: any, leap: any }, walker = { step: any, leap: none };
const caught = (n: number) => (p: Pos): 0 | 1 => (p.caps[0] >= n ? 1 : 0);

const konane = (): Table => {
  const geo = lattice(8, 8, { cells: "plain" });
  const base = leapGame({ geo, start: Array.from({ length: 64 }, (_, i) => ((Math.floor(i / 8) + i) % 2 ? "2" : "1")), kinds: { "": { step: none, leap: ortho } }, straight: true });
  // the first two turns lift a stone off the full board
  const moves = (p: Pos): Move[] => {
    if (p.ply === 0) return [0, 27, 36, 63].filter((i) => own(p.b[i]) === 1).map((i) => ({ from: -1, to: i, cap: [i] }));
    if (p.ply === 1) { const gap = p.b.indexOf(""); return geo.rays[gap].map((r) => ({ from: -1, to: r.p[0], cap: [r.p[0]] })); }
    return base.moves(p);
  };
  return { geo, rules: { ...base, moves, play: (p, m) => {
    if (p.ply > 1) return base.play(p, m);
    const b = [...p.b];
    b[m.to] = "";
    return { ...p, b, turn: foe(p.turn), ply: p.ply + 1 };
  } } };
};

// Surakarta: ordinary steps anywhere, captures only by running around at least one corner loop
const surakarta = (): Table => {
  const base = lattice(6, 6), at = (r: number, c: number) => r * 6 + c, line = [0, 1, 2, 3, 4, 5];
  const circuit = (k: number) => [...line.map((c) => at(5 - k, c)), -1, ...line.map((r) => at(5 - r, 5 - k)), -1, ...line.map((c) => at(k, 5 - c)), -1, ...line.map((r) => at(r, k)), -1];
  const loops = [circuit(1), circuit(2)], pad = 22, f = (v: number) => pad + v * 10;
  const pts = base.pts.map((_, i): [number, number] => [f(i % 6), f(Math.floor(i / 6))]), size = pad * 2 + 50, z = f(0), e = f(5);
  const rowsAll: Row[] = [...line.flatMap((r): Row[] => [{ k: "o", p: line.map((c) => at(r, c)) }, { k: "o", p: line.map((c) => at(c, r)) }]), ...lattice(6, 6, { ortho: false, diag: "all" }).rows.map((r) => ({ ...r, hide: true }))];
  const marks = [1, 2].flatMap((k) => { const q = k * 10; return [`M${z} ${z + q}a${q} ${q} 0 1 1 ${q} ${-q}`, `M${e - q} ${z}a${q} ${q} 0 1 1 ${q} ${q}`, `M${e} ${e - q}a${q} ${q} 0 1 1 ${-q} ${q}`, `M${z + q} ${e}a${q} ${q} 0 1 1 ${-q} ${-q}`].map((d) => ({ d })); });
  const geo: Geo = { ...shape(pts, rowsAll, size, size, 4), marks };
  const captures = (p: Pos, i: number): Move[] => {
    const out = new Set<number>();
    for (const loop of loops) loop.forEach((v, start) => {
      if (v !== i) return;
      for (const d of [1, -1]) {
        let turned = false;
        for (let k = 1; k <= loop.length; k++) {
          const n = loop[(start + d * k + loop.length * 2) % loop.length];
          if (n < 0) { turned = true; continue; }
          if (n === i || !p.b[n]) continue;
          if (turned && own(p.b[n]) === foe(p.turn)) out.add(n);
          break;
        }
      }
    });
    return [...out].map((to) => ({ from: i, to, cap: [to] }));
  };
  const moves = (p: Pos): Move[] => p.win ? [] : p.b.flatMap((c, i) => own(c) !== p.turn ? [] : [...captures(p, i), ...geo.rays[i].filter((r) => !p.b[r.p[0]]).map((r) => ({ from: i, to: r.p[0] }))]);
  return { geo, rules: {
    start: () => fresh(Array.from({ length: 36 }, (_, i) => (i < 12 ? "2" : i > 23 ? "1" : ""))), moves,
    play: (p, m) => {
      const b = [...p.b], caps: [number, number] = [...p.caps];
      if (m.cap) caps[p.turn - 1]++;
      b[m.to] = b[m.from];
      b[m.from] = "";
      const quiet = m.cap ? 0 : p.quiet + 1, q: Pos = { ...p, b, caps, last: m, ply: p.ply + 1, quiet, turn: foe(p.turn), note: "" };
      if (!count(q, q.turn)) return { ...q, win: p.turn };
      if (quiet < 80) return q;
      const [a, z] = [count(q, 1), count(q, 2)];
      return { ...q, win: a === z ? 3 : a > z ? 1 : 2, note: "40 moves each without a capture. Most pieces wins." };
    },
  } };
};

export const JUMPERS: Record<string, () => Table> = {
  "bagh-chal": () => table({ geo: alq5, start: setup("T...T ..... ..... ..... T...T", { T: "1T" }), kinds: { T: hunter, G: walker }, hand: [0, 20], drops: ["", "G"], first: 2, single: true, end: caught(5) }, ["Tigers", "Goats"]),
  "aadu-puli-attam": () => table({ geo: puliBoard(), start: Array.from({ length: 23 }, (_, i) => ([0, 3, 4].includes(i) ? "1T" : "")), kinds: { T: hunter, G: walker }, hand: [0, 15], drops: ["", "G"], first: 2, single: true, end: caught(6) }, ["Tigers", "Goats"]),
  "fox-and-geese": () => { const geo = cross("none"); return table({ geo, start: geo.pts.map((p, i) => { const r = crossRow(geo, i), x = p[0]; return i === 16 ? "1F" : r < 3 || (r === 3 && (x < 25 || x > 53)) ? "2G" : ""; }), kinds: { F: { step: ortho, leap: ortho }, G: { step: orthoFwdSide, leap: none } }, first: 2, end: (p) => (count(p, 2) < 6 ? 1 : 0) }, ["Fox", "Geese"]); },
  asalto: () => {
    const geo = cross("even"), x = (i: number) => geo.pts[i][0], fort = geo.pts.flatMap((_, i) => (crossRow(geo, i) > 3 && x(i) > 25 && x(i) < 53 ? [i] : []));
    return table({ geo: { ...geo, marks: [{ d: "M24 44h30v30h-30z", fill: true }] }, start: geo.pts.map((_, i) => (i === fort[3] || i === fort[5] ? "1O" : fort.includes(i) ? "" : "2S")), kinds: { O: hunter, S: { step: fwdSide, leap: none } }, first: 2, must: 1, end: (p) => (fort.every((i) => own(p.b[i]) === 2) ? 2 : count(p, 2) < 9 ? 1 : 0) }, ["Officers", "Rebels"]);
  },
  "hare-and-hounds": () => { const geo = haresBoard(), x = (i: number) => geo.pts[i][0]; return table({ geo, start: setup("DD.D......R", { D: "1D", R: "2R" }), kinds: { D: { step: (r) => r.rt >= 0, leap: none }, R: walker }, limit: 60, end: (p) => { const hare = x(p.b.findIndex((c) => own(c) === 2)); return p.quiet > 50 || p.b.every((c, i) => own(c) !== 1 || x(i) >= hare) ? 2 : 0; } }, ["Hounds", "Hare"]); },
  adugo: () => table({ geo: tipped("bottom"), start: [...setup("DDDDD DDDDD DDJDD ..... .....", { D: "2D", J: "1J" }), ...Array(6).fill("")], kinds: { J: hunter, D: walker }, first: 2, end: caught(5) }, ["Jaguar", "Dogs"]),
  coyote: () => table({ geo: lattice(5, 5, { diag: "long" }), start: setup("HHHHH HHHHH H.C.H ..... .....", { H: "2C", C: "1W" }), kinds: { W: hunter, C: walker }, first: 2, must: 1, end: (p) => (count(p, 2) < 4 ? 1 : 0) }, ["Coyote", "Chickens"]),
  "catch-the-hare": () => table({ geo: alq5, start: setup("HHHHH HHHHH ..RHH ..... .....", { H: "2P", R: "1R" }), kinds: { R: hunter, P: walker }, first: 2, end: (p) => (count(p, 2) < 10 ? 1 : 0) }, ["Hare", "Hunters"]),
  "wolf-and-sheep": () => { const d = draughts(8, 1); return table({ geo: d.geo, start: Array.from({ length: 64 }, (_, i) => (i < 8 && i % 2 ? "2S" : i === 60 ? "1W" : "")), kinds: { W: { step: diag, leap: none }, S: { step: fwdDiag, leap: none } }, end: (p) => (p.b.some((c, i) => c === "1W" && i < 8) ? 1 : 0) }, ["Wolf", "Sheep"]); },
  kaooa: () => table({ geo: star(), start: Array(10).fill(""), kinds: { V: hunter, C: walker }, hand: [1, 7], drops: ["V", "C"], first: 2, single: true, end: caught(4) }, ["Vulture", "Crows"]),

  checkers: () => { const d = draughts(8, 3); return table({ geo: d.geo, start: d.start, kinds: { "": { step: fwdDiag, leap: fwdDiag }, K: { step: diag, leap: diag } }, must: true, promote: { at: d.far, to: "K", midway: "stop" } }); },
  alquerque: () => table({ geo: alq5, start: alqStart, kinds: { "": { step: fwdSide, leap: any } } }),
  "international-draughts": () => table(international(10, 4)),
  "brazilian-draughts": () => table(international(8, 3)),
  "canadian-draughts": () => table(international(12, 5)),
  "russian-draughts": () => { const d = draughts(8, 3); return table({ geo: d.geo, start: d.start, kinds: { "": { step: fwdDiag, leap: diag }, K: flying }, must: true, defer: true, promote: { at: d.far, to: "K", midway: "go" } }); },
  "italian-draughts": () => { const d = draughts(8, 3); return table({ geo: d.geo, start: d.start, kinds: { "": { step: fwdDiag, leap: fwdDiag }, K: { step: diag, leap: diag } }, must: true, most: true, spares: (a, b) => a === "" && b === "K", promote: { at: d.far, to: "K", midway: "stop" } }); },
  "turkish-draughts": () => table(turkish()),
  konane, surakarta,

  "sixteen-soldiers": () => { const geo = tipped("top", "bottom"); return table({ geo, start: halves(geo, [10, 11, 12, 13, 14]), kinds: men() }); },
  "lau-kata-kati": () => { const geo = butterfly(3); return table({ geo, start: halves(geo, [0]), kinds: men(), single: true }); },
  felli: () => { const geo = butterfly(2); return table({ geo, start: halves(geo, [0]), kinds: men(), single: true }); },
  peralikatuma: () => { const geo = tipped("top", "bottom", "left", "right"), mid = (i: number) => Math.abs(geo.pts[i][1] - geo.h / 2) < 1; return table({ geo, start: geo.pts.map(([x, y], i) => (i === 12 ? "" : mid(i) ? (x > geo.w / 2 ? "1" : "2") : y > geo.h / 2 ? "1" : "2")), kinds: men() }); },
  kharbaga: () => table({ geo: alq5, start: alqStart, kinds: { "": { step: fwd, leap: any }, K: { step: any, leap: any, fly: true } }, promote: { at: (s, i) => (s === 1 ? i < 5 : i > 19), to: "K", midway: "pass" } }),
  zamma: () => { const geo = lattice(9, 9, { diag: "even" }); return table({ geo, start: Array.from({ length: 81 }, (_, i) => (i === 40 ? "" : i < 40 ? "2" : "1")), kinds: { "": { step: fwd, leap: any }, K: { step: any, leap: any, fly: true } }, must: true, promote: { at: (s, i) => (s === 1 ? i < 9 : i > 71), to: "K", midway: "pass" } }); },
  pretwa: () => { const geo = rings(3, 6, 5); return table({ geo, start: geo.pts.map((_, i) => (i === 0 ? "" : (i - 1) % 6 < 3 ? "1" : "2")), kinds: men() }); },
  "gol-ekuish": () => { const geo = rings(7, 6, 2.9); return table({ geo, start: geo.pts.map((_, i) => (i === 0 ? "" : (i - 1) % 6 < 3 ? "1" : "2")), kinds: men() }); },
  choko: () => table({ geo: lattice(5, 5, { cells: "plain" }), start: Array(25).fill(""), kinds: men(ortho, ortho), hand: [12, 12], free: true, single: true }),
  yote: () => table({ geo: lattice(6, 5, { cells: "plain" }), start: Array(30).fill(""), kinds: men(ortho, ortho), hand: [12, 12], free: true, single: true, bonus: true }),
};
