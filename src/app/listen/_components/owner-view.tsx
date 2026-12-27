"use client";

import * as stylex from "@stylexjs/stylex";
import Image from "next/image";
import {
  useEffect,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react";

import { useListen } from "./listen-app";
import { ease, media, tone } from "./listen.stylex";
import { look } from "./look";

export interface OwnerRequest {
  art: string | null;
  id: string;
  link: string | null;
  meta: string;
  queueable: boolean;
  queued: boolean;
  spotifySearch: string;
  title: string;
  youtubeSearch: string;
}

export interface OwnerCopy {
  autoHint: string;
  autoLabel: string;
  connect: string;
  connectFailed: string;
  connectHint: string;
  reconnect: string;
  reconnectHint: string;
  copied: string;
  disconnect: string;
  done: string;
  empty: string;
  failedLoad: string;
  intro: string;
  linkFailed: string;
  linkTitle: string;
  makeLink: string;
  newLink: string;
  newLinkConfirm: string;
  newLinkDone: string;
  noLink: string;
  open: string;
  played: string;
  playedFailed: string;
  queue: string;
  queued: string;
  result: Record<
    "disconnected" | "failed" | "gone" | "idle" | "missing" | "queued",
    string
  >;
  search: string;
  share: string;
  signOut: string;
  spotify: string;
  title: string;
  undo: string;
  youtube: string;
}

const UNDO_MS = 5000;
const CONFIRM_MS = 4000;

const styles = stylex.create({
  title: {
    alignItems: "flex-start",
    display: "flex",
    gap: "0.4rem",
  },
  count: {
    backgroundColor: "#fff",
    borderRadius: 999,
    color: tone.ink,
    fontSize: "0.95rem",
    fontWeight: 700,
    letterSpacing: 0,
    marginTop: "0.35rem",
    paddingBlock: "0.15rem",
    paddingInline: "0.55rem",
  },
  card: {
    alignItems: "center",
    borderRadius: 20,
    display: "flex",
    gap: "0.9rem",
    marginTop: "1.25rem",
    padding: "0.75rem 0.75rem 0.75rem 1rem",
  },
  badge: {
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 12,
    color: tone.ink,
    display: "grid",
    flexShrink: 0,
    height: "2.75rem",
    justifyItems: "center",
    width: "2.75rem",
  },
  spotifyBadge: {
    backgroundColor: "#1ed760",
    color: "#0b0b0b",
  },
  grow: {
    flexGrow: 1,
    minWidth: 0,
  },
  cardTitle: {
    display: "block",
    fontSize: "0.9375rem",
    fontWeight: 600,
  },
  cardNote: {
    color: tone.secondary,
    display: "block",
    fontSize: "0.8125rem",
    lineHeight: 1.4,
    marginTop: "0.1rem",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  nowrap: {
    whiteSpace: "nowrap",
  },
  problem: {
    color: "#ff8a80",
  },
  switch: {
    backgroundColor: "rgb(255 255 255 / 0.2)",
    borderRadius: 999,
    borderWidth: 0,
    cursor: "pointer",
    flexShrink: 0,
    height: "1.95rem",
    padding: 0,
    position: "relative",
    transitionDuration: "250ms",
    transitionProperty: "background-color",
    width: "3.2rem",
    "::after": {
      backgroundColor: "#fff",
      borderRadius: "50%",
      boxShadow: "0 2px 6px rgb(0 0 0 / 0.3)",
      content: '""',
      height: "1.6rem",
      left: "0.175rem",
      position: "absolute",
      top: "0.175rem",
      transitionDuration: "300ms",
      transitionProperty: "translate",
      transitionTimingFunction: ease.spring,
      width: "1.6rem",
    },
  },
  switchOn: {
    backgroundColor: tone.green,
    "::after": { translate: "1.25rem 0" },
  },
  textButton: {
    backgroundColor: "transparent",
    borderWidth: 0,
    color: {
      default: tone.secondary,
      [media.hover]: { default: tone.secondary, ":hover": "#fff" },
    },
    cursor: "pointer",
    fontSize: "0.8125rem",
    padding: 0,
    textDecoration: "underline",
    textUnderlineOffset: "0.2em",
  },
  queue: {
    marginTop: "1.25rem",
  },
  roomAction: {
    display: "block",
    marginTop: "0.35rem",
  },
  confirm: {
    color: "#ff8a80",
    fontWeight: 600,
  },
  signOut: {
    display: "flex",
    justifyContent: "center",
    marginTop: "2rem",
  },
  request: {
    alignItems: "start",
    display: "grid",
    gap: "0.75rem 0.85rem",
    gridTemplateColumns: "minmax(0, 1fr)",
    padding: "0.85rem 0.6rem 0.85rem 0.85rem",
    position: "relative",
  },
  withArt: {
    gridTemplateColumns: "2.9rem minmax(0, 1fr)",
  },
  meta: {
    color: tone.secondary,
    display: "block",
    fontSize: "0.875rem",
    lineHeight: 1.35,
    marginTop: "0.15rem",
  },
  requestDivided: {
    "::before": {
      borderTopColor: tone.hairline,
      borderTopStyle: "solid",
      borderTopWidth: 0.5,
      content: '""',
      left: "0.85rem",
      position: "absolute",
      right: 0,
      top: 0,
    },
  },
  requestTitle: {
    display: "block",
    fontSize: "1.0625rem",
    fontWeight: 600,
    letterSpacing: "-0.014em",
    overflowWrap: "anywhere",
  },
  actions: {
    display: "flex",
    flexWrap: "wrap",
    gap: "0.45rem",
    gridColumn: "-2 / -1",
  },
  done: {
    backgroundColor: {
      default: "#fff",
      [media.hover]: { default: "#fff", ":hover": "#e9e4f2" },
    },
    color: tone.ink,
  },
  queuedIcon: {
    backgroundColor: "rgb(48 209 88 / 0.22)",
    color: tone.green,
    cursor: "default",
  },
  spotifyMark: {
    "--color-mark-ink": "#0b0b0b",
    color: "#1ed760",
  },
  youtubeMark: {
    "--color-mark-ink": "#fff",
    color: "#ff0033",
  },
});

const SpotifyMark = () => (
  <svg
    aria-hidden="true"
    height="22"
    viewBox="0 0 24 24"
    width="22"
    {...stylex.props(styles.spotifyMark)}
  >
    <circle cx="12" cy="12" fill="currentColor" r="11" />
    <path
      d="M6.5 9.3c3.7-1.1 7.6-.8 11 1M7.2 12.4c3-.8 6.1-.5 8.8.9M7.9 15.3c2.3-.6 4.6-.4 6.7.7"
      fill="none"
      stroke="var(--color-mark-ink)"
      strokeLinecap="round"
      strokeWidth="1.6"
    />
  </svg>
);

const YoutubeMark = () => (
  <svg
    aria-hidden="true"
    height="22"
    viewBox="0 0 24 24"
    width="22"
    {...stylex.props(styles.youtubeMark)}
  >
    <circle cx="12" cy="12" fill="currentColor" r="11" />
    <circle
      cx="12"
      cy="12"
      fill="none"
      r="5.6"
      stroke="var(--color-mark-ink)"
      strokeWidth="1.4"
    />
    <path d="M10.6 9.6v4.8l4-2.4z" fill="var(--color-mark-ink)" />
  </svg>
);

const CheckMark = () => (
  <svg
    aria-hidden="true"
    fill="none"
    height="19"
    viewBox="0 0 24 24"
    width="19"
  >
    <path
      d="M5 12.5l4.5 4.5L19 7.5"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2.6"
    />
  </svg>
);

const spotifyHint = (
  spotify: { connected: boolean; failed: boolean },
  copy: OwnerCopy
) => {
  if (spotify.failed) {
    return copy.connectFailed;
  }

  return spotify.connected ? copy.reconnectHint : copy.connectHint;
};

const SpotifyCard = ({
  actions,
  copy,
  spotify,
}: {
  actions: {
    connect: () => Promise<void>;
    switchAuto: (on: boolean) => Promise<void>;
    unlink: () => Promise<void>;
  };
  copy: OwnerCopy;
  spotify: {
    auto: boolean;
    connected: boolean;
    failed: boolean;
    reading: boolean;
  };
}) => {
  const [auto, setAuto] = useOptimistic(spotify.auto);
  const [busy, startBusy] = useTransition();

  return (
    <div {...stylex.props(look.glass, styles.card)}>
      <span
        aria-hidden="true"
        {...stylex.props(styles.badge, styles.spotifyBadge)}
      >
        <SpotifyMark />
      </span>
      {spotify.connected && spotify.reading ? (
        <>
          <span {...stylex.props(styles.grow)}>
            <span {...stylex.props(styles.cardTitle)} id="auto-label">
              {copy.autoLabel}
            </span>
            <span {...stylex.props(styles.cardNote)}>
              {copy.autoHint}{" "}
              <button
                disabled={busy}
                onClick={() => {
                  startBusy(async () => {
                    await actions.unlink();
                  });
                }}
                type="button"
                {...stylex.props(styles.textButton)}
              >
                {copy.disconnect}
              </button>
            </span>
          </span>
          <button
            aria-checked={auto}
            aria-labelledby="auto-label"
            disabled={busy}
            onClick={() => {
              startBusy(async () => {
                setAuto(!auto);
                await actions.switchAuto(!auto);
              });
            }}
            role="switch"
            type="button"
            {...stylex.props(styles.switch, auto && styles.switchOn)}
          />
        </>
      ) : (
        <>
          <span {...stylex.props(styles.grow)}>
            <span {...stylex.props(styles.cardTitle)}>{copy.spotify}</span>
            <span
              {...stylex.props(
                styles.cardNote,
                spotify.failed && styles.problem
              )}
            >
              {spotifyHint(spotify, copy)}
            </span>
          </span>
          <form action={actions.connect}>
            <button type="submit" {...stylex.props(look.pill)}>
              {spotify.connected ? copy.reconnect : copy.connect}
            </button>
          </form>
        </>
      )}
    </div>
  );
};

const RoomCard = ({
  copy,
  linkFailed,
  newRoom,
  shareUrl,
}: {
  copy: OwnerCopy;
  linkFailed: boolean;
  newRoom: () => Promise<void>;
  shareUrl: string | null;
}) => {
  const { toast } = useListen();
  const [busy, startBusy] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const confirmTimer = useRef(0);

  useEffect(
    () => () => {
      clearTimeout(confirmTimer.current);
    },
    []
  );

  const replaceLink = () => {
    if (shareUrl !== null && !confirming) {
      setConfirming(true);
      confirmTimer.current = window.setTimeout(() => {
        setConfirming(false);
      }, CONFIRM_MS);

      return;
    }

    clearTimeout(confirmTimer.current);
    setConfirming(false);
    startBusy(async () => {
      await newRoom();
      toast({ text: copy.newLinkDone });
    });
  };

  const share = async () => {
    if (shareUrl === null) {
      return;
    }

    try {
      await navigator.share({ url: shareUrl });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }

      const copiedOk = await navigator.clipboard.writeText(shareUrl).then(
        () => true,
        () => false
      );

      if (copiedOk) {
        toast({ text: copy.copied });
      }
    }
  };

  let title = copy.linkTitle;

  if (linkFailed) {
    title = copy.linkFailed;
  } else if (shareUrl === null) {
    title = copy.noLink;
  }

  return (
    <div {...stylex.props(look.glass, styles.card)}>
      <span aria-hidden="true" {...stylex.props(styles.badge)}>
        <svg fill="none" height="20" viewBox="0 0 24 24" width="20">
          <path
            d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="2"
          />
        </svg>
      </span>
      <span {...stylex.props(styles.grow)}>
        <span {...stylex.props(styles.cardTitle)}>{title}</span>
        {shareUrl !== null && (
          <span {...stylex.props(styles.cardNote, styles.nowrap)}>
            {shareUrl.replace(/^https?:\/\//u, "")}
          </span>
        )}
        {shareUrl !== null && (
          <button
            disabled={busy}
            onClick={replaceLink}
            type="button"
            {...stylex.props(
              styles.textButton,
              styles.roomAction,
              confirming && styles.confirm
            )}
          >
            {confirming ? copy.newLinkConfirm : copy.newLink}
          </button>
        )}
      </span>
      {shareUrl === null ? (
        !linkFailed && (
          <button
            disabled={busy}
            onClick={replaceLink}
            type="button"
            {...stylex.props(look.pill)}
          >
            {copy.makeLink}
          </button>
        )
      ) : (
        <button
          onClick={() => {
            void share();
          }}
          type="button"
          {...stylex.props(look.pill)}
        >
          <svg
            aria-hidden="true"
            fill="none"
            height="15"
            viewBox="0 0 24 24"
            width="15"
          >
            <path
              d="M12 3v12M7.5 7.5 12 3l4.5 4.5M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
            />
          </svg>
          {copy.share}
        </button>
      )}
    </div>
  );
};

export const OwnerView = ({
  actions,
  copy,
  linkFailed,
  requests,
  shareUrl,
  spotify,
}: {
  actions: {
    connect: () => Promise<void>;
    finish: (id: string) => Promise<void>;
    newRoom: () => Promise<void>;
    queue: (id: string) => Promise<keyof OwnerCopy["result"]>;
    switchAuto: (on: boolean) => Promise<void>;
    signOut: () => Promise<void>;
    unlink: () => Promise<void>;
  };
  copy: OwnerCopy;
  linkFailed: boolean;
  requests: OwnerRequest[] | null;
  shareUrl: string | null;
  spotify: {
    auto: boolean;
    available: boolean;
    connected: boolean;
    failed: boolean;
    reading: boolean;
  };
}) => {
  const { setPending, toast } = useListen();
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const [busy, startBusy] = useTransition();
  const timers = useRef(new Map<string, number>());

  useEffect(() => {
    const pending = timers.current;

    return () => {
      for (const timer of pending.values()) {
        clearTimeout(timer);
      }
    };
  }, []);

  const visible = requests?.filter((request) => !hidden.has(request.id)) ?? [];

  const unhide = (id: string) => {
    setPending((count) => count - 1);
    setHidden((current) => {
      const next = new Set(current);
      next.delete(id);

      return next;
    });
  };

  const played = (id: string) => {
    setPending((count) => count + 1);
    setHidden((current) => new Set(current).add(id));

    timers.current.set(
      id,
      window.setTimeout(() => {
        timers.current.delete(id);
        void actions
          .finish(id)
          .catch(() => {
            toast({ text: copy.playedFailed });
          })
          .finally(() => {
            unhide(id);
          });
      }, UNDO_MS)
    );

    toast({
      text: copy.played,
      undo: {
        label: copy.undo,
        run: () => {
          clearTimeout(timers.current.get(id));
          timers.current.delete(id);
          unhide(id);
        },
      },
    });
  };

  return (
    <div {...stylex.props(look.narrow)}>
      <h2 {...stylex.props(look.large, styles.title)}>
        {copy.title}
        {visible.length > 0 && (
          <span {...stylex.props(styles.count)}>{visible.length}</span>
        )}
      </h2>
      <p {...stylex.props(look.lead)}>{copy.intro}</p>

      <RoomCard
        copy={copy}
        linkFailed={linkFailed}
        newRoom={actions.newRoom}
        shareUrl={shareUrl}
      />

      {spotify.available && (
        <SpotifyCard actions={actions} copy={copy} spotify={spotify} />
      )}

      <ol {...stylex.props(look.glass, look.list, styles.queue)}>
        {requests === null && (
          <li {...stylex.props(look.empty)}>{copy.failedLoad}</li>
        )}
        {requests !== null && visible.length === 0 && (
          <li {...stylex.props(look.empty)}>{copy.empty}</li>
        )}
        {visible.map((request, i) => (
          <li
            key={request.id}
            {...stylex.props(
              styles.request,
              request.art !== null && styles.withArt,
              i > 0 && styles.requestDivided
            )}
          >
            {request.art !== null && (
              <Image
                alt=""
                height={100}
                src={request.art}
                unoptimized
                width={100}
                {...stylex.props(look.thumb)}
              />
            )}
            <div>
              <span {...stylex.props(styles.requestTitle)}>
                {request.title}
              </span>
              <span {...stylex.props(styles.meta)}>{request.meta}</span>
            </div>
            <div {...stylex.props(styles.actions)}>
              {request.link !== null && (
                <a
                  aria-label={copy.open}
                  href={request.link}
                  rel="noreferrer"
                  target="_blank"
                  {...stylex.props(look.icon)}
                >
                  <svg
                    aria-hidden="true"
                    fill="none"
                    height="18"
                    viewBox="0 0 24 24"
                    width="18"
                  >
                    <path
                      d="M7 17L17 7M9 7h8v8"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2.4"
                    />
                  </svg>
                </a>
              )}
              {request.queued && (
                <span {...stylex.props(look.icon, styles.queuedIcon)}>
                  <CheckMark />
                  <span {...stylex.props(look.srOnly)}>{copy.queued}</span>
                </span>
              )}
              {request.queueable && !request.queued && spotify.connected && (
                <button
                  aria-label={copy.queue}
                  disabled={busy}
                  onClick={() => {
                    startBusy(async () => {
                      const result = await actions.queue(request.id);
                      toast({ text: copy.result[result] });
                    });
                  }}
                  type="button"
                  {...stylex.props(look.icon)}
                >
                  <SpotifyMark />
                </button>
              )}
              {request.link === null && !spotify.connected && (
                <a
                  aria-label={copy.search}
                  href={request.spotifySearch}
                  rel="noreferrer"
                  target="_blank"
                  {...stylex.props(look.icon)}
                >
                  <SpotifyMark />
                </a>
              )}
              {request.link === null && (
                <a
                  aria-label={copy.youtube}
                  href={request.youtubeSearch}
                  rel="noreferrer"
                  target="_blank"
                  {...stylex.props(look.icon)}
                >
                  <YoutubeMark />
                </a>
              )}
              <button
                aria-label={copy.done}
                onClick={() => {
                  played(request.id);
                }}
                type="button"
                {...stylex.props(look.icon, styles.done)}
              >
                <CheckMark />
              </button>
            </div>
          </li>
        ))}
      </ol>
      <form action={actions.signOut} {...stylex.props(styles.signOut)}>
        <button type="submit" {...stylex.props(styles.textButton)}>
          {copy.signOut}
        </button>
      </form>
    </div>
  );
};
