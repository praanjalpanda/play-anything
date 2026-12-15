"use client";

import { useState } from "react";
import { feedback, finish, sfx } from "@/lib/arcade";

const who = (p: number) => (p === 1 ? <span className="pk">PINK</span> : <span className="cy">CYAN</span>);

export function Gomoku() {
  const N = 15;
  const fresh = () => ({ board: Array<number>(N * N).fill(0), turn: 1, winner: 0, last: -1 });
  const [g, setG] = useState(fresh);

  const five = (b: number[], i: number) => {
    const p = b[i], r = Math.floor(i / N), c = i % N;
    return [[0, 1], [1, 0], [1, 1], [1, -1]].some(([dr, dc]) => {
      let n = 1;
      for (const s of [1, -1]) {
        let rr = r + dr * s, cc = c + dc * s;
        while (rr >= 0 && rr < N && cc >= 0 && cc < N && b[rr * N + cc] === p) { n++; rr += dr * s; cc += dc * s; }
      }
      return n >= 5;
    });
  };

  const play = (i: number) => {
    if (g.board[i] || g.winner) return;
    const board = [...g.board];
    board[i] = g.turn;
    if (five(board, i)) {
      setG({ board, turn: g.turn, winner: g.turn, last: i });
      finish("gomoku", "win");
    } else {
      setG({ board, turn: 3 - g.turn, winner: board.every(Boolean) ? -1 : 0, last: i });
      feedback("small", sfx.place);
    }
  };

  return (
    <>
      <p className="status">{g.winner > 0 ? <>{who(g.winner)} WINS!</> : g.winner < 0 ? "DRAW!" : <>{who(g.turn)} TO MOVE · five in a row</>}</p>
      <div className="go-board" style={{ gridTemplateColumns: `repeat(${N}, 1fr)` }}>
        {g.board.map((p, i) => (
          <button key={i} className="go-pt" onClick={() => play(i)} aria-label={`Row ${Math.floor(i / N) + 1}, column ${(i % N) + 1}`}>
            {p > 0 && <span className={`stone-dom s${p} ${g.last === i ? "last" : ""}`} />}
          </button>
        ))}
      </div>
      <div className="row"><button onClick={() => setG(fresh())}>↻ Rematch</button></div>
    </>
  );
}

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const winOf = (b: (string | number)[]) => {
  const l = LINES.find(([x, y, z]) => b[x] && b[x] !== "D" && b[x] === b[y] && b[x] === b[z]);
  return l ? b[l[0]] : "";
};

export function UltimateTicTacToe() {
  const fresh = () => ({ cells: Array<string>(81).fill(""), boards: Array<string>(9).fill(""), turn: "X", next: -1, winner: "" });
  const [g, setG] = useState(fresh);

  const play = (b: number, c: number) => {
    if (g.winner || g.boards[b] || g.cells[b * 9 + c] || (g.next >= 0 && g.next !== b)) return;
    const cells = [...g.cells];
    cells[b * 9 + c] = g.turn;
    const boards = [...g.boards];
    const small = cells.slice(b * 9, b * 9 + 9);
    boards[b] = winOf(small) as string || (small.every(Boolean) ? "D" : "");
    const winner = (winOf(boards) as string) || (boards.every(Boolean) ? "D" : "");
    setG({ cells, boards, turn: g.turn === "X" ? "O" : "X", next: boards[c] ? -1 : c, winner });
    if (winner) finish("ultimate-tic-tac-toe", winner === "D" ? "draw" : "win");
    else if (boards[b] && boards[b] !== "D") feedback("medium", sfx.score, "BOARD!");
    else feedback("small", sfx.place);
  };

  return (
    <>
      <p className="status">
        {g.winner ? (g.winner === "D" ? "DRAW!" : `${g.winner} WINS!`) : `${g.turn} TO MOVE · ${g.next < 0 ? "any board" : `board ${g.next + 1}`}`}
      </p>
      <div className="uttt">
        {g.boards.map((won, b) => (
          <div key={b} className={`uttt-board ${!g.winner && !won && (g.next < 0 || g.next === b) ? "live" : ""}`}>
            {won && won !== "D" ? (
              <span className={`mark big ${won.toLowerCase()}`}>{won}</span>
            ) : (
              Array.from({ length: 9 }, (_, c) => {
                const v = g.cells[b * 9 + c];
                return (
                  <button key={c} className="cell" onClick={() => play(b, c)} aria-label={`Board ${b + 1}, cell ${c + 1}: ${v || "empty"}`}>
                    {v && <span className={`mark ${v.toLowerCase()}`}>{v}</span>}
                  </button>
                );
              })
            )}
          </div>
        ))}
      </div>
      <div className="row"><button onClick={() => setG(fresh())}>↻ Rematch</button></div>
    </>
  );
}

