// Sprouts on a 100 by 62 sheet. A move is a freehand line, so the computer has to find room to draw one.
export type Pt = [number, number];
export type Sprouts = { spots: { p: Pt; deg: number }[]; curves: Pt[][]; turn: number; note: string; winner: number };
const W = 100, H = 62;

export const seedSpots = (n: number): Sprouts => ({ spots: Array.from({ length: n }, (_, k) => ({ p: [20 + (60 * k) / Math.max(1, n - 1), 31 + (k % 2 ? 10 : -10)] as Pt, deg: 0 })), curves: [], turn: 1, note: "", winner: 0 });
const segX = (a: Pt, b: Pt, c: Pt, d: Pt) => {
  const o = (p: Pt, q: Pt, r: Pt) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b);
};
// segments that share a spot touch there without crossing
const crosses = (a: Pt, b: Pt, c: Pt, d: Pt) => a !== c && a !== d && b !== c && b !== d && segX(a, b, c, d);
export const near = (a: Pt, b: Pt, r: number) => Math.hypot(a[0] - b[0], a[1] - b[1]) < r;
export const spotAt = (g: Sprouts, p: Pt) => g.spots.findIndex((s) => near(s.p, p, 3.5));

// the game after this line, or the reason it isn't allowed
export function drawLine(g: Sprouts, pts: Pt[]): Sprouts | string {
  const a = spotAt(g, pts[0]), b = spotAt(g, pts[pts.length - 1]);
  if (a < 0 || b < 0) return "Start and end on a spot.";
  if (a === b ? g.spots[a].deg > 1 : g.spots[a].deg > 2 || g.spots[b].deg > 2) return "A spot can only have three lines.";
  // slow drags leave many points on top of the end spots, so drop those and join to the spot centres
  let from = 1, to = pts.length;
  while (from < to && near(pts[from], g.spots[a].p, 2.5)) from++;
  while (to > from && near(pts[to - 1], g.spots[b].p, 2.5)) to--;
  const mid = pts.slice(from, to);
  if (!mid.length) return "Draw a longer line.";
  if (mid.some((p) => g.spots.some((s) => near(s.p, p, 2.5)))) return "Lines can't pass through a spot.";
  const line = [g.spots[a].p, ...mid, g.spots[b].p];
  for (let i = 0; i < line.length - 1; i++) {
    for (const c of g.curves) for (let j = 0; j < c.length - 1; j++) if (crosses(line[i], line[i + 1], c[j], c[j + 1])) return "Lines can't cross.";
    for (let j = i + 2; j < line.length - 1; j++) if (crosses(line[i], line[i + 1], line[j], line[j + 1])) return "A line can't cross itself.";
  }
  const spots = g.spots.map((s, k) => ({ ...s, deg: s.deg + (k === a ? 1 : 0) + (k === b ? 1 : 0) }));
  return { ...g, spots: [...spots, { p: line[Math.floor(line.length / 2)], deg: 2 }], curves: [...g.curves, line], turn: 3 - g.turn, note: "" };
}

