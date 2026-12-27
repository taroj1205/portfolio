import type { Point } from "../../_lib/svg";
import { isGoal, solids } from "./course";
import type { Solid } from "./course";

export const COUNT = 11;
export const GAP = 16;
export const REACH = GAP * (COUNT - 1);
export const RADIUS = 10;
const STEP = 1 / 240;

const GRAVITY = 1500;
const HELD = 0.35;
const SPEED = 900;
const WRIGGLE = 240;
const LIMIT = 9;
const ROUNDS = 8;
const BEND = 1.95 * GAP;
const SPRING = 0.25;
const GRAB = 4;
const REST = 0.3;
const STILL = 0.2;
const REFILL = 0.5;
const FALL = 100;

export type End = 0 | 1;

const ends: readonly End[] = [0, 1];

export interface Grip {
  x: number;
  y: number;
  ny: number;
  slick: boolean;
  goal: boolean;
  order: number;
}

export interface Contact {
  x: number;
  y: number;
  nx: number;
  ny: number;
  depth: number;
  slick: boolean;
  sheer: boolean;
  goal: boolean;
}

export interface Cat {
  x: number[];
  y: number[];
  px: number[];
  py: number[];
  grips: [Grip | null, Grip | null];
  stamina: [number, number];
  steering: End | null;
  target: Point;
  resting: number;
  airFrom: number | null;
  order: number;
  carry: number;
}

export type Outcome =
  | { type: "grip"; end: End; x: number; y: number; goal: boolean }
  | { type: "miss"; end: End }
  | { type: "slip"; end: End }
  | { type: "land"; drop: number };

const indexOf = (end: End) => (end === 0 ? 0 : COUNT - 1);

const near = (solid: Solid, x: number, y: number, margin: number) =>
  x >= solid.box.x0 - margin &&
  x <= solid.box.x1 + margin &&
  y >= solid.box.y0 - margin &&
  y <= solid.box.y1 + margin;

const inside = (points: readonly Point[], x: number, y: number) => {
  let hit = false;

  for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
    const a = points[i];
    const b = points[j];

    if (
      a.y > y !== b.y > y &&
      x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x
    ) {
      hit = !hit;
    }
  }

  return hit;
};

const closest = (solid: Solid, x: number, y: number) => {
  let best = { d2: Infinity, edge: 0, qx: 0, qy: 0 };
  const { points } = solid;

  for (const [i, a] of points.entries()) {
    const b = points[(i + 1) % points.length];
    const ex = b.x - a.x;
    const ey = b.y - a.y;

    const t = Math.max(
      0,
      Math.min(1, ((x - a.x) * ex + (y - a.y) * ey) / (ex * ex + ey * ey))
    );

    const qx = a.x + ex * t;
    const qy = a.y + ey * t;
    const d2 = (x - qx) ** 2 + (y - qy) ** 2;

    if (d2 < best.d2) {
      best = { d2, edge: i, qx, qy };
    }
  }

  return best;
};

export const contactOf = (x: number, y: number, margin = 0): Contact | null => {
  let found: Contact | null = null;

  for (const solid of solids) {
    if (!near(solid, x, y, RADIUS + margin)) {
      continue;
    }

    const { d2, edge, qx, qy } = closest(solid, x, y);
    const d = Math.sqrt(d2);
    const within = inside(solid.points, x, y);

    if (!within && d >= RADIUS + margin) {
      continue;
    }

    const normal = solid.normals[edge];
    const nx = d < 1e-6 ? normal.x : ((within ? -1 : 1) * (x - qx)) / d;
    const ny = d < 1e-6 ? normal.y : ((within ? -1 : 1) * (y - qy)) / d;
    const depth = within ? RADIUS + d : RADIUS - d;

    if (found === null || depth > found.depth) {
      found = {
        depth,
        goal: isGoal(solid),
        nx,
        ny,
        sheer: solid.sheer,
        slick: solid.slick[edge],
        x: qx,
        y: qy,
      };
    }
  }

  return found;
};

export const clearance = (x: number, y: number, range: number) => {
  let best = range;

  for (const solid of solids) {
    if (!near(solid, x, y, range)) {
      continue;
    }

    const d = Math.sqrt(closest(solid, x, y).d2);
    best = Math.min(best, inside(solid.points, x, y) ? -d : d);
  }

  return best;
};

