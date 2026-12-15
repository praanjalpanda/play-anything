"use client";

import { useState } from "react";
import { shuffle } from "@/lib/timer";
import { feedback, finish, sfx } from "@/lib/arcade";

const ROUND = 10;

export default function PromptDeck({ gameId, prompts, intro }: { gameId: string; prompts: string[]; intro: string }) {
  const [order, setOrder] = useState<string[]>([]);
  const [i, setI] = useState(0);

  if (!order.length)
    return (
      <div className="box" style={{ textAlign: "center" }}>
        <p className="muted">{intro}</p>
        <div className="row"><button className="primary xl" onClick={() => { setOrder(shuffle(prompts)); setI(0); }}>Shuffle and start ▶</button></div>
      </div>
    );

  const next = () => {
    if ((i + 1) % ROUND === 0) finish(gameId, "done");
    else feedback("small", sfx.flip);
    if (i + 1 < order.length) setI(i + 1);
    else {
      setOrder(shuffle(prompts));
      setI(0);
    }
  };

  return (
    <div className="box prompt-card">
      <p className="kicker">Card {i + 1} of {order.length}</p>
      <p key={i} className="prompt">{order[i]}</p>
      <div className="row"><button className="primary xl" onClick={next}>Next card ▶</button></div>
    </div>
  );
}
