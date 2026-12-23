// Mancala games. Every seed keeps its own number, so the table can show each one leaving a pit and dropping in the next.
// Pits run counter-clockwise: 0..n-1 is the near row left to right, n..2n-1 the far row right to left. Stores are 2n (near) and 2n+1 (far).
export type Drop = [seed: number, pit: number, beat: number];
export type Sow = { holes: number[][]; turn: 0 | 1; win: -1 | 0 | 1 | 2; note: string; log: Drop[]; tuz: [number, number]; idle: number };
export type Option = { pit: number; way?: 1 | -1 };
export type SowGame = { n: number; seeds: number; stores: boolean; big?: boolean; mirror?: boolean; ways?: boolean; legal: (s: Sow) => Option[]; play: (s: Sow, o: Option) => Sow; worth?: (seed: number) => number };

const mine = (n: number, who: number, pit: number) => pit < 2 * n && (pit < n ? 0 : 1) === who;
export const total = (g: SowGame, s: Sow, hole: number) => s.holes[hole].reduce((a, id) => a + (g.worth?.(id) ?? 1), 0);

export function beginSow({ n, seeds }: SowGame): Sow {
  let id = 0;
  return { holes: Array.from({ length: 2 * n + 2 }, (_, i) => (i < 2 * n ? Array.from({ length: seeds }, () => id++) : [])), turn: 0, win: -1, note: "", log: [], tuz: [-1, -1], idle: 0 };
}
function hands(s: Sow) {
  const holes = s.holes.map((h) => [...h]), log: Drop[] = [];
  let beat = 0;
  const drop = (id: number, to: number) => { holes[to].push(id); log.push([id, to, beat++]); };
  const sweep = (from: number, to: number) => { const ids = holes[from].splice(0); ids.forEach((id) => { holes[to].push(id); log.push([id, to, beat]); }); if (ids.length) beat += 2; return ids.length; };
  return { holes, log, drop, sweep, take: (h: number) => holes[h].splice(0) };
}
const row = (n: number, who: number) => Array.from({ length: n }, (_, k) => k + who * n);
const full = (n: number, s: { holes: number[][] }, who: number) => row(n, who).filter((i) => s.holes[i].length);
const judge = (g: SowGame, s: Sow): Sow => { const a = total(g, s, 2 * g.n), b = total(g, s, 2 * g.n + 1); return { ...s, win: a === b ? 2 : a > b ? 0 : 1 }; };
// each side keeps what is left in its own row
const clear = (g: SowGame, s: Sow): Sow => { const h = hands(s); for (const who of [0, 1]) row(g.n, who).forEach((i) => h.sweep(i, 2 * g.n + who)); return judge(g, { ...s, holes: h.holes, log: [...s.log, ...h.log.map(([a, b, c]): Drop => [a, b, c + s.log.length])] }); };
const other = (t: 0 | 1): 0 | 1 => (t ? 0 : 1);

// Kalah stops at the first drop. Congkak lifts and carries on whenever it lands in a pit that already had seeds.
const kalah = (n: number, seeds: number, relay: boolean): SowGame => {
  const g: SowGame = { n, seeds, stores: true, mirror: relay, legal: (s) => full(n, s, s.turn).map((pit) => ({ pit })), play: (s, { pit }) => {
    const h = hands(s), me = s.turn, store = 2 * n + me, order = [...row(n, me), store, ...row(n, 1 - me)];
    let at = order.indexOf(pit), turn = other(me), note = "", hand = h.take(pit);
    for (;;) {
      while (hand.length) { at = (at + 1) % order.length; h.drop(hand.shift()!, order[at]); }
      const end = order[at];
      if (end === store) { turn = me; note = "Last seed in your store. Go again."; break; }
      if (h.holes[end].length > 1 && relay) { hand = h.take(end); continue; }
      const facing = 2 * n - 1 - end;
      if (h.holes[end].length === 1 && mine(n, me, end) && h.holes[facing].length) note = `Captured ${h.sweep(facing, store) + h.sweep(end, store)}.`;
      break;
    }
    const q: Sow = { ...s, holes: h.holes, log: h.log, turn, note };
    return full(n, q, 0).length && full(n, q, 1).length ? q : clear(g, q);
  } };
  return g;
};

