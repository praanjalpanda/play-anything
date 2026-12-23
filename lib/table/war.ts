import { foe, fresh, kind, lattice, own, settle, type Geo, type Move, type Pos, type Side } from "./core";
import type { Table } from "./jumpers";

type V = [number, number]; // sideways, forward
const X: V[] = [[1, 1], [1, -1], [-1, 1], [-1, -1]], O: V[] = [[0, 1], [0, -1], [1, 0], [-1, 0]], ALL = [...O, ...X];
const KNIGHT: V[] = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const GOLD: V[] = [...O, [1, 1], [-1, 1]], SILVER: V[] = [...X, [0, 1]], TWO: V[] = X.map(([a, b]) => [a * 2, b * 2]);

type Man = { hop?: V[]; slide?: V[]; walk?: V[]; take?: V[]; only?: (x: number, y: number) => boolean; block?: (dx: number, dy: number) => V; cannon?: boolean };
type WarCfg = {
  w: number; h: number; rows: string[]; men: Record<string, Man>; sides?: [string, string]; royal?: string; points?: boolean; checker?: boolean;
  promote?: { of: Record<string, string>; zone: number; choose?: boolean }; hand?: boolean; stuck?: "win" | "lose" | "draw"; bare?: boolean; facing?: boolean; modern?: boolean; anti?: boolean; limit?: number;
};

const UPS: Record<string, string> = { Queen: "Q", Rook: "R", Bishop: "B", Knight: "N" };

