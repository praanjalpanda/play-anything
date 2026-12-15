"use client";

import Link from "next/link";
import { useState } from "react";
import { filters, games } from "@/lib/games";

export default function Home() {
  const [filterId, setFilterId] = useState("all");
  const filter = filters.find((f) => f.id === filterId)!;

  return (
    <>
      <header>
        <h1>Play Anything</h1>
      </header>
      <main>
        <div className="filters">
          {filters.map((f) => (
            <button key={f.id} className={f.id === filterId ? "on" : ""} onClick={() => setFilterId(f.id)}>
              {f.label}
            </button>
          ))}
        </div>
        <div className="cards">
          {games.filter(filter.fits).map((g) => (
            <Link key={g.id} href={`/play/${g.id}`} className="card">
              <b>{g.name}</b>
              <span className="tag">{g.min === g.max ? g.min : `${g.min}–${g.max}`} players</span>
              <small>{g.blurb}</small>
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
