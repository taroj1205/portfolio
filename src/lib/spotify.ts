import { randomUUID } from "node:crypto";

import { z } from "zod";

import { redis } from "./redis";
import type { SongRequest } from "./song-requests";

const ACCOUNT = "listen:spotify";
const AUTO = "listen:auto";
const STATE = "listen:spotify:state:";
const STATE_SECONDS = 600;
const EARLY_REFRESH_MS = 60_000;

const READ_SCOPES = [
  "user-read-currently-playing",
  "user-read-recently-played",
];

const SCOPES = ["user-modify-playback-state", ...READ_SCOPES].join(" ");

const tokens = z.object({
  access_token: z.string(),
  expires_in: z.number(),
  refresh_token: z.string().optional(),
  scope: z.string().optional(),
});

const login = z.object({ back: z.string(), redirectUri: z.string() });

const spotifyTrack = z
  .object({
    album: z.object({
      images: z.array(z.object({ url: z.string() })),
      name: z.string(),
    }),
    artists: z.array(z.object({ name: z.string() })),
    external_urls: z.object({ spotify: z.string() }),
    name: z.string(),
  })
  .transform((track) => ({
    album: track.album.name,
    art: track.album.images[0]?.url ?? null,
    artist: track.artists.map(({ name }) => name).join(", "),
    name: track.name,
    url: track.external_urls.spotify,
  }));

const playing = z.object({
  currently_playing_type: z.string(),
  is_playing: z.boolean(),
  item: spotifyTrack.nullable().catch(null),
});

const recent = z.object({
  items: z.array(z.object({ played_at: z.string(), track: spotifyTrack })),
});

const search = z.object({
  tracks: z.object({ items: z.array(z.object({ uri: z.string() })) }),
});

const credentials = () => {
  const id = process.env.SPOTIFY_CLIENT_ID ?? "";
  const secret = process.env.SPOTIFY_CLIENT_SECRET ?? "";

  return id === "" || secret === "" ? null : { id, secret };
};

const spotifyConfigured = () => credentials() !== null;

const requestTokens = async (body: Record<string, string>) => {
  const app = credentials();

  if (app === null) {
    throw new Error("SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET are not set.");
  }

  const res = await fetch("https://accounts.spotify.com/api/token", {
    body: new URLSearchParams(body),
    cache: "no-store",
    headers: {
      authorization: `Basic ${Buffer.from(`${app.id}:${app.secret}`).toString("base64")}`,
    },
    method: "POST",
  });

  if (!res.ok) {
    throw new Error(`Spotify token failed: ${res.status} ${await res.text()}`);
  }

  return tokens.parse(await res.json());
};

const SAVE_IF_SAME_ACCOUNT = `if redis.call("HGET", KEYS[1], "refresh") ~= ARGV[1] then return 0 end
redis.call("HSET", KEYS[1], unpack(ARGV, 2))
return 1`;

const tokenFields = (fresh: z.infer<typeof tokens>) => {
  const fields = [
    "access",
    fresh.access_token,
    "expires",
    String(Date.now() + fresh.expires_in * 1000),
  ];

  if (fresh.refresh_token !== undefined) {
    fields.push("refresh", fresh.refresh_token);
  }

  if (fresh.scope !== undefined) {
    fields.push("scope", fresh.scope);
  }

  return fields;
};

export const startSpotifyLogin = async ({
  back,
  redirectUri,
}: {
  back: string;
  redirectUri: string;
}) => {
  const app = credentials();

  if (app === null) {
    throw new Error("SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET are not set.");
  }

  const state = randomUUID();

  await redis([
    "SET",
    `${STATE}${state}`,
    JSON.stringify({ back, redirectUri }),
    "EX",
    String(STATE_SECONDS),
  ]);

  const url = new URL("https://accounts.spotify.com/authorize");

  url.search = new URLSearchParams({
    client_id: app.id,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: SCOPES,
    state,
  }).toString();

  return url.href;
};

export const finishSpotifyLogin = async ({
  code,
  state,
}: {
  code: string | null;
  state: string;
}) => {
  const [saved] = await redis(["GETDEL", `${STATE}${state}`]);
  const json = z.string().nullable().parse(saved);

  if (json === null) {
    return null;
  }

  const { back, redirectUri } = login.parse(JSON.parse(json));

  if (code === null) {
    return back;
  }

  try {
    const fresh = await requestTokens({
      code,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
    });

    await redis(["DEL", ACCOUNT], ["HSET", ACCOUNT, ...tokenFields(fresh)]);
  } catch (error) {
    console.error("Spotify sign-in failed:", error);

    return `${back}?spotify=failed`;
  }

  return back;
};

