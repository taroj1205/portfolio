import { z } from "zod";

import { createStore } from "../../_lib/storage";
import { SUMMIT_LEVEL } from "./course";
import { stageOf } from "./result";
import type { Result } from "./result";

const KEY = "shakutori.v1";
const count = z.number().int().min(0).default(0);
const moment = z.number().int().min(0).nullable().default(null);

const schema = z.object({
  best: count,
  clears: count,
  fallen: count,
  falls: count,
  fastest: z.number().int().min(0).nullable().default(null),
  firstPlayed: moment,
  grips: count,
  lastPlayed: moment,
  longest: count,
  runs: count,
  seconds: z.number().min(0).default(0),
  top: z.number().int().min(0).max(SUMMIT_LEVEL).default(0),
});

export type Save = z.infer<typeof schema>;

export const fresh: Save = schema.parse({});

const store = createStore(KEY, schema, fresh);

export const loadSave = store.read;

export const storeSave = store.write;

interface Run {
  result: Result;
  grips: number;
  fallen: number;
  longest: number;
  seconds: number;
  at: number;
}

const tenth = (value: number) => Math.round(value * 10) / 10;

export const settle = (
  save: Save,
  { result, grips, fallen, longest, seconds, at }: Run
) => {
  const { level } = stageOf(result.tenths, result.cleared);

  const faster =
    result.cleared && (save.fastest === null || result.time < save.fastest);

  return {
    faster: faster && save.clears > 0,
    record: save.runs > 0 && result.tenths > save.best,
    save: {
      best: Math.max(save.best, result.tenths),
      clears: save.clears + (result.cleared ? 1 : 0),
      fallen: save.fallen + fallen,
      falls: save.falls + result.falls,
      fastest: faster ? result.time : save.fastest,
      firstPlayed: save.firstPlayed ?? at,
      grips: save.grips + grips,
      lastPlayed: at,
      longest: Math.max(save.longest, longest),
      runs: save.runs + 1,
      seconds: tenth(save.seconds + seconds),
      top: Math.max(save.top, level),
    },
  };
};
