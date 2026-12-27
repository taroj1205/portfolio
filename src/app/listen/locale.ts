import { headers } from "next/headers";

import type { Locale } from "@/lib/i18n";

export const listenLocale = async (): Promise<Locale> => {
  const incoming = await headers();
  const language = incoming.get("accept-language") ?? "";

  return language.toLowerCase().startsWith("ja") ? "ja" : "en";
};
