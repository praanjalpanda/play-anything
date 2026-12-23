import { foe, fresh, lattice, own, raysOf, settle, setup, shape, type Geo, type Move, type Pos, type Row, type Side } from "./core";
import type { Table } from "./jumpers";

const step = (p: Pos, m: Move): Pos => { const b = [...p.b]; b[m.to] = b[m.from]; b[m.from] = ""; return { ...p, b, last: m, ply: p.ply + 1, quiet: p.quiet + 1, note: "" }; };
const put = (p: Pos, m: Move): Pos => { const b = [...p.b], hand: [number, number] = [...p.hand]; b[m.to] = String(p.turn); if (hand[p.turn - 1]) hand[p.turn - 1]--; return { ...p, b, hand, last: m, ply: p.ply + 1, quiet: 0, note: "" }; };
const spots = (p: Pos): Move[] => p.b.flatMap((c, i) => (c ? [] : [{ from: -1, to: i }]));
export const windows = (rows: Row[], n: number) => rows.flatMap(({ p }) => Array.from({ length: Math.max(0, p.length - n + 1) }, (_, i) => p.slice(i, i + n)));

type MillCfg = {
  geo: Geo; lines?: number[][]; men: number; mode: "mill" | "line" | "block"; fly?: "three" | "always"; start?: string[]; sides?: [string, string];
  protect?: boolean; early?: boolean; exact?: boolean; calm?: boolean; shut?: number; late?: boolean; may?: (p: Pos, m: Move) => boolean; notHome?: boolean;
};
// Three in a row: either it wins outright, or it lets you take a piece
function millGame(cfg: MillCfg): Table {
  const { geo } = cfg, lines = cfg.lines ?? windows(geo.rows, 3), n = (p: Pos, s: Side) => p.b.filter((c) => own(c) === s).length;
  const made = (b: string[], i: number) => lines.find((l) => l.includes(i) && l.every((q) => b[q] === b[i]) && !(cfg.exact && geo.rows.some((r) => {
    const a = r.p.indexOf(l[0]);
    return a >= 0 && r.p[a + 1] === l[1] && (b[r.p[a - 1]] === b[i] || b[r.p[a + 3]] === b[i]);
  })) && !(cfg.notHome && l.every((q) => cfg.start![q] === b[i])));
  const moves = (p: Pos): Move[] => {
    if (p.win) return [];
    const me = p.turn;
    if (p.x) {
      const all = p.b.flatMap((c, i) => (own(c) === foe(me) ? [i] : [])), open = all.filter((i) => !made(p.b, i));
      return (cfg.protect && open.length ? open : all).map((i) => ({ from: -1, to: i, cap: [i] }));
    }
    if (p.hand[me - 1]) return spots(p).filter((m) => m.to !== cfg.shut && !(cfg.calm && made(put(p, m).b, m.to)));
    const roam = cfg.fly === "always" || (cfg.fly === "three" && n(p, me) === 3);
    return p.b.flatMap((c, i) => own(c) !== me ? [] : (roam ? p.b.map((_, j) => j) : geo.rays[i].map((r) => r.p[0])).filter((j) => !p.b[j]).map((to) => ({ from: i, to })).filter((m) => cfg.may?.(p, m) ?? true));
  };
  const next = (p: Pos): Pos => {
    const q: Pos = { ...p, turn: foe(p.turn), x: p.x === 2 ? 3 : 0 };
    if (q.x) return { ...q, note: "Your turn to take one piece." };
    if (cfg.mode === "mill" && !q.hand[q.turn - 1] && n(q, q.turn) < 3) return { ...q, win: p.turn };
    return settle(q, moves, 120);
  };
  const play = (p: Pos, m: Move): Pos => {
    if (p.x) { const b = [...p.b], caps: [number, number] = [...p.caps]; b[m.to] = ""; caps[p.turn - 1]++; return next({ ...p, b, caps, last: undefined, ply: p.ply + 1, quiet: 0, note: "" }); }
    const placing = m.from < 0, q = placing ? put(p, m) : step(p, m), l = made(q.b, m.to);
    if (l && cfg.mode === "line") return { ...q, win: p.turn, line: l };
    if (l && cfg.mode === "mill" && (!placing || cfg.early) && n(q, foe(p.turn))) return { ...q, x: 1, note: "Three in a row. Take one of their pieces." };
    if (cfg.late && placing) {
      const seen = p.seen ?? (l ? [p.turn] : undefined);
      if (q.hand[0] + q.hand[1] === 0) return { ...q, seen, turn: (seen?.[0] ?? p.turn) as Side, x: 2, note: "All placed. Take one enemy piece each." };
      return next({ ...q, seen });
    }
    return next(q);
  };
  return { geo, sides: cfg.sides, rules: { start: () => fresh([...(cfg.start ?? Array(geo.pts.length).fill(""))], { hand: [cfg.men, cfg.men] }), moves, play } };
}

