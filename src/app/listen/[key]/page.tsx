import { notFound } from "next/navigation";
import { connection } from "next/server";

import { roomOpens } from "@/lib/listen-access";
import type { Track } from "@/lib/now-playing";
import { listPlayed } from "@/lib/song-requests";
import type { SongRequest } from "@/lib/song-requests";

import { AutoRefresh } from "../_components/auto-refresh";
import { ListenApp } from "../_components/listen-app";
import { NowView, loadNow } from "../_components/now-view";
import { RequestView } from "../_components/request-view";
import { editRequest, removeRequest, requestSong } from "../actions";
import { describeRequest } from "../describe";
import { listenLocale } from "../locale";
import { settleQueue } from "../queue";
import { listenTranslator } from "../translate";

export { listenMetadata as generateMetadata } from "../_components/metadata";

const toItem = (request: SongRequest, playing: boolean) => {
  const { art, artist, title } = describeRequest(request);

  return {
    art,
    artist,
    from: request.from,
    id: request.id,
    playing,
    queued: request.spotify === "queued",
    song: request.song,
    title,
    track: request.track ?? null,
  };
};

const loadRequests = async (plays: readonly Track[]) => {
  try {
    const waiting = await settleQueue(plays);
    const played = await listPlayed();

    return {
      played: played.map((request) => toItem(request, false)),
      waiting: waiting.map(({ playing, request }) => toItem(request, playing)),
    };
  } catch (error) {
    console.error("Loading requests for the room failed:", error);

    return null;
  }
};

const Room = async ({ params }: PageProps<"/listen/[key]">) => {
  const { key } = await params;

  await connection();

  if (!(await roomOpens(key))) {
    notFound();
  }

  const locale = await listenLocale();
  const t = listenTranslator(locale);
  const { now, plays, tracks } = await loadNow();
  const requests = await loadRequests(plays);
  const [track] = tracks;

  return (
    <>
      <AutoRefresh seconds={20} />
      <ListenApp
        art={track?.art ?? null}
        badge={0}
        initial={0}
        mini={
          track === undefined
            ? null
            : {
                artist: track.artist,
                label: t("listen.mini", "Back to what's playing"),
                name: track.name,
              }
        }
        nowView={
          <NowView
            earlier={tracks.slice(1)}
            locale={locale}
            now={now}
            owner={false}
            track={track}
          />
        }
        playing={track?.playing ?? false}
        second={
          <RequestView
            actions={{
              edit: editRequest.bind(null, key),
              remove: removeRequest.bind(null, key),
              send: requestSong.bind(null, key),
            }}
            copy={{
              cancel: t("listen.form.cancel", "Cancel"),
              edit: t("listen.form.edit", "Edit"),
              edited: t(
                "listen.form.edited",
                "Changed. The new one is on the list."
              ),
              editing: t("listen.form.editing", "Changing “{title}”"),
              gone: t(
                "listen.form.gone",
                "Shintaro already played or cleared that one."
              ),
              inQueue: t("listen.form.inQueue", "In the Spotify queue"),
              playedTitle: t("listen.form.playedTitle", "Played"),
              playing: t("listen.form.playing", "Playing now"),
              locked: t(
                "listen.form.locked",
                "That one's already in the Spotify queue, so it can't change now."
              ),
              remove: t("listen.form.remove", "Remove"),
              removeFailed: t(
                "listen.form.removeFailed",
                "Couldn't remove it, so it's back. Try again."
              ),
              removed: t("listen.form.removed", "Removed from the list"),
              save: t("listen.form.save", "Save change"),
              undo: t("listen.form.undo", "Undo"),
              failed: t(
                "listen.form.failed",
                "That didn't go through. Try again in a moment."
              ),
              from: t("listen.form.from", "From"),
              fromHint: t("listen.form.fromHint", "Your name, optional"),
              full: t(
                "listen.form.full",
                "The list is full right now. Try again after a few songs."
              ),
              helperName: t("listen.form.helperName", "Name is remembered"),
              helperPick: t(
                "listen.form.helperPick",
                "Pick one, or send as typed"
              ),
              intro: t(
                "listen.form.intro",
                "Send Shintaro a song and he'll put it on next."
              ),
              invalid: t(
                "listen.form.invalid",
                "Add a song, up to 200 characters."
              ),
              kindLink: t("listen.form.kindLink", "Link added"),
              kindSpotify: t("listen.form.kindSpotify", "Spotify link added"),
              kindYoutube: t("listen.form.kindYoutube", "YouTube link added"),
              noMatches: t(
                "listen.form.noMatches",
                "No matches for “{term}”. Send it as typed and Shintaro will find it."
              ),
              queueEmpty: t(
                "listen.form.queueEmpty",
                "Nothing on the list yet. Send the first song."
              ),
              queueFailed: t(
                "listen.form.queueFailed",
                "Couldn't load the list. This page tries again shortly."
              ),
              results: t("listen.form.results", "Search results"),
              send: t("listen.form.send", "Send request"),
              sent: t("listen.form.sent", "Sent. It's on the list."),
              slow: t(
                "listen.form.slow",
                "That's a lot of requests at once. Wait a minute and try again."
              ),
              song: t("listen.form.song", "Song"),
              songHint: t(
                "listen.form.songHint",
                "Search a song, or paste a link"
              ),
              title: t("listen.form.title", "Pass the aux"),
              upNext: t("listen.form.upNext", "Up next"),
              you: t("listen.form.you", "You"),
            }}
            country={locale === "ja" ? "JP" : "NZ"}
            requests={requests}
          />
        }
        tabs={{
          label: t("listen.tabs.label", "Views"),
          now: t("listen.tabs.now", "Now Playing"),
          second: t("listen.tabs.request", "Request"),
        }}
      />
    </>
  );
};

export default Room;
