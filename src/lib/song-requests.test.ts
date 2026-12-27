import assert from "node:assert/strict";

import { afterEach, beforeEach, describe, it, vi } from "vite-plus/test";
import { z } from "zod";

import {
  addSongRequest,
  changeSongRequest,
  claimQueue,
  finishSongRequest,
  getSongRequest,
  listPlayed,
  listSongRequests,
  markQueued,
  releaseQueue,
  saveSongOrder,
  track,
} from "./song-requests";

const counters = new Map<string, number>();
const expiries = new Map<string, number>();
const strings = new Map<string, string>();
const hash = new Map<string, string>();
const lists = new Map<string, string[]>();

const run = (parts: string[]) => {
  const [command = "", key = "", field = ""] = parts;

  switch (command) {
    case "SET": {
      if (parts.includes("NX") && strings.has(key)) {
        return null;
      }

      strings.set(key, field);

      return "OK";
    }

    case "GET": {
      return strings.get(key) ?? null;
    }

    case "DEL": {
      return Number(strings.delete(key));
    }

    case "HVALS": {
      return [...hash.values()];
    }

    case "HGET": {
      return hash.get(field) ?? null;
    }

    case "LRANGE": {
      return lists.get(key) ?? [];
    }

    default: {
      throw new Error(`Unexpected Redis command ${command}`);
    }
  }
};

const hit = (key: string, seconds: string) => {
  const next = (counters.get(key) ?? 0) + 1;
  counters.set(key, next);

  if (!expiries.has(key)) {
    expiries.set(key, Number(seconds));
  }

  return next;
};

const addIfRoom = (limit: string, id: string, json: string) => {
  if (hash.size >= Number(limit)) {
    return 0;
  }

  hash.set(id, json);

  return 1;
};

const changeIfSame = (args: string[]) => {
  const [claim = "", id = "", expected = "", next = "", checkClaim = ""] = args;

  if (checkClaim === "1" && strings.has(claim)) {
    return -1;
  }

  if (hash.get(id) !== expected) {
    return 0;
  }

  if (next === "") {
    hash.delete(id);
  } else {
    hash.set(id, next);
  }

  return 1;
};

const finish = (args: string[]) => {
  const [played = "", id = "", json = "", kept = ""] = args;

  if (!hash.delete(id)) {
    return 0;
  }

  lists.set(
    played,
    [json, ...(lists.get(played) ?? [])].slice(0, Number(kept))
  );

  return 1;
};

const evaluate = ([, script = "", , key = "", ...args]: string[]) => {
  if (script.includes("INCR")) {
    return hit(key, args[0] ?? "");
  }

  if (script.includes("HLEN")) {
    return addIfRoom(args[0] ?? "", args[1] ?? "", args[2] ?? "");
  }

  if (script.includes("ARGV[4]")) {
    return changeIfSame(args);
  }

  if (script.includes("LPUSH")) {
    return finish(args);
  }

  const [id = "", json = ""] = args;

  if (!hash.has(id)) {
    return 0;
  }

  hash.set(id, json);

  return 1;
};

const pipeline = z.array(z.array(z.string()));

const request = async (from: string, ip: string, song: string) => {
  const result = await addSongRequest({ from, ip, song });

  return result.status;
};

const sent = async (song: string, ip = "1") => {
  const result = await addSongRequest({ from: "", ip, song });

  if (result.status !== "sent") {
    throw new Error(`Expected the request to be sent, got ${result.status}`);
  }

  return result;
};

const songs = async () => {
  const requests = await listSongRequests();

  return requests.map(({ song }) => song);
};

const statusOf = async (change: Parameters<typeof changeSongRequest>[0]) => {
  const result = await changeSongRequest(change);

  return result.status;
};

