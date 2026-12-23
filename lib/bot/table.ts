import { foe, kind, own, type Geo, type Move, type Pos, type Side } from "@/lib/table/core";
import { JUMPERS, type Table } from "@/lib/table/jumpers";
import { MODERNS } from "@/lib/table/modern";
import { PLACERS, windows } from "@/lib/table/place";
import { TRAPS } from "@/lib/table/trap";
import { WARS } from "@/lib/table/war";
import type { Brain } from "./search";

const STOP: Move = { from: -2, to: -2 };
export const keyOf = (p: Pos) => `${p.b.join()}|${p.turn}${p.chain}${p.x ?? 0}|${p.hand}|${p.held ? JSON.stringify(p.held) : ""}`;
export const stops = (m: Move) => m.from === -2;
type Value = (p: Pos) => number;
type Traits = Partial<Brain<Pos, Move>> & { value: Value };

const count = (p: Pos, s: Side, k?: string) => p.b.reduce((n, c) => n + (own(c) === s && (k === undefined || kind(c) === k) ? 1 : 0), 0);
const lead = (f: (s: Side) => number) => f(1) - f(2);
const freedom = (t: Table, p: Pos, s: Side) => t.rules.moves({ ...p, turn: s, chain: -1, x: 0 }).length;
const steps = (geo: Geo, from: number[], open: (i: number) => boolean) => {
  const far = new Map(from.map((i) => [i, 0])), todo = [...from];
  for (const i of todo) for (const { p: [j] } of geo.rays[i]) if (!far.has(j) && open(j)) { far.set(j, far.get(i)! + 1); todo.push(j); }
  return far;
};
const taking = (p: Pos, m: Move) => m.cap?.length ?? (p.b[m.to] ? 1 : 0);

// ---- jumping games: men, kings, how far up the board, and room to move
const BIG = new Set(["zamma", "canadian-draughts", "international-draughts", "gol-ekuish", "peralikatuma", "sixteen-soldiers"]);
const jumping = (id: string, t: Table): Traits => {
  const crowns = /draughts|checkers|kharbaga|zamma/.test(id), flies = !/^(checkers|italian)/.test(id), room = BIG.has(id) || crowns ? 0 : 0.03, h = t.geo.h, w = t.geo.w;
  const spot = t.geo.pts.map(([x, y]) => [((h - y) / h) * 0.14 - Math.abs(x / w - 0.5) * 0.06, (y / h) * 0.14 - Math.abs(x / w - 0.5) * 0.06]);
  return { hot: taking, value: (p) => {
    let v = p.hand[0] - p.hand[1];
    p.b.forEach((c, i) => {
      if (!c || p.dead.includes(i)) return;
      const s = own(c) as Side, worth = kind(c) === "K" ? (flies ? 3 : 1.5) : 1 + (crowns ? spot[i][s - 1] : 0);
      v += s === 1 ? worth : -worth;
    });
    return v + (room ? room * (freedom(t, p, 1) - freedom(t, p, 2)) : 0);
  } };
};

// ---- hunts: the hunter wants prey and room, the pack wants to hem it in
const hunting = (id: string, t: Table): Traits => {
  const { geo } = t, whole = t.rules.start(), pack = count(whole, 2) + whole.hand[1];
  const value: Value = (p) => {
    const hunters = p.b.flatMap((c, i) => (own(c) === 1 ? [i] : []));
    let v = (pack - count(p, 2) - p.hand[1]) * 2.4;
    for (const i of hunters) {
      const near = geo.rays[i].filter((r) => !p.b[r.p[0]]).length, leaps = geo.rays[i].filter((r) => own(p.b[r.p[0]] ?? "") === 2 && r.p.length > 1 && !p.b[r.p[1]]).length;
      v += near * 0.12 + leaps * 0.25 - (near + leaps ? 0 : 1.6);
    }
    const land = steps(geo, hunters, (i) => !p.b[i]).size;
    v += land * 0.05;
    if (id === "asalto" || id === "fox-and-geese") p.b.forEach((c, i) => { if (own(c) === 2) v -= (geo.pts[i][1] / geo.h) * 0.12; });
    return v;
  };
  if (id === "wolf-and-sheep") return { value: (p) => {
    const wolf = p.b.indexOf("1W"), way = steps(geo, [wolf], (i) => !p.b[i]), out = [...way].filter(([i]) => i < 8).map(([, n]) => n), flock = p.b.flatMap((c, i) => (c === "2S" ? [Math.floor(i / 8)] : []));
    return (out.length ? 6 - Math.min(...out) * 0.5 : -4 + way.size * 0.1) + (Math.max(...flock) - Math.min(...flock)) * 0.5;
  } };
  if (id === "hare-and-hounds") return { value: (p) => {
    const hare = p.b.findIndex((c) => own(c) === 2), x = geo.pts[hare][0], packX = p.b.flatMap((c, i) => (own(c) === 1 ? [geo.pts[i][0]] : []));
    return -geo.rays[hare].filter((r) => !p.b[r.p[0]]).length * 0.5 - packX.filter((v) => v >= x).length * 2 - p.quiet * 0.04 + packX.reduce((a, v) => a + (v < x ? 0.2 : 0), 0);
  } };
  return { hot: (p, m) => (p.turn === 1 ? taking(p, m) : 0), value };
};

