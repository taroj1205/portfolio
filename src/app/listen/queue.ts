import type { Track } from "@/lib/now-playing";
import { playState } from "@/lib/song-queue";
import { finishSongRequest, listSongRequests } from "@/lib/song-requests";
import { spotifyTrackUri } from "@/lib/spotify";

export const settleQueue = async (tracks: readonly Track[]) => {
  const plays = tracks.map((track) => ({
    playedAt: track.playedAt,
    playing: track.playing,
    uri: spotifyTrackUri(track.url),
  }));

  const requests = await listSongRequests();

  const states = new Map(
    requests.map((request) => [request.id, playState(request, plays)])
  );

  await Promise.all(
    requests
      .filter((request) => states.get(request.id) === "played")
      .map(finishSongRequest)
  );

  return requests
    .filter((request) => states.get(request.id) !== "played")
    .map((request) => ({
      playing: states.get(request.id) === "playing",
      request,
    }));
};
