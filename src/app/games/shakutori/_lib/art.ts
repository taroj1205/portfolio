import { curve, docOf, n, seeded } from "../../_lib/svg";
import type { Point } from "../../_lib/svg";
import { COUNT, GAP, RADIUS } from "./body";
import { PAGODA, SUMMIT, solids, tiers } from "./course";
import type { Kind, Solid } from "./course";

export const ink = {
  amber: "#ffcf7a",
  apricot: "#f6a86c",
  beam: "#6b4433",
  black: "#2b2735",
  bronze: "#c99a45",
  bronzeLight: "#f1d58b",
  cobble: "#5f5273",
  cream: "#fff6ea",
  crate: "#cf8f52",
  crateDark: "#a4683a",
  dusk: "#b45f7c",
  fence: "#6e4a39",
  fenceDark: "#543628",
  ground: "#4a3f5e",
  hill: "#2a2350",
  indigo: "#161838",
  jewel: "#f5c24f",
  lacquer: "#2f6d5d",
  line: "#1b1a33",
  moon: "#fff2cf",
  orange: "#ec8a3c",
  pink: "#f497a8",
  plaster: "#f0e4cf",
  plasterShade: "#d9c8ad",
  rafter: "#c8432f",
  stone: "#8f8aa3",
  stoneDark: "#77718c",
  tile: "#46608a",
  tileLight: "#7393c0",
  town: "#3a2f68",
  violet: "#4a3a7c",
} as const;

export const sky = [
  [0, ink.apricot],
  [520, ink.dusk],
  [1300, ink.violet],
  [2500, ink.indigo],
] as const;

export interface Stroke {
  d: string;
  fill?: string;
  stroke?: string;
  width?: number;
  dash?: string;
  offset?: number;
  cap?: "round" | "butt";
  alpha?: number;
  clip?: string;
}

export interface Glow {
  x: number;
  y: number;
  r: number;
  color: string;
  alpha: number;
}

const OUTLINE = 4;

const poly = (points: readonly Point[]) =>
  `M${points.map((p) => `${n(p.x)} ${n(p.y)}`).join("L")}Z`;

const line = (a: Point, b: Point) => `M${n(a.x)} ${n(a.y)}L${n(b.x)} ${n(b.y)}`;

const box = (x0: number, y0: number, x1: number, y1: number) =>
  poly([
    { x: x0, y: y0 },
    { x: x1, y: y0 },
    { x: x1, y: y1 },
    { x: x0, y: y1 },
  ]);

const circle = (x: number, y: number, r: number) =>
  `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-r * 2)} 0Z`;

const oval = (x: number, y: number, rx: number, ry: number) =>
  `M${n(x - rx)} ${n(y)}a${n(rx)} ${n(ry)} 0 1 0 ${n(rx * 2)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-rx * 2)} 0Z`;

const fills: Record<Kind, string> = {
  cap: ink.tile,
  core: ink.plaster,
  crate: ink.crate,
  eave: ink.tile,
  edge: ink.hill,
  fence: ink.fence,
  ground: ink.ground,
  house: ink.plaster,
  jewel: ink.jewel,
  pole: ink.bronze,
  ring: ink.bronze,
  tiles: ink.tile,
  base: ink.stone,
};

const rows = (solid: Solid, gap: number, count: number) => {
  const out: string[] = [];

  for (const [i, a] of solid.points.entries()) {
    const b = solid.points[(i + 1) % solid.points.length];
    const normal = solid.normals[i];

    if (normal.y <= 0.2 || !solid.slick[i]) {
      continue;
    }

    for (let k = 1; k <= count; k += 1) {
      const shift = k * gap;
      out.push(
        line(
          { x: a.x - normal.x * shift, y: a.y - normal.y * shift },
          { x: b.x - normal.x * shift, y: b.y - normal.y * shift }
        )
      );
    }
  }

  return out.join("");
};

type Detail = Omit<Stroke, "clip">;

