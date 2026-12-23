import { useSyncExternalStore } from "react";
import { games } from "@/lib/games";
import type { SpriteName } from "@/lib/sprites";

export type Save = {
  xp: number; wins: number; played: Record<string, number>; badges: string[];
  muted: boolean; shake: number | null; reduceFlash: boolean; flat: boolean; spin: boolean; rival: 0 | 1 | 2 | 3; second: boolean;
};
export type Tier = "small" | "medium" | "large";
type Fx =
  | { kind: "toast"; icon: SpriteName; text: string }
  | { kind: "confetti"; power: number }
  | { kind: "juice"; tier: Tier; label?: string };
type Badge = { id: string; icon: SpriteName; name: string; hint: string; test: (s: Save) => boolean };

const KEY = "play-anything:save";
const fresh: Save = { xp: 0, wins: 0, played: {}, badges: [], muted: false, shake: null, reduceFlash: false, flat: false, spin: false, rival: 0, second: false };
let save = fresh;
let loaded = false;
const saveSubs = new Set<() => void>();
const fxSubs = new Set<(fx: Fx) => void>();

export const XP_PER_LEVEL = 200;
export const levelOf = (xp: number) => Math.floor(xp / XP_PER_LEVEL) + 1;
const RANKS = ["Rookie", "Challenger", "Contender", "Pro", "Champion", "Legend"];
export const rankOf = (level: number) => RANKS[Math.min(RANKS.length - 1, Math.floor((level - 1) / 2))];

export const BADGES: Badge[] = [
  { id: "first-win", icon: "medal", name: "First Blood", hint: "Win any game", test: (s) => s.wins >= 1 },
  { id: "explorer", icon: "compass", name: "Explorer", hint: "Play 4 different games", test: (s) => Object.keys(s.played).length >= 4 },
  { id: "party", icon: "party", name: "Party Animal", hint: "Finish a group game", test: (s) => games.some((g) => g.cat === "party" && s.played[g.id]) },
  { id: "on-fire", icon: "flame", name: "On Fire", hint: "Win 10 games", test: (s) => s.wins >= 10 },
  { id: "completionist", icon: "crown", name: "Completionist", hint: `Play all ${games.length} games`, test: (s) => Object.keys(s.played).length >= games.length },
  { id: "legend", icon: "star", name: "Legend", hint: "Reach level 10", test: (s) => levelOf(s.xp) >= 10 },
];

function read() {
  if (!loaded && typeof window !== "undefined") {
    loaded = true;
    try {
      save = { ...fresh, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
    } catch {
      localStorage.removeItem(KEY);
    }
  }
  return save;
}

function write(next: Save) {
  save = next;
  localStorage.setItem(KEY, JSON.stringify(next));
  saveSubs.forEach((f) => f());
}

const subscribe = (f: () => void) => {
  saveSubs.add(f);
  return () => void saveSubs.delete(f);
};

export const useSave = () => useSyncExternalStore(subscribe, read, () => fresh);

export function onFx(f: (fx: Fx) => void) {
  fxSubs.add(f);
  return () => void fxSubs.delete(f);
}
const fx = (e: Fx) => fxSubs.forEach((f) => f(e));
const toast = (icon: SpriteName, text: string) => fx({ kind: "toast", icon, text });

export const toggleMute = () => write({ ...read(), muted: !read().muted });
export const setSettings = (patch: Partial<Pick<Save, "shake" | "reduceFlash" | "flat" | "spin" | "rival" | "second">>) => write({ ...read(), ...patch });
export const settings = () => read();
// null = follow the OS reduced-motion setting until the player picks a value
export const shakeStrength = (s: Save) =>
  s.shake ?? (typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1);

export function feedback(tier: Tier, sound?: () => void, label?: string) {
  sound?.();
  fx({ kind: "juice", tier, label });
}

let audio: AudioContext | null = null;
function tone(notes: number[], step: number, type: OscillatorType = "square") {
  if (read().muted) return;
  audio ??= new AudioContext();
  const ctx = audio;
  const t0 = ctx.currentTime;
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.05, t0 + i * step);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + (i + 1) * step);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0 + i * step);
    osc.stop(t0 + (i + 1) * step);
  });
}

export const sfx = {
  tick: () => tone([660], 0.035),
  place: () => tone([392, 587], 0.05),
  score: () => tone([784, 1175], 0.07, "triangle"),
  flip: () => tone([330, 494, 659], 0.06, "triangle"),
  up: () => tone([392, 523, 659, 784], 0.06),
  down: () => tone([523, 392, 311, 233], 0.08, "sawtooth"),
  win: () => tone([523, 659, 784, 1047], 0.11),
  level: () => tone([523, 659, 784, 1047, 1319, 1568], 0.09, "triangle"),
};

export function finish(gameId: string, outcome: "win" | "draw" | "done" | "loss") {
  const cur = read();
  const gain = outcome === "win" ? 50 : outcome === "draw" ? 25 : outcome === "loss" ? 15 : 40;
  const next: Save = {
    ...cur,
    xp: cur.xp + gain,
    wins: cur.wins + (outcome === "win" ? 1 : 0),
    played: { ...cur.played, [gameId]: (cur.played[gameId] ?? 0) + 1 },
  };
  const unlocked = BADGES.filter((b) => !cur.badges.includes(b.id) && b.test(next));
  next.badges = [...cur.badges, ...unlocked.map((b) => b.id)];
  write(next);

  feedback(outcome === "win" ? "large" : "medium", outcome === "loss" ? sfx.down : sfx.win);
  if (outcome !== "loss") fx({ kind: "confetti", power: outcome === "win" ? 1 : 0.5 });
  toast("bolt", `+${gain} XP`);
  if (levelOf(next.xp) > levelOf(cur.xp)) {
    setTimeout(() => {
      feedback("large", sfx.level);
      fx({ kind: "confetti", power: 2 });
      toast("levelup", `Level ${levelOf(next.xp)}: ${rankOf(levelOf(next.xp))}!`);
    }, 700);
  }
  unlocked.forEach((b) => toast(b.icon, `Badge unlocked: ${b.name}`));
}
