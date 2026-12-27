import { connection } from "next/server";

import { ago } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { currentRoom } from "@/lib/listen-access";
import { siteUrl } from "@/lib/site";
import { listSongRequests } from "@/lib/song-requests";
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
  signIn,
  signOut,
  switchAutoQueue,
  unlinkSpotify,
} from "./actions";
import { listenLocale } from "./locale";
import { signedIn } from "./session";
import { listenTranslator } from "./translate";

export { listenMetadata as generateMetadata } from "./_components/metadata";

const linkOf = (song: string) => {
  const url = URL.parse(song.trim());

  return url !== null && /^https?:$/u.test(url.protocol) ? url : null;
};

const toOwnerRequest = (
  request: SongRequest,
  now: number,
  locale: Locale
): OwnerRequest => {
  const t = listenTranslator(locale);
  const link = linkOf(request.song);
  const when = ago(request.at, now, locale);

  const who =
    request.from === ""
      ? when
      : t("listen.owner.from", "From {name}, {when}")
          .replace("{name}", request.from)
          .replace("{when}", when);

  const query =
    request.track === undefined
      ? request.song
      : `${request.track.title} ${request.track.artist}`;

  return {
    art: request.track?.art ?? null,
    id: request.id,
    link: link?.href ?? null,
    meta: request.track === undefined ? who : `${request.track.artist}, ${who}`,
    queueable: link === null || spotifyTrackUri(request.song) !== null,
    queued: request.spotify === "queued",
    spotifySearch: `https://open.spotify.com/search/${encodeURIComponent(query)}`,
    title: request.track?.title ?? link?.hostname ?? request.song,
    youtubeSearch: `https://music.youtube.com/search?q=${encodeURIComponent(query)}`,
  };
};

const loadOwner = async () => {
  let requests: SongRequest[] | null = null;
  let room: string | null = null;
  let roomFailed = false;

  let spotify = {
    auto: false,
    available: false,
    connected: false,
    reading: false,
  };

  try {
    requests = await listSongRequests();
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

  const [{ now, tracks }, { requests, room, roomFailed, spotify }] =
    await Promise.all([loadNow(), loadOwner()]);

  const [track] = tracks;

  return (
    <>
      <AutoRefresh seconds={20} />
      <ListenApp
        art={track?.art ?? null}
        badge={requests?.length ?? 0}
        initial={1}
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
                "Oldest first. Tap the check once it's on."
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