const tiled = (solid: Solid): Detail[] => {
  const { x0, x1, y0 } = solid.box;

  const under =
    solid.kind === "tiles"
      ? []
      : [
          { d: box(x0 - 20, y0, x1 + 20, y0 + 11), fill: ink.rafter },
          {
            d: Array.from({ length: Math.floor((x1 - x0) / 18) }, (_, i) =>
              box(x0 + 8 + i * 18, y0 + 3, x0 + 14 + i * 18, y0 + 9)
            ).join(""),
            fill: ink.cream,
          },
        ];

  return [...under, { d: rows(solid, 9, 3), stroke: ink.tileLight, width: 3 }];
};

const details: Record<Kind, (solid: Solid) => Detail[]> = {
  ground: (solid) => {
    const { x0 } = solid.box;

    const random = seeded(3);

    const stones = Array.from({ length: 90 }, (_, i) => {
      const x = x0 + i * 42 + random() * 10;
      const y = -18 - random() * 30 - (i % 2) * 40;

      return oval(x, y, 15 + random() * 6, 9 + random() * 3);
    }).join("");

    return [{ d: stones, fill: ink.cobble }];
  },
  crate: (solid) => {
    const { x0, x1, y0, y1 } = solid.box;

    return [
      {
        d: box(x0 + 9, y0 + 9, x1 - 9, y1 - 9),
        stroke: ink.crateDark,
        width: 5,
      },
      {
        d: `${line({ x: x0 + 9, y: y0 + 9 }, { x: x1 - 9, y: y1 - 9 })}${line({ x: x0 + 9, y: y1 - 9 }, { x: x1 - 9, y: y0 + 9 })}`,
        stroke: ink.crateDark,
        width: 6,
      },
    ];
  },
  fence: (solid) => {
    const { x0, x1, y0, y1 } = solid.box;

    return [
      {
        d: `${line({ x: x0 + 13, y: y0 }, { x: x0 + 13, y: y1 })}${line({ x: x0 + 27, y: y0 }, { x: x0 + 27, y: y1 })}`,
        stroke: ink.fenceDark,
        width: 3,
      },
      { d: box(x0, y1 - 14, x1, y1), fill: ink.fenceDark },
    ];
  },
  house: (solid) => {
    const { x0, x1, y0, y1 } = solid.box;

    const lattice = Array.from({ length: 5 }, (_, i) =>
      line({ x: x0 + 52 + i * 20, y: 150 }, { x: x0 + 52 + i * 20, y: 262 })
    ).join("");

    return [
      { d: box(x0 + 40, 150, x0 + 150, 262), fill: ink.amber },
      {
        d: `${lattice}${line({ x: x0 + 40, y: 206 }, { x: x0 + 150, y: 206 })}`,
        stroke: ink.beam,
        width: 4,
      },
      { d: box(x0 + 196, 0, x0 + 300, 214), fill: ink.amber },
      {
        d: `${line({ x: x0 + 248, y: 0 }, { x: x0 + 248, y: 214 })}${line({ x: x0 + 196, y: 107 }, { x: x0 + 300, y: 107 })}`,
        stroke: ink.beam,
        width: 4,
      },
      {
        d: [
          box(x0, y0, x0 + 14, y1),
          box(x1 - 14, y0, x1, y1),
          box(x0 + 172, y0, x0 + 186, y1),
          box(x0, 296, x1, 310),
          box(x0, 0, x1, 14),
        ].join(""),
        fill: ink.beam,
      },
    ];
  },
  tiles: tiled,
  eave: tiled,
  cap: tiled,
  base: (solid) => {
    const { x0, x1 } = solid.box;

    return [
      {
        d: [
          line({ x: x0, y: 40 }, { x: x1, y: 40 }),
          ...Array.from({ length: 8 }, (_, i) =>
            line(
              { x: x0 + 36 + i * 72 + (i % 2) * 20, y: i % 2 === 0 ? 0 : 40 },
              {
                x: x0 + 36 + i * 72 + (i % 2) * 20,
                y: i % 2 === 0 ? 40 : 80,
              }
            )
          ),
        ].join(""),
        stroke: ink.stoneDark,
        width: 4,
      },
    ];
  },
  core: (solid) => {
    const { x0, x1, y0, y1 } = solid.box;

    const mid = (x0 + x1) / 2;

    return [
      { d: box(mid - 42, y0, mid + 42, y0 + 170), fill: ink.lacquer },
      {
        d: Array.from({ length: 4 }, (_, i) =>
          line(
            { x: mid - 42 + (i + 1) * 17, y: y0 },
            { x: mid - 42 + (i + 1) * 17, y: y0 + 170 }
          )
        ).join(""),
        stroke: ink.line,
        width: 3,
        alpha: 0.5,
      },
      {
        d: [
          box(x0, y0, x0 + 18, y1),
          box(x1 - 18, y0, x1, y1),
          box(mid - 54, y0, mid - 42, y0 + 182),
          box(mid + 42, y0, mid + 54, y0 + 182),
          box(x0, y0 + 182, x1, y0 + 196),
        ].join(""),
        fill: ink.rafter,
      },
    ];
  },
  pole: (solid) => {
    const { x0, y0, y1 } = solid.box;

    return [
      {
        d: line({ x: x0 + 6, y: y0 }, { x: x0 + 6, y: y1 }),
        stroke: ink.bronzeLight,
        width: 4,
      },
    ];
  },
  ring: (solid) => {
    const { x0, x1, y1 } = solid.box;

    return [
      {
        d: line({ x: x0 + 6, y: y1 - 4 }, { x: x1 - 6, y: y1 - 4 }),
        stroke: ink.bronzeLight,
        width: 4,
      },
    ];
  },
  jewel: () => [
    {
      d: `M${n(PAGODA - 12)} ${n(SUMMIT - 74)}Q${n(PAGODA - 22)} ${n(SUMMIT - 40)} ${n(PAGODA - 2)} ${n(SUMMIT - 18)}`,
      stroke: ink.cream,
      width: 6,
      cap: "round",
    },
  ],
  edge: () => [],
};

