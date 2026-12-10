import { createAtlas } from "../../_lib/atlas";
import type { Lang } from "../../_lib/i18n";
import type { Point, Sprite } from "../../_lib/svg";
import {
  HEAD_BOX,
  bellStrokes,
  bells,
  catStrokes,
  courseStrokes,
  depths,
  frontPaw,
  glows,
  headAngle,
  headBody,
  ink,
  lanternStrokes,
  pawStrokes,
  sky,
  stars,
  toScreen,
} from "./art";
import type { Glow, Mood, Stroke, View } from "./art";
import { RADIUS, centreOf, contactOf, drainOf, endAt } from "./body";
import type { Cat, End } from "./body";
import { METRE } from "./course";
import type { Stage } from "./course";

interface Floater {
  text: string;
  at: Point;
  born: number;
  tone: "gold" | "white" | "red";
  size: number;
}

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  born: number;
  life: number;
  color: string;
  size: number;
}

export interface Frame {
  guide: Point | null;
  hint: Point | null;
  best: number;
  next: Stage | null;
}

const WIDE = 520;
const TALL = 880;
const FLOAT = 1400;
const RING = 30;
const LOW = 0.4;
const MAX_MOTES = 240;

export type Framing = "ready" | "climbing" | "done";

const framings: Record<Framing, { floor: number; lift: number }> = {
  climbing: { floor: 0.3, lift: 0.08 },
  done: { floor: -0.06, lift: -0.2 },
  ready: { floor: -0.02, lift: -0.14 },
};

const moods: readonly Mood[] = ["calm", "strain", "fall"];

const heads: Record<Mood, Sprite> = {
  calm: { body: headBody("calm"), box: HEAD_BOX },
  fall: { body: headBody("fall"), box: HEAD_BOX },
  strain: { body: headBody("strain"), box: HEAD_BOX },
};

const tones = {
  gold: ["#fff6d8", ink.amber, "#c9862c"],
  red: ["#ffe0d6", "#ff8a6a", "#d6402a"],
  white: ["#ffffff", ink.cream, "#e9d9c3"],
} as const;

const ringColour = (left: number) => (left < 0.7 ? ink.amber : ink.cream);

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const easeOut = (t: number) => 1 - (1 - clamp01(t)) ** 3;

