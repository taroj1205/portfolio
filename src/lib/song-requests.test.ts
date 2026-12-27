import assert from "node:assert/strict";

import { afterEach, beforeEach, describe, it, vi } from "vite-plus/test";
import { z } from "zod";

import {
  addSongRequest,
  claimQueue,
  getSongRequest,
  listSongRequests,
  markQueued,
  releaseQueue,
  removeSongRequest,
  track,
} from "./song-requests";

const counters = new Map<string, number>();
const expiries = new Map<string, number>();
const hash = new Map<string, string>();

const run = (command: string, key: string, field: string, value: string) => {
  switch (command) {
    case "SET": {
      if (counters.has(key)) {
        return null;
      }

      counters.set(key, 0);

      return "OK";
    }

    case "INCR": {
      const next = (counters.get(key) ?? 0) + 1;
      counters.set(key, next);

      return next;
    }

    case "HLEN": {
      return hash.size;
    }

    case "HSET": {
      hash.set(field, value);

      return 1;
    }

    case "HVALS": {
      return [...hash.values()];
    }

    case "HGET": {
      return hash.get(field) ?? null;
    }

    case "HDEL": {
      return Number(hash.delete(field));
    }

    case "DEL": {
      return Number(counters.delete(key));
    }

    default: {
      throw new Error(`Unexpected Redis command ${command}`);
    }
  }
};

const evaluate = (command: string[]) => {
  const [, script = "", , key = "", first = "", second = "", third = ""] =
    command;

  if (script.includes("INCR")) {
    const next = (counters.get(key) ?? 0) + 1;
    counters.set(key, next);

    if (!expiries.has(key)) {
      expiries.set(key, Number(first));
    }

    return next;
  }

  if (script.includes("HLEN")) {
    if (hash.size >= Number(first)) {
      return 0;
    }

    hash.set(second, third);

    return 1;
  }

  if (!hash.has(first)) {
    return 0;
  }

  hash.set(first, second);

  return 1;
};

const pipeline = z.array(z.array(z.string()));

const request = async (from: string, ip: string, song: string) => {
  const result = await addSongRequest({ from, ip, song });

  return result.status;
};

describe("song requests", () => {
  beforeEach(() => {
    counters.clear();
    expiries.clear();
    hash.clear();
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "token");
    vi.spyOn(globalThis, "fetch").mockImplementation(async (url, init) => {
      assert.equal(url, "https://redis.test/pipeline");

      const body = pipeline.parse(JSON.parse(z.string().parse(init?.body)));

      return await Promise.resolve(
        Response.json(
          body.map((command) => ({
            result:
              command[0] === "EVAL"
                ? evaluate(command)
                : run(
                    command[0] ?? "",
                    command[1] ?? "",
                    command[2] ?? "",
                    command[3] ?? ""
                  ),
          }))
        )
      );
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("lists requests oldest first and removes played ones", async () => {
    vi.spyOn(Date, "now").mockReturnValueOnce(2000).mockReturnValueOnce(1000);
    await request("Aki", "1.1.1.1", "Later");
    await request("", "1.1.1.1", "Earlier");

    const [first, second] = await listSongRequests();
    assert.equal(first?.song, "Earlier");
    assert.equal(second?.song, "Later");

    await removeSongRequest(first?.id ?? "");
    const left = await listSongRequests();
    assert.deepEqual(
      left.map(({ song }) => song),
      ["Later"]
    );
  });

  it("slows one address down after ten requests a minute", async () => {
    const burst = await Promise.all(
      Array.from(
        { length: 10 },
        async (_, i) => await request("", "1.1.1.1", `${i}`)
      )
    );

    assert.ok(burst.every((status) => status === "sent"));
    assert.equal(await request("", "1.1.1.1", "11"), "slow");
    assert.equal(await request("", "2.2.2.2", "11"), "sent");
  });

  it("stops taking requests once a hundred are waiting", async () => {
    await Promise.all(
      Array.from(
        { length: 100 },
        async (_, i) => await request("", `ip-${i}`, `${i}`)
      )
    );

    assert.equal(await request("", "new", "101"), "full");
  });

  it("marks a request queued only while it is still waiting", async () => {
    const added = await addSongRequest({ from: "", ip: "1", song: "Song" });
    assert.equal(added.status, "sent");

    if (added.status !== "sent") {
      return;
    }

    await markQueued(added.request);
    const marked = await getSongRequest(added.request.id);
    assert.equal(marked?.spotify, "queued");

    await removeSongRequest(added.request.id);
    await markQueued(added.request);
    assert.equal(await getSongRequest(added.request.id), null);
  });

  it("only keeps cover art from Apple's image servers", () => {
    const base = { artist: "Mariya Takeuchi", title: "Plastic Love" };

    assert.ok(
      track.safeParse({
        ...base,
        art: "https://is1-ssl.mzstatic.com/image/thumb/a/600x600bb.jpg",
      }).success
    );
    assert.equal(
      track.safeParse({ ...base, art: "https://example.com/a.jpg" }).success,
      false
    );
    assert.equal(
      track.safeParse({ ...base, art: "http://is1-ssl.mzstatic.com/a.jpg" })
        .success,
      false
    );
  });

  it("gives every rate-limit window an expiry", async () => {
    await request("", "1.1.1.1", "One");

    assert.equal(expiries.get("listen:rate:1.1.1.1"), 60);
  });

  it("never goes past a hundred when the last spots are taken at once", async () => {
    await Promise.all(
      Array.from(
        { length: 99 },
        async (_, i) => await request("", `ip-${i}`, `${i}`)
      )
    );

    const last = await Promise.all([
      request("", "a", "A"),
      request("", "b", "B"),
    ]);

    assert.deepEqual(last.toSorted(), ["full", "sent"]);
    assert.equal(hash.size, 100);
  });

  it("lets only one caller queue a request on Spotify", async () => {
    assert.equal(await claimQueue("id"), true);
    assert.equal(await claimQueue("id"), false);

    await releaseQueue("id");
    assert.equal(await claimQueue("id"), true);
  });
});
