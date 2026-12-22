import type { ReactNode } from "react";

// Everything is drawn in a box from -10 to 10 and scaled to the piece's radius.
const eyes = (x: number, y: number, c = "#1a1210") => <><circle cx={-x} cy={y} r={1.1} fill={c} /><circle cx={x} cy={y} r={1.1} fill={c} /></>;
const cat = (fur: string, marks: ReactNode) => (
  <>
    <circle cx={-5.4} cy={-5.6} r={2.7} fill={fur} /><circle cx={5.4} cy={-5.6} r={2.7} fill={fur} />
    <circle cx={-5.4} cy={-5.6} r={1.2} fill="#3a1d10" /><circle cx={5.4} cy={-5.6} r={1.2} fill="#3a1d10" />
    <circle r={7.4} fill={fur} />{marks}
    <ellipse cy={3.4} rx={4} ry={2.9} fill="#fff4e0" />{eyes(2.9, -0.6)}
    <path d="M-1.3 1.7h2.6L0 3.2zM0 3.2v1.5" fill="#3a1d10" stroke="#3a1d10" strokeWidth={0.6} />
  </>
);
const dog = (fur: string, cheek: string) => (
  <>
    <path d="M-7.6-8.6-2.6-4.4h5.2l5-4.2L7.4-.4 0 8.4-7.4-.4z" fill={fur} strokeLinejoin="round" stroke={fur} strokeWidth={0.8} />
    <path d="M-7.2-.6-2.4.8 0 8 2.4.8 7.2-.6 0 8.4z" fill={cheek} />{eyes(2.7, -1)}
    <path d="M-1.3 5.4h2.6L0 7.6z" fill="#1a1210" />
  </>
);
const person = (coat: string, hat: ReactNode) => (
  <><path d="M-7 9C-7 3.6-4 1.6 0 1.6S7 3.6 7 9z" fill={coat} /><circle cy={-1.6} r={4} fill="#e9b98a" />{eyes(1.5, -1.4)}{hat}</>
);

