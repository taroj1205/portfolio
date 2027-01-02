import { setTimeout as sleep } from "node:timers/promises";

const ATTEMPTS = 3;

const readRetrying = async <T>(
  url: string,
  read: (response: Response) => Promise<T>,
  left = ATTEMPTS
): Promise<T> => {
  let permanent = false;

  try {
    const response = await fetch(url);

    if (!response.ok) {
      permanent =
        response.status < 500 &&
        response.status !== 408 &&
        response.status !== 429;
      throw new Error(`${url} answered ${response.status}`);
    }

    return await read(response);
  } catch (error) {
    if (permanent || left <= 1) {
      throw error;
    }
  }

  await sleep(500);

  return await readRetrying(url, read, left - 1);
};

export const loadGoogleFont = async (family: string, text: string) => {
  const css = await readRetrying(
    `https://fonts.googleapis.com/css2?family=${family}&text=${encodeURIComponent(text)}`,
    async (response) => await response.text()
  );

  const source =
    /src: url\((?<source>.+?)\) format\('(?:opentype|truetype)'\)/u.exec(css)
      ?.groups?.source;

  if (source === undefined) {
    throw new Error(`${family} is unavailable`);
  }

  return await readRetrying(
    source,
    async (response) => await response.arrayBuffer()
  );
};
