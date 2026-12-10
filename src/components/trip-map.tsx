"use client";

import * as stylex from "@stylexjs/stylex";
import { useRef } from "react";

import { useSmooth } from "@/components/smooth";
import { getTranslator } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n";
import { newZealand, region } from "@/lib/south-island";
import { pinOrder, pins, tripLegs } from "@/lib/trip";
import type { Pin, Stop } from "@/lib/trip";

import { color, ease, font, media, shadow } from "../styles/tokens.stylex";

const [west, north] = newZealand.project(
  region.bounds.west,
  region.bounds.north
);

const [east, south] = newZealand.project(
  region.bounds.east,
  region.bounds.south
);

const darkness = "calc(var(--dusk, 0) * 100%)";

const fade = {
  transitionDuration: "700ms",
  transitionProperty: "fill, stroke, background-color",
  transitionTimingFunction: ease.out,
};

const styles = stylex.create({
  at: (left: string, top: string) => ({ left, top }),
  chip: {
    alignItems: "center",
    backgroundColor: color.surface,
    borderRadius: 999,
    boxShadow: "0 6px 18px rgb(18 16 14 / 0.12)",
    color: color.ink,
    display: "flex",
    fontSize: { default: "0.8125rem", [media.narrow]: "0.6875rem" },
    fontWeight: 650,
    gap: "0.35rem",
    left: 12,
    paddingBlock: "0.2rem",
    paddingInline: "0.2rem 0.65rem",
    position: "absolute",
    transformOrigin: "left center",
    transitionDuration: "450ms, 450ms, 200ms, 200ms",
    transitionProperty: "opacity, scale, background-color, color",
    transitionTimingFunction: `${ease.out}, ${ease.spring}, ease, ease`,
    translate: "0 -50%",
    whiteSpace: "nowrap",
  },
  chipActive: {
    backgroundColor: color.vermilion,
    color: "#fff",
  },
  chipCompact: {
    fontSize: "0.6875rem",
  },
  chipHidden: {
    opacity: { default: null, "@media (scripting: enabled)": 0 },
    scale: { default: null, "@media (scripting: enabled)": 0.6 },
  },
  chipPlain: {
    paddingInline: "0.65rem",
  },
  chipLeft: {
    left: "auto",
    right: 12,
    transformOrigin: "right center",
  },
  delay: (ms: number) => ({ transitionDelay: `${ms}ms` }),
  dot: {
    backgroundColor: color.ink,
    borderColor: color.surface,
    borderRadius: "50%",
    borderStyle: "solid",
    borderWidth: 3,
    boxShadow: "0 2px 6px rgb(18 16 14 / 0.3)",
    height: 14,
    left: -7,
    position: "absolute",
    top: -7,
    transitionDuration: "250ms",
    transitionProperty: "scale, background-color",
    transitionTimingFunction: ease.spring,
    width: 14,
  },
  dotActive: {
    backgroundColor: color.vermilion,
    scale: { default: null, [media.motion]: 1.4 },
  },
  frame: {
    ...fade,
    backgroundColor: `color-mix(in oklab, #e7ecf5, #0c1430 ${darkness})`,
    borderRadius: 28,
    boxShadow: shadow.soft,
    overflow: "hidden",
    position: "relative",
  },
  inset: {
    ...fade,
    fill: `color-mix(in oklab, #e9dfcd, #2e3b5c ${darkness})`,
    stroke: `color-mix(in oklab, #bfae94, #52607f ${darkness})`,
    strokeWidth: 0.75,
  },
  insetLabel: {
    ...fade,
    fill: `color-mix(in oklab, #6b655e, #a9b4cc ${darkness})`,
    fontFamily: font.display,
    fontSize: 10,
    fontWeight: 650,
    letterSpacing: "0.04em",
  },
  insetBox: {
    fill: "none",
    stroke: color.vermilion,
    strokeWidth: 1.5,
  },
  insetFrame: {
    ...fade,
    fill: `color-mix(in oklab, rgb(255 255 255 / 0.55), rgb(12 20 48 / 0.6) ${darkness})`,
  },
  label: {
    ...fade,
    fill: `color-mix(in oklab, #8a96ad, #7d8bb0 ${darkness})`,
    fontFamily: font.display,
    fontSize: 13,
    fontStyle: "italic",
    letterSpacing: "0.04em",
  },
  labelLake: {
    ...fade,
    fill: `color-mix(in oklab, #3f8aa3, #7fc6d8 ${darkness})`,
  },
  labelRange: {
    ...fade,
    fill: `color-mix(in oklab, #a89d8c, #6f7a96 ${darkness})`,
    fontStyle: "normal",
    fontWeight: 650,
    letterSpacing: "0.32em",
  },
  lakes: {
    ...fade,
    fill: `color-mix(in oklab, #7fc6d8, #2b5f7d ${darkness})`,
  },
  land: {
    ...fade,
    fill: `color-mix(in oklab, #f5f1ea, #1b2540 ${darkness})`,
    stroke: `color-mix(in oklab, #d9cfc0, #2c3858 ${darkness})`,
    strokeLinejoin: "round",
    strokeWidth: 0.75,
  },
  lift: (top: number) => ({ top }),
  map: {
    display: "block",
    height: "auto",
    width: "100%",
  },
  num: {
    alignItems: "center",
    backgroundColor: color.vermilion,
    borderRadius: 999,
    color: "#fff",
    display: "inline-flex",
    fontSize: "0.75em",
    height: "1.6em",
    justifyContent: "center",
    minWidth: "1.6em",
    paddingInline: "0.35em",
  },
  numActive: {
    backgroundColor: "#fff",
    color: color.vermilionInk,
  },
  nums: {
    display: "flex",
    gap: "0.15rem",
  },
  pin: {
    height: 0,
    position: "absolute",
    width: 0,
  },
  route: {
    fill: "none",
    stroke: color.vermilion,
    strokeDasharray: 1,
    strokeDashoffset: 0,
    strokeLinecap: "round",
    strokeWidth: 3,
    transitionDuration: "900ms",
    transitionProperty: "stroke-dashoffset",
    transitionTimingFunction: ease.pen,
  },
  routeGlow: {
    opacity: 0.22,
    strokeWidth: 10,
  },
  routeHidden: {
    strokeDashoffset: { default: null, "@media (scripting: enabled)": 1 },
  },
});