const AROUND: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
// Every line it can find: the shortest way between each pair of spots, and small loops
function lines(g: Sprouts): Pt[][] {
  const wall = new Uint8Array(W * H), out: Pt[][] = [], at = (x: number, y: number) => y * W + x;
  for (const c of g.curves) for (let j = 0; j < c.length - 1; j++) {
    const [x1, y1] = c[j], [x2, y2] = c[j + 1], n = Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 2) || 1;
    for (let k = 0; k <= n; k++) { const x = x1 + ((x2 - x1) * k) / n, y = y1 + ((y2 - y1) * k) / n; for (let i = Math.max(0, Math.ceil(x - 0.95)); i <= Math.min(W - 1, x + 0.95); i++) for (let l = Math.max(0, Math.ceil(y - 0.95)); l <= Math.min(H - 1, y + 0.95); l++) wall[at(i, l)] = 1; }
  }
  const spotted = Uint8Array.from(wall);
  for (const s of g.spots) for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (near(s.p, [x, y], 2.9)) spotted[at(x, y)] = 1;
  const keep = (l: Pt[]) => { if (typeof drawLine(g, l) !== "string") out.push(l); };
  g.spots.forEach((s, a) => {
    if (s.deg > 2) return;
    if (s.deg < 2) for (let k = 0; k < 8; k++) for (const r of [2.4, 4]) {
      const t = (k * Math.PI) / 4, c: Pt = [s.p[0] + Math.cos(t) * r, s.p[1] + Math.sin(t) * r], ring = Array.from({ length: 17 }, (_, i): Pt => [c[0] - Math.cos(t + (i * Math.PI) / 8) * r, c[1] - Math.sin(t + (i * Math.PI) / 8) * r]);
      if (ring.every(([x, y]) => x > 1 && y > 1 && x < W - 1 && y < H - 1)) keep(ring);
    }
    // flood outwards from this spot, then walk back from each of the others
    const back = new Int32Array(W * H).fill(-1), todo: number[] = [];
    for (let x = 1; x < W - 1; x++) for (let y = 1; y < H - 1; y++) if (!spotted[at(x, y)] && near(s.p, [x, y], 4.2)) {
      const free = [0.35, 0.6, 0.85].every((f) => { const px = s.p[0] + (x - s.p[0]) * f, py = s.p[1] + (y - s.p[1]) * f; return near(s.p, [px, py], 1.6) || !wall[at(Math.round(px), Math.round(py))]; });
      if (free) { back[at(x, y)] = -2; todo.push(at(x, y)); }
    }
    for (let k = todo.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [todo[k], todo[j]] = [todo[j], todo[k]]; }
    for (const i of todo) { const x = i % W, y = Math.floor(i / W); for (const [dx, dy] of AROUND) { const nx = x + dx, ny = y + dy, j = at(nx, ny); if (nx < 1 || ny < 1 || nx > W - 2 || ny > H - 2 || back[j] !== -1 || spotted[j] || (dx && dy && wall[at(nx, y)] && wall[at(x, ny)])) continue; back[j] = i; todo.push(j); } }
    g.spots.forEach((e, b) => {
      if (b <= a || e.deg > 2) return;
      let tries = 0;
      for (const i of todo) {
        if (!near(e.p, [i % W, Math.floor(i / W)], 4)) continue;
        const path: Pt[] = [e.p];
        for (let j = i; j >= 0; j = back[j]) path.push([j % W, Math.floor(j / W)]);
        const before = out.length;
        keep([...path, s.p]);
        if (out.length > before || ++tries > 12) break;
      }
    });
  });
  return out;
}

// null when there is no room left to draw
export function sproutLine(g: Sprouts, level: number): Pt[] | null {
  const all = lines(g), end = performance.now() + (level === 3 ? 1500 : 500), pick = (l: Pt[][]) => l[Math.floor(Math.random() * l.length)];
  if (!all.length) return null;
  if (level === 1) return pick(all);
  // does the side to move win from here? undefined when time or depth runs out
  const wins = (q: Sprouts, depth: number): boolean | undefined => {
    const next = lines(q);
    if (!next.length) return false;
    let sure = true;
    for (const l of next) {
      if (!depth || performance.now() > end) return undefined;
      const r = wins(drawLine(q, l) as Sprouts, depth - 1);
      if (r === false) return true;
      if (r === undefined) sure = false;
    }
    return sure ? false : undefined;
  };
  const open: Pt[][] = [];
  for (const l of [...all].sort(() => Math.random() - 0.5)) {
    const r = performance.now() > end ? undefined : wins(drawLine(g, l) as Sprouts, level === 3 ? 6 : 1);
    if (r === false) return l;
    if (r === undefined) open.push(l);
  }
  return pick(open.length ? open : all);
}
