"use client";

import * as stylex from "@stylexjs/stylex";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

import { TripMap } from "@/components/trip-map";
import { getTranslator } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n";
import { tripStops } from "@/lib/trip";
import { tripNight } from "@/lib/trip-night";
import { night, shared } from "@/styles/shared";

import {
  color,
  ease,
  font,
  media,
  shadow,
  size,
} from "../styles/tokens.stylex";

const glow = "clamp(0, var(--scroll-0, 0) - var(--scroll-1, 0), 1)";

const fade = {
  transitionDuration: "700ms",
  transitionTimingFunction: ease.out,
};

const darkness = "calc(var(--dusk) * 100%)";
const panelWidth = (ratio: number) => `min(58vw, 100svh * ${ratio})`;

const styles = stylex.create({
  chapter: {
    alignItems: "center",
    display: { default: "flex", [media.tablet]: "block" },
    minHeight: { default: "160svh", [media.tablet]: 0 },
    paddingBlock: { default: "20svh", [media.tablet]: "1.5rem 3rem" },
    paddingInline: size.gutter,
  },
  chapters: {
    marginTop: { default: "-100svh", [media.tablet]: 0 },
    paddingTop: { default: null, [media.tablet]: "1rem" },
    position: "relative",
    zIndex: { default: 1, [media.tablet]: "auto" },
  },
  copy: {
    ...fade,
    color: color.ink,
    maxWidth: "34rem",
    paddingTop: { default: null, [media.tablet]: "1.25rem" },
    transitionProperty: "color",
  },
  copyBeside: (width: string) => ({
    maxWidth: {
      default: `min(34rem, 100vw - ${width} - 2 * ${size.gutter} - 2rem)`,
      [media.tablet]: "34rem",
    },
  }),
  copyOver: {
    "--muted-opacity": { default: "0.92", [media.tablet]: "0.8" },
    color: { default: "#fff", [media.tablet]: color.ink },
    textShadow: {
      default: "0 2px 24px rgb(0 0 0 / 0.35)",
      [media.tablet]: "none",
    },
  },
  dock: {
    bottom: { default: "2rem", [media.tablet]: "auto" },
    position: "absolute",
    right: { default: size.gutter, [media.tablet]: "0.75rem" },
    top: { default: "auto", [media.tablet]: "0.75rem" },
    width: {
      default: "clamp(16rem, 22vw, 22rem)",
      [media.tablet]: "min(48vw, 15rem)",
    },
  },
  inline: {
    borderRadius: 20,
    display: { default: "none", [media.tablet]: "block" },
    height: "auto",
    width: "100%",
  },
  journey: {
    "--dusk": "round(var(--glow))",
    "--glow": glow,
    ...fade,
    backgroundColor: color.paper,
    color: color.ink,
    position: "relative",
    transitionProperty: "background-color, color",
  },
  numeral: {
    color: color.line,
    fontFamily: font.display,
    fontSize: { default: "clamp(4.5rem, 9vw, 8rem)", [media.tablet]: "3.5rem" },
    fontWeight: 750,
    letterSpacing: "-0.05em",
    lineHeight: 0.8,
  },
  numeralOver: {
    color: {
      default: "rgb(255 255 255 / 0.35)",
      [media.tablet]: color.line,
    },
  },
  panel: (ratio: number) => ({
    aspectRatio: String(ratio),
    height: "100%",
    maxWidth: "58vw",
    position: "absolute",
    right: 0,
    top: 0,
  }),
  photo: {
    objectFit: "cover",
  },
  place: {
    fontSize: {
      default: "clamp(2.5rem, 5.5vw, 5rem)",
      [media.tablet]: "2.25rem",
    },
    letterSpacing: "-0.045em",
    lineHeight: 0.95,
    marginTop: "0.5rem",
  },
  print: {
    backgroundColor: "#fff",
    boxShadow: shadow.lift,
    marginTop: "2rem",
    padding: 7,
    rotate: "-3deg",
    width: { default: "min(15rem, 60%)", [media.tablet]: "min(9.5rem, 42%)" },
  },
  printImage: {
    display: "block",
    height: "auto",
    width: "100%",
  },
  shade: {
    backgroundImage:
      "linear-gradient(90deg, rgb(8 10 20 / calc(0.72 + var(--glow) * 0.1)), rgb(8 10 20 / 0.45) 40%, rgb(8 10 20 / 0.1) 65%, transparent)",
    inset: 0,
    position: "absolute",
  },
  slide: {
    display: { default: "block", [media.tablet]: "none" },
    inset: 0,
    opacity: 0,
    position: "absolute",
    transitionDuration: "900ms, 1100ms",
    transitionProperty: "opacity, translate",
    transitionTimingFunction: `${ease.out}, ${ease.drawer}`,
    translate: { default: null, [media.motion]: "0 4%" },
  },
  slideShown: {
    opacity: 1,
    translate: "0 0",
  },
  stage: {
    height: { default: "100svh", [media.tablet]: 0 },
    overflow: { default: "hidden", [media.tablet]: "visible" },
    position: "sticky",
    top: 0,
    zIndex: { default: null, [media.tablet]: 2 },
  },
  text: {
    ...fade,
    color: "inherit",
    fontSize: {
      default: "clamp(1.125rem, 1.5vw, 1.375rem)",
      [media.tablet]: "1.0625rem",
    },
    marginTop: "1rem",
    opacity: "var(--muted-opacity, 0.8)",
  },
  when: {
    ...fade,
    color: `color-mix(in oklab, #a8301e, #ff8f78 ${darkness})`,
    fontSize: "0.8125rem",
    fontWeight: 650,
    letterSpacing: "0.12em",
    marginTop: "1.25rem",
    textTransform: "uppercase",
    transitionProperty: "color",
  },
  whenOver: {
    color: {
      default: "#ffb3a3",
      [media.tablet]: `color-mix(in oklab, #a8301e, #ff8f78 ${darkness})`,
    },
  },
});

