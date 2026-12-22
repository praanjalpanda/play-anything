"use client";

import { useId, type CSSProperties, type ReactNode } from "react";
import type { Geo } from "@/lib/table/core";
import Figure, { type Cast } from "./Figure";
import type { Look, Motif } from "./looks";

// width of the ornamented frame, slimmer on small boards
export const frameOf = (geo: { w: number; h: number }) => Math.min(9, Math.max(geo.w, geo.h) * 0.11);

function ornament(m: Motif, x: number, y: number, s: number, a: number, k: number) {
  const t = `translate(${x} ${y}) rotate(${a}) scale(${s})`;
  if (m === "tri") return <path key={k} transform={t} d="M-2.4 1.7 0-1.9 2.4 1.7z" />;
  if (m === "diamond") return <path key={k} transform={t} d="M0-2 2.6 0 0 2-2.6 0zM0-.8-1 0 0 .8 1 0z" fillRule="evenodd" />;
  if (m === "dots") return <circle key={k} transform={t} r={1} />;
  if (m === "wave") return <path key={k} transform={t} d="M-3 .8C-1.8-2 0-2 0 0S1.8 2 3-.8" fill="none" stroke="currentColor" strokeWidth={0.9} />;
  if (m === "key") return <path key={k} transform={t} d="M-3 1.7h1.4v-3.2h3.4V.4H.2" fill="none" stroke="currentColor" strokeWidth={0.8} />;
  if (m === "leaf") return <path key={k} transform={t} d="M-2.7 0C-1.2-2 1.2-2 2.7 0 1.2 2-1.2 2-2.7 0zM-2 0H2" stroke="currentColor" strokeWidth={0.2} fillOpacity={0.85} />;
  return <path key={k} transform={t} d="M0-2.2.6-.7 2.2-.7.9.3 1.4 1.9 0 1-1.4 1.9-.9.3-2.2-.7-.6-.7z" />;
}

function Frame({ w, h, look, id }: { w: number; h: number; look: Look; id: string }) {
  const B = frameOf({ w, h }), z = B / 9, nx = Math.max(3, Math.round((w + B) / B)), ny = Math.max(3, Math.round((h + B) / B)), out: ReactNode[] = [];
  if (look.motif !== "none") {
    for (let i = 0; i <= nx; i++) { const x = -B / 2 + ((w + B) * i) / nx; out.push(ornament(look.motif, x, -B / 2, z, 0, i), ornament(look.motif, x, h + B / 2, z, 180, 100 + i)); }
    for (let i = 1; i < ny; i++) { const y = -B / 2 + ((h + B) * i) / ny; out.push(ornament(look.motif, -B / 2, y, z, -90, 200 + i), ornament(look.motif, w + B / 2, y, z, 90, 300 + i)); }
  }
  return (
    <>
      <defs>
        <pattern id={`${id}wood`} width={46} height={13} patternUnits="userSpaceOnUse"><path d="M0 2.2c12-1.6 20 1.4 46 0M0 6.4c16 1.6 26-1.6 46 0M0 10.4c9-1 29 1.8 46 0M18 6.3c4-2.6 9-2.4 12 0" fill="none" stroke="#000" strokeOpacity={0.13} strokeWidth={0.5} /></pattern>
        <pattern id={`${id}stone`} width={23} height={19} patternUnits="userSpaceOnUse"><g fill="#000" fillOpacity={0.12}><circle cx={3} cy={4} r={0.5} /><circle cx={11} cy={2} r={0.3} /><circle cx={17} cy={8} r={0.6} /><circle cx={7} cy={12} r={0.4} /><circle cx={20} cy={15} r={0.3} /></g><g fill="#fff" fillOpacity={0.22}><circle cx={6} cy={7} r={0.4} /><circle cx={14} cy={13} r={0.5} /><circle cx={21} cy={3} r={0.3} /></g></pattern>
        <pattern id={`${id}cloth`} width={2} height={2} patternUnits="userSpaceOnUse"><path d="M0 .5h1M1 1.5h1" stroke="#000" strokeOpacity={0.09} strokeWidth={0.5} /></pattern>
      </defs>
      <rect x={-B + 1} y={-B + 2.6} width={w + 2 * B} height={h + 2 * B} rx={3.4} fill="#0005" />
      <rect x={-B} y={-B} width={w + 2 * B} height={h + 2 * B} rx={B / 3} fill={look.edge} />
      <g fill={look.trim} color={look.trim}>{out}</g>
      <rect x={-1.2 * z} y={-1.2 * z} width={w + 2.4 * z} height={h + 2.4 * z} fill={look.trim} />
      <rect width={w} height={h} fill={look.board} />
    </>
  );
}

export type TableProps = {
  geo: Geo; look: Look; cast: Cast; b: string[]; r?: number;
  sel?: number; to?: number[]; from?: number[]; dead?: number[]; last?: { from: number; to: number }; ply?: number; win?: number[]; check?: number; turned?: boolean;
  onPick?: (i: number) => void; name?: (i: number) => string; children?: ReactNode;
};

export const boardBox = (geo: Geo) => { const B = frameOf(geo); return { B, W: geo.w + 2 * B, H: geo.h + 2 * B }; };
// with this many open points to place on, marking each one is noise
export const crowded = (to: number[], from: number[]) => !from.length && to.length > 12;