export const courseStrokes: readonly Stroke[] = solids.flatMap((solid) => {
  const outline = poly(solid.points);

  return [
    { d: outline, fill: fills[solid.kind] },
    ...details[solid.kind](solid).map((each) => ({ ...each, clip: outline })),
    { d: outline, stroke: ink.line, width: OUTLINE },
  ];
});

export interface Bell {
  x: number;
  y: number;
  phase: number;
}

export const bells: readonly Bell[] = tiers.flatMap((tier, i) => {
  const reach = tier.half + tier.over;

  return [
    { phase: i * 1.7, x: PAGODA - reach + 6, y: tier.top },
    { phase: i * 1.7 + 0.8, x: PAGODA + reach - 6, y: tier.top },
  ];
});

export const bellStrokes = (bell: Bell, swing: number): Stroke[] => {
  const angle = Math.sin(swing + bell.phase) * 0.18;
  const sx = Math.sin(angle);
  const cx = Math.cos(angle);

  const at = (dx: number, dy: number) => ({
    x: bell.x + dx * cx + dy * sx,
    y: bell.y - dx * sx + dy * cx,
  });

  const top = at(0, -14);
  const body = [at(-7, -14), at(7, -14), at(9, -32), at(-9, -32)];

  return [
    { d: line({ x: bell.x, y: bell.y }, top), stroke: ink.line, width: 2 },
    { d: poly(body), fill: ink.bronze, stroke: ink.line, width: 2.5 },
  ];
};

const LANTERN = { x: -470, y: 362 } as const;

export const lanternStrokes = (swing: number): Stroke[] => {
  const dx = Math.sin(swing * 0.8) * 4;
  const cx = LANTERN.x + dx;
  const cy = LANTERN.y - 56;

  return [
    {
      d: line({ x: LANTERN.x, y: LANTERN.y }, { x: cx, y: cy + 20 }),
      stroke: ink.line,
      width: 2,
    },
    { d: oval(cx, cy, 16, 21), fill: ink.rafter, stroke: ink.line, width: 3 },
    {
      d: `${line({ x: cx - 15, y: cy + 6 }, { x: cx + 15, y: cy + 6 })}${line({ x: cx - 15, y: cy - 6 }, { x: cx + 15, y: cy - 6 })}`,
      stroke: ink.line,
      width: 1.5,
      alpha: 0.45,
    },
    { d: box(cx - 9, cy + 18, cx + 9, cy + 23), fill: ink.line },
    { d: box(cx - 9, cy - 23, cx + 9, cy - 18), fill: ink.line },
  ];
};

