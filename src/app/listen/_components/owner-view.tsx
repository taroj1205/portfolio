"use client";

import { Menu } from "@base-ui/react/menu";
import { DragDropProvider } from "@dnd-kit/react";
import { isSortable, useSortable } from "@dnd-kit/react/sortable";
import * as stylex from "@stylexjs/stylex";
import {
  useEffect,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react";

import { moveItem, moveTo } from "@/lib/song-queue";
import type { Move } from "@/lib/song-queue";

import { useListen } from "./listen-app";
import { ease, media, tone } from "./listen.stylex";
import { look } from "./look";
import { Thumb } from "./thumb";

export interface OwnerRequest {
  art: string | null;
  id: string;
  link: string | null;
  meta: string;
  playing: boolean;
  queueable: boolean;
  queued: boolean;
  song: string;
  spotifySearch: string;
  title: string;
  youtubeSearch: string;
}

export interface OwnerCopy {
  autoHint: string;
  autoLabel: string;
  cancel: string;
  connect: string;
  connectFailed: string;
  connectHint: string;
  reconnect: string;
  reconnectHint: string;
  copied: string;
  disconnect: string;
  done: string;
  down: string;
  drag: string;
  edit: string;
  editFailed: string;
  empty: string;
  failedLoad: string;
  intro: string;
  linkFailed: string;
  linkTitle: string;
  makeLink: string;
  more: string;
  newLink: string;
  newLinkConfirm: string;
  newLinkDone: string;
  next: string;
  noLink: string;
  open: string;
  played: string;
  playedFailed: string;
  playing: string;
  queue: string;
  queued: string;
  result: Record<
    "disconnected" | "failed" | "gone" | "idle" | "missing" | "queued",
    string
  >;
  save: string;
  search: string;
  share: string;
  signOut: string;
  spotify: string;
  title: string;
  undo: string;
  up: string;
  youtube: string;
}

interface OwnerActions {
  connect: () => Promise<void>;
  finish: (id: string) => Promise<void>;
  newRoom: () => Promise<void>;
  queue: (id: string) => Promise<keyof OwnerCopy["result"]>;
  reorder: (ids: string[]) => Promise<void>;
  revise: (id: string, song: string) => Promise<"done" | "gone" | "locked">;
  switchAuto: (on: boolean) => Promise<void>;
  signOut: () => Promise<void>;
  unlink: () => Promise<void>;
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
  dragging: {
    backgroundColor: "rgb(52 46 66)",
    borderRadius: 16,
    boxShadow: "0 16px 40px rgb(0 0 0 / 0.4)",
    zIndex: 1,
  },
  trailing: {
    alignItems: "center",
    display: "flex",
    gap: "0.15rem",
  },
  rowButton: {
    alignItems: "center",
    borderRadius: "50%",
    borderWidth: 0,
    cursor: "pointer",
    display: "grid",
    flexShrink: 0,
    height: "2.4rem",
    justifyItems: "center",
    padding: 0,
    transform: { default: null, ":active": "scale(0.88)" },
    transitionDuration: "150ms",
    transitionProperty: "background-color, transform",
    width: "2.4rem",
  },
  quiet: {
    backgroundColor: {
      default: "transparent",
      [media.hover]: { default: "transparent", ":hover": tone.fill },
    },
    color: tone.secondary,
  },
  handle: {
    cursor: { default: "grab", ":active": "grabbing" },
    touchAction: "none",
  },
  done: {
    backgroundColor: {
      default: "transparent",
      [media.hover]: { default: "transparent", ":hover": tone.green },
    },
    boxShadow: "inset 0 0 0 1.5px rgb(255 255 255 / 0.32)",
    color: "#fff",
  },
  spotifyMark: {
    "--color-mark-ink": "#0b0b0b",
    color: "#1ed760",
  },
  youtubeMark: {
    "--color-mark-ink": "#fff",
    color: "#ff0033",
  },
  playingMeta: {
    color: tone.green,
    fontWeight: 600,
  },
  editForm: {
    display: "flex",
    flexWrap: "wrap",
    gap: "0.45rem",
  },
  editInput: {
    backgroundColor: tone.fill,
    borderRadius: 10,
    borderWidth: 0,
    flexBasis: "100%",
    fontSize: "1rem",
    minWidth: 0,
    outlineColor: "rgb(255 255 255 / 0.6)",
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: 2,
    padding: "0.6rem 0.75rem",
  },
  popup: {
    backgroundColor: "rgb(28 26 34 / 0.92)",
    backdropFilter: "blur(24px) saturate(1.6)",
    borderColor: tone.hairline,
    borderRadius: 16,
    borderStyle: "solid",
    borderWidth: 0.5,
    boxShadow: "0 18px 50px rgb(0 0 0 / 0.45)",
    minWidth: "13rem",
    outlineStyle: "none",
    padding: "0.35rem",
    transformOrigin: "var(--transform-origin)",
    transitionDuration: "160ms",
    transitionProperty: "opacity, transform",
    transitionTimingFunction: ease.spring,
  },
  popupHidden: {
    opacity: 0,
    transform: { default: "none", [media.motion]: "scale(0.94)" },
  },
  item: {
    alignItems: "center",
    borderRadius: 11,
    color: "#fff",
    cursor: "pointer",
    display: "flex",
    fontSize: "0.9375rem",
    fontWeight: 500,
    gap: "0.6rem",
    outlineStyle: "none",
    padding: "0.65rem 0.75rem",
    textDecoration: "none",
    userSelect: "none",
  },
  itemHighlighted: {
    backgroundColor: tone.fillStrong,
  },
  itemDisabled: {
    color: tone.tertiary,
    cursor: "default",
  },
  separator: {
    backgroundColor: tone.hairline,
    height: 0.5,
    marginBlock: "0.3rem",
    marginInline: "0.6rem",
  },
});

