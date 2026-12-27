export type Move = "down" | "next" | "up";

export type PlayState = "playing" | "played" | null;

export interface Play {
  playedAt: number | null;
  playing: boolean;
  uri: string | null;
}

const target = (from: number, move: Move, last: number) => {
  if (move === "next") {
    return 0;
  }

  return move === "up" ? Math.max(from - 1, 0) : Math.min(from + 1, last);
};

export const moveTo = <T>(items: readonly T[], from: number, to: number) => {
  const item = items[from];

  if (item === undefined) {
    return [...items];
  }

  const rest = items.filter((_, i) => i !== from);

  return [...rest.slice(0, to), item, ...rest.slice(to)];
};

export const moveItem = <T extends { id: string }>(
  items: readonly T[],
  id: string,
  move: Move
) => {
  const from = items.findIndex((item) => item.id === id);

  return moveTo(items, from, target(from, move, items.length - 1));
};

export const inOrder = <T extends { at: number; id: string }>(
  items: readonly T[],
  order: readonly string[]
) => {
  const place = new Map(order.map((id, i) => [id, i]));

  return items.toSorted((a, b) => {
    const left = place.get(a.id) ?? order.length;
    const right = place.get(b.id) ?? order.length;

    return left === right ? a.at - b.at : left - right;
  });
};

export const playState = (
  request: { queuedAt?: number; uri?: string },
  plays: readonly Play[]
): PlayState => {
  const { queuedAt, uri } = request;

  if (uri === undefined || queuedAt === undefined) {
    return null;
  }

  const mine = plays.filter((play) => play.uri === uri);

  if (mine.some((play) => play.playing && play.playedAt === null)) {
    return "playing";
  }

  return mine.some((play) => play.playedAt !== null && play.playedAt > queuedAt)
    ? "played"
    : null;
};
