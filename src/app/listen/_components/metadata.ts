import type { Metadata } from "next";

import { siteUrl } from "@/lib/site";

import { listenLocale } from "../locale";
import { listenTranslator } from "../translate";

export const listenMetadata = async (): Promise<Metadata> => {
  const t = listenTranslator(await listenLocale());
  const title = `${t("listen.title", "Pass the aux")} · Shintaro`;

  const description = t(
    "listen.description",
    "See what Shintaro is playing right now and send him a song to put on next."
  );

  return {
    description,
    metadataBase: siteUrl,
    openGraph: {
      description,
      siteName: "Shintaro Jokagi",
      title,
      type: "website",
    },
    robots: { follow: false, index: false },
    title,
  };
};