const popupClass = (state: { transitionStatus: string | undefined }) =>
  stylex.props(
    styles.popup,
    (state.transitionStatus === "starting" ||
      state.transitionStatus === "ending") &&
      styles.popupHidden
  ).className;

const itemClass = (state: { disabled?: boolean; highlighted: boolean }) =>
  stylex.props(
    styles.item,
    state.highlighted && styles.itemHighlighted,
    state.disabled === true && styles.itemDisabled
  ).className;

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

const RowMenu = ({
  copy,
  first,
  last,
  move,
  queue,
  request,
  startEdit,
}: {
  copy: OwnerCopy;
  first: boolean;
  last: boolean;
  move: (move: Move) => void;
  queue: (() => void) | null;
  request: OwnerRequest;
  startEdit: () => void;
}) => (
  <Menu.Root>
    <Menu.Trigger
      aria-label={copy.more.replace("{title}", request.title)}
      {...stylex.props(styles.rowButton, styles.quiet)}
    >
      <svg aria-hidden="true" height="18" viewBox="0 0 24 24" width="18">
        <circle cx="5.5" cy="12" fill="currentColor" r="1.9" />
        <circle cx="12" cy="12" fill="currentColor" r="1.9" />
        <circle cx="18.5" cy="12" fill="currentColor" r="1.9" />
      </svg>
    </Menu.Trigger>
    <Menu.Portal>
      <Menu.Positioner align="end" sideOffset={6}>
        <Menu.Popup className={popupClass}>
          {queue !== null && (
            <>
              <Menu.Item className={itemClass} onClick={queue}>
                <SpotifyMark />
                {copy.queue}
              </Menu.Item>
              <Menu.Separator {...stylex.props(styles.separator)} />
            </>
          )}
          <Menu.Item
            className={itemClass}
            disabled={first}
            onClick={() => {
              move("next");
            }}
          >
            {copy.next}
          </Menu.Item>
          <Menu.Item
            className={itemClass}
            disabled={first}
            onClick={() => {
              move("up");
            }}
          >
            {copy.up}
          </Menu.Item>
          <Menu.Item
            className={itemClass}
            disabled={last}
            onClick={() => {
              move("down");
            }}
          >
            {copy.down}
          </Menu.Item>
          <Menu.Item className={itemClass} onClick={startEdit}>
            {copy.edit}
          </Menu.Item>
          <Menu.Separator {...stylex.props(styles.separator)} />
          {request.link === null ? (
            <>
              <Menu.LinkItem
                className={itemClass}
                closeOnClick
                href={request.spotifySearch}
                rel="noreferrer"
                target="_blank"
              >
                <SpotifyMark />
                {copy.search}
              </Menu.LinkItem>
              <Menu.LinkItem
                className={itemClass}
                closeOnClick
                href={request.youtubeSearch}
                rel="noreferrer"
                target="_blank"
              >
                <YoutubeMark />
                {copy.youtube}
              </Menu.LinkItem>
            </>
          ) : (
            <Menu.LinkItem
              className={itemClass}
              closeOnClick
              href={request.link}
              rel="noreferrer"
              target="_blank"
            >
              {copy.open}
            </Menu.LinkItem>
          )}
        </Menu.Popup>
      </Menu.Positioner>
    </Menu.Portal>
  </Menu.Root>
);

const EditTitle = ({
  copy,
  request,
  revise,
  stop,
}: {
  copy: OwnerCopy;
  request: OwnerRequest;
  revise: OwnerActions["revise"];
  stop: () => void;
}) => {
  const { toast } = useListen();
  const [saving, startSaving] = useTransition();
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    field.current?.focus();
  }, []);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();

        const song = field.current?.value ?? "";

        startSaving(async () => {
          const result = await revise(request.id, song).catch(
            () => "failed" as const
          );

          if (result === "done") {
            stop();
          } else {
            toast({
              text: result === "gone" ? copy.result.gone : copy.editFailed,
            });
          }
        });
      }}
      {...stylex.props(styles.editForm)}
    >
      <input
        aria-label={copy.edit}
        defaultValue={request.song}
        maxLength={200}
        name="song"
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            stop();
          }
        }}
        ref={field}
        required
        {...stylex.props(styles.editInput)}
      />
      <button disabled={saving} type="submit" {...stylex.props(look.pill)}>
        {copy.save}
      </button>
      <button onClick={stop} type="button" {...stylex.props(styles.textButton)}>
        {copy.cancel}
      </button>
    </form>
  );
};

