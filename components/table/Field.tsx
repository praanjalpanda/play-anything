"use client";

import dynamic from "next/dynamic";
import { useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { feedback, sfx, useSave } from "@/lib/arcade";
import type { Geo } from "@/lib/table/core";
import { inkOn } from "./Figure";
import type { Look } from "./looks";
import type { Well } from "./stage";
import { BoardArt, boardBox } from "./Table";
import { Views, useTall } from "./Views";

export type Pt = [number, number];
export type Shape = "pawn" | "disc" | "seed" | "peg";
// path is every point the token passes on its way to at; when gives the second each point is reached; from glide on it slides instead of hopping
export type Token = { id: string; at: Pt; y?: number; color: string; shape: Shape; r: number; live?: boolean; label?: string; pick?: () => void; path?: Pt[]; when?: number[]; glide?: number };
export type Zone = { id: string; at: Pt; r: number; label: string; live?: boolean; pick?: () => void; text?: ReactNode };
export type DiceKind = "d6" | "stick" | "cowrie" | "pyramid" | "long";
export type Dice = { kind: DiceKind; values: number[]; roll: number; spent?: number };
export type Relief = { snakes: { pts: Pt[]; color: string }[]; ladders: [Pt, Pt][] };
export type FieldProps = { look: Look; w: number; h: number; art?: ReactNode; tokens: Token[]; zones?: Zone[]; dice?: Dice; wells?: Well[]; relief?: Relief; turned?: boolean };

export const SEATS = [["Red", "#dd4437"], ["Blue", "#2673cf"], ["Yellow", "#f0b22c"], ["Green", "#2c9a58"]] as const;
export const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
export const blank = (w: number, h: number): Geo => ({ w, h, r: 4, pts: [], rows: [], rays: [], cells: [] });
export const buttonsOf = ({ zones = [], tokens }: FieldProps) => [...zones, ...tokens.filter((t) => t.pick).map((t) => ({ id: t.id, at: t.at, r: t.r * 1.3, label: t.label ?? "", live: t.live, pick: t.pick, text: null }))];

const Field3D = dynamic(() => import("./Field3D"), { ssr: false, loading: () => <div className="tbl tbl3" /> });
const calmly = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

// Shows the dice tumbling first, then hands the result to the game
export function useThrow() {
  const [rolling, setRolling] = useState(false), busy = useRef(false);
  const cast = (after: () => void) => {
    if (busy.current) return;
    busy.current = true;
    setRolling(true);
    sfx.tick();
    setTimeout(() => { busy.current = false; setRolling(false); after(); }, calmly() ? 0 : 950);
  };
  return [rolling, cast] as const;
}

const FlatDie = ({ kind, v, x }: { kind: DiceKind; v: number; x: number }) => {
  const pips = PIPS[v]?.map((k) => <circle key={k} cx={((k % 3) - 1) * 2.6} cy={(Math.floor(k / 3) - 1) * 2.6} r={1.05} fill="#22181a" />);
  return (
    <g transform={`translate(${x} 0)`}>
      {kind === "d6" || kind === "long" ? <><rect x={-5} y={-5} width={10} height={10} rx={kind === "d6" ? 2 : 0.8} fill="#fdf6e6" />{pips}</>
        : kind === "stick" ? <rect x={-1.7} y={-6} width={3.4} height={12} rx={1.2} fill={v ? "#f6e3b4" : "#4a2a18"} />
        : kind === "cowrie" ? <><ellipse rx={3.6} ry={5} fill="#f8ecd6" />{v ? <path d="M0-3.6V3.6" stroke="#6b3b22" strokeWidth={1.3} strokeDasharray=".8 .5" /> : <ellipse cx={-1} cy={-1.4} rx={1.2} ry={2} fill="#fff" />}</>
        : <><path d="M0-5 5 4H-5z" fill="#2a2023" /><circle cy={-2.6} r={1.7} fill={v ? "#fff" : "#5a474c"} /></>}
    </g>
  );
};

function FlatToken({ t }: { t: Token }) {
  const ink = inkOn(t.color), s = t.r / 10;
  return (
    <g className="hopper" style={{ transform: `translate(${t.at[0]}px, ${t.at[1]}px)` }}>
      <g transform={`scale(${s})`}>
        {t.live && <circle r={12.4} fill="none" stroke="#fff" strokeWidth={2.4} className="target" />}
        <ellipse cy={1.8} rx={10} ry={9.6} fill="#0005" />
        <circle r={10} fill={t.color} stroke={t.shape === "seed" ? "none" : ink} strokeOpacity={0.35} strokeWidth={1.2} />
        {t.shape === "pawn" ? <circle r={5} fill="#fff" fillOpacity={0.35} /> : t.shape === "disc" ? <circle r={6.4} fill="none" stroke={ink} strokeOpacity={0.35} strokeWidth={1.4} /> : <ellipse cx={-3} cy={-4} rx={3} ry={2} fill="#fff" fillOpacity={0.5} />}
      </g>
    </g>
  );
}

function Flat(p: FieldProps) {
  const { look, w, h, art, tokens, dice, wells, relief, turned } = p, id = useId().replace(/:/g, ""), geo = blank(w, h), { B, W, H } = boardBox(geo), foot = dice ? 16 : 1.6, tall = useTall(w, h), [across, down] = tall ? [H, W] : [W, H];
  return (
    <div className="tbl" style={{ aspectRatio: `${across} / ${down + foot}`, "--ar": across / (down + foot), "--mark": look.mark } as CSSProperties}>
      <svg viewBox={`${-B} ${-B} ${across} ${down + foot}`} aria-hidden>
        <g transform={tall ? `translate(0 ${w}) rotate(-90)` : undefined}>
        <g className={`turner ${turned ? "turned" : ""}`} style={{ transformOrigin: `${w / 2}px ${h / 2}px` }}>
        <BoardArt geo={geo} look={look} id={id} />
        {art}
        {wells?.map((o, i) => <ellipse key={i} cx={o.x} cy={o.y} rx={o.rx} ry={o.ry} fill={look.alt} stroke="#0006" strokeWidth={1.2} />)}
        {relief?.ladders.map(([a, b], i) => <FlatLadder key={i} a={a} b={b} />)}
        {relief?.snakes.map((s, i) => <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round"><polyline points={s.pts.join(" ")} stroke="#0006" strokeWidth={4.2} transform="translate(.5 .8)" /><polyline points={s.pts.join(" ")} stroke={s.color} strokeWidth={3.4} /><polyline points={s.pts.join(" ")} stroke="#fff6" strokeWidth={1.1} strokeDasharray="1.4 2.2" /><circle cx={s.pts[0][0]} cy={s.pts[0][1]} r={2.6} fill={s.color} /><g fill="#fff"><circle cx={s.pts[0][0] - 1} cy={s.pts[0][1] - 0.8} r={0.8} /><circle cx={s.pts[0][0] + 1} cy={s.pts[0][1] - 0.8} r={0.8} /></g></g>)}
        {tokens.map((t) => <FlatToken key={t.id} t={t} />)}
        </g>
        </g>
        {dice && <g transform={`translate(${(tall ? h : w) / 2} ${(tall ? w : h) + B + 9})`}>{dice.values.map((v, i) => <FlatDie key={i} kind={dice.kind} v={v} x={(i - (dice.values.length - 1) / 2) * 13} />)}</g>}
      </svg>
      {buttonsOf(p).map((b) => (turned ? { ...b, at: [w - b.at[0], h - b.at[1]] } : b)).map((b) => (tall ? { ...b, at: [b.at[1], w - b.at[0]] } : b)).map((b) => (
        <button key={b.id} type="button" className={`spot ${b.live ? "live" : ""}`} disabled={!b.live} onClick={b.pick} aria-label={b.label}
          style={{ left: `${((b.at[0] + B) / across) * 100}%`, top: `${((b.at[1] + B) / (down + foot)) * 100}%`, width: `${((b.r * 2) / across) * 100}%`, height: `${((b.r * 2) / (down + foot)) * 100}%` }}>{b.text}</button>
      ))}
    </div>
  );
}
const FlatLadder = ({ a: [x1, y1], b: [x2, y2] }: { a: Pt; b: Pt }) => {
  const len = Math.hypot(x2 - x1, y2 - y1), n = Math.round(len / 4);
  return <g transform={`translate(${x1} ${y1}) rotate(${(Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI})`} stroke="#8a5423" strokeWidth={1.2} strokeLinecap="round"><path d={`M0-2H${len}M0 2H${len}`} />{Array.from({ length: n }, (_, i) => <path key={i} d={`M${((i + 0.5) * len) / n}-2v4`} />)}</g>;
};

export default function Field(p: FieldProps) {
  const { flat } = useSave();
  return flat ? <Flat {...p} /> : <Field3D {...p} />;
}

type Row = { name: string; color: string; info?: ReactNode; on?: boolean; won?: boolean; say?: string };
export function Roster({ rows, note, over, turns, turned, onNew, children }: { rows: Row[]; note?: ReactNode; over?: boolean; turns?: boolean; turned?: boolean; onNew: () => void; children?: ReactNode }) {
  return (
    <div className={`seats ${rows.length === 2 ? "duel" : ""} ${turned ? "far" : ""}`} style={{ "--n": rows.length } as CSSProperties}>
      {rows.map((r) => (
        <div key={r.name} className={`seat ${r.on ? "on" : ""} ${r.won ? "won" : ""}`}>
          <svg width={30} height={30} viewBox="-12 -12 24 24" aria-hidden><circle r={11} fill={r.color} /><circle r={5.5} fill="#fff" fillOpacity={0.35} /></svg>
          <b>{r.name}</b><span>{r.won ? "Winner" : r.on ? r.say ?? "Your turn" : ""}</span>
          {r.info && <small>{r.info}</small>}
        </div>
      ))}
      <p className={`call ${over ? "over" : ""}`} role="status">{note}</p>
      {children}
      <Views turns={turns} onNew={onNew} />
    </div>
  );
}

export function Heads({ options, pick, children }: { options: number[]; pick: (n: number) => void; children?: ReactNode }) {
  return (
    <div className="seats">
      <p className="call over">How many players?</p>
      <div className="row">{options.map((n) => <button key={n} className="primary xl" onClick={() => { feedback("small", sfx.place); pick(n); }}>{n}</button>)}</div>
      {children}
    </div>
  );
}