// Chess-like games. A cell is addressed from the mover's own side, y counting forwards, so one move table serves both players.
function warGame(cfg: WarCfg): Table {
  const { w, h, men } = cfg, R = cfg.royal ?? "K", base: Geo = lattice(w, h, cfg.points ? {} : { cells: cfg.checker ? "checker" : "plain" });
  const xy = (i: number, s: Side): V => [i % w, s === 1 ? h - 1 - Math.floor(i / w) : Math.floor(i / w)];
  const at = (x: number, y: number, s: Side) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : (s === 1 ? h - 1 - y : y) * w + x);
  const demoted = Object.fromEntries(Object.entries(cfg.promote?.of ?? {}).map(([a, b]) => [b, a]));

  const reach = (b: string[], i: number, attack: boolean): number[] => {
    const s = own(b[i]) as Side, m = men[kind(b[i])], [x, y] = xy(i, s), out: number[] = [];
    const free = (t: number) => t >= 0 && own(b[t]) !== s, inside = (dx: number, dy: number) => !m.only || m.only(x + dx, y + dy);
    for (const [dx, dy] of m.hop ?? []) {
      const t = at(x + dx, y + dy, s);
      if (!free(t) || !inside(dx, dy)) continue;
      if (m.block) { const [bx, by] = m.block(dx, dy); if (b[at(x + bx, y + by, s)]) continue; }
      out.push(t);
    }
    for (const [dx, dy] of m.take ?? []) { const t = at(x + dx, y + dy, s); if (t >= 0 && (attack || own(b[t]) === foe(s))) out.push(t); }
    if (!attack) for (const [dx, dy] of m.walk ?? []) { const t = at(x + dx, y + dy, s); if (t >= 0 && !b[t]) out.push(t); }
    for (const [dx, dy] of m.slide ?? []) for (let k = 1, screen = false; ; k++) {
      const t = at(x + dx * k, y + dy * k, s);
      if (t < 0) break;
      if (m.cannon) {
        if (!screen) { if (b[t]) screen = true; else if (!attack) out.push(t); continue; }
        if (b[t]) { if (own(b[t]) !== s) out.push(t); break; }
        continue;
      }
      if (own(b[t]) !== s) out.push(t);
      if (b[t]) break;
    }
    if (cfg.facing && kind(b[i]) === R) for (let k = 1; ; k++) { const t = at(x, y + k, s); if (t < 0) break; if (b[t]) { if (b[t] === foe(s) + R) out.push(t); break; } }
    return out;
  };
  const checked = (b: string[], s: Side) => { const k = b.indexOf(s + R); return b.some((c, i) => own(c) === foe(s) && reach(b, i, true).includes(k)); };
  const deadEnd = (k: string, i: number, s: Side) => { const [x, y] = xy(i, s), m = men[k]; return ![...(m.hop ?? []), ...(m.walk ?? []), ...(m.slide ?? [])].some(([dx, dy]) => at(x + dx, y + dy, s) >= 0); };

  const apply = (p: Pos, m: Move): Pos => {
    const b = [...p.b], s = p.turn, held = { ...p.held }, prey = b[m.to], caps: [number, number] = [...p.caps];
    if (m.drop) { b[m.to] = s + m.drop; held[s + m.drop]--; }
    else {
      if (prey) { caps[s - 1]++; if (cfg.hand) { const k = demoted[kind(prey)] ?? kind(prey); held[s + k] = (held[s + k] ?? 0) + 1; } }
      const k = kind(b[m.from]), up = UPS[m.tag ?? ""] ?? cfg.promote?.of[k];
      b[m.to] = up && (m.tag === "Promote" || (!cfg.promote!.choose && xy(m.to, s)[1] >= h - cfg.promote!.zone)) ? s + up : b[m.from];
      b[m.from] = "";
    }
    if (cfg.modern && !m.drop) {
      const man = kind(p.b[m.from]), step = m.to - m.from;
      if (man === "P" && step % w && !prey) { b[Math.floor(m.from / w) * w + (m.to % w)] = ""; caps[s - 1]++; }
      if (man === R && Math.abs(step) === 2) { const near = step > 0; b[m.from + step / 2] = s + "R"; b[near ? m.from + 3 : m.from - 4] = ""; }
    }
    const pawn = !m.drop && /^P|^Z/.test(kind(p.b[m.from]));
    return { ...p, b, held, caps, last: { ...m, cap: prey ? [m.to] : undefined }, ply: p.ply + 1, seen: cfg.modern && !m.drop ? [...(p.seen ?? []), m.from, m.to] : undefined, quiet: prey || pawn || m.drop ? 0 : p.quiet + 1, turn: foe(s) };
  };
  const pseudo = (p: Pos): Move[] => {
    const s = p.turn, out: Move[] = [];
    p.b.forEach((c, i) => {
      if (own(c) !== s) return;
      const k = kind(c);
      for (const to of reach(p.b, i, false)) {
        const zone = (j: number) => xy(j, s)[1] >= h - (cfg.promote?.zone ?? 0);
        if (cfg.promote?.choose && cfg.promote.of[k] && (zone(i) || zone(to))) {
          out.push({ from: i, to, tag: "Promote" });
          if (!deadEnd(k, to, s)) out.push({ from: i, to, tag: "Don't promote" });
        } else if (cfg.modern && k === "P" && zone(to)) out.push(...Object.keys(UPS).map((tag) => ({ from: i, to, tag })));
        else out.push({ from: i, to });
      }
    });
    if (cfg.modern) {
      const home = s === 1 ? 60 : 4, moved = (i: number) => (p.seen ?? []).includes(i), safe = (i: number) => { const b = [...p.b]; b[home] = ""; b[i] = s + R; return !checked(b, s); };
      if (p.b[home] === s + R && !moved(home) && !checked(p.b, s)) for (const [rookAt, way, between] of [[home + 3, 1, [1, 2]], [home - 4, -1, [-1, -2, -3]]] as const)
        if (p.b[rookAt] === s + "R" && !moved(rookAt) && between.every((d) => !p.b[home + d]) && safe(home + way)) out.push({ from: home, to: home + 2 * way });
      p.b.forEach((c, i) => {
        if (c !== s + "P") return;
        const up = s === 1 ? -w : w, y = Math.floor(i / w);
        if (y === (s === 1 ? 6 : 1) && !p.b[i + up] && !p.b[i + 2 * up]) out.push({ from: i, to: i + 2 * up });
        // en passant: the pawn beside us just took its double step
        const l = p.last;
        if (l && kind(p.b[l.to]) === "P" && Math.abs(l.to - l.from) === 2 * w && Math.floor(l.to / w) === y && Math.abs(l.to - i) === 1) out.push({ from: i, to: l.to + up });
      });
    }
    if (cfg.hand) for (const [key, n] of Object.entries(p.held ?? {})) if (n > 0 && own(key) === s) {
      const k = kind(key);
      p.b.forEach((c, i) => { if (!c && !deadEnd(k, i, s) && !(k === "P" && p.b.some((d, j) => d === s + "P" && j % w === i % w))) out.push({ from: -1, to: i, drop: k }); });
    }
    return out;
  };
  const forced = (p: Pos) => { const all = pseudo(p), hits = all.filter((m) => p.b[m.to] || (kind(p.b[m.from]) === "P" && (m.to - m.from) % w)); return hits.length ? hits : all; };
  const legal = (p: Pos, deep = true): Move[] => p.win ? [] : (cfg.anti ? forced(p) : pseudo(p)).filter((m) => {
    const q = apply(p, m);
    if (checked(q.b, p.turn)) return false;
    // a dropped pawn may give check but not mate
    return !(deep && m.drop === "P" && checked(q.b, q.turn) && !legal(q, false).length);
  });

  const play = (p: Pos, m: Move): Pos => {
    const after = apply(p, m), check = checked(after.b, after.turn), q: Pos = { ...after, note: "", check: check ? after.b.indexOf(after.turn + R) : undefined };
    if (!legal(q).length) {
      if (check) return { ...q, win: p.turn, note: "Checkmate." };
      return { ...q, win: cfg.stuck === "draw" ? 3 : cfg.stuck === "lose" ? q.turn : p.turn, note: cfg.anti ? "Nothing left to move." : "Stalemate." };
    }
    if (cfg.bare && q.b.filter((c) => own(c) === q.turn).length === 1) return { ...q, win: q.b.filter((c) => own(c) === p.turn).length === 1 ? 3 : p.turn, note: "Only the king is left." };
    return settle({ ...q, note: check ? "Check!" : "" }, legal, cfg.limit ?? 140);
  };

  const flip = (r: string) => r.trim().split(/\s+/);
  const start = cfg.rows.flatMap((r, y) => flip(r).map((c) => (c === "." ? "" : (y < h / 2 ? "2" : "1") + c)));
  if (cfg.facing) {
    // the river: files stop at each bank, except along the two edges. Each palace gets its crossed lines.
    base.rows = base.rows.flatMap((r) => (r.k === "o" && r.p.length === h && r.p[0] % w > 0 && r.p[0] % w < w - 1 ? [{ ...r, p: r.p.slice(0, 5) }, { ...r, p: r.p.slice(5) }] : [r]));
    base.marks = [0, 7].map((y) => { const [x0, y0] = base.pts[y * w + 3]; return { d: `M${x0} ${y0}l20 20M${x0 + 20} ${y0}l-20 20` }; });
  }
  const quick: Table["quick"] = {
    moves: (p) => (p.win ? [] : cfg.anti ? forced(p) : pseudo(p)), checked: (p) => checked(p.b, p.turn),
    play: (p, m) => { const q = apply(p, m); return kind(p.b[m.to]) === R ? { ...q, win: p.turn } : cfg.anti && !q.b.some((c) => own(c) === q.turn) ? { ...q, win: q.turn } : q; },
  };
  return { geo: base, sides: cfg.sides, quick, rules: { start: () => fresh([...start], { held: {} }), moves: legal, play } };
}

