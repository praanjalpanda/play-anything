"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { feedback, finish, sfx, useSave } from "@/lib/arcade";
import { kind, own, type Move, type Pos } from "@/lib/table/core";
import type { Table as Def } from "@/lib/table/jumpers";
import Figure, { HANZI, KANJI, type Cast } from "./Figure";
import { LOOKS, type LookName } from "./looks";
import Seats from "./Seats";
import Table from "./Table";
import { Views, useTurned } from "./Views";

const Table3D = dynamic(() => import("./Table3D"), { ssr: false, loading: () => <div className="tbl tbl3" /> });

// every face that could turn up, so the 3D table can draw them all once
const facesOf = (cast: Cast) => {
  const kinds = cast.style === "shogi" ? Object.keys(KANJI) : cast.style === "xiangqi" ? Object.keys(HANZI) : cast.style === "shield" ? ["", "K"] : Object.keys(cast.as ?? {});
  return [1, 2].flatMap((s) => kinds.map((k) => s + k));
};

type Setup = { id: string; make: () => Def; look: LookName; cast: Cast; words?: Record<string, string> };
const CHESSMEN: Record<string, string> = { K: "king", Q: "queen", F: "counsellor", E: "elephant", N: "horse", R: "chariot", P: "pawn", S: "silver", G: "gold", B: "bishop", L: "lance", H: "horse", A: "advisor", C: "cannon", Z: "soldier" };

export default function Play({ id, make, look: lookName, cast, words }: Setup) {
  const [def] = useState(make), { geo, rules } = def;
  const { flat } = useSave();
  const [p, setP] = useState<Pos>(rules.start);
  const [sel, setSel] = useState<number | string>(-1);
  const [pick, setPick] = useState<Move[]>([]);
  const look = LOOKS[lookName], sides = def.sides ?? look.names, all = rules.moves(p), me = p.turn;

  const hold = p.chain >= 0 ? p.chain : sel;
  const loose = all.filter((m) => m.from < 0 && (m.drop ? m.drop === sel : true));
  const live = typeof hold === "number" && hold >= 0 ? all.filter((m) => m.from === hold) : loose;

  const settle = (q: Pos) => {
    setSel(-1);
    setPick([]);
    setP(q);
    if (q.win) finish(id, q.win === 3 ? "draw" : def.solo && q.win === 2 ? "done" : "win");
  };
  const go = (m: Move) => {
    const q = rules.play(p, m), took = q.caps[me - 1] - p.caps[me - 1];
    settle(q);
    if (!q.win) feedback(took > 0 ? "medium" : "small", took > 0 ? sfx.score : sfx.place, took > 0 ? `+${took}` : undefined);
  };
  const click = (at: number) => {
    const i = def.tap?.(p, at) ?? at;
    setPick([]);
    const hits = live.filter((m) => m.to === i);
    if (hits.length === 1) return go(hits[0]);
    if (hits.length) return setPick(hits);
    setSel(own(p.b[i]) === me && p.chain < 0 && i !== sel ? i : -1);
  };

  const word = (c: string) => words?.[kind(c)] ?? CHESSMEN[kind(c).replace("+", "")] ?? (kind(c) === "K" ? "king" : "piece");
  const held = (s: 1 | 2) => Object.entries(p.held ?? {}).filter(([k, n]) => n > 0 && own(k) === s);
  const info = ([1, 2] as const).map((s) => {
    const parts = [p.hand[s - 1] > 0 && `${p.hand[s - 1]} to place`, p.caps[s - 1] > 0 && `${p.caps[s - 1]} ${p.caps[s - 1] === 1 && def.tally === "discs" ? "disc" : def.tally ?? "captured"}`].filter(Boolean);
    return held(s).length ? (
      <span className="tray">{held(s).map(([k, n]) => (
        <button key={k} type="button" disabled={s !== me || !!p.win} aria-pressed={s === me && sel === kind(k)} aria-label={`Drop a ${word(k)}, ${n} in hand`} onClick={() => setSel(sel === kind(k) ? -1 : kind(k))}>
          <svg width={30} height={30} viewBox="-10 -10 20 20" aria-hidden><Figure side={1} kind={kind(k)} color={look.a} r={8} cast={cast} /></svg>{n > 1 && n}
        </button>
      ))}</span>
    ) : parts.join(" · ");
  }) as [React.ReactNode, React.ReactNode];

  const movers = p.chain >= 0 ? [] : [...new Set(all.map((m) => m.from))].filter((i) => i >= 0);
  const lead = ([1, 2] as const).map((s) => kind(p.b.find((c) => own(c) === s && ["K", ""].includes(kind(c))) ?? p.b.find((c) => own(c) === s) ?? (s === 2 && cast.as?.G ? "2G" : s === 2 && cast.as?.C && !p.b.some(Boolean) ? "2C" : s === 1 && cast.as?.V ? "1V" : ""))) as [string, string];

  // Offered once both sides have pieces on the board. Chomp's rules speak of above and right, so it stays put.
  const turns = id !== "chomp" && !def.solo && !geo.upright && [1, 2].every((s) => rules.start().b.some((c) => own(c) === s)), turned = useTurned(turns && (p.win === 1 || p.win === 2 ? p.win : me) === 2);

  const view = {
    geo, turned, look, cast, b: p.b, dead: p.dead, last: p.last, ply: p.ply, check: p.check, sel: typeof hold === "number" ? hold : -1, from: movers,
    to: p.win ? [] : [...new Set(live.map((m) => m.to))], win: p.win === 1 || p.win === 2 ? p.b.flatMap((c, i) => (own(c) === p.win ? [i] : [])) : [],
    onPick: p.win ? undefined : click, name: (i: number) => `${p.b[i] ? `${sides[own(p.b[i]) - 1]} ${word(p.b[i])}` : "Empty"}, point ${i + 1}`,
  };
  const codes = facesOf(cast);

  return (
    <>
      {flat ? <Table {...view} /> : <Table3D {...view} codes={codes} />}
      <Seats look={look} cast={cast} sides={sides} kinds={lead} turn={me} win={p.win} info={info} note={p.note}>
        {pick.length > 0 && <div className="row">{pick.map((m, i) => <button key={i} className="primary" onClick={() => go(m)}>{m.tag}</button>)}</div>}
        <div className="row">
          {rules.canStop?.(p) && <button className="primary" onClick={() => settle(rules.stop!(p))}>{rules.stopWord ?? "Stop here"}</button>}
          <button onClick={() => settle(rules.start())}>↻ New game</button>
        </div>
        <Views turns={turns} />
      </Seats>
      {(cast.style === "xiangqi" || cast.style === "shogi") && (
        <details className="guide"><summary>What each piece is</summary>
          <ul>{(cast.style === "xiangqi" ? Object.entries(HANZI).filter(([k]) => k !== "Z+").map(([k, v]) => [v.join(" "), CHESSMEN[k]]) : Object.entries(KANJI).map(([k, v]) => [v, k.includes("+") ? `promoted ${k === "R+" ? "rook" : CHESSMEN[k[0]]}` : k === "R" ? "rook" : k === "N" ? "knight" : CHESSMEN[k]])).map(([g, n]) => <li key={g}><b>{g}</b> {n}</li>)}</ul>
        </details>
      )}
    </>
  );
}
