import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type CSSProperties } from "react";
import { games, playersLabel } from "@/lib/games";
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

  if (looks[id])
    return (
      <div className="game-screen table-page" style={{ "--table": LOOKS[looks[id]].table } as CSSProperties}>
        <div className="game-head">
          <Link href="/" className="btn small">◀ Back</Link>
          <h1>{game.name}</h1>
          <small>{game.place && `${game.place} · `}{playersLabel(game)} players</small>
        </div>
        <main className="felt">
          {Board ? <Board /> : <WorldGame id={id} />}
          <aside className="rules">
            <h2>How to play</h2>
            <ol>{game.rules.map((r) => <li key={r}>{r}</li>)}</ol>
          </aside>
        </main>
      </div>
    );

  const scene = sceneOf(id, game.cat);
  return (
    <div className={`game-screen table-page scene scene-${scene}`} style={{ "--c": game.color, "--c2": game.color2 } as CSSProperties}>
      <div className="game-head">
        <Link href="/" className="btn small">◀ Back</Link>
        <h1>{game.name}</h1>
        <small>{playersLabel(game)} players</small>
      </div>
      <main className="stage">
        <div className="surface"><Board /></div>
        <aside className="rules">
          <h2>How to play</h2>
          <ol>{game.rules.map((r) => <li key={r}>{r}</li>)}</ol>
          {scene === "poster" && <Sprite name={game.icon} size={300} className="poster-icon" />}
        </aside>
      </main>
    </div>
  );
}
