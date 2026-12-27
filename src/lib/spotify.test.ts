import assert from "node:assert/strict";

import { afterEach, beforeEach, describe, it, vi } from "vite-plus/test";
import { z } from "zod";

import type { SongRequest } from "./song-requests";
import { canAutoQueue, queueOnSpotify, spotifyTrackUri } from "./spotify";

const account = new Map<string, string>();
const calls: string[] = [];
let queueStatus = 204;
let disconnectDuringRefresh = false;

const request = (extra: Partial<SongRequest> = {}): SongRequest => ({
  at: 0,
  from: "",
  id: "a",
  song: "Plastic Love - Mariya Takeuchi",
  ...extra,
});

const redisReply = (command: string[]) => {
  const [name, , ...rest] = command;

  if (name === "HMGET") {
    return rest.map((field) => account.get(field) ?? null);
  }

  if (name === "HSET") {
    for (let i = 0; i < rest.length; i += 2) {
      account.set(rest[i] ?? "", rest[i + 1] ?? "");
    }

    return rest.length / 2;
  }

  if (name === "EVAL") {
    const refresh = rest[2] ?? "";
    const fields = rest.slice(3);

    if (account.get("refresh") !== refresh) {
      return 0;
    }

    for (let i = 0; i < fields.length; i += 2) {
      account.set(fields[i] ?? "", fields[i + 1] ?? "");
    }

    return 1;
  }

  throw new Error(`Unexpected Redis command ${name ?? ""}`);
};

const respond = async (url: URL, init?: RequestInit) => {
  calls.push(
    `${init?.method ?? "GET"} ${url.origin}${url.pathname}${url.search}`
  );

  if (url.hostname === "redis.test") {
    const commands = z
      .array(z.array(z.string()))
      .parse(JSON.parse(z.string().parse(init?.body)));

    return await Promise.resolve(
      Response.json(
        commands.map((command) => ({ result: redisReply(command) }))
      )
    );
  }

  if (url.pathname === "/api/token") {
    if (disconnectDuringRefresh) {
      account.clear();
    }

    return await Promise.resolve(
      Response.json({ access_token: "fresh", expires_in: 3600 })
    );
  }

  if (url.pathname === "/v1/search") {
    return await Promise.resolve(
      Response.json({ tracks: { items: [{ uri: "spotify:track:found" }] } })
    );
  }

  return await Promise.resolve(new Response(null, { status: queueStatus }));
};

describe("Spotify queue", () => {
  beforeEach(() => {
    account.clear();
    calls.length = 0;
    queueStatus = 204;
    disconnectDuringRefresh = false;
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "token");
    vi.stubEnv("SPOTIFY_CLIENT_ID", "id");
    vi.stubEnv("SPOTIFY_CLIENT_SECRET", "secret");
    vi.spyOn(globalThis, "fetch").mockImplementation(
      async (input, init) =>
        await respond(
          new URL(input instanceof Request ? input.url : input),
          init
        )
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("reads Spotify track links and ignores everything else", () => {
    const id = "1234567890abcdefABCDEF";

    assert.equal(
      spotifyTrackUri(`https://open.spotify.com/track/${id}?si=abc`),
      `spotify:track:${id}`
    );
    assert.equal(
      spotifyTrackUri(`https://open.spotify.com/intl-ja/track/${id}`),
      `spotify:track:${id}`
    );
    assert.equal(spotifyTrackUri(`https://open.spotify.com/album/${id}`), null);
    assert.equal(spotifyTrackUri(`https://evil.test/track/${id}`), null);
    assert.equal(canAutoQueue(request()), false);
    assert.equal(
      canAutoQueue(request({ song: `https://open.spotify.com/track/${id}` })),
      true
    );
  });

  it("refreshes an expired token, finds the picked song, and queues it", async () => {
    account.set("refresh", "refresh-token");
    account.set("access", "old");
    account.set("expires", "0");

    const result = await queueOnSpotify(
      request({
        track: {
          art: "https://is1-ssl.mzstatic.com/a.jpg",
          artist: "Mariya Takeuchi",
          title: "Plastic Love",
        },
      })
    );

    assert.deepEqual(result, { status: "queued", uri: "spotify:track:found" });
    assert.equal(account.get("access"), "fresh");
    assert.ok(
      calls.includes(
        "GET https://api.spotify.com/v1/search?limit=1&q=Plastic+Love+Mariya+Takeuchi&type=track"
      )
    );
    assert.ok(
      calls.includes(
        "POST https://api.spotify.com/v1/me/player/queue?uri=spotify%3Atrack%3Afound"
      )
    );
  });

  it("keeps a fresh token and skips the search for Spotify links", async () => {
    account.set("refresh", "refresh-token");
    account.set("access", "still-good");
    account.set("expires", String(Date.now() + 3_600_000));

    const result = await queueOnSpotify(
      request({ song: "https://open.spotify.com/track/1234567890abcdefABCDEF" })
    );

    assert.equal(result.status, "queued");
    assert.equal(
      calls.some(
        (call) => call.includes("/api/token") || call.includes("/v1/search")
      ),
      false
    );
  });

  it("reports when nothing is playing or Spotify isn't connected", async () => {
    const disconnected = await queueOnSpotify(request());
    assert.equal(disconnected.status, "disconnected");

    account.set("refresh", "refresh-token");
    queueStatus = 404;

    const idle = await queueOnSpotify(request());
    assert.equal(idle.status, "idle");
  });

  it("doesn't bring the account back when you disconnect mid-refresh", async () => {
    account.set("refresh", "refresh-token");
    account.set("expires", "0");
    disconnectDuringRefresh = true;

    await queueOnSpotify(request());

    assert.equal(account.size, 0);
  });
});