const squares = (n: number, diagonals: boolean): Geo => {
  const pts: [number, number][] = [], rows: Row[] = [], gap = 34 / Math.max(2, n), id = (s: number, k: number) => s * 8 + (k % 8);
  for (let s = 0; s < n; s++) {
    const a = 7 + s * gap, z = 100 - a;
    pts.push([a, a], [50, a], [z, a], [z, 50], [z, z], [50, z], [a, z], [a, 50]);
    [0, 2, 4, 6].forEach((k) => rows.push({ k: "o", p: [id(s, k), id(s, k + 1), id(s, k + 2)] }));
  }
  for (let k = 0; k < 8; k++) if (k % 2 || diagonals) rows.push({ k: k % 2 ? "o" : "d", p: Array.from({ length: n }, (_, s) => id(s, k)) });
  return shape(pts, rows, 100, 100, 4.6);
};
const three = (diag: boolean) => lattice(3, 3, { diag: diag ? "even" : "none" });
const picaria = (): Geo & { mid: number } => {
  const g = lattice(3, 3), pts: [number, number][] = [...g.pts, ...[[0, 0], [0, 1], [1, 0], [1, 1]].map(([r, c]): [number, number] => [g.pts[0][0] + c * 10 + 5, g.pts[0][1] + r * 10 + 5])];
  const d = (...p: number[]): Row => ({ k: "d", p });
  const rows = [...g.rows, d(0, 9, 4, 12, 8), d(2, 10, 4, 11, 6), d(1, 9, 3), d(1, 10, 5), d(3, 11, 7), d(5, 12, 7)];
  return { ...g, r: 2.4, pts, rows, rays: raysOf(pts, rows), mid: 4 };
};

const inRow = (w: number, h: number, n: number, drop = false, pairs = false): Table => {
  const geo = lattice(w, h, w > 10 ? { diag: "all" } : { diag: "all", cells: "plain" });
  const lines = windows(geo.rows, n), rows = geo.rows.map((r) => (r.k === "d" ? { ...r, hide: true } : r));
  const low = (p: Pos, c: number) => Array.from({ length: h }, (_, r) => (h - 1 - r) * w + c).find((i) => !p.b[i]) ?? -1;
  const holes = geo.pts.map(([x, y]) => ({ d: `M${x - 4.2} ${y}a4.2 4.2 0 1 0 8.4 0a4.2 4.2 0 1 0-8.4 0z`, tone: 1 }));
  return { geo: { ...geo, rows, r: w > 10 ? 4.3 : 4, ...(drop && { cells: holes, upright: true }) }, tap: drop ? (p, i) => low(p, i % w) : undefined, rules: {
    start: () => fresh(Array(w * h).fill("")),
    moves: (p) => p.win ? [] : drop ? Array.from({ length: w }, (_, c) => low(p, c)).filter((i) => i >= 0).map((to) => ({ from: -1, to })) : spots(p),
    play: (p, m) => {
      const q = put(p, m), l = lines.find((x) => x.includes(m.to) && x.every((i) => q.b[i] === q.b[m.to]));
      return { ...q, turn: pairs && q.ply % 2 === 0 ? p.turn : foe(p.turn), win: l ? p.turn : q.b.every(Boolean) ? 3 : 0, line: l };
    },
  } };
};

