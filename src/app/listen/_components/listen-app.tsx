"use client";

import * as stylex from "@stylexjs/stylex";
import Image from "next/image";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Dispatch, ReactNode, SetStateAction } from "react";

import { ease, media, tone } from "./listen.stylex";
import { look } from "./look";

interface Toast {
  text: string;
  undo?: { label: string; run: () => void };
}

interface Listen {
  active: number;
  setPending: Dispatch<SetStateAction<number>>;
  show: (tab: number) => void;
  toast: (next: Toast) => void;
}

const ListenContext = createContext<Listen | null>(null);

export const useListen = () => {
  const value = use(ListenContext);

  if (value === null) {
    throw new Error("useListen needs ListenApp");
  }

  return value;
};

const drift = stylex.keyframes({ to: { rotate: "360deg" } });
const driftBack = stylex.keyframes({ to: { rotate: "-360deg" } });
const bounce = stylex.keyframes({ "50%": { scale: "1 0.3" } });

const enter = stylex.keyframes({
  from: { filter: "blur(6px)", opacity: 0, scale: 0.985 },
});

const fade = stylex.keyframes({ from: { opacity: 0 } });

const styles = stylex.create({
  backdrop: {
    backgroundColor: "#2a1650",
    inset: 0,
    overflow: "hidden",
    position: "fixed",
    zIndex: -1,
    "::after": {
      backgroundImage:
        "linear-gradient(rgb(0 0 0 / 0.18), rgb(0 0 0 / 0.34) 60%, rgb(0 0 0 / 0.5))",
      content: '""',
      inset: 0,
      position: "absolute",
    },
  },
  blobs: {
    filter: "blur(70px) saturate(1.7) brightness(0.72) contrast(1.05)",
    inset: "-40%",
    position: "absolute",
  },
  blob: (duration: string, reverse: boolean) => ({
    animationDuration: duration,
    animationIterationCount: "infinite",
    animationName: {
      default: null,
      [media.motion]: reverse ? driftBack : drift,
    },
    animationTimingFunction: "linear",
    borderRadius: "50%",
    height: "70%",
    objectFit: "cover",
    position: "absolute",
    width: "70%",
  }),
  blobA: { left: 0, top: 0 },
  blobB: { right: 0, top: "10%" },
  blobC: { bottom: 0, height: "80%", left: "15%", width: "80%" },
  view: {
    minHeight: "100svh",
    paddingBottom: "calc(6.5rem + env(safe-area-inset-bottom))",
    paddingTop: "max(0.75rem, env(safe-area-inset-top))",
  },
  withMini: {
    paddingBottom: "calc(11rem + env(safe-area-inset-bottom))",
  },
  entering: {
    animationDuration: { default: "200ms", [media.motion]: "500ms" },
    animationFillMode: "both",
    animationName: { default: fade, [media.motion]: enter },
    animationTimingFunction: ease.spring,
  },
  bar: {
    borderRadius: 999,
    bottom: "max(0.75rem, env(safe-area-inset-bottom))",
    display: "grid",
    gap: "0.25rem",
    gridAutoColumns: "1fr",
    gridAutoFlow: "column",
    left: "50%",
    padding: "0.3rem",
    position: "fixed",
    translate: "-50% 0",
    width: "min(100% - 2rem, 22rem)",
    zIndex: 20,
  },
  highlight: {
    backgroundColor: tone.fillStrong,
    borderRadius: 999,
    bottom: "0.3rem",
    left: "0.3rem",
    position: "absolute",
    top: "0.3rem",
    transitionDuration: "450ms",
    transitionProperty: "translate",
    transitionTimingFunction: ease.spring,
    width: "calc((100% - 0.85rem) / 2)",
  },
  highlightRight: {
    translate: "calc(100% + 0.25rem) 0",
  },
  tab: {
    backgroundColor: "transparent",
    borderRadius: 999,
    borderWidth: 0,
    color: { default: tone.secondary, ":is([aria-selected=true])": tone.label },
    cursor: "pointer",
    display: "grid",
    fontSize: "0.6875rem",
    fontWeight: 600,
    gap: "0.1rem",
    justifyItems: "center",
    letterSpacing: "0.01em",
    padding: "0.45rem 0.75rem 0.4rem",
    position: "relative",
    transitionDuration: "200ms",
    transitionProperty: "color",
    zIndex: 1,
  },
  badge: {
    alignItems: "center",
    backgroundColor: "#ff375f",
    borderRadius: 999,
    color: "#fff",
    display: "grid",
    fontSize: "0.6875rem",
    fontWeight: 700,
    height: "1.15rem",
    justifyItems: "center",
    minWidth: "1.15rem",
    paddingInline: "0.3rem",
    position: "absolute",
    right: "calc(50% - 1.4rem)",
    top: "0.15rem",
  },
  mini: {
    alignItems: "center",
    borderRadius: 18,
    borderWidth: 0,
    bottom: "calc(5.25rem + env(safe-area-inset-bottom))",
    color: "inherit",
    cursor: "pointer",
    display: "grid",
    gap: "0.75rem",
    gridTemplateColumns: "2.5rem minmax(0, 1fr) auto",
    left: "50%",
    padding: "0.45rem 0.75rem 0.45rem 0.45rem",
    position: "fixed",
    textAlign: "left",
    translate: "-50% 0",
    width: "min(100% - 1.5rem, 30rem)",
    zIndex: 15,
  },
  miniArt: {
    backgroundColor: tone.fill,
    borderRadius: 8,
    height: "2.5rem",
    objectFit: "cover",
    width: "2.5rem",
  },
  bars: {
    alignItems: "flex-end",
    display: "inline-flex",
    gap: 2,
    height: 12,
  },
  barLine: (rest: number, delay: string) => ({
    animationDelay: delay,
    animationDuration: "1.1s",
    animationIterationCount: "infinite",
    animationTimingFunction: "ease-in-out",
    backgroundColor: "currentColor",
    borderRadius: 2,
    height: "100%",
    scale: `1 ${rest}`,
    transformOrigin: "bottom",
    width: 3,
  }),
  barMoving: {
    animationName: { default: null, [media.motion]: bounce },
  },
  toast: {
    alignItems: "center",
    borderRadius: 999,
    bottom: "calc(5.4rem + env(safe-area-inset-bottom))",
    display: "inline-flex",
    fontSize: "0.9375rem",
    fontWeight: 600,
    gap: "0.55rem",
    left: "50%",
    opacity: 0,
    padding: "0.6rem 0.7rem",
    pointerEvents: "none",
    position: "fixed",
    scale: 0.92,
    transitionDuration: "250ms, 450ms, 450ms",
    transitionProperty: "opacity, scale, translate",
    transitionTimingFunction:
      "ease, cubic-bezier(0.32, 0.72, 0, 1), cubic-bezier(0.32, 0.72, 0, 1)",
    translate: "-50% 0",
    whiteSpace: "nowrap",
    zIndex: 30,
  },
  toastAboveMini: {
    bottom: "calc(10.4rem + env(safe-area-inset-bottom))",
  },
  toastShown: {
    opacity: 1,
    pointerEvents: "auto",
    scale: 1,
    translate: "-50% -0.25rem",
  },
  check: {
    "--color-mark-ink": "#fff",
    color: tone.green,
    flexShrink: 0,
  },
  undo: {
    backgroundColor: {
      default: tone.fillStrong,
      [media.hover]: {
        default: tone.fillStrong,
        ":hover": "rgb(255 255 255 / 0.32)",
      },
    },
    borderRadius: 999,
    borderWidth: 0,
    color: "#fff",
    cursor: "pointer",
    fontWeight: 700,
    paddingBlock: "0.2rem",
    paddingInline: "0.65rem",
  },
});

