import * as stylex from "@stylexjs/stylex";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";

import waiheke from "@/assets/photos/waiheke-wine.jpg";
import pukakiBench from "@/assets/trip/pukaki-bench.jpg";
import { Arrow } from "@/components/icons";
import { TripJourney } from "@/components/trip-journey";
import { getTranslator, intlLocale, isLocale } from "@/lib/i18n";
import { tripHref } from "@/lib/trip";
import { shared } from "@/styles/shared";

import {
  color,
  ease,
  font,
  media,
  shadow,
  size,
} from "../../../styles/tokens.stylex";

const drift = stylex.keyframes({
  from: { scale: 1.12 },
});

const bob = stylex.keyframes({
  "0%, 100%": { translate: "-50% 0" },
  "50%": { translate: "-50% 0.4rem" },
});

const styles = stylex.create({
  cue: {
    alignItems: "center",
    animationDelay: "1.4s",
    animationDuration: "1.8s",
    animationIterationCount: "infinite",
    animationName: { default: null, [media.motion]: bob },
    animationTimingFunction: "ease-in-out",
    bottom: { default: "2rem", [media.tablet]: "7rem" },
    color: "rgb(255 255 255 / 0.85)",
    display: "flex",
    flexDirection: "column",
    fontSize: "0.8125rem",
    fontWeight: 650,
    gap: "0.35rem",
    left: "50%",
    letterSpacing: "0.12em",
    position: "absolute",
    textTransform: "uppercase",
    translate: "-50% 0",
  },
  cueLine: {
    backgroundColor: "rgb(255 255 255 / 0.7)",
    height: "2rem",
    width: 1,
  },
  hero: {
    color: "#fff",
    height: "100svh",
    overflow: "hidden",
    position: "relative",
  },
  heroImage: {
    animationDuration: "2.4s",
    animationName: { default: null, [media.motion]: drift },
    animationTimingFunction: ease.out,
    objectFit: "cover",
    objectPosition: "60% 40%",
  },
  heroShade: {
    backgroundImage:
      "linear-gradient(rgb(8 10 20 / 0.35), transparent 30%, transparent 45%, rgb(8 10 20 / 0.7))",
    inset: 0,
    position: "absolute",
  },
  heroText: {
    bottom: { default: "clamp(5rem, 14vh, 9rem)", [media.tablet]: "12.5rem" },
    left: 0,
    position: "absolute",
    right: 0,
  },
  kicker: {
    fontSize: "0.875rem",
    fontWeight: 650,
    letterSpacing: "0.14em",
    textTransform: "uppercase",
  },
  link: {
    alignItems: "center",
    backgroundColor: color.ink,
    borderRadius: 999,
    color: "#fff",
    display: "inline-flex",
    fontWeight: 650,
    gap: "0.5rem",
    paddingBlock: "0.8rem",
    paddingInline: "1.35rem",
    textDecoration: "none",
  },
  linkQuiet: {
    backgroundColor: "transparent",
    borderColor: color.line,
    borderStyle: "solid",
    borderWidth: 1,
    color: color.ink,
  },
  links: {
    display: "flex",
    flexWrap: "wrap",
    gap: "0.75rem",
    marginTop: "2rem",
  },
  outro: {
    alignItems: "center",
    columnGap: "clamp(2rem, 6vw, 5rem)",
    display: "grid",
    gridTemplateColumns: {
      default: "minmax(0, 0.8fr) 1fr",
      [media.tablet]: "1fr",
    },
    paddingBlock: "clamp(6rem, 14vw, 10rem)",
    rowGap: "3rem",
  },
  outroText: {
    color: color.muted,
    fontSize: "clamp(1.125rem, 1.6vw, 1.3rem)",
    marginTop: "1rem",
    maxWidth: "30rem",
  },
  print: {
    backgroundColor: "#fff",
    boxShadow: shadow.lift,
    justifySelf: "center",
    maxWidth: "22rem",
    padding: 10,
    rotate: "-3deg",
    width: "100%",
  },
  printImage: {
    display: "block",
    height: "auto",
    width: "100%",
  },
  route: {
    color: "rgb(255 255 255 / 0.85)",
    fontSize: "clamp(1rem, 1.6vw, 1.25rem)",
    marginTop: "1rem",
    maxWidth: "40rem",
  },
  title: {
    fontFamily: font.display,
    fontSize: "clamp(4rem, 13vw, 11rem)",
    fontWeight: 750,
    letterSpacing: "-0.05em",
    lineHeight: 0.9,
    marginTop: "0.5rem",
  },
  wrap: {
    marginInline: "auto",
    width: `min(${size.wrap}, 100% - 2 * ${size.gutter})`,
  },
});