// ---- sandwich captures; with a king, how many slides he is from safety
const trapping = (id: string, t: Table): Traits => {
  const { geo } = t, whole = t.rules.start(), n = Math.round(Math.sqrt(geo.pts.length)), king = whole.b.indexOf("2K");
  if (king < 0) return { value: (p) => lead((s) => count(p, s) + p.hand[s - 1]) + (p.hand[0] + p.hand[1] ? 0 : 0.02 * (freedom(t, p, 1) - freedom(t, p, 2))) + middle(geo, p) * 0.05 };
  const corner = id === "hnefatafl" || id === "brandub", slow = id === "ard-ri", even = count(whole, 1) / (count(whole, 2) - 1);
  const goal = (i: number) => (corner ? [0, n - 1, n * (n - 1), n * n - 1].includes(i) : i < n || i >= n * (n - 1) || i % n === 0 || i % n === n - 1);
  return { value: (p) => {
    const k = p.b.indexOf("2K");
    if (k < 0) return 50;
    const far = new Map([[k, 0]]), todo = [k];
    let out = 0, ways = 0;
    for (const i of todo) {
      const d = far.get(i)! + 1;
      if (d > (slow ? 6 : 3)) break;
      for (const { p: line } of geo.rays[i]) for (const j of line) {
        if (p.b[j]) break;
        if (goal(j) && (!out || d === out)) { out = d; ways++; }
        if (!far.has(j)) { far.set(j, d); todo.push(j); }
        if (slow) break;
      }
    }
    const beset = geo.rays[k].filter((r) => own(p.b[r.p[0]]) === 1).length;
    return count(p, 1) - (count(p, 2) - 1) * even + beset * 0.5 - geo.rays[k].filter((r) => !p.b[r.p[0]]).length * 0.15
      - (out === 1 ? (p.turn === 2 || ways > 1 ? 40 : 3) : out ? (slow ? 4 : 2.4) / out + Math.min(ways, 6) * 0.15 : -1.5);
  } };
};
const middle = (geo: Geo, p: Pos) => p.b.reduce((v, c, i) => { if (!c) return v; const d = Math.hypot(geo.pts[i][0] / geo.w - 0.5, geo.pts[i][1] / geo.h - 0.5); return v + (own(c) === 1 ? -d : own(c) === 2 ? d : 0); }, 0);

