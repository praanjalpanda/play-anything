import { useEffect, useState, useSyncExternalStore } from "react";
import { setSettings, useSave } from "@/lib/arcade";

export function Views({ turns, onNew }: { turns?: boolean; onNew: () => void }) {
  const { flat, spin } = useSave();
  return (
    <div className="views" role="group" aria-label="Game and view">
      <button className="new" onClick={onNew}>↻ New game</button>
      <button aria-pressed={flat} aria-label="2D, seen from above" onClick={() => setSettings({ flat: true })}>2D</button>
      <button aria-pressed={!flat} onClick={() => setSettings({ flat: false })}>3D</button>
      {turns && <button aria-pressed={spin} onClick={() => setSettings({ spin: !spin })} title="Turn the board to face whoever's move it is">⟲ Turn board</button>}
    </div>
  );
}

const PHONE = "(max-width: 640px)";
const onPhone = (f: () => void) => { const m = matchMedia(PHONE); m.addEventListener("change", f); return () => m.removeEventListener("change", f); };
// A long board lies across a wide screen, but stands on end on a phone. Its bottom edge goes to the right.
export const useTall = (w: number, h: number) => useSyncExternalStore(onPhone, () => matchMedia(PHONE).matches, () => false) && w > h * 1.5;

// True while the far side's player should be looking at the board from their end. fixed is for playing the computer, when the board always faces the person. Waits for the move to finish first.
export function useTurned(far: boolean, wait = 500, fixed?: boolean) {
  const { flat, spin } = useSave(), want = fixed ?? (spin && far), pause = flat ? 450 : wait;
  const [turned, setTurned] = useState(want);
  useEffect(() => {
    const t = setTimeout(() => setTurned(want), pause);
    return () => clearTimeout(t);
  }, [want, pause]);
  return turned;
}
