import { Toggle } from "@base-ui/react/toggle";
import * as stylex from "@stylexjs/stylex";
import type { RefObject } from "react";

import { BackToGames } from "../../_components/back-to-games";
import { glass } from "../../_components/glass";
import { LanguageButton } from "../../_components/language-button";
import { ReportMenu } from "../../_components/report-menu";
import { Speaker } from "../../_components/speaker-mark";
import { font, ink, media, shade } from "../../_components/theme.stylex";
import type { Lang } from "../../_lib/i18n";
import { copy } from "../_lib/copy";
import { heightText, timeText, titleOf } from "../_lib/result";
import type { Result } from "../_lib/result";
import type { Save } from "../_lib/save";
import type { Phase } from "../_lib/session";

const GOLD = "#ffcf7a";

const drift = stylex.keyframes({
  "0%": { opacity: 0, transform: "translateY(10px)" },
  "100%": { opacity: 1, transform: "translateY(0)" },
});

const press = stylex.keyframes({
  "0%, 100%": { transform: "scale(1)" },
  "45%": { transform: "scale(0.8)" },
});

const styles = stylex.create({
  root: {
    color: ink.text,
    inset: 0,
    paddingBlock:
      "max(1rem, calc(env(safe-area-inset-top) + 0.6rem)) max(1rem, calc(env(safe-area-inset-bottom) + 0.6rem))",
    paddingInline:
      "max(1rem, calc(env(safe-area-inset-left) + 0.6rem)) max(1rem, calc(env(safe-area-inset-right) + 0.6rem))",
    pointerEvents: "none",
    position: "fixed",
    userSelect: "none",
    WebkitUserSelect: "none",
  },
  top: {
    alignItems: "flex-start",
    display: "flex",
    justifyContent: "space-between",
  },
  corner: {
    alignItems: "flex-end",
    display: "flex",
    flexDirection: "column",
    gap: "0.55rem",
  },
  button: {
    alignItems: "center",
    borderRadius: 999,
    color: ink.text,
    cursor: "pointer",
    display: "flex",
    height: "2.75rem",
    justifyContent: "center",
    outlineColor: GOLD,
    outlineOffset: 3,
    padding: 0,
    pointerEvents: "auto",
    transform: { default: null, ":active": "scale(0.92)" },
    transitionDuration: "160ms",
    transitionProperty: "transform",
    width: "2.75rem",
  },
  centre: {
    alignItems: "center",
    display: "flex",
    flexDirection: "column",
    insetInline: "4.5rem",
    position: "absolute",
    textAlign: "center",
    top: "max(1.1rem, calc(env(safe-area-inset-top) + 0.7rem))",
  },
  brand: {
    alignItems: "center",
    animationDuration: "700ms",
    animationName: { default: drift, [media.reduce]: "none" },
    display: "flex",
    flexDirection: "column",
    gap: "0.35rem",
  },
  reading: {
    color: GOLD,
    fontSize: "0.72rem",
    letterSpacing: "0.32em",
    textShadow: shade.small,
    whiteSpace: "nowrap",
  },
  title: {
    fontFamily: font.mincho,
    fontSize: "clamp(2rem, 9vw, 2.8rem)",
    fontWeight: 700,
    letterSpacing: "0.08em",
    lineHeight: 1.05,
    margin: 0,
    textShadow: shade.large,
    whiteSpace: "nowrap",
  },
  gauge: {
    alignItems: "center",
    animationDuration: "500ms",
    animationName: { default: drift, [media.reduce]: "none" },
    display: "flex",
    flexDirection: "column",
    gap: "0.2rem",
  },
  height: {
    fontFamily: font.mincho,
    fontSize: "clamp(2.6rem, 12vw, 4rem)",
    fontVariantNumeric: "tabular-nums",
    fontWeight: 700,
    lineHeight: 1,
    margin: 0,
    textShadow: shade.large,
    whiteSpace: "nowrap",
  },
  time: {
    color: ink.soft,
    fontSize: "0.9rem",
    fontVariantNumeric: "tabular-nums",
    fontWeight: 700,
    letterSpacing: "calc(0.08em * var(--track, 1))",
    margin: 0,
    textShadow: shade.small,
  },
  bottom: {
    alignItems: "center",
    bottom: "max(1.1rem, calc(env(safe-area-inset-bottom) + 0.7rem))",
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem",
    insetInline: "0.75rem",
    position: "absolute",
    textAlign: "center",
  },
  rule: {
    alignItems: "center",
    animationDuration: "900ms",
    animationName: { default: drift, [media.reduce]: "none" },
    animationTimingFunction: "cubic-bezier(0.23, 1, 0.32, 1)",
    display: "flex",
    flexDirection: "column",
    gap: "0.5rem",
    margin: 0,
    maxWidth: "24rem",
  },
  lead: {
    fontFamily: font.mincho,
    fontSize: "clamp(1.2rem, 5.4vw, 1.6rem)",
    fontWeight: 700,
    letterSpacing: "calc(0.08em * var(--track, 1))",
    textShadow: shade.large,
    textWrap: "balance",
    wordBreak: "keep-all",
  },
  body: {
    color: ink.soft,
    fontSize: "0.86rem",
    lineHeight: 1.7,
    textShadow: shade.small,
    textWrap: "balance",
    wordBreak: "keep-all",
  },
  start: {
    alignItems: "center",
    display: "flex",
    fontSize: "0.95rem",
    fontWeight: 700,
    gap: "0.7rem",
    letterSpacing: "calc(0.14em * var(--track, 1))",
    marginTop: "0.35rem",
    textShadow: shade.small,
  },
  dot: {
    animationDuration: "1.4s",
    animationIterationCount: "infinite",
    animationName: { default: press, [media.reduce]: "none" },
    animationTimingFunction: "cubic-bezier(0.45, 0, 0.55, 1)",
    backgroundColor: "rgb(255 255 255 / 0.85)",
    borderRadius: 999,
    boxShadow: `0 0 18px ${GOLD}`,
    height: "1.4rem",
    width: "1.4rem",
  },
  stats: {
    color: ink.soft,
    fontSize: "0.74rem",
    fontVariantNumeric: "tabular-nums",
    letterSpacing: "calc(0.1em * var(--track, 1))",
    margin: 0,
    textShadow: shade.small,
  },
  challenge: {
    animationDuration: "700ms",
    animationName: { default: drift, [media.reduce]: "none" },
    borderRadius: 18,
    display: "flex",
    flexDirection: "column",
    gap: "0.15rem",
    maxWidth: "19rem",
    paddingBlock: "0.6rem",
    paddingInline: "1.1rem",
    width: "100%",
  },
  label: {
    color: ink.soft,
    fontSize: "0.72rem",
    letterSpacing: "calc(0.14em * var(--track, 1))",
  },
  challengeTitle: {
    fontFamily: font.mincho,
    fontSize: "1.05rem",
    fontVariantNumeric: "tabular-nums",
    fontWeight: 700,
    margin: 0,
  },
  quit: {
    borderRadius: 999,
    color: ink.text,
    cursor: "pointer",
    fontSize: "0.85rem",
    fontWeight: 700,
    letterSpacing: "calc(0.1em * var(--track, 1))",
    minHeight: "2.75rem",
    outlineColor: GOLD,
    outlineOffset: 3,
    paddingInline: "1.2rem",
    pointerEvents: "auto",
    transform: { default: null, ":active": "scale(0.95)" },
    transitionDuration: "160ms",
    transitionProperty: "transform",
  },
});