// Frame, surface, squares and lines, without pieces
export function BoardArt({ geo, look, id, r = geo.r }: { geo: Geo; look: Look; id: string; r?: number }) {
  return (
    <>
      <Frame w={geo.w} h={geo.h} look={look} id={id} />
      {geo.cells?.map((c, i) => <path key={i} d={c.d} fill={c.tone === 0 ? look.board : c.tone === 1 ? look.alt : look.mark} fillOpacity={c.tone === 2 ? 0.45 : 1} stroke={look.line} strokeOpacity={0.45} strokeWidth={0.35} />)}
      <rect width={geo.w} height={geo.h} fill={look.tex === "none" ? "none" : `url(#${id}${look.tex})`} />
      {geo.marks?.map((m, i) => <path key={i} d={m.d} fill={m.fill ? look.mark : "none"} fillOpacity={0.28} stroke={m.tone === 1 ? look.a : m.tone === 2 ? look.b : look.line} strokeWidth={m.tone ? 2.2 : 0.9} strokeLinejoin="round" />)}
      {!geo.cells && geo.rows.filter((l) => !l.hide).map((l, i) => <polyline key={i} points={l.p.map((q) => geo.pts[q].join(",")).join(" ")} fill="none" stroke={look.line} strokeWidth={0.9} strokeLinecap="round" strokeLinejoin="round" />)}
      {!geo.cells && geo.pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={Math.min(1.3, r / 3)} fill={look.line} />)}
    </>
  );
}

// The drawing is one SVG. Real buttons sit on top of it, so keyboard, gamepad and screen readers all work the same way.
export default function Table({ geo, look, cast, b, r = geo.r, sel = -1, to = [], from = [], dead = [], last, ply = 0, win = [], check, turned, onPick, name, children }: TableProps) {
  const id = useId().replace(/:/g, ""), B = frameOf(geo), W = geo.w + 2 * B, H = geo.h + 2 * B + 1.6;
  const hit = Math.min(r * 2.35, 14);
  return (
    <div className="tbl" style={{ aspectRatio: `${W} / ${H}`, "--ar": W / H, "--mark": look.mark } as CSSProperties}>
      <svg viewBox={`${-B} ${-B} ${W} ${H}`} aria-hidden>
        <g className={`turner ${turned ? "turned" : ""}`} style={{ transformOrigin: `${geo.w / 2}px ${geo.h / 2}px` }}>
        <BoardArt geo={geo} look={look} id={id} r={r} />
        {children}
        {last && [last.from, last.to].map((i, k) => i >= 0 && <circle key={k} cx={geo.pts[i][0]} cy={geo.pts[i][1]} r={r * 1.16} fill={look.mark} fillOpacity={0.4} />)}
        {check !== undefined && <circle cx={geo.pts[check][0]} cy={geo.pts[check][1]} r={r * 1.24} fill="#ff2d20" stroke="#fff" strokeWidth={0.7} />}
        {b.map((c, i) => {
          if (!c) return null;
          const [x, y] = geo.pts[i], slid = last && last.to === i && last.from >= 0, side = +c[0] as 1 | 2 | 3;
          return (
            <g key={slid || last?.to === i ? `${i}-${ply}` : `${i}-${c}`} transform={`translate(${x} ${y})`} opacity={dead.includes(i) ? 0.35 : 1}>
              <g className={slid ? "slide" : last?.to === i ? "drop-in" : undefined} style={slid ? ({ "--dx": `${geo.pts[last.from][0] - x}px`, "--dy": `${geo.pts[last.from][1] - y}px` } as CSSProperties) : undefined}>
                {sel === i && <circle r={r * 1.22} fill="none" stroke={look.mark} strokeWidth={1.1} className="ring" />}
                {win.includes(i) && <circle r={r * 1.22} fill="none" stroke="#ffd23f" strokeWidth={1.4} />}
                <g className={`turner ${turned && cast.style !== "shogi" ? "turned" : ""}`}><Figure side={side} kind={c.slice(1)} color={side === 1 ? look.a : side === 2 ? look.b : look.edge} r={r} cast={cast} /></g>
              </g>
            </g>
          );
        })}
        {!crowded(to, from) && to.map((i) => b[i]
          ? <circle key={i} cx={geo.pts[i][0]} cy={geo.pts[i][1]} r={r * 1.2} fill="none" stroke="#e23b2e" strokeWidth={1.2} strokeDasharray="2.2 1.4" />
          : <circle key={i} cx={geo.pts[i][0]} cy={geo.pts[i][1]} r={r * 0.36} fill={look.mark} stroke="#0009" strokeWidth={0.5} className="target" />)}
        </g>
      </svg>
      {onPick && geo.pts.map(([x, y]) => (turned ? [geo.w - x, geo.h - y] : [x, y])).map(([x, y], i) => (
        <button key={i} type="button" className={`spot ${from.includes(i) || to.includes(i) ? "live" : ""}`} onClick={() => onPick(i)} aria-label={name?.(i) ?? `Point ${i + 1}`}
          style={{ left: `${((x + B) / W) * 100}%`, top: `${((y + B) / H) * 100}%`, width: `${(hit / W) * 100}%`, height: `${(hit / H) * 100}%` }} />
      ))}
    </div>
  );
}
