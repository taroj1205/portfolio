"use client";

import * as stylex from "@stylexjs/stylex";
import Image from "next/image";
import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { z } from "zod";

import type { RemoveResult, RequestState } from "../actions";
import { useListen } from "./listen-app";
import { media, tone } from "./listen.stylex";
import { look } from "./look";
import { Thumb } from "./thumb";

interface Picked {
  art: string;
  artist: string;
  album: string;
  thumb: string;
  title: string;
}

interface QueueItem {
  art: string | null;
  artist: string | null;
  from: string;
  id: string;
  playing: boolean;
  queued: boolean;
  song: string;
  title: string;
  track: { art: string; artist: string; title: string } | null;
}

const mineKey = z.object({ id: z.string(), token: z.string() });

type MineKey = z.infer<typeof mineKey>;

type Mine = QueueItem & { token: string };

interface Requests {
  played: QueueItem[];
  waiting: QueueItem[];
}

interface RequestActions {
  edit: (state: RequestState, data: FormData) => Promise<RequestState>;
  remove: (id: string, token: string) => Promise<RemoveResult>;
  send: (state: RequestState, data: FormData) => Promise<RequestState>;
}

const MINE = "listen.mine";
const FROM = "listen.from";
const MAX_MINE = 50;
const SEARCH_DELAY_MS = 300;
const UNDO_MS = 5000;

const itunes = z.object({
  results: z.array(
    z.object({
      artistName: z.string(),
      artworkUrl100: z.string(),
      collectionName: z.string().optional(),
      trackName: z.string(),
    })
  ),
});

const shimmer = stylex.keyframes({ to: { backgroundPosition: "-200% 0" } });