export const ANIMALS: Record<string, ReactNode> = {
  tiger: cat("#f08a24", <path d="M0-7.2v3M-2.6-6.6l.7 2.4M2.6-6.6l-.7 2.4M-7.2-.4l2 .4M7.2-.4l-2 .4M-6.9 2.2l2-.3M6.9 2.2l-2-.3" stroke="#2a140a" strokeWidth={1.2} strokeLinecap="round" />),
  jaguar: cat("#f2bd3d", <g fill="none" stroke="#3a1d10" strokeWidth={0.9}><circle cy={-5} r={1.1} /><circle cx={-3.4} cy={-3.7} r={0.9} /><circle cx={3.4} cy={-3.7} r={0.9} /><circle cx={-5.9} cy={0.6} r={0.8} /><circle cx={5.9} cy={0.6} r={0.8} /></g>),
  fox: dog("#e8692c", "#fff3e2"), wolf: dog("#7d8790", "#e9edf0"), coyote: dog("#c08a4c", "#f7e8cd"),
  hound: <><circle r={6.6} fill="#a86a3a" /><ellipse cx={-6} cy={0.6} rx={2.5} ry={5.4} fill="#5a3218" transform="rotate(12 -6 0)" /><ellipse cx={6} cy={0.6} rx={2.5} ry={5.4} fill="#5a3218" transform="rotate(-12 6 0)" /><ellipse cy={3.2} rx={3.6} ry={3} fill="#f6e6cf" />{eyes(2.4, -1.4)}<ellipse cy={2} rx={1.6} ry={1.1} fill="#1a1210" /></>,
  hare: <><ellipse cx={-2.8} cy={-5.6} rx={1.9} ry={4.8} fill="#d8c3a5" /><ellipse cx={2.8} cy={-5.6} rx={1.9} ry={4.8} fill="#d8c3a5" /><ellipse cx={-2.8} cy={-5.4} rx={0.8} ry={3.4} fill="#e79a9a" /><ellipse cx={2.8} cy={-5.4} rx={0.8} ry={3.4} fill="#e79a9a" /><circle cy={2} r={6} fill="#d8c3a5" /><ellipse cy={4.2} rx={3} ry={2.3} fill="#fff" />{eyes(2.7, 0.8)}<path d="M-.9 3h1.8L0 4z" fill="#c65a5a" /></>,
  goat: <><path d="M-2.4-5.4C-4-9-7-9-8.2-6.4M2.4-5.4C4-9 7-9 8.2-6.4" fill="none" stroke="#6d5237" strokeWidth={1.9} strokeLinecap="round" /><path d="M-7.8-2.2-3.6-3.4M7.8-2.2 3.6-3.4" stroke="#efe6d6" strokeWidth={2.4} strokeLinecap="round" /><path d="M-4.2-5h8.4l-.8 8.4L0 6.4l-3.4-3z" fill="#fbf6ea" stroke="#fbf6ea" strokeWidth={1.2} strokeLinejoin="round" /><path d="M-1.4 6 0 9.4 1.4 6z" fill="#cdbfa6" />{eyes(2, -1.6)}<path d="M-1.2 3.6h2.4" stroke="#6d5237" strokeWidth={0.9} strokeLinecap="round" /></>,
  sheep: <>{[[-4.6, -3.4], [0, -5.6], [4.6, -3.4], [-6, 1], [6, 1], [-4, 4.8], [4, 4.8], [0, 5.8]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={3.3} fill="#fbf7ee" />)}<ellipse cy={0.8} rx={4} ry={4.9} fill="#3b3432" />{eyes(1.7, -0.4, "#fff")}</>,
  goose: <><path d="M-2 9.4C-3 3-3.4 1-3.4-2.4a4 4 0 0 1 8 0C4.6.6 2 1.6 3.4 9.4z" fill="#fdfaf2" /><path d="M3.8-3.6 9.4-1.8 3.8-.4z" fill="#f28c28" /><circle cx={1.4} cy={-3} r={1} fill="#1a1210" /></>,
  chicken: <><path d="M-3.4-6.4a1.8 1.8 0 0 1 3-1.6 1.8 1.8 0 0 1 3.2 0 1.8 1.8 0 0 1 1.4 2.8z" fill="#d43232" /><path d="M-6 9C-6 1-5-6 0-6s6 7 6 15z" fill="#fdf8ec" /><path d="M-1.6 0h3.2L0 2.8z" fill="#f2a128" /><path d="M-1 3a1 1.6 0 0 0 2 0z" fill="#d43232" />{eyes(2.2, -1.8)}</>,
  vulture: <><path d="M-8 9c0-6 3-8.4 8-8.4S8 3 8 9z" fill="#3d3330" /><path d="M-5.4 2.4C-3.6-.6 3.6-.6 5.4 2.4 3 4.4-3 4.4-5.4 2.4z" fill="#f3ead9" /><circle cy={-3.4} r={4.2} fill="#e58f7b" />{eyes(1.7, -4)}<path d="M-1.4-2.8h2.8c.2 2.4-.6 3.6-1.8 4.2.2-1.2-.8-2.2-1-4.2z" fill="#f0b23a" /></>,
  crow: <><path d="M-7 9C-7.6 0-4.6-7 .4-7 5-7 6.6-3 6 1c-.4 3-1 5 .6 8z" fill="#23262e" /><path d="M4.6-4.4 9.6-2 4.8-.6z" fill="#8d949f" /><circle cx={2} cy={-3.2} r={1.5} fill="#fff" /><circle cx={2.2} cy={-3.2} r={0.8} fill="#111" /></>,
  officer: person("#26407a", <><path d="M-6.4-3.6C-5-9.4 5-9.4 6.4-3.6 2-5.6-2-5.6-6.4-3.6z" fill="#16264d" /><circle cy={-6.4} r={1.1} fill="#f2c14e" /><path d="M0 2v7" stroke="#f2c14e" strokeWidth={1.2} /></>),
  rebel: person("#c23434", <path d="M-4.6-2.8c0-5 9.2-5 9.2 0z" fill="#7a1f1f" />),
  hunter: person("#4d6b3c", <path d="M-6.4-3.4h12.8M-3.8-3.6C-3.6-8.6 3.6-8.6 3.8-3.6z" fill="#5a3a20" stroke="#5a3a20" strokeWidth={1.5} strokeLinecap="round" />),
};

