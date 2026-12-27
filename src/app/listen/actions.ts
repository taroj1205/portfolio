"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";

import { checkPassword, replaceRoom, roomOpens } from "@/lib/listen-access";
import {
  addSongRequest,
  claimQueue,
  getSongRequest,
  markQueued,
  releaseQueue,
  removeSongRequest,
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
  status: "failed" | "full" | "idle" | "invalid" | "sent" | "slow";
}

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

export interface SignInState {
  status: "failed" | "idle" | "slow" | "wrong";
}

const owner = async () => {
  if (!(await signedIn())) {
    throw new Error("Sign in on your listen page first.");
  }
};

const queueOnce = async (request: SongRequest) => {
  if (request.spotify === "queued" || !(await claimQueue(request.id))) {
    return "queued";
  }

  let result: Awaited<ReturnType<typeof queueOnSpotify>>;

  try {
    result = await queueOnSpotify(request);
  } catch (error) {
    await releaseQueue(request.id);
    throw error;
  }

  if (result !== "queued") {
    await releaseQueue(request.id);

    return result;
  }

  try {
    await markQueued(request);
  } catch (error) {
    console.error("Saving the Spotify mark failed:", error);
  }

  return result;
};

const autoQueue = async (request: SongRequest) => {
  if (!canAutoQueue(request)) {
    return;
  }

  const spotify = await spotifyStatus();

  if (spotify.connected && spotify.auto) {
    await queueOnce(request);
  }
};

const roomState = async (key: string) => {
  try {
    return (await roomOpens(key)) ? "open" : "closed";
  } catch (error) {
    console.error("Room lookup failed:", error);

    return "unknown";
  }
};

export const requestSong = async (
  key: string,
  _: RequestState,
  data: FormData
): Promise<RequestState> => {
  const from = text.parse(data.get("from"));
  const room = await roomState(key);

  if (room === "closed") {
    throw new Error("This listen link no longer works.");
  }

  if (room === "unknown") {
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
      after(async () => {
        try {
          await autoQueue(result.request);
        } catch (error) {
          console.error("Auto queue on Spotify failed:", error);
        }
      });

      return { from, status: "sent" };
    }

    return { from, status: result.status };
  } catch (error) {
    console.error("Song request failed:", error);

    return { from, status: "failed" };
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
  await removeSongRequest(z.uuid().parse(id));
  refresh();
};

export const queueRequest = async (id: string) => {
  await owner();

  const request = await getSongRequest(z.uuid().parse(id));

  if (request === null) {
    return "gone";
  }

  try {
    const result = await queueOnce(request);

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
