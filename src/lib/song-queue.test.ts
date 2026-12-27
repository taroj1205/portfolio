import assert from "node:assert/strict";

import { describe, it } from "vite-plus/test";

import { inOrder, moveItem, moveTo, playState } from "./song-queue";

const items = ["a", "b", "c"].map((id, at) => ({ at, id }));
const ids = (list: readonly { id: string }[]) => list.map(({ id }) => id);

const play = (playedAt: number | null, playing = false) => ({
  playedAt,
  playing,
  uri: "spotify:track:x",
});

describe("song queue", () => {
  it("moves a song to the top, up, or down and stops at the ends", () => {
    assert.deepEqual(ids(moveItem(items, "c", "next")), ["c", "a", "b"]);
    assert.deepEqual(ids(moveItem(items, "b", "up")), ["b", "a", "c"]);
    assert.deepEqual(ids(moveItem(items, "b", "down")), ["a", "c", "b"]);
    assert.deepEqual(ids(moveItem(items, "a", "up")), ["a", "b", "c"]);
    assert.deepEqual(ids(moveItem(items, "c", "down")), ["a", "b", "c"]);
    assert.deepEqual(ids(moveItem(items, "x", "next")), ["a", "b", "c"]);
    assert.deepEqual(ids(moveTo(items, 0, 2)), ["b", "c", "a"]);
    assert.deepEqual(ids(moveTo(items, 2, 0)), ["c", "a", "b"]);
  });

  it("follows the saved order and puts unsorted songs after it by time", () => {
    assert.deepEqual(ids(inOrder(items, ["c", "gone", "a"])), ["c", "a", "b"]);
    assert.deepEqual(ids(inOrder(items.toReversed(), [])), ["a", "b", "c"]);
  });

  it("tells when a queued request is playing or has finished", () => {
    const queued = { queuedAt: 100, uri: "spotify:track:x" };

    assert.equal(playState(queued, [play(null, true)]), "playing");
    assert.equal(playState(queued, [play(200)]), "played");
    assert.equal(playState(queued, [play(50)]), null);
    assert.equal(playState(queued, [play(null, false)]), null);
    assert.equal(playState({}, [play(200)]), null);
  });
});