export const createRenderer = (canvas: HTMLCanvasElement, calm: boolean) => {
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Canvas 2D is not available");
  }

  const ctx = context;

  const font =
    getComputedStyle(document.documentElement)
      .getPropertyValue("--font-mincho")
      .trim() || "serif";

  const atlas = createAtlas(
    moods.map((mood) => heads[mood]),
    () => ""
  );

  const paths = new Map<string, Path2D>();
  let width = 0;
  let height = 0;
  let dpr = 1;
  let view: View = { height: 0, scale: 1, width: 0, x: 0, y: 0 };
  let cam: Point | null = null;
  let low = 0;
  let floaters: Floater[] = [];
  let motes: Mote[] = [];
  let shake = 0;
  let lang: Lang = "ja";

  const pathOf = (d: string) => {
    let found = paths.get(d);

    if (found === undefined) {
      found = new Path2D(d);

      if (paths.size > 400) {
        paths.clear();
      }

      paths.set(d, found);
    }

    return found;
  };

  const paint = (stroke: Stroke, fresh = false) => {
    const trace = fresh ? new Path2D(stroke.d) : pathOf(stroke.d);
    ctx.save();
    ctx.globalAlpha *= stroke.alpha ?? 1;

    if (stroke.clip !== undefined) {
      ctx.clip(pathOf(stroke.clip));
    }

    if (stroke.fill !== undefined) {
      ctx.fillStyle = stroke.fill;
      ctx.fill(trace);
    }

    if (stroke.stroke !== undefined) {
      ctx.strokeStyle = stroke.stroke;
      ctx.lineWidth = stroke.width ?? 1;
      ctx.lineCap = stroke.cap ?? "round";
      ctx.lineJoin = "round";

      if (stroke.dash !== undefined) {
        ctx.setLineDash(stroke.dash.split(" ").map(Number));
        ctx.lineDashOffset = stroke.offset ?? 0;
      }

      ctx.stroke(trace);
    }

    ctx.restore();
  };

  const glow = ({ x, y, r, color, alpha }: Glow) => {
    const fill = ctx.createRadialGradient(x, y, 0, x, y, r);
    fill.addColorStop(0, color);
    fill.addColorStop(1, "rgb(0 0 0 / 0)");
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = fill;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
  };

  const fit = (cat: Cat, dt: number, framing: Framing) => {
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);

    if (
      canvas.clientWidth !== width ||
      canvas.clientHeight !== height ||
      nextDpr !== dpr
    ) {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      dpr = nextDpr;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    const scale = Math.min(width / WIDE, height / TALL) * 1.05;
    const centre = centreOf(cat);
    const { floor, lift } = framings[framing];

    const goal = {
      x: Math.max(-1000, Math.min(900, centre.x)),
      y: Math.max((floor * height) / scale, centre.y + (lift * height) / scale),
    };

    if (cam === null || calm) {
      cam = goal;
    } else {
      const k = Math.min(1, dt * 3.2);
      cam = {
        x: cam.x + (goal.x - cam.x) * k,
        y: cam.y + (goal.y - cam.y) * k,
      };
    }

    const jolt = calm ? 0 : shake * Math.sin(performance.now() / 22) * 10;
    view = { height, scale, width, x: cam.x + jolt / scale, y: cam.y };
    atlas.prepare(scale * dpr);
  };

  const screen = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const world = (factor = 0) => {
    ctx.setTransform(
      view.scale * dpr,
      0,
      0,
      -view.scale * dpr,
      (width / 2 - view.x * (1 - factor) * view.scale) * dpr,
      (height / 2 + view.y * (1 - factor) * view.scale) * dpr
    );
  };

  const backdrop = (now: number) => {
    screen();

    const fill = ctx.createLinearGradient(
      0,
      toScreen(view, { x: 0, y: sky[0][0] }).y,
      0,
      toScreen(view, { x: 0, y: sky.at(-1)?.[0] ?? 0 }).y
    );

    for (const [i, [, color]] of sky.entries()) {
      fill.addColorStop(i / (sky.length - 1), color);
    }

    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = ink.moon;

    for (const [i, star] of stars.entries()) {
      const p = toScreen(view, star, 0.7);

      if (p.x < -4 || p.y < -4 || p.x > width + 4 || p.y > height + 4) {
        continue;
      }

      ctx.globalAlpha = calm ? 0.8 : 0.55 + Math.sin(now / 600 + i * 1.7) * 0.3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;

    for (const depth of depths) {
      world(depth.factor);

      for (const each of depth.glows) {
        glow(each);
      }

      for (const stroke of depth.strokes) {
        paint(stroke);
      }
    }
  };

  const scenery = (now: number) => {
    world();

    for (const each of glows) {
      glow(each);
    }

    for (const stroke of courseStrokes) {
      paint(stroke);
    }

    const swing = calm ? 0 : now / 500;

    for (const bell of bells) {
      for (const stroke of bellStrokes(bell, swing)) {
        paint(stroke, true);
      }
    }

    for (const stroke of lanternStrokes(swing)) {
      paint(stroke, true);
    }
  };

  const label = (
    text: string,
    x: number,
    y: number,
    px: number,
    fill: readonly string[]
  ) => {
    ctx.font = `700 ${px}px ${font}`;
    const shade = ctx.createLinearGradient(0, y - px, 0, y);

    for (const [i, color] of fill.entries()) {
      shade.addColorStop(i / Math.max(1, fill.length - 1), color);
    }

    ctx.lineWidth = px * 0.16;
    ctx.lineJoin = "round";
    ctx.strokeStyle = ink.line;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = shade;
    ctx.fillText(text, x, y);
  };

  const heightLine = (at: number, text: string, gold: boolean) => {
    const { y } = toScreen(view, { x: 0, y: at });

    if (y < -40 || y > height + 40) {
      return;
    }

    screen();
    ctx.save();
    ctx.setLineDash([18, 12]);
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.75;
    ctx.strokeStyle = gold ? ink.amber : ink.cream;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    ctx.textBaseline = gold ? "top" : "bottom";
    ctx.textAlign = "left";
    label(
      text,
      14,
      gold ? y + 8 : y - 6,
      Math.max(17, Math.min(26, width / 22)),
      gold ? tones.gold : tones.white
    );
    ctx.restore();
  };

  const lines = (frame: Frame) => {
    if (frame.next !== null) {
      heightLine(
        frame.next.at,
        `${frame.next.name[lang]} ${(frame.next.at / METRE).toFixed(1)}m`,
        false
      );
    }

    if (frame.best > 0) {
      heightLine(
        (frame.best / 10) * METRE + RADIUS,
        `${lang === "ja" ? "ベスト" : "Best"} ${(frame.best / 10).toFixed(1)}m`,
        true
      );
    }
  };

  const moodOf = (cat: Cat): Mood => {
    if (!cat.grips.some(Boolean)) {
      return "fall";
    }

    return cat.steering !== null || low > 0 ? "strain" : "calm";
  };

  const body = (cat: Cat, now: number) => {
    screen();
    const points = cat.x.map((x, i) => toScreen(view, { x, y: cat.y[i] }));

    const strokes = catStrokes(
      points,
      view.scale,
      { at: points.at(-1) ?? points[0], held: cat.grips[1] !== null },
      calm ? 0 : now / 1000
    );

    for (const stroke of strokes) {
      paint(stroke, true);
    }

    const sprite = atlas.sprite(heads[moodOf(cat)]);

    if (sprite !== null) {
      const angle = headAngle(points);
      ctx.save();
      ctx.translate(points[0].x, points[0].y);
      ctx.rotate(angle);
      ctx.scale(1, Math.abs(angle) > Math.PI / 2 ? -1 : 1);
      ctx.drawImage(
        sprite,
        HEAD_BOX.x * view.scale,
        HEAD_BOX.y * view.scale,
        HEAD_BOX.w * view.scale,
        HEAD_BOX.h * view.scale
      );
      ctx.restore();
    }

    for (const stroke of pawStrokes(
      { at: frontPaw(points, view.scale), held: cat.grips[0] !== null },
      view.scale
    )) {
      paint(stroke, true);
    }
  };

  const ring = (cat: Cat, end: End, now: number) => {
    const held = cat.grips[end];

    if (held === null || drainOf(held) === 0) {
      return;
    }

    const left = cat.stamina[end];
    const urgent = left < LOW;
    const pulse = calm ? 1 : 1 + Math.sin(now / (urgent ? 70 : 160)) * 0.08;
    const wobble = urgent && !calm ? Math.sin(now / 30) * 3 : 0;
    const p = toScreen(view, endAt(cat, end));
    const r = RING * view.scale * pulse;
    const x = p.x + wobble;
    screen();
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineWidth = 9 * view.scale;
    ctx.strokeStyle = "rgb(20 18 40 / 0.55)";
    ctx.beginPath();
    ctx.arc(x, p.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 7 * view.scale;
    ctx.strokeStyle = urgent ? "#ff5a4a" : ringColour(left);
    ctx.beginPath();
    ctx.arc(
      x,
      p.y,
      r,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * Math.max(0.001, left)
    );
    ctx.stroke();

    if (urgent) {
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      label(
        "!",
        x + r * 0.9,
        p.y - r * 0.8,
        Math.max(26, 34 * view.scale),
        tones.red
      );
    }

    ctx.restore();
  };

  const target = (cat: Cat, frame: Frame, now: number) => {
    if (cat.steering === null) {
      return;
    }

    const end = endAt(cat, cat.steering);
    const p = toScreen(view, end);
    const steady = contactOf(end.x, end.y, 4) !== null;
    screen();
    ctx.save();

    if (frame.guide !== null) {
      const g = toScreen(view, frame.guide);
      ctx.setLineDash([10, 10]);
      ctx.lineDashOffset = calm ? 0 : -now / 30;
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgb(255 246 234 / 0.6)";
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(g.x, g.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const r = (steady ? 24 : 20) * view.scale + 6;
    const spin = calm ? 0 : now / 400;
    ctx.lineWidth = steady ? 5 : 3;
    ctx.strokeStyle = steady ? ink.amber : "rgb(255 246 234 / 0.75)";

    for (let k = 0; k < 4; k += 1) {
      const a = spin + (k * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, a + 0.25, a + Math.PI / 2 - 0.25);
      ctx.stroke();
    }

    ctx.restore();
  };

  const hint = (frame: Frame, now: number) => {
    if (frame.hint === null) {
      return;
    }

    const p = toScreen(view, frame.hint);
    const bob = calm ? 0 : Math.sin(now / 200) * 3;
    screen();
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = "rgb(255 255 255 / 0.25)";
    ctx.strokeStyle = ink.cream;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x + 18, p.y + 22 + bob, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  const spray = (at: Point, count: number, color: string, now: number) => {
    for (let i = 0; i < count && motes.length < MAX_MOTES; i += 1) {
      const angle = Math.random() * Math.PI;
      const speed = 60 + Math.random() * 160;
      motes.push({
        born: now,
        color,
        life: 500 + Math.random() * 400,
        size: 3 + Math.random() * 4,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        x: at.x,
        y: at.y,
      });
    }
  };

  const sweat = (cat: Cat, now: number) => {
    if (calm || low === 0 || Math.random() > 0.12) {
      return;
    }

    const head = endAt(cat, 0);
    motes.push({
      born: now,
      color: "#bfe6ff",
      life: 600,
      size: 4,
      vx: (Math.random() - 0.5) * 120,
      vy: 120 + Math.random() * 60,
      x: head.x,
      y: head.y + 16,
    });
  };

  const dust = (dt: number, now: number) => {
    motes = motes.filter((mote) => now - mote.born < mote.life);
    screen();

    for (const mote of motes) {
      mote.vy -= 500 * dt;
      mote.x += mote.vx * dt;
      mote.y += mote.vy * dt;
      const p = toScreen(view, mote);
      ctx.globalAlpha = 1 - (now - mote.born) / mote.life;
      ctx.fillStyle = mote.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, mote.size * Math.max(0.6, view.scale), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
  };

  const words = (now: number) => {
    floaters = floaters.filter((each) => now - each.born < FLOAT);
    screen();
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (const each of floaters) {
      const t = (now - each.born) / FLOAT;
      const pop = calm ? 1 : 0.6 + easeOut(t * 5) * 0.4;
      const p = toScreen(view, each.at);
      ctx.globalAlpha = t > 0.75 ? (1 - t) / 0.25 : 1;
      label(
        each.text,
        Math.max(80, Math.min(width - 80, p.x)),
        Math.max(60, p.y - (calm ? 0 : easeOut(t) * 50)),
        each.size * pop,
        tones[each.tone]
      );
    }

    ctx.restore();
  };

  const say = (
    text: string,
    at: Point,
    now: number,
    tone: Floater["tone"] = "white",
    size = 30
  ) => {
    floaters = [...floaters.slice(-5), { at, born: now, size, text, tone }];
  };

  return {
    draw: (
      cat: Cat,
      frame: Frame,
      dt: number,
      now: number,
      framing: Framing
    ) => {
      fit(cat, dt, framing);
      low = cat.grips.some(
        (held, i) => held !== null && drainOf(held) > 0 && cat.stamina[i] < LOW
      )
        ? 1
        : 0;
      shake = Math.max(0, shake - dt * 2.5);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      backdrop(now);
      scenery(now);
      lines(frame);
      sweat(cat, now);
      body(cat, now);
      ring(cat, 0, now);
      ring(cat, 1, now);
      target(cat, frame, now);
      hint(frame, now);
      dust(dt, now);
      words(now);
    },
    grip: (at: Point, now: number) => {
      spray(at, 6, "rgb(255 246 234 / 0.9)", now);
    },
    land: (drop: number, at: Point, now: number) => {
      shake = Math.min(1, drop / 600);
      spray(at, 16, "rgb(220 200 255 / 0.9)", now);
      say(
        `−${(drop / METRE).toFixed(1)}m`,
        { x: at.x, y: at.y + 60 },
        now,
        "red",
        34
      );
    },
    language: (next: Lang) => {
      lang = next;
    },
    reset: () => {
      floaters = [];
      motes = [];
      shake = 0;
      cam = null;
    },
    say,
    summit: (at: Point, now: number) => {
      const colors = [ink.amber, ink.pink, "#9fe6ff", ink.cream, ink.orange];

      for (let k = 0; k < 5; k += 1) {
        const centre = {
          x: at.x + (Math.random() - 0.5) * 260,
          y: at.y + 60 + Math.random() * 160,
        };

        for (let i = 0; i < 28 && motes.length < MAX_MOTES; i += 1) {
          const angle = (i / 28) * Math.PI * 2;
          const speed = 160 + Math.random() * 80;
          motes.push({
            born: now + k * 180,
            color: colors[(i + k) % colors.length],
            life: 1300,
            size: 4,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed + 120,
            x: centre.x,
            y: centre.y,
          });
        }
      }
    },
    toWorld: (clientX: number, clientY: number): Point => {
      const rect = canvas.getBoundingClientRect();

      return {
        x: view.x + (clientX - rect.left - view.width / 2) / view.scale,
        y: view.y - (clientY - rect.top - view.height / 2) / view.scale,
      };
    },
  };
};
