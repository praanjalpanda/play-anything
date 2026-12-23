import type { ReactNode } from "react";
import Figure, { type Cast } from "./Figure";
import type { Look } from "./looks";

export const Token = ({ side, kind = "", look, cast, size = 34 }: { side: 1 | 2; kind?: string; look: Look; cast: Cast; size?: number }) => (
  <svg width={size} height={size} viewBox="-12 -12 24 24" aria-hidden><Figure side={side} kind={kind} color={side === 1 ? look.a : look.b} r={10} cast={cast} /></svg>
);

type Props = { look: Look; cast: Cast; sides: [string, string]; kinds?: [string, string]; turn: number; win: number; info?: [ReactNode, ReactNode]; note?: string; turned?: boolean; bot?: { side: number; name: string }; children?: ReactNode };

// Who is playing, whose turn it is, and what just happened. The top seat sits at the top of the board.
export default function Seats({ look, cast, sides, kinds = ["", ""], turn, win, info, note, turned, bot, children }: Props) {
  return (
    <div className={`seats duel ${turned ? "far" : ""}`}>
      {([2, 1] as const).map((s) => (
        <div key={s} className={`seat ${!win && turn === s ? "on" : ""} ${win === s ? "won" : ""}`}>
          <Token side={s} kind={kinds[s - 1]} look={look} cast={cast} />
          <b>{sides[s - 1]}</b>
          <span>{win === s ? "Winner" : !win && turn === s ? (bot?.side === s ? "Thinking…" : "Your move") : bot?.side === s ? bot.name : ""}</span>
          {info?.[s - 1] && <small>{info[s - 1]}</small>}
        </div>
      ))}
      <p className={`call ${win ? "over" : ""}`} role="status">{win === 3 ? "Draw." : win ? `${sides[win - 1]} win${/s$/.test(sides[win - 1]) ? "" : "s"}!` : ""} {note}</p>
      {children}
    </div>
  );
}
