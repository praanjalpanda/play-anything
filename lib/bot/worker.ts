import { choose } from "./index";
import type { Level } from "./search";

export type Ask = { n: number; id: string; state: unknown; level: Level; seen: string[] };
self.onmessage = ({ data: { n, id, state, level, seen } }: MessageEvent<Ask>) => self.postMessage({ n, move: choose(id, state, level, seen) });
