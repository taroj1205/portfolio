import { docOf } from "../../_lib/svg";
import { archPose, backdropSvg, catSvg, worldSvg } from "./art";
import type { View } from "./art";
import { RADIUS } from "./body";
import { PAGODA, SUMMIT, tiers } from "./course";

const [climbTier, wallTier] = tiers.slice(2, 4);

export const climbPose = archPose(
  { x: PAGODA - climbTier.half - 64, y: climbTier.top + 64 + RADIUS },
  { x: PAGODA - wallTier.half - RADIUS, y: wallTier.base + 130 },
  0.35
);

export const summitPose = archPose(
  { x: PAGODA + 34, y: SUMMIT - 134 + RADIUS },
  { x: PAGODA + 26, y: SUMMIT - 18 },
  -0.45
);

export const CARD = { height: 360, width: 640 } as const;

const cardView: View = {
  height: CARD.height,
  scale: 1.05,
  width: CARD.width,
  x: 40,
  y: climbTier.top + 100,
};

export const cardLayers = ["back", "cat"] as const;

export type CardLayer = (typeof cardLayers)[number];

export const isCardLayer = (value: string): value is CardLayer =>
  cardLayers.some((layer) => layer === value);

const bodies: Record<CardLayer, () => string> = {
  back: () => `${backdropSvg(cardView)}${worldSvg(cardView)}`,
  cat: () => catSvg(cardView, climbPose, "strain"),
};

export const cardDoc = (layer: CardLayer) =>
  docOf(
    { h: CARD.height, w: CARD.width, x: 0, y: 0 },
    CARD.width,
    CARD.height,
    bodies[layer]()
  );
