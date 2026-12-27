import type { Point } from "../../_lib/svg";

export type Kind =
  | "ground"
  | "edge"
  | "crate"
  | "fence"
  | "house"
  | "tiles"
  | "base"
  | "core"
  | "eave"
  | "cap"
  | "pole"
  | "ring"
  | "jewel";

export interface Solid {
  kind: Kind;
  points: readonly Point[];
  normals: readonly Point[];
  slick: readonly boolean[];
  sheer: boolean;
  box: { x0: number; y0: number; x1: number; y1: number };
}

export const METRE = 100;
export const PAGODA = 230;
export const START: Point = { x: -840, y: 0 };

const CORE = 250;
const RISE = 80;
const TIP = 26;
const CURL = 14;
const TIERS = 5;
const RINGS = 6;
const RING_GAP = 72;
const POLE = 12;
const RING = 36;
const JEWEL = { r: 32, y: 2290 } as const;

const TILED: ReadonlySet<Kind> = new Set(["tiles", "eave", "cap"]);
const METAL: ReadonlySet<Kind> = new Set(["jewel"]);

const areaOf = (points: readonly Point[]) => {
  let sum = 0;

  for (const [i, a] of points.entries()) {
    const b = points[(i + 1) % points.length];
    sum += a.x * b.y - b.x * a.y;
  }

  return sum / 2;
};

const solidOf = (kind: Kind, raw: readonly Point[]): Solid => {
  const points = areaOf(raw) < 0 ? raw.toReversed() : [...raw];

  const normals = points.map((a, i) => {
    const b = points[(i + 1) % points.length];
    const length = Math.hypot(b.x - a.x, b.y - a.y);

    return { x: (b.y - a.y) / length, y: -(b.x - a.x) / length };
  });

  const slick = normals.map(
    (normal) => METAL.has(kind) || (TILED.has(kind) && normal.y > 0.2)
  );

  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);

  return {
    box: {
      x0: Math.min(...xs),
      x1: Math.max(...xs),
      y0: Math.min(...ys),
      y1: Math.max(...ys),
    },
    kind,
    normals,
    points,
    sheer: kind === "edge" || kind === "pole",
    slick,
  };
};

const rect = (kind: Kind, x0: number, y0: number, x1: number, y1: number) =>
  solidOf(kind, [
    { x: x0, y: y0 },
    { x: x1, y: y0 },
    { x: x1, y: y1 },
    { x: x0, y: y1 },
  ]);

export interface Tier {
  half: number;
  base: number;
  top: number;
  over: number;
}

export const tiers: readonly Tier[] = Array.from({ length: TIERS }, (_, i) => {
  const base = 80 + i * (CORE + RISE);

  return { base, half: 150 - 14 * i, over: 120 - 6 * i, top: base + CORE };
});

const capTop = tiers[TIERS - 1].top + 110;

const eave = (tier: Tier, next: Tier | undefined) => {
  const { half, over, top } = tier;
  const reach = half + over;
  const inner = next === undefined ? 40 : next.half + 16;
  const height = next === undefined ? 110 : RISE;

  return solidOf(next === undefined ? "cap" : "eave", [
    { x: PAGODA - reach, y: top },
    { x: PAGODA + reach, y: top },
    { x: PAGODA + reach + 10, y: top + TIP + CURL },
    { x: PAGODA + inner, y: top + height },
    { x: PAGODA - inner, y: top + height },
    { x: PAGODA - reach - 10, y: top + TIP + CURL },
  ]);
};

const jewel = () => {
  const round = Array.from({ length: 13 }, (_, i) => {
    const angle = Math.PI * 0.25 - (i / 12) * Math.PI * 1.5;

    return {
      x: PAGODA + Math.cos(angle) * JEWEL.r,
      y: JEWEL.y + Math.sin(angle) * JEWEL.r,
    };
  });

  return solidOf("jewel", [{ x: PAGODA, y: JEWEL.y + 60 }, ...round]);
};

export const solids: readonly Solid[] = [
  rect("ground", -1900, -400, 1900, 0),
  rect("edge", -1700, -400, -1260, 3400),
  rect("edge", 1000, -400, 1500, 3400),
  rect("crate", -760, 0, -660, 100),
  rect("crate", -660, 0, -540, 200),
  rect("fence", -540, 0, -500, 400),
  rect("house", -500, 0, -140, 362),
  solidOf("tiles", [
    { x: -506, y: 362 },
    { x: -120, y: 362 },
    { x: -120, y: 600 },
    { x: -506, y: 412 },
  ]),
  rect("base", -60, 0, 520, 80),
  ...tiers.flatMap((tier, i) => [
    rect("core", PAGODA - tier.half, tier.base, PAGODA + tier.half, tier.top),
    eave(tier, tiers[i + 1]),
  ]),
  rect("pole", PAGODA - POLE, capTop, PAGODA + POLE, JEWEL.y - 28),
  ...Array.from({ length: RINGS }, (_, k) =>
    rect(
      "ring",
      PAGODA - RING,
      capTop + 30 + k * RING_GAP,
      PAGODA + RING,
      capTop + 46 + k * RING_GAP
    )
  ),
  jewel(),
];

export const SUMMIT = JEWEL.y + 60;

export const isGoal = (solid: Solid) => solid.kind === "jewel";

export interface Stage {
  level: number;
  at: number;
  name: { en: string; ja: string };
}

export const stages: readonly Stage[] = [
  { at: 0, level: 0, name: { en: "Back alley", ja: "路地" } },
  { at: 400, level: 1, name: { en: "Fence top", ja: "塀の上" } },
  { at: 600, level: 2, name: { en: "Roof tiles", ja: "瓦屋根" } },
  { at: tiers[1].top, level: 3, name: { en: "Second roof", ja: "二重目" } },
  { at: tiers[2].top, level: 4, name: { en: "Third roof", ja: "三重目" } },
  { at: tiers[3].top, level: 5, name: { en: "Fourth roof", ja: "四重目" } },
  { at: tiers[4].top, level: 6, name: { en: "Fifth roof", ja: "五重目" } },
  { at: capTop + 30, level: 7, name: { en: "The spire", ja: "相輪" } },
  { at: SUMMIT, level: 8, name: { en: "The jewel", ja: "宝珠" } },
];

export const SUMMIT_LEVEL = stages.length - 1;