const flip = (): Table => {
  const geo = lattice(8, 8, { diag: "all", cells: "plain" }), n = (b: string[], s: Side) => b.filter((c) => own(c) === s).length;
  const turned = (b: string[], i: number, s: Side) => geo.rays[i].flatMap((r) => { const k = r.p.findIndex((j) => own(b[j]) !== foe(s)); return k > 0 && own(b[r.p[k]]) === s ? r.p.slice(0, k) : []; });
  const moves = (p: Pos): Move[] => p.win ? [] : spots(p).filter((m) => turned(p.b, m.to, p.turn).length);
  return { geo, tally: "discs", rules: { start: () => { const b = Array<string>(64).fill(""); b[27] = b[36] = "2"; b[28] = b[35] = "1"; return fresh(b, { caps: [2, 2] }); }, moves, play: (p, m) => {
    const q = put(p, m), all = turned(p.b, m.to, p.turn), b = [...q.b];
    all.forEach((i) => (b[i] = String(p.turn)));
    const r: Pos = { ...q, b, turn: foe(p.turn), caps: [n(b, 1), n(b, 2)] };
    if (moves(r).length) return r;
    const back: Pos = { ...r, turn: p.turn, note: "No move there, so the same side goes again." };
    if (moves(back).length) return back;
    return { ...r, win: r.caps[0] === r.caps[1] ? 3 : r.caps[0] > r.caps[1] ? 1 : 2, note: `${Math.max(...r.caps)} to ${Math.min(...r.caps)}.` };
  } } };
};

const go = (n: number, race = false): Table => {
  const geo = lattice(n, n), KOMI = 6.5;
  const group = (b: string[], i: number) => {
    const all = new Set([i]), air = new Set<number>(), todo = [i];
    while (todo.length) for (const { p: [j] } of geo.rays[todo.pop()!]) { if (!b[j]) air.add(j); else if (b[j] === b[i] && !all.has(j)) { all.add(j); todo.push(j); } }
    return { all, air };
  };
  const tryAt = (p: Pos, i: number) => {
    const b = [...p.b], dead = new Set<number>();
    b[i] = String(p.turn);
    for (const { p: [j] } of geo.rays[i]) if (own(b[j]) === foe(p.turn)) { const g = group(b, j); if (!g.air.size) g.all.forEach((k) => dead.add(k)); }
    dead.forEach((k) => (b[k] = ""));
    return group(b, i).air.size && b.join() !== p.prev ? { b, dead } : null;
  };
  const area = (b: string[]) => {
    const s = [0, 0, 0], seen = new Set<number>();
    b.forEach((c, i) => {
      if (c) return void s[own(c)]++;
      if (seen.has(i)) return;
      const region = [i], by = new Set<number>();
      seen.add(i);
      for (const k of region) for (const { p: [j] } of geo.rays[k]) { if (b[j]) by.add(own(b[j])); else if (!seen.has(j)) { seen.add(j); region.push(j); } }
      if (by.size === 1) s[[...by][0]] += region.length;
    });
    return [s[1], s[2] + KOMI];
  };
  return { geo, rules: {
    start: () => fresh(Array(n * n).fill("")), stopWord: "Pass", canStop: (p) => !p.win && !race,
    moves: (p) => p.win ? [] : spots(p).filter((m) => tryAt(p, m.to)),
    play: (p, m) => { const { b, dead } = tryAt(p, m.to)!, caps: [number, number] = [...p.caps]; caps[p.turn - 1] += dead.size; return { ...p, win: race && dead.size ? p.turn : 0, b, caps, prev: p.b.join(), last: m, ply: p.ply + 1, turn: foe(p.turn), x: 0, note: "" }; },
    stop: (p) => {
      if (!p.x) return { ...p, x: 1, turn: foe(p.turn), prev: p.b.join(), last: undefined, ply: p.ply + 1, note: "Passed. If the other side passes too, the game ends." };
      const [a, z] = area(p.b);
      return { ...p, win: a > z ? 1 : 2, note: `${Math.max(a, z)} to ${Math.min(a, z)}.` };
    },
  } };
};