export const glows: readonly Glow[] = [
  { alpha: 0.5, color: ink.amber, r: 90, x: LANTERN.x, y: LANTERN.y - 56 },
  { alpha: 0.35, color: ink.amber, r: 130, x: -395, y: 206 },
  { alpha: 0.35, color: ink.amber, r: 120, x: -252, y: 107 },
  { alpha: 0.55, color: ink.jewel, r: 120, x: PAGODA, y: SUMMIT - 50 },
];

export interface Depth {
  factor: number;
  strokes: readonly Stroke[];
  glows: readonly Glow[];
}

const MOON = { r: 150, x: PAGODA + 40, y: 1185 } as const;

const moonLayer: Depth = {
  factor: 0.55,
  glows: [
    { alpha: 0.4, color: ink.moon, r: MOON.r * 2.6, x: MOON.x, y: MOON.y },
  ],
  strokes: [
    { d: circle(MOON.x, MOON.y, MOON.r), fill: ink.moon },
    {
      d: [
        circle(MOON.x - 50, MOON.y + 40, 26),
        circle(MOON.x + 46, MOON.y - 30, 34),
        circle(MOON.x - 20, MOON.y - 70, 14),
      ].join(""),
      fill: "#f2dfb0",
      alpha: 0.7,
    },
  ],
};

const skyline = (seed: number, base: number, lift: number, step: number) => {
  const random = seeded(seed);
  const points: Point[] = [{ x: -2600, y: -400 }];
  const windows: string[] = [];

  for (let x = -2600; x < 2600; x += step) {
    const h = base + random() * lift;
    const w = step * (0.6 + random() * 0.3);
    const peak = random() > 0.6 ? h + 40 : h;
    points.push(
      { x, y: h },
      { x: x + w * 0.5, y: peak },
      { x: x + w, y: h },
      { x: x + w, y: h - 30 },
      { x: x + step, y: h - 30 }
    );

    if (random() > 0.45) {
      windows.push(box(x + w * 0.3, h - 70, x + w * 0.3 + 18, h - 48));
    }
  }

  points.push({ x: 2600, y: -400 });

  return { body: poly(points), windows: windows.join("") };
};

const far = skyline(11, 300, 220, 220);
const near = skyline(29, 110, 130, 150);

export const depths: readonly Depth[] = [
  moonLayer,
  {
    factor: 0.4,
    glows: [],
    strokes: [{ alpha: 0.85, d: far.body, fill: ink.hill }],
  },
  {
    factor: 0.2,
    glows: [],
    strokes: [
      { d: near.body, fill: ink.town },
      { alpha: 0.75, d: near.windows, fill: ink.amber },
    ],
  },
];

export interface Star {
  x: number;
  y: number;
  r: number;
}

export const stars: readonly Star[] = (() => {
  const random = seeded(17);

  return Array.from({ length: 160 }, () => ({
    r: 1.2 + random() * 1.6,
    x: -2000 + random() * 4000,
    y: 900 + random() * 2400,
  }));
})();

export interface View {
  x: number;
  y: number;
  scale: number;
  width: number;
  height: number;
}

export const toScreen = (view: View, p: Point, factor = 0): Point => ({
  x: view.width / 2 + (p.x - view.x * (1 - factor)) * view.scale,
  y: view.height / 2 - (p.y - view.y * (1 - factor)) * view.scale,
});

export type Mood = "calm" | "strain" | "fall";

const HEAD = 19;

