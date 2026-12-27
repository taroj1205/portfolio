import { randomUUID } from "node:crypto";

import { z } from "zod";

import { redis } from "./redis";
import type { SongRequest } from "./song-requests";

const ACCOUNT = "listen:spotify";
const AUTO = "listen:auto";
const STATE = "listen:spotify:state:";
const STATE_SECONDS = 600;
const EARLY_REFRESH_MS = 60_000;

const tokens = z.object({
  access_token: z.string(),
  expires_in: z.number(),
  refresh_token: z.string().optional(),
});

const login = z.object({ back: z.string(), redirectUri: z.string() });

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

const saveTokens = async (fresh: z.infer<typeof tokens>) => {
  const fields = [
    "access",
    fresh.access_token,
    "expires",
    String(Date.now() + fresh.expires_in * 1000),
  ];

  if (fresh.refresh_token !== undefined) {
    fields.push("refresh", fresh.refresh_token);
  }

  await redis(["HSET", ACCOUNT, ...fields]);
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
    scope: "user-modify-playback-state",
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
    await saveTokens(
      await requestTokens({
        code,
        grant_type: "authorization_code",
        redirect_uri: redirectUri,
      })
    );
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

  await saveTokens(fresh);

  return fresh.access_token;
};

export const spotifyStatus = async () => {
  if (!spotifyConfigured()) {
    return { auto: false, connected: false, available: false };
  }

  const [connected, auto] = await redis(
    ["HEXISTS", ACCOUNT, "refresh"],
    ["GET", AUTO]
  );

  return {
    auto: auto === "1",
    available: true,
    connected: connected === 1,
  };
};

export const setAutoQueue = async (on: boolean) => {
  await redis(["SET", AUTO, on ? "1" : "0"]);
};

export const disconnectSpotify = async () => {
  await redis(["DEL", ACCOUNT]);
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
    return "disconnected";
  }

  const uri = await findTrack(request, token);

  if (uri === null) {
    return "missing";
  }

  const url = new URL("https://api.spotify.com/v1/me/player/queue");
  url.searchParams.set("uri", uri);

  const res = await fetch(url, {
    cache: "no-store",
    headers: { authorization: `Bearer ${token}` },
    method: "POST",
  });

  if (res.status === 404) {
    return "idle";
  }

  if (!res.ok) {
    throw new Error(`Spotify queue failed: ${res.status} ${await res.text()}`);
  }

  return "queued";
};