export const createCat = (at: Point): Cat => {
  const x = Array.from({ length: COUNT }, (_, i) => at.x - i * GAP);
  const y = Array.from({ length: COUNT }, () => at.y + RADIUS);

  const pin = (i: number, order: number): Grip => ({
    goal: false,
    ny: 1,
    order,
    slick: false,
    x: x[i],
    y: y[i],
  });

  return {
    airFrom: null,
    carry: 0,
    grips: [pin(0, 2), pin(COUNT - 1, 1)],
    order: 2,
    px: [...x],
    py: [...y],
    resting: 0,
    stamina: [1, 1],
    steering: null,
    target: { x: x[0], y: y[0] },
    x,
    y,
  };
};

export const endAt = (cat: Cat, end: End): Point => {
  const i = indexOf(end);

  return { x: cat.x[i], y: cat.y[i] };
};

export const topOf = (cat: Cat) => Math.max(...cat.y) - RADIUS;

export const centreOf = (cat: Cat): Point => {
  let x = 0;
  let y = 0;

  for (let i = 0; i < COUNT; i += 1) {
    x += cat.x[i];
    y += cat.y[i];
  }

  return { x: x / COUNT, y: y / COUNT };
};

const other = (end: End): End => (end === 0 ? 1 : 0);

export const older = (cat: Cat): End => {
  const [head, tail] = cat.grips;

  if (head === null || tail === null) {
    return head === null ? 0 : 1;
  }

  return head.order < tail.order ? 0 : 1;
};

export const aim = (cat: Cat, at: Point) => {
  cat.target = { x: at.x, y: at.y };
};

const landed = (cat: Cat, events: Outcome[]) => {
  if (cat.airFrom !== null) {
    const drop = cat.airFrom - topOf(cat);
    cat.airFrom = null;

    if (drop > FALL) {
      events.push({ drop, type: "land" });
    }
  }
};

const grip = (cat: Cat, end: End, contact: Contact, events: Outcome[]) => {
  const i = indexOf(end);
  const x = contact.x + contact.nx * RADIUS;
  const y = contact.y + contact.ny * RADIUS;
  cat.x[i] = x;
  cat.y[i] = y;
  cat.px[i] = x;
  cat.py[i] = y;
  cat.order += 1;
  cat.grips[end] = {
    goal: contact.goal,
    ny: contact.ny,
    order: cat.order,
    slick: contact.slick,
    x,
    y,
  };
  landed(cat, events);
  events.push({ end, goal: contact.goal, type: "grip", x, y });
};

const touchOf = (cat: Cat, end: End) => {
  const i = indexOf(end);
  const contact = contactOf(cat.x[i], cat.y[i], GRAB);

  return contact === null || contact.sheer ? null : contact;
};

export const release = (cat: Cat): Outcome[] => {
  const end = cat.steering;

  if (end === null) {
    return [];
  }

  cat.steering = null;
  const contact = touchOf(cat, end);
  const events: Outcome[] = [];

  if (contact === null) {
    events.push({ end, type: "miss" });
  } else {
    grip(cat, end, contact, events);
  }

  return events;
};

export const pick = (cat: Cat, at: Point): End => {
  const d = (end: End) => {
    const p = endAt(cat, end);

    return (p.x - at.x) ** 2 + (p.y - at.y) ** 2;
  };

  const closer: End = d(0) <= d(1) ? 0 : 1;
  const far = other(closer);

  const stranded =
    cat.grips[closer] !== null &&
    cat.grips[far] === null &&
    touchOf(cat, far) === null;

  return stranded ? far : closer;
};

export const hold = (cat: Cat, end: End) => {
  const anchor = other(end);

  if (cat.steering !== null) {
    return false;
  }

  if (cat.grips[end] !== null && cat.grips[anchor] === null) {
    const contact = touchOf(cat, anchor);

    if (contact === null) {
      return false;
    }

    grip(cat, anchor, contact, []);
  }

  cat.grips[end] = null;
  cat.steering = end;
  cat.target = endAt(cat, end);
  cat.resting = 0;

  return true;
};