const faces: Record<Mood, string> = {
  calm: `<circle cx="7" cy="-5" r="2.6" fill="${ink.line}"/><circle cx="7" cy="6" r="2.6" fill="${ink.line}"/><path d="M15 -2Q12 0 15 2" fill="none" stroke="${ink.line}" stroke-width="1.6" stroke-linecap="round"/>`,
  fall: `<circle cx="6" cy="-6" r="4.2" fill="${ink.cream}" stroke="${ink.line}" stroke-width="1.6"/><circle cx="6" cy="7" r="4.2" fill="${ink.cream}" stroke="${ink.line}" stroke-width="1.6"/><circle cx="7" cy="-6" r="1.8" fill="${ink.line}"/><circle cx="7" cy="7" r="1.8" fill="${ink.line}"/><ellipse cx="15" cy="0.5" rx="2.6" ry="3.6" fill="${ink.rafter}" stroke="${ink.line}" stroke-width="1.2"/>`,
  strain: `<path d="M4 -9L9 -5L4 -2M4 3L9 6L4 10" fill="none" stroke="${ink.line}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 -2.5L16 0L14 2.5" fill="none" stroke="${ink.line}" stroke-width="1.6" stroke-linecap="round"/>`,
};

export const headBody = (mood: Mood) =>
  [
    `<path d="M-6 -14L-16 -27L-1 -18Z" fill="${ink.orange}" stroke="${ink.line}" stroke-width="2.4" stroke-linejoin="round"/>`,
    `<path d="M-6 14L-16 27L-1 18Z" fill="${ink.black}" stroke="${ink.line}" stroke-width="2.4" stroke-linejoin="round"/>`,
    `<circle r="${HEAD}" fill="${ink.cream}" stroke="${ink.line}" stroke-width="3"/>`,
    `<path d="M-15 -10Q-6 -16 2 -15Q-4 -8 -12 -3Z" fill="${ink.orange}"/>`,
    `<path d="M-14 10Q-6 15 0 15Q-6 9 -12 5Z" fill="${ink.black}"/>`,
    faces[mood],
    `<circle cx="17" cy="0" r="2.4" fill="${ink.pink}"/>`,
    `<path d="M12 -8L24 -12M12 8L24 12M13 -5L25 -6M13 5L25 6" stroke="${ink.line}" stroke-width="1.1" stroke-linecap="round" opacity="0.7"/>`,
    `<ellipse cx="9" cy="-11" rx="3.2" ry="2" fill="${ink.pink}" opacity="0.55"/>`,
    `<ellipse cx="9" cy="11" rx="3.2" ry="2" fill="${ink.pink}" opacity="0.55"/>`,
  ].join("");

export const HEAD_BOX = { h: 64, w: 64, x: -32, y: -32 } as const;

const tailOf = (points: readonly Point[], scale: number, t: number) => {
  const last = points.at(-1) ?? points[0];
  const before = points.at(-2) ?? last;
  const dx = last.x - before.x;
  const dy = last.y - before.y;
  const d = Math.hypot(dx, dy) || 1;
  const ux = dx / d;
  const uy = dy / d;
  const curl = Math.sin(t * 2.2) * 0.5 + 0.9;

  return Array.from({ length: 6 }, (_, i) => {
    const s = (i / 5) * 46 * scale;
    const bend = (i / 5) ** 2 * curl * 30 * scale;

    return { x: last.x + ux * s - uy * bend, y: last.y + uy * s + ux * bend };
  });
};

export interface Paw {
  at: Point;
  held: boolean;
}

export const pawStrokes = ({ at, held }: Paw, scale: number): Stroke[] => [
  {
    d: oval(at.x, at.y, 8.5 * scale, 7 * scale),
    fill: ink.cream,
    stroke: ink.line,
    width: 2.4 * scale,
  },
  ...(held
    ? [
        {
          cap: "round" as const,
          d: [-4, 0, 4]
            .map((k) =>
              line(
                { x: at.x + k * scale, y: at.y + 4 * scale },
                { x: at.x + k * 1.2 * scale, y: at.y + 9 * scale }
              )
            )
            .join(""),
          stroke: ink.line,
          width: 1.6 * scale,
        },
      ]
    : []),
];

