import assert from "node:assert/strict";

import { afterEach, beforeEach, describe, it, vi } from "vite-plus/test";
import { z } from "zod";

import {
  checkPassword,
  issueSession,
  replaceRoom,
  roomOpens,
  sessionValid,
} from "./listen-access";

const store = new Map<string, string>();

const reply = ([name = "", key = "", value = ""]: string[]) => {
  if (name === "SET") {
    if (store.has(key)) {
      return null;
    }

    store.set(key, value);

    return "OK";
  }

  if (name === "INCR") {
    const next = Number(store.get(key) ?? 0) + 1;
    store.set(key, String(next));

    return next;
  }

  if (name === "GET") {
    return store.get(key) ?? null;
  }

  throw new Error(`Unexpected Redis command ${name}`);
};

describe("listen access", () => {
  beforeEach(() => {
    store.clear();
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.test");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "token");
    vi.stubEnv("LISTEN_PASSWORD", "hunter2");
    vi.spyOn(globalThis, "fetch").mockImplementation(async (_, init) => {
      const commands = z
        .array(z.array(z.string()))
        .parse(JSON.parse(z.string().parse(init?.body)));

      return await Promise.resolve(
        Response.json(
          commands.map((command) => {
            if (command[0] === "EVAL") {
              const key = command[3] ?? "";
              const next = Number(store.get(key) ?? 0) + 1;
              store.set(key, String(next));

              return { result: next };
            }

            if (command[0] === "SET" && !command.includes("NX")) {
              store.set(command[1] ?? "", command[2] ?? "");

              return { result: "OK" };
            }

            return { result: reply(command) };
          })
        )
      );
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("keeps you signed in for 30 days and rejects edited or old cookies", () => {
    const now = 1_000_000;
    const token = issueSession(now) ?? "";

    assert.ok(sessionValid(token, now));
    assert.ok(sessionValid(token, now + 29 * 86_400_000));
    assert.equal(sessionValid(token, now + 31 * 86_400_000), false);
    assert.equal(sessionValid(`${now * 9}.${token.split(".")[1]}`, now), false);
    assert.equal(sessionValid("", now), false);

    vi.stubEnv("LISTEN_PASSWORD", "changed");
    assert.equal(sessionValid(token, now), false);

    vi.stubEnv("LISTEN_PASSWORD", "");
    assert.equal(issueSession(now), null);
    assert.equal(sessionValid(token, now), false);
  });

  it("checks the password and slows down repeated guesses", async () => {
    assert.equal(await checkPassword("hunter2", "1.1.1.1"), "ok");
    assert.equal(await checkPassword("nope", "1.1.1.1"), "wrong");

    assert.equal(await checkPassword("nope", "1.1.1.1"), "wrong");
    assert.equal(await checkPassword("nope", "1.1.1.1"), "wrong");
    assert.equal(await checkPassword("nope", "1.1.1.1"), "wrong");

    assert.equal(await checkPassword("hunter2", "1.1.1.1"), "slow");
    assert.equal(await checkPassword("hunter2", "2.2.2.2"), "ok");
  });

  it("opens only the current room, and a new room closes the old one", async () => {
    assert.equal(await roomOpens("anything"), false);

    const first = await replaceRoom();
    assert.ok(await roomOpens(first));

    const second = await replaceRoom();
    assert.notEqual(first, second);
    assert.equal(await roomOpens(first), false);
    assert.ok(await roomOpens(second));
  });

  it("keeps every room closed until the password and Redis are set", async () => {
    const room = await replaceRoom();

    vi.stubEnv("LISTEN_PASSWORD", "");
    assert.equal(await roomOpens(room), false);

    vi.stubEnv("LISTEN_PASSWORD", "hunter2");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    assert.equal(await roomOpens(room), false);
  });
});
