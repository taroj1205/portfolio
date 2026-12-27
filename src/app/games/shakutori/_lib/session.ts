import type { Lang } from "../../_lib/i18n";
import { loadSettings, storeSettings } from "../../_lib/settings";
import type { Settings } from "../../_lib/settings";
import type { Point } from "../../_lib/svg";
import {
  aim,
  centreOf,
  createCat,
  endAt,
  hold,
  older,
  pick,
  release,
  step,
  topOf,
} from "./body";
import type { Cat, Outcome } from "./body";
import { createBot } from "./bot";
import { copy } from "./copy";
import { START } from "./course";
import { createRenderer } from "./render";
import { nextOf, resultOf, stageOf, tenthsOf } from "./result";
import type { Result } from "./result";
import { loadSave, settle, storeSave } from "./save";
import type { Save } from "./save";
import { createSound } from "./sound";

export type Phase = "ready" | "climbing" | "done";

export interface Ending {
  result: Result;
  record: boolean;
  faster: boolean;
  longest: number;
}

interface Listeners {
  phase: (phase: Phase) => void;
  meter: (tenths: number, seconds: number) => void;
  over: (ending: Ending) => void;
  save: (save: Save) => void;
  settings: (settings: Settings) => void;
}

interface Run {
  seconds: number;
  peak: number;
  falls: number;
  grips: number;
  fallen: number;
  longest: number;
  level: number;
}

const DEMO = 24;
const DEMO_TOP = 640;
const CLEARED = 2400;
const QUIT = 400;
const OFFSET = 70;
const KEY_REACH = 90;

const DIRECTIONS = {
  ArrowDown: { x: 0, y: -1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: 1 },
  KeyA: { x: -1, y: 0 },
  KeyD: { x: 1, y: 0 },
  KeyS: { x: 0, y: -1 },
  KeyW: { x: 0, y: 1 },
} satisfies Record<string, Point>;

type Direction = keyof typeof DIRECTIONS;

const isDirection = (code: string): code is Direction => code in DIRECTIONS;

const shortcut = (event: KeyboardEvent) =>
  event.ctrlKey || event.metaKey || event.altKey;

const freshRun = (): Run => ({
  fallen: 0,
  falls: 0,
  grips: 0,
  level: 0,
  longest: 0,
  peak: 0,
  seconds: 0,
});

const block = (event: Event) => {
  event.preventDefault();
};

const typing = (event: KeyboardEvent) =>
  event.target instanceof Element &&
  event.target.closest("button, a, input, [role='menu'], [role='dialog']") !==
    null;

