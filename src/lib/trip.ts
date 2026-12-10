import type { StaticImageData } from "next/image";

import aorakiPeak from "@/assets/trip/aoraki-peak.jpg";
import fergburger from "@/assets/trip/fergburger.jpg";
import hookerValley from "@/assets/trip/hooker-valley.jpg";
import mtJohnCoffee from "@/assets/trip/mt-john-coffee.jpg";
import mtJohnLake from "@/assets/trip/mt-john-lake.jpg";
import oamaruHarbour from "@/assets/trip/oamaru-harbour.jpg";
import oamaruSteampunk from "@/assets/trip/oamaru-steampunk.jpg";
import pukakiAoraki from "@/assets/trip/pukaki-aoraki.jpg";
import pukakiBench from "@/assets/trip/pukaki-bench.jpg";
import tekapoSky from "@/assets/trip/tekapo-sky.jpg";
import tekapoStars from "@/assets/trip/tekapo-stars.jpg";
import type { Locale, getTranslator } from "@/lib/i18n";
import { region } from "@/lib/south-island";
import { tripNight } from "@/lib/trip-night";

export type Pin =
  | "christchurch"
  | "oamaru"
  | "pukaki"
  | "aoraki"
  | "tekapo"
  | "queenstown";

interface Shot {
  alt: string;
  src: StaticImageData;
}

export interface Stop {
  id: string;
  photos: [Shot, Shot?];
  pin: Pin;
  place: string;
  text: string;
  when: string;
}

export const pins: Record<
  Pin,
  { at: readonly [number, number]; dy: number; left: boolean }
> = {
  aoraki: { at: region.project(170.095, -43.718), dy: 6, left: false },
  christchurch: { at: region.project(172.636, -43.532), dy: -10, left: true },
  oamaru: { at: region.project(170.9705, -45.0985), dy: 14, left: true },
  pukaki: { at: region.project(170.231, -44.118), dy: 0, left: true },
  queenstown: { at: region.project(168.6608, -45.0315), dy: -16, left: false },
  tekapo: { at: region.project(170.477, -44.004), dy: 0, left: false },
};

export const pinOrder: Pin[] = [
  "christchurch",
  "oamaru",
  "pukaki",
  "aoraki",
  "tekapo",
  "queenstown",
];

