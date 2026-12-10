import { seeded } from "../../_lib/svg";
import type { Point } from "../../_lib/svg";
import {
  RADIUS,
  REACH,
  aim,
  clearance,
  contactOf,
  drainOf,
  endAt,
  hold,
  older,
  release,
} from "./body";
import type { Cat, End, Outcome } from "./body";
import { solids } from "./course";

const CELL = 8;
const SPAN = Math.ceil(REACH / CELL) + 3;
const SIDE = SPAN * 2 + 1;
const SAMPLE = 10;
const SLACK = 0.86;
const AHEAD = 4;
const PATIENCE = 1.6;
const STUCK = 6;
const WANDER = 3;

interface Hold {
  x: number;
  y: number;
  ny: number;
  drain: number;
}

const holds: readonly Hold[] = solids.flatMap((solid) =>
  (solid.sheer ? [] : solid.points).flatMap((a, i) => {
    const b = solid.points[(i + 1) % solid.points.length];
    const n = solid.normals[i];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const count = Math.max(1, Math.floor(length / SAMPLE));

    return Array.from({ length: count }, (_, k) => {
      const t = (k + 0.5) / count;

      return {
        drain: drainOf({
          goal: false,
          ny: n.y,
          order: 0,
          slick: solid.slick[i],
          x: 0,
          y: 0,
        }),
        ny: n.y,
        x: a.x + (b.x - a.x) * t + n.x * (RADIUS + 1),
        y: a.y + (b.y - a.y) * t + n.y * (RADIUS + 1),
      };
    }).filter((p) => clearance(p.x, p.y, RADIUS) >= RADIUS * 0.9);
  })
);

const NEIGHBOURS = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [-1, -1, Math.SQRT2],
] as const;

const gridOf = (origin: Point) => {
  const free = Array.from({ length: SIDE * SIDE }, (_, k) => {
    const x = origin.x + ((k % SIDE) - SPAN) * CELL;
    const y = origin.y + (Math.floor(k / SIDE) - SPAN) * CELL;

    return clearance(x, y, RADIUS) >= RADIUS * 0.8;
  });

  const cellOf = (p: Point) => {
    const cx = Math.round((p.x - origin.x) / CELL) + SPAN;
    const cy = Math.round((p.y - origin.y) / CELL) + SPAN;

    return cx < 0 || cy < 0 || cx >= SIDE || cy >= SIDE ? -1 : cy * SIDE + cx;
  };

  const at = (k: number): Point => ({
    x: origin.x + ((k % SIDE) - SPAN) * CELL,
    y: origin.y + (Math.floor(k / SIDE) - SPAN) * CELL,
  });

  const field = (from: Point) => {
    const cost = Array.from({ length: SIDE * SIDE }, () => Infinity);
    const start = cellOf(from);

    if (start < 0) {
      return cost;
    }

    cost[start] = 0;
    const open = [start];

    while (open.length > 0) {
      let best = 0;

      for (let i = 1; i < open.length; i += 1) {
        if (cost[open[i]] < cost[open[best]]) {
          best = i;
        }
      }

      const k = open[best];
      const last = open.pop() ?? k;

      if (best < open.length) {
        open[best] = last;
      }

      const cx = k % SIDE;
      const cy = Math.floor(k / SIDE);

      for (const [dx, dy, w] of NEIGHBOURS) {
        const nx = cx + dx;
        const ny = cy + dy;
        const j = ny * SIDE + nx;

        if (nx < 0 || ny < 0 || nx >= SIDE || ny >= SIDE || !free[j]) {
          continue;
        }

        const next = cost[k] + w * CELL;

        if (next < cost[j]) {
          if (cost[j] === Infinity) {
            open.push(j);
          }

          cost[j] = next;
        }
      }
    }

    return cost;
  };

  return { at, cellOf, field };
};

interface Route {
  end: End;
  goal: Point;
  path: Point[];
  since: number;
}

const keyOf = (p: Point) => `${Math.round(p.x)}:${Math.round(p.y)}`;

const pathFrom = (
  grid: ReturnType<typeof gridOf>,
  cost: readonly number[],
  from: Point
) => {
  const path: Point[] = [];
  let k = grid.cellOf(from);

  if (k < 0) {
    return path;
  }

  for (let guard = 0; guard < SIDE * 2 && cost[k] > 0; guard += 1) {
    const cx = k % SIDE;
    const cy = Math.floor(k / SIDE);
    let next = k;

    for (const [dx, dy] of NEIGHBOURS) {
      const j = (cy + dy) * SIDE + cx + dx;

      if (j >= 0 && j < cost.length && cost[j] < cost[next]) {
        next = j;
      }
    }

    if (next === k) {
      break;
    }

    k = next;
    path.push(grid.at(k));
  }

  return path;
};

