import {
  createHash,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";

import { z } from "zod";

import { hit, redis } from "./redis";
import { inOrder } from "./song-queue";

const REQUESTS = "listen:requests";
const ORDER = "listen:order";
const PLAYED = "listen:played";
const PLAYED_KEPT = 20;
const MAX_REQUESTS = 100;
const BURST = 10;
const BURST_SECONDS = 60;

const QUEUE_CLAIM_SECONDS = 60 * 60 * 24;

const ADD_IF_ROOM = `if redis.call("HLEN", KEYS[1]) >= tonumber(ARGV[1]) then return 0 end
redis.call("HSET", KEYS[1], ARGV[2], ARGV[3])
return 1`;

const CHANGE_IF_SAME = `if ARGV[4] == "1" and redis.call("EXISTS", KEYS[2]) == 1 then return -1 end
if redis.call("HGET", KEYS[1], ARGV[1]) ~= ARGV[2] then return 0 end
if ARGV[3] == "" then redis.call("HDEL", KEYS[1], ARGV[1]) else redis.call("HSET", KEYS[1], ARGV[1], ARGV[3]) end
return 1`;

const CHANGE_TRIES = 3;

const FINISH = `if redis.call("HDEL", KEYS[1], ARGV[1]) == 0 then return 0 end
redis.call("LPUSH", KEYS[2], ARGV[2])
redis.call("LTRIM", KEYS[2], 0, tonumber(ARGV[3]) - 1)
return 1`;

const MARK_IF_WAITING = `if redis.call("HEXISTS", KEYS[1], ARGV[1]) == 1 then return redis.call("HSET", KEYS[1], ARGV[1], ARGV[2]) end return 0`;

export const track = z.object({
  art: z
    .url({ hostname: /^[a-z0-9-]+\.mzstatic\.com$/u, protocol: /^https$/u })
    .max(300),
  artist: z.string().trim().min(1).max(120),
  title: z.string().trim().min(1).max(160),
});

const songRequest = z.object({
  at: z.number(),
  from: z.string(),
  id: z.string(),
  queuedAt: z.number().optional(),
  secret: z.string().optional(),
  song: z.string(),
  spotify: z.literal("queued").optional(),
  track: track.optional(),
  uri: z.string().optional(),
});

export type SongRequest = z.infer<typeof songRequest>;

const playedRequest = songRequest.extend({ playedAt: z.number() });

type PlayedRequest = z.infer<typeof playedRequest>;

const claimKey = (id: string) => `listen:queueing:${id}`;

const digest = (token: string) => createHash("sha256").update(token).digest();

const ownedBy = (request: SongRequest, token: string) => {
  if (request.secret === undefined) {
    return false;
  }

  const stored = Buffer.from(request.secret, "base64url");
  const given = digest(token);

  return stored.length === given.length && timingSafeEqual(stored, given);
};

const readRequest = async (id: string) => {
  const [value] = await redis(["HGET", REQUESTS, id]);
  const json = z.string().nullable().parse(value);

  return json === null
    ? null
    : { json, request: songRequest.parse(JSON.parse(json)) };
};

export const tooFast = async (ip: string) =>
  (await hit(`listen:rate:${ip}`, BURST_SECONDS)) > BURST;

export const addSongRequest = async ({
  from,
  ip,
  song,
  track: picked,
}: {
  from: string;
  ip: string;
  song: string;
  track?: SongRequest["track"];
}) => {
  if (await tooFast(ip)) {
    return { status: "slow" } as const;
  }

  const token = randomBytes(18).toString("base64url");

  const request: SongRequest = {
    at: Date.now(),
    from,
    id: randomUUID(),
    secret: digest(token).toString("base64url"),
    song,
    track: picked,
  };

  const [added] = await redis([
    "EVAL",
    ADD_IF_ROOM,
    "1",
    REQUESTS,
    String(MAX_REQUESTS),
    request.id,
    JSON.stringify(request),
  ]);

  return added === 1
    ? ({ request, status: "sent", token } as const)
    : ({ status: "full" } as const);
};

export const getSongRequest = async (id: string) => {
  const found = await readRequest(id);

  return found?.request ?? null;
};

type Change = Partial<Pick<SongRequest, "from" | "song" | "track">> | "remove";

type Editor = { token: string } | "owner";

export const changeSongRequest = async (
  { by, change, id }: { by: Editor; change: Change; id: string },
  tries = CHANGE_TRIES
): Promise<
  | { request: SongRequest | null; status: "done" }
  | { status: "gone" | "locked" }
> => {
  const current = await readRequest(id);
  const friend = by !== "owner";

  if (current === null || (friend && !ownedBy(current.request, by.token))) {
    return { status: "gone" };
  }

  if (friend && current.request.spotify === "queued") {
    return { status: "locked" };
  }

  const next = change === "remove" ? null : { ...current.request, ...change };

  const [result] = await redis([
    "EVAL",
    CHANGE_IF_SAME,
    "2",
    REQUESTS,
    claimKey(id),
    id,
    current.json,
    next === null ? "" : JSON.stringify(next),
    friend ? "1" : "0",
  ]);

  if (result === 1) {
    return { request: next, status: "done" };
  }

  if (result === -1) {
    return { status: "locked" };
  }

  if (tries <= 1) {
    throw new Error("The request kept changing while it was being edited.");
  }

  return await changeSongRequest({ by, change, id }, tries - 1);
};

export const listSongRequests = async () => {
  const [values, order] = await redis(["HVALS", REQUESTS], ["GET", ORDER]);

  const requests = z
    .array(z.string())
    .parse(values)
    .map((value) => songRequest.parse(JSON.parse(value)));

  const saved = z
    .array(z.string())
    .parse(JSON.parse(z.string().nullable().parse(order) ?? "[]"));

  return inOrder(requests, saved);
};

export const saveSongOrder = async (ids: readonly string[]) => {
  await redis(["SET", ORDER, JSON.stringify(ids.slice(0, MAX_REQUESTS))]);
};

export const markQueued = async (request: SongRequest, uri: string) => {
  await redis([
    "EVAL",
    MARK_IF_WAITING,
    "1",
    REQUESTS,
    request.id,
    JSON.stringify({
      ...request,
      queuedAt: Date.now(),
      spotify: "queued",
      uri,
    }),
  ]);
};

export const finishSongRequest = async (request: SongRequest) => {
  const played: PlayedRequest = {
    ...request,
    playedAt: Date.now(),
    secret: undefined,
  };

  await redis([
    "EVAL",
    FINISH,
    "2",
    REQUESTS,
    PLAYED,
    request.id,
    JSON.stringify(played),
    String(PLAYED_KEPT),
  ]);
};

export const listPlayed = async () => {
  const [values] = await redis([
    "LRANGE",
    PLAYED,
    "0",
    String(PLAYED_KEPT - 1),
  ]);

  return z
    .array(z.string())
    .parse(values)
    .map((value) => playedRequest.parse(JSON.parse(value)));
};

export const claimQueue = async (id: string) => {
  const [claimed] = await redis([
    "SET",
    claimKey(id),
    "1",
    "EX",
    String(QUEUE_CLAIM_SECONDS),
    "NX",
  ]);

  return claimed === "OK";
};

export const releaseQueue = async (id: string) => {
  await redis(["DEL", claimKey(id)]);
};
