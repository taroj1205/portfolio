import assert from "node:assert/strict";

import { afterEach, describe, it, vi } from "vite-plus/test";

import { loadGoogleFont } from "./google-font";

const sheet = `@font-face { src: url(https://fonts.gstatic.test/a.ttf) format('truetype'); }`;

const stubFetch = (replies: (() => Response)[]) => {
  const fetch = vi.spyOn(globalThis, "fetch");

  for (const reply of replies) {
    fetch.mockImplementationOnce(async () => await Promise.resolve(reply()));
  }

  return fetch;
};

const drop = () => {
  throw new TypeError("fetch failed");
};

describe("google font", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("retries a dropped connection or an error reply before giving up", async () => {
    const fetch = stubFetch([
      drop,
      () => new Response(sheet),
      () => new Response(null, { status: 503 }),
      () => new Response(new Uint8Array([1, 2, 3])),
    ]);

    const font = await loadGoogleFont("Shippori+Mincho:wght@700", "水");

    assert.deepEqual([...new Uint8Array(font)], [1, 2, 3]);
    assert.equal(fetch.mock.calls.length, 4);
  });

  it("fails after three dropped connections", async () => {
    const fetch = stubFetch([drop, drop, drop]);

    await assert.rejects(
      loadGoogleFont("Shippori+Mincho:wght@700", "水"),
      /fetch failed/u
    );
    assert.equal(fetch.mock.calls.length, 3);
  });
});
