import { bestPoker, cmp, deck, same, teenPatti, type Card } from "@/components/kit/cards";

const pick = <T,>(l: T[]) => l[Math.floor(Math.random() * l.length)];
const best = <T,>(l: T[], rate: (x: T) => number) => { let top = -Infinity, b = l[0]; for (const x of l) { const v = rate(x) + Math.random() * 1e-6; if (v > top) { top = v; b = x; } } return b; };
const held = (h: Card[], r: number) => h.filter((c) => c.r === r).length;
const unseen = (known: Card[]) => deck().filter((c) => !known.some((k) => same(k, c)));

export function eightsMove(hand: Card[], suit: number, rank: number): { i: number; suit?: number } | null {
  const can = hand.flatMap((c, i) => (c.r === 8 || c.s === suit || c.r === rank ? [i] : []));
  if (!can.length) return null;
  const rest = (s: number) => hand.filter((c) => c.s === s && c.r !== 8).length, i = best(can, (k) => (hand[k].r === 8 ? -50 : rest(hand[k].s) * 3 + Math.min(hand[k].r, 10)));
  return { i, suit: hand[i].r === 8 ? best([0, 1, 2, 3], rest) : undefined };
}
export const fishRank = (hand: Card[]) => best([...new Set(hand.map((c) => c.r))], (r) => held(hand, r) + Math.random() * 1.6);

// plays honestly when it can, and otherwise slips in the card it will need last
export function bluffCards(hand: Card[], claim: number): number[] {
  const real = hand.flatMap((c, i) => (c.r === claim ? [i] : [])), junk = hand.map((_, i) => i).filter((i) => !real.includes(i)).sort((a, b) => ((hand[b].r - claim + 13) % 13) - ((hand[a].r - claim + 13) % 13));
  if (!real.length) return junk.slice(0, Math.random() < 0.25 ? 2 : 1);
  return real.length < 3 && junk.length && Math.random() < 0.2 ? [...real, junk[0]] : real;
}
export const doubts = (hand: Card[], claim: number, played: number, left: number, pile: number) => {
  const mine = held(hand, claim);
  return played + mine > 4 || left === 0 || Math.random() < 0.05 + 0.09 * (played - 1) + 0.12 * mine - Math.min(0.08, pile * 0.004);
};

export function blackjackMove(total: number, soft: boolean, up: number, first: boolean): "hit" | "stand" | "double" {
  const d = up === 1 ? 11 : Math.min(up, 10);
  if (first && !soft && (total === 11 || (total === 10 && d < 10))) return "double";
  if (soft) return total >= 19 || (total === 18 && d < 9) ? "stand" : "hit";
  return total >= 17 || (total >= 13 && d < 7) || (total === 12 && d > 3 && d < 7) ? "stand" : "hit";
}

export const spoonsPass = (hand: Card[]) => best(hand.map((_, i) => i), (i) => -held(hand, hand[i].r));

// how often this hand beats the others, over random deals
export function teenOdds(hand: Card[], foes: number): number {
  const mine = teenPatti(hand), rest = unseen(hand);
  let won = 0;
  for (let k = 0; k < 300; k++) { const a = Math.floor(Math.random() * rest.length), b = (a + 1 + Math.floor(Math.random() * 24)) % rest.length, c = (b + 25 + Math.floor(Math.random() * (rest.length - 49))) % rest.length; if (a !== c && cmp(mine, teenPatti([rest[a], rest[b], rest[c]])) > 0) won++; }
  return (won / 300) ** foes;
}
export function holdemOdds(hole: Card[], board: Card[], foes: number): number {
  const rest = unseen([...hole, ...board]), need = 5 - board.length;
  let won = 0;
  const N = 110;
  for (let k = 0; k < N; k++) {
    for (let i = 0; i < need + foes * 2; i++) { const j = i + Math.floor(Math.random() * (rest.length - i)), t = rest[i]; rest[i] = rest[j]; rest[j] = t; }
    const table = [...board, ...rest.slice(0, need)], mine = bestPoker([...hole, ...table]);
    let share = 1;
    for (let f = 0; f < foes && share; f++) { const c = cmp(mine, bestPoker([...rest.slice(need + f * 2, need + f * 2 + 2), ...table])); if (c < 0) share = 0; else if (!c) share /= 2; }
    won += share;
  }
  return won / N;
}

// the tile that sheds most while leaving something to play next
export function dominoMove(hand: [number, number][], ends: [number, number] | null): { i: number; side: "L" | "R" } | null {
  const ways = hand.flatMap(([a, b], i) => (!ends ? [{ i, side: "R" as const, open: [a, b] }] : [
    ...(a === ends[0] || b === ends[0] ? [{ i, side: "L" as const, open: [a === ends[0] ? b : a, ends[1]] }] : []), ...(a === ends[1] || b === ends[1] ? [{ i, side: "R" as const, open: [ends[0], a === ends[1] ? b : a] }] : []),
  ]));
  return ways.length ? best(ways, ({ i, open }) => hand[i][0] + hand[i][1] + (hand[i][0] === hand[i][1] ? 5 : 0) + hand.filter((t, k) => k !== i && t.some((v) => open.includes(v))).length * 2.5) : null;
}

