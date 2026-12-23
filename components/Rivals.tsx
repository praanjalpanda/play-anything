"use client";

import { useEffect, useEffectEvent, type CSSProperties } from "react";
import { feedback, setSettings, sfx, useSave } from "@/lib/arcade";
import type { Level } from "@/lib/bot/search";
import type { Ask } from "@/lib/bot/worker";
import { botsFor } from "@/lib/games";

const NAMES = ["Friends", "Easy", "Medium", "Tough"];

// level 0 means people only. me is the side the person plays when the computer has the other.
export function useRival(id: string) {
  const { rival, second } = useSave(), bots = botsFor(id), level = (bots === 1 && rival ? 1 : bots && rival) as 0 | Level;
  return { level, me: (second && bots === 3 ? 2 : 1) as 1 | 2, name: bots === 1 ? "Computer" : `${NAMES[level]} bot` };
}

export default function Rivals({ id, sides, you }: { id: string; sides?: [string, string]; you?: string }) {
  const { level, me } = useRival(id), bots = botsFor(id);
  if (!bots) return null;
  const set = (rival: 0 | Level) => { feedback("small", sfx.tick); setSettings({ rival }); };
  return (
    <div className="views rivals" role="group" aria-label="Play against" style={{ "--k": bots === 1 ? 2 : 4 } as CSSProperties}>
      {(bots === 1 ? [0, 2] : [0, 1, 2, 3]).map((v) => <button key={v} aria-pressed={bots === 1 ? !!v === !!level : v === level} onClick={() => set(v as 0 | Level)}>{bots === 1 && v ? "Computer" : NAMES[v]}</button>)}
      {sides && level > 0 && <button className="swap" onClick={() => setSettings({ second: me === 1 })} aria-label={`Swap sides. You are ${sides[me - 1]}`}>⇄ <span>You are {sides[me - 1]}</span></button>}
      {you && level > 0 && <small>You are {you}</small>}
    </div>
  );
}

let worker: Worker | undefined, asked = 0;
const waiting = new Map<number, (move: unknown) => void>();
function ask(q: Omit<Ask, "n">): Promise<unknown> {
  if (!worker) {
    worker = new Worker(new URL("../lib/bot/worker.ts", import.meta.url));
    worker.onmessage = ({ data }) => { waiting.get(data.n)?.(data.move); waiting.delete(data.n); };
  }
  return new Promise((done) => { waiting.set(++asked, done); worker!.postMessage({ ...q, n: asked }); });
}

// Moves for the computer's side of a board. wait is how long the last move takes to play out on screen.
export function useBot<S, M>({ id, state, side, over, wait = 650, seen = [], act }: { id: string; state: S; side: 1 | 2; over: boolean; wait?: number; seen?: string[]; act: (move: M | null) => void }) {
  const rival = useRival(id), mine = rival.level > 0 && !over && side !== rival.me, go = useEffectEvent(act), past = useEffectEvent(() => seen);
  useEffect(() => {
    if (!mine) return;
    const from = performance.now();
    let timer = 0, off = false;
    ask({ id, state, level: rival.level as Level, seen: past() }).then((move) => { if (!off) timer = window.setTimeout(() => go(move as M | null), Math.max(0, wait - (performance.now() - from))); });
    return () => { off = true; clearTimeout(timer); };
  }, [mine, id, state, rival.level, wait]);
  return { ...rival, mine };
}

// For games with dice and cards the choice is quick, so there is no worker. step changes whenever the computer has something new to do.
export function useTurn(mine: boolean, step: unknown, act: () => void, wait = 900) {
  const go = useEffectEvent(act);
  useEffect(() => {
    if (!mine) return;
    const t = setTimeout(() => go(), wait);
    return () => clearTimeout(t);
  }, [mine, step, wait]);
}
// the same as a component, for games that only know what to do further down
export function Bot({ on, step, act, wait }: { on: boolean; step: unknown; act: () => void; wait?: number }) {
  useTurn(on, step, act, wait);
  return null;
}
