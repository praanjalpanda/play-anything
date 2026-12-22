import { fresh, foe, kind, own, settle, type Geo, type Move, type Pos, type Ray, type Rules, type Side } from "./core";

export type Dir = (r: Ray, s: Side) => boolean;
const ahead = (r: Ray, s: Side) => r.up === (s === 1 ? -1 : 1);
export const any: Dir = () => true, none: Dir = () => false, ortho: Dir = (r) => r.k === "o", diag: Dir = (r) => r.k === "d";
export const fwd: Dir = ahead, fwdSide: Dir = (r, s) => ahead(r, s) || r.up === 0, fwdDiag: Dir = (r, s) => r.k === "d" && ahead(r, s);
export const orthoFwdSide: Dir = (r, s) => r.k === "o" && fwdSide(r, s);

type Kind = { step: Dir; leap: Dir; fly?: boolean };
export type LeapCfg = {
  geo: Geo; start: string[]; kinds: Record<string, Kind>;
  hand?: [number, number]; drops?: [string, string]; free?: boolean; first?: Side; bonus?: boolean;
  must?: boolean | Side; most?: boolean; defer?: boolean; no180?: boolean; single?: boolean; straight?: boolean;
  promote?: { at: (s: Side, i: number) => boolean; to: string; midway?: "stop" | "go" | "pass" };
  spares?: (hunter: string, prey: string) => boolean;
  end?: (p: Pos) => 0 | 1 | 2 | 3; limit?: number;
};

// Every game where you capture by jumping: draughts, the alquerque family and the hunt games.
export function leapGame(cfg: LeapCfg): Rules {
  const { geo, kinds } = cfg;
  const leaps = (p: Pos, i: number): Move[] => {
    const code = p.b[i], me = own(code) as Side, k = kinds[kind(code)], out: Move[] = [];
    for (const ray of geo.rays[i]) {
      if (!k.leap(ray, me)) continue;
      if (p.chain >= 0 && p.last) {
        const back = ray.p.includes(p.last.from);
        if (cfg.no180 && back) continue;
        if (cfg.straight && !geo.rays[i].some((q) => q.p.includes(p.last!.from) && q.k === ray.k && q.up === -ray.up && q.rt === -ray.rt)) continue;
      }
      let j = 0;
      if (k.fly) while (j < ray.p.length && !p.b[ray.p[j]]) j++;
      const prey = ray.p[j];
      if (prey === undefined || own(p.b[prey]) !== foe(me) || p.dead.includes(prey) || cfg.spares?.(kind(code), kind(p.b[prey]))) continue;
      for (let l = j + 1; l < ray.p.length && !p.b[ray.p[l]]; l++) {
        out.push({ from: i, to: ray.p[l], cap: [prey] });
        if (!k.fly) break;
      }
    }
    return out;
  };
  const jump = (p: Pos, m: Move): Pos => {
    const b = [...p.b];
    b[m.to] = b[m.from];
    b[m.from] = "";
    if (!cfg.defer) m.cap!.forEach((c) => (b[c] = ""));
    return { ...p, b, chain: m.to, last: m, dead: cfg.defer ? [...p.dead, ...m.cap!] : p.dead };
  };
  const reach = (p: Pos, m: Move): number => {
    const q = jump(p, m);
    return 1 + Math.max(0, ...leaps(q, m.to).map((n) => reach(q, n)));
  };
  const mustTake = (s: Side) => cfg.must === true || cfg.must === s;

  const moves = (p: Pos): Move[] => {
    if (p.win) return [];
    const me = p.turn;
    if (p.x) return p.b.flatMap((c, i) => (own(c) === foe(me) ? [{ from: -1, to: i, cap: [i] }] : []));
    if (p.chain >= 0) { const l = leaps(p, p.chain); return cfg.most ? best(p, l) : l; }
    const drops: Move[] = p.hand[me - 1] ? p.b.flatMap((c, i) => (c ? [] : [{ from: -1, to: i }])) : [];
    if (drops.length && !cfg.free) return drops;
    const mine = p.b.flatMap((c, i) => (own(c) === me ? [i] : []));
    const takes = mine.flatMap((i) => leaps(p, i));
    if (takes.length && mustTake(me)) return cfg.most ? best(p, takes) : takes;
    const steps = mine.flatMap((i) => {
      const k = kinds[kind(p.b[i])];
      return geo.rays[i].flatMap((ray): Move[] => {
        if (!k.step(ray, me)) return [];
        const out: Move[] = [];
        for (const t of ray.p) { if (p.b[t]) break; out.push({ from: i, to: t }); if (!k.fly) break; }
        return out;
      });
    });
    return [...takes, ...steps, ...drops];
  };
  const best = (p: Pos, l: Move[]) => {
    const scored = l.map((m) => reach(p, m)), top = Math.max(...scored);
    return l.filter((_, i) => scored[i] === top);
  };

  const finishTurn = (p: Pos): Pos => {
    const b = [...p.b], at = p.last?.to ?? -1, me = p.turn;
    p.dead.forEach((d) => (b[d] = ""));
    if (cfg.promote && at >= 0 && own(b[at]) === me && !kind(b[at]) && cfg.promote.at(me, at)) b[at] = me + cfg.promote.to;
    const q: Pos = { ...p, b, dead: [], chain: -1, x: 0, turn: foe(me) };
    const win = cfg.end?.(q) ?? 0;
    if (win) return { ...q, win };
    if (!b.some((c) => own(c) === foe(me)) && !q.hand[foe(me) - 1]) return { ...q, win: me };
    return settle(q, moves, cfg.limit);
  };

  const play = (p: Pos, m: Move): Pos => {
    const me = p.turn;
    if (p.x) {
      const b = [...p.b], caps: [number, number] = [...p.caps];
      b[m.to] = "";
      caps[me - 1]++;
      return finishTurn({ ...p, b, caps, last: undefined, ply: p.ply + 1 });
    }
    if (m.from < 0) {
      const b = [...p.b], hand: [number, number] = [...p.hand];
      b[m.to] = me + (cfg.drops?.[me - 1] ?? "");
      hand[me - 1]--;
      return finishTurn({ ...p, b, hand, last: m, ply: p.ply + 1, quiet: 0 });
    }
    if (!m.cap) {
      const b = [...p.b];
      b[m.to] = b[m.from];
      b[m.from] = "";
      return finishTurn({ ...p, b, last: m, ply: p.ply + 1, quiet: p.quiet + 1 });
    }
    const caps: [number, number] = [...p.caps];
    caps[me - 1] += m.cap.length;
    let q: Pos = { ...jump(p, m), caps, ply: p.ply + 1, quiet: 0 };
    const crowned = cfg.promote && !kind(q.b[m.to]) && cfg.promote.at(me, m.to);
    if (crowned && cfg.promote!.midway === "stop") return finishTurn(q);
    if (crowned && cfg.promote!.midway === "go") { const b = [...q.b]; b[m.to] = me + cfg.promote!.to; q = { ...q, b }; }
    if (cfg.bonus && q.b.some((c) => own(c) === foe(me))) return { ...q, chain: -1, x: 1, note: "Take any one more of their pieces." };
    if (!cfg.single && leaps(q, m.to).length) return q;
    return finishTurn(q);
  };

  return {
    start: () => fresh([...cfg.start], { hand: [...(cfg.hand ?? [0, 0])] as [number, number], turn: cfg.first ?? 1 }),
    moves, play: (p, m) => play({ ...p, note: "" }, m),
    canStop: (p) => p.chain >= 0 && !p.x && !mustTake(p.turn),
    stop: (p) => finishTurn({ ...p, note: "" }),
  };
}
