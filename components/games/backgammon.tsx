"use client";

import { useState } from "react";
import { feedback, finish, sfx } from "@/lib/arcade";
import Field, { Roster, useThrow, type Pt, type Token, type Zone } from "@/components/table/Field";
import { LOOKS } from "@/components/table/looks";
import { useTurned } from "@/components/table/Views";
import Rivals, { useRival, useTurn } from "@/components/Rivals";
import { tablaMove } from "@/lib/bot/dice";
import { after, BAR, NAMES, OFF, options, pile, sources, start, type Board } from "@/lib/table/backgammon";

const W = 170, H = 116, R = 4.6;
const column = (i: number) => { const k = i > 11 ? i - 12 : 11 - i; return 5 + (k + 0.5) * 11 + (k > 5 ? 13 : 0); };
const spot = (side: number, at: number, k: number, n: number): [Pt, number] => {
  if (at === OFF) return [[W - 9, side ? 8 + Math.floor(k / 5) * 10 : H - 8 - Math.floor(k / 5) * 10], (k % 5) * 2.2];
  if (at === BAR) return [[77.5, side ? 48 - k * 6 : 68 + k * 6], 0];
  const gap = Math.min(9.3, 41 / Math.max(1, n - 1)), y = 6 + k * gap;
  return [[column(at), at > 11 ? y : H - y], gap < 9 ? k * 0.9 : 0];
};
const ART = (
  <>
    {Array.from({ length: 24 }, (_, i) => { const x = column(i), y = i > 11 ? 0 : H, tip = i > 11 ? 49 : H - 49; return <path key={i} d={`M${x - 5.3} ${y}L${x} ${tip}L${x + 5.3} ${y}z`} fill={(i > 11 ? i : i + 1) % 2 ? "#b23a2a" : "#f1dfb8"} stroke="#3a1f12" strokeWidth={0.4} />; })}
    <rect x={71} width={13} height={H} fill="#4c2a18" /><rect x={W - 18} width={18} height={H} fill="#4c2a18" />
    <g fill="none" stroke="#d9a94f" strokeWidth={0.7}><rect x={72.4} y={1.4} width={10.2} height={H - 2.8} /><rect x={W - 16.6} y={1.4} width={15.2} height={44} /><rect x={W - 16.6} y={H - 45.4} width={15.2} height={44} /></g>
  </>
);

export default function Backgammon() {
  const [s, setS] = useState(start);
  const [dice, setDice] = useState({ kind: "d6" as const, values: [3, 5], roll: 0 });
  const [rolling, cast] = useThrow();
  const rival = useRival("backgammon"), bot = rival.level > 0 && s.turn === 1 && s.winner < 0, opts = s.sel === null || bot ? [] : options(s, s.sel), from = s.dice.length && !rolling && !bot ? sources(s) : [];

  const roll = () => {
    const [a, b] = [0, 0].map(() => 1 + Math.floor(Math.random() * 6)), values = a === b ? [a, a, a, a] : [a, b];
    setDice({ ...dice, values, roll: dice.roll + 1 });
    cast(() => {
      const q: Board = { ...s, dice: values, sel: null, note: a === b ? `Double ${a}s. Four moves.` : "" };
      feedback("small", sfx.place);
      setS(sources(q).length ? { ...q, sel: pile(q, q.turn, BAR).length ? BAR : null } : { ...q, dice: [], turn: s.turn ? 0 : 1, note: `${NAMES[s.turn]} can't move.` });
    });
  };
  const move = (to: number, d: number, at = s.sel!) => {
    const me = s.turn, q = after({ ...s, sel: at }, to, d), left = q.dice, hit = !!q.note;
    if (pile(q, me, OFF).length === 15) { setS({ ...q, dice: [], winner: me, note: "" }); return finish("backgammon", bot ? "loss" : "win"); }
    feedback(hit ? "medium" : "small", hit ? sfx.down : to === OFF ? sfx.score : sfx.place);
    if (left.length && sources(q).length) return setS({ ...q, sel: pile(q, me, BAR).length ? BAR : null });
    setS({ ...q, dice: [], turn: me ? 0 : 1, note: left.length ? `${q.note} No moves left.`.trim() : q.note });
  };

  useTurn(bot && !rolling, s, () => { if (!s.dice.length) return roll(); const m = tablaMove(s); move(m.to, m.d, m.from); }, s.dice.length ? 650 : 900);

  const turned = useTurned((s.winner >= 0 ? s.winner : s.turn) === 1, 500, rival.level ? false : undefined);
  const look = LOOKS.tabla, colors = [look.a, look.b];
  const tokens = s.men.map((m): Token => {
    const stack = pile(s, m.side, m.at), k = stack.indexOf(m), [at, y] = spot(m.side, m.at, k, stack.length), top = m.side === s.turn && k === stack.length - 1;
    return { id: String(m.id), at, y, color: colors[m.side], shape: "disc", r: R, live: top && !bot && (s.sel === null ? from.includes(m.at) : s.sel === m.at) };
  }).sort((a, b) => +a.id - +b.id);
  const zones = [...Array.from({ length: 24 }, (_, i) => i), BAR, OFF].map((at): Zone => {
    const aim = opts.find((o) => o.to === at), mine = pile(s, s.turn, at), side = at === BAR || at === OFF ? s.turn : pile(s, 1, at).length ? 1 : 0, n = pile(s, side, at).length;
    const [p] = aim ? spot(s.turn, at, mine.length, mine.length + 1) : spot(side, at, Math.max(0, n - 1), n);
    return { id: `z${at}`, at: p, r: 5.4, live: !!aim || from.includes(at), label: `${at === BAR ? "Bar" : at === OFF ? "Borne off" : `Point ${24 - at}`}, ${n ? `${n} ${NAMES[side]}` : "empty"}`, pick: () => (aim ? move(at, aim.d) : setS({ ...s, sel: s.sel === at ? null : at })), text: aim ? <i className="goal" /> : null };
  });
  return (
    <>
      <Field turned={turned} look={look} w={W} h={H} art={ART} tokens={tokens} zones={zones} dice={{ ...dice, spent: rolling || !s.dice.length ? 0 : dice.values.length - s.dice.length }} />
      <Roster turns={!rival.level} turned={turned} onNew={() => setS(start())} over={s.winner >= 0} note={s.winner >= 0 ? `${NAMES[s.winner]} wins!` : rolling ? "Rolling…" : s.note || (s.dice.length ? (bot ? "" : s.sel === null ? "Pick a glowing checker." : "Now pick where it lands.") : "")}
        rows={[1, 0].map((p) => ({ name: NAMES[p], color: colors[p], on: s.winner < 0 && s.turn === p, won: s.winner === p, say: s.dice.length ? `Moves left: ${s.dice.join(", ")}` : bot ? "Computer" : "Your roll", info: `${pile(s, p, OFF).length} of 15 off${pile(s, p, BAR).length ? ` · ${pile(s, p, BAR).length} on the bar` : ""}` }))}>
        <div className="row">
          <button className="primary xl" onClick={roll} disabled={rolling || bot || !!s.dice.length || s.winner >= 0}>Roll</button>
        </div>
        <Rivals id="backgammon" />
      </Roster>
    </>
  );
}
