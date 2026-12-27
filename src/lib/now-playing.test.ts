import assert from "node:assert/strict";
import { AsyncLocalStorage } from "node:async_hooks";

import { afterEach, beforeEach, describe, it, vi } from "vite-plus/test";

Reflect.set(globalThis, "AsyncLocalStorage", AsyncLocalStorage);

const { readNowPlaying } = await import("./now-playing");

const spotifyTrack = (name: string) => ({
  album: { images: [{ url: `https://i.scdn.co/${name}.jpg` }], name: "Album" },
  artists: [{ name: "Mariya Takeuchi" }],
  external_urls: { spotify: `https://open.spotify.com/track/${name}` },
  name,
});

let spotifyNow: Response | null = null;

const respond = (url: URL) => {
  if (url.hostname === "redis.test") {
    return Response.json([
      { result: ["token", String(Date.now() + 3_600_000), "refresh"] },
    ]);
  }

  if (url.pathname.endsWith("/currently-playing")) {
    return spotifyNow ?? new Response(null, { status: 204 });
  }

  return Response.json({
    items: [
      {
        played_at: "2026-12-27T09:00:00Z",
        track: spotifyTrack("Plastic Love"),
      },
      { played_at: "2026-12-27T08:50:00Z", track: spotifyTrack("September") },
    ],
  });
};

const history = [
  ["Plastic Love", false, Date.parse("2026-12-27T09:00:00Z")],
  ["September", false, Date.parse("2026-12-27T08:50:00Z")],
];

const summary = async () => {
  const tracks = await readNowPlaying();

  return tracks.map(({ name, playedAt, playing }) => [name, playing, playedAt]);
};

describe("now playing", () => {
  beforeEach(() => {
    spotifyNow = null;
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "token");
    vi.stubEnv("SPOTIFY_CLIENT_ID", "id");
    vi.stubEnv("SPOTIFY_CLIENT_SECRET", "secret");
    vi.spyOn(globalThis, "fetch").mockImplementation(
      async (input) =>
        await Promise.resolve(
          respond(new URL(input instanceof Request ? input.url : input))
        )
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("puts the playing song first without repeating it from history", async () => {
    spotifyNow = Response.json({
      currently_playing_type: "track",
      is_playing: true,
      item: spotifyTrack("Plastic Love"),
    });

    const tracks = await readNowPlaying();

    assert.deepEqual(tracks[0], {
      album: "Album",
      art: "https://i.scdn.co/Plastic Love.jpg",
      artist: "Mariya Takeuchi",
      name: "Plastic Love",
      playedAt: null,
      playing: true,
      url: "https://open.spotify.com/track/Plastic Love",
    });
    assert.deepEqual(
      tracks.map(({ name }) => name),
      ["Plastic Love", "September"]
    );
  });

  it("lists the last songs when paused, idle, or playing a podcast", async () => {
    spotifyNow = Response.json({
      currently_playing_type: "track",
      is_playing: false,
      item: spotifyTrack("Ride on Time"),
    });
    assert.deepEqual(await summary(), history);

    spotifyNow = Response.json({
      currently_playing_type: "episode",
      is_playing: true,
      item: null,
    });
    assert.deepEqual(await summary(), history);

    spotifyNow = null;
    assert.deepEqual(await summary(), history);
  });
});