const CROWN = "M-5.4 4.4-6.4-3.4-2.9-.6 0-5.4 2.9-.6 6.4-3.4 5.4 4.4z";
// Flat silhouettes, one colour with an outline, so they read at any size on either side
export const MEN: Record<string, string> = {
  P: "M-4.6 8.4h9.2l-1.4-3.2C1.6 3.4 1.2 1.6 1.2.4a3.6 3.6 0 1 0-2.4 0c0 1.2-.4 3-2 4.8z",
  R: "M-6 8.4H6L5 5H3.6L3-2.6h2V-8H2.4v2H1v-2h-2v2h-1.4v-2H-5v5.4h2L-3.6 5H-5z",
  N: "M-5 8.4H6C6.4 1.6 5.6-6.4-.6-8.2l-.7 2.2C-3.2-4.8-5.4-1.8-6.4.4l1.6 2.2 2.6-1.4c.6 2-2 3.6-2.8 7.2z",
  B: "M-5.2 8.4H5.2L3.8 4.6C5.8 1 4.2-2.8.9-5.2A1.7 1.7 0 1 0-.9-5.2C-4.2-2.8-5.8 1-3.8 4.6z",
  K: "M-6 8.4H6L7 .4C4.6-2.4 1.8-1.4 1-.6V-3h2v-2H1v-2.6h-2V-5h-2v2h2v2.4C-1.8-1.4-4.6-2.4-7 .4z",
  Q: "M-5.8 8.4H5.8L7.6-3 3.8.2 3-6.4 0-.6-3-6.4-3.8.2-7.6-3z",
  F: "M-5.4 8.4h10.8L4 4.4C5.6 1 3.4-1.4 1.4-2.8a2.8 2.8 0 1 0-2.8 0C-3.4-1.4-5.6 1-4 4.4z",
  E: "M-6.4 8.4h4V4.6h3v3.8h4V2.8c0-1 .8-1 .8 0v2.6h2V-.6C7.4-5 4.6-7.4.6-7.4c-4.4 0-7 3-7 7.4z",
  S: "M-5 8.4H5L3.6 4C5.2-1 2-4.4 0-8-2-4.4-5.2-1-3.6 4z",
};
export const HANZI: Record<string, [string, string]> = { K: ["帥", "將"], A: ["仕", "士"], E: ["相", "象"], H: ["傌", "馬"], R: ["俥", "車"], C: ["炮", "砲"], Z: ["兵", "卒"], "Z+": ["兵", "卒"] };
export const KANJI: Record<string, string> = { K: "王", G: "金", S: "銀", N: "桂", L: "香", B: "角", R: "飛", P: "歩", "S+": "全", "N+": "圭", "L+": "杏", "P+": "と", "B+": "馬", "R+": "龍" };