export function Hex() {
  const N = 11;
  const fresh = () => ({ board: Array<number>(N * N).fill(0), turn: 1, winner: 0 });
  const [g, setG] = useState(fresh);
  const nbrs = (i: number) => {
    const r = Math.floor(i / N), c = i % N;
    return [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0]]
      .map(([dr, dc]) => [r + dr, c + dc])
      .filter(([rr, cc]) => rr >= 0 && rr < N && cc >= 0 && cc < N)
      .map(([rr, cc]) => rr * N + cc);
  };
  // pink joins top to bottom, cyan joins left to right
  const connected = (b: number[], p: number) => {
    const startCells = Array.from({ length: N }, (_, k) => (p === 1 ? k : k * N)).filter((i) => b[i] === p);
    const seen = new Set(startCells);
    const stack = [...startCells];
    while (stack.length) {
      const i = stack.pop()!;
      if (p === 1 ? Math.floor(i / N) === N - 1 : i % N === N - 1) return true;
      for (const n of nbrs(i)) if (b[n] === p && !seen.has(n)) { seen.add(n); stack.push(n); }
    }
    return false;
  };

  const play = (i: number) => {
    if (g.board[i] || g.winner) return;
    const board = [...g.board];
    board[i] = g.turn;
    if (connected(board, g.turn)) {
      setG({ board, turn: g.turn, winner: g.turn });
      finish("hex", "win");
    } else {
      setG({ board, turn: 3 - g.turn, winner: 0 });
      feedback("small", sfx.place);
    }
  };

  const R = 4.2, W = R * Math.sqrt(3);
  const pos = (i: number) => {
    const r = Math.floor(i / N), c = i % N;
    return [8 + c * W + r * (W / 2), 8 + r * R * 1.5];
  };
  const hexPts = (x: number, y: number) =>
    Array.from({ length: 6 }, (_, k) => {
      const a = (Math.PI / 3) * k + Math.PI / 6;
      return `${(x + R * Math.cos(a)).toFixed(2)},${(y + R * Math.sin(a)).toFixed(2)}`;
    }).join(" ");
  const width = 16 + (N - 1) * W * 1.5 + W;

  return (
    <>
      <p className="status">{g.winner ? <>{who(g.winner)} WINS!</> : <>{who(g.turn)} TO MOVE · {g.turn === 1 ? "join top to bottom" : "join left to right"}</>}</p>
      <svg className="hex-board" viewBox={`0 0 ${width.toFixed(1)} ${(16 + (N - 1) * R * 1.5).toFixed(1)}`}>
        {g.board.map((p, i) => {
          const [x, y] = pos(i);
          const r = Math.floor(i / N), c = i % N;
          const edge = r === 0 || r === N - 1 ? "edge-p" : c === 0 || c === N - 1 ? "edge-c" : "";
          return (
            <polygon key={i} points={hexPts(x, y)} className={`hex ${p ? `s${p}` : edge}`} onClick={() => play(i)}
              role="button" aria-label={`Row ${r + 1}, column ${c + 1}`} />
          );
        })}
      </svg>
      <div className="row"><button onClick={() => setG(fresh())}>↻ Rematch</button></div>
    </>
  );
}

export function Sim() {
  const P = Array.from({ length: 6 }, (_, k) => [50 + 40 * Math.cos((Math.PI / 3) * k - Math.PI / 2), 50 + 40 * Math.sin((Math.PI / 3) * k - Math.PI / 2)]);
  const EDGES = P.flatMap((_, a) => P.map((__, b) => [a, b]).filter(([x, y]) => x < y));
  const fresh = () => ({ owner: Array<number>(EDGES.length).fill(0), turn: 1, loser: 0, tri: [] as number[] });
  const [g, setG] = useState(fresh);
  const edgeIdx = (a: number, b: number) => EDGES.findIndex(([x, y]) => x === Math.min(a, b) && y === Math.max(a, b));

  const play = (e: number) => {
    if (g.owner[e] || g.loser) return;
    const owner = [...g.owner];
    owner[e] = g.turn;
    const [a, b] = EDGES[e];
    const third = P.map((_, c) => c).find((c) => c !== a && c !== b && owner[edgeIdx(a, c)] === g.turn && owner[edgeIdx(b, c)] === g.turn);
    if (third !== undefined) {
      setG({ owner, turn: g.turn, loser: g.turn, tri: [e, edgeIdx(a, third), edgeIdx(b, third)] });
      finish("sim", "win");
    } else {
      setG({ owner, turn: 3 - g.turn, loser: 0, tri: [] });
      feedback("small", sfx.place);
    }
  };

  return (
    <>
      <p className="status">{g.loser ? <>{who(g.loser)} MADE A TRIANGLE · {who(3 - g.loser)} WINS!</> : <>{who(g.turn)} TO MOVE · don&apos;t make a triangle</>}</p>
      <svg className="sim-board" viewBox="0 0 100 100">
        {EDGES.map(([a, b], e) => (
          <g key={e} onClick={() => play(e)} role="button" aria-label={`Line ${a + 1} to ${b + 1}`}>
            <line x1={P[a][0]} y1={P[a][1]} x2={P[b][0]} y2={P[b][1]} className="sim-hit" />
            <line x1={P[a][0]} y1={P[a][1]} x2={P[b][0]} y2={P[b][1]} className={`sim-edge s${g.owner[e]} ${g.tri.includes(e) ? "tri" : ""}`} />
          </g>
        ))}
        {P.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={3.2} className="sim-dot" />)}
      </svg>
      <div className="row"><button onClick={() => setG(fresh())}>↻ Rematch</button></div>
    </>
  );
}
