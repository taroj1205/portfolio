import { unstable_cache } from "next/cache";

import { spotifyNowPlaying, spotifyRecent } from "./spotify";

const HISTORY = 6;

export interface Track {
  album: string;
  art: string | null;
  artist: string;
  name: string;
  playedAt: number | null;
  playing: boolean;
  url: string;
}

const quietly = async <T>(label: string, load: () => Promise<T>, empty: T) => {
  try {
    return await load();
  } catch (error) {
    console.error(`${label} failed:`, error);

    return empty;
  }
};

export const readNowPlaying = async (): Promise<Track[]> => {
  const [now, recent] = await Promise.all([
    quietly("Spotify now playing", spotifyNowPlaying, null),
    quietly(
      "Spotify recently played",
      async () => await spotifyRecent(HISTORY),
      []
    ),
  ]);

  const earlier = recent.map((track) => ({ ...track, playing: false }));

  if (now?.playing !== true) {
    return earlier;
  }

  const rest = earlier.filter(
    (track, i) =>
      i > 0 || track.name !== now.name || track.artist !== now.artist
  );

  return [{ ...now, playedAt: null }, ...rest].slice(0, HISTORY);
};

export const getNowPlaying = unstable_cache(
  readNowPlaying,
  ["listen-now-playing"],
  { revalidate: 15 }
);
