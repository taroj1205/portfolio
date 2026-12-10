import assert from "node:assert/strict";

import { describe, it } from "vite-plus/test";

import { METRE, SUMMIT } from "./course";
import {
  beats,
  nextOf,
  queryOf,
  readResult,
  resultOf,
  shareOf,
  stageOf,
  timeText,
} from "./result";
import type { Result } from "./result";

const roundTrip = (result: Result) =>
  readResult(Object.fromEntries(new URLSearchParams(queryOf(result))));

describe("share links", () => {
  it("round-trip a climb and a clear", () => {
    const climb = resultOf(12.34 * METRE, false, 80, 3);
    assert.equal(climb.tenths, 123);
    assert.equal(climb.time, 0);
    assert.deepEqual(roundTrip(climb), climb);
    const clear = resultOf(SUMMIT, true, 154.26, 7);
    assert.equal(clear.time, 1543);
    assert.deepEqual(roundTrip(clear), clear);
  });

  it("reject broken and tampered links", () => {
    const bad = [
      {},
      { h: "120" },
      { f: "1" },
      { f: "1", h: "" },
      { f: "1", h: "012" },
      { f: "1", h: "-5" },
      { f: "1", h: "1e2" },
      { f: "1", h: "236" },
      { f: "-1", h: "120" },
      { c: "900", f: "1", h: "120" },
      { c: "", f: "1", h: "235" },
      { c: "0", f: "1", h: "235" },
      { c: "60000", f: "1", h: "235" },
    ];

    for (const params of bad) {
      assert.equal(readResult(params), null, JSON.stringify(params));
    }
  });
});

describe("ranking", () => {
  it("puts any clear above any climb, then the faster clear and the higher climb", () => {
    const low = resultOf(3 * METRE, false, 30, 0);
    const high = resultOf(15 * METRE, false, 300, 9);
    const slow = resultOf(SUMMIT, true, 400, 0);
    const fast = resultOf(SUMMIT, true, 200, 12);
    assert.equal(beats(high, low), 1);
    assert.equal(beats(low, high), -1);
    assert.equal(beats(slow, high), 1);
    assert.equal(beats(fast, slow), 1);
    assert.equal(beats(fast, fast), 0);
  });

  it("names the stage reached and only the jewel counts as the summit", () => {
    assert.equal(stageOf(0, false).name.en, "Back alley");
    assert.equal(stageOf(41, false).name.en, "Fence top");
    assert.equal(stageOf(235, false).name.en, "The spire");
    assert.equal(stageOf(235, true).name.en, "The jewel");
    assert.equal(nextOf(41, false)?.stage.name.en, "Roof tiles");
    assert.equal(nextOf(235, true), null);
  });

  it("writes times as minutes and tenths", () => {
    assert.equal(timeText(0), "0:00.0");
    assert.equal(timeText(1543), "2:34.3");
    assert.equal(timeText(6005), "10:00.5");
  });
});

describe("share text", () => {
  it("carries the game's own hashtags in both languages", () => {
    const result = resultOf(SUMMIT, true, 154.26, 7);
    const ja = shareOf(result, "https://example.com", "ja");
    const en = shareOf(result, "https://example.com", "en");
    assert.match(ja.text, /#尺取ねこ$/u);
    assert.match(en.text, /#尺取ねこ #Inchcat$/u);
    assert.match(ja.text, /2:34\.3で宝珠にとどいた/u);
    assert.equal(
      ja.url,
      "https://example.com/games/shakutori?f=7&h=235&c=1543&l=ja"
    );
    assert.equal(
      en.image,
      "https://example.com/games/shakutori/og?f=7&h=235&c=1543&l=en"
    );
  });
});
