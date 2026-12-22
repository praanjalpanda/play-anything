export type Cell = [number, number]; // row, column, fractions allowed
export type DiceKind = "d6" | "stick" | "cowrie" | "pyramid" | "long";
export type Roll = { value: number; faces: number[]; text: string; again: boolean; grace: boolean };
export type Race = {
  size: [number, number]; pad: number; players: number[]; pieces: number; dice: DiceKind; idle: number[];
  paths: (players: number) => Cell[][]; safe: Cell[]; roll: () => Roll;
  yard?: (seat: number, k: number) => Cell; done: (seat: number, k: number) => Cell;
  over?: boolean; needGrace?: boolean; enterBy?: boolean; start?: (p: number, k: number) => number;
  noStack?: boolean; together?: boolean; swap?: boolean; againOnCapture?: boolean; againOn?: Cell[]; captureBefore?: number; water?: [number, number];
  links?: Record<number, number>; next?: (i: number, first: boolean) => number;
};
export type RaceState = { pos: number[][]; turn: number; roll: Roll | null; captured: boolean[]; note: string; winner: number; trail: Record<string, number[]> };

const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];
const rotate = (path: Cell[], n: number, times: number): Cell[] => path.map(([r, c]) => {
  for (let t = 0; t < times; t++) [r, c] = [c, n - 1 - r];
  return [r, c];
});
const turned = (n: number, spots: Cell[]) => (seat: number, k: number) => rotate([spots[k]], n, seat)[0];
const flat = (n: number) => Array.from({ length: n }, () => (Math.random() < 0.5 ? 1 : 0));
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
export const seatsFor = (players: number) => (players === 2 ? [0, 2] : [0, 1, 2, 3].slice(0, players));