export const generateMetadata = async ({
  params,
}: PageProps<"/[lang]/down-south">): Promise<Metadata> => {
  const { lang } = await params;

  if (!isLocale(lang)) {
    notFound();
  }

  const t = getTranslator(lang);
  const title = `${t("trip.title", "Down south")} · Shintaro Jokagi`;

  const description = t(
    "trip.intro",
    "A loop around the South Island in November: Christchurch, Oamaru, Aoraki, Tekapo under the stars at midnight, and Queenstown."
  );

  return {
    alternates: {
      languages: {
        en: tripHref("en"),
        ja: tripHref("ja"),
        "x-default": tripHref("en"),
      },
    },
    description,
    openGraph: {
      description,
      locale: intlLocale(lang).replace("-", "_"),
      siteName: "Shintaro Jokagi",
      title,
      type: "article",
    },
    title,
    twitter: { card: "summary_large_image", description, title },
  };
};

const DownSouth = async ({ params }: PageProps<"/[lang]/down-south">) => {
  const { lang } = await params;

  if (!isLocale(lang)) {
    notFound();
  }

  const t = getTranslator(lang);
  const home = lang === "ja" ? "/ja" : "/";

  return (
    <>
      <section {...stylex.props(styles.hero)}>
        <Image
          alt={t(
            "trip.photos.bench",
            "Me sitting on a bench, looking at Aoraki across Lake Pukaki"
          )}
          fill
          placeholder="blur"
          preload
          quality={85}
          sizes="100vw"
          src={pukakiBench}
          {...stylex.props(styles.heroImage)}
        />
        <span {...stylex.props(styles.heroShade)} />
        <div {...stylex.props(styles.heroText)}>
          <div {...stylex.props(styles.wrap)}>
            <p {...stylex.props(styles.kicker, shared.enter("200ms"))}>
              {t("trip.page.kicker", "South Island · November 2026")}
            </p>
            <h1 {...stylex.props(styles.title, shared.enter("320ms"))}>
              {t("trip.title", "Down south")}
            </h1>
            <p {...stylex.props(styles.route, shared.enter("460ms"))}>
              {t(
                "trip.intro",
                "A loop around the South Island in November: Christchurch, Oamaru, Aoraki, Tekapo under the stars at midnight, and Queenstown."
              )}
            </p>
          </div>
        </div>
        <span aria-hidden="true" {...stylex.props(styles.cue)}>
          {t("trip.page.cue", "Scroll")}
          <span {...stylex.props(styles.cueLine)} />
        </span>
      </section>

      <TripJourney locale={lang} />

      <section {...stylex.props(styles.wrap, styles.outro)}>
        <figure data-reveal {...stylex.props(styles.print)}>
          <Image
            alt={t(
              "photos.captions.waiheke",
              "A glass of red at Mudbrick on Waiheke Island"
            )}
            placeholder="blur"
            sizes="(max-width: 800px) 80vw, 22rem"
            src={waiheke}
            {...stylex.props(styles.printImage)}
          />
        </figure>
        <div data-reveal>
          <h2 {...stylex.props(shared.title)}>
            {t("trip.page.outroTitle", "Then, closer to home")}
          </h2>
          <p {...stylex.props(styles.outroText)}>
            {t(
              "trip.page.outroText",
              "A couple of weeks later, a glass of red at Mudbrick on Waiheke Island, back in Auckland."
            )}
          </p>
          <p {...stylex.props(styles.links)}>
            <a href={home} {...stylex.props(shared.pressable, styles.link)}>
              {t("trip.page.home", "Back to the homepage")}
            </a>
            <a
              href={`${home}#photos`}
              {...stylex.props(
                shared.pressable,
                styles.link,
                styles.linkQuiet,
                stylex.defaultMarker()
              )}
            >
              {t("trip.page.photos", "More photos")} <Arrow />
            </a>
          </p>
        </div>
      </section>
    </>
  );
};

export default DownSouth;