const cta = stylex.create({
  button: {
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 999,
    borderWidth: 0,
    boxShadow: "0 10px 30px -10px rgb(0 0 0 / 0.5)",
    color: tone.ink,
    cursor: "pointer",
    display: "flex",
    fontSize: "1.0625rem",
    fontWeight: 650,
    gap: "0.5rem",
    height: "3.25rem",
    justifyContent: "center",
    letterSpacing: "-0.01em",
    marginTop: "1.5rem",
    transform: { default: null, ":active": "scale(0.97)" },
    transitionDuration: "120ms",
    transitionProperty: "transform",
    width: "100%",
  },
});

export const RequestButton = ({ label }: { label: string }) => {
  const { show } = useListen();

  return (
    <button
      onClick={() => {
        show(1);
      }}
      type="button"
      {...stylex.props(cta.button)}
    >
      <svg
        aria-hidden="true"
        fill="none"
        height="18"
        viewBox="0 0 24 24"
        width="18"
      >
        <path
          d="M12 5v14M5 12h14"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="2.6"
        />
      </svg>
      {label}
    </button>
  );
};

const RESTING = [0.55, 1, 0.7, 0.4];

export const Bars = ({ moving }: { moving: boolean }) => (
  <span aria-hidden="true" {...stylex.props(styles.bars)}>
    {RESTING.map((rest, i) => (
      <span
        key={rest}
        {...stylex.props(
          styles.barLine(rest, `${[0, -0.4, -0.75, -0.2][i]}s`),
          moving && styles.barMoving
        )}
      />
    ))}
  </span>
);

const Check = () => (
  <svg
    aria-hidden="true"
    height="20"
    viewBox="0 0 24 24"
    width="20"
    {...stylex.props(styles.check)}
  >
    <circle cx="12" cy="12" fill="currentColor" r="11" />
    <path
      d="M7 12.4l3.2 3.1L17 8.8"
      fill="none"
      stroke="var(--color-mark-ink)"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2.4"
    />
  </svg>
);

