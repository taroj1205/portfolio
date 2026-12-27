"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";

import { checkPassword, replaceRoom, roomOpens } from "@/lib/listen-access";
import {
  addSongRequest,
  changeSongRequest,
  claimQueue,
  finishSongRequest,
  getSongRequest,
  markQueued,
  releaseQueue,
  saveSongOrder,
  tooFast,
  track,
} from "@/lib/song-requests";
import type { SongRequest } from "@/lib/song-requests";
import {
  canAutoQueue,
  disconnectSpotify,
  queueOnSpotify,
  setAutoQueue,
  spotifyStatus,
  startSpotifyLogin,
} from "@/lib/spotify";

import { clientIp, endSession, signedIn, startSession } from "./session";

export interface RequestState {
  from: string;
  mine?: { id: string; token: string };
  status:
    | "edited"
    | "failed"
    | "full"
    | "gone"
    | "idle"
    | "invalid"
    | "locked"
    | "sent"
    | "slow";
}

export type RemoveResult = "done" | "failed" | "gone" | "locked" | "slow";

const text = z.string().catch("");

const fields = z.object({
  from: z.string().trim().max(40),
  song: z.string().trim().min(1).max(200),
});

const picked = z
  .string()
  .transform((value, context) => {
    try {
      const json: unknown = JSON.parse(value);

      return json;
    } catch {
      context.addIssue({ code: "custom", message: "Not JSON" });

      return z.NEVER;
    }
  })
  .pipe(track)
  .optional()
  .catch(undefined);

const mine = z.object({
  id: z.uuid(),
  token: z.string().min(1).max(100),
});

export interface SignInState {
  status: "failed" | "idle" | "slow" | "wrong";
}

const owner = async () => {
  if (!(await signedIn())) {
    throw new Error("Sign in on your listen page first.");
  }
};

const queueClaimed = async (id: string) => {
  const request = await getSongRequest(id);

  if (request === null) {
    return "gone";
  }

  if (request.spotify === "queued") {
    return "queued";
  }

  const result = await queueOnSpotify(request);

  if (result.status !== "queued") {
    await releaseQueue(id);

    return result.status;
  }

  try {
    await markQueued(request, result.uri);
  } catch (error) {
    console.error("Saving the Spotify mark failed:", error);
  }

  return result.status;
};

const queueOnce = async (id: string) => {
  if (!(await claimQueue(id))) {
    return "queued";
  }

  try {
    return await queueClaimed(id);
  } catch (error) {
    await releaseQueue(id);
    throw error;
  }
};

const autoQueue = async (request: SongRequest) => {
  if (!canAutoQueue(request)) {
    return;
  }

  const spotify = await spotifyStatus();

  if (spotify.connected && spotify.auto) {
    await queueOnce(request.id);
  }
};

const autoQueueLater = (request: SongRequest) => {
  after(async () => {
    try {
      await autoQueue(request);
    } catch (error) {
      console.error("Auto queue on Spotify failed:", error);
    }
  });
};

const roomReachable = async (key: string) => {
  let open: boolean;

  try {
    open = await roomOpens(key);
  } catch (error) {
    console.error("Room lookup failed:", error);

    return false;
  }

  if (!open) {
    throw new Error("This listen link no longer works.");
  }

  return true;
};

export const requestSong = async (
  key: string,
  _: RequestState,
  data: FormData
): Promise<RequestState> => {
  const from = text.parse(data.get("from"));

  if (!(await roomReachable(key))) {
    return { from, status: "failed" };
  }

  const song = text.parse(data.get("song"));
  const parsed = fields.safeParse({ from, song });

  if (!parsed.success) {
    return { from, status: "invalid" };
  }

  try {
    const result = await addSongRequest({
      ...parsed.data,
      ip: await clientIp(),
      track: picked.parse(data.get("track") ?? undefined),
    });

    if (result.status === "sent") {
      autoQueueLater(result.request);
      refresh();

      return {
        from,
        mine: { id: result.request.id, token: result.token },
        status: "sent",
      };
    }

    return { from, status: result.status };
  } catch (error) {
    console.error("Song request failed:", error);

    return { from, status: "failed" };
  }
};