const oware: SowGame = { n: 6, seeds: 4, stores: true, legal: (s) => {
  const own = full(6, s, s.turn);
  return (full(6, s, 1 - s.turn).length ? own : own.filter((i) => s.holes[i].length >= 6 * (s.turn + 1) - i)).map((pit) => ({ pit }));
}, play: (s, { pit }) => {
  const h = hands(s), me = s.turn, hand = h.take(pit), hits: number[] = [];
  let at = pit, note = "";
  while (hand.length) { at = (at + 1) % 12; if (at !== pit) h.drop(hand.shift()!, at); }
  for (let i = at; mine(6, 1 - me, i) && [2, 3].includes(h.holes[i].length) && !hits.includes(i); i = (i + 11) % 12) hits.push(i);
  if (hits.length && full(6, h, 1 - me).every((i) => hits.includes(i))) note = "That would take everything, so it takes nothing.";
  else if (hits.length) note = `Captured ${hits.reduce((a, i) => a + h.sweep(i, 12 + me), 0)}.`;
  const q: Sow = { ...s, holes: h.holes, log: h.log, turn: other(me), note, idle: note.startsWith("Captured") ? 0 : s.idle + 1 };
  if (q.idle > 60) return { ...clear(oware, q), note: "Thirty turns each with no capture. Everyone keeps their own side." };
  return q.holes[12].length > 24 || q.holes[13].length > 24 ? judge(oware, q) : oware.legal(q).length ? q : clear(oware, q);
} };

const pallanguzhi: SowGame = { n: 7, seeds: 5, stores: true, legal: (s) => full(7, s, s.turn).map((pit) => ({ pit })), play: (s, { pit }) => {
  const h = hands(s), me = s.turn;
  let at = pit, hand = h.take(pit), took = 0, fours = 0;
  for (let laps = 0; laps < 200; laps++) {
    while (hand.length) { at = (at + 1) % 14; h.drop(hand.shift()!, at); if (h.holes[at].length === 4) { h.sweep(at, mine(7, 0, at) ? 14 : 15); fours++; } }
    const next = (at + 1) % 14;
    if (h.holes[next].length) { hand = h.take(next); at = next; continue; }
    took = h.sweep((next + 1) % 14, 14 + me);
    break;
  }
  const q: Sow = { ...s, holes: h.holes, log: h.log, turn: other(me), note: [took && `Captured ${took}.`, fours && `${fours} pit${fours > 1 ? "s" : ""} reached four and went to the owner.`].filter(Boolean).join(" "), idle: took || fours ? 0 : s.idle + 1 };
  if (q.idle > 60) return { ...clear(pallanguzhi, q), note: "Thirty turns each with no capture. Everyone keeps their own side." };
  return full(7, q, q.turn).length ? q : clear(pallanguzhi, q);
} };

const toguz: SowGame = { n: 9, seeds: 9, stores: true, legal: (s) => full(9, s, s.turn).filter((i) => !s.tuz.includes(i)).map((pit) => ({ pit })), play: (s, { pit }) => {
  const h = hands(s), me = s.turn, hand = h.take(pit), tuz: [number, number] = [...s.tuz];
  let at = hand.length > 1 ? pit - 1 : pit, note = "";
  while (hand.length) { at = (at + 1) % 18; h.drop(hand.shift()!, at); }
  const size = h.holes[at].length, there = mine(9, 1 - me, at) && !tuz.includes(at), twin = tuz[1 - me] >= 0 && tuz[1 - me] % 9 === at % 9;
  if (there && size === 3 && tuz[me] < 0 && at % 9 !== 8 && !twin) { tuz[me] = at; h.sweep(at, 18 + me); note = "Three makes a tuz. Every seed that lands there is yours from now on."; }
  else if (there && size % 2 === 0) note = `Even, so ${h.sweep(at, 18 + me)} captured.`;
  tuz.forEach((t, who) => { if (t >= 0) h.sweep(t, 18 + who); });
  const q: Sow = { ...s, holes: h.holes, log: h.log, turn: other(me), note, tuz };
  return q.holes[18].length > 81 || q.holes[19].length > 81 ? judge(toguz, q) : toguz.legal(q).length ? q : clear(toguz, q);
} };