export const drainOf = (held: Grip) => {
  const limit = held.slick ? 0.98 : 0.7;

  if (held.goal || held.ny >= limit) {
    return 0;
  }

  return 0.35 * (limit - held.ny) * (held.slick ? 1.8 : 1);
};

const pair = (
  cat: Cat,
  pinned: readonly boolean[],
  [i, j]: readonly [number, number],
  rest: number,
  stiff: number
) => {
  const dx = cat.x[j] - cat.x[i];
  const dy = cat.y[j] - cat.y[i];
  const d = Math.hypot(dx, dy) || 1e-6;
  const wi = pinned[i] ? 0 : 1;
  const wj = pinned[j] ? 0 : 1;
  const sum = wi + wj;

  if (sum === 0) {
    return;
  }

  const k = ((d - rest) / d / sum) * stiff;
  cat.x[i] += dx * k * wi;
  cat.y[i] += dy * k * wi;
  cat.x[j] -= dx * k * wj;
  cat.y[j] -= dy * k * wj;
};

const bend = (cat: Cat, pinned: readonly boolean[]) => {
  for (let i = 0; i < COUNT - 2; i += 1) {
    const d = Math.hypot(cat.x[i + 2] - cat.x[i], cat.y[i + 2] - cat.y[i]);

    if (d < BEND) {
      pair(cat, pinned, [i, i + 2], BEND, 1);
    }

    pair(cat, pinned, [i, i + 2], GAP * 2, SPRING);
  }
};

const sweep = (cat: Cat, pinned: readonly boolean[], from: End) => {
  for (let k = 1; k < COUNT; k += 1) {
    const i = from === 0 ? k : COUNT - 1 - k;
    const j = from === 0 ? k - 1 : COUNT - k;

    if (pinned[i]) {
      continue;
    }

    const dx = cat.x[i] - cat.x[j];
    const dy = cat.y[i] - cat.y[j];
    const d = Math.hypot(dx, dy) || 1e-6;
    cat.x[i] = cat.x[j] + (dx / d) * GAP;
    cat.y[i] = cat.y[j] + (dy / d) * GAP;
  }
};

const solve = (cat: Cat, pinned: readonly boolean[]) => {
  const steer = cat.steering;

  if (steer !== null && pinned[indexOf(other(steer))]) {
    sweep(cat, pinned, steer);
    sweep(cat, pinned, other(steer));
  } else {
    for (let i = 0; i < COUNT - 1; i += 1) {
      pair(cat, pinned, [i, i + 1], GAP, 1);
    }
  }

  bend(cat, pinned);
};

const collide = (cat: Cat, pinned: readonly boolean[]) => {
  for (let i = 0; i < COUNT; i += 1) {
    if (pinned[i]) {
      continue;
    }

    const contact = contactOf(cat.x[i], cat.y[i]);

    if (contact === null) {
      continue;
    }

    cat.x[i] += contact.nx * contact.depth;
    cat.y[i] += contact.ny * contact.depth;
  }
};

const rub = (cat: Cat, pinned: readonly boolean[]) => {
  const drag = cat.grips.some(Boolean) ? 0.9 : 0.97;

  for (let i = 0; i < COUNT; i += 1) {
    if (pinned[i]) {
      continue;
    }

    const contact = contactOf(cat.x[i], cat.y[i], 1);

    if (contact === null) {
      continue;
    }

    const vx = cat.x[i] - cat.px[i];
    const vy = cat.y[i] - cat.py[i];
    const vn = vx * contact.nx + vy * contact.ny;
    const keep = contact.slick ? 0.995 : drag;
    const tx = (vx - vn * contact.nx) * keep;
    const ty = (vy - vn * contact.ny) * keep;
    const bounce = Math.max(0, vn);
    cat.px[i] = cat.x[i] - tx - bounce * contact.nx;
    cat.py[i] = cat.y[i] - ty - bounce * contact.ny;
  }
};