const hex = (n: number): Table => {
  const R = 5.2, dx = R * Math.sqrt(3), pts: [number, number][] = [], M = 11;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) pts.push([M + c * dx + (r * dx) / 2, M + r * R * 1.5]);
  const at = (r: number, c: number) => (r < 0 || c < 0 || r >= n || c >= n ? -1 : r * n + c);
  const near = pts.map((_, i) => { const r = Math.floor(i / n), c = i % n; return [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0]].map(([a, b]) => at(r + a, c + b)).filter((j) => j >= 0); });
  const corner = ([x, y]: number[], k: number, s = R) => [x + s * Math.cos((Math.PI / 3) * k + Math.PI / 6), y + s * Math.sin((Math.PI / 3) * k + Math.PI / 6)].map((v) => v.toFixed(2)).join(" ");
  const bank = (cells: number[], ks: number[]) => cells.map((i) => `M${ks.map((k) => corner(pts[i], k, R * 1.18)).join("L")}`).join("");
  const line = Array.from({ length: n }, (_, k) => k);
  const geo: Geo = {
    w: M * 2 + (n - 1) * dx * 1.5, h: M * 2 + (n - 1) * R * 1.5, r: 3.7, pts, rows: [], rays: raysOf(pts, []),
    cells: pts.map((p) => ({ d: `M${[0, 1, 2, 3, 4, 5].map((k) => corner(p, k)).join("L")}z`, tone: 0 })),
    marks: [{ d: bank(line, [3, 4, 5]), tone: 1 }, { d: bank(line.map((k) => at(n - 1, k)), [0, 1, 2]), tone: 1 }, { d: bank(line.map((k) => at(k, 0)), [1, 2, 3]), tone: 2 }, { d: bank(line.map((k) => at(k, n - 1)), [4, 5, 0]), tone: 2 }],
  };
  const path = (b: string[], s: Side) => {
    const from = line.map((k) => (s === 1 ? at(0, k) : at(k, 0))).filter((i) => own(b[i]) === s), via = new Map<number, number>(from.map((i) => [i, -1]));
    for (const i of from) for (const j of near[i]) if (own(b[j]) === s && !via.has(j)) { via.set(j, i); from.push(j); }
    let end = from.find((i) => (s === 1 ? Math.floor(i / n) : i % n) === n - 1) ?? -1;
    const out: number[] = [];
    while (end >= 0) { out.push(end); end = via.get(end)!; }
    return out;
  };
  return { geo, rules: { start: () => fresh(Array(n * n).fill("")), moves: (p) => (p.win ? [] : spots(p)), play: (p, m) => { const q = put(p, m), l = path(q.b, p.turn); return { ...q, turn: foe(p.turn), win: l.length ? p.turn : 0, line: l }; } } };
};

