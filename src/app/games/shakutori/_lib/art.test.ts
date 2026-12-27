import assert from "node:assert/strict";

import { describe, it } from "vite-plus/test";

import { docOf } from "../../_lib/svg";
import { HEAD_BOX, headBody, sceneDoc } from "./art";
import type { Mood } from "./art";
import { cardDoc, cardLayers, climbPose, summitPose } from "./card";
import { PAGODA, SUMMIT } from "./course";

const idsOf = (svg: string) =>
  [...svg.matchAll(/ id="(?<id>[^"]+)"/gu)].map((match) => match.groups?.id);

const view = (y: number) => ({
  height: 630,
  scale: 1,
  width: 1200,
  x: PAGODA,
  y,
});

const moods: readonly Mood[] = ["calm", "strain", "fall"];

const documents = [
  sceneDoc(view(0), null),
  sceneDoc(view(1200), climbPose, "strain"),
  sceneDoc(view(SUMMIT), summitPose, "calm"),
  ...cardLayers.map(cardDoc),
  ...moods.map((mood) => docOf(HEAD_BOX, 64, 64, headBody(mood))),
];

describe("the svg", () => {
  it("never repeats an id inside one document", () => {
    for (const svg of documents) {
      const ids = idsOf(svg);
      assert.equal(new Set(ids).size, ids.length);
    }
  });

  it("only points at ids it defines", () => {
    for (const svg of documents) {
      const ids = new Set(idsOf(svg));

      for (const match of svg.matchAll(/(?:url\(#|href="#)(?<id>[^)"]+)/gu)) {
        const id = match.groups?.id ?? "";
        assert.ok(ids.has(id), id);
      }
    }
  });

  it("has no missing numbers", () => {
    for (const svg of documents) {
      assert.doesNotMatch(svg, /NaN|undefined|Infinity/u);
    }
  });
});
