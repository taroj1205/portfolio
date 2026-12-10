import * as stylex from "@stylexjs/stylex";
import { useEffect, useRef } from "react";

import { glass } from "../../_components/glass";
import { ShareButton } from "../../_components/share-button";
import { SheetLinks } from "../../_components/sheet-links";
import { font, ink, media } from "../../_components/theme.stylex";
import type { Lang } from "../../_lib/i18n";
import { copy } from "../_lib/copy";
import {
  beats,
  heightText,
  nextOf,
  shareOf,
  stageOf,
  timeText,
} from "../_lib/result";
import type { Result } from "../_lib/result";
import type { Save } from "../_lib/save";
import type { Ending } from "../_lib/session";

const GOLD = "#ffcf7a";

const rise = stylex.keyframes({
  "0%": { opacity: 0, transform: "translateY(28px) scale(0.98)" },
  "100%": { opacity: 1, transform: "translateY(0) scale(1)" },
});

const styles = stylex.create({
  sheet: {
    animationDuration: "650ms",
    animationName: { default: rise, [media.reduce]: "none" },
    animationTimingFunction: "cubic-bezier(0.32, 0.72, 0, 1)",
    borderRadius: 26,
    bottom: "max(1rem, calc(env(safe-area-inset-bottom) + 0.5rem))",
    boxShadow: "0 24px 60px rgb(0 0 0 / 0.35)",
    color: ink.text,
    display: "flex",
    flexDirection: "column",
    gap: "0.8rem",
    insetInline: "1rem",
    marginInline: "auto",
    maxHeight: "min(70svh, 40rem)",
    maxWidth: "26rem",
    outline: "none",
    overflowY: "auto",
    overscrollBehavior: "contain",
    padding: "1.15rem 1.25rem",
    position: "fixed",
  },
  badges: {
    display: "flex",
    flexWrap: "wrap",
    gap: "0.35rem",
  },
  badge: {
    backgroundImage: `linear-gradient(180deg, #fff1b8, ${GOLD} 50%, #d9962a)`,
    borderRadius: 999,
    color: "#2a1d05",
    fontSize: "0.68rem",
    fontWeight: 800,
    letterSpacing: "calc(0.1em * var(--track, 1))",
    paddingBlock: "0.2rem",
    paddingInline: "0.6rem",
  },
  head: {
    alignItems: "flex-end",
    display: "flex",
    gap: "1rem",
    justifyContent: "space-between",
  },
  titles: {
    display: "flex",
    flexDirection: "column",
    gap: "0.3rem",
    minWidth: 0,
  },
  stage: {
    fontFamily: font.mincho,
    fontSize: "1.55rem",
    fontWeight: 700,
    letterSpacing: "calc(0.12em * var(--track, 1))",
    margin: 0,
  },
  score: {
    flexShrink: 0,
    fontFamily: font.mincho,
    fontSize: "1.9rem",
    fontVariantNumeric: "tabular-nums",
    fontWeight: 700,
    lineHeight: 1,
    margin: 0,
  },
  scoreClear: {
    color: GOLD,
  },
  notes: {
    borderColor: "rgb(255 255 255 / 0.12)",
    borderStyle: "solid",
    borderWidth: "1px 0 0",
    display: "flex",
    flexDirection: "column",
    gap: "0.35rem",
    listStyle: "none",
    margin: 0,
    paddingBlock: "0.7rem 0",
    paddingInline: 0,
  },
  note: {
    color: ink.soft,
    fontSize: "0.85rem",
    fontVariantNumeric: "tabular-nums",
    lineHeight: 1.5,
  },
  strong: {
    color: GOLD,
    fontWeight: 700,
  },
  action: {
    alignItems: "center",
    borderRadius: 999,
    color: ink.text,
    cursor: "pointer",
    display: "flex",
    flexShrink: 0,
    fontFamily: font.mincho,
    fontSize: "1.05rem",
    fontWeight: 700,
    gap: "0.5rem",
    justifyContent: "center",
    letterSpacing: "calc(0.12em * var(--track, 1))",
    minHeight: "3.1rem",
    outlineColor: GOLD,
    outlineOffset: 3,
    transform: { default: null, ":active": "scale(0.97)" },
    transitionDuration: "160ms",
    transitionProperty: "transform",
    whiteSpace: "nowrap",
  },
  primary: {
    backgroundImage: "linear-gradient(180deg, #fff6ea, #ffcf7a 55%, #ec8a3c)",
    borderWidth: 0,
    boxShadow: "0 10px 30px rgb(236 138 60 / 0.3)",
    color: "#3a1d08",
  },
  share: {
    backgroundColor: "rgb(255 255 255 / 0.08)",
    borderColor: "rgb(255 255 255 / 0.2)",
    borderStyle: "solid",
    borderWidth: 1,
  },
  row: {
    display: "grid",
    gap: "0.6rem",
    gridTemplateColumns: "1fr 1fr",
  },
});

