import type { NextRequest } from "next/server";

import { loadMincho } from "../../_lib/font";
import { langFrom } from "../../_lib/i18n";
import type { Lang } from "../../_lib/i18n";
import { ogImage } from "../../_lib/og";
import { dataUri } from "../../_lib/svg";
import { sceneDoc } from "../_lib/art";
import type { View } from "../_lib/art";
import { climbPose, summitPose } from "../_lib/card";
import { copy } from "../_lib/copy";
import { PAGODA, SUMMIT } from "../_lib/course";
import { heightText, readResult, stageOf, timeText } from "../_lib/result";
import type { Result } from "../_lib/result";

const W = 1200;
const H = 630;

const ink = {
  dim: "rgba(255,246,234,0.82)",
  gold: "#ffcf7a",
  scrim:
    "linear-gradient(90deg, rgba(22,24,56,0.92) 0%, rgba(22,24,56,0.7) 42%, rgba(22,24,56,0) 64%)",
  text: "#fff6ea",
};

const pitch: Record<Lang, { headline: string; caption: string }> = {
  en: {
    caption: "Stretch, grab, and climb the pagoda.",
    headline: "A very long cat\nclimbs to the moon.",
  },
  ja: {
    caption: "のびて、つかんで、五重塔をのぼる。",
    headline: "長いねこ、\n月までのぼる。",
  },
};

interface Face {
  tag: string;
  headline: string;
  caption: string;
  detail: string;
  dare: string;
  gold: boolean;
}

const faceOf = (result: Result | null, lang: Lang): Face => {
  if (result === null) {
    return {
      caption: pitch[lang].caption,
      dare: "",
      detail: "",
      gold: false,
      headline: pitch[lang].headline,
      tag: "",
    };
  }

  const words = copy[lang];

  return {
    caption: stageOf(result.tenths, result.cleared).name[lang],
    dare: result.cleared ? words.challenge.faster : words.challenge.higher,
    detail: words.result.falls(result.falls),
    gold: result.cleared,
    headline: result.cleared
      ? timeText(result.time)
      : heightText(result.tenths),
    tag: words.challenge.received,
  };
};

const Art = ({ result }: { result: Result | null }) => {
  const summit = result?.cleared ?? false;
  const pose = summit ? summitPose : climbPose;
  const scale = summit ? 1.15 : 0.95;

  const view: View = {
    height: H,
    scale,
    width: W,
    x: PAGODA - (W * 0.24) / scale,
    y: summit ? SUMMIT - 90 : pose[0].y - 20,
  };

  return (
    <div
      style={{
        backgroundImage: `url(${dataUri(sceneDoc(view, pose, summit ? "calm" : "strain"))})`,
        backgroundSize: `${W}px ${H}px`,
        display: "flex",
        height: H,
        left: 0,
        position: "absolute",
        top: 0,
        width: W,
      }}
    />
  );
};

export const GET = async (request: NextRequest) => {
  const params = Object.fromEntries(request.nextUrl.searchParams);
  const result = readResult(params);
  const lang = langFrom(request.nextUrl.searchParams.get("l") ?? undefined);
  const { tag, headline, caption, detail, dare, gold } = faceOf(result, lang);
  const pitchSize = lang === "ja" ? 64 : 56;
  const headlineSize = result === null ? pitchSize : 112;

  const font = await loadMincho(
    `${tag}${headline}${caption}${detail}${dare}${copy.ja.name}${copy[lang].reading}0123456789.:m`
  );

  return await ogImage(
    <div
      style={{
        backgroundColor: "#161838",
        color: ink.text,
        display: "flex",
        fontFamily: "Shippori Mincho",
        height: "100%",
        position: "relative",
        width: "100%",
      }}
    >
      <Art result={result} />
      <div
        style={{
          backgroundImage: ink.scrim,
          height: H,
          left: 0,
          position: "absolute",
          top: 0,
          width: W,
        }}
      />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          left: 72,
          position: "absolute",
          textShadow: "0 4px 30px rgba(0,0,0,0.45)",
          top: result === null ? 120 : 52,
          width: 600,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <span style={{ color: ink.gold, fontSize: 22, letterSpacing: 4 }}>
            {copy[lang].reading}
          </span>
          <span style={{ fontSize: 48 }}>{copy.ja.name}</span>
        </div>
        {tag === "" ? null : (
          <div
            style={{
              color: ink.dim,
              display: "flex",
              fontSize: 28,
              marginTop: 14,
            }}
          >
            {tag}
          </div>
        )}
        <div
          style={{
            color: result === null ? ink.text : ink.gold,
            display: "flex",
            fontSize: headlineSize,
            lineHeight: 1.1,
            marginTop: 18,
            whiteSpace: "pre-line",
          }}
        >
          {headline}
        </div>
        <div
          style={{
            color: gold ? ink.gold : ink.text,
            display: "flex",
            fontSize: result === null ? 30 : 52,
            marginTop: 24,
          }}
        >
          {caption}
        </div>
        {detail === "" ? null : (
          <div
            style={{
              display: "flex",
              fontSize: 28,
              marginTop: 10,
              opacity: 0.85,
            }}
          >
            {detail}
          </div>
        )}
        {dare === "" ? null : (
          <div
            style={{
              color: ink.gold,
              display: "flex",
              fontSize: 30,
              marginTop: 22,
            }}
          >
            {dare}
          </div>
        )}
      </div>
    </div>,
    {
      fonts: [
        { data: font, name: "Shippori Mincho", style: "normal", weight: 700 },
      ],
      height: H,
      width: W,
    }
  );
};
