import assert from "node:assert/strict";

import { afterEach, describe, it, vi } from "vite-plus/test";

import { METRE, SUMMIT } from "./course";
import { resultOf } from "./result";
import type { Result } from "./result";
import { fresh, loadSave, settle } from "./save";
import type { Save } from "./save";

const play = (save: Save, result: Result, at = 1000) =>
  settle(save, {
    at,
    fallen: 120,
    grips: 30,
    longest: 80,
    result,
    seconds: 90,
  });

describe("shakutori save", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("an older or partial save fills in every field instead of resetting", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => JSON.stringify({ best: 92, runs: 3 }),
    });
    assert.deepEqual(loadSave(), { ...fresh, best: 92, runs: 3 });
  });

  it("keeps the totals a player profile would need", () => {
    const first = play(fresh, resultOf(9 * METRE, false, 90, 2), 5000).save;
    const second = play(first, resultOf(SUMMIT, true, 90, 4), 9000).save;
    assert.deepEqual(second, {
      best: 235,
      clears: 1,
      fallen: 240,
      falls: 6,
      fastest: 900,
      firstPlayed: 5000,
      grips: 60,
      lastPlayed: 9000,
      longest: 80,
      runs: 2,
      seconds: 180,
      top: 8,
    });
  });

  it("flags a new best and a faster clear, but never on the first try", () => {
    const first = play(fresh, resultOf(SUMMIT, true, 300, 0));
    assert.equal(first.record, false);
    assert.equal(first.faster, false);
    const slower = play(first.save, resultOf(SUMMIT, true, 400, 0));
    assert.equal(slower.faster, false);
    assert.equal(slower.save.fastest, 3000);
    const quicker = play(slower.save, resultOf(SUMMIT, true, 200, 0));
    assert.equal(quicker.faster, true);
    assert.equal(quicker.save.fastest, 2000);
    const fresher = play(fresh, resultOf(2 * METRE, false, 10, 0));
    const higher = play(fresher.save, resultOf(5 * METRE, false, 10, 0));
    assert.equal(higher.record, true);
  });
});
