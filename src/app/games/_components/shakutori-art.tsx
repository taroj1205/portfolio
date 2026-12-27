import * as stylex from "@stylexjs/stylex";

import { media } from "../../../styles/tokens.stylex";
import { CARD, cardLayers } from "../shakutori/_lib/card";

const reach = stylex.keyframes({
  "0%, 100%": { transform: "rotate(-3deg)" },
  "50%": { transform: "rotate(4deg)" },
});

const styles = stylex.create({
  art: {
    display: "block",
    height: "100%",
    width: "100%",
  },
  cat: {
    animationDuration: "2.6s",
    animationIterationCount: "infinite",
    animationName: { default: reach, [media.reduce]: "none" },
    animationTimingFunction: "cubic-bezier(0.45, 0, 0.55, 1)",
    transformBox: "view-box",
    transformOrigin: "324px 207px",
  },
});

const motion = { back: null, cat: styles.cat };

export const ShakutoriArt = () => (
  <svg
    aria-hidden="true"
    preserveAspectRatio="xMidYMid slice"
    viewBox={`0 0 ${CARD.width} ${CARD.height}`}
    {...stylex.props(styles.art)}
  >
    {cardLayers.map((layer) => (
      <image
        height={CARD.height}
        href={`/games/shakutori/art/${layer}`}
        key={layer}
        width={CARD.width}
        {...stylex.props(motion[layer])}
      />
    ))}
  </svg>
);
