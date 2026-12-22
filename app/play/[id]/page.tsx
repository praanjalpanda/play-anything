import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type CSSProperties } from "react";
import { games, playersText } from "@/lib/games";
import { HISTORY } from "@/lib/history";
import About from "@/components/About";
import Sprite from "@/components/Sprite";
import { boards, sceneOf } from "@/components/games";
import { looks } from "@/components/table/casts";
import { LOOKS } from "@/components/table/looks";
import WorldGame from "@/components/games/world";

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

  const head = (
    <div className="game-head">
      <Link href="/" className="btn small">◀ Back</Link>
      <h1>{game.name}</h1>
      <About name={game.name} place={game.place} rules={game.rules} history={HISTORY[id]} />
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
        <div className="surface"><Board /></div>
        {scene === "poster" && <Sprite name={game.icon} size={300} className="poster-icon" />}
      </main>
    </div>
  );
}