export const pigHolds = (pot: number, mine: number, top: number) => mine + pot >= 100 || pot >= (top >= 80 ? 28 : 20);

export function farklePick(free: { v: number; i: number }[], score: (v: number[]) => number): number[] {
  const sets = Array.from({ length: 2 ** free.length - 1 }, (_, m) => free.filter((_, k) => ((m + 1) >> k) & 1)).filter((l) => score(l.map((x) => x.v)));
  return best(sets, (l) => score(l.map((x) => x.v)) + [450, 0, 40, 90, 160, 240][free.length - l.length]).map((x) => x.i);
}
export const farkleBanks = (total: number, left: number, mine: number, goal: number) => mine + total >= goal || total >= [4000, 200, 250, 400, 1000, 2600][left];

const PAR = [2, 5, 8, 12, 15, 18, 9, 15, 14, 6];
export function generalaBox(open: number[], score: (cat: number) => number) { return best(open, (c) => score(c) - PAR[c]); }
// tries each way of holding the dice and rolls the rest a few dozen times
export function generalaHold(dice: number[], open: number[], score: (cat: number, d: number[]) => number): boolean[] {
  const worth = (d: number[]) => Math.max(...open.map((c) => score(c, d) - PAR[c]));
  const masks = Array.from({ length: 32 }, (_, m) => dice.map((_, i) => !!((m >> i) & 1)));
  return best(masks, (keep) => { if (keep.every(Boolean)) return worth(dice) + 0.5; let v = 0; for (let k = 0; k < 70; k++) v += worth(dice.map((x, i) => (keep[i] ? x : 1 + Math.floor(Math.random() * 6)))); return v / 70; });
}

const atLeast = (n: number, need: number) => { let p = 0, c = 1; for (let k = 0; k <= n; k++) { if (k) c = (c * (n - k + 1)) / k; if (k >= need) p += c * (1 / 6) ** k * (5 / 6) ** (n - k); } return need <= 0 ? 1 : p; };
export function liarMove(mine: number[], total: number, bid: [number, number] | null): [number, number] | "call" {
  const odds = (q: number, f: number) => atLeast(total - mine.length, q - mine.filter((v) => v === f).length);
  const raises = [1, 2, 3, 4, 5, 6].flatMap((f): [number, number][] => { const q = !bid ? Math.max(1, Math.round(total / 6)) : f > bid[1] ? bid[0] : bid[0] + 1; return q > total ? [] : [[q, f]]; });
  const top = raises.length ? best(raises, ([q, f]) => odds(q, f) + Math.random() * 0.15) : null, real = bid ? odds(...bid) : 1;
  return bid && (!top || real < 0.22 || 1 - real > odds(...top) + 0.12) ? "call" : top!;
}

export const LENGTHS = [5, 4, 3, 3, 2];
// fleet and shots are the far side's own grid; only cells already fired at are looked at
export function seaShot(fleet: number[], shots: Set<number>, level: number): number {
  const N = 10, down = (id: number) => fleet.every((v, k) => v !== id || shots.has(k)), open = fleet.flatMap((_, k) => (shots.has(k) ? [] : [k])), lit = [...shots].filter((k) => fleet[k] >= 0 && !down(fleet[k]));
  const beside = (k: number) => [k % N ? k - 1 : -1, k % N < N - 1 ? k + 1 : -1, k - N, k + N].filter((j) => j >= 0 && j < 100 && !shots.has(j)), near = lit.flatMap(beside);
  if (level === 1) return near.length && Math.random() < 0.55 ? pick(near) : pick(open);
  if (level === 2) { const line = near.filter((j) => [1, N].some((d) => lit.includes(j - d) && lit.includes(j - 2 * d)) || [1, N].some((d) => lit.includes(j + d) && lit.includes(j + 2 * d))); return line.length ? pick(line) : near.length ? pick(near) : pick(open.filter((k) => (Math.floor(k / N) + k) % 2 === 0).concat(open.length < 20 ? open : [])); }
  const heat = Array<number>(100).fill(0);
  LENGTHS.forEach((len, id) => {
    if (down(id)) return;
    for (const d of [1, N]) for (let k = 0; k < 100; k++) {
      if (d === 1 ? (k % N) + len > N : k + (len - 1) * N > 99) continue;
      const cells = Array.from({ length: len }, (_, j) => k + j * d);
      if (cells.some((c) => shots.has(c) && !lit.includes(c))) continue;
      const w = 30 ** cells.filter((c) => lit.includes(c)).length;
      cells.forEach((c) => { if (!shots.has(c)) heat[c] += w; });
    }
  });
  return best(open, (k) => heat[k]);
}