export const TripJourney = ({ locale }: { locale: Locale }) => {
  const stops = tripStops(getTranslator(locale));
  const list = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const items = [...(list.current?.children ?? [])];

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActive(items.indexOf(entry.target));
          }
        }
      },
      { rootMargin: "-45% 0px -45% 0px" }
    );

    for (const item of items) {
      observer.observe(item);
    }

    return () => {
      observer.disconnect();
    };
  }, []);

  const shown = Math.max(active, 0);

  return (
    <div
      data-scroll={tripNight.ranges}
      data-scroll-from={tripNight.id}
      {...stylex.props(night, styles.journey)}
    >
      <div aria-hidden="true" {...stylex.props(styles.stage)}>
        {stops.map((stop, i) => {
          const [{ src }] = stop.photos;
          const ratio = src.width / src.height;
          const wide = ratio >= 1.4;

          return (
            <div
              key={stop.id}
              {...stylex.props(styles.slide, i === shown && styles.slideShown)}
            >
              {wide ? (
                <>
                  <Image
                    alt=""
                    fill
                    placeholder="blur"
                    quality={85}
                    sizes="100vw"
                    src={src}
                    {...stylex.props(styles.photo)}
                  />
                  <span {...stylex.props(styles.shade)} />
                </>
              ) : (
                <div {...stylex.props(styles.panel(ratio))}>
                  <Image
                    alt=""
                    fill
                    placeholder="blur"
                    quality={85}
                    sizes="58vw"
                    src={src}
                    {...stylex.props(styles.photo)}
                  />
                </div>
              )}
            </div>
          );
        })}
        <div {...stylex.props(styles.dock)}>
          <TripMap
            compact
            drawn={active}
            here={stops[shown]?.pin}
            locale={locale}
            stops={stops}
          />
        </div>
      </div>

      <ol ref={list} {...stylex.props(styles.chapters)}>
        {stops.map((stop, i) => {
          const [main, second] = stop.photos;
          const ratio = main.src.width / main.src.height;
          const over = ratio >= 1.4;

          return (
            <li id={stop.id} key={stop.id} {...stylex.props(styles.chapter)}>
              <Image
                alt=""
                placeholder="blur"
                sizes="100vw"
                src={main.src}
                {...stylex.props(styles.inline)}
              />
              <article
                data-reveal
                {...stylex.props(
                  styles.copy,
                  over ? styles.copyOver : styles.copyBeside(panelWidth(ratio))
                )}
              >
                <p
                  aria-hidden="true"
                  {...stylex.props(styles.numeral, over && styles.numeralOver)}
                >
                  {String(i + 1).padStart(2, "0")}
                </p>
                <p {...stylex.props(styles.when, over && styles.whenOver)}>
                  {stop.when}
                </p>
                <h2 {...stylex.props(styles.place)}>{stop.place}</h2>
                <p {...stylex.props(styles.text)}>{stop.text}</p>
                <p {...stylex.props(shared.srOnly)}>{main.alt}</p>
                {second !== undefined && (
                  <div {...stylex.props(styles.print)}>
                    <Image
                      alt={second.alt}
                      placeholder="blur"
                      sizes="15rem"
                      src={second.src}
                      {...stylex.props(styles.printImage)}
                    />
                  </div>
                )}
              </article>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
