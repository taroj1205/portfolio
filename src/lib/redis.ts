import { z } from "zod";

const reply = z.union([
  z.object({ error: z.string() }),
  z.object({ result: z.unknown() }),
]);

export const redis = async (...commands: string[][]) => {
  const url = process.env.UPSTASH_REDIS_REST_URL ?? "";
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? "";

  if (url === "" || token === "") {
    throw new Error(
      "UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are not set."
    );
  }

  const res = await fetch(`${url}/pipeline`, {
    body: JSON.stringify(commands),
    cache: "no-store",
    headers: { authorization: `Bearer ${token}` },
    method: "POST",
  });

  if (!res.ok) {
    throw new Error(`Redis failed: ${res.status} ${res.statusText}`);
  }

  return z
    .array(reply)
    .parse(await res.json())
    .map((r) => {
      if ("error" in r) {
        throw new Error(`Redis failed: ${r.error}`);
      }

      return r.result;
    });
};

const HIT = `local count = redis.call("INCR", KEYS[1])
if redis.call("TTL", KEYS[1]) < 0 then redis.call("EXPIRE", KEYS[1], ARGV[1]) end
return count`;

export const hit = async (key: string, seconds: number) => {
  const [count] = await redis(["EVAL", HIT, "1", key, String(seconds)]);

  return z.number().parse(count);
};
