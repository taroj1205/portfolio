import type { SongRequest } from "@/lib/song-requests";

const linkOf = (song: string) => {
  const url = URL.parse(song.trim());

  return url !== null && /^https?:$/u.test(url.protocol) ? url : null;
};

export const describeRequest = (request: SongRequest) => {
  const link = linkOf(request.song);

  return {
    art: request.track?.art ?? null,
    artist: request.track?.artist ?? null,
    link,
    title: request.track?.title ?? link?.hostname ?? request.song,
  };
};
