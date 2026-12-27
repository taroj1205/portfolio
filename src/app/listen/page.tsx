import { connection } from "next/server";

import { ago } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { currentRoom } from "@/lib/listen-access";
import type { Track } from "@/lib/now-playing";
import { siteUrl } from "@/lib/site";
import type { SongRequest } from "@/lib/song-requests";
import { spotifyStatus, spotifyTrackUri } from "@/lib/spotify";

import { AutoRefresh } from "./_components/auto-refresh";
import { ListenApp } from "./_components/listen-app";
import { NowView, loadNow } from "./_components/now-view";
import { OwnerView } from "./_components/owner-view";
import type { OwnerRequest } from "./_components/owner-view";
import { SignIn } from "./_components/sign-in";
import {
  connectSpotify,
  finishRequest,
  newRoom,
  queueRequest,
  reorderRequests,
  reviseRequest,
  signIn,
  signOut,
  switchAutoQueue,
  unlinkSpotify,
} from "./actions";
import { describeRequest } from "./describe";
import { listenLocale } from "./locale";
import { settleQueue } from "./queue";
import { signedIn } from "./session";
import { listenTranslator } from "./translate";

export { listenMetadata as generateMetadata } from "./_components/metadata";

const toOwnerRequest = (
  { playing, request }: { playing: boolean; request: SongRequest },
  now: number,
  locale: Locale
): OwnerRequest => {
  const t = listenTranslator(locale);
  const { art, artist, link, title } = describeRequest(request);
  const when = ago(request.at, now, locale);

  const who =
    request.from === ""
      ? when
      : t("listen.owner.from", "{name} · {when}")
          .replace("{name}", request.from)
          .replace("{when}", when);

  const query =
    request.track === undefined
      ? request.song
      : `${request.track.title} ${request.track.artist}`;

  return {
    art,
    id: request.id,
    link: link?.href ?? null,
    meta: artist === null ? who : `${artist}, ${who}`,
    playing,
    queueable: link === null || spotifyTrackUri(request.song) !== null,
    queued: request.spotify === "queued",
    song: request.song,
    spotifySearch: `https://open.spotify.com/search/${encodeURIComponent(query)}`,
    title,
    youtubeSearch: `https://music.youtube.com/search?q=${encodeURIComponent(query)}`,
  };
};

const loadOwner = async (plays: readonly Track[]) => {
  let requests: Awaited<ReturnType<typeof settleQueue>> | null = null;
  let room: string | null = null;
  let roomFailed = false;

  let spotify = {
    auto: false,
    available: false,
    connected: false,
    reading: false,
  };

  try {
    requests = await settleQueue(plays);
  } catch (error) {
    console.error("Song requests failed to load:", error);
  }

  try {
    room = await currentRoom();
  } catch (error) {
    roomFailed = true;
    console.error("Listen room failed to load:", error);
  }

  try {
    spotify = await spotifyStatus();
  } catch (error) {
    console.error("Spotify status failed:", error);
  }

  return { requests, room, roomFailed, spotify };
};

