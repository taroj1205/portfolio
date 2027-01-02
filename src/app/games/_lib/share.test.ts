import assert from "node:assert/strict";

import { describe, it } from "vite-plus/test";

import { ogUrl } from "./share";

describe("og image url", () => {
  it("a card with no result uses the image built for its language", () => {
    assert.equal(
      ogUrl("mizukiri", new URLSearchParams({ l: "en" })),
      "/games/mizukiri/og/en"
    );
  });

  it("a shared result keeps its query on the rendered route", () => {
    assert.equal(
      ogUrl("kingyo", new URLSearchParams({ f: "10.1.0.0.0.1.0", l: "ja" })),
      "/games/kingyo/og?f=10.1.0.0.0.1.0&l=ja"
    );
  });
});
