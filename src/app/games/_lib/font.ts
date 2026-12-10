import { loadGoogleFont } from "@/lib/google-font";

export const loadMincho = async (text: string) =>
  await loadGoogleFont("Shippori+Mincho:wght@700", text);
