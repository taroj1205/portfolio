import * as stylex from "@stylexjs/stylex";

export const media = stylex.defineConsts({
  hover: "@media (hover: hover) and (pointer: fine)",
  motion: "@media (prefers-reduced-motion: no-preference)",
  narrow: "@media (max-width: 860px)",
  solid: "@media (prefers-reduced-transparency: reduce)",
});

export const tone = stylex.defineConsts({
  fill: "rgb(255 255 255 / 0.12)",
  fillStrong: "rgb(255 255 255 / 0.22)",
  green: "#30d158",
  hairline: "rgb(255 255 255 / 0.16)",
  ink: "#1c1030",
  label: "rgb(255 255 255 / 0.96)",
  secondary: "rgb(255 255 255 / 0.64)",
  tertiary: "rgb(255 255 255 / 0.44)",
});

export const ease = stylex.defineConsts({
  spring: "cubic-bezier(0.32, 0.72, 0, 1)",
});

export const font = stylex.defineConsts({
  display:
    '-apple-system, BlinkMacSystemFont, "SF Pro Display", var(--font-inter), "Hiragino Sans", "Noto Sans JP", system-ui, sans-serif',
});