export const startSession = (canvas: HTMLCanvasElement, on: Listeners) => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const render = createRenderer(canvas, calm);
  const sound = createSound();
  let save = loadSave();
  let settings = loadSettings();
  let lang: Lang = "ja";
  let phase: Phase = "ready";
  let cat: Cat = createCat(START);
  let bot = createBot();
  let demo = 0;
  let run = freshRun();
  let active: number | null = null;
  let offset: Point = { x: 0, y: 0 };
  let keys = new Set<Direction>();
  let ending: { at: number; value: Ending } | null = null;
  let shown = "";
  let previous = performance.now();
  sound.mute(settings.muted);
  on.save(save);
  on.settings(settings);
  on.phase(phase);

  const enter = (next: Phase) => {
    phase = next;
    on.phase(next);
  };

  const meter = () => {
    const tenths = tenthsOf(topOf(cat));
    const key = `${tenths}:${Math.floor(run.seconds * 10)}`;

    if (key !== shown) {
      shown = key;
      on.meter(tenths, run.seconds);
    }
  };

  const restart = () => {
    cat = createCat(START);
    bot = createBot();
    demo = 0;
    active = null;
    keys = new Set();
    render.reset();
  };

  const finish = (now: number, cleared: boolean, delay: number) => {
    active = null;
    keys = new Set();
    release(cat);
    const result = resultOf(run.peak, cleared, run.seconds, run.falls);

    const settled = settle(save, {
      at: Date.now(),
      fallen: tenthsOf(run.fallen),
      grips: run.grips,
      longest: tenthsOf(run.longest),
      result,
      seconds: run.seconds,
    });

    ({ save } = settled);
    storeSave(save);
    on.save(save);
    enter("done");
    ending = {
      at: now + (calm ? Math.min(delay, 300) : delay),
      value: {
        faster: settled.faster,
        longest: tenthsOf(run.longest),
        record: settled.record,
        result,
      },
    };
  };

  const begin = () => {
    sound.unlock();

    if (phase === "ready") {
      restart();
      run = freshRun();
      enter("climbing");
    }
  };

  const climb = (now: number) => {
    run.peak = Math.max(run.peak, topOf(cat));
    const { level, name } = stageOf(tenthsOf(run.peak), false);

    if (level > run.level) {
      run.level = level;
      const head = endAt(cat, 0);
      render.say(name[lang], { x: head.x, y: head.y + 90 }, now, "gold", 40);
      sound.stage(level);
      navigator.vibrate?.(16);
    }
  };

  const react = (events: readonly Outcome[], now: number) => {
    for (const event of events) {
      const live = phase === "climbing";

      if (event.type === "grip") {
        render.grip(event, now);

        if (live) {
          run.grips += 1;
          sound.grip();

          if (event.goal) {
            render.say(copy[lang].call.summit, event, now, "gold", 52);
            render.summit(event, now);
            sound.summit();
            navigator.vibrate?.([20, 60, 20, 60, 40]);
            finish(now, true, CLEARED);
          }
        }
      } else if (event.type === "miss") {
        if (live) {
          sound.miss();
        }
      } else if (event.type === "slip") {
        const at = endAt(cat, event.end);
        const falling = !cat.grips.some(Boolean);
        render.say(
          falling ? copy[lang].call.fall : copy[lang].call.slip,
          { x: at.x, y: at.y + 40 },
          now,
          falling ? "red" : "white",
          falling ? 40 : 28
        );

        if (live) {
          if (falling) {
            sound.fall();
            navigator.vibrate?.([30, 40, 30]);
          } else {
            sound.slip();
          }
        }
      } else if (live) {
        run.falls += 1;
        run.fallen += event.drop;
        run.longest = Math.max(run.longest, event.drop);
        render.land(event.drop, centreOf(cat), now);
        sound.land(event.drop);
        navigator.vibrate?.(Math.min(80, 20 + event.drop / 20));
      }
    }
  };

  const steerTo = (point: Point) => {
    aim(cat, { x: point.x + offset.x, y: point.y + offset.y });
  };

  const down = (event: PointerEvent) => {
    if (
      active !== null ||
      phase === "done" ||
      (event.pointerType === "mouse" && event.button !== 0)
    ) {
      return;
    }

    event.preventDefault();
    begin();
    keys = new Set();
    react(release(cat), event.timeStamp);
    const point = render.toWorld(event.clientX, event.clientY);
    const end = pick(cat, point);

    if (!hold(cat, end)) {
      return;
    }

    canvas.setPointerCapture(event.pointerId);
    active = event.pointerId;
    const at = endAt(cat, end);
    const dx = at.x - point.x;
    const dy = at.y - point.y;
    const d = Math.hypot(dx, dy);
    const k = d > OFFSET ? OFFSET / d : 1;
    offset = { x: dx * k, y: dy * k };
    steerTo(point);
  };

  const move = (event: PointerEvent) => {
    if (event.pointerId === active && phase === "climbing") {
      steerTo(render.toWorld(event.clientX, event.clientY));
    }
  };

  const up = (event: PointerEvent) => {
    sound.unlock();

    if (event.pointerId === active) {
      active = null;

      if (phase === "climbing") {
        react(release(cat), event.timeStamp);
      }
    }
  };

  const keydown = (event: KeyboardEvent) => {
    const { code } = event;

    if (
      typing(event) ||
      shortcut(event) ||
      !isDirection(code) ||
      phase === "done"
    ) {
      return;
    }

    event.preventDefault();

    if (event.repeat || active !== null) {
      return;
    }

    begin();

    if (keys.size === 0 && cat.steering === null) {
      hold(cat, older(cat));
    }

    keys = new Set([...keys, code]);
  };

  const keyup = (event: KeyboardEvent) => {
    const { code } = event;

    if (!isDirection(code) || !keys.has(code)) {
      return;
    }

    keys = new Set([...keys].filter((each) => each !== code));

    if (keys.size === 0 && active === null && phase === "climbing") {
      react(release(cat), event.timeStamp);
    }
  };

  const steerKeys = () => {
    if (keys.size === 0 || cat.steering === null) {
      return;
    }

    const way = { x: 0, y: 0 };

    for (const key of keys) {
      way.x += DIRECTIONS[key].x;
      way.y += DIRECTIONS[key].y;
    }

    const length = Math.hypot(way.x, way.y) || 1;
    const at = endAt(cat, cat.steering);
    aim(cat, {
      x: at.x + (way.x / length) * KEY_REACH,
      y: at.y + (way.y / length) * KEY_REACH,
    });
  };

  const hide = () => {
    if (document.visibilityState === "hidden") {
      active = null;
      keys = new Set();

      if (phase === "climbing") {
        react(release(cat), performance.now());
      }
    }
  };

  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("lostpointercapture", up);
  canvas.addEventListener("contextmenu", block);
  window.addEventListener("keydown", keydown);
  window.addEventListener("keyup", keyup);
  document.addEventListener("visibilitychange", hide);

  const showDemo = (dt: number) => {
    demo += dt;

    if (demo > DEMO || topOf(cat) > DEMO_TOP) {
      restart();
    }

    return [...bot.tick(cat, dt), ...step(cat, dt)];
  };

  let frame = 0;

  const tick = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, now - previous) / 1000);
    previous = now;

    if (phase === "ready") {
      react(showDemo(dt), now);
    } else {
      steerKeys();
      const events = step(cat, dt);

      if (phase === "climbing") {
        run.seconds += dt;
        climb(now);
      }

      react(events, now);
    }

    meter();

    if (ending !== null && now >= ending.at) {
      on.over(ending.value);
      ending = null;
    }

    const next =
      phase === "climbing" ? nextOf(tenthsOf(run.peak), false) : null;

    render.draw(
      cat,
      {
        best: phase === "ready" ? 0 : save.best,
        guide: cat.steering === null ? null : cat.target,
        hint: phase === "ready" && cat.steering !== null ? cat.target : null,
        next: next === null ? null : next.stage,
      },
      dt,
      now,
      phase
    );
    frame = requestAnimationFrame(tick);
  };

  frame = requestAnimationFrame(tick);

  return {
    again: () => {
      if (phase === "done") {
        ending = null;
        restart();
        enter("ready");
      }
    },
    language: (next: Lang) => {
      lang = next;
      render.language(next);
    },
    quit: () => {
      if (phase === "climbing") {
        finish(performance.now(), false, QUIT);
      }
    },
    settings: (next: Settings) => {
      settings = next;
      storeSettings(settings);
      sound.mute(settings.muted);
      on.settings(settings);
    },
    stop: () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("lostpointercapture", up);
      canvas.removeEventListener("contextmenu", block);
      window.removeEventListener("keydown", keydown);
      window.removeEventListener("keyup", keyup);
      document.removeEventListener("visibilitychange", hide);
      sound.close();
    },
  };
};