const versus = (result: Result, challenge: Result, lang: Lang) => {
  const words = copy[lang].result;
  const order = beats(result, challenge);

  if (order > 0) {
    return { strong: true, text: words.won };
  }

  if (order < 0) {
    return { strong: false, text: words.lost };
  }

  return { strong: true, text: words.tied };
};

const nextText = (result: Result, lang: Lang) => {
  const next = nextOf(result.tenths, result.cleared);

  return next === null
    ? copy[lang].result.cleared
    : copy[lang].result.more(next.stage.name[lang], heightText(next.more));
};

interface ResultSheetProps {
  lang: Lang;
  ending: Ending;
  save: Save;
  challenge: Result | null;
  onAgain: () => void;
}

export const ResultSheet = ({
  lang,
  ending,
  save,
  challenge,
  onAgain,
}: ResultSheetProps) => {
  const { result, record, faster, longest } = ending;
  const words = copy[lang];
  const stage = stageOf(result.tenths, result.cleared);
  const against = challenge === null ? null : versus(result, challenge, lang);
  const again = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      again.current?.focus({ preventScroll: true });
    }
  }, []);

  const badges = [
    ...(result.cleared ? [words.result.cleared] : []),
    ...(faster ? [words.result.faster] : []),
    ...(record ? [words.result.record] : []),
  ];

  return (
    <section
      aria-labelledby="shakutori-result"
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) {
          again.current?.focus({ preventScroll: true });
        }
      }}
      {...stylex.props(glass.surface, styles.sheet)}
    >
      {badges.length === 0 ? null : (
        <div {...stylex.props(styles.badges)}>
          {badges.map((badge) => (
            <span key={badge} {...stylex.props(styles.badge)}>
              {badge}
            </span>
          ))}
        </div>
      )}
      <div {...stylex.props(styles.head)}>
        <div {...stylex.props(styles.titles)}>
          <h2 id="shakutori-result" {...stylex.props(styles.stage)}>
            {stage.name[lang]}
          </h2>
        </div>
        <p {...stylex.props(styles.score, result.cleared && styles.scoreClear)}>
          {result.cleared ? timeText(result.time) : heightText(result.tenths)}
        </p>
      </div>
      <ul {...stylex.props(styles.notes)}>
        {result.cleared ? null : (
          <li {...stylex.props(styles.note)}>{nextText(result, lang)}</li>
        )}
        <li {...stylex.props(styles.note)}>
          {words.result.falls(result.falls)}
        </li>
        {longest === 0 ? null : (
          <li {...stylex.props(styles.note)}>
            {words.result.longest(heightText(longest))}
          </li>
        )}
        {against === null ? null : (
          <li {...stylex.props(styles.note, against.strong && styles.strong)}>
            {against.text}
          </li>
        )}
        {result.cleared || save.best === result.tenths ? null : (
          <li {...stylex.props(styles.note)}>
            {words.best(heightText(save.best))}
          </li>
        )}
        {!result.cleared ||
        save.fastest === null ||
        save.fastest === result.time ? null : (
          <li {...stylex.props(styles.note)}>
            {words.fastest(timeText(save.fastest))}
          </li>
        )}
      </ul>
      <div {...stylex.props(styles.row)}>
        <button
          onClick={onAgain}
          ref={again}
          type="button"
          {...stylex.props(styles.action, styles.primary)}
        >
          {words.result.again}
        </button>
        <ShareButton
          fileName="shakutori.png"
          labels={words.result}
          share={shareOf(result, window.location.origin, lang)}
          {...stylex.props(styles.action, styles.share)}
        />
      </div>
      <SheetLinks labels={words.result} lang={lang} />
    </section>
  );
};