export const ListenApp = ({
  art,
  badge,
  initial,
  mini,
  nowView,
  playing,
  second,
  tabs,
}: {
  art: string | null;
  badge: number;
  initial: number;
  mini: { artist: string; label: string; name: string } | null;
  nowView: ReactNode;
  playing: boolean;
  second: ReactNode;
  tabs: { label: string; now: string; second: string };
}) => {
  const [active, setActive] = useState(initial);
  const [entered, setEntered] = useState(false);
  const [current, setCurrent] = useState<Toast | null>(null);
  const [pending, setPending] = useState(0);
  const [shown, setShown] = useState(false);
  const timer = useRef(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const show = useCallback((tab: number) => {
    setActive(tab);
    setEntered(true);
    scrollTo({ top: 0 });
  }, []);

  const toast = useCallback((next: Toast) => {
    setCurrent(next);
    setShown(true);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(
      () => {
        setShown(false);
        setCurrent((shownToast) => shownToast && { text: shownToast.text });
      },
      next.undo === undefined ? 2600 : 5000
    );
  }, []);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
    },
    []
  );

  const value = useMemo(
    () => ({ active, setPending, show, toast }),
    [active, show, toast]
  );

  const count = Math.max(badge - pending, 0);
  const miniOn = mini !== null && active === 1;

  return (
    <ListenContext value={value}>
      <div aria-hidden="true" {...stylex.props(styles.backdrop)}>
        {art !== null && (
          <div {...stylex.props(styles.blobs)}>
            <Image
              alt=""
              height={300}
              src={art}
              unoptimized
              width={300}
              {...stylex.props(styles.blob("38s", false), styles.blobA)}
            />
            <Image
              alt=""
              height={300}
              src={art}
              unoptimized
              width={300}
              {...stylex.props(styles.blob("46s", true), styles.blobB)}
            />
            <Image
              alt=""
              height={300}
              src={art}
              unoptimized
              width={300}
              {...stylex.props(styles.blob("54s", false), styles.blobC)}
            />
          </div>
        )}
      </div>

      {[nowView, second].map((view, i) => (
        <section
          aria-labelledby={`tab-${i}`}
          hidden={active !== i}
          id={`view-${i}`}
          key={i === 0 ? "now" : "second"}
          role="tabpanel"
          {...stylex.props(
            styles.view,
            i === 1 && miniOn && styles.withMini,
            entered && active === i && styles.entering
          )}
        >
          {view}
        </section>
      ))}

      {miniOn && (
        <button
          aria-label={mini.label}
          onClick={() => {
            show(0);
          }}
          type="button"
          {...stylex.props(look.glass, styles.mini)}
        >
          {art === null ? (
            <span {...stylex.props(styles.miniArt)} />
          ) : (
            <Image
              alt=""
              height={80}
              src={art}
              unoptimized
              width={80}
              {...stylex.props(styles.miniArt)}
            />
          )}
          <span>
            <span {...stylex.props(look.title)}>{mini.name}</span>
            <span {...stylex.props(look.subtitle)}>{mini.artist}</span>
          </span>
          <Bars moving={playing} />
        </button>
      )}

      <output
        aria-live="polite"
        {...stylex.props(
          look.glass,
          styles.toast,
          miniOn && styles.toastAboveMini,
          shown && styles.toastShown
        )}
      >
        {current !== null && (
          <>
            <Check />
            {current.text}
            {current.undo !== undefined && (
              <button
                onClick={() => {
                  current.undo?.run();
                  clearTimeout(timer.current);
                  setShown(false);
                  setCurrent({ text: current.text });
                }}
                type="button"
                {...stylex.props(styles.undo)}
              >
                {current.undo.label}
              </button>
            )}
          </>
        )}
      </output>

      <div
        aria-label={tabs.label}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            const next = active === 0 ? 1 : 0;
            show(next);
            tabRefs.current[next]?.focus();
          }
        }}
        role="tablist"
        tabIndex={-1}
        {...stylex.props(look.glass, styles.bar)}
      >
        <span
          aria-hidden="true"
          {...stylex.props(
            styles.highlight,
            active === 1 && styles.highlightRight
          )}
        />
        {[tabs.now, tabs.second].map((label, i) => (
          <button
            aria-controls={`view-${i}`}
            aria-selected={active === i}
            id={`tab-${i}`}
            key={label}
            onClick={() => {
              show(i);
            }}
            ref={(node) => {
              tabRefs.current[i] = node;
            }}
            role="tab"
            tabIndex={active === i ? 0 : -1}
            type="button"
            {...stylex.props(styles.tab)}
          >
            {i === 0 ? (
              <svg
                aria-hidden="true"
                fill="none"
                height="24"
                viewBox="0 0 24 24"
                width="24"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="9.2"
                  stroke="currentColor"
                  strokeWidth="1.8"
                />
                <path d="M10 8.6v6.8l5.6-3.4z" fill="currentColor" />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                fill="none"
                height="24"
                viewBox="0 0 24 24"
                width="24"
              >
                <path
                  d="M4 18.5V7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v6.5a3 3 0 0 1-3 3H8.2L4 20z"
                  stroke="currentColor"
                  strokeLinejoin="round"
                  strokeWidth="1.8"
                />
                <path
                  d="M12 7.5v6M9 10.5h6"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="1.8"
                />
              </svg>
            )}
            {label}
            {i === 1 && count > 0 && (
              <span {...stylex.props(styles.badge)}>{count}</span>
            )}
          </button>
        ))}
      </div>
    </ListenContext>
  );
};
