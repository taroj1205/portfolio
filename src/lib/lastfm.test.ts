import assert from "node:assert/strict";

import { afterEach, beforeEach, describe, it, vi } from "vite-plus/test";

import { getRecentTracks } from "./lastfm";

const cover = "https://lastfm.freetls.fastly.net/i/u/300x300/large.jpg";

const scrobble = (name: string) => ({
  album: { "#text": "Album" },
  artist: { "#text": "Artist" },
  date: { uts: "1766800000" },
  image: [
    { "#text": "https://lastfm.freetls.fastly.net/i/u/34s/small.jpg" },
    { "#text": cover },
  ],
  name,
  url: `https://www.last.fm/music/Artist/_/${name}`,
});

interface Scrobble extends Omit<ReturnType<typeof scrobble>, "date"> {
  "@attr"?: { nowplaying: "true" };
  date?: { uts: string };
}

const respond = (body: { recenttracks: { track: Scrobble | Scrobble[] } }) => {
  vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json(body));
};

describe("Last.fm recent tracks", () => {
  beforeEach(() => {
    vi.stubEnv("LASTFM_USER", "someone");
    vi.stubEnv("LASTFM_API_KEY", "key");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("marks the track playing now and keeps the largest cover", async () => {
    const { date: _, ...playing } = scrobble("Now");
    respond({
      recenttracks: {
        track: [
          { ...playing, "@attr": { nowplaying: "true" } },
          scrobble("Before"),
        ],
      },
    });

    const [now, before] = (await getRecentTracks()) ?? [];

    assert.deepEqual(now, {
      album: "Album",
      art: cover,
      artist: "Artist",
      name: "Now",
      playedAt: null,
      playing: true,
      url: "https://www.last.fm/music/Artist/_/Now",
    });
    assert.equal(before?.playing, false);
    assert.equal(before?.playedAt, 1_766_800_000_000);
  });

  it("reads a single track object and drops the blank star cover", async () => {
    respond({
      recenttracks: {
        track: {
          ...scrobble("Only"),
          image: [
            {
              "#text":
                "https://lastfm.freetls.fastly.net/i/u/300x300/2a96cbd8b46e442fc41c2b86b821562f.png",
            },
          ],
        },
      },
    });

    const tracks = await getRecentTracks();

    assert.equal(tracks?.length, 1);
    assert.equal(tracks[0]?.art, null);
  });

  it("keeps the current track and five before it", async () => {
    respond({
      recenttracks: {
        track: Array.from({ length: 7 }, (_, i) => scrobble(`Track ${i}`)),
      },
    });

    const tracks = await getRecentTracks();

    assert.deepEqual(
      tracks?.map(({ name }) => name),
      ["Track 0", "Track 1", "Track 2", "Track 3", "Track 4", "Track 5"]
    );
  });

  it("shows nothing when Last.fm answers with an error", async () => {
    vi.spyOn(console, "error").mockReturnValue(undefined);
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      Response.json({ error: 29, message: "Rate limit exceeded" })
    );

    assert.equal(await getRecentTracks(), null);
  });
});
