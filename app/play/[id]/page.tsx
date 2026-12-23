import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type CSSProperties } from "react";
import { games, playersText } from "@/lib/games";
import { HISTORY } from "@/lib/history";
import About from "@/components/About";
import Rivals from "@/components/Rivals";
import Sprite from "@/components/Sprite";
import { boards, sceneOf } from "@/components/games";
import { CASTS, looks } from "@/components/table/casts";
import { HANZI, KANJI } from "@/components/table/Figure";
import { LOOKS } from "@/components/table/looks";
import WorldGame from "@/components/games/world";

const MEN: Record<string, string> = { K: "king", F: "counsellor", E: "elephant", N: "horse", R: "chariot", P: "pawn", S: "silver", G: "gold", B: "bishop", L: "lance", H: "horse", A: "advisor", C: "cannon", Z: "soldier" };
const SIGNS: Record<string, string[][]> = {
  xiangqi: Object.entries(HANZI).filter(([k]) => k !== "Z+").map(([k, v]) => [v.join(" "), MEN[k]]),
  shogi: Object.entries(KANJI).map(([k, v]) => [v, `${k.includes("+") ? "promoted " : ""}${k[0] === "R" ? "rook" : k[0] === "N" ? "knight" : MEN[k[0]]}`]),
};

// what the two sides are called in the games without a wooden board
const SIDES: Record<string, [string, string]> = { "ultimate-tic-tac-toe": ["X", "O"], sim: ["Pink", "Cyan"], sprouts: ["Pink", "Cyan"], "dots-and-boxes": ["Pink", "Gold"] };

export function generateStaticParams() {
  return games.map((g) => ({ id: g.id }));
}

export default function Play(props: PageProps<"/play/[id]">) {
  return (
    <Suspense>
      <Game params={props.params} />
    </Suspense>
  );
}

async function Game({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const game = games.find((g) => g.id === id);
  const Board = boards[id];
  if (!game || (!Board && !looks[id])) notFound();

  const pieces = SIGNS[CASTS.find(([game]) => game === id)?.[2].style ?? ""];
  const head = (
    <div className="game-head">
      <Link href="/" className="btn small leave" aria-label="Back"><svg width="11" height="18" viewBox="0 0 11 18" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 2 2 9l7 7" /></svg><span>Back</span></Link>
      <h1>{game.name}</h1>
      <About name={game.name} place={game.place} rules={game.rules} history={HISTORY[id]}>
        {pieces && <><h3>What each piece is</h3><ul className="pieces">{pieces.map(([sign, name]) => <li key={sign}><b>{sign}</b> {name}</li>)}</ul></>}
      </About>
      <small>{game.place && `${game.place} · `}{playersText(game)}</small>
    </div>
  );

  if (looks[id])
    return (
      <div className="game-screen table-page" style={{ "--table": LOOKS[looks[id]].table } as CSSProperties}>
        <main className="felt">
          {head}
          {Board ? <Board /> : <WorldGame id={id} />}
        </main>
      </div>
    );

  const scene = sceneOf(id, game.cat);
  return (
    <div className={`game-screen table-page scene scene-${scene}`} style={{ "--c": game.color, "--c2": game.color2 } as CSSProperties}>
      {head}
      <main className="stage">
        <div className="surface"><Rivals id={id} sides={SIDES[id]} you={SIDES[id] || id === "hangman" ? undefined : "Player 1"} /><Board /></div>
        {scene === "poster" && <Sprite name={game.icon} size={300} className="poster-icon" />}
      </main>
    </div>
  );
}
