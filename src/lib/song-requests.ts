import { randomUUID } from "node:crypto";

import { z } from "zod";

import { redis } from "./redis";

const REQUESTS = "listen:requests";
const MAX_REQUESTS = 100;
const BURST = 10;
const BURST_SECONDS = 60;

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
  const rate = `listen:rate:${ip}`;

  const [, sent, waiting] = await redis(
    ["SET", rate, "0", "EX", String(BURST_SECONDS), "NX"],
    ["INCR", rate],
    ["HLEN", REQUESTS]
  );

  if (z.number().parse(sent) > BURST) {
    return { status: "slow" } as const;
  }

  if (z.number().parse(waiting) >= MAX_REQUESTS) {
    return { status: "full" } as const;
  }

  const request: SongRequest = {
    at: Date.now(),
    from,
    id: randomUUID(),
    song,
    track: picked,
  };

  await redis(["HSET", REQUESTS, request.id, JSON.stringify(request)]);

  return { request, status: "sent" } as const;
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