// Move your whole army into the enemy camp, stepping or hopping over anything
const migrate = (geo: Geo, camps: [number[], number[]], hop: boolean): Table => {
  const start = () => fresh(geo.pts.map((_, i) => (camps[0].includes(i) ? "1" : camps[1].includes(i) ? "2" : "")));
  const from = (p: Pos, i: number) => {
    const out = new Set(geo.rays[i].map((r) => r.p[0]).filter((j) => !p.b[j])), todo = [i], been = new Set([i]);
    if (hop) while (todo.length) for (const { p: r } of geo.rays[todo.pop()!]) if (r.length > 1 && p.b[r[0]] && r[0] !== i && (!p.b[r[1]] || r[1] === i) && !been.has(r[1])) { been.add(r[1]); out.add(r[1]); todo.push(r[1]); }
    out.delete(i);
    return [...out];
  };
  const moves = (p: Pos): Move[] => (p.win ? [] : p.b.flatMap((c, i) => (own(c) === p.turn ? from(p, i).map((to) => ({ from: i, to })) : [])));
  return { geo, rules: { start, moves, play: (p, m) => {
    const q: Pos = { ...step(p, m), turn: foe(p.turn) }, goal = camps[2 - p.turn];
    return goal.every((i) => own(q.b[i]) === p.turn) ? { ...q, win: p.turn, line: goal } : settle(q, moves, 600);
  } } };
};
const square = (diag: boolean, home: (r: number, c: number) => boolean) => {
  const geo = lattice(8, 8, { diag: diag ? "all" : "none", cells: "plain" }), cells = geo.pts.map((_, i) => i).filter((i) => home(7 - (i >> 3), i % 8)), away = cells.map((i) => 63 - i);
  return migrate({ ...geo, cells: geo.cells!.map((c, i) => ({ ...c, tone: cells.includes(i) || away.includes(i) ? 1 : 0 })) }, [cells, away], true);
};
const chineseCheckers = (): Table => {
  const id = new Map<string, number>(), pts: [number, number][] = [], N = 4, camp: [number[], number[]] = [[], []];
  for (let r = -2 * N; r <= 2 * N; r++) for (let q = -2 * N; q <= 2 * N; q++) {
    const s = -q - r;
    if (!((q <= N && r <= N && s <= N) || (q >= -N && r >= -N && s >= -N))) continue;
    if (r > N) camp[0].push(pts.length);
    if (r < -N) camp[1].push(pts.length);
    id.set(`${q},${r}`, pts.length);
    pts.push([60 + (q + r / 2) * 8, 66 + r * 6.93]);
  }
  const rows: Row[] = [];
  for (const [dq, dr] of [[1, 0], [0, 1], [1, -1]]) for (const [key, i] of id) {
    const [q, r] = key.split(",").map(Number);
    if (id.has(`${q - dq},${r - dr}`)) continue;
    const run = [i];
    for (let k = 1; id.has(`${q + dq * k},${r + dr * k}`); k++) run.push(id.get(`${q + dq * k},${r + dr * k}`)!);
    if (run.length > 1) rows.push({ k: "o", p: run });
  }
  return migrate({ ...shape(pts, rows, 120, 132, 3.3) }, camp, true);
};
const fiveKono = (): Table => {
  const g = lattice(5, 5), d = lattice(5, 5, { ortho: false, diag: "all" });
  return migrate({ ...g, rays: d.rays }, [[20, 21, 22, 23, 24, 15, 19], [0, 1, 2, 3, 4, 5, 9]], false);
};

const fourKono = (): Table => {
  const geo = lattice(4, 4), n = (p: Pos, s: Side) => p.b.filter((c) => own(c) === s).length;
  const moves = (p: Pos): Move[] => p.win ? [] : p.b.flatMap((c, i) => own(c) !== p.turn ? [] : geo.rays[i].flatMap((r): Move[] => !p.b[r.p[0]] ? [{ from: i, to: r.p[0] }] : own(p.b[r.p[0]]) === p.turn && r.p.length > 1 && own(p.b[r.p[1]]) === foe(p.turn) ? [{ from: i, to: r.p[1], cap: [r.p[1]] }] : []));
  return { geo, rules: { start: () => fresh(setup("22222222 11111111")), moves, play: (p, m) => {
    const caps: [number, number] = [...p.caps];
    if (m.cap) caps[p.turn - 1]++;
    const q: Pos = { ...step(p, m), caps, turn: foe(p.turn), quiet: m.cap ? 0 : p.quiet + 1 };
    return n(q, q.turn) < 2 ? { ...q, win: p.turn } : settle(q, moves, 80);
  } } };
};

const torere = (): Table => {
  const pts: [number, number][] = [[50, 50], ...Array.from({ length: 8 }, (_, k): [number, number] => [50 + 40 * Math.cos((Math.PI * (2 * k + 1)) / 8), 50 + 40 * Math.sin((Math.PI * (2 * k + 1)) / 8)])];
  const ring = [1, 2, 3, 4, 5, 6, 7, 8], geo = shape(pts, [...ring.map((k): Row => ({ k: "o", p: [0, k] })), { k: "o", p: ring, loop: true }], 100, 100, 7);
  geo.rows = [...geo.rows, { k: "o", p: [8, 1] }];
  const beside = (p: Pos, i: number) => [((i + 6) % 8) + 1, (i % 8) + 1].some((j) => own(p.b[j]) === foe(p.turn));
  return millGame({ geo, men: 0, mode: "block", lines: [], start: ["", ..."11112222"], may: (p, m) => m.to !== 0 || beside(p, m.from) });
};

