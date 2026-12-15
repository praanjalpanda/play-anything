import { PALETTE, SPRITES, type SpriteName } from "@/lib/sprites";

export default function Sprite({ name, size = 48, className }: { name: SpriteName; size?: number; className?: string }) {
  const rows: string[] = SPRITES[name];
  const w = Math.max(...rows.map((r) => r.length));
  const h = rows.length;
  return (
    <svg
      className={`sprite ${className ?? ""}`}
      viewBox={`0 0 ${w} ${h}`}
      width={size}
      height={(size * h) / w}
      shapeRendering="crispEdges"
      aria-hidden
    >
      {rows.flatMap((row, y) =>
        [...row].map((ch, x) => (ch === "." ? null : <rect key={`${x},${y}`} x={x} y={y} width={1} height={1} fill={PALETTE[ch]} />)),
      )}
    </svg>
  );
}