function ludoPaths(players: number) {
  const seg = (r0: number, c0: number, dr: number, dc: number, len: number): Cell[] => Array.from({ length: len }, (_, i) => [r0 + dr * i, c0 + dc * i]);
  const arm: Cell[] = [...seg(6, 1, 0, 1, 5), ...seg(5, 6, -1, 0, 6), [0, 7], [0, 8]], track = [0, 1, 2, 3].flatMap((t) => rotate(arm, 15, t));
  return seatsFor(players).map((s) => rotate([...track.slice(0, 51), ...seg(7, 1, 0, 1, 6)], 15, s));
}
function pachisiPaths(players: number) {
  const run = (a: number, b: number) => Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => a + Math.sign(b - a) * i);
  const col = (c: number, a: number, b: number): Cell[] => run(a, b).map((r) => [r, c]), row = (r: number, a: number, b: number): Cell[] => run(a, b).map((c) => [r, c]);
  const south: Cell[] = [
    ...col(9, 11, 18), ...col(10, 18, 11), ...row(10, 11, 18), [9, 18], ...row(8, 18, 11), ...col(10, 7, 0), [0, 9],
    ...col(8, 0, 7), ...row(8, 7, 0), [9, 0], ...row(10, 0, 7), ...col(8, 11, 18), ...col(9, 18, 11),
  ];
  return seatsFor(players).map((s) => rotate(south, 19, s));
}
const CHOWKA: Cell[] = [[4, 2], [4, 3], [4, 4], [3, 4], [2, 4], [1, 4], [0, 4], [0, 3], [0, 2], [0, 1], [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [4, 1], [3, 1], [2, 1], [1, 1], [1, 2], [1, 3], [2, 3], [3, 3], [3, 2]];
export const SENET: Cell[] = Array.from({ length: 30 }, (_, i) => [Math.floor(i / 10), Math.floor(i / 10) === 1 ? 9 - (i % 10) : i % 10]);
const UR = (row: number): Cell[] => [[row, 3], [row, 2], [row, 1], [row, 0], ...Array.from({ length: 8 }, (_, c): Cell => [1, c]), [row, 7], [row, 6]];

// Yut: the outer ring, then the two short cuts, each written out as its own stretch of the path
const lerp = (a: Cell, b: Cell, n: number): Cell[] => Array.from({ length: n }, (_, i) => [a[0] + ((b[0] - a[0]) * (i + 1)) / n, a[1] + ((b[1] - a[1]) * (i + 1)) / n]);
const NE: Cell = [0, 8], NW: Cell = [0, 0], SW: Cell = [8, 0], SE: Cell = [8, 8], MID: Cell = [4, 4];
export const YUT: Cell[] = [...lerp(SE, NE, 5), ...lerp(NE, NW, 5), ...lerp(NW, SW, 5), ...lerp(SW, SE, 5), ...lerp(NE, MID, 3), ...lerp(MID, SW, 3), ...lerp(SW, SE, 5), ...lerp(NW, MID, 3), ...lerp(MID, SE, 3)];
// ring 0-19, first short cut 20-30 (centre at 22), second 31-36 (centre at 33)
const FORK: Record<number, number> = { 4: 20, 9: 31, 22: 34 };
export const HOUNDS = (side: number): Cell[] => Array.from({ length: 29 }, (_, i): Cell => {
  const [r, c] = i < 10 ? [1.2 + i * 0.95, 3] : i === 10 ? [10.9, 2.3] : i === 11 ? [11.2, 1.3] : [10.6 - (i - 12) * 0.63, 0.5 + (i > 25 ? (i - 25) * 0.45 : 0)];
  return [r, side ? 7 - c : c];
});

const CASTLES: Cell[] = [[14, 8], [14, 10], [10, 14], [8, 14], [4, 8], [4, 10], [8, 4], [10, 4]];
const crossYard = turned(19, [[13, 2.4], [13, 4.8], [15.4, 2.4], [15.4, 4.8]]), crossDone = turned(19, [[10.1, 8.4], [10.1, 9.6], [9.6, 9], [10.3, 9]]);

export const RACES: Record<string, Race> = {
  ludo: {
    size: [15, 15], pad: 0, players: [2, 3, 4], pieces: 4, dice: "d6", idle: [6], paths: ludoPaths,
    safe: [[6, 1], [1, 8], [8, 13], [13, 6], [8, 2], [2, 6], [6, 12], [12, 8]],
    yard: turned(15, [[1.75, 1.75], [1.75, 3.25], [3.25, 1.75], [3.25, 3.25]]), done: turned(15, [[6.6, 6.2], [7.4, 6.2], [7, 6], [7, 6.6]]),
    roll: () => { const v = 1 + Math.floor(Math.random() * 6); return { value: v, faces: [v], text: `${v}`, again: v === 6, grace: v === 6 }; },
    needGrace: true, againOnCapture: true,
  },
  pachisi: {
    size: [19, 19], pad: 0, players: [2, 3, 4], pieces: 4, dice: "cowrie", idle: [1, 0, 1, 1, 0, 1], paths: pachisiPaths, safe: CASTLES, yard: crossYard, done: crossDone,
    roll: () => { const faces = flat(6), up = sum(faces), v = [25, 10, 2, 3, 4, 5, 6][up], good = [6, 10, 25].includes(v); return { value: v, faces, text: `${v}`, again: good, grace: good }; },
    needGrace: true, over: true,
  },
  chaupar: {
    size: [19, 19], pad: 0, players: [2, 3, 4], pieces: 4, dice: "long", idle: [1, 5, 6], paths: pachisiPaths, safe: CASTLES, yard: crossYard, done: crossDone,
    roll: () => { const faces = flat(3).map(() => [1, 2, 5, 6][Math.floor(Math.random() * 4)]), v = sum(faces); return { value: v, faces, text: `${faces.join(" + ")} = ${v}`, again: faces.every((d) => d === faces[0]), grace: faces.includes(1) }; },
    needGrace: true, over: true,
  },
  "chowka-bhara": {
    size: [5, 5], pad: 1.2, players: [2, 3, 4], pieces: 4, dice: "cowrie", idle: [1, 0, 1, 1], paths: (n) => seatsFor(n).map((s) => rotate(CHOWKA, 5, s)),
    safe: [[4, 2], [2, 0], [0, 2], [2, 4]], yard: turned(5, [[5.1, 0.5], [5.1, 1.5], [5.1, 2.5], [5.1, 3.5]]), done: turned(5, [[2.25, 1.8], [2.25, 2.2], [2.12, 2], [2.35, 2]]),
    roll: () => { const faces = flat(4), up = sum(faces), v = up || 8; return { value: v, faces, text: `${v}`, again: v === 4 || v === 8, grace: v === 4 || v === 8 }; },
    needGrace: true, captureBefore: 16,
  },
  senet: {
    size: [3, 10], pad: 1.1, players: [2], pieces: 5, dice: "stick", idle: [1, 1, 0, 1], paths: () => [SENET, SENET], safe: [[1, 5], [2, 5], [2, 7], [2, 8]],
    done: (seat, k) => [seat ? -1.05 : 3.05, 9 - k],
    roll: () => { const faces = flat(4), v = sum(faces) || 5; return { value: v, faces, text: `${v}`, again: [1, 4, 5].includes(v), grace: true }; },
    start: (p, k) => k * 2 + p, noStack: true, swap: true, water: [26, 14],
  },
  "royal-game-of-ur": {
    size: [3, 8], pad: 1.1, players: [2], pieces: 7, dice: "pyramid", idle: [1, 0, 1, 0], paths: () => [UR(2), UR(0)], safe: [[1, 3]],
    yard: (seat, k) => [seat ? -1.05 : 3.05, 0.1 + k * 0.52], done: (seat, k) => [seat ? -1.05 : 3.05, 7.2 - k * 0.52],
    roll: () => { const faces = flat(4), v = sum(faces); return { value: v, faces, text: `${v}`, again: false, grace: true }; },
    noStack: true, enterBy: true, againOn: [[0, 0], [2, 0], [1, 3], [0, 6], [2, 6]],
  },
  "yut-nori": {
    size: [9, 9], pad: 1.7, players: [2, 3, 4], pieces: 4, dice: "stick", idle: [1, 0, 1, 1], paths: (n) => seatsFor(n).map(() => YUT), safe: [],
    yard: turned(9, [[9.6, 1.5], [9.6, 3], [9.6, 4.5], [9.6, 6]]), done: (seat, k) => [6.4 + (seat % 2) * 0.9, 9.5 + (seat > 1 ? 0.6 : 0) - k * 0.1],
    roll: () => { const faces = flat(4), up = sum(faces), v = up || 5; return { value: v, faces, text: `${["", "do", "gae", "geol", "yut", "mo"][v]}, ${v}`, again: v > 3, grace: true }; },
    enterBy: true, together: true, againOnCapture: true, next: (i, first) => (first && FORK[i]) || ([19, 30, 36].includes(i) ? YUT.length : i + 1),
  },
  "hounds-and-jackals": {
    size: [12, 8], pad: 0.4, players: [2], pieces: 5, dice: "stick", idle: [1, 0, 0, 1], paths: () => [HOUNDS(0), HOUNDS(1)], safe: [],
    yard: (seat, k) => [2.6 + k * 1.15, seat ? 5.1 : 1.9], done: (seat, k) => [0.05 + (k % 2) * 0.3, seat ? 3.8 + k * 0.32 : 3.2 - k * 0.32],
    roll: () => { const faces = flat(4), v = sum(faces) || 5; return { value: v, faces, text: `${v}`, again: false, grace: true }; },
    noStack: true, enterBy: true, links: { 5: 19, 7: 9 }, againOn: [14, 24].flatMap((i) => [HOUNDS(0)[i], HOUNDS(1)[i]]),
  },
};

export const beginRace = (cfg: Race, n: number): RaceState => ({
  pos: Array.from({ length: n }, (_, p) => Array.from({ length: cfg.pieces }, (_, k) => (cfg.start ? cfg.start(p, k) : -1))), turn: 0, roll: null, captured: Array(n).fill(false), note: "", winner: -1, trail: {},
});

export function raceRules(cfg: Race, count: number, names: string[]) {
  const paths = cfg.paths(count), L = paths[0].length;
  const others = (pos: number[][], c: Cell) => pos.flatMap((pp, p) => pp.flatMap((i, k) => (i >= 0 && i < L && same(paths[p][i], c) ? [{ p, k }] : [])));
  // with no capture yet, a piece keeps circling the outer ring; over lets a throw overshoot home, as these dice can't make a 1
  const walk = (at: number, roll: Roll, ring?: number): number[] | null => {
    if (at < 0) return cfg.needGrace && !roll.grace ? null : cfg.enterBy ? (roll.value ? Array.from({ length: roll.value }, (_, i) => i) : null) : [0];
    const out: number[] = [];
    for (let i = at, n = 0; n < roll.value; n++) {
      if (i >= L) { if (cfg.next || cfg.over) break; return null; }
      i = cfg.next ? cfg.next(i, n === 0) : i + 1 === ring ? 0 : i + 1;
      out.push(i);
    }
    return out.length ? out : null;
  };
  // every index the piece passes, ending where it lands; null when it can't move
  const route = (s: RaceState, k: number, roll: Roll): number[] | null => {
    const p = s.turn, at = s.pos[p][k];
    if (at >= L) return null;
    const steps = walk(at, roll, s.captured[p] ? undefined : cfg.captureBefore);
    if (!steps) return null;
    let to = steps[steps.length - 1];
    if (cfg.links?.[to] !== undefined) steps.push((to = cfg.links[to]));
    if (to === L) return steps;
    const here = others(s.pos, paths[p][to]), foes = here.filter((o) => o.p !== p);
    if (cfg.noStack && here.some((o) => o.p === p)) return null;
    if (foes.length && cfg.safe.some((x) => same(x, paths[p][to]))) return cfg.noStack ? null : steps;
    if (cfg.swap && foes.length && [-1, 1].some((d) => paths[p][to + d] && others(s.pos, paths[p][to + d]).some((o) => o.p === foes[0].p))) return null;
    return steps;
  };
  const movable = (s: RaceState) => (s.roll ? s.pos[s.turn].flatMap((_, k) => (route(s, k, s.roll!) ? [k] : [])) : []);
  const pass = (s: RaceState, again: boolean): RaceState => ({ ...s, roll: null, turn: again ? s.turn : (s.turn + 1) % count });
  const throwIt = (s: RaceState, roll: Roll): RaceState => {
    const t = { ...s, roll, note: "", trail: {} };
    return movable(t).length ? t : { ...pass(t, false), note: `${names[s.turn]} threw ${roll.text} and can't move.` };
  };
  const move = (s: RaceState, k: number): RaceState & { hit: boolean } => {
    const p = s.turn, steps = route(s, k, s.roll!)!, from = s.pos[p][k], to = steps[steps.length - 1], pos = s.pos.map((pp) => [...pp]), trail: Record<string, number[]> = {};
    const group = cfg.together && from >= 0 ? s.pos[p].flatMap((i, j) => (i >= 0 && i < L && same(paths[p][i], paths[p][from]) ? [j] : [])) : [k];
    group.forEach((j) => { pos[p][j] = to; trail[`${p}-${j}`] = steps; });
    let note = "", hit = false;
    if (to < L) {
      const shielded = cfg.safe.some((x) => same(x, paths[p][to]));
      if (!shielded) for (const o of others(s.pos, paths[p][to])) if (o.p !== p) { pos[o.p][o.k] = cfg.swap ? from : -1; hit = true; }
      if (cfg.water && to === cfg.water[0]) {
        let back = cfg.water[1];
        while (pos.some((pp) => pp.includes(back))) back--;
        pos[p][k] = back;
        note = "Into the water. Back to the House of Rebirth.";
      }
      if (cfg.links && steps.length > 1 && Object.values(cfg.links).includes(to) && steps[steps.length - 2] !== to - 1) note = "Took the short cut.";
    }
    const captured = s.captured.map((c, q) => c || (q === p && hit)), next = { ...s, pos, captured, trail, note };
    if (pos[p].every((i) => i >= L)) return { ...next, roll: null, winner: p, note: "", hit };
    const again = s.roll!.again || (hit && !!cfg.againOnCapture) || (to < L && !!cfg.againOn?.some((c) => same(c, paths[p][to])));
    return { ...pass(next, again), note: [hit && (cfg.swap ? "Swapped places." : "Sent home!"), note, again && `${names[p]} goes again.`].filter(Boolean).join(" "), hit };
  };
  return { paths, L, movable, throwIt, move };
}
