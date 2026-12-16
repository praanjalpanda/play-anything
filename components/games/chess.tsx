"use client";

import { useState } from "react";
import { SquareBoard } from "./boards";
import { feedback, finish, sfx } from "@/lib/arcade";

type B = string[];
const GLYPH: Record<string, string> = { wK: "♔", wQ: "♕", wR: "♖", wB: "♗", wN: "♘", wP: "♙", bK: "♚", bQ: "♛", bR: "♜", bB: "♝", bN: "♞", bP: "♟" };
const BACK = ["R", "N", "B", "Q", "K", "B", "N", "R"];
const on = (r: number, c: number) => r >= 0 && r < 8 && c >= 0 && c < 8;
const opp = (c: string) => (c === "w" ? "b" : "w");

function attacks(b: B, i: number): number[] {
  const p = b[i], col = p[0], t = p[1], r = Math.floor(i / 8), c = i % 8, out: number[] = [];
  const ray = (dr: number, dc: number, slide: boolean) => {
    let rr = r + dr, cc = c + dc;
    while (on(rr, cc)) { out.push(rr * 8 + cc); if (b[rr * 8 + cc] || !slide) break; rr += dr; cc += dc; }
  };
  if (t === "P") { const dr = col === "w" ? -1 : 1; for (const dc of [-1, 1]) if (on(r + dr, c + dc)) out.push((r + dr) * 8 + c + dc); }
  if (t === "N") for (const [dr, dc] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) ray(dr, dc, false);
  if (t === "B" || t === "Q") for (const [dr, dc] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) ray(dr, dc, true);
  if (t === "R" || t === "Q") for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) ray(dr, dc, true);
  if (t === "K") for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) ray(dr, dc, false);
  return out;
}
const attacked = (b: B, sq: number, by: string) => b.some((p, i) => p[0] === by && attacks(b, i).includes(sq));
const inCheck = (b: B, col: string) => attacked(b, b.indexOf(col + "K"), opp(col));

type G = { b: B; turn: string; castle: string; ep: number; sel: number; log: string };

function pseudo(g: G, i: number): number[] {
  const { b } = g, p = b[i], col = p[0], r = Math.floor(i / 8), c = i % 8;
  if (p[1] === "P") {
    const dr = col === "w" ? -1 : 1, out: number[] = [];
    if (on(r + dr, c) && !b[(r + dr) * 8 + c]) {
      out.push((r + dr) * 8 + c);
      if (r === (col === "w" ? 6 : 1) && !b[(r + 2 * dr) * 8 + c]) out.push((r + 2 * dr) * 8 + c);
    }
    for (const t of attacks(b, i)) if ((b[t] && b[t][0] !== col) || t === g.ep) out.push(t);
    return out;
  }
  const out = attacks(b, i).filter((t) => !b[t] || b[t][0] !== col);
  if (p[1] === "K" && !inCheck(b, col)) {
    const row = col === "w" ? 56 : 0;
    if (g.castle.includes(col === "w" ? "K" : "k") && !b[row + 5] && !b[row + 6] && !attacked(b, row + 5, opp(col))) out.push(row + 6);
    if (g.castle.includes(col === "w" ? "Q" : "q") && !b[row + 1] && !b[row + 2] && !b[row + 3] && !attacked(b, row + 3, opp(col))) out.push(row + 2);
  }
  return out;
}

function make(g: G, from: number, to: number): G {
  const b = [...g.b], p = b[from], col = p[0];
  let castle = g.castle, ep = -1;
  if (p[1] === "P" && to === g.ep) b[to + (col === "w" ? 8 : -8)] = "";
  if (p[1] === "P" && Math.abs(to - from) === 16) ep = (to + from) / 2;
  if (p[1] === "K" && Math.abs(to - from) === 2) { const rookFrom = to > from ? to + 1 : to - 2, rookTo = to > from ? to - 1 : to + 1; b[rookTo] = b[rookFrom]; b[rookFrom] = ""; }
  b[to] = p; b[from] = "";
  // shortcut: pawns always promote to a queen, add a picker if players ask for underpromotion
  if (p[1] === "P" && (to < 8 || to >= 56)) b[to] = col + "Q";
  if (p[1] === "K") castle = castle.replace(col === "w" ? /[KQ]/g : /[kq]/g, "");
  for (const [sq, flag] of [[63, "K"], [56, "Q"], [7, "k"], [0, "q"]] as const) if (from === sq || to === sq) castle = castle.replace(flag, "");
  return { ...g, b, castle, ep, turn: opp(col), sel: -1 };
}
const legal = (g: G, i: number) => (g.b[i]?.[0] === g.turn ? pseudo(g, i).filter((t) => !inCheck(make(g, i, t).b, g.turn)) : []);
const anyLegal = (g: G) => g.b.some((_, i) => legal(g, i).length > 0);

export default function Chess() {
  const fresh = (): G => ({
    b: Array.from({ length: 64 }, (_, i) => { const r = Math.floor(i / 8), c = i % 8; return r === 0 ? "b" + BACK[c] : r === 1 ? "bP" : r === 6 ? "wP" : r === 7 ? "w" + BACK[c] : ""; }),
    turn: "w", castle: "KQkq", ep: -1, sel: -1, log: "",
  });
  const [g, setG] = useState(fresh);
  const over = g.log.includes("mate") || g.log.includes("Stalemate");

  const click = (i: number) => {
    if (over) return;
    if (g.b[i]?.[0] === g.turn) return setG({ ...g, sel: i });
    if (g.sel < 0 || !legal(g, g.sel).includes(i)) return;
    const capture = !!g.b[i] || (g.b[g.sel][1] === "P" && i === g.ep);
    const next = make(g, g.sel, i);
    const check = inCheck(next.b, next.turn), moves = anyLegal(next);
    const side = next.turn === "w" ? "White" : "Black";
    if (!moves) {
      finish("chess", check ? "win" : "draw");
      return setG({ ...next, log: check ? `Checkmate! ${g.turn === "w" ? "White" : "Black"} wins.` : "Stalemate. It's a draw." });
    }
    feedback(check || capture ? "medium" : "small", capture ? sfx.score : sfx.place, check ? "CHECK!" : undefined);
    setG({ ...next, log: check ? `${side} is in check.` : "" });
  };

  return (
    <>
      <p className="status">{over ? g.log.toUpperCase() : `${g.turn === "w" ? "WHITE" : "BLACK"} TO MOVE${g.log ? ` · ${g.log}` : ""}`}</p>
      <SquareBoard n={8} sel={g.sel} marks={g.sel >= 0 ? legal(g, g.sel) : []} onClick={click}
        cell={(i) => g.b[i] ? <span className={`chess-piece ${g.b[i][0]}`}>{GLYPH[g.b[i]]}</span> : null}
        label={(i) => `${"abcdefgh"[i % 8]}${8 - Math.floor(i / 8)}${g.b[i] ? ` ${g.b[i]}` : ""}`} />
      <div className="row"><button onClick={() => setG(fresh())}>↻ New game</button></div>
    </>
  );
}