const PAWN: Man = { walk: [[0, 1]], take: [[1, 1], [-1, 1]] }, king: Man = { hop: ALL }, rook: Man = { slide: O }, knight: Man = { hop: KNIGHT };
const old = { K: king, F: { hop: X }, E: { hop: TWO }, N: knight, R: rook, P: PAWN };
const gold: Man = { hop: GOLD }, horse: Man = { slide: X, hop: O }, dragon: Man = { slide: O, hop: X };
const shogi: Record<string, Man> = { K: king, G: gold, S: { hop: SILVER }, N: { hop: [[1, 2], [-1, 2]] }, L: { slide: [[0, 1]] }, B: { slide: X }, R: rook, P: { hop: [[0, 1]] }, "S+": gold, "N+": gold, "L+": gold, "P+": gold, "B+": horse, "R+": dragon };
const shogiUp = { P: "P+", L: "L+", N: "N+", S: "S+", B: "B+", R: "R+" };
const palace = (x: number, y: number) => x > 2 && x < 6 && y < 3;
const pawns = (n: number) => Array(n).fill("P").join(" "), gap = (n: number) => Array(n).fill(".").join(" ");

export const WARS: Record<string, () => Table> = {
  chess: () => warGame({ w: 8, h: 8, checker: true, modern: true, rows: ["R N B Q K B N R", pawns(8), gap(8), gap(8), gap(8), gap(8), pawns(8), "R N B Q K B N R"], men: { K: king, Q: { slide: ALL }, B: { slide: X }, N: knight, R: rook, P: PAWN }, promote: { of: { P: "Q" }, zone: 1 }, stuck: "draw", limit: 100 }),
  antichess: () => warGame({ w: 8, h: 8, checker: true, modern: true, anti: true, royal: "none", rows: ["R N B Q K B N R", pawns(8), gap(8), gap(8), gap(8), gap(8), pawns(8), "R N B Q K B N R"], men: { K: king, Q: { slide: ALL }, B: { slide: X }, N: knight, R: rook, P: PAWN }, promote: { of: { P: "Q" }, zone: 1 }, stuck: "lose", limit: 100 }),
  shatranj: () => warGame({ w: 8, h: 8, rows: ["R N E K F E N R", pawns(8), gap(8), gap(8), gap(8), gap(8), pawns(8), "R N E K F E N R"], men: old, promote: { of: { P: "F" }, zone: 1 }, stuck: "win", bare: true }),
  chaturanga: () => warGame({ w: 8, h: 8, rows: ["R N E K F E N R", pawns(8), gap(8), gap(8), gap(8), gap(8), pawns(8), "R N E F K E N R"], men: old, promote: { of: { P: "F" }, zone: 1 }, stuck: "draw" }),
  makruk: () => warGame({ w: 8, h: 8, rows: ["R N S F K S N R", gap(8), pawns(8), gap(8), gap(8), pawns(8), gap(8), "R N S K F S N R"], men: { ...old, S: { hop: SILVER } }, promote: { of: { P: "F" }, zone: 3 }, stuck: "draw" }),
  "los-alamos-chess": () => warGame({ w: 6, h: 6, checker: true, rows: ["R N Q K N R", pawns(6), gap(6), gap(6), pawns(6), "R N Q K N R"], men: { K: king, Q: { slide: ALL }, N: knight, R: rook, P: PAWN }, promote: { of: { P: "Q" }, zone: 1 }, stuck: "draw" }),
  xiangqi: () => warGame({
    w: 9, h: 10, points: true, stuck: "win", facing: true, limit: 160,
    rows: ["R H E A K A E H R", gap(9), ". C . . . . . C .", "Z . Z . Z . Z . Z", gap(9), gap(9), "Z . Z . Z . Z . Z", ". C . . . . . C .", gap(9), "R H E A K A E H R"],
    men: {
      K: { hop: O, only: palace }, A: { hop: X, only: palace }, E: { hop: TWO, only: (_, y) => y < 5, block: (dx, dy) => [dx / 2, dy / 2] },
      H: { hop: KNIGHT, block: (dx, dy) => (Math.abs(dx) === 2 ? [dx / 2, 0] : [0, dy / 2]) }, R: rook, C: { slide: O, cannon: true },
      Z: { hop: [[0, 1]] }, "Z+": { hop: [[0, 1], [1, 0], [-1, 0]] },
    },
    promote: { of: { Z: "Z+" }, zone: 5 },
  }),
  shogi: () => warGame({ w: 9, h: 9, sides: ["Sente", "Gote"], hand: true, stuck: "win", limit: 300, rows: ["L N S G K G S N L", ". R . . . . . B .", pawns(9), gap(9), gap(9), gap(9), pawns(9), ". B . . . . . R .", "L N S G K G S N L"], men: shogi, promote: { of: shogiUp, zone: 3, choose: true } }),
  minishogi: () => warGame({ w: 5, h: 5, sides: ["Sente", "Gote"], hand: true, stuck: "win", limit: 200, rows: ["R B S G K", ". . . . P", gap(5), "P . . . .", "K G S B R"], men: shogi, promote: { of: shogiUp, zone: 1, choose: true } }),
};