const CJK = "Noto Serif CJK SC, Noto Serif JP, Yu Mincho, SimSun, Songti SC, serif";
const lum = (hex: string) => { const n = parseInt(hex.slice(1), 16); return (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255; };
export const inkOn = (hex: string) => (lum(hex) > 0.55 ? "#1f1512" : "#fff6e4");

export type Style = "disc" | "stone" | "shell" | "stick" | "shield" | "men" | "xiangqi" | "shogi" | "peg" | "mark" | "tile" | "match";
export type Cast = { style: Style; as?: Record<string, string> };

// One piece at the origin. side 1 is the player at the bottom of the board. top draws only the face, to be laid on a 3D piece.
export default function Figure({ side, kind, color, r, cast, top }: { side: 1 | 2 | 3; kind: string; color: string; r: number; cast: Cast; top?: boolean }) {
  const s = r / 10, animal = cast.as?.[side + kind] ?? cast.as?.[kind], ink = inkOn(color);
  if (top) return (
    <g>
      {cast.style === "shogi" ? <text y={5.6} textAnchor="middle" fontSize={12} fontWeight={700} fill={kind.includes("+") ? "#c0301f" : "#1d1410"} fontFamily={CJK}>{KANJI[kind]}</text>
        : cast.style === "xiangqi" ? <><circle r={10.4} fill="#f6e3b8" /><circle r={8.6} fill="none" stroke={color} strokeWidth={0.9} /><text y={4.4} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={color} fontFamily={CJK}>{HANZI[kind][side === 1 ? 0 : 1]}</text></>
        : animal ? <><circle r={10.4} fill={color} /><circle r={9.3} fill="none" stroke={ink} strokeOpacity={0.4} strokeWidth={0.7} /><g transform="scale(.94)">{ANIMALS[animal]}</g></>
        : <><circle r={10.4} fill={color} /><circle r={8.4} fill="none" stroke={ink} strokeOpacity={0.6} strokeWidth={0.9} /><path d="M0-8.4v16.8M-8.4 0h16.8" stroke={ink} strokeOpacity={0.4} strokeWidth={1.4} /><circle r={2.8} fill={ink} fillOpacity={0.85} /></>}
    </g>
  );
  if (side === 3 || cast.style === "tile") return <g transform={`scale(${s})`}><rect x={-9.8} y={-8.6} width={19.6} height={19.6} rx={1.6} fill="#0005" /><rect x={-9.8} y={-9.8} width={19.6} height={19.6} rx={1.6} fill={color} /><rect x={-6.6} y={-6.6} width={13.2} height={13.2} rx={1.2} fill="none" stroke={ink} strokeOpacity={0.35} strokeWidth={1} /></g>;
  if (cast.style === "mark") return <g transform={`scale(${s})`} fill="none" stroke={color} strokeWidth={3.8} strokeLinecap="round">{side === 1 ? <path d="M-6.4-6.4 6.4 6.4M6.4-6.4-6.4 6.4" /> : <circle r={7} />}</g>;
  if (cast.style === "match") return <g transform={`scale(${s})`}><rect x={-1.8} y={-12} width={3.6} height={27} fill="#f0c98a" /><ellipse cy={-13} rx={3.4} ry={4.6} fill="#c9402b" /></g>;
  if (cast.style === "peg") return <g transform={`scale(${s})`}><ellipse cx={1} cy={2.4} rx={6.6} ry={6} fill="#0005" /><circle r={6.4} fill={color} /><circle cx={-2} cy={-2.2} r={1.9} fill="#fff" fillOpacity={0.6} /></g>;
  if (animal) return (
    <g transform={`scale(${s})`}>
      <ellipse cy={3} rx={10.4} ry={9.6} fill="#0004" /><circle r={10.4} fill={color} /><circle r={9} fill="none" stroke={ink} strokeOpacity={0.35} strokeWidth={0.7} />
      <g transform="scale(.92)">{ANIMALS[animal]}</g>
    </g>
  );
  if (cast.style === "men") return (
    <g transform={`scale(${s * 1.12})`}><ellipse cy={8.6} rx={7} ry={1.8} fill="#0003" /><path d={MEN[kind] ?? MEN.P} fill={color} stroke={ink} strokeWidth={1.1} strokeLinejoin="round" /></g>
  );
  if (cast.style === "xiangqi") return (
    <g transform={`scale(${s})`}>
      <circle cy={1.2} r={10.4} fill="#0004" /><circle r={10.4} fill="#c99a55" /><circle cy={-0.5} r={9.6} fill="#f6e3b8" /><circle cy={-0.5} r={8} fill="none" stroke={color} strokeWidth={0.8} />
      <text y={3.6} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={color} className="glyph">{HANZI[kind][side === 1 ? 0 : 1]}</text>
    </g>
  );
  if (cast.style === "shogi") return (
    <g transform={`scale(${s * 1.1}) rotate(${side === 2 ? 180 : 0})`}>
      <path d="M0-8.6 6-6 8 9.6H-8L-6-6z" fill="#0003" transform="translate(.4 .9)" /><path d="M0-8.8 6-6.2 7.8 9H-7.8L-6-6.2z" fill="#f3d79c" stroke="#8a5a26" strokeWidth={0.7} strokeLinejoin="round" />
      <text y={5.4} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={kind.includes("+") ? "#c0301f" : "#1d1410"} className="glyph">{KANJI[kind]}</text>
    </g>
  );
  if (cast.style === "stick") return <g transform={`scale(${s})`}><rect x={-3} y={side === 1 ? -11 : -7} width={6} height={side === 1 ? 21 : 15} rx={3} fill="#0004" transform="translate(1 1.4)" /><rect x={-3} y={side === 1 ? -11 : -7} width={6} height={side === 1 ? 21 : 15} rx={3} fill={color} stroke={ink} strokeOpacity={0.4} strokeWidth={0.8} /><path d={side === 1 ? "M-3-5h6M-3 4h6" : "M-3 0h6"} stroke={ink} strokeOpacity={0.5} /></g>;
  if (cast.style === "shell") return <g transform={`scale(${s})`}><ellipse cy={1.6} rx={8} ry={9.4} fill="#0004" /><ellipse rx={8} ry={9.4} fill={color} /><path d="M0-6.6C-2.4-2.4-2.4 2.4 0 6.6 2.4 2.4 2.4-2.4 0-6.6z" fill={ink} fillOpacity={0.75} /><path d="M-1.8-3.4h3.6M-2-1.2h4M-2 1.2h4M-1.8 3.4h3.6" stroke={color} strokeWidth={0.8} /></g>;
  if (cast.style === "shield") return (
    <g transform={`scale(${s})`}>
      <circle cy={1.4} r={10.2} fill="#0004" /><circle r={10.2} fill={color} /><circle r={8.2} fill="none" stroke={ink} strokeOpacity={0.55} strokeWidth={0.9} />
      {kind === "K" ? <path d={CROWN} fill="#e2a92f" stroke="#5a3a10" strokeWidth={0.9} strokeLinejoin="round" /> : <><path d="M0-8.2v16.4M-8.2 0h16.4" stroke={ink} strokeOpacity={0.35} strokeWidth={1.4} /><circle r={2.6} fill={ink} fillOpacity={0.8} /></>}
    </g>
  );
  if (cast.style === "stone") return <g transform={`scale(${s})`}><ellipse cx={0.6} cy={1.6} rx={10} ry={9.6} fill="#0005" /><circle r={10} fill={color} /><ellipse cx={-3} cy={-4} rx={4} ry={2.6} fill="#fff" fillOpacity={lum(color) > 0.55 ? 0.8 : 0.28} transform="rotate(-28 -3 -4)" />{kind === "K" && <path d={CROWN} fill="#e2a92f" stroke="#5a3a10" strokeWidth={0.9} />}</g>;
  return (
    <g transform={`scale(${s})`}>
      <circle cy={2} r={10} fill="#0005" /><circle cy={1} r={10} fill={color} /><circle cy={1} r={10} fill="#0003" /><circle r={10} fill={color} />
      <circle r={7.6} fill="none" stroke={ink} strokeOpacity={0.3} strokeWidth={0.9} /><circle r={5} fill="none" stroke={ink} strokeOpacity={0.22} strokeWidth={0.9} />
      {kind === "K" && <path d={CROWN} fill="#f0b93a" stroke="#4a2d0c" strokeWidth={1} strokeLinejoin="round" />}
    </g>
  );
}
