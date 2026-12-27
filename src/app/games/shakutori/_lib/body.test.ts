import assert from "node:assert/strict";

import { describe, it } from "vite-plus/test";

import {
  COUNT,
  GAP,
  RADIUS,
  aim,
  centreOf,
  clearance,
  createCat,
  drainOf,
  hold,
  release,
  step,
} from "./body";
import type { Cat, Outcome } from "./body";
import { createBot } from "./bot";
import { START, solids } from "./course";

const DT = 1 / 60;

const hang = (): Cat => {
  const cat = createCat(START);
  const x = -140 + RADIUS;

  for (let i = 0; i < COUNT; i += 1) {
    cat.x[i] = x;
    cat.y[i] = 300 - i * GAP;
    cat.px[i] = cat.x[i];
    cat.py[i] = cat.y[i];
  }

  cat.grips = [{ goal: false, ny: 0, order: 3, slick: false, x, y: 300 }, null];

  return cat;
};

const run = (cat: Cat, seconds: number) => {
  const events: Outcome[] = [];

  for (let t = 0; t < seconds; t += DT) {
    events.push(...step(cat, DT));
  }

  return events;
};

describe("the course", () => {
  it("has every edge normal pointing away from its own solid", () => {
    for (const solid of solids) {
      for (const [i, a] of solid.points.entries()) {
        const b = solid.points[(i + 1) % solid.points.length];
        const n = solid.normals[i];
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const inside = clearance(mid.x - n.x * 4, mid.y - n.y * 4, 50);
        assert.ok(inside < 0, `${solid.kind} edge ${i} inward`);
      }
    }
  });
});

describe("grip", () => {
  it("tires on walls and faster under eaves, but never on a floor or the jewel", () => {
    const grip = { goal: false, order: 1, x: 0, y: 0 };
    const floor = drainOf({ ...grip, ny: 1, slick: false });
    const wall = drainOf({ ...grip, ny: 0, slick: false });
    const ceiling = drainOf({ ...grip, ny: -1, slick: false });
    const tiles = drainOf({ ...grip, ny: 0.85, slick: true });
    assert.equal(floor, 0);
    assert.equal(drainOf({ ...grip, ny: 1, slick: true }), 0);
    assert.ok(1 / wall > 3 && 1 / wall < 5, `a wall holds ${1 / wall}s`);
    assert.ok(1 / ceiling < 2, `an eave holds ${1 / ceiling}s`);
    assert.ok(tiles > 0 && tiles < wall, `${tiles}`);
    assert.equal(drainOf({ ...grip, goal: true, ny: -1, slick: true }), 0);
  });

  it("lets a cat hanging from a wall slip and fall within a few seconds", () => {
    const cat = hang();
    const events = run(cat, 6);
    const slip = events.findIndex((event) => event.type === "slip");
    assert.ok(slip !== -1);
    assert.ok(events.slice(slip).some((event) => event.type === "land"));
  });

  it("keeps a cat resting on the floor held for as long as it likes", () => {
    const cat = createCat(START);
    const events = run(cat, 30);
    assert.equal(
      events.some((event) => event.type === "slip"),
      false
    );
    assert.ok(cat.grips.every(Boolean));
  });

  it("only grabs when the paw is touching something", () => {
    const cat = createCat(START);
    assert.ok(hold(cat, 0));
    aim(cat, { x: START.x + 40, y: 120 });
    run(cat, 0.5);
    assert.deepEqual(release(cat), [{ end: 0, type: "miss" }]);
    assert.ok(hold(cat, 0));
    aim(cat, { x: START.x + 60, y: RADIUS });
    run(cat, 0.6);
    assert.equal(release(cat)[0]?.type, "grip");
  });

  it("never lets go of the last paw while the other one touches nothing", () => {
    const cat = hang();

    for (let i = 0; i < COUNT; i += 1) {
      cat.x[i] = -130 + i * GAP;
      cat.y[i] = 300;
    }

    assert.equal(hold(cat, 0), false);
    assert.ok(hold(cat, 1));
  });

  it("plants a paw resting on something before moving the other", () => {
    const cat = hang();
    assert.ok(hold(cat, 0));
    assert.ok(cat.grips[1]);
    assert.equal(cat.steering, 0);
  });
});

describe("a falling cat", () => {
  it("can wriggle but cannot climb the air", () => {
    const cat = hang();
    cat.grips = [null, null];

    for (let i = 0; i < COUNT; i += 1) {
      cat.x[i] = -900;
      cat.px[i] = -900;
    }

    const start = centreOf(cat).y;
    assert.ok(hold(cat, 0));

    for (let t = 0; t < 0.4; t += DT) {
      aim(cat, { x: cat.x[0], y: cat.y[0] + 300 });
      step(cat, DT);
    }

    assert.ok(centreOf(cat).y < start - 90, `${centreOf(cat).y}`);
  });
});

describe("the demo climber", () => {
  it("reaches the jewel, so the whole course can be climbed", () => {
    const cat = createCat(START);
    const bot = createBot();
    let reached = -1;

    for (let i = 0; i < 60 * 300 && reached < 0; i += 1) {
      const events = [...bot.tick(cat, DT), ...step(cat, DT)];

      if (events.some((event) => event.type === "grip" && event.goal)) {
        reached = i * DT;
      }
    }

    assert.ok(reached > 0, "never reached the jewel");
  });
});