const accessToken = async () => {
  const [values] = await redis([
    "HMGET",
    ACCOUNT,
    "access",
    "expires",
    "refresh",
  ]);

  const [access, expires, refresh] = z
    .tuple([
      z.string().nullable(),
      z.string().nullable(),
      z.string().nullable(),
    ])
    .parse(values);

  if (refresh === null) {
    return null;
  }

  if (access !== null && Number(expires) - EARLY_REFRESH_MS > Date.now()) {
    return access;
  }

  const fresh = await requestTokens({
    grant_type: "refresh_token",
    refresh_token: refresh,
  });

  await redis([
    "EVAL",
    SAVE_IF_SAME_ACCOUNT,
    "1",
    ACCOUNT,
    refresh,
    ...tokenFields(fresh),
  ]);

  return fresh.access_token;
};

export const spotifyStatus = async () => {
  if (!spotifyConfigured()) {
    return { auto: false, available: false, connected: false, reading: false };
  }

  const [connected, auto, scope] = await redis(
    ["HEXISTS", ACCOUNT, "refresh"],
    ["GET", AUTO],
    ["HGET", ACCOUNT, "scope"]
  );

  const granted = (z.string().nullable().parse(scope) ?? "").split(" ");

  return {
    auto: auto === "1",
    available: true,
    connected: connected === 1,
    reading: READ_SCOPES.every((needed) => granted.includes(needed)),
  };
};

export const setAutoQueue = async (on: boolean) => {
  await redis(["SET", AUTO, on ? "1" : "0"]);
};

export const disconnectSpotify = async () => {
  await redis(["DEL", ACCOUNT], ["DEL", AUTO]);
};

export const spotifyTrackUri = (song: string) => {
  const match =
    /^(?:https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?track\/|spotify:track:)(?<id>[A-Za-z0-9]{22})(?:[/?#]|$)/u.exec(
      song.trim()
    );

  return match?.groups?.id === undefined
    ? null
    : `spotify:track:${match.groups.id}`;
};

export const canAutoQueue = (request: SongRequest) =>
  request.track !== undefined || spotifyTrackUri(request.song) !== null;

const findTrack = async (request: SongRequest, token: string) => {
  const direct = spotifyTrackUri(request.song);

  if (direct !== null) {
    return direct;
  }

  const url = new URL("https://api.spotify.com/v1/search");

  url.search = new URLSearchParams({
    limit: "1",
    q:
      request.track === undefined
        ? request.song
        : `${request.track.title} ${request.track.artist}`,
    type: "track",
  }).toString();

  const res = await fetch(url, {
    cache: "no-store",
    headers: { authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    throw new Error(`Spotify search failed: ${res.status}`);
  }

  return search.parse(await res.json()).tracks.items[0]?.uri ?? null;
};

export const queueOnSpotify = async (request: SongRequest) => {
  const token = await accessToken();

  if (token === null) {
    return { status: "disconnected" } as const;
  }

  const uri = await findTrack(request, token);

  if (uri === null) {
    return { status: "missing" } as const;
  }

  const url = new URL("https://api.spotify.com/v1/me/player/queue");
  url.searchParams.set("uri", uri);

  const res = await fetch(url, {
    cache: "no-store",
    headers: { authorization: `Bearer ${token}` },
    method: "POST",
  });

  if (res.status === 404) {
    return { status: "idle" } as const;
  }

  if (!res.ok) {
    throw new Error(`Spotify queue failed: ${res.status} ${await res.text()}`);
  }

  return { status: "queued", uri } as const;
};

const readSpotify = async (path: string) => {
  if (!spotifyConfigured()) {
    return null;
  }

  const token = await accessToken();

  if (token === null) {
    return null;
  }

  const res = await fetch(`https://api.spotify.com/v1/me/player/${path}`, {
    cache: "no-store",
    headers: { authorization: `Bearer ${token}` },
  });

  if (res.status === 204 || res.status === 401 || res.status === 403) {
    return null;
  }

  if (!res.ok) {
    throw new Error(`Spotify ${path} failed: ${res.status}`);
  }

  const json: unknown = await res.json();

  return json;
};

export const spotifyNowPlaying = async () => {
  const json = await readSpotify("currently-playing");

  if (json === null) {
    return null;
  }

  const now = playing.parse(json);

  return now.item === null || now.currently_playing_type !== "track"
    ? null
    : { ...now.item, playing: now.is_playing };
};

export const spotifyRecent = async (limit: number) => {
  const json = await readSpotify(`recently-played?limit=${limit}`);

  return json === null
    ? []
    : recent.parse(json).items.map(({ played_at: playedAt, track }) => ({
        ...track,
        playedAt: Date.parse(playedAt),
      }));
};
