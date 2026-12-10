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
const portrait = "@media (orientation: portrait)";

const styles = stylex.create({
  card: {
    alignItems: "center",
    backdropFilter: "blur(18px) saturate(1.3)",
    backgroundColor: `color-mix(in oklab, rgb(255 255 255 / 0.84), rgb(14 20 42 / 0.78) ${darkness})`,
    borderRadius: 24,
    boxShadow: shadow.lift,
    display: { default: "block", [media.tablet]: "flex" },
    gap: "1rem",
    marginInline: { default: null, [media.tablet]: "0.75rem" },
    marginTop: { default: null, [media.tablet]: "-2.5rem" },
    maxWidth: "27rem",
    padding: "clamp(1.25rem, 3vw, 1.75rem)",
    position: "relative",
    ...fade,
    transitionProperty: "background-color",
    width: { default: "100%", [media.tablet]: "auto" },
  },
  chapter: {
    alignItems: "center",
    display: { default: "flex", [media.tablet]: "block" },
    minHeight: { default: "160svh", [media.tablet]: 0 },
    paddingBlock: { default: "20svh", [media.tablet]: "1.5rem 2.5rem" },
    paddingInline: size.gutter,
  },
  chapters: {
    marginTop: { default: "-100svh", [media.tablet]: 0 },
    paddingTop: { default: null, [media.tablet]: "1rem" },
    position: "relative",
    zIndex: { default: 1, [media.tablet]: "auto" },
  },
  inline: {
    borderRadius: 20,
    display: { default: "none", [media.tablet]: "block" },
    height: "auto",
    width: "100%",
  },
  dock: {
    position: "absolute",
    right: { default: size.gutter, [media.tablet]: "0.75rem" },
    top: { default: "50%", [media.tablet]: "0.75rem" },
    translate: { default: "0 -50%", [media.tablet]: "0 0" },
    width: {
      default: "clamp(18rem, 30vw, 27rem)",
      [media.tablet]: "min(48vw, 15rem)",
    },
  },
  head: {
    alignItems: "center",
    display: "flex",
    gap: "0.75rem",
  },
  journey: {
    "--dusk": "round(var(--glow))",
    "--glow": glow,
    ...fade,
    backgroundColor: { default: null, [media.tablet]: color.paper },
    color: color.ink,
    transitionProperty: "background-color, color",
    position: "relative",
  },
  number: {
    alignItems: "center",
    backgroundColor: color.vermilion,
    borderRadius: "50%",
    color: "#fff",
    display: "flex",
    flexShrink: 0,
    fontFamily: font.display,
    fontSize: "0.9rem",
    fontWeight: 750,
    height: "2rem",
    justifyContent: "center",
    width: "2rem",
  },
  backdrop: {
    filter: "blur(40px) saturate(1.15) brightness(0.62)",
    objectFit: "cover",
    scale: 1.15,
  },
  backdropTall: {
    display: { default: "block", [portrait]: "none" },
  },
  backdropWide: {
    display: { default: "none", [portrait]: "block" },
  },
  copy: {
    flexGrow: 1,
    minWidth: 0,
  },
  photo: {
    objectFit: "contain",
    objectPosition: { default: "50% 50%", [portrait]: "50% 32%" },
  },
  photoTall: {
    objectFit: { default: "contain", [portrait]: "cover" },
  },
  photoWide: {
    objectFit: { default: "cover", [portrait]: "contain" },
  },
  slide: {
    display: { default: "block", [media.tablet]: "none" },
    inset: 0,
    opacity: 0,
    position: "absolute",
    transitionDuration: "900ms",
    transitionProperty: "opacity",
    transitionTimingFunction: ease.out,
  },
  slideShown: {
    opacity: 1,
  },
  place: {
    fontSize: {
      default: "clamp(1.75rem, 3.4vw, 2.5rem)",
      [media.tablet]: "1.5rem",
    },
    letterSpacing: "-0.035em",
    lineHeight: 1.05,
    marginTop: "0.85rem",
  },
  print: {
    backgroundColor: "#fff",
    boxShadow: "0 18px 40px -18px rgb(0 0 0 / 0.55)",
    flexShrink: 0,
    marginTop: { default: "1.25rem", [media.tablet]: 0 },
    padding: { default: 6, [media.tablet]: 4 },
    rotate: { default: "-3deg", [media.tablet]: "3deg" },
    width: { default: "min(62%, 15rem)", [media.tablet]: "26vw" },
  },
  printImage: {
    display: "block",
    height: "auto",
    width: "100%",
  },
  shade: {
    backgroundImage:
      "linear-gradient(90deg, rgb(8 10 20 / calc(0.35 + var(--glow) * 0.3)), transparent 60%)",
    display: { default: "block", [media.tablet]: "none" },
    inset: 0,
    position: "absolute",
  },
  stage: {
    backgroundColor: { default: "#0b0f1d", [media.tablet]: "transparent" },
    height: { default: "100svh", [media.tablet]: 0 },
    overflow: { default: "hidden", [media.tablet]: "visible" },
    position: "sticky",
    top: 0,
    zIndex: { default: null, [media.tablet]: 2 },
  },
  text: {
    ...fade,
    color: color.muted,
    transitionProperty: "color",
    fontSize: "1.0625rem",
    marginTop: "0.4rem",
  },
  when: {
    ...fade,
    transitionProperty: "color",
    color: `color-mix(in oklab, #a8301e, #ff8f78 ${darkness})`,
    fontSize: "0.8125rem",
    fontWeight: 650,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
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
          const tall = ratio <= 0.7;

          return (
            <div
              key={stop.id}
              {...stylex.props(styles.slide, i === shown && styles.slideShown)}
            >
              <Image
                alt=""
                fill
                sizes="25vw"
                src={src}
                {...stylex.props(
                  styles.backdrop,
                  wide && styles.backdropWide,
                  tall && styles.backdropTall
                )}
              />
              <Image
                alt=""
                fill
                placeholder="blur"
                quality={85}
                sizes={wide ? "100vw" : "(orientation: portrait) 100vw, 75vh"}
                src={src}
                {...stylex.props(
                  styles.photo,
                  wide && styles.photoWide,
                  tall && styles.photoTall
                )}
              />
            </div>
          );
        })}
        <span {...stylex.props(styles.shade)} />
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

          return (
            <li id={stop.id} key={stop.id} {...stylex.props(styles.chapter)}>
              <Image
                alt=""
                placeholder="blur"
                sizes="100vw"
                src={main.src}
                {...stylex.props(styles.inline)}
              />
              <article data-reveal {...stylex.props(styles.card)}>
                <div {...stylex.props(styles.copy)}>
                  <div {...stylex.props(styles.head)}>
                    <span aria-hidden="true" {...stylex.props(styles.number)}>
                      {i + 1}
                    </span>
                    <p {...stylex.props(styles.when)}>{stop.when}</p>
                  </div>
                  <h2 {...stylex.props(styles.place)}>{stop.place}</h2>
                  <p {...stylex.props(styles.text)}>{stop.text}</p>
                  <p {...stylex.props(shared.srOnly)}>{main.alt}</p>
                </div>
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
