import { z } from "zod";

import type { Lang } from "../../_lib/i18n";
import type { Share } from "../../_lib/share";
import { copy } from "./copy";
import { METRE, SUMMIT, SUMMIT_LEVEL, stages } from "./course";
import type { Stage } from "./course";

const TALLEST = Math.ceil((SUMMIT / METRE) * 10);
const SLOWEST = 59_999;
const MOST = 9999;
const CELLS = 10;

export interface Result {
  tenths: number;
  cleared: boolean;
  time: number;
  falls: number;
}

export const tenthsOf = (height: number) =>
  Math.min(TALLEST, Math.max(0, Math.round((height / METRE) * 10)));

export const stageOf = (tenths: number, cleared: boolean): Stage => {
  if (cleared) {
    return stages[SUMMIT_LEVEL];
  }

  return (
    stages.findLast(
      (stage) => stage.level < SUMMIT_LEVEL && tenths >= tenthsOf(stage.at)
    ) ?? stages[0]
  );
};

export const nextOf = (tenths: number, cleared: boolean) => {
  if (cleared) {
    return null;
  }

  const next = stages[stageOf(tenths, false).level + 1];

  return { more: Math.max(1, tenthsOf(next.at) - tenths), stage: next };
};

export const heightText = (tenths: number) => `${(tenths / 10).toFixed(1)}m`;

export const timeText = (tenths: number) => {
  const minutes = Math.floor(tenths / 600);
  const seconds = (tenths % 600) / 10;

  return `${minutes}:${seconds.toFixed(1).padStart(4, "0")}`;
};

export const beats = (a: Result, b: Result) => {
  if (a.cleared !== b.cleared) {
    return a.cleared ? 1 : -1;
  }

  if (a.cleared) {
    return Math.sign(b.time - a.time);
  }

  return Math.sign(a.tenths - b.tenths);
};

const barOf = (result: Result) => {
  const filled = result.cleared
    ? CELLS
    : Math.min(CELLS - 1, Math.floor((result.tenths / TALLEST) * CELLS));

  return `${"▰".repeat(filled)}${"▱".repeat(CELLS - filled)}`;
};

const digits = (most: number) =>
  z
    .string()
    .regex(/^(?:0|[1-9]\d{0,4})$/u)
    .transform(Number)
    .refine((value) => value <= most);

const shared = z.object({
  c: digits(SLOWEST)
    .refine((time) => time > 0)
    .optional(),
  f: digits(MOST),
  h: digits(TALLEST),
});

export const readResult = (
  params: Record<string, string | string[] | undefined>
): Result | null => {
  const parsed = shared.safeParse(params);

  if (!parsed.success) {
    return null;
  }

  const { c, f, h } = parsed.data;

  if (c !== undefined && h !== TALLEST) {
    return null;
  }

  return { cleared: c !== undefined, falls: f, tenths: h, time: c ?? 0 };
};

export const queryOf = (result: Result) => {
  const query = new URLSearchParams({
    f: String(Math.min(MOST, result.falls)),
    h: String(result.cleared ? TALLEST : result.tenths),
  });

  if (result.cleared) {
    query.set("c", String(Math.min(SLOWEST, result.time)));
  }

  return query.toString();
};

export const resultOf = (
  height: number,
  cleared: boolean,
  seconds: number,
  falls: number
): Result => ({
  cleared,
  falls: Math.min(MOST, falls),
  tenths: cleared ? TALLEST : tenthsOf(height),
  time: cleared ? Math.min(SLOWEST, Math.round(seconds * 10)) : 0,
});

export const titleOf = (result: Result, lang: Lang) => {
  const stage = stageOf(result.tenths, result.cleared).name[lang];

  return result.cleared
    ? `${timeText(result.time)} · ${stage}`
    : `${heightText(result.tenths)} · ${stage}`;
};

const howOf = (result: Result, lang: Lang) => {
  const stage = stageOf(result.tenths, result.cleared).name[lang];

  if (lang === "en") {
    return result.cleared
      ? `Reached ${stage} in ${timeText(result.time)}`
      : `Climbed ${heightText(result.tenths)} to ${stage}`;
  }

  return result.cleared
    ? `${timeText(result.time)}で${stage}にとどいた`
    : `${stage}まで${heightText(result.tenths)}のぼった`;
};

const hashtags = (lang: Lang) =>
  lang === "en" ? `#${copy.ja.name} #Inchcat` : `#${copy.ja.name}`;

export const shareOf = (result: Result, origin: string, lang: Lang): Share => {
  const query = new URLSearchParams(queryOf(result));
  query.set("l", lang);
  const words = copy[lang];

  return {
    image: `${origin}/games/shakutori/og?${query.toString()}`,
    text: [
      words.name,
      howOf(result, lang),
      `${barOf(result)} ${result.cleared ? "🌕" : "🐾"}`,
      words.result.falls(result.falls),
      result.cleared ? words.challenge.faster : words.challenge.higher,
      hashtags(lang),
    ].join("\n"),
    url: `${origin}/games/shakutori?${query.toString()}`,
  };
};