export const TripMap = ({
  compact = false,
  drawn,
  here,
  locale,
  stops,
  sweep = false,
}: {
  compact?: boolean;
  drawn: number;
  here?: Pin;
  locale: Locale;
  stops: Stop[];
  sweep?: boolean;
}) => {
  const t = getTranslator(locale);
  const legs = tripLegs(stops);
  const frame = useRef<HTMLDivElement>(null);
  useSmooth(frame, compact ? 20 : 28, true);

  const name = (key: Pin) =>
    key === "christchurch"
      ? t("trip.places.christchurch", "Christchurch")
      : stops.find((stop) => stop.pin === key)?.place;

  const labels = [
    {
      at: [18, 36],
      kind: "sea",
      text: t("trip.map.tasman", "Tasman Sea"),
    },
    {
      at: [470, 204],
      kind: "sea",
      text: t("trip.map.pacific", "Pacific Ocean"),
    },
    {
      at: [180, 44],
      kind: "range",
      text: t("trip.map.alps", "SOUTHERN ALPS"),
    },
    {
      at: [14, 378],
      kind: "lake",
      text: t("trip.map.wakatipu", "Lake Wakatipu"),
    },
  ] as const;

  return (
    <div ref={frame} {...stylex.props(styles.frame)}>
      <svg
        viewBox={`0 0 ${region.width} ${region.height}`}
        {...stylex.props(styles.map)}
      >
        <title>
          {t(
            "trip.mapDescription",
            "Map of the middle of the South Island showing the trip, in order: Christchurch, Oamaru, Lake Pukaki, Aoraki / Mount Cook, Lake Tekapo, Queenstown, Oamaru again, and back to Christchurch."
          )}
        </title>
        <path d={region.land} {...stylex.props(styles.land)} />
        <path d={region.lakes} {...stylex.props(styles.lakes)} />
        {labels.map((label) => (
          <text
            key={label.text}
            x={label.at[0]}
            y={label.at[1]}
            {...stylex.props(
              styles.label,
              label.kind === "lake" && styles.labelLake,
              label.kind === "range" && styles.labelRange
            )}
          >
            {label.text}
          </text>
        ))}
        {legs.flatMap((leg, n) =>
          [styles.routeGlow, null].map((extra, i) => (
            <path
              d={leg.d}
              key={`${n}-${i}`}
              pathLength={1}
              {...stylex.props(
                styles.route,
                extra,
                sweep && styles.delay(n * 700),
                drawn < leg.to && styles.routeHidden
              )}
            />
          ))
        )}
        <g transform="translate(474 222)">
          <rect
            height={newZealand.height + 26}
            rx={10}
            width={newZealand.width + 12}
            {...stylex.props(styles.insetFrame)}
          />
          {!compact && (
            <text
              textAnchor="middle"
              x={newZealand.width / 2 + 6}
              y={15}
              {...stylex.props(styles.insetLabel)}
            >
              {t("trip.map.newZealand", "New Zealand")}
            </text>
          )}
          <g transform="translate(6 20)">
            <path d={newZealand.land} {...stylex.props(styles.inset)} />
            <rect
              height={south - north}
              width={east - west}
              x={west}
              y={north}
              {...stylex.props(styles.insetBox)}
            />
          </g>
        </g>
      </svg>

      {pinOrder.map((key) => {
        const pin = pins[key];

        const numbers = stops.flatMap((stop, i) =>
          stop.pin === key ? [i] : []
        );

        const reached =
          key === "christchurch" ? drawn >= 0 : numbers.some((i) => i <= drawn);

        const lit = here === key;

        return (
          <span
            aria-hidden="true"
            key={key}
            {...stylex.props(
              styles.pin,
              styles.at(
                `${(pin.at[0] / region.width) * 100}%`,
                `${(pin.at[1] / region.height) * 100}%`
              )
            )}
          >
            <span {...stylex.props(styles.dot, lit && styles.dotActive)} />
            <span
              {...stylex.props(
                styles.chip,
                styles.lift(pin.dy),
                compact && styles.chipCompact,
                numbers.length === 0 && styles.chipPlain,
                pin.left && styles.chipLeft,
                lit && styles.chipActive,
                sweep &&
                  styles.delay(
                    Math.max(
                      0,
                      legs.findIndex((leg) => leg.to === numbers[0])
                    ) * 700
                  ),
                (!reached || (compact && !lit)) && styles.chipHidden
              )}
            >
              {numbers.length > 0 && (
                <span {...stylex.props(styles.nums)}>
                  {numbers.map((i) => (
                    <span
                      key={i}
                      {...stylex.props(styles.num, lit && styles.numActive)}
                    >
                      {i + 1}
                    </span>
                  ))}
                </span>
              )}
              {compact ? name(key)?.split(/\s*[/／]\s*/u)[0] : name(key)}
            </span>
          </span>
        );
      })}
    </div>
  );
};
