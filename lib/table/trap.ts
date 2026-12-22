import { foe, fresh, kind, lattice, own, setup, settle, type Move, type Pos, type Rules, type Side } from "./core";
import type { Table } from "./jumpers";

type TrapCfg = {
  w: number; h: number; start: string[]; step?: boolean; first?: Side; sides?: [string, string];
  king?: { goal: "edge" | "corner"; walls: 4 | 2 };   // side 2 owns the king
  chains?: boolean;     // a whole line can be trapped at once
  between?: boolean;    // moving in between two enemies takes both
  corners?: boolean;    // a piece in the corner is trapped by its two neighbours
  place?: { each: number; per: number; avoid?: number };
  again?: boolean; leave?: number; limit?: number;
};

// Capture by sandwiching. Covers the Viking tafl games, seega, hasami shogi and the Roman soldier game.
function trapGame(cfg: TrapCfg): Table {
  const { w, h, king } = cfg, geo = lattice(w, h, { cells: "plain" }), throne = king ? (w * h - 1) / 2 : -1;
  const corner = [0, w - 1, w * (h - 1), w * h - 1], edge = (i: number) => i < w || i >= w * (h - 1) || i % w === 0 || i % w === w - 1;
  const special = king?.goal === "corner" ? [throne, ...corner] : [throne];
  const closed = (p: Pos, i: number, me: Side) => own(p.b[i]) === me || (!!king && special.includes(i) && !p.b[i]);

  const steps = (p: Pos, i: number): Move[] => geo.rays[i].flatMap((ray) => {
    const out: Move[] = [];
    for (const t of ray.p) {
      if (p.b[t]) break;
      if (!special.includes(t) || kind(p.b[i]) === "K") out.push({ from: i, to: t });
      else if (t !== throne) break;
      if (cfg.step) break;
    }
    return out;
  });
  const taken = (p: Pos, i: number): number[] => {
    const me = own(p.b[i]) as Side, them = foe(me), out: number[] = [];
    for (const ray of geo.rays[i]) {
      const line: number[] = [];
      for (const t of ray.p) {
        if (own(p.b[t]) === them && (cfg.chains || !line.length)) { line.push(t); continue; }
        if (line.length && closed(p, t, me)) out.push(...line);
        break;
      }
    }
    if (cfg.between) for (const a of geo.rays[i]) for (const b of geo.rays[i]) if (a.k === b.k && a.up === -b.up && a.rt === -b.rt && own(p.b[a.p[0]]) === them && own(p.b[b.p[0]]) === them) out.push(a.p[0]);
    if (cfg.corners) for (const c of corner) if (own(p.b[c]) === them && geo.rays[c].every((r) => own(p.b[r.p[0]]) === me) && geo.rays[c].some((r) => r.p[0] === i)) out.push(c);
    return [...new Set(out)].filter((t) => {
      if (kind(p.b[t]) !== "K") return true;
      return king!.walls === 2 && t !== throne && !geo.rays[t].some((r) => r.p[0] === throne) ? true : geo.rays[t].length === 4 && geo.rays[t].every((r) => closed(p, r.p[0], me));
    });
  };

  const moves = (p: Pos): Move[] => {
    if (p.win) return [];
    if (p.hand[p.turn - 1]) return p.b.flatMap((c, i) => (c || i === cfg.place!.avoid ? [] : [{ from: -1, to: i }]));
    if (p.chain >= 0) return steps(p, p.chain).filter((m) => taken(shift(p, m), m.to).length);
    return p.b.flatMap((c, i) => (own(c) === p.turn ? steps(p, i) : []));
  };
  const shift = (p: Pos, m: Move): Pos => { const b = [...p.b]; b[m.to] = b[m.from]; b[m.from] = ""; return { ...p, b }; };
  const end = (p: Pos): Pos => {
    const q: Pos = { ...p, chain: -1, turn: foe(p.turn) };
    const count = (s: Side) => q.b.filter((c) => own(c) === s).length;
    if (king) {
      const k = q.b.indexOf("2K");
      if (k < 0) return { ...q, win: 1, note: "The king is captured." };
      if (king.goal === "edge" ? edge(k) : corner.includes(k)) return { ...q, win: 2, note: "The king escaped." };
    } else if (!q.hand[0] && !q.hand[1]) for (const s of [1, 2] as Side[]) if (count(s) <= (cfg.leave ?? 1)) return { ...q, win: foe(s) };
    if (cfg.place && !q.hand[0] && !q.hand[1] && !moves(q).length) return { ...q, turn: p.turn, note: "Blocked in, so the other side moves again." };
    return settle(q, moves, cfg.limit ?? 160);
  };
  const play = (p0: Pos, m: Move): Pos => {
    const p: Pos = { ...p0, note: "" };
    if (m.from < 0) {
      const b = [...p.b], hand: [number, number] = [...p.hand];
      b[m.to] = String(p.turn);
      hand[p.turn - 1]--;
      const q: Pos = { ...p, b, hand, last: m, ply: p.ply + 1 }, placed = cfg.place!.each * 2 - hand[0] - hand[1];
      if (placed % cfg.place!.per) return q;
      // whoever places last moves first, so nobody starts blocked in
      return !hand[0] && !hand[1] ? { ...q, turn: moves({ ...q, turn: 1 }).length ? 1 : 2 } : { ...q, turn: foe(p.turn) };
    }
    const q = shift(p, m), cap = taken(q, m.to), b = [...q.b], caps: [number, number] = [...p.caps];
    cap.forEach((c) => (b[c] = ""));
    caps[p.turn - 1] += cap.length;
    const r: Pos = { ...q, b, caps, last: { ...m, cap }, ply: p.ply + 1, quiet: cap.length ? 0 : p.quiet + 1 };
    if (cfg.again && cap.length) { const c: Pos = { ...r, chain: m.to }; if (moves(c).length && b.some((x) => own(x) === foe(p.turn))) return c; }
    return end(r);
  };
  const hand: [number, number] = cfg.place ? [cfg.place.each, cfg.place.each] : [0, 0];
  const rules: Rules = { start: () => fresh([...cfg.start], { hand, turn: cfg.first ?? 1 }), moves, play, canStop: (p) => p.chain >= 0, stop: (p) => end({ ...p, note: "" }) };
  const cells = geo.cells!.map((c, i) => ({ ...c, tone: special.includes(i) && king ? 2 : king && cfg.start[i] ? 1 : 0 }));
  return { geo: { ...geo, cells }, rules, sides: cfg.sides };
}

