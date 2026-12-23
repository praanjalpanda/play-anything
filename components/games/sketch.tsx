"use client";

import { useRef, useState, type PointerEvent } from "react";
import TimedTeams from "@/components/kit/TimedTeams";
import { Gate } from "@/components/kit/cards";
import { useBot } from "@/components/Rivals";
import { feedback, finish, sfx } from "@/lib/arcade";
import { drawLine, near, seedSpots, spotAt, type Pt, type Sprouts as Sheet } from "@/lib/sprouts";

const INKS = ["#1a1030", "#ff3d8b", "#22d3ee", "#ffc93c", "#16a34a", "#ffffff"];

export function Sketch({ onDone }: { onDone?: (url: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const last = useRef<[number, number] | null>(null);
  const [ink, setInk] = useState(INKS[0]);
  const pos = (e: PointerEvent<HTMLCanvasElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 800, ((e.clientY - r.top) / r.height) * 500];
  };
  const draw = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!last.current) return;
    const ctx = ref.current!.getContext("2d")!, p = pos(e);
    ctx.strokeStyle = ink;
    ctx.lineWidth = ink === "#ffffff" ? 26 : 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(...last.current);
    ctx.lineTo(...p);
    ctx.stroke();
    last.current = p;
  };
  const clear = () => {
    const ctx = ref.current!.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 800, 500);
  };
  return (
    <div className="sketch">
      <canvas ref={(el) => { ref.current = el; if (el && !el.dataset.ready) { el.dataset.ready = "1"; el.getContext("2d")!.fillStyle = "#fff"; el.getContext("2d")!.fillRect(0, 0, 800, 500); } }}
        width={800} height={500} aria-label="Drawing canvas"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = pos(e); }}
        onPointerMove={draw} onPointerUp={() => (last.current = null)} />
      <div className="row">
        {INKS.map((c) => <button key={c} className={`ink ${ink === c ? "on" : ""}`} style={{ background: c }} onClick={() => setInk(c)} aria-label={c === "#ffffff" ? "Eraser" : `Ink ${c}`} />)}
        <button onClick={clear}>Clear</button>
        {onDone && <button className="primary" onClick={() => onDone(ref.current!.toDataURL("image/png"))}>Done drawing ▶</button>}
      </div>
    </div>
  );
}

const PICTURE_WORDS = ["house", "rocket", "cat", "bicycle", "pizza", "tree", "umbrella", "fish", "guitar", "volcano", "robot", "snowman", "castle", "car", "dragon", "phone", "glasses", "cake", "sun", "spider", "train", "mountain", "ghost", "crown", "kite", "camera", "butterfly", "lighthouse", "tent", "elephant"].map((word) => ({ word }));

export function SketchIt() {
  return <TimedTeams gameId="sketch-it" deck={PICTURE_WORDS} secret stage={(k) => <Sketch key={`sketch-${k}`} />}
    intro="The drawer holds Peek to see the word, then draws it. No letters or numbers. Teammates shout guesses." />;
}

export function SketchTelephone() {
  const [players, setPlayers] = useState(0);
  const [chain, setChain] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  if (!players)
    return (
      <div className="box" style={{ textAlign: "center" }}>
        <p className="huge">HOW MANY PLAYERS?</p>
        <div className="row">{[3, 4, 5, 6, 7, 8].map((n) => <button key={n} className="primary xl" onClick={() => setPlayers(n)}>{n}</button>)}</div>
      </div>
    );
  const step = chain.length, done = step >= players, drawing = step % 2 === 1;
  const add = (v: string) => {
    const next = [...chain, v];
    setChain(next);
    setDraft("");
    if (next.length >= players) finish("sketch-telephone", "done");
    else feedback("small", sfx.flip);
  };

  if (done)
    return (
      <div className="box" style={{ textAlign: "center" }}>
        <p className="huge">THE REVEAL</p>
        {chain.map((v, k) => (
          <div key={k} className="tele-step">
            <span className="kicker">Player {k + 1} {k % 2 ? "drew" : k ? "guessed" : "wrote"}</span>
            {k % 2 ? <img src={v} alt={`Player ${k + 1}'s drawing`} /> : <p className="prompt">{v}</p>}
          </div>
        ))}
        <div className="row"><button className="primary xl" onClick={() => { setChain([]); setPlayers(0); }}>Play again</button></div>
      </div>
    );

  return (
    <Gate key={step} who={`Player ${step + 1}`} note={step === 0 ? "Write a phrase for the next player to draw." : drawing ? "Draw the phrase you're shown." : "Guess what this drawing shows."}>
      <div className="box" style={{ textAlign: "center" }}>
        {step > 0 && (drawing ? <p className="prompt">{chain[step - 1]}</p> : <img className="tele-img" src={chain[step - 1]} alt="The previous player's drawing" />)}
        {drawing ? <Sketch onDone={add} /> : (
          <form className="row" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) add(draft.trim()); }}>
            <label>{step === 0 ? "Phrase" : "Your guess"} <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={60} autoComplete="off" /></label>
            <button type="submit" className="primary">Submit ▶</button>
          </form>
        )}
      </div>
    </Gate>
  );
}

