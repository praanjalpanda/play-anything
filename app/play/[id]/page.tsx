import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ComponentType, type CSSProperties } from "react";
import { games, playersLabel } from "@/lib/games";
import Sprite from "@/components/Sprite";
import TicTacToe from "@/components/games/TicTacToe";
import FourInARow from "@/components/games/FourInARow";
import DotsAndBoxes from "@/components/games/DotsAndBoxes";
import Flip from "@/components/games/Flip";
import SnakesAndLadders from "@/components/games/SnakesAndLadders";
import Charades from "@/components/games/Charades";
import Outsider from "@/components/games/Outsider";
import Mafia from "@/components/games/Mafia";

const boards: Record<string, ComponentType> = {
  "tic-tac-toe": TicTacToe,
  "four-in-a-row": FourInARow,
  "dots-and-boxes": DotsAndBoxes,
  flip: Flip,
  "snakes-and-ladders": SnakesAndLadders,
  charades: Charades,
  outsider: Outsider,
  mafia: Mafia,
};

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
  if (!game || !Board) notFound();

  const accent = { "--c": game.color, "--c2": game.color2 } as CSSProperties;

  return (
    <div className="game-screen" style={accent}>
      <div className="game-head">
        <Link href="/" className="btn small">◀ Back</Link>
        <Sprite name={game.icon} size={52} className="game-head-icon" />
        <div>
          <h1>{game.name}</h1>
          <small>{playersLabel(game)} players · {game.vibe}</small>
        </div>
      </div>
      <main className="stage">
        <div>
          <Board />
        </div>
        <aside className="rules">
          <h2>How to play</h2>
          <ol>{game.rules.map((r) => <li key={r}>{r}</li>)}</ol>
          <p className="muted">Finish a game to earn XP. Wins pay the most.</p>
        </aside>
      </main>
    </div>
  );
}