// ---- chess and its relatives
const WORTH: Record<string, number> = { P: 1, N: 3, B: 3.2, R: 5, Q: 9, F: 1.4, E: 1.3 };
const THAI: Record<string, number> = { ...WORTH, S: 2.4 }, CHINESE: Record<string, number> = { A: 2, E: 2, H: 4.2, R: 9, C: 4.6, Z: 1, "Z+": 2 };
const SHOGI: Record<string, number> = { P: 1, L: 3, N: 3.4, S: 5, G: 5.6, B: 8, R: 10, "P+": 4.2, "L+": 4.6, "N+": 4.8, "S+": 5.3, "B+": 10.5, "R+": 12.5 };
const warring = (id: string, t: Table): Traits => {
  const { geo } = t, w = new Set(geo.pts.map((q) => q[0])).size, h = geo.pts.length / w, eastern = /shogi/.test(id), chinese = id === "xiangqi";
  const worth = eastern ? SHOGI : chinese ? CHINESE : id === "makruk" ? THAI : WORTH, modern = id === "chess";
  const mid = geo.pts.map((_, i) => 1 - (Math.abs((i % w) - (w - 1) / 2) / w + Math.abs(Math.floor(i / w) - (h - 1) / 2) / h));
  const value: Value = (p) => {
    let v = 0, big = 0;
    const kings = [-1, -1], heavy = [0, 0];
    p.b.forEach((c, i) => {
      if (!c) return;
      const s = own(c), k = kind(c), me = s === 1 ? 1 : -1;
      if (k === "K") { kings[s - 1] = i; return; }
      const val = worth[k] ?? 0, r = Math.floor(i / w), up = s === 1 ? h - 1 - r : r;
      heavy[s - 1] += val;
      if (k !== "P" && k !== "Z") big += val;
      v += me * (val + (k === "P" || k === "Z" ? up * 0.05 + mid[i] * 0.12 : k === "N" || k === "H" ? mid[i] * 0.5 : k === "B" ? mid[i] * 0.35 : k === "R" ? 0 : mid[i] * 0.15) - (modern && up === 0 && (k === "N" || k === "B") ? 0.25 : 0));
    });
    if (p.held) for (const key in p.held) v += (own(key) === 1 ? 1.12 : -1.12) * p.held[key] * (worth[kind(key)] ?? 0);
    const [a, z] = kings, at = (i: number) => [i % w, Math.floor(i / w)];
    if (a >= 0 && z >= 0) {
      const [ax, ay] = at(a), [zx, zy] = at(z);
      if (eastern) p.b.forEach((c, i) => { if (c && kind(c) !== "K" && kind(c) !== "P") { const [x, y] = at(i), [tx, ty] = own(c) === 1 ? [zx, zy] : [ax, ay]; v += (own(c) === 1 ? -1 : 1) * Math.max(Math.abs(x - tx), Math.abs(y - ty)) * 0.06; } });
      else if (!chinese) {
        if (big > (w > 6 ? 24 : 16)) v += ((h - 1 - ay) * -0.25 + zy * 0.25) + (modern ? (ax > 5 || ax < 3 ? 0.35 : 0) - (zx > 5 || zx < 3 ? 0.35 : 0) : 0) + (modern ? shelter(p.b, a, 1) - shelter(p.b, z, 2) : 0);
        else {
          v += (mid[a] - mid[z]) * 0.4;
          // with a clear lead, push the bare king to the edge and walk ours over
          const up = Math.sign(heavy[0] - heavy[1]);
          if (Math.abs(heavy[0] - heavy[1]) > 2) v += up * ((1 - mid[up > 0 ? z : a]) * 1.2 - (Math.abs(ax - zx) + Math.abs(ay - zy)) * 0.07);
        }
      }
    }
    return v;
  };
  const shelter = (b: string[], i: number, s: Side) => [-1, 0, 1].reduce((n, d) => n + ((i % 8) + d >= 0 && (i % 8) + d < 8 && b[i + (s === 1 ? -8 : 8) + d] === s + "P" ? 0.14 : 0), 0);
  const hot = (p: Pos, m: Move) => { const prey = p.b[m.to], up = m.tag && m.tag !== "Don't promote" ? 5 : 0; return prey ? (kind(prey) === "K" ? 1000 : 10 + (worth[kind(prey)] ?? 3) - (worth[kind(p.b[m.from])] ?? 0) / 20) + up : m.tag === "Queen" ? 8 : 0; };
  if (id === "antichess") return { hot, moves: t.quick!.moves, play: t.quick!.play, stuckWins: true, value: (p) => -lead((s) => p.b.reduce((n, c) => n + (own(c) === s ? 1 + (worth[kind(c)] ?? 3) * 0.05 : 0), 0)) };
  const draw = ["chess", "chaturanga", "makruk", "los-alamos-chess"].includes(id);
  return { hot, value, moves: t.quick!.moves, play: t.quick!.play, stale: draw ? (p) => !t.quick!.checked(p) : undefined, rank: (p, m) => (m.drop ? -1 : mid[m.to] - mid[m.from]) };
};