export const catStrokes = (
  points: readonly Point[],
  scale: number,
  back: Paw,
  t: number
): Stroke[] => {
  const spine = curve(points);
  const tail = curve(tailOf(points, scale, t));
  const width = RADIUS * 2.4 * scale;

  const lengthDash = (on: number, off: number) =>
    `${n(on * GAP * scale)} ${n(off * GAP * scale)}`;

  return [
    {
      cap: "round",
      d: tail,
      stroke: ink.line,
      width: 13 * scale,
    },
    {
      cap: "round",
      d: tail,
      stroke: ink.orange,
      width: 8 * scale,
    },
    {
      cap: "butt",
      d: tail,
      dash: `${n(9 * scale)} ${n(9 * scale)}`,
      stroke: ink.black,
      width: 8 * scale,
    },
    { cap: "round", d: spine, stroke: ink.line, width: width + 6 * scale },
    { cap: "round", d: spine, stroke: ink.cream, width },
    {
      cap: "butt",
      d: spine,
      dash: lengthDash(1.6, 3.1),
      offset: -GAP * 1.6 * scale,
      stroke: ink.orange,
      width: width - 2 * scale,
    },
    {
      cap: "butt",
      d: spine,
      dash: lengthDash(1.1, 3.6),
      offset: -GAP * 4.2 * scale,
      stroke: ink.black,
      width: width - 2 * scale,
    },
    ...pawStrokes(back, scale),
  ];
};

export const headAngle = (points: readonly Point[]) => {
  const [a, b] = points;

  return Math.atan2(a.y - b.y, a.x - b.x);
};

export const frontPaw = (points: readonly Point[], scale: number): Point => {
  const angle = headAngle(points);

  return {
    x: points[0].x + Math.cos(angle) * 15 * scale,
    y: points[0].y + Math.sin(angle) * 15 * scale,
  };
};

const strokeSvg = (stroke: Stroke, clipId?: string) =>
  `<path d="${stroke.d}" fill="${stroke.fill ?? "none"}"${stroke.stroke === undefined ? "" : ` stroke="${stroke.stroke}" stroke-width="${n(stroke.width ?? 1)}" stroke-linejoin="round" stroke-linecap="${stroke.cap ?? "round"}"`}${stroke.dash === undefined ? "" : ` stroke-dasharray="${stroke.dash}"`}${stroke.offset === undefined ? "" : ` stroke-dashoffset="${n(stroke.offset)}"`}${stroke.alpha === undefined ? "" : ` opacity="${n(stroke.alpha)}"`}${clipId === undefined ? "" : ` clip-path="url(#${clipId})"`}/>`;

const glowSvg = (glow: Glow, id: string) =>
  `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${n(glow.x)}" cy="${n(glow.y)}" r="${n(glow.r)}"><stop offset="0" stop-color="${glow.color}" stop-opacity="${n(glow.alpha)}"/><stop offset="1" stop-color="${glow.color}" stop-opacity="0"/></radialGradient><circle cx="${n(glow.x)}" cy="${n(glow.y)}" r="${n(glow.r)}" fill="url(#${id})"/>`;

const strokesSvg = (strokes: readonly Stroke[], prefix: string) => {
  const clips = new Map<string, string>();
  const defs: string[] = [];

  const body = strokes
    .map((stroke) => {
      if (stroke.clip === undefined) {
        return strokeSvg(stroke);
      }

      let id = clips.get(stroke.clip);

      if (id === undefined) {
        id = `${prefix}${clips.size}`;
        clips.set(stroke.clip, id);
        defs.push(`<clipPath id="${id}"><path d="${stroke.clip}"/></clipPath>`);
      }

      return strokeSvg(stroke, id);
    })
    .join("");

  return `<defs>${defs.join("")}</defs>${body}`;
};

const flip = (view: View, factor = 0) =>
  `matrix(${n(view.scale)} 0 0 ${n(-view.scale)} ${n(view.width / 2 - view.x * (1 - factor) * view.scale)} ${n(view.height / 2 + view.y * (1 - factor) * view.scale)})`;