export function Sprouts() {
  const [g, setG] = useState<Sheet | null>(null);
  const [live, setLive] = useState<Pt[]>([]);
  const svg = useRef<SVGSVGElement>(null);
  const concede = () => { finish("sprouts", bot.level && g!.turn === bot.me ? "loss" : "win"); setG({ ...g!, winner: 3 - g!.turn }); };
  const bot = useBot<Sheet | null, Pt[]>({ id: "sprouts", state: g, side: (g?.turn ?? 1) as 1 | 2, over: !g || !!g.winner, act: (l) => { if (!l) return concede(); feedback("small", sfx.place); setG(drawLine(g!, l) as Sheet); } });
  if (!g)
    return (
      <div className="box" style={{ textAlign: "center" }}>
        <p className="huge">HOW MANY SPOTS?</p>
        <div className="row">{[2, 3, 4, 5].map((n) => <button key={n} className="primary xl" onClick={() => setG(seedSpots(n))}>{n}</button>)}</div>
      </div>
    );
  const at = (e: PointerEvent<SVGSVGElement>): Pt => {
    const r = svg.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 62];
  };
  const finishCurve = () => {
    const pts = live;
    setLive([]);
    if (pts.length < 3) return;
    const q = drawLine(g, pts);
    if (typeof q === "string") return setG({ ...g, note: q });
    feedback("small", sfx.place);
    setG(q);
  };
  const name = (p: number) => (p === 1 ? <span className="pk">PINK</span> : <span className="cy">CYAN</span>);

  return (
    <>
      <p className="status">{g.winner ? <>{name(g.winner)} WINS!</> : <>{name(g.turn)} {bot.mine ? "IS THINKING" : "TO DRAW"} · {g.spots.filter((s) => s.deg < 3).length} spots alive</>}</p>
      {g.note && <p className="muted" style={{ textAlign: "center" }}>{g.note}</p>}
      <svg ref={svg} className="sprouts" viewBox="0 0 100 62"
        onPointerDown={(e) => { if (g.winner || bot.mine) return; e.currentTarget.setPointerCapture(e.pointerId); const p = at(e); if (spotAt(g, p) >= 0) setLive([g.spots[spotAt(g, p)].p, p]); }}
        onPointerMove={(e) => { if (!live.length) return; const p = at(e); if (!near(p, live[live.length - 1], 0.8)) setLive([...live, p]); }}
        onPointerUp={finishCurve}>
        {g.curves.map((c, k) => <polyline key={k} points={c.map((p) => p.join(",")).join(" ")} className="sprout-line" />)}
        {live.length > 0 && <polyline points={live.map((p) => p.join(",")).join(" ")} className="sprout-line live" />}
        {g.spots.map((s, k) => <circle key={k} cx={s.p[0]} cy={s.p[1]} r={1.8} className={`sprout-spot ${s.deg >= 3 ? "dead" : ""}`} />)}
      </svg>
      <div className="row">
        {!g.winner && !bot.mine && <button onClick={concede}>{g.turn === 1 ? "Pink" : "Cyan"} can&apos;t move: concede</button>}
        <button onClick={() => setG(null)}>↻ New game</button>
      </div>
      <p className="muted" style={{ textAlign: "center" }}>Drag from a spot to a spot. Each new line gets a new spot in its middle. A spot holds three lines at most. The last player able to move wins.</p>
    </>
  );
}
