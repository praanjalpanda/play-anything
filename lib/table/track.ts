// Snakes and Ladders and the Game of the Goose: one counter each, pure dice.
export type Track = { pos: number[]; turn: number; wait: number[]; note: string; winner: number; trail: Record<number, number[]>; slid: Record<number, number> };
export const JUMPS: Record<number, number> = { 4: 14, 9: 31, 20: 38, 28: 84, 40: 59, 51: 67, 63: 81, 71: 91, 17: 7, 54: 34, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 99: 78 };
export const GEESE = [5, 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 54, 59];
export const HAZARDS: Record<number, string> = { 6: "Bridge", 19: "Inn", 31: "Well", 42: "Maze", 52: "Prison", 58: "Death" };

export const beginTrack = (n: number): Track => ({ pos: Array(n).fill(0), turn: 0, wait: Array(n).fill(0), note: "", winner: -1, trail: {}, slid: {} });
const run = (a: number, b: number) => Array.from({ length: Math.abs(b - a) }, (_, i) => a + (i + 1) * Math.sign(b - a));

export function snakes(s: Track, [d]: number[], names: string[]): Track {
  const me = s.turn, from = s.pos[me], pos = [...s.pos], next = { ...s, trail: {}, slid: {}, turn: (me + 1) % pos.length };
  if (from + d > 100) return { ...next, note: `${names[me]} rolled ${d} but needs exactly ${100 - from}.` };
  const step = from + d, to = JUMPS[step] ?? step;
  pos[me] = to;
  return { ...next, pos, turn: to === 100 ? me : next.turn, winner: to === 100 ? me : -1, trail: { [me]: run(from, step) }, slid: to === step ? {} : { [me]: step }, note: to > step ? `${names[me]} climbs from ${step} to ${to}.` : to < step ? `Bitten at ${step}. ${names[me]} slides to ${to}.` : `${names[me]} moves to ${to}.` };
}

const HELD = 99; // stays put until somebody else lands on the same square
export function goose(s: Track, dice: number[], names: string[]): Track {
  const me = s.turn, d = dice[0] + dice[1], start = s.pos[me], pos = [...s.pos], wait = [...s.wait], path: number[] = [], who = names[me];
  let at = start, dir = 1, note = "";
  const walk = (n: number) => { for (let i = 0; i < n; i++) { if (at === 63) dir = -1; at += dir; path.push(at); } };
  if (start === 0 && d === 9) { at = dice.includes(6) ? 26 : 53; path.push(at); note = `Nine on the first throw takes ${who} straight to ${at}.`; }
  else {
    walk(d);
    for (let hops = 0; GEESE.includes(at) && hops < 9; hops++) { note = "A goose! Same number again."; walk(d); }
  }
  if (at === 6) { path.push((at = 12)); note = "Over the bridge to 12."; }
  else if (at === 42) { path.push((at = 30)); note = "Lost in the maze. Back to 30."; }
  else if (at === 58) { path.push((at = 0)); note = `Death. ${who} starts again.`; }
  else if (at === 19) { wait[me] = 1; note = "A night at the inn. Miss a turn."; }
  else if (at === 31 || at === 52) { wait[me] = HELD; note = `Stuck in the ${at === 31 ? "well" : "prison"} until someone else lands there.`; }
  pos[me] = at;
  const trail: Track["trail"] = { [me]: path };
  if (at > 0 && at < 63) pos.forEach((q, i) => { if (i !== me && q === at) { pos[i] = start; wait[i] = 0; trail[i] = [start]; note += ` ${names[i]} is bumped back to ${start || "the start"}.`; } });
  if (at === 63) return { ...s, pos, wait, trail, slid: {}, winner: me, note: "" };
  let turn = me;
  for (let guard = 0; ; guard++) {
    turn = (turn + 1) % pos.length;
    if (!wait[turn]) break;
    if (wait[turn] < HELD) wait[turn]--;
    if (guard > pos.length * 2) wait.fill(0);
  }
  return { ...s, pos, wait, trail, slid: {}, turn, note: note.trim() || `${who} moves to ${at}.` };
}
