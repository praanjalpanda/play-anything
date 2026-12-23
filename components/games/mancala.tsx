"use client";

import { useState } from "react";
import { feedback, finish, sfx } from "@/lib/arcade";
import { SOWS, startSow, total, type Option, type Sow } from "@/lib/table/sow";
import Rivals, { useBot } from "@/components/Rivals";
import Field, { Roster, type Pt, type Token, type Zone } from "@/components/table/Field";
import { LOOKS, type LookName } from "@/components/table/looks";
import type { Well } from "@/components/table/stage";
import { useTall, useTurned } from "@/components/table/Views";

type Bench = { id: string; look: LookName; seeds: string[]; r: number; w: number; h: number; wells: Well[]; tags: Pt[] };
// near row left to right, far row right to left, then the near and far stores
function bench(id: string, look: LookName, seeds: string[], r: number): Bench {
  const { n, big, mirror } = SOWS[id];
  if (big) {
    const w = 168, h = 104, x = (k: number) => 44 + k * 20, small = (k: number, y: number) => ({ x: x(k), y, rx: 8.6, ry: 8.6 });
    const wells = [...[0, 1, 2, 3, 4].map((k) => small(k, 62)), { x: 150, y: 52, rx: 12, ry: 18 }, ...[4, 3, 2, 1, 0].map((k) => small(k, 42)), { x: 18, y: 52, rx: 12, ry: 18 }, { x: w / 2, y: 89, rx: 44, ry: 9 }, { x: w / 2, y: 15, rx: 44, ry: 9 }];
    return { id, look, seeds, r, w, h, wells, tags: wells.map((o, i): Pt => (i > 11 ? [o.x + 49, o.y] : i === 5 || i === 11 ? [o.x, o.y + 21] : [o.x, o.y + (i < 5 ? 11.3 : -11.3)])) };
  }
  const gap = n > 7 ? 18 : 21, w = n * gap + 58, h = 66, x = (k: number) => 29 + (k + 0.5) * gap, rx = gap * 0.43, side = (near: boolean) => ({ x: near !== !!mirror ? w - 15 : 15, y: 33, rx: 10, ry: 23 });
  const wells = [...Array.from({ length: n }, (_, k) => ({ x: x(k), y: 47, rx, ry: 10.5 })), ...Array.from({ length: n }, (_, k) => ({ x: x(n - 1 - k), y: 19, rx, ry: 10.5 })), side(true), side(false)].map((o, i) => (mirror && i < 2 * n ? { ...o, x: w - o.x } : o));
  return { id, look, seeds, r, w, h, wells, tags: wells.map((o, i): Pt => (i >= 2 * n ? [o.x, 61] : [o.x, i < n ? 61 : 5])) };
}
const BENCHES = Object.fromEntries([
  bench("kalah", "walnut", ["#e2574c", "#f3b43b", "#4aa3df", "#64b96a", "#f7efe0"], 2.2), bench("oware", "ashanti", ["#8d9a86", "#a3ae99", "#74806d"], 2.3), bench("pallanguzhi", "chettinad", ["#fff3df", "#f1dcc0", "#e7c9a4"], 2),
  bench("congkak", "melaka", ["#fdf6e8", "#e9d8bd", "#cfa77a"], 1.9), bench("toguz-korgool", "steppe", ["#f3ead8", "#d9cbb0", "#b9a27c"], 1.75), bench("o-an-quan", "tet", ["#f8f3e6", "#cfd8d2", "#93a7a0"], 1.9),
].map((b) => [b.id, b]));

function slot({ x, y, rx, ry }: Well, k: number, r: number, deep: number): { at: Pt; y: number } {
  const layer = Math.max(5, Math.floor((0.5 * rx * ry) / (r * r))), i = k % layer, f = Math.sqrt((i + 0.4) / layer) * 0.76, a = i * 2.4 + Math.floor(k / layer) * 0.9 + x;
  return { at: [+(x + Math.cos(a) * f * rx).toFixed(2), +(y + Math.sin(a) * f * ry).toFixed(2)], y: -deep * Math.sqrt(1 - f * f) + Math.floor(k / layer) * r * 1.35 };
}

