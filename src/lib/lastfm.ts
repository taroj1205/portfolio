import { z } from "zod";

const PLACEHOLDER_ART = "2a96cbd8b46e442fc41c2b86b821562f";

const text = z.object({ "#text": z.string() }).transform((v) => v["#text"]);

const track = z
  .object({
    "@attr": z.object({ nowplaying: z.literal("true") }).optional(),
    album: text,
    artist: text,
    date: z.object({ uts: z.coerce.number() }).optional(),
    image: z.array(z.object({ "#text": z.string() })),
    name: z.string(),
    url: z.string(),
  })
  .transform(({ "@attr": attr, album, artist, date, image, name, url }) => {
    const art = image.at(-1)?.["#text"] ?? "";

    return {
      album,
      art: art === "" || art.includes(PLACEHOLDER_ART) ? null : art,
      artist,
      name,
      playedAt: date === undefined ? null : date.uts * 1000,
      playing: attr !== undefined,
      url,
    };
  });

const recentTracks = z.object({
  recenttracks: z.object({
    track: z.union([z.array(track), track.transform((one) => [one])]),
  }),
});

export type Track = z.infer<typeof track>;

export const getRecentTracks = async () => {
  const user = process.env.LASTFM_USER ?? "";
  const key = process.env.LASTFM_API_KEY ?? "";

  if (user === "" || key === "") {
    console.error("LASTFM_USER and LASTFM_API_KEY are not set.");

    return null;
  }

  const url = new URL("https://ws.audioscrobbler.com/2.0/");

  url.search = new URLSearchParams({
    api_key: key,
    format: "json",
    limit: "6",
    method: "user.getrecenttracks",
    user,
  }).toString();

  try {
    const res = await fetch(url, { next: { revalidate: 15 } });

    if (!res.ok) {
      throw new Error(`${res.status} ${res.statusText}`);
    }

    const { recenttracks } = recentTracks.parse(await res.json());

    return recenttracks.track.slice(0, 6);
  } catch (error) {
    console.error("Last.fm recent tracks failed:", error);

    return null;
  }
};