export const tripStops = (t: ReturnType<typeof getTranslator>): Stop[] => [
  {
    id: "oamaru",
    photos: [
      {
        alt: t(
          "trip.photos.steampunk",
          "Steampunk HQ, an old stone building with rusted machines out front"
        ),
        src: oamaruSteampunk,
      },
    ],
    pin: "oamaru",
    place: t("trip.places.oamaru", "Oamaru"),
    text: t("trip.stops.oamaru", "First stop, Steampunk HQ."),
    when: t("trip.when.oamaru", "21 Nov · 1:22 pm"),
  },
  {
    id: "pukaki",
    photos: [
      {
        alt: t(
          "trip.photos.bench",
          "Me sitting on a bench, looking at Aoraki across Lake Pukaki"
        ),
        src: pukakiBench,
      },
      {
        alt: t(
          "trip.photos.pukaki",
          "Snowy Aoraki at the far end of turquoise Lake Pukaki"
        ),
        src: pukakiAoraki,
      },
    ],
    pin: "pukaki",
    place: t("trip.places.pukaki", "Lake Pukaki"),
    text: t(
      "trip.stops.pukaki",
      "Aoraki, the highest mountain in New Zealand, across the lake."
    ),
    when: t("trip.when.pukaki", "21 Nov · 5:31 pm"),
  },
  {
    id: "aoraki",
    photos: [
      {
        alt: t(
          "trip.photos.hookerValley",
          "The Hooker Valley Track winding toward a swing bridge"
        ),
        src: hookerValley,
      },
      {
        alt: t(
          "trip.photos.peak",
          "The snowy summit of Aoraki above the valley"
        ),
        src: aorakiPeak,
      },
    ],
    pin: "aoraki",
    place: t("trip.places.aoraki", "Aoraki / Mount Cook"),
    text: t("trip.stops.aoraki", "An evening walk on the Hooker Valley Track."),
    when: t("trip.when.aoraki", "21 Nov · 6:52 pm"),
  },
  {
    id: tripNight.id,
    photos: [
      {
        alt: t(
          "trip.photos.stars",
          "A small stone church under a sky full of stars"
        ),
        src: tekapoStars,
      },
      {
        alt: t(
          "trip.photos.sky",
          "A sky full of stars above old fence posts on the hill"
        ),
        src: tekapoSky,
      },
    ],
    pin: "tekapo",
    place: t("trip.places.tekapo", "Lake Tekapo"),
    text: t(
      "trip.stops.tekapo",
      "Out near midnight for the stars over the Church of the Good Shepherd."
    ),
    when: t("trip.when.tekapo", "21 Nov · 11:48 pm"),
  },
  {
    id: "astro-cafe",
    photos: [
      {
        alt: t("trip.photos.lake", "Lake Tekapo from the top of Mt John"),
        src: mtJohnLake,
      },
      {
        alt: t(
          "trip.photos.coffee",
          "A flat white with latte art, the lake blurred behind"
        ),
        src: mtJohnCoffee,
      },
    ],
    pin: "tekapo",
    place: t("trip.places.astroCafe", "Astro Café"),
    text: t(
      "trip.stops.astroCafe",
      "A flat white on top of Mt John, with Lake Tekapo down below."
    ),
    when: t("trip.when.astroCafe", "22 Nov · 11:24 am"),
  },
  {
    id: "queenstown",
    photos: [
      {
        alt: t("trip.photos.fergburger", "A Fergburger in its paper wrapper"),
        src: fergburger,
      },
    ],
    pin: "queenstown",
    place: t("trip.places.queenstown", "Queenstown"),
    text: t("trip.stops.queenstown", "Dinner at Fergburger."),
    when: t("trip.when.queenstown", "22 Nov · 6:33 pm"),
  },
  {
    id: "oamaru-again",
    photos: [
      {
        alt: t(
          "trip.photos.harbour",
          "Oamaru harbour and the sea from the lookout"
        ),
        src: oamaruHarbour,
      },
    ],
    pin: "oamaru",
    place: t("trip.places.oamaru", "Oamaru"),
    text: t(
      "trip.stops.oamaruAgain",
      "Back in Oamaru, looking out over the harbour."
    ),
    when: t("trip.when.oamaruAgain", "23 Nov · 2:51 pm"),
  },
];

const curve = (from: Pin, to: Pin, bend: number) => {
  const [x1, y1] = pins[from].at;
  const [x2, y2] = pins[to].at;
  const pull = bend * Math.min(1, 150 / Math.hypot(x2 - x1, y2 - y1));
  const cx = (x1 + x2) / 2 - (y2 - y1) * pull;
  const cy = (y1 + y2) / 2 + (x2 - x1) * pull;

  return `M${x1},${y1} Q${cx},${cy} ${x2},${y2}`;
};

export const tripLegs = (stops: Stop[]) => {
  const last = stops.length - 1;

  const route: Pin[] = [
    "christchurch",
    ...stops.map((stop) => stop.pin),
    "christchurch",
  ];

  return route
    .flatMap((pin, k) => {
      const before = route[k - 1];

      return before !== undefined && before !== pin
        ? [{ from: before, pin, to: Math.min(k - 1, last) }]
        : [];
    })
    .map((leg, n) => ({
      d: curve(leg.from, leg.pin, n % 2 === 0 ? 0.18 : -0.18),
      to: leg.to,
    }));
};

export const tripHref = (locale: Locale) =>
  locale === "ja" ? "/ja/down-south" : "/down-south";
