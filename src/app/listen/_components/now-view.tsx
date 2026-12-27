import * as stylex from "@stylexjs/stylex";
import Image from "next/image";

import { ago } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { getNowPlaying } from "@/lib/now-playing";
import type { Track } from "@/lib/now-playing";

import { listenTranslator } from "../translate";
import { Bars, RequestButton } from "./listen-app";
import { ease, font, media, tone } from "./listen.stylex";
import { look } from "./look";

const styles = stylex.create({
  route: {
    display: "flex",
    justifyContent: "center",
  },
  routePill: {
    alignItems: "center",
    borderRadius: 999,
    display: "inline-flex",
    fontSize: "0.8125rem",
    fontWeight: 600,
    gap: "0.55rem",
    letterSpacing: "0.005em",
    padding: "0.5rem 0.95rem 0.5rem 0.8rem",
    whiteSpace: "nowrap",
  },
  now: {
    alignItems: "center",
    display: "grid",
    gap: { default: "clamp(2rem, 6vw, 5.5rem)", [media.narrow]: "1.5rem" },
    gridTemplateColumns: {
      default: "minmax(0, 1fr) minmax(0, 24rem)",
      [media.narrow]: "minmax(0, 1fr)",
    },
    marginInline: "auto",
    marginTop: {
      default: "clamp(1.5rem, 6vh, 4rem)",
      [media.narrow]: "1.25rem",
    },
    width: "min(100% - 2.5rem, 72rem)",
  },
  art: {
    aspectRatio: "1",
    backgroundColor: tone.fill,
    borderRadius: 14,
    boxShadow:
      "0 1px 2px rgb(0 0 0 / 0.2), 0 30px 60px -12px rgb(0 0 0 / 0.55), 0 18px 36px -18px rgb(0 0 0 / 0.5)",
    height: "auto",
    justifySelf: "center",
    objectFit: "cover",
    transitionDuration: "600ms",
    transitionProperty: "scale",
    transitionTimingFunction: ease.spring,
    width: { default: "min(32rem, 100%)", [media.narrow]: "100%" },
  },
  resting: {
    scale: 0.86,
  },
  meta: {
    alignItems: "center",
    display: "grid",
    gap: "1rem",
    gridTemplateColumns: "minmax(0, 1fr) auto",
  },
  track: {
    fontFamily: font.display,
    fontSize: "clamp(1.625rem, 2.6vw, 2.25rem)",
    fontWeight: 700,
    letterSpacing: "-0.024em",
    lineHeight: 1.15,
    overflowWrap: "anywhere",
  },
  artist: {
    color: tone.secondary,
    fontSize: "clamp(1.0625rem, 1.6vw, 1.3rem)",
    fontWeight: 500,
    letterSpacing: "-0.012em",
    marginTop: "0.15rem",
    overflowWrap: "anywhere",
  },
  more: {
    alignItems: "center",
    backgroundColor: {
      default: tone.fill,
      [media.hover]: { default: tone.fill, ":hover": tone.fillStrong },
    },
    borderRadius: "50%",
    display: "grid",
    flexShrink: 0,
    height: "2.25rem",
    justifyItems: "center",
    transitionDuration: "150ms",
    transitionProperty: "background-color",
    width: "2.25rem",
  },
  quiet: {
    color: tone.secondary,
    fontSize: "1.0625rem",
    lineHeight: 1.45,
  },
});

const SHOWN = 6;

const clock = () => Date.now();

export const loadNow = async () => {
  const plays = await getNowPlaying();

  return { now: clock(), plays, tracks: plays.slice(0, SHOWN) };
};

export const NowView = ({
  earlier,
  locale,
  now,
  owner,
  track,
}: {
  earlier: Track[];
  locale: Locale;
  now: number;
  owner: boolean;
  track: Track | undefined;
}) => {
  const t = listenTranslator(locale);
  let status = t("listen.stage.unknown", "Can't see the player right now");

  if (track?.playing === true) {
    status = t("listen.stage.playing", "Playing on Shintaro's phone");
  } else if (track !== undefined && track.playedAt !== null) {
    status = t("listen.stage.played", "Last played {when}").replace(
      "{when}",
      ago(track.playedAt, now, locale)
    );
  }

  return (
    <>
      <div {...stylex.props(styles.route)}>
        <p {...stylex.props(look.glass, styles.routePill)}>
          {track?.playing === true && <Bars moving />}
          {status}
        </p>
      </div>
      <div {...stylex.props(styles.now)}>
        {track === undefined || track.art === null ? (
          <span
            aria-hidden="true"
            {...stylex.props(
              styles.art,
              track?.playing !== true && styles.resting
            )}
          />
        ) : (
          <Image
            alt={t("listen.stage.cover", "Cover of {album}").replace(
              "{album}",
              track.album || track.name
            )}
            height={300}
            preload
            src={track.art}
            unoptimized
            width={300}
            {...stylex.props(styles.art, !track.playing && styles.resting)}
          />
        )}
        <div>
          {track === undefined ? (
            <p {...stylex.props(styles.quiet)}>
              {t(
                "listen.stage.quiet",
                "Requests still reach Shintaro, so send one anyway."
              )}
            </p>
          ) : (
            <div {...stylex.props(styles.meta)}>
              <div>
                <h1 {...stylex.props(styles.track)}>{track.name}</h1>
                <p {...stylex.props(styles.artist)}>{track.artist}</p>
              </div>
              <a
                aria-label={t("listen.stage.open", "Open the song")}
                href={track.url}
                rel="noreferrer"
                target="_blank"
                {...stylex.props(styles.more)}
              >
                <svg
                  aria-hidden="true"
                  height="18"
                  viewBox="0 0 24 24"
                  width="18"
                >
                  <circle cx="5" cy="12" fill="currentColor" r="2" />
                  <circle cx="12" cy="12" fill="currentColor" r="2" />
                  <circle cx="19" cy="12" fill="currentColor" r="2" />
                </svg>
              </a>
            </div>
          )}
          {!owner && (
            <RequestButton
              label={t("listen.stage.request", "Request a song")}
            />
          )}
          {earlier.length > 0 && (
            <>
              <div {...stylex.props(look.sectionTitle)}>
                <h2 {...stylex.props(look.sectionHeading)}>
                  {t("listen.recent", "Earlier")}
                </h2>
              </div>
              <ol {...stylex.props(look.glass, look.list)}>
                {earlier.map((item, i) => (
                  <li key={`${item.url}-${item.playedAt}`}>
                    <a
                      href={item.url}
                      rel="noreferrer"
                      target="_blank"
                      {...stylex.props(look.row, i > 0 && look.divided)}
                    >
                      {item.art === null ? (
                        <span {...stylex.props(look.thumb)} />
                      ) : (
                        <Image
                          alt=""
                          height={64}
                          src={item.art}
                          unoptimized
                          width={64}
                          {...stylex.props(look.thumb)}
                        />
                      )}
                      <span>
                        <span {...stylex.props(look.title)}>{item.name}</span>
                        <span {...stylex.props(look.subtitle)}>
                          {item.artist}
                        </span>
                      </span>
                      {item.playedAt !== null && (
                        <time {...stylex.props(look.time)}>
                          {ago(item.playedAt, now, locale)}
                        </time>
                      )}
                    </a>
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>
      </div>
    </>
  );
};