describe("song requests", () => {
  beforeEach(() => {
    counters.clear();
    expiries.clear();
    strings.clear();
    hash.clear();
    lists.clear();
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "token");
    vi.spyOn(globalThis, "fetch").mockImplementation(async (url, init) => {
      assert.equal(url, "https://redis.test/pipeline");

      const body = pipeline.parse(JSON.parse(z.string().parse(init?.body)));

      return await Promise.resolve(
        Response.json(
          body.map((command) => ({
            result: command[0] === "EVAL" ? evaluate(command) : run(command),
          }))
        )
      );
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("lists requests oldest first and moves played ones to the history", async () => {
    vi.spyOn(Date, "now").mockReturnValueOnce(2000).mockReturnValueOnce(1000);
    await request("Aki", "1.1.1.1", "Later");
    await request("", "1.1.1.1", "Earlier");

    const [first] = await listSongRequests();
    assert.deepEqual(await songs(), ["Earlier", "Later"]);

    if (first === undefined) {
      return;
    }

    await finishSongRequest(first);
    await finishSongRequest(first);

    assert.deepEqual(await songs(), ["Later"]);

    const played = await listPlayed();
    assert.deepEqual(
      played.map(({ song }) => song),
      ["Earlier"]
    );
    assert.equal(played[0]?.secret, undefined);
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

  it("marks a request queued with its Spotify track only while it is still waiting", async () => {
    const { request: added } = await sent("Song");

    await markQueued(added, "spotify:track:abc");
    const marked = await getSongRequest(added.id);
    assert.equal(marked?.spotify, "queued");
    assert.equal(marked?.uri, "spotify:track:abc");
    assert.ok((marked?.queuedAt ?? 0) > 0);

    hash.delete(added.id);
    await markQueued(added, "spotify:track:abc");
    assert.equal(await getSongRequest(added.id), null);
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

  it("lets only the sender edit or remove their request", async () => {
    const { request: added, token } = await sent("Plastic Lov");
    const change = { from: "Aki", song: "Plastic Love", track: undefined };

    assert.deepEqual(
      await changeSongRequest({
        by: { token: "guess" },
        change,
        id: added.id,
      }),
      { status: "gone" }
    );

    const edited = await changeSongRequest({
      by: { token },
      change,
      id: added.id,
    });

    const saved = await getSongRequest(added.id);

    assert.equal(edited.status, "done");
    assert.equal(saved?.song, "Plastic Love");
    assert.equal(saved?.from, "Aki");

    assert.equal(
      await statusOf({ by: { token }, change: "remove", id: added.id }),
      "done"
    );
    assert.deepEqual(await songs(), []);
  });

  it("locks a request once it is on its way to Spotify, except for the owner", async () => {
    const { request: added, token } = await sent("Song");
    const change = { song: "Other" };

    await claimQueue(added.id);
    assert.deepEqual(
      await changeSongRequest({ by: { token }, change, id: added.id }),
      { status: "locked" }
    );

    await markQueued(added, "spotify:track:abc");
    await releaseQueue(added.id);
    assert.deepEqual(
      await changeSongRequest({
        by: { token },
        change: "remove",
        id: added.id,
      }),
      { status: "locked" }
    );

    assert.equal(await statusOf({ by: "owner", change, id: added.id }), "done");

    const revised = await getSongRequest(added.id);
    assert.equal(revised?.song, "Other");
  });

  it("keeps the order the owner sets and puts new requests at the end", async () => {
    vi.spyOn(Date, "now")
      .mockReturnValueOnce(1)
      .mockReturnValueOnce(2)
      .mockReturnValueOnce(3)
      .mockReturnValueOnce(4);

    const { request: a } = await sent("A");
    const { request: b } = await sent("B");
    const { request: c } = await sent("C");

    await saveSongOrder([c.id, "gone", a.id, b.id]);
    assert.deepEqual(await songs(), ["C", "A", "B"]);

    await sent("D");
    assert.deepEqual(await songs(), ["C", "A", "B", "D"]);
  });
});
