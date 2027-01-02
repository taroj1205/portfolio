import { setTimeout as sleep } from "node:timers/promises";

const ATTEMPTS = 3;

const fetchRetrying = async (
  url: string,
  left = ATTEMPTS
): Promise<Response> => {
  try {
    const response = await fetch(url);

    if (response.ok || left <= 1) {
      return response;
    }
  } catch (error) {
    if (left <= 1) {
      throw error;
    }
  }

  await sleep(500);

  return await fetchRetrying(url, left - 1);
};

export const loadGoogleFont = async (family: string, text: string) => {
  const sheet = await fetchRetrying(
    `https://fonts.googleapis.com/css2?family=${family}&text=${encodeURIComponent(text)}`
  );

  const css = await sheet.text();

  const source =
    /src: url\((?<source>.+?)\) format\('(?:opentype|truetype)'\)/u.exec(css)
      ?.groups?.source;

  if (source === undefined) {
    throw new Error(`${family} is unavailable`);
  }

  const font = await fetchRetrying(source);

  return await font.arrayBuffer();
};