const nim = (): Table => {
  const heaps = [1, 3, 5, 7], pts = heaps.flatMap((n, r) => Array.from({ length: n }, (_, k): [number, number] => [50 + (k - (n - 1) / 2) * 12.5, 14 + r * 22])), heap = heaps.flatMap((n, r) => Array<number>(n).fill(r));
  const geo: Geo = { ...shape(pts, [], 100, 94, 5), cells: [] };
  const after = (p: Pos, i: number) => p.b.flatMap((c, j) => (c && heap[j] === heap[i] && j >= i ? [j] : []));
  return { geo, tally: "taken", sides: ["Near player", "Far player"], rules: { start: () => fresh(pts.map(() => "1")), moves: (p) => p.win ? [] : p.b.flatMap((c, i) => (c ? [{ from: -1, to: i, cap: after(p, i) }] : [])), play: (p, m) => {
    const b = [...p.b], caps: [number, number] = [...p.caps];
    m.cap!.forEach((i) => (b[i] = ""));
    caps[p.turn - 1] += m.cap!.length;
    return { ...p, b, caps, turn: foe(p.turn), ply: p.ply + 1, win: b.some(Boolean) ? 0 : foe(p.turn), note: b.some(Boolean) ? "" : "Whoever takes the last one loses." };
  } } };
};

const solitaire = (): Table => {
  const geo = lattice(7, 7, { has: (r, c) => (r > 1 && r < 5) || (c > 1 && c < 5) });
  const moves = (p: Pos): Move[] => p.win ? [] : p.b.flatMap((c, i) => (c ? geo.rays[i].filter((r) => r.p.length > 1 && p.b[r.p[0]] && !p.b[r.p[1]]).map((r) => ({ from: i, to: r.p[1], cap: [r.p[0]] })) : []));
  return { geo, solo: true, tally: "removed", sides: ["You", "The board"], rules: { start: () => fresh(geo.pts.map((_, i) => (i === 16 ? "" : "1"))), moves, play: (p, m) => {
    const q = step(p, m), b = [...q.b];
    b[m.cap![0]] = "";
    const r: Pos = { ...q, b, caps: [p.caps[0] + 1, 0] }, left = b.filter(Boolean).length;
    return moves(r).length ? r : { ...r, win: left === 1 ? 1 : 2, note: left === 1 ? "One peg left. Solved." : `${left} pegs left.` };
  } } };
};

