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

const cutOff = () =>
  new Response(
    new ReadableStream({
      start: (controller) => {
        controller.error(new TypeError("terminated"));
      },
    })
  );

const unavailable = () => new Response(null, { status: 503 });

describe("google font", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("retries a dropped connection, an error reply or a cut-off body", async () => {
    const fetch = stubFetch([
      drop,
      () => new Response(sheet),
      unavailable,
      cutOff,
      () => new Response(new Uint8Array([1, 2, 3])),
    ]);

    const font = await loadGoogleFont("Shippori+Mincho:wght@700", "水");

    assert.deepEqual([...new Uint8Array(font)], [1, 2, 3]);
    assert.equal(fetch.mock.calls.length, 5);
  });

  it("fails after three dropped connections", async () => {
    const fetch = stubFetch([drop, drop, drop]);

    await assert.rejects(
      loadGoogleFont("Shippori+Mincho:wght@700", "水"),
      /fetch failed/u
    );
    assert.equal(fetch.mock.calls.length, 3);
  });

  it("retries a rate limit but gives up on a missing font at once", async () => {
    const fetch = stubFetch([
      () => new Response(null, { status: 429 }),
      () => new Response(sheet),
      () => new Response(null, { status: 404 }),
    ]);

    await assert.rejects(
      loadGoogleFont("Shippori+Mincho:wght@700", "水"),
      /answered 404/u
    );
    assert.equal(fetch.mock.calls.length, 3);
  });

  it("names the status when every reply is an error", async () => {
    stubFetch([unavailable, unavailable, unavailable]);

    await assert.rejects(
      loadGoogleFont("Shippori+Mincho:wght@700", "水"),
      /answered 503/u
    );
  });
});