interface HudProps {
  lang: Lang;
  phase: Phase;
  muted: boolean;
  challenge: Result | null;
  save: Save | null;
  height: RefObject<HTMLSpanElement | null>;
  time: RefObject<HTMLSpanElement | null>;
  onLang: () => void;
  onMute: (muted: boolean) => void;
  onQuit: () => void;
}

const Prompt = ({
  lang,
  challenge,
  save,
}: {
  lang: Lang;
  challenge: Result | null;
  save: Save | null;
}) => {
  const words = copy[lang];

  const stats =
    save === null || save.runs === 0
      ? null
      : [
          words.best(heightText(save.best)),
          ...(save.fastest === null
            ? []
            : [words.fastest(timeText(save.fastest))]),
        ].join(" · ");

  return (
    <>
      {challenge === null ? null : (
        <div {...stylex.props(glass.surface, styles.challenge)}>
          <span {...stylex.props(styles.label)}>
            {words.challenge.received}
          </span>
          <p {...stylex.props(styles.challengeTitle)}>
            {titleOf(challenge, lang)}
          </p>
          <span {...stylex.props(styles.label)}>
            {challenge.cleared
              ? words.challenge.faster
              : words.challenge.higher}
          </span>
        </div>
      )}
      <p {...stylex.props(styles.rule)}>
        <span {...stylex.props(styles.lead)}>{words.rule.lead}</span>
        <span {...stylex.props(styles.body)}>{words.rule.body}</span>
        <span {...stylex.props(styles.start)}>
          <span aria-hidden="true" {...stylex.props(styles.dot)} />
          {words.rule.start}
        </span>
      </p>
      {stats === null ? null : <p {...stylex.props(styles.stats)}>{stats}</p>}
    </>
  );
};

export const Hud = ({
  lang,
  phase,
  muted,
  challenge,
  save,
  height,
  time,
  onLang,
  onMute,
  onQuit,
}: HudProps) => {
  const words = copy[lang];
  const other: Lang = lang === "ja" ? "en" : "ja";
  const climbing = phase === "climbing";

  return (
    <div {...stylex.props(styles.root)}>
      <div {...stylex.props(styles.top)}>
        <BackToGames label={words.back} />
        <div {...stylex.props(styles.corner)}>
          <Toggle
            aria-label={words.mute}
            onPressedChange={onMute}
            pressed={muted}
            {...stylex.props(glass.surface, styles.button)}
          >
            <Speaker muted={muted} />
          </Toggle>
          {climbing ? null : (
            <LanguageButton
              lang={other}
              onClick={onLang}
              xstyle={styles.button}
            />
          )}
          <ReportMenu iconOnly lang={lang} xstyle={styles.button} />
        </div>
      </div>
      <div {...stylex.props(styles.centre)}>
        {phase === "ready" ? (
          <div {...stylex.props(styles.brand)}>
            <span lang="ja" {...stylex.props(styles.reading)}>
              {copy.ja.reading}
            </span>
            <h1 lang="ja" {...stylex.props(styles.title)}>
              {copy.ja.name}
            </h1>
          </div>
        ) : (
          <div {...stylex.props(styles.gauge)}>
            <p {...stylex.props(styles.height)}>
              <span ref={height}>{heightText(0)}</span>
            </p>
            <p {...stylex.props(styles.time)}>
              {`${words.meter.time} `}
              <span ref={time}>{timeText(0)}</span>
            </p>
          </div>
        )}
      </div>
      <div {...stylex.props(styles.bottom)}>
        {phase === "ready" ? (
          <Prompt challenge={challenge} lang={lang} save={save} />
        ) : null}
        {climbing ? (
          <button
            onClick={onQuit}
            type="button"
            {...stylex.props(glass.surface, styles.quit)}
          >
            {words.meter.quit}
          </button>
        ) : null}
      </div>
    </div>
  );
};
