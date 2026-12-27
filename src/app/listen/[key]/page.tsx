import { notFound } from "next/navigation";
import { connection } from "next/server";

import { roomOpens } from "@/lib/listen-access";

import { AutoRefresh } from "../_components/auto-refresh";
import { ListenApp } from "../_components/listen-app";
import { NowView, loadNow } from "../_components/now-view";
import { RequestView } from "../_components/request-view";
import { requestSong } from "../actions";
import { listenLocale } from "../locale";
import { listenTranslator } from "../translate";

export { listenMetadata as generateMetadata } from "../_components/metadata";

const Room = async ({ params }: PageProps<"/listen/[key]">) => {
  const { key } = await params;

  await connection();

  if (!(await roomOpens(key))) {
    notFound();
  }

  const locale = await listenLocale();
  const t = listenTranslator(locale);
  const { now, tracks } = await loadNow();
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
            action={requestSong.bind(null, key)}
            copy={{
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
              onList: t("listen.form.onList", "On Shintaro's list"),
              results: t("listen.form.results", "Search results"),
              send: t("listen.form.send", "Send request"),
              sent: t("listen.form.sent", "Sent. It's on the list."),
              sentEmpty: t(
                "listen.form.sentEmpty",
                "Songs you send show up here, so you know they arrived."
              ),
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
              yours: t("listen.form.yours", "Your requests"),
            }}
            country={locale === "ja" ? "JP" : "NZ"}
            locale={locale === "ja" ? "ja-JP" : "en-NZ"}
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