const fanorona = (): Table => {
  const geo = lattice(9, 5, { diag: "even" }), M = ["1", "2", "1", "2", "", "1", "2", "1", "2"];
  const strikes = (p: Pos, i: number): Move[] => geo.rays[i].flatMap((ray): Move[] => {
    const to = ray.p[0], me = p.turn;
    if (p.b[to] || (p.chain >= 0 && (p.seen!.includes(to) || (p.last && geo.rays[p.last.from].some((r) => r.p[0] === p.last!.to && r.k === ray.k && r.up === ray.up && r.rt === ray.rt))))) return [];
    const run = (l: number[]) => { const k = l.findIndex((j) => own(p.b[j]) !== foe(me)); return k < 0 ? l : l.slice(0, k); };
    const ahead = run(ray.p.slice(1)), behind = run(geo.rays[i].find((r) => r.k === ray.k && r.up === -ray.up && r.rt === -ray.rt)?.p ?? []);
    return [...(ahead.length ? [{ from: i, to, cap: ahead, tag: `Take the ${ahead.length} ahead` }] : []), ...(behind.length ? [{ from: i, to, cap: behind, tag: `Take the ${behind.length} behind` }] : [])];
  });
  const moves = (p: Pos): Move[] => {
    if (p.win) return [];
    if (p.chain >= 0) return strikes(p, p.chain);
    const mine = p.b.flatMap((c, i) => (own(c) === p.turn ? [i] : [])), hits = mine.flatMap((i) => strikes(p, i));
    return hits.length ? hits : mine.flatMap((i) => geo.rays[i].filter((r) => !p.b[r.p[0]]).map((r) => ({ from: i, to: r.p[0] })));
  };
  const end = (p: Pos): Pos => { const q: Pos = { ...p, chain: -1, seen: [], turn: foe(p.turn) }; return q.b.some((c) => own(c) === q.turn) ? settle(q, moves, 100) : { ...q, win: p.turn }; };
  return { geo, rules: { start: () => fresh(Array.from({ length: 45 }, (_, i) => (i < 18 ? "2" : i > 26 ? "1" : M[i - 18])), { seen: [] }), moves, canStop: (p) => p.chain >= 0, stop: (p) => end({ ...p, note: "" }), play: (p, m) => {
    const q = step(p, m);
    if (!m.cap) return end(q);
    const b = [...q.b], caps: [number, number] = [...p.caps];
    m.cap.forEach((i) => (b[i] = ""));
    caps[p.turn - 1] += m.cap.length;
    const r: Pos = { ...q, b, caps, quiet: 0, chain: m.to, seen: [...(p.seen ?? []), m.from] };
    return b.some((c) => own(c) === foe(p.turn)) && strikes(r, m.to).length ? r : end(r);
  } } };
};

export const PLACERS: Record<string, () => Table> = {
  "tic-tac-toe": () => inRow(3, 3, 3), gomoku: () => inRow(15, 15, 5), "four-in-a-row": () => inRow(7, 6, 4, true), connect6: () => inRow(19, 19, 6, false, true),
  flip, go: () => go(9), "atari-go": () => go(9, true), hex: () => hex(11), fanorona,
  "nine-mens-morris": () => millGame({ geo: squares(3, false), men: 9, mode: "mill", fly: "three", protect: true, early: true }),
  morabaraba: () => millGame({ geo: squares(3, true), men: 12, mode: "mill", fly: "three", protect: true, early: true }),
  shax: () => millGame({ geo: squares(3, false), men: 12, mode: "mill", late: true }),
  "six-mens-morris": () => millGame({ geo: squares(2, false), men: 6, mode: "mill", protect: true, early: true }),
  "twelve-mens-morris": () => millGame({ geo: squares(4, false), men: 12, mode: "mill", fly: "three", protect: true, early: true }),
  dara: () => millGame({ geo: lattice(6, 5), men: 12, mode: "mill", calm: true, exact: true }),
  achi: () => millGame({ geo: three(true), men: 4, mode: "line" }),
  tapatan: () => millGame({ geo: three(true), men: 3, mode: "line" }),
  "nine-holes": () => millGame({ geo: three(false), men: 3, mode: "line", fly: "always" }),
  "tant-fant": () => millGame({ geo: three(true), men: 0, mode: "line", start: setup("222 ... 111"), notHome: true }),
  picaria: () => { const g = picaria(); return millGame({ geo: g, men: 3, mode: "line", shut: g.mid }); },
  "pong-hau-ki": () => millGame({ geo: shape([[15, 15], [85, 15], [50, 50], [15, 85], [85, 85]], [{ k: "d", p: [0, 2] }, { k: "d", p: [1, 2] }, { k: "d", p: [3, 2] }, { k: "d", p: [4, 2] }, { k: "o", p: [0, 3] }, { k: "o", p: [1, 4] }, { k: "o", p: [3, 4] }], 100, 100, 8), men: 0, mode: "block", lines: [], start: ["2", "2", "", "1", "1"] }),
  "mu-torere": torere, "four-field-kono": fourKono, "five-field-kono": fiveKono,
  ugolki: () => square(false, (r, c) => r < 3 && c < 3), halma: () => square(true, (r, c) => r + c < 4), "chinese-checkers": chineseCheckers,
  nim, "peg-solitaire": solitaire,
};
