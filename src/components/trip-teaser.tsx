"use client";

import * as stylex from "@stylexjs/stylex";
import Image from "next/image";

import tekapoStars from "@/assets/trip/tekapo-stars.jpg";
import { Arrow } from "@/components/icons";
import { Smooth } from "@/components/smooth";
import { TripMap } from "@/components/trip-map";
import { getTranslator } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n";
import { tripHref, tripStops } from "@/lib/trip";
import { useInView } from "@/lib/use-in-view";
import { shared } from "@/styles/shared";

import { ease, font, media } from "../styles/tokens.stylex";

const styles = stylex.create({
  arrow: {
    height: "0.5em",
    width: "0.5em",
  },
  call: {
    alignItems: "center",
    display: "flex",
    fontFamily: font.display,
    fontSize: "clamp(2rem, 4.5vw, 3.5rem)",
    fontWeight: 750,
    gap: "0.75rem",
    letterSpacing: "-0.04em",
    lineHeight: 1,
    marginTop: "0.75rem",
  },
  card: {
    height: "clamp(30rem, 52vw, 38rem)",
    overflow: "hidden",
  },
  copy: {
    bottom: "clamp(1.5rem, 4vw, 3rem)",
    left: "clamp(1.5rem, 4vw, 3rem)",
    maxWidth: "26rem",
    position: "absolute",
  },
  dock: {
    display: { default: "block", [media.tablet]: "none" },
    position: "absolute",
    right: "clamp(1.5rem, 3vw, 2.5rem)",
    top: "50%",
    translate: "0 -50%",
    width: "min(42%, 30rem)",
  },
  image: {
    objectFit: "cover",
    objectPosition: "50% 68%",
    scale: {
      default: 1,
      [stylex.when.ancestor(":hover")]: {
        default: null,
        [media.hover]: { default: null, [media.motion]: 1.04 },
      },
    },
    transitionDuration: "900ms",
    transitionProperty: "scale",
    transitionTimingFunction: ease.out,
  },
  link: {
    color: "#fff",
    display: "block",
    height: "100%",
    outlineOffset: -4,
    position: "relative",
    textDecoration: "none",
  },
  kicker: {
    color: "rgb(255 255 255 / 0.8)",
    fontSize: "0.8125rem",
    fontWeight: 650,
    letterSpacing: "0.14em",
    textTransform: "uppercase",
  },
  shade: {
    backgroundImage:
      "linear-gradient(90deg, rgb(6 9 22 / 0.7), rgb(6 9 22 / 0.15) 60%, transparent), linear-gradient(transparent 50%, rgb(6 9 22 / 0.55))",
    inset: 0,
    position: "absolute",
  },
});

export const TripTeaser = ({ locale }: { locale: Locale }) => {
  const t = getTranslator(locale);
  const stops = tripStops(t);
  const [ref, inView] = useInView<HTMLDivElement>();

  return (
    <div data-reveal ref={ref}>
      <Smooth radius={28}>
        <div {...stylex.props(styles.card)}>
          <a
            href={tripHref(locale)}
            {...stylex.props(styles.link, stylex.defaultMarker())}
          >
            <Image
              alt={t(
                "trip.photos.stars",
                "A small stone church under a sky full of stars"
              )}
              fill
              placeholder="blur"
              sizes="(max-width: 1240px) 100vw, 1180px"
              src={tekapoStars}
              {...stylex.props(styles.image)}
            />
            <span {...stylex.props(styles.shade)} />
            <div {...stylex.props(styles.dock)}>
              <TripMap
                drawn={inView ? stops.length - 1 : -1}
                locale={locale}
                stops={stops}
                sweep
              />
            </div>
            <div {...stylex.props(styles.copy)}>
              <p {...stylex.props(styles.kicker)}>
                {t("trip.teaser.kicker", "7 stops · November 2026")}
              </p>
              <p {...stylex.props(styles.call, shared.pressable)}>
                {t("trip.teaser.call", "Take the trip")}{" "}
                <Arrow xstyle={styles.arrow} />
              </p>
            </div>
          </a>
        </div>
      </Smooth>
    </div>
  );
};