export const editRequest = async (
  key: string,
  _: RequestState,
  data: FormData
): Promise<RequestState> => {
  const from = text.parse(data.get("from"));

  if (!(await roomReachable(key))) {
    return { from, status: "failed" };
  }

  const owned = mine.safeParse({
    id: data.get("id"),
    token: data.get("token"),
  });

  const parsed = fields.safeParse({ from, song: text.parse(data.get("song")) });

  if (!owned.success || !parsed.success) {
    return { from, status: "invalid" };
  }

  try {
    if (await tooFast(await clientIp())) {
      return { from, status: "slow" };
    }

    const result = await changeSongRequest({
      by: { token: owned.data.token },
      change: {
        ...parsed.data,
        track: picked.parse(data.get("track") ?? undefined),
      },
      id: owned.data.id,
    });

    if (result.status !== "done") {
      return { from, status: result.status };
    }

    if (result.request !== null) {
      autoQueueLater(result.request);
    }

    refresh();

    return { from, status: "edited" };
  } catch (error) {
    console.error("Editing a request failed:", error);

    return { from, status: "failed" };
  }
};

export const removeRequest = async (
  key: string,
  id: string,
  token: string
): Promise<RemoveResult> => {
  if (!(await roomReachable(key))) {
    return "failed";
  }

  const owned = mine.safeParse({ id, token });

  if (!owned.success) {
    return "gone";
  }

  try {
    if (await tooFast(await clientIp())) {
      return "slow";
    }

    const result = await changeSongRequest({
      by: { token: owned.data.token },
      change: "remove",
      id: owned.data.id,
    });

    if (result.status === "done") {
      refresh();
    }

    return result.status;
  } catch (error) {
    console.error("Removing a request failed:", error);

    return "failed";
  }
};

export const signIn = async (
  _: SignInState,
  data: FormData
): Promise<SignInState> => {
  try {
    const result = await checkPassword(
      text.parse(data.get("password")),
      await clientIp()
    );

    if (result !== "ok") {
      return { status: result };
    }

    if (!(await startSession())) {
      return { status: "failed" };
    }
  } catch (error) {
    console.error("Sign in failed:", error);

    return { status: "failed" };
  }

  refresh();

  return { status: "idle" };
};

export const signOut = async () => {
  await endSession();
  refresh();
};

export const newRoom = async () => {
  await owner();
  await replaceRoom();
  refresh();
};

export const finishRequest = async (id: string) => {
  await owner();

  const request = await getSongRequest(z.uuid().parse(id));

  if (request !== null) {
    await finishSongRequest(request);
  }

  refresh();
};

export const reorderRequests = async (ids: string[]) => {
  await owner();
  await saveSongOrder(z.array(z.uuid()).parse(ids));
  refresh();
};

export const reviseRequest = async (id: string, song: string) => {
  await owner();

  const result = await changeSongRequest({
    by: "owner",
    change: { song: fields.shape.song.parse(song), track: undefined },
    id: z.uuid().parse(id),
  });

  refresh();

  return result.status;
};

export const queueRequest = async (id: string) => {
  await owner();

  const requestId = z.uuid().parse(id);

  try {
    const result = await queueOnce(requestId);

    if (result === "queued") {
      refresh();
    }

    return result;
  } catch (error) {
    console.error("Queue on Spotify failed:", error);

    return "failed";
  }
};

export const switchAutoQueue = async (on: boolean) => {
  await owner();
  await setAutoQueue(on);
  refresh();
};

export const connectSpotify = async () => {
  await owner();

  const requestHeaders = await headers();
  const host = requestHeaders.get("host") ?? "";
  const proto = requestHeaders.get("x-forwarded-proto") ?? "http";

  redirect(
    await startSpotifyLogin({
      back: "/listen",
      redirectUri: `${proto}://${host}/api/spotify/callback`,
    })
  );
};

export const unlinkSpotify = async () => {
  await owner();
  await disconnectSpotify();
  refresh();
};