const styles = stylex.create({
  group: {
    borderRadius: 18,
    marginTop: "1.5rem",
    outlineColor: "rgb(255 255 255 / 0.6)",
    outlineOffset: 0,
    outlineStyle: { default: "none", ":focus-within": "solid" },
    outlineWidth: 2,
  },
  field: {
    alignItems: "center",
    display: "flex",
    gap: "0.75rem",
    minHeight: "3.6rem",
    padding: "0.45rem 0.5rem 0.45rem 1.1rem",
    position: "relative",
  },
  fieldDivided: {
    "::before": {
      borderTopColor: tone.hairline,
      borderTopStyle: "solid",
      borderTopWidth: 0.5,
      content: '""',
      left: "1.1rem",
      position: "absolute",
      right: 0,
      top: 0,
    },
  },
  label: {
    color: tone.secondary,
    flexShrink: 0,
    fontSize: "1.0625rem",
    minWidth: "3.75rem",
  },
  input: {
    backgroundColor: "transparent",
    borderWidth: 0,
    flexGrow: 1,
    fontSize: "1.125rem",
    letterSpacing: "-0.012em",
    minWidth: 0,
    outlineStyle: "none",
    paddingBlock: "0.6rem",
    "::placeholder": { color: tone.tertiary },
  },
  picked: {
    borderRadius: 6,
    boxShadow: "0 2px 6px rgb(0 0 0 / 0.25)",
    flexShrink: 0,
    height: "2.4rem",
    marginLeft: "-0.45rem",
    objectFit: "cover",
    width: "2.4rem",
  },
  send: {
    alignItems: "center",
    backgroundColor: "rgb(255 255 255 / 0.22)",
    borderRadius: "50%",
    borderWidth: 0,
    color: "rgb(255 255 255 / 0.55)",
    cursor: "pointer",
    display: "grid",
    flexShrink: 0,
    height: "2.5rem",
    justifyItems: "center",
    padding: 0,
    transform: { default: null, ":active": "scale(0.88)" },
    transitionDuration: "200ms, 200ms, 120ms",
    transitionProperty: "background-color, color, transform",
    width: "2.5rem",
  },
  ready: {
    backgroundColor: "#fff",
    boxShadow: "0 6px 16px rgb(0 0 0 / 0.25)",
    color: tone.ink,
  },
  results: {
    borderRadius: 18,
    marginTop: "0.6rem",
    padding: "0.35rem",
  },
  option: {
    backgroundColor: {
      default: "transparent",
      ":focus-visible": tone.fillStrong,
      [media.hover]: { default: "transparent", ":hover": tone.fillStrong },
    },
    borderRadius: 13,
    borderWidth: 0,
    color: "inherit",
    cursor: "pointer",
    outlineStyle: { default: null, ":focus-visible": "none" },
    textAlign: "left",
    width: "100%",
  },
  plus: {
    alignItems: "center",
    backgroundColor: tone.fill,
    borderRadius: "50%",
    display: "grid",
    height: "1.9rem",
    justifyItems: "center",
    width: "1.9rem",
  },
  skeleton: {
    animationDuration: "1.2s",
    animationIterationCount: "infinite",
    animationName: { default: null, [media.motion]: shimmer },
    animationTimingFunction: "linear",
    backgroundImage:
      "linear-gradient(90deg, rgb(255 255 255 / 0.12), rgb(255 255 255 / 0.22), rgb(255 255 255 / 0.12))",
    backgroundSize: "200% 100%",
    borderRadius: 13,
    height: "3.9rem",
    marginTop: { default: "0.35rem", ":first-child": 0 },
  },
  note: {
    color: tone.secondary,
    fontSize: "0.875rem",
    lineHeight: 1.45,
    padding: "0.7rem 0.75rem",
  },
  hint: {
    alignItems: "center",
    color: tone.secondary,
    display: "flex",
    fontSize: "0.875rem",
    fontWeight: 600,
    gap: "0.45rem",
    marginTop: "0.75rem",
    paddingInline: "0.35rem",
  },
  problem: {
    color: "#ff8a80",
  },
  helper: {
    color: tone.tertiary,
    display: "flex",
    fontSize: "0.8125rem",
    gap: "1rem",
    justifyContent: "space-between",
    marginTop: "0.65rem",
    paddingInline: "0.35rem",
  },
  editing: {
    alignItems: "center",
    color: tone.secondary,
    display: "flex",
    fontSize: "0.875rem",
    fontWeight: 600,
    gap: "0.75rem",
    justifyContent: "space-between",
    marginTop: "1.25rem",
    paddingInline: "0.35rem",
  },
  editingTitle: {
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  groupEditing: {
    marginTop: "0.6rem",
  },
  cancel: {
    backgroundColor: "transparent",
    borderWidth: 0,
    color: "#fff",
    cursor: "pointer",
    flexShrink: 0,
    fontSize: "0.875rem",
    fontWeight: 600,
    padding: "0.35rem 0.4rem",
  },
  played: {
    opacity: 0.6,
  },
  playingNote: {
    color: tone.green,
  },
  rowActions: {
    display: "flex",
    gap: "0.4rem",
  },
  rowButton: {
    height: "2.4rem",
    width: "2.4rem",
  },
});

const linkKind = (
  text: string,
  kinds: { link: string; spotify: string; youtube: string }
) => {
  const url = URL.parse(text.trim());

  if (url === null || !/^https?:$/u.test(url.protocol)) {
    return null;
  }

  if (/(?:^|\.)spotify\.com$/u.test(url.hostname)) {
    return kinds.spotify;
  }

  if (/(?:^|\.)(?:youtube\.com|youtu\.be)$/u.test(url.hostname)) {
    return kinds.youtube;
  }

  return kinds.link;
};

const storage = {
  get: (key: string) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set: (key: string, value: string) => {
    try {
      localStorage.setItem(key, value);

      return true;
    } catch {
      return false;
    }
  },
};

const readMine = () => {
  try {
    const parsed = z
      .array(mineKey)
      .safeParse(JSON.parse(storage.get(MINE) ?? "[]"));

    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
};

const mineListeners = new Set<() => void>();
let mineCache: MineKey[] | null = null;

const notifyMine = () => {
  for (const listener of mineListeners) {
    listener();
  }
};

const syncMine = (event: StorageEvent) => {
  if (event.key === MINE) {
    mineCache = readMine();
    notifyMine();
  }
};

const writeMine = (change: (keys: MineKey[]) => MineKey[]) => {
  const stored = readMine();
  const known = stored.length > 0 ? stored : (mineCache ?? []);

  mineCache = change(known).slice(0, MAX_MINE);
  storage.set(MINE, JSON.stringify(mineCache));
  notifyMine();
};

const mineStore = {
  add: (key: MineKey) => {
    writeMine((keys) => [key, ...keys.filter(({ id }) => id !== key.id)]);
  },
  drop: (id: string) => {
    writeMine((keys) => keys.filter((key) => key.id !== id));
  },
  read: () => {
    mineCache ??= readMine();

    return mineCache;
  },
  server: () => null,
  subscribe: (listener: () => void) => {
    if (mineListeners.size === 0) {
      addEventListener("storage", syncMine);
    }

    mineListeners.add(listener);

    return () => {
      mineListeners.delete(listener);

      if (mineListeners.size === 0) {
        removeEventListener("storage", syncMine);
      }
    };
  },
};

const JAPANESE = /[\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uFF66-\uFF9F]/u;

const searchItunes = async (term: string, country: string) => {
  const url = new URL("https://itunes.apple.com/search");

  url.search = new URLSearchParams({
    country: JAPANESE.test(term) ? "JP" : country,
    entity: "song",
    limit: "6",
    media: "music",
    term,
  }).toString();

  const res = await fetch(url);

  if (!res.ok) {
    throw new Error(`iTunes search failed: ${res.status}`);
  }

  return itunes.parse(await res.json()).results.map((item) => ({
    album: item.collectionName ?? "",
    art: item.artworkUrl100.replace("100x100bb", "600x600bb"),
    artist: item.artistName,
    thumb: item.artworkUrl100,
    title: item.trackName,
  }));
};

export interface RequestCopy {
  cancel: string;
  edit: string;
  edited: string;
  editing: string;
  failed: string;
  from: string;
  fromHint: string;
  full: string;
  gone: string;
  inQueue: string;
  locked: string;
  helperName: string;
  helperPick: string;
  invalid: string;
  intro: string;
  kindLink: string;
  kindSpotify: string;
  kindYoutube: string;
  noMatches: string;
  playedTitle: string;
  playing: string;
  queueEmpty: string;
  queueFailed: string;
  remove: string;
  removeFailed: string;
  removed: string;
  results: string;
  save: string;
  send: string;
  sent: string;
  slow: string;
  song: string;
  songHint: string;
  title: string;
  undo: string;
  upNext: string;
  you: string;
}

const initial: RequestState = { from: "", status: "idle" };

const useSongSearch = (term: string, enabled: boolean, country: string) => {
  const [found, setFound] = useState<ReadonlyMap<string, Picked[] | "failed">>(
    new Map()
  );

  const key = term.toLowerCase();

  useEffect(() => {
    let timer = 0;

    const remember = (value: Picked[] | "failed") => {
      setFound((current) => new Map(current).set(key, value));
    };

    if (enabled && !found.has(key)) {
      timer = window.setTimeout(() => {
        void searchItunes(term, country)
          .then(remember)
          .catch(() => {
            remember("failed");
          });
      }, SEARCH_DELAY_MS);
    }

    return () => {
      clearTimeout(timer);
    };
  }, [country, enabled, found, key, term]);

  const hit = enabled ? found.get(key) : undefined;

  return hit === "failed" ? "failed" : (hit ?? null);
};

const Results = ({
  choose,
  close,
  copy,
  results,
  term,
  toInput,
}: {
  choose: (option: Picked) => void;
  close: () => void;
  copy: RequestCopy;
  results: Picked[] | null;
  term: string;
  toInput: () => void;
}) => {
  const options = useRef<(HTMLButtonElement | null)[]>([]);

  const move = (index: number) => {
    if (index < 0) {
      toInput();
    } else {
      options.current[index]?.focus();
    }
  };

  return (
    <ul
      aria-label={copy.results}
      id="results"
      {...stylex.props(look.glass, styles.results)}
    >
      {results === null &&
        [0, 1, 2].map((n) => (
          <li aria-hidden="true" key={n} {...stylex.props(styles.skeleton)} />
        ))}
      {results?.length === 0 && (
        <li {...stylex.props(styles.note)}>
          {copy.noMatches.replace("{term}", term)}
        </li>
      )}
      {results?.map((option, i) => (
        <li key={`${option.title}-${option.artist}-${option.thumb}`}>
          <button
            data-result={i}
            onClick={() => {
              choose(option);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                move(Math.min(i + 1, results.length - 1));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                move(i - 1);
              } else if (event.key === "Escape") {
                toInput();
                close();
              }
            }}
            onPointerDown={(event) => {
              event.preventDefault();
            }}
            ref={(node) => {
              options.current[i] = node;
            }}
            type="button"
            {...stylex.props(look.row, styles.option, i > 0 && look.divided)}
          >
            <Image
              alt=""
              height={100}
              src={option.thumb}
              unoptimized
              width={100}
              {...stylex.props(look.thumb)}
            />
            <span>
              <span {...stylex.props(look.title)}>{option.title}</span>
              <span {...stylex.props(look.subtitle)}>
                {option.album === ""
                  ? option.artist
                  : `${option.artist}, ${option.album}`}
              </span>
            </span>
            <span aria-hidden="true" {...stylex.props(styles.plus)}>
              <svg fill="none" height="14" viewBox="0 0 24 24" width="14">
                <path
                  d="M12 5v14M5 12h14"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="2.8"
                />
              </svg>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
};

const RowActions = ({
  copy,
  edit,
  item,
  remove,
}: {
  copy: RequestCopy;
  edit: (item: Mine) => void;
  item: Mine;
  remove: (item: Mine) => void;
}) => (
  <span {...stylex.props(styles.rowActions)}>
    <button
      aria-label={`${copy.edit}: ${item.title}`}
      onClick={() => {
        edit(item);
      }}
      type="button"
      {...stylex.props(look.icon, styles.rowButton)}
    >
      <svg
        aria-hidden="true"
        fill="none"
        height="16"
        viewBox="0 0 24 24"
        width="16"
      >
        <path
          d="M4.5 19.5h4l10-10a2.8 2.8 0 0 0-4-4l-10 10z"
          stroke="currentColor"
          strokeLinejoin="round"
          strokeWidth="2.2"
        />
      </svg>
    </button>
    <button
      aria-label={`${copy.remove}: ${item.title}`}
      onClick={() => {
        remove(item);
      }}
      type="button"
      {...stylex.props(look.icon, styles.rowButton)}
    >
      <svg
        aria-hidden="true"
        fill="none"
        height="15"
        viewBox="0 0 24 24"
        width="15"
      >
        <path
          d="M6.5 6.5l11 11M17.5 6.5l-11 11"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="2.6"
        />
      </svg>
    </button>
  </span>
);

const subtitleOf = (item: QueueItem, mine: boolean, copy: RequestCopy) => {
  let state = "";

  if (item.playing) {
    state = copy.playing;
  } else if (item.queued) {
    state = copy.inQueue;
  }

  return [item.artist ?? "", mine ? copy.you : item.from, state]
    .filter((part) => part !== "")
    .join(" · ");
};

const QueueRow = ({
  actions,
  copy,
  divided,
  item,
  token,
}: {
  actions: { edit: (item: Mine) => void; remove: (item: Mine) => void } | null;
  copy: RequestCopy;
  divided: boolean;
  item: QueueItem;
  token: string | undefined;
}) => {
  const changeable =
    actions !== null && token !== undefined && !item.queued && !item.playing;

  return (
    <li
      {...stylex.props(
        look.row,
        divided && look.divided,
        actions === null && styles.played
      )}
    >
      <Thumb art={item.art} queued={item.queued} />
      <span>
        <span {...stylex.props(look.title)}>{item.title}</span>
        <span
          {...stylex.props(look.subtitle, item.playing && styles.playingNote)}
        >
          {subtitleOf(item, token !== undefined, copy)}
        </span>
      </span>
      {changeable && (
        <RowActions
          copy={copy}
          edit={actions.edit}
          item={{ ...item, token }}
          remove={actions.remove}
        />
      )}
    </li>
  );
};

const QueueList = ({
  copy,
  edit,
  hidden,
  remove,
  requests,
}: {
  copy: RequestCopy;
  edit: (item: Mine) => void;
  hidden: ReadonlySet<string>;
  remove: (item: Mine) => void;
  requests: Requests | null;
}) => {
  const keys = useSyncExternalStore(
    mineStore.subscribe,
    mineStore.read,
    mineStore.server
  );

  const tokens = new Map(keys?.map(({ id, token }) => [id, token]));
  const waiting = requests?.waiting.filter(({ id }) => !hidden.has(id)) ?? [];
  const played = requests?.played ?? [];

  return (
    <>
      <div {...stylex.props(look.sectionTitle)}>
        <h3 {...stylex.props(look.sectionHeading)}>{copy.upNext}</h3>
        {waiting.length > 0 && (
          <span {...stylex.props(look.sectionNote)}>{waiting.length}</span>
        )}
      </div>
      <ol {...stylex.props(look.glass, look.list)}>
        {requests === null && (
          <li {...stylex.props(look.empty)}>{copy.queueFailed}</li>
        )}
        {requests !== null && waiting.length === 0 && (
          <li {...stylex.props(look.empty)}>{copy.queueEmpty}</li>
        )}
        {waiting.map((item, i) => (
          <QueueRow
            actions={{ edit, remove }}
            copy={copy}
            divided={i > 0}
            item={item}
            key={item.id}
            token={tokens.get(item.id)}
          />
        ))}
      </ol>
      {played.length > 0 && (
        <>
          <div {...stylex.props(look.sectionTitle)}>
            <h3 {...stylex.props(look.sectionHeading)}>{copy.playedTitle}</h3>
          </div>
          <ol {...stylex.props(look.glass, look.list)}>
            {played.map((item, i) => (
              <QueueRow
                actions={null}
                copy={copy}
                divided={i > 0}
                item={item}
                key={item.id}
                token={tokens.get(item.id)}
              />
            ))}
          </ol>
        </>
      )}
    </>
  );
};

const useRemoval = (remove: RequestActions["remove"], copy: RequestCopy) => {
  const { toast } = useListen();
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const timers = useRef(new Map<string, number>());

  useEffect(() => {
    const pending = timers.current;

    return () => {
      for (const timer of pending.values()) {
        clearTimeout(timer);
      }
    };
  }, []);

  const unhide = (id: string) => {
    setHidden((current) => {
      const next = new Set(current);
      next.delete(id);

      return next;
    });
  };

  const finish = async (item: Mine) => {
    try {
      const result = await remove(item.id, item.token);

      if (result === "done" || result === "gone") {
        mineStore.drop(item.id);
      } else {
        const problems = {
          failed: copy.removeFailed,
          locked: copy.locked,
          slow: copy.slow,
        };

        toast({ text: problems[result] });
      }
    } catch {
      toast({ text: copy.removeFailed });
    }

    unhide(item.id);
  };

  const start = (item: Mine) => {
    setHidden((current) => new Set(current).add(item.id));

    timers.current.set(
      item.id,
      window.setTimeout(() => {
        timers.current.delete(item.id);
        void finish(item);
      }, UNDO_MS)
    );

    toast({
      text: copy.removed,
      undo: {
        label: copy.undo,
        run: () => {
          clearTimeout(timers.current.get(item.id));
          timers.current.delete(item.id);
          unhide(item.id);
        },
      },
    });
  };

  return { hidden, start };
};

const problemOf = (status: RequestState["status"], copy: RequestCopy) => {
  const problems: Record<RequestState["status"], string | null> = {
    edited: null,
    failed: copy.failed,
    full: copy.full,
    gone: copy.gone,
    idle: null,
    invalid: copy.invalid,
    locked: copy.locked,
    sent: null,
    slow: copy.slow,
  };

  return problems[status];
};

export const RequestView = ({
  actions,
  copy,
  country,
  requests,
}: {
  actions: RequestActions;
  copy: RequestCopy;
  country: string;
  requests: Requests | null;
}) => {
  const { active, toast } = useListen();
  const [song, setSong] = useState("");
  const [pick, setPick] = useState<Picked | null>(null);
  const [closed, setClosed] = useState(false);
  const [editing, setEditing] = useState<Mine | null>(null);
  const removal = useRemoval(actions.remove, copy);
  const input = useRef<HTMLInputElement>(null);
  const from = useRef<HTMLInputElement>(null);
  const resultsBox = useRef<HTMLDivElement>(null);

  const term = song.trim();

  const kind = linkKind(song, {
    link: copy.kindLink,
    spotify: copy.kindSpotify,
    youtube: copy.kindYoutube,
  });

  const searching = pick === null && kind === null && term.length >= 2;
  const results = useSongSearch(term, searching, country);
  const open = searching && !closed && results !== "failed";

  const [state, formAction, pending] = useActionState(
    async (previous: RequestState, data: FormData) => {
      const submittedPick = pick;
      const submittedEdit = editing;

      storage.set(FROM, from.current?.value.trim() ?? "");

      const next = await (submittedEdit === null ? actions.send : actions.edit)(
        previous,
        data
      );

      if (next.mine !== undefined) {
        mineStore.add(next.mine);
      }

      if (next.status === "sent" || next.status === "edited") {
        setSong((current) => (current.trim() === term ? "" : current));
        setPick((current) => (current === submittedPick ? null : current));
        toast({ text: next.status === "sent" ? copy.sent : copy.edited });
      }

      if (
        next.status === "edited" ||
        next.status === "gone" ||
        next.status === "locked"
      ) {
        setEditing((current) => (current === submittedEdit ? null : current));
      }

      return next;
    },
    initial
  );

  useEffect(() => {
    if (from.current !== null && from.current.value === "") {
      from.current.value = storage.get(FROM) ?? "";
    }
  }, []);

  useEffect(() => {
    if (active === 1 && matchMedia("(hover: hover)").matches) {
      input.current?.focus();
    }
  }, [active]);

  const problem = problemOf(state.status, copy);

  const startEdit = (item: Mine) => {
    setEditing(item);
    setSong(item.song);
    setPick(
      item.track === null
        ? null
        : { ...item.track, album: "", thumb: item.track.art }
    );
    setClosed(true);
    input.current?.focus();
  };

  const stopEdit = () => {
    setEditing(null);
    setSong("");
    setPick(null);
  };

  const removeItem = (item: Mine) => {
    if (editing?.id === item.id) {
      stopEdit();
    }

    removal.start(item);
  };

  return (
    <div {...stylex.props(look.narrow)}>
      <h2 {...stylex.props(look.large)}>{copy.title}</h2>
      <p {...stylex.props(look.lead)}>{copy.intro}</p>
      <form action={formAction} autoComplete="off">
        {editing !== null && (
          <p {...stylex.props(styles.editing)}>
            <span {...stylex.props(styles.editingTitle)}>
              {copy.editing.replace("{title}", editing.title)}
            </span>
            <button
              onClick={stopEdit}
              type="button"
              {...stylex.props(styles.cancel)}
            >
              {copy.cancel}
            </button>
            <input name="id" type="hidden" value={editing.id} />
            <input name="token" type="hidden" value={editing.token} />
          </p>
        )}
        <div
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              setClosed(true);
            }
          }}
          onFocus={() => {
            setClosed(false);
          }}
          ref={resultsBox}
        >
          <div
            {...stylex.props(
              look.glass,
              styles.group,
              editing !== null && styles.groupEditing
            )}
          >
            <div {...stylex.props(styles.field)}>
              <label htmlFor="song" {...stylex.props(look.srOnly)}>
                {copy.song}
              </label>
              {pick !== null && (
                <Image
                  alt=""
                  height={80}
                  src={pick.thumb}
                  unoptimized
                  width={80}
                  {...stylex.props(styles.picked)}
                />
              )}
              <input
                aria-controls={open ? "results" : undefined}
                enterKeyHint="send"
                id="song"
                maxLength={200}
                name="song"
                onChange={(event) => {
                  setSong(event.target.value);
                  setPick(null);
                  setClosed(false);
                }}
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown" && open) {
                    event.preventDefault();
                    resultsBox.current
                      ?.querySelector<HTMLButtonElement>("[data-result]")
                      ?.focus();
                  } else if (event.key === "Escape") {
                    setClosed(true);
                  }
                }}
                placeholder={copy.songHint}
                ref={input}
                required
                value={song}
                {...stylex.props(styles.input)}
              />
              <input
                name="track"
                type="hidden"
                value={
                  pick === null
                    ? ""
                    : JSON.stringify({
                        art: pick.art,
                        artist: pick.artist,
                        title: pick.title,
                      })
                }
              />
              <button
                aria-label={editing === null ? copy.send : copy.save}
                disabled={pending}
                type="submit"
                {...stylex.props(styles.send, term !== "" && styles.ready)}
              >
                <svg
                  aria-hidden="true"
                  fill="none"
                  height="17"
                  viewBox="0 0 24 24"
                  width="17"
                >
                  <path
                    d="M12 19V5M5.5 11.5 12 5l6.5 6.5"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2.8"
                  />
                </svg>
              </button>
            </div>
            <div {...stylex.props(styles.field, styles.fieldDivided)}>
              <label htmlFor="from" {...stylex.props(styles.label)}>
                {copy.from}
              </label>
              <input
                autoComplete="name"
                defaultValue={state.from}
                id="from"
                maxLength={40}
                name="from"
                placeholder={copy.fromHint}
                ref={from}
                {...stylex.props(styles.input)}
              />
            </div>
          </div>

          {open && (
            <Results
              choose={(option) => {
                setPick(option);
                setSong(`${option.title} - ${option.artist}`);
                input.current?.focus();
              }}
              close={() => {
                setClosed(true);
              }}
              copy={copy}
              results={results}
              term={term}
              toInput={() => {
                input.current?.focus();
              }}
            />
          )}
        </div>

        {kind !== null && (
          <p {...stylex.props(styles.hint)}>
            <svg
              aria-hidden="true"
              fill="none"
              height="16"
              viewBox="0 0 24 24"
              width="16"
            >
              <path
                d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="2"
              />
            </svg>
            {kind}
          </p>
        )}
        <p aria-live="polite" {...stylex.props(styles.hint, styles.problem)}>
          {problem}
        </p>
        <p {...stylex.props(styles.helper)}>
          <span>{copy.helperPick}</span>
          <span>{copy.helperName}</span>
        </p>
      </form>

      <QueueList
        copy={copy}
        edit={startEdit}
        hidden={removal.hidden}
        remove={removeItem}
        requests={requests}
      />
    </div>
  );
};