// ---- lines: count every window that only one side has touched
const lining = (t: Table, n: number, pair: boolean, width?: number): Traits => {
  const lines = windows(t.geo.rows, n), through = t.geo.pts.map((_, i) => lines.filter((l) => l.includes(i))), W = [0, 0.05, 0.3, 1.5, 6, 20, 60].map((v, k) => (n < 5 ? v * 1.6 : v) * (k ? 1 : 0));
  const tally = (p: Pos, l: number[]) => { let a = 0, z = 0; for (const i of l) { const c = p.b[i]; if (c === "1") a++; else if (c) z++; } return [a, z]; };
  const near = (p: Pos) => {
    const out = new Set<number>();
    p.b.forEach((c, i) => { if (c) for (const r of t.geo.rays[i]) for (const j of r.p.slice(0, 2)) if (!p.b[j]) out.add(j); });
    return out;
  };
  const middlePt = Math.floor(t.geo.pts.length / 2), rank = (p: Pos, m: Move) => through[m.to].reduce((v, l) => { const [a, z] = tally(p, l), [mine, his] = p.turn === 1 ? [a, z] : [z, a]; return v + (his ? 0 : W[mine + 1] - W[mine] + (mine + 1 >= n ? 500 : 0)) + (mine ? 0 : (W[his + 1] - W[his]) * 0.9 + (his + 1 >= n ? 200 : 0)); }, 0);
  return {
    width, rank,
    moves: width ? (p) => { if (p.win) return []; const l = near(p); return l.size ? [...l].map((to) => ({ from: -1, to })) : [{ from: -1, to: middlePt }]; } : undefined,
    value: (p) => {
      let v = 0;
      const left = pair && p.ply % 2 === 1 ? 2 : 1, most = [0, 0], open = [0, 0];
      for (const l of lines) {
        const [a, z] = tally(p, l);
        if (a && !z) { v += W[a]; if (a > most[0]) most[0] = a; if (a >= n - (pair ? 2 : 1)) open[0]++; }
        else if (z && !a) { v -= W[z]; if (z > most[1]) most[1] = z; if (z >= n - (pair ? 2 : 1)) open[1]++; }
      }
      const me = p.turn - 1, up = me ? -1 : 1;
      if (most[me] >= n - left) return up * 900;
      if (open[1 - me] > (pair ? 3 : 1)) return v - up * 40;
      return v;
    },
  };
};

const mills = (t: Table, n: number): Traits => {
  const lines = windows(t.geo.rows, 3), big = n > 5;
  return { rank: (p, m) => (p.x ? 1 : 0) + t.geo.rays[m.to].length * 0.1, value: (p) => {
    let v = 0;
    if (big) v += lead((s) => count(p, s) + p.hand[s - 1]) * 1.5;
    for (const l of lines) { const a = l.filter((i) => p.b[i] === "1").length, z = l.filter((i) => p.b[i] === "2").length; if (!z) v += [0, 0.04, 0.3, big ? 0.6 : 0][a]; if (!a) v -= [0, 0.04, 0.3, big ? 0.6 : 0][z]; }
    if (p.x) v += p.turn === 1 ? 1.4 : -1.4;
    return v + (p.hand[0] + p.hand[1] ? 0 : 0.05 * lead((s) => p.b.reduce((k, c, i) => k + (own(c) === s ? t.geo.rays[i].filter((r) => !p.b[r.p[0]]).length : 0), 0)));
  } };
};

const CORNER = [0, 7, 56, 63], flipping = (t: Table): Traits => {
  const worth = Array.from({ length: 64 }, (_, i) => { const r = Math.min(i >> 3, 7 - (i >> 3)), c = Math.min(i % 8, 7 - (i % 8)), [a, b] = [Math.min(r, c), Math.max(r, c)]; return [[10, -2, 1, 0.6], [0, -4, -0.3, -0.2], [0, 0, 0.2, 0.1], [0, 0, 0, 0.1]][a][b]; });
  const mine = (i: number) => CORNER.find((c) => Math.abs((c >> 3) - (i >> 3)) <= 1 && Math.abs((c % 8) - (i % 8)) <= 1);
  return { rank: (_, m) => worth[m.to], value: (p) => {
    const left = p.b.filter((c) => !c).length;
    if (left < 9) return (p.caps[0] - p.caps[1]) * 0.6;
    let v = 0;
    p.b.forEach((c, i) => { if (c) { const near = mine(i), w = near !== undefined && near !== i && p.b[near] ? 0.5 : worth[i]; v += own(c) === 1 ? w : -w; } });
    return v + 0.45 * (freedom(t, p, 1) - freedom(t, p, 2)) - (left > 20 ? 0.04 * (p.caps[0] - p.caps[1]) : 0);
  } };
};

