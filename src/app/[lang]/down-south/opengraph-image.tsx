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

const read = async (params: Props["params"]) => {
  const { lang } = await params;
  const locale: Locale = isLocale(lang) ? lang : "en";
  const t = getTranslator(locale);

  return {
    kicker: t("trip.page.kicker", "South Island · November 2026"),
    locale,
    title: t("trip.title", "Down south"),
  };
};

export const generateImageMetadata = async ({ params }: Props) => {
  const { kicker, title } = await read(params);

  return [
    {
      alt: `${title} · ${kicker}`,
      contentType: "image/png",
      id: "card",
      size,
    },
  ];
};

const Image = async ({ params }: Props) => {
  const { kicker, locale, title } = await read(params);
  const family = locale === "ja" ? "Noto+Sans+JP" : "Mona+Sans";

  const [heading, body, photo] = await Promise.all([
    loadGoogleFont(`${family}:wght@800`, title),
    loadGoogleFont(
      `${family}:wght@600`,
      `${kicker.toUpperCase()}${siteUrl.host}`
    ),
    sharp(path.join(process.cwd(), "src/assets/trip/pukaki-bench.jpg"))
      .resize(size.width, size.height, { position: "top" })
      .jpeg({ quality: 82 })
      .toBuffer(),
  ]);

  return new ImageResponse(
    <div
      style={{
        backgroundImage: `url(data:image/jpeg;base64,${photo.toString("base64")})`,
        backgroundSize: "100% 100%",
        color: "#fff",
        display: "flex",
        height: "100%",
        position: "relative",
        width: "100%",
      }}
    >
      <div
        style={{
          backgroundImage:
            "linear-gradient(rgb(8 10 20 / 0) 35%, rgb(8 10 20 / 0.72))",
          display: "flex",
          inset: 0,
          position: "absolute",
        }}
      />
      <div
        style={{
          bottom: 56,
          display: "flex",
          flexDirection: "column",
          left: 64,
          position: "absolute",
        }}
      >
        <span
          style={{
            fontFamily: "Body",
            fontSize: 26,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
          }}
        >
          {kicker}
        </span>
        <span
          style={{
            fontFamily: "Heading",
            fontSize: locale === "ja" ? 128 : 150,
            letterSpacing: locale === "ja" ? "-0.02em" : "-0.05em",
            lineHeight: 1,
            marginTop: 12,
          }}
        >
          {title}
        </span>
      </div>
      <span
        style={{
          bottom: 60,
          fontFamily: "Body",
          fontSize: 24,
          opacity: 0.85,
          position: "absolute",
          right: 64,
        }}
      >
        {siteUrl.host}
      </span>
    </div>,
    {
      ...size,
      fonts: [
        { data: heading, name: "Heading", weight: 800 },
        { data: body, name: "Body", weight: 600 },
      ],
    }
  );
};

export default Image;
