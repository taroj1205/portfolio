import path from "node:path";

import { ImageResponse } from "next/og";
import sharp from "sharp";

import { loadGoogleFont } from "@/lib/google-font";
import { getTranslator, isLocale } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n";
import { siteUrl } from "@/lib/site";

interface Props {
  params: Promise<{ lang: string }>;
}

const size = { height: 630, width: 1200 };

const ink = "#12100e";
const muted = "#6b655e";
const paper = "#f5f1ea";
const vermilion = "#e0412b";

const photos = [
  { file: "red-billed-gull.jpg", left: 800, rotate: -7, top: 64 },
  { file: "nagoya-castle.jpg", left: 950, rotate: 5, top: 170 },
  { file: "west-coast-cliffs.jpg", left: 790, rotate: 3, top: 318 },
];

const read = async (params: Props["params"]) => {
  const { lang } = await params;
  const locale: Locale = isLocale(lang) ? lang : "en";
  const t = getTranslator(locale);

  return {
    greeting: t("hero.greeting", "Hello world,"),
    locale,
    name: t("hero.name", "I'm Shintaro."),
    place: t("places.auckland", "Auckland"),
  };
};

export const generateImageMetadata = async ({ params }: Props) => {
  const { greeting, locale, name } = await read(params);

  return [
    {
      alt: `${greeting}${locale === "ja" ? "" : " "}${name}`,
      contentType: "image/png",
      id: "card",
      size,
    },
  ];
};

const thumbnail = async ({ file }: (typeof photos)[number]) => {
  const jpeg = await sharp(path.join(process.cwd(), "src/assets/photos", file))
    .resize(412, 480)
    .jpeg({ quality: 82 })
    .toBuffer();

  return `data:image/jpeg;base64,${jpeg.toString("base64")}`;
};

const Image = async ({ params }: Props) => {
  const { greeting, locale, name, place } = await read(params);
  const ja = locale === "ja";
  const fontSize = ja ? 92 : 112;
  const words = name.split(" ");
  const marked = words.pop() ?? name;
  const footer = `${place} · ${siteUrl.host}`;
  const family = ja ? "Noto+Sans+JP" : "Mona+Sans";

  const [heading, body, ...shots] = await Promise.all([
    loadGoogleFont(`${family}:wght@800`, `${greeting}${name}`),
    loadGoogleFont(`${family}:wght@500`, footer),
    ...photos.map(thumbnail),
  ]);

  return new ImageResponse(
    <div
      style={{
        backgroundColor: paper,
        display: "flex",
        height: "100%",
        position: "relative",
        width: "100%",
      }}
    >
      <div
        style={{
          bottom: 0,
          color: ink,
          display: "flex",
          flexDirection: "column",
          fontFamily: "Heading",
          fontSize,
          justifyContent: "center",
          left: 72,
          letterSpacing: ja ? "-0.02em" : "-0.05em",
          lineHeight: ja ? 1.25 : 0.95,
          position: "absolute",
          top: 0,
        }}
      >
        <span>{greeting}</span>
        <div style={{ display: "flex" }}>
          {words.length > 0 && (
            <span style={{ marginRight: "0.25em" }}>{words.join(" ")}</span>
          )}
          <div style={{ display: "flex", position: "relative" }}>
            <div
              style={{
                bottom: fontSize * -0.15,
                display: "flex",
                height: fontSize * 0.3,
                left: fontSize * -0.02,
                position: "absolute",
                right: fontSize * 0.2,
              }}
            >
              <svg
                fill="none"
                height="100%"
                preserveAspectRatio="none"
                stroke={vermilion}
                strokeLinecap="round"
                viewBox="0 0 300 16"
                width="100%"
              >
                <path d="M3 8.5C70 4.8 170 3.7 297 6.9" strokeWidth={3.2} />
                <path
                  d="M297 6.9C210 6.9 110 9.6 36 13"
                  strokeOpacity={0.85}
                  strokeWidth={2.6}
                />
              </svg>
            </div>
            <span>{marked}</span>
          </div>
        </div>
        <span
          style={{
            color: muted,
            fontFamily: "Body",
            fontSize: 30,
            letterSpacing: 0,
            lineHeight: 1,
            marginTop: 64,
          }}
        >
          {footer}
        </span>
      </div>
      {photos.map((photo, i) => (
        <div
          key={photo.file}
          style={{
            backgroundColor: "#fff",
            boxShadow: "0 18px 40px rgba(18, 16, 14, 0.18)",
            display: "flex",
            left: photo.left,
            padding: 10,
            position: "absolute",
            top: photo.top,
            transform: `rotate(${photo.rotate}deg)`,
          }}
        >
          <div
            style={{
              backgroundImage: `url(${shots[i]})`,
              backgroundSize: "100% 100%",
              height: 240,
              width: 206,
            }}
          />
        </div>
      ))}
    </div>,
    {
      ...size,
      fonts: [
        { data: heading, name: "Heading", weight: 800 },
        { data: body, name: "Body", weight: 500 },
      ],
    }
  );
};

export default Image;
