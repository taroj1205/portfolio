import { randomUUID } from "node:crypto";

import { z } from "zod";

import { hit, redis } from "./redis";

const REQUESTS = "listen:requests";
const MAX_REQUESTS = 100;
const BURST = 10;
const BURST_SECONDS = 60;

const QUEUE_CLAIM_SECONDS = 60 * 60 * 24;

const ADD_IF_ROOM = `if redis.call("HLEN", KEYS[1]) >= tonumber(ARGV[1]) then return 0 end
redis.call("HSET", KEYS[1], ARGV[2], ARGV[3])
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
  song: z.string(),
  spotify: z.literal("queued").optional(),
  track: track.optional(),
});

export type SongRequest = z.infer<typeof songRequest>;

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
  if ((await hit(`listen:rate:${ip}`, BURST_SECONDS)) > BURST) {
    return { status: "slow" } as const;
  }

  const request: SongRequest = {
    at: Date.now(),
    from,
    id: randomUUID(),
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
    ? ({ request, status: "sent" } as const)
    : ({ status: "full" } as const);
};

export const getSongRequest = async (id: string) => {
  const [value] = await redis(["HGET", REQUESTS, id]);
  const json = z.string().nullable().parse(value);

  return json === null ? null : songRequest.parse(JSON.parse(json));
};

export const listSongRequests = async () => {
  const [values] = await redis(["HVALS", REQUESTS]);

  return z
    .array(z.string())
    .parse(values)
    .map((value) => songRequest.parse(JSON.parse(value)))
    .toSorted((a, b) => a.at - b.at);
};

export const markQueued = async (request: SongRequest) => {
  await redis([
    "EVAL",
    MARK_IF_WAITING,
    "1",
    REQUESTS,
    request.id,
    JSON.stringify({ ...request, spotify: "queued" }),
  ]);
};

export const removeSongRequest = async (id: string) => {
  await redis(["HDEL", REQUESTS, id]);
};

export const claimQueue = async (id: string) => {
  const [claimed] = await redis([
    "SET",
    `listen:queueing:${id}`,
    "1",
    "EX",
    String(QUEUE_CLAIM_SECONDS),
    "NX",
  ]);

  return claimed === "OK";
};

export const releaseQueue = async (id: string) => {
  await redis(["DEL", `listen:queueing:${id}`]);
};
