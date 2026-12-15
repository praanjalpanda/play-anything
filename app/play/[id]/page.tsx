import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ComponentType } from "react";
import { games } from "@/lib/games";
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

  return (
    <>
      <header>
        <Link href="/" className="back">&larr;</Link>
        <h1>{game.name}</h1>
      </header>
      <main>
        <Board />
      </main>
    </>
  );
}