// O an quan: five small squares each side of a ring of twelve, with a mandarin square at each end. Here the ring is 0-4, right mandarin 5, 6-10, left mandarin 11.
const QUAN = [50, 51];
const quan: SowGame = { n: 6, seeds: 5, stores: true, ways: true, big: true, worth: (id) => (QUAN.includes(id) ? 10 : 1),
  legal: (s) => row(5, 0).map((k) => k + s.turn * 6).filter((i) => s.holes[i].length).flatMap((pit) => [{ pit, way: 1 as const }, { pit, way: -1 as const }]),
  play: (s, { pit, way = 1 }) => {
    const h = hands(s), me = s.turn, step = (i: number) => (i + way + 12) % 12, end = (i: number) => i === 5 || i === 11;
    let at = pit, hand = h.take(pit), took = 0;
    for (let laps = 0; laps < 200; laps++) {
      while (hand.length) { at = step(at); h.drop(hand.shift()!, at); }
      let next = step(at);
      if (h.holes[next].length) { if (end(next)) break; hand = h.take(next); at = next; continue; }
      while (!h.holes[next].length && h.holes[step(next)].length) { took += total(quan, { ...s, holes: h.holes }, step(next)); h.sweep(step(next), 12 + me); next = step(step(next)); }
      break;
    }
    let q: Sow = { ...s, holes: h.holes, log: h.log, turn: other(me), note: took ? `Captured ${took}.` : "" };
    const small = (who: number) => row(5, 0).map((k) => k + who * 6);
    if (!q.holes[5].length && !q.holes[11].length) { const e = hands(q); for (const who of [0, 1]) small(who).forEach((i) => e.sweep(i, 12 + who)); return judge(quan, { ...q, holes: e.holes }); }
    if (small(q.turn).every((i) => !q.holes[i].length)) {
      const e = hands(q), purse = e.holes[12 + q.turn], stones = purse.filter((id) => !QUAN.includes(id)).slice(0, 5);
      if (stones.length < 5) { for (const who of [0, 1]) small(who).forEach((i) => e.sweep(i, 12 + who)); return judge(quan, { ...q, holes: e.holes }); }
      e.holes[12 + q.turn] = purse.filter((id) => !stones.includes(id));
      small(q.turn).forEach((i, k) => e.drop(stones[k], i));
      q = { ...q, holes: e.holes, log: [...q.log, ...e.log.map(([a, b, c]): Drop => [a, b, c + q.log.length])], note: `${q.note} Empty row, so five captured stones go back out.`.trim() };
    }
    return q;
  } };
const quanStart = (): Sow => ({ holes: [...Array.from({ length: 12 }, (_, i) => (i === 5 ? [50] : i === 11 ? [51] : Array.from({ length: 5 }, (_, k) => (i > 5 ? i - 1 : i) * 5 + k))), [], []], turn: 0, win: -1, note: "", log: [], tuz: [-1, -1], idle: 0 });

export const SOWS: Record<string, SowGame> = { kalah: kalah(6, 4, false), congkak: kalah(7, 7, true), oware, pallanguzhi, "toguz-korgool": toguz, "o-an-quan": quan };
export const startSow = (id: string) => (id === "o-an-quan" ? quanStart() : beginSow(SOWS[id]));