// ---- crossing races: total distance still to walk, and stragglers cost extra
const crossing = (t: Table): Traits => {
  const { geo } = t, first = t.rules.start().b, camps = [1, 2].map((s) => first.flatMap((c, i) => (own(c) === s ? [i] : []))), goals = [camps[1], camps[0]];
  const far = geo.pts.map((_, i) => steps(geo, [i], () => true)), tip = goals.map((g, s) => g.reduce((a, b) => { const d = (i: number) => camps[s].reduce((n, j) => n + (far[i].get(j) ?? 20), 0); return d(b) > d(a) ? b : a; }));
  const walk = (p: Pos, s: Side) => {
    const goal = goals[s - 1], gaps = goal.filter((i) => own(p.b[i]) !== s), end = tip[s - 1];
    let v = 0, late = 0;
    p.b.forEach((c, i) => {
      if (own(c) !== s) return;
      const d = goal.includes(i) ? (far[i].get(end) ?? 20) * 0.25 : Math.min(...gaps.map((j) => far[i].get(j) ?? 20)) + 1 + (far[i].get(end) ?? 20) * 0.4;
      v += d;
      late = Math.max(late, d);
    });
    return v + late * 0.35;
  };
  return { value: (p) => (walk(p, 2) - walk(p, 1)) * 0.5, rank: (p, m) => { const e = tip[p.turn - 1]; return (far[m.from].get(e) ?? 20) - (far[m.to].get(e) ?? 20); }, width: 16 };
};

