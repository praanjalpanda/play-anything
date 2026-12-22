export type Side = 1 | 2;
// from -1 places a new piece (or takes one, when cap is the target itself); drop names the piece kind for games with a hand
export type Move = { from: number; to: number; cap?: number[]; drop?: string; tag?: string };
// A piece is its owner's digit followed by its kind, "1" or "2K". Plain data only, so a position can be sent to another device.
export type Pos = {
  b: string[]; turn: Side; win: 0 | 1 | 2 | 3; ply: number; quiet: number;
  hand: [number, number]; caps: [number, number]; chain: number; dead: number[];
  last?: Move; note?: string; held?: Record<string, number>; x?: number; seen?: number[]; prev?: string; line?: number[]; check?: number;
};
export type Rules = { start: () => Pos; moves: (p: Pos) => Move[]; play: (p: Pos, m: Move) => Pos; canStop?: (p: Pos) => boolean; stop?: (p: Pos) => Pos; stopWord?: string };

export type Ray = { k: "o" | "d"; up: number; rt: number; p: number[] };
export type Row = { k: "o" | "d"; p: number[]; loop?: boolean; hide?: boolean };
export type Cell = { d: string; tone: number };
export type Geo = { w: number; h: number; r: number; pts: [number, number][]; rows: Row[]; rays: Ray[][]; cells?: Cell[]; marks?: { d: string; fill?: boolean; tone?: number }[]; upright?: boolean };

export const own = (c: string) => +(c[0] ?? 0);
export const kind = (c: string) => c.slice(1);
export const foe = (s: Side): Side => (s === 1 ? 2 : 1);
export const fresh = (b: string[], more: Partial<Pos> = {}): Pos => ({ b, turn: 1, win: 0, ply: 0, quiet: 0, hand: [0, 0], caps: [0, 0], chain: -1, dead: [], ...more });

export function raysOf(pts: [number, number][], rows: Row[]): Ray[][] {
  const out: Ray[][] = pts.map(() => []);
  for (const { k, p, loop } of rows) p.forEach((a, i) => {
    for (const s of [1, -1]) {
      const run: number[] = [];
      for (let j = 1; j < p.length; j++) {
        const n = i + j * s;
        if (!loop && (n < 0 || n >= p.length)) break;
        run.push(p[(n + p.length * 2) % p.length]);
      }
      if (run.length) out[a].push({ k, p: run, up: Math.sign(Math.round((pts[run[0]][1] - pts[a][1]) * 10)), rt: Math.sign(Math.round((pts[run[0]][0] - pts[a][0]) * 10)) });
    }
  });
  // a lattice line and its extension both start at the same neighbour, so keep the longer one
  return out.map((l) => l.filter((r, i) => !l.some((q, j) => q.p[0] === r.p[0] && (q.p.length > r.p.length || (q.p.length === r.p.length && j < i)))));
}

type LatticeOpts = { has?: (r: number, c: number) => boolean; diag?: "none" | "all" | "even" | "long"; ortho?: boolean; cells?: "checker" | "plain" | "none"; extra?: { pts: [number, number][]; rows: Row[] } };
// Rows run through every present point, split where the board has holes. "even" is the alquerque pattern, "long" only the two main diagonals.
export function lattice(w: number, h: number, o: LatticeOpts = {}): Geo & { at: (r: number, c: number) => number } {
  const { has = () => true, diag = "none", ortho = true, cells = "none" } = o;
  const M = cells === "none" ? 9 : 4 + 5, S = 10, id = new Map<string, number>(), pts: [number, number][] = [];
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) if (has(r, c)) { id.set(`${r},${c}`, pts.length); pts.push([c * S, r * S]); }
  const at = (r: number, c: number) => id.get(`${r},${c}`) ?? -1;
  const rows: Row[] = [];
  const trace = (k: "o" | "d", r: number, c: number, dr: number, dc: number) => {
    let run: number[] = [];
    for (; r >= 0 && r < h && c >= 0 && c < w; r += dr, c += dc) {
      if (at(r, c) >= 0) run.push(at(r, c));
      else { if (run.length > 1) rows.push({ k, p: run }); run = []; }
    }
    if (run.length > 1) rows.push({ k, p: run });
  };
  if (ortho) { for (let r = 0; r < h; r++) trace("o", r, 0, 0, 1); for (let c = 0; c < w; c++) trace("o", 0, c, 1, 0); }
  if (diag === "long") { trace("d", 0, 0, 1, 1); trace("d", 0, w - 1, 1, -1); }
  else if (diag !== "none") {
    const ok = (r: number, c: number) => diag === "all" || (r + c) % 2 === 0;
    for (let c = 0; c < w; c++) { if (ok(0, c)) { trace("d", 0, c, 1, 1); trace("d", 0, c, 1, -1); } }
    for (let r = 1; r < h; r++) { if (ok(r, 0)) trace("d", r, 0, 1, 1); if (ok(r, w - 1)) trace("d", r, w - 1, 1, -1); }
  }
  if (o.extra) { pts.push(...o.extra.pts.map(([x, y]): [number, number] => [x * S, y * S])); rows.push(...o.extra.rows); }
  const x0 = Math.min(...pts.map((p) => p[0])), y0 = Math.min(...pts.map((p) => p[1]));
  pts.forEach((p) => { p[0] += M - x0; p[1] += M - y0; });
  const W = Math.max(...pts.map((p) => p[0])) + M, H = Math.max(...pts.map((p) => p[1])) + M;
  const geo: Geo = { w: W, h: H, r: 4, pts, rows, rays: raysOf(pts, rows) };
  if (cells !== "none") geo.cells = [...id.entries()].map(([k, i]) => {
    const [r, c] = k.split(",").map(Number), [x, y] = pts[i];
    return { d: `M${x - 5} ${y - 5}h10v10h-10z`, tone: cells === "checker" ? (r + c) % 2 : 0 };
  });
  return { ...geo, at };
}

export function shape(pts: [number, number][], rows: Row[], w = 100, h = 100, r = 5): Geo {
  return { w, h, r, pts, rows, rays: raysOf(pts, rows) };
}

// "1" and "2" for plain men, "." empty, spaces ignored; two-character codes come in through the map
export const setup = (s: string, map: Record<string, string> = {}) => [...s.replace(/\s/g, "")].map((c) => map[c] ?? (c === "." ? "" : c));

export function settle(p: Pos, moves: (p: Pos) => Move[], limit = 120): Pos {
  if (p.win) return p;
  if (p.quiet >= limit) return { ...p, win: 3, note: `${limit / 2} moves each without a capture. It's a draw.` };
  return moves(p).length ? p : { ...p, win: foe(p.turn), note: "No legal moves left." };
}