const move = (cat: Cat, pinned: readonly boolean[]) => {
  const held = cat.grips.some(Boolean);
  const fall = -GRAVITY * (held ? HELD : 1) * STEP * STEP;

  for (let i = 0; i < COUNT; i += 1) {
    if (pinned[i]) {
      continue;
    }

    let dx = (cat.x[i] - cat.px[i]) * 0.998;
    let dy = (cat.y[i] - cat.py[i]) * 0.998 + fall;
    const size = Math.hypot(dx, dy);

    if (size > LIMIT) {
      dx = (dx / size) * LIMIT;
      dy = (dy / size) * LIMIT;
    }

    cat.px[i] = cat.x[i];
    cat.py[i] = cat.y[i];
    cat.x[i] += dx;
    cat.y[i] += dy;
  }

  if (cat.steering === null) {
    return;
  }

  const i = indexOf(cat.steering);
  const dx = cat.target.x - cat.px[i];
  const dy = cat.target.y - cat.py[i];
  const d = Math.hypot(dx, dy);

  if (held) {
    const s = d < 1e-6 ? 0 : Math.min(d, SPEED * STEP) / d;
    cat.x[i] = cat.px[i] + dx * s;
    cat.y[i] = cat.py[i] + dy * s;

    return;
  }

  const s = d < 1e-6 ? 0 : Math.min(d, WRIGGLE * STEP) / d;
  const share = 1 / (COUNT - 1);

  for (let j = 0; j < COUNT; j += 1) {
    const k = j === i ? s : -s * share;
    cat.x[j] += dx * k;
    cat.y[j] += dy * k;
    cat.px[j] += dx * k;
    cat.py[j] += dy * k;
  }
};

const tire = (cat: Cat, events: Outcome[]) => {
  const both = cat.grips.every(Boolean);

  for (const end of ends) {
    const held = cat.grips[end];

    if (held === null) {
      cat.stamina[end] = Math.min(1, cat.stamina[end] + REFILL * STEP);
      continue;
    }

    const drain = drainOf(held) * (both ? 0.5 : 1);
    cat.stamina[end] =
      drain === 0
        ? Math.min(1, cat.stamina[end] + REFILL * STEP)
        : cat.stamina[end] - drain * STEP;

    if (cat.stamina[end] <= 0) {
      cat.stamina[end] = 0;
      cat.grips[end] = null;
      events.push({ end, type: "slip" });

      if (!cat.grips.some(Boolean)) {
        cat.airFrom = topOf(cat);
      }
    }
  }
};

const settle = (cat: Cat, events: Outcome[]) => {
  if (cat.steering !== null || cat.grips.some(Boolean)) {
    cat.resting = 0;

    return;
  }

  const speed = Math.max(
    ...cat.x.map((x, i) => Math.hypot(x - cat.px[i], cat.y[i] - cat.py[i]))
  );

  cat.resting = speed < STILL ? cat.resting + STEP : 0;

  if (cat.resting < REST) {
    return;
  }

  const touching = ends
    .flatMap((end) => {
      const contact = touchOf(cat, end);

      return contact === null ? [] : [{ contact, end }];
    })
    .toSorted((a, b) => b.contact.ny - a.contact.ny);

  if (touching.length > 0) {
    grip(cat, touching[0].end, touching[0].contact, events);
  }
};

const advance = (cat: Cat, events: Outcome[]) => {
  const pinned = Array.from({ length: COUNT }, (_, i) =>
    ends.some((end) => indexOf(end) === i && cat.grips[end] !== null)
  );

  for (const end of ends) {
    const held = cat.grips[end];

    if (held !== null) {
      const i = indexOf(end);
      cat.x[i] = held.x;
      cat.y[i] = held.y;
      cat.px[i] = held.x;
      cat.py[i] = held.y;
    }
  }

  const wasHeld = cat.grips.some(Boolean);
  move(cat, pinned);

  for (let round = 0; round < ROUNDS; round += 1) {
    solve(cat, pinned);
    collide(cat, pinned);
  }

  rub(cat, pinned);
  tire(cat, events);

  if (wasHeld && !cat.grips.some(Boolean) && cat.airFrom === null) {
    cat.airFrom = topOf(cat);
  }

  settle(cat, events);
};

export const step = (cat: Cat, dt: number): Outcome[] => {
  const events: Outcome[] = [];
  cat.carry = Math.min(cat.carry + dt, STEP * 24);

  while (cat.carry >= STEP) {
    cat.carry -= STEP;
    advance(cat, events);
  }

  return events;
};