const Owner = async ({ searchParams }: PageProps<"/listen">) => {
  const query = await searchParams;

  await connection();

  const locale = await listenLocale();
  const t = listenTranslator(locale);

  if (!(await signedIn())) {
    return (
      <SignIn
        action={signIn}
        copy={{
          failed: t(
            "listen.signIn.failed",
            "Couldn't sign in. Try again in a moment."
          ),
          intro: t(
            "listen.signIn.intro",
            "Sign in to see requests and your friend link."
          ),
          password: t("listen.signIn.password", "Password"),
          slow: t(
            "listen.signIn.slow",
            "Too many tries. Wait a minute and try again."
          ),
          submit: t("listen.signIn.submit", "Sign in"),
          title: t("listen.title", "Pass the aux"),
          wrong: t("listen.signIn.wrong", "That password isn't right."),
        }}
      />
    );
  }

  const { now, plays, tracks } = await loadNow();
  const { requests, room, roomFailed, spotify } = await loadOwner(plays);

  const [track] = tracks;

  return (
    <>
      <AutoRefresh seconds={20} />
      <ListenApp
        art={track?.art ?? null}
        badge={requests?.length ?? 0}
        initial={query.spotify === "failed" ? 1 : 0}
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
            owner
            track={track}
          />
        }
        playing={track?.playing ?? false}
        second={
          <OwnerView
            actions={{
              connect: connectSpotify,
              finish: finishRequest,
              newRoom,
              queue: queueRequest,
              reorder: reorderRequests,
              revise: reviseRequest,
              signOut,
              switchAuto: switchAutoQueue,
              unlink: unlinkSpotify,
            }}
            copy={{
              autoHint: t(
                "listen.owner.autoHint",
                "Songs picked from search or sent as Spotify links go straight into your queue while Spotify is playing."
              ),
              autoLabel: t(
                "listen.owner.autoLabel",
                "Add to Spotify automatically"
              ),
              cancel: t("listen.owner.cancel", "Cancel"),
              down: t("listen.owner.down", "Move down"),
              drag: t("listen.owner.drag", "Drag to reorder {title}"),
              edit: t("listen.owner.edit", "Edit"),
              editFailed: t(
                "listen.owner.editFailed",
                "Couldn't save that. Try again."
              ),
              more: t("listen.owner.more", "More for {title}"),
              next: t("listen.owner.next", "Play next"),
              save: t("listen.owner.save", "Save"),
              up: t("listen.owner.up", "Move up"),
              connect: t("listen.owner.connect", "Connect"),
              connectFailed: t(
                "listen.owner.connectFailed",
                "Spotify didn't connect. Try again."
              ),
              reconnect: t("listen.owner.reconnect", "Reconnect"),
              reconnectHint: t(
                "listen.owner.reconnectHint",
                "Reconnect once so this page can show what Spotify is playing."
              ),
              connectHint: t(
                "listen.owner.connectHint",
                "Connect once to show what Spotify is playing and add requests to your queue."
              ),
              copied: t("listen.owner.copied", "Link copied"),
              disconnect: t("listen.owner.disconnect", "Disconnect"),
              done: t("listen.owner.done", "Mark as played"),
              empty: t(
                "listen.owner.empty",
                "All caught up. New requests show up here."
              ),
              failedLoad: t(
                "listen.owner.failed",
                "Couldn't load the requests. This page tries again shortly."
              ),
              intro: t(
                "listen.owner.intro",
                "In play order, and everyone sees this order. Tap the check once it's on."
              ),
              linkTitle: t("listen.owner.link", "Friends send songs here"),
              makeLink: t("listen.owner.makeLink", "Make link"),
              newLink: t("listen.owner.newLink", "Make a new link"),
              newLinkConfirm: t(
                "listen.owner.newLinkConfirm",
                "Tap again. The old link stops working."
              ),
              newLinkDone: t(
                "listen.owner.newLinkDone",
                "New link ready. The old one no longer works."
              ),
              noLink: t(
                "listen.owner.noLink",
                "Make a link to send to friends"
              ),
              open: t("listen.owner.open", "Open link"),
              played: t("listen.owner.played", "Marked as played"),
              playedFailed: t(
                "listen.owner.playedFailed",
                "Couldn't remove it. It's back on the list, so try again."
              ),
              linkFailed: t(
                "listen.owner.linkFailed",
                "Couldn't load the friend link. This page tries again shortly."
              ),
              queue: t("listen.owner.queue", "Add to Spotify queue"),
              queued: t("listen.owner.queued", "In your Spotify queue"),
              playing: t("listen.owner.playing", "Playing now"),
              result: {
                disconnected: t(
                  "listen.owner.result.disconnected",
                  "Spotify is no longer connected."
                ),
                failed: t(
                  "listen.owner.result.failed",
                  "Spotify didn't take it. Try again."
                ),
                gone: t(
                  "listen.owner.result.gone",
                  "That request is already gone."
                ),
                idle: t(
                  "listen.owner.result.idle",
                  "Start playing on Spotify first, then add it."
                ),
                missing: t(
                  "listen.owner.result.missing",
                  "Couldn't find it on Spotify."
                ),
                queued: t(
                  "listen.owner.result.queued",
                  "Added to your Spotify queue"
                ),
              },
              search: t("listen.owner.search", "Search on Spotify"),
              share: t("listen.owner.share", "Share"),
              signOut: t("listen.owner.signOut", "Sign out"),
              spotify: "Spotify",
              title: t("listen.owner.title", "Requests"),
              undo: t("listen.owner.undo", "Undo"),
              youtube: t("listen.owner.youtube", "Search on YouTube Music"),
            }}
            requests={
              requests?.map((request) =>
                toOwnerRequest(request, now, locale)
              ) ?? null
            }
            linkFailed={roomFailed}
            shareUrl={
              room === null ? null : new URL(`/listen/${room}`, siteUrl).href
            }
            spotify={{ ...spotify, failed: query.spotify === "failed" }}
          />
        }
        tabs={{
          label: t("listen.tabs.label", "Views"),
          now: t("listen.tabs.now", "Now Playing"),
          second: t("listen.tabs.requests", "Requests"),
        }}
      />
    </>
  );
};

export default Owner;