const plan = (
  cat: Cat,
  failed: ReadonlySet<string>,
  random: (() => number) | null
): Route | null => {
  const end = older(cat);
  const anchorEnd: End = end === 0 ? 1 : 0;

  if (cat.grips[anchorEnd] === null) {
    return null;
  }

  const anchor = endAt(cat, anchorEnd);
  const moving = endAt(cat, end);
  const grid = gridOf(anchor);
  const reach = grid.field(anchor);
  const options: { hold: Hold; score: number }[] = [];

  for (const each of holds) {
    if (
      Math.abs(each.x - anchor.x) > REACH ||
      Math.abs(each.y - anchor.y) > REACH ||
      failed.has(keyOf(each))
    ) {
      continue;
    }

    const k = grid.cellOf(each);

    if (k < 0 || reach[k] > REACH * SLACK) {
      continue;
    }

    if (
      Math.hypot(each.x - moving.x, each.y - moving.y) < 24 ||
      Math.hypot(each.x - anchor.x, each.y - anchor.y) < 48
    ) {
      continue;
    }

    options.push({
      hold: each,
      score:
        each.y + 30 * Math.max(0, each.ny) + reach[k] * 0.15 - each.drain * 40,
    });
  }

  const best =
    random === null
      ? options.toSorted((a, b) => b.score - a.score)[0]
      : options[Math.floor(random() * options.length)];

  if (best === undefined) {
    return null;
  }

  const goal = { x: best.hold.x, y: best.hold.y };
  const path = pathFrom(grid, grid.field(goal), moving);

  return { end, goal, path: [...path, goal], since: 0 };
};

const nearestOf = (path: readonly Point[], p: Point) => {
  let nearest = 0;

  for (const [i, point] of path.entries()) {
    if (
      Math.hypot(point.x - p.x, point.y - p.y) <
      Math.hypot(path[nearest].x - p.x, path[nearest].y - p.y)
    ) {
      nearest = i;
    }
  }

  return nearest;
};

const arrived = (cat: Cat, route: Route) => {
  const p = endAt(cat, route.end);
  const gap = Math.hypot(route.goal.x - p.x, route.goal.y - p.y);
  const anchor = cat.grips[route.end === 0 ? 1 : 0];

  const patience =
    anchor !== null && drainOf(anchor) > 0 ? PATIENCE * 0.6 : PATIENCE;

  return (
    gap < 12 ||
    (gap < 16 && contactOf(p.x, p.y, 3) !== null) ||
    route.since >= patience
  );
};

export const createBot = () => {
  const random = seeded(7);
  let route: Route | null = null;
  let failed = new Set<string>();
  let lastAnchor = "";
  let peak = -Infinity;
  let stale = 0;
  let wander = 0;
  let rest = 0;

  const notice = (cat: Cat, dt: number) => {
    const high = Math.max(...cat.grips.map((each) => each?.y ?? -Infinity));
    stale = high > peak + 8 ? 0 : stale + dt;
    peak = Math.max(peak, high);

    if (stale > STUCK) {
      stale = 0;
      peak = high;
      wander = WANDER;
    }

    const anchorKey = cat.grips
      .map((each) => (each === null ? "-" : keyOf(each)))
      .join("|");

    if (anchorKey !== lastAnchor) {
      lastAnchor = anchorKey;
      failed = new Set();
    }
  };

  const choose = (cat: Cat, dt: number) => {
    rest -= dt;

    if (cat.steering !== null || !cat.grips.some(Boolean) || rest > 0) {
      return null;
    }

    notice(cat, dt);
    const next = plan(cat, failed, wander > 0 ? random : null);
    wander = Math.max(0, wander - 1);

    if (next === null || !hold(cat, next.end)) {
      failed = new Set();
      wander = WANDER;
      rest = 0.3;

      return null;
    }

    return next;
  };

  const tick = (cat: Cat, dt: number): Outcome[] => {
    route ??= choose(cat, dt);

    if (route === null) {
      return [];
    }

    route.since += dt;
    const nearest = nearestOf(route.path, endAt(cat, route.end));
    aim(cat, route.path[Math.min(route.path.length - 1, nearest + AHEAD)]);

    if (!arrived(cat, route)) {
      return [];
    }

    const { goal } = route;
    route = null;
    const events = release(cat);
    const landed = events.find((event) => event.type === "grip");

    if (
      landed === undefined ||
      Math.hypot(landed.x - goal.x, landed.y - goal.y) > 30
    ) {
      failed.add(keyOf(goal));
    }

    return events;
  };

  return { tick };
};