function SowBoard({ id }: { id: string }) {
  const g = SOWS[id], b = BENCHES[id], look = LOOKS[b.look], colors = [look.a, look.b];
  const [s, setS] = useState<Sow>(() => startSow(id));
  const [ask, setAsk] = useState(-1);
  const legal = s.win < 0 ? g.legal(s) : [], stores = [2 * g.n, 2 * g.n + 1], deep = Math.max(b.w, b.h) * 0.075 * 0.9;

  const last = s.log.reduce((m, d) => Math.max(m, d[2]), 1), beat = Math.min(0.12, 3.4 / last), trips = new Map<number, [number, number][]>();
  const bot = useBot<Sow, Option>({ id, state: s, side: (s.turn + 1) as 1 | 2, over: s.win >= 0, wait: s.log.length ? last * beat * 1000 + 600 : 700, act: (o) => play(o!) });
  const play = (o: Option) => {
    const q = g.play(s, o);
    setAsk(-1);
    setS(q);
    if (q.win >= 0) finish(id, q.win === 2 ? "draw" : bot.level && q.win !== bot.me - 1 ? "loss" : "win");
    else { const won = total(g, q, stores[s.turn]) - total(g, s, stores[s.turn]); feedback(won > 1 ? "medium" : "small", won > 1 ? sfx.score : sfx.place, won > 1 ? `+${won}` : undefined); }
  };
  s.log.forEach(([seed, pit, t]) => trips.set(seed, [...(trips.get(seed) ?? []), [pit, t]]));

  const tall = useTall(b.w, b.h), turned = useTurned((s.win === 0 || s.win === 1 ? s.win : s.turn) === 1, s.log.length ? last * beat * 1000 + 500 : 500, bot.level ? bot.me === 2 : undefined);
  const tokens: Token[] = s.holes.flatMap((ids, hole) => ids.map((seed, k) => {
    const heavy = (g.worth?.(seed) ?? 1) > 1, r = heavy ? b.r * 2.3 : b.r, trip = trips.get(seed) ?? [];
    return { id: String(seed), ...slot(b.wells[hole], heavy ? 0 : k, b.r, deep), color: heavy ? "#c0392b" : b.seeds[seed % b.seeds.length], shape: "seed" as const, r, path: trip.slice(0, -1).map(([p]): Pt => [b.wells[p].x, b.wells[p].y]), when: trip.length ? trip.map(([, t]) => t * beat) : undefined };
  }));
  tokens.sort((p, q) => +p.id - +q.id);
  const zones: Zone[] = s.holes.flatMap((_, hole): Zone[] => {
    const n = total(g, s, hole), live = !bot.mine && legal.some((o) => o.pit === hole), o = b.wells[hole], tuz = s.tuz.indexOf(hole);
    return [
      ...(hole < stores[0] ? [{ id: `p${hole}`, at: [o.x, o.y] as Pt, r: o.rx, live, label: `Pit ${hole + 1}, ${n} seeds`, pick: () => (g.ways ? setAsk(ask === hole ? -1 : hole) : play({ pit: hole })) }] : []),
      { id: `t${hole}`, at: b.tags[hole], r: 0, label: hole < stores[0] ? "" : `${look.names[hole - stores[0]]} store, ${n}`, text: <b className="tag">{tuz >= 0 ? "✕" : n}</b> },
    ];
  });
  return (
    <>
      <Field turned={turned} look={look} w={b.w} h={b.h} wells={b.wells} tokens={tokens} zones={zones} art={<path d={g.big ? `M34 52H134` : `M29 33H${b.w - 29}`} stroke={look.trim} strokeWidth={0.8} strokeDasharray="2.4 1.8" />} />
      <Roster turns={!bot.level} turned={turned} onNew={() => { setAsk(-1); setS(startSow(id)); }} over={s.win >= 0} note={s.win === 2 ? "Draw." : s.win >= 0 ? `${look.names[s.win as 0 | 1]} wins, ${Math.max(...stores.map((k) => total(g, s, k)))} to ${Math.min(...stores.map((k) => total(g, s, k)))}.` : s.note}
        rows={[1, 0].map((who) => ({ name: look.names[who], color: colors[who], on: s.win < 0 && s.turn === who, won: s.win === who, say: bot.mine ? "Thinking…" : undefined, info: `${total(g, s, stores[who])} captured · ${(who === 1) !== turned ? (tall ? "left" : "top") : tall ? "right" : "bottom"} row` }))}>
        {ask >= 0 && s.win < 0 && <div className="row">{([-1, 1] as const).map((d) => <button key={d} className="primary" onClick={() => play({ pit: ask, way: (s.turn && !turned ? -d : d) as 1 | -1 })}>{d < 0 ? (tall ? "▼ Sow down" : "◀ Sow left") : tall ? "Sow up ▲" : "Sow right ▶"}</button>)}</div>}
        <Rivals id={id} sides={look.names as [string, string]} />
      </Roster>
    </>
  );
}

export const Kalah = () => <SowBoard id="kalah" />;
export const Oware = () => <SowBoard id="oware" />;
export const Pallanguzhi = () => <SowBoard id="pallanguzhi" />;
export const Congkak = () => <SowBoard id="congkak" />;
export const ToguzKorgool = () => <SowBoard id="toguz-korgool" />;
export const OAnQuan = () => <SowBoard id="o-an-quan" />;