const roomy = (t: Table, k = 0.4): Traits => ({ value: (p) => k * (freedom(t, p, 1) - freedom(t, p, 2)) });
const OWN: Record<string, (t: Table) => Traits> = {
  "tic-tac-toe": (t) => lining(t, 3, false), "four-in-a-row": (t) => lining(t, 4, false), gomoku: (t) => lining(t, 5, false, 14), connect6: (t) => lining(t, 6, true, 12),
  flip: flipping, ugolki: crossing, halma: crossing, "chinese-checkers": crossing, "five-field-kono": crossing, konane: (t) => ({ ...roomy(t, 0.5) }),
  "nine-mens-morris": (t) => mills(t, 9), morabaraba: (t) => mills(t, 12), shax: (t) => mills(t, 12), "six-mens-morris": (t) => mills(t, 6), "twelve-mens-morris": (t) => mills(t, 12), dara: (t) => mills(t, 12),
  achi: (t) => mills(t, 4), tapatan: (t) => mills(t, 3), "nine-holes": (t) => mills(t, 3), "tant-fant": (t) => mills(t, 3), picaria: (t) => mills(t, 3),
  "pong-hau-ki": (t) => roomy(t), "mu-torere": (t) => roomy(t), "four-field-kono": (t) => ({ hot: taking, value: (p) => lead((s) => count(p, s)) + 0.03 * (freedom(t, p, 1) - freedom(t, p, 2)) }),
  fanorona: (t) => ({ hot: taking, value: (p) => lead((s) => count(p, s)) + middle(t.geo, p) * 0.05 }),
  // whoever leaves an odd-one-out sum of zero is winning, so nim and chomp are searched to the end
  nim: () => ({ value: () => 0 }), chomp: () => ({ value: () => 0 }), hexapawn: (t) => roomy(t),
  breakthrough: () => ({ hot: taking, value: (p) => lead((s) => p.b.reduce((v, c, i) => { if (own(c) !== s) return v; const up = s === 1 ? 7 - (i >> 3) : i >> 3; return v + 1 + up * up * 0.03 + (up === 0 ? 0.15 : 0); }, 0)), rank: (p, m) => (p.turn === 1 ? 7 - (m.to >> 3) : m.to >> 3) }),
  "lines-of-action": (t) => ({ value: (p) => lead((s) => {
    const all = p.b.flatMap((c, i) => (own(c) === s ? [i] : [])), x = all.reduce((a, i) => a + (i % 8), 0) / all.length, y = all.reduce((a, i) => a + (i >> 3), 0) / all.length, left = new Set(all);
    let groups = 0;
    for (const i of all) if (left.has(i)) { groups++; const todo = [i]; left.delete(i); for (const j of todo) for (const { p: [k] } of t.geo.rays[j]) if (left.delete(k)) todo.push(k); }
    return -all.reduce((a, i) => a + Math.max(Math.abs((i % 8) - x), Math.abs((i >> 3) - y)), 0) * (3 / all.length) - groups * 0.5;
  }) }),
  clobber: (t) => ({ value: (p) => { const free = (s: Side) => p.b.reduce((n, c, i) => n + (own(c) === s && t.geo.rays[i].some((r) => own(p.b[r.p[0]]) === foe(s)) ? 1 : 0), 0); return free(1) - free(2) + (p.turn === 1 ? 0.2 : -0.2); } }),
  domineering: (t) => ({ value: (p) => {
    // a gap the other side can't fill is worth a whole move later
    const safe = (s: Side) => { let n = 0; const seen = new Set<number>(), d = s === 1 ? 8 : 1, o = s === 1 ? 1 : 8, ok = (i: number, by: number) => i + by < 64 && (by === 8 || i % 8 < 7), back = (i: number) => i - o >= 0 && (o === 8 || i % 8 > 0); for (let i = 0; i < 64; i++) { if (p.b[i] || seen.has(i) || !ok(i, d) || p.b[i + d] || seen.has(i + d)) continue; const shut = [i, i + d].every((j) => !(ok(j, o) && !p.b[j + o]) && !(back(j) && !p.b[j - o])); if (shut) { n++; seen.add(i).add(i + d); } } return n; };
    return 0.25 * (freedom(t, p, 1) - freedom(t, p, 2)) + 0.8 * (safe(1) - safe(2));
  } }),
  amazons: (t) => {
    const reach = (b: string[], s: Side) => {
      const far = Array<number>(100).fill(9), todo: number[] = [];
      b.forEach((c, i) => { if (own(c) === s) { far[i] = 0; todo.push(i); } });
      for (const i of todo) { if (far[i] > 3) break; for (const { p: line } of t.geo.rays[i]) for (const j of line) { if (b[j]) break; if (far[j] === 9) { far[j] = far[i] + 1; todo.push(j); } } }
      return far;
    };
    const value: Value = (p) => { const a = reach(p.b, 1), z = reach(p.b, 2); let v = 0; for (let i = 0; i < 100; i++) if (!p.b[i]) v += a[i] < z[i] ? 1 : z[i] < a[i] ? -1 : a[i] < 9 ? (p.turn === 1 ? 0.2 : -0.2) : 0; return v * 0.3; };
    return { value, width: 14, rank: (p, m) => (value(t.rules.play(p, m))) * (p.turn === 1 ? 1 : -1) };
  },
  "three-musketeers": (t) => ({ value: (p) => {
    const at = p.b.flatMap((c, i) => (own(c) === 1 ? [i] : [])), apart = (f: (i: number) => number) => { const v = at.map(f).sort((a, b) => a - b); return (v[2] - v[0]) + (new Set(v).size) * 0.8; };
    return Math.min(apart((i) => i % 5), apart((i) => Math.floor(i / 5))) - 3 - count(p, 2) * 0.12 - freedom(t, p, 1) * 0.1;
  } }),
};

export const HUNTS = "bagh-chal aadu-puli-attam fox-and-geese asalto hare-and-hounds adugo coyote catch-the-hare wolf-and-sheep kaooa".split(" ");
export const MAKERS: Record<string, () => Table> = { ...JUMPERS, ...TRAPS, ...WARS, ...PLACERS, ...MODERNS };
export function tableBrain(id: string): Brain<Pos, Move> {
  const t = MAKERS[id](), traits = OWN[id]?.(t) ?? (WARS[id] ? warring(id, t) : TRAPS[id] ? trapping(id, t) : HUNTS.includes(id) ? hunting(id, t) : jumping(id, t)), { rules } = t;
  return {
    side: (p) => p.turn, win: (p) => p.win,
    key: keyOf,
    more: (m) => !!m.cap,
    ...traits,
    moves: traits.moves ?? ((p) => { const l = rules.moves(p); return !p.win && rules.canStop?.(p) ? [...l, STOP] : l; }),
    play: traits.play ?? ((p, m) => (stops(m) ? rules.stop!(p) : rules.play(p, m))),
  };
}
export const legalMoves = (id: string) => { const { rules } = MAKERS[id](); return (p: Pos): Move[] => { const l = rules.moves(p); return rules.canStop?.(p) ? [...l, STOP] : l; }; };
