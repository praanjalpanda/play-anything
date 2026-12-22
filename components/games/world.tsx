"use client";

import { JUMPERS } from "@/lib/table/jumpers";
import { MODERNS } from "@/lib/table/modern";
import { PLACERS } from "@/lib/table/place";
import { TRAPS } from "@/lib/table/trap";
import { WARS } from "@/lib/table/war";
import { CASTS } from "@/components/table/casts";
import Play from "@/components/table/Play";

const MAKERS = { ...JUMPERS, ...TRAPS, ...WARS, ...PLACERS, ...MODERNS };

export default function WorldGame({ id }: { id: string }) {
  const [, look, cast, words] = CASTS.find((c) => c[0] === id)!;
  return <Play id={id} make={MAKERS[id]} look={look} cast={cast} words={words} />;
}