const metaOf = (request: OwnerRequest, copy: OwnerCopy) => {
  if (request.playing) {
    return `${copy.playing} · ${request.meta}`;
  }

  return request.queued ? `${request.meta} · ${copy.queued}` : request.meta;
};

const RequestRow = ({
  actions,
  connected,
  copy,
  index,
  last,
  move,
  played,
  queue,
  request,
}: {
  actions: OwnerActions;
  connected: boolean;
  copy: OwnerCopy;
  index: number;
  last: boolean;
  move: (id: string, move: Move) => void;
  played: (id: string) => void;
  queue: (id: string) => void;
  request: OwnerRequest;
}) => {
  const [editing, setEditing] = useState(false);

  const { handleRef, isDragging, ref } = useSortable({
    id: request.id,
    index,
  });

  return (
    <li
      ref={ref}
      {...stylex.props(
        look.row,
        index > 0 && look.divided,
        isDragging && styles.dragging
      )}
    >
      <Thumb art={request.art} queued={request.queued} />
      {editing ? (
        <EditTitle
          copy={copy}
          request={request}
          revise={actions.revise}
          stop={() => {
            setEditing(false);
          }}
        />
      ) : (
        <span>
          <span {...stylex.props(look.title)}>{request.title}</span>
          <span
            {...stylex.props(
              look.subtitle,
              request.playing && styles.playingMeta
            )}
          >
            {metaOf(request, copy)}
          </span>
        </span>
      )}
      <span {...stylex.props(styles.trailing)}>
        <button
          aria-label={copy.done}
          onClick={() => {
            played(request.id);
          }}
          type="button"
          {...stylex.props(styles.rowButton, styles.done)}
        >
          <CheckMark />
        </button>
        <RowMenu
          copy={copy}
          first={index === 0}
          last={last}
          move={(how) => {
            move(request.id, how);
          }}
          queue={
            request.queueable && !request.queued && connected
              ? () => {
                  queue(request.id);
                }
              : null
          }
          request={request}
          startEdit={() => {
            setEditing(true);
          }}
        />
        <button
          aria-label={copy.drag.replace("{title}", request.title)}
          ref={handleRef}
          type="button"
          {...stylex.props(styles.rowButton, styles.quiet, styles.handle)}
        >
          <svg
            aria-hidden="true"
            fill="none"
            height="18"
            viewBox="0 0 24 24"
            width="18"
          >
            <path
              d="M5 8h14M5 12h14M5 16h14"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="2"
            />
          </svg>
        </button>
      </span>
    </li>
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
  actions: OwnerActions;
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
  const [, startBusy] = useTransition();
  const timers = useRef(new Map<string, number>());

  useEffect(() => {
    const pending = timers.current;

    return () => {
      for (const timer of pending.values()) {
        clearTimeout(timer);
      }
    };
  }, []);

  const [ordered, applyOrder] = useOptimistic(
    requests ?? [],
    (_: OwnerRequest[], next: OwnerRequest[]) => next
  );

  const visible = ordered.filter((request) => !hidden.has(request.id));

  const reorder = (next: OwnerRequest[]) => {
    const order = [
      ...next,
      ...ordered.filter((request) => hidden.has(request.id)),
    ];

    startBusy(async () => {
      applyOrder(order);
      await actions.reorder(order.map((request) => request.id));
    });
  };

  const move = (id: string, how: Move) => {
    reorder(moveItem(visible, id, how));
  };

  const queue = (id: string) => {
    startBusy(async () => {
      const result = await actions.queue(id);
      toast({ text: copy.result[result] });
    });
  };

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

      <DragDropProvider
        onDragEnd={(event) => {
          const { source } = event.operation;

          if (
            !event.canceled &&
            isSortable(source) &&
            source.initialIndex !== source.index
          ) {
            reorder(moveTo(visible, source.initialIndex, source.index));
          }
        }}
      >
        <ol {...stylex.props(look.glass, look.list, styles.queue)}>
          {requests === null && (
            <li {...stylex.props(look.empty)}>{copy.failedLoad}</li>
          )}
          {requests !== null && visible.length === 0 && (
            <li {...stylex.props(look.empty)}>{copy.empty}</li>
          )}
          {visible.map((request, i) => (
            <RequestRow
              actions={actions}
              connected={spotify.connected}
              copy={copy}
              index={i}
              key={request.id}
              last={i === visible.length - 1}
              move={move}
              played={played}
              queue={queue}
              request={request}
            />
          ))}
        </ol>
      </DragDropProvider>
      <form action={actions.signOut} {...stylex.props(styles.signOut)}>
        <button type="submit" {...stylex.props(styles.textButton)}>
          {copy.signOut}
        </button>
      </form>
    </div>
  );
};