const skySvg = (view: View) => {
  const stops = sky
    .map(([y, color]) => {
      const at = toScreen(view, { x: 0, y }).y;

      return `<stop offset="${n(Math.max(0, Math.min(1, at / view.height)))}" stop-color="${color}"/>`;
    })
    .toReversed()
    .join("");

  const twinkle = stars
    .map((star) => {
      const p = toScreen(view, star, 0.7);

      return p.x < 0 || p.y < 0 || p.x > view.width || p.y > view.height
        ? ""
        : `<circle cx="${n(p.x)}" cy="${n(p.y)}" r="${n(star.r)}" fill="${ink.moon}" opacity="0.8"/>`;
    })
    .join("");

  return `<linearGradient id="sk-sky" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${n(view.height)}">${stops}</linearGradient><rect width="${n(view.width)}" height="${n(view.height)}" fill="url(#sk-sky)"/>${twinkle}`;
};

export const backdropSvg = (view: View) =>
  `${skySvg(view)}${depths
    .map(
      (depth, i) =>
        `<g transform="${flip(view, depth.factor)}">${depth.glows.map((glow, k) => glowSvg(glow, `dg${i}-${k}`)).join("")}${strokesSvg(depth.strokes, `dc${i}-`)}</g>`
    )
    .join("")}`;

export const worldSvg = (view: View) =>
  `<g transform="${flip(view)}">${glows.map((glow, k) => glowSvg(glow, `wg${k}`)).join("")}${strokesSvg(courseStrokes, "cc")}${strokesSvg(
    [...bells.flatMap((bell) => bellStrokes(bell, 0)), ...lanternStrokes(0)],
    "dd"
  )}</g>`;

export const catSvg = (view: View, pose: readonly Point[], mood: Mood) => {
  const points = pose.map((p) => toScreen(view, p));

  const strokes = catStrokes(
    points,
    view.scale,
    { at: points.at(-1) ?? points[0], held: true },
    0
  );

  const angle = headAngle(points);
  const mirror = Math.abs(angle) > Math.PI / 2 ? -1 : 1;
  const front = frontPaw(points, view.scale);

  return `${strokesSvg(strokes, "ct")}<g transform="translate(${n(points[0].x)} ${n(points[0].y)}) rotate(${n((angle * 180) / Math.PI)}) scale(${n(view.scale)} ${n(view.scale * mirror)})">${headBody(mood)}</g>${pawStrokes(
    { at: front, held: true },
    view.scale
  )
    .map((stroke) => strokeSvg(stroke))
    .join("")}`;
};

export const archPose = (from: Point, to: Point, lift: number): Point[] => {
  const mid = {
    x: (from.x + to.x) / 2 - (to.y - from.y) * lift,
    y: (from.y + to.y) / 2 + (to.x - from.x) * lift,
  };

  const dense = Array.from({ length: 200 }, (_, i) => {
    const t = i / 199;

    return {
      x: (1 - t) ** 2 * to.x + 2 * (1 - t) * t * mid.x + t ** 2 * from.x,
      y: (1 - t) ** 2 * to.y + 2 * (1 - t) * t * mid.y + t ** 2 * from.y,
    };
  });

  const walked = [0];

  for (let i = 1; i < dense.length; i += 1) {
    walked.push(
      walked[i - 1] +
        Math.hypot(dense[i].x - dense[i - 1].x, dense[i].y - dense[i - 1].y)
    );
  }

  const total = walked.at(-1) ?? 0;

  return Array.from({ length: COUNT }, (_, k) => {
    const want = (k / (COUNT - 1)) * total;

    const i = Math.max(
      0,
      walked.findIndex((each) => each >= want - 1e-6)
    );

    return dense[i];
  });
};

export const sceneDoc = (
  view: View,
  pose: readonly Point[] | null,
  mood: Mood = "calm"
) =>
  docOf(
    { h: view.height, w: view.width, x: 0, y: 0 },
    view.width,
    view.height,
    `${backdropSvg(view)}${worldSvg(view)}${pose === null ? "" : catSvg(view, pose, mood)}`
  );