const T = (s: string) => setup(s, { A: "1", d: "2", K: "2K" });
const raid: [string, string] = ["Raiders", "King's men"];
const big = (defenders: string) => T(`...AAAAA... .....A..... ........... ${defenders} ........... .....A..... ...AAAAA...`);

export const TRAPS: Record<string, () => Table> = {
  hnefatafl: () => trapGame({ w: 11, h: 11, start: big("A....d....A A...ddd...A AA.ddKdd.AA A...ddd...A A....d....A"), king: { goal: "corner", walls: 4 }, sides: raid }),
  tawlbwrdd: () => trapGame({ w: 11, h: 11, start: T("...AAAAA... .....A..... .....d..... A....d....A A....d....A AAdddKdddAA A....d....A A....d....A .....d..... .....A..... ...AAAAA..."), king: { goal: "edge", walls: 2 }, sides: raid }),
  tablut: () => trapGame({ w: 9, h: 9, start: T("...AAA... ....A.... ....d.... A...d...A AAddKddAA A...d...A ....d.... ....A.... ...AAA..."), king: { goal: "edge", walls: 4 }, sides: raid }),
  brandub: () => trapGame({ w: 7, h: 7, start: T("...A... ...A... ...d... AAdKdAA ...d... ...A... ...A..."), king: { goal: "corner", walls: 2 }, sides: raid }),
  "ard-ri": () => trapGame({ w: 7, h: 7, step: true, start: T("..AAA.. ...A... A.ddd.A AAdKdAA A.ddd.A ...A... ..AAA.."), king: { goal: "edge", walls: 4 }, sides: raid }),
  seega: () => trapGame({ w: 5, h: 5, start: Array(25).fill(""), step: true, place: { each: 12, per: 2, avoid: 12 }, again: true, leave: 1 }),
  "hasami-shogi": () => trapGame({ w: 9, h: 9, start: Array.from({ length: 81 }, (_, i) => (i < 9 ? "2" : i > 71 ? "1" : "")), chains: true, corners: true, leave: 1 }),
  "mak-yek": () => trapGame({ w: 8, h: 8, start: Array.from({ length: 64 }, (_, i) => ([0, 2].includes(i >> 3) ? "2" : [5, 7].includes(i >> 3) ? "1" : "")), between: true, leave: 0 }),
  "ludus-latrunculorum": () => trapGame({ w: 8, h: 8, start: Array(64).fill(""), step: true, place: { each: 16, per: 1 }, leave: 1 }),
};
