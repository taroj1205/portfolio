# Portfolio

My personal site: Next.js 16 (App Router), StyleX, Bun, and Vite+ with Ultracite for formatting, linting and type checks.

## Running it

```sh
bun install
GITHUB_TOKEN=$(gh auth token) bun dev
```

Both `bun dev` and `bun start` use http://localhost:1205.

The home page reads GitHub when it renders, so it needs `GITHUB_TOKEN`. Put it in `.env` or pass it for one command as above.

## Languages

`/` serves English and `/ja` serves Japanese. `/en` also serves English without a redirect. A rewrite serves the English route internally while keeping `/` in the address bar. The language links work without JavaScript, and the URL keeps the selected language on refresh or when shared.

English stays inline: `t("contact.title", "Say hi.")`. Japanese copy lives in `src/lib/messages/ja.json` nested by section, for example `{ "contact": { "title": "連絡はこちら" } }`. Calls still use matching dotted keys. Call `getTranslator(locale)` to get `t`; its key type comes from the Japanese dictionary, so missing or misspelled keys fail type checking. Editing the English text does not change the key or break its translation. For dynamic values, keep the complete sentence in each language and use native string replacement, such as `.replace("{total}", fmt(total, locale))`. Pass the locale to date and number formatters. Names, repository names, and live GitHub PR titles stay in their original language.

Both routes are pre-rendered with localized metadata and document language, then refreshed hourly.

## How the numbers stay current

`src/lib/github.ts` makes one GraphQL request for merged PR counts, the last 12 months of contributions, recent merges, and merged PRs in popular repos I don't help run. The home page sets `revalidate = 3600`. Next serves the cached page and rebuilds it in the background at most once an hour (ISR), so nothing needs a redeploy. If GitHub fails, the error keeps the last good page instead of showing zeros.

The token only counts what it can read, so the totals, the contribution chart and the work counts can come out lower with a narrower token. A fine-grained token also gets `null` for PRs in orgs that block those tokens. Those PRs drop out of the recently merged list, so the query asks for 100 to leave enough readable ones.

## Song requests

The listen pages are a small app for friends, separate from the portfolio: they have their own layout in `src/app/listen`, without the site nav or footer, and follow the phone's language (Japanese for `ja`, English otherwise). The background is the playing song's cover, blurred, and the tab bar switches between Now Playing and the second view. The player reads Spotify directly once it's connected on `/listen`: the song playing now and the recently played list. Last.fm isn't used, because reading recent tracks there needs a paid Pro key since December 2026. The page reloads every 20 seconds while it's open, and one shared answer is cached for 15 seconds, so more viewers don't mean more calls to Spotify or Redis.

`/listen` is my page. It asks for `LISTEN_PASSWORD` and keeps me signed in for 30 days with an httpOnly cookie signed with that password, so changing the password signs every device out. Five wrong tries a minute from one address get slowed down. Signed in, I land on Now Playing, with the requests in play order, the Spotify settings, and the friend link one tab over. Drag a request by its handle to reorder (the list uses `@dnd-kit/react`, so touch and keyboard work too), or use its menu to play it next, move it up or down, add it to Spotify, fix its title, or open it on Spotify or YouTube Music; the links sit in the menu so a stray tap can't start a song. Played hides one for five seconds with an Undo, then moves it to the played list. The friend link is `/listen/<room>`, where the room is a random code kept in Redis. "Make a new link" replaces it, and the old link turns into a 404 straight away.

On the friend page, people search the iTunes catalogue straight from their browser (the Japanese store on a Japanese phone, the NZ store otherwise), or type a title, or paste a link. A search with kana or kanji always uses the Japanese store, so the titles come back in Japanese. Everyone sees the same Up next list in my order, plus the last songs played. Sending a song gives that phone a private key for it, kept in the browser, so the sender can change or remove it until it goes into the Spotify queue. Every listen page is `noindex`.

Requests live in Upstash Redis. Up to 100 wait at once, and one address can send, change or remove 10 a minute, so a group on the same Wi-Fi still gets through. Cover art is only kept from Apple's `mzstatic.com` image servers. The free plan deletes a database after about 30 days without requests, so the `keep-redis-awake` schedule in `vercel.json` pings it once a day through `/api/keep-alive`, which needs `CRON_SECRET`.

Spotify needs Premium and an app in the [Spotify developer dashboard](https://developer.spotify.com/dashboard) with Web API access. Add `https://taroj1205.poyo.jp/api/spotify/callback` as a redirect URI, plus `http://127.0.0.1:1205/api/spotify/callback` for local runs (Spotify doesn't accept `localhost`, so open the site on `127.0.0.1`, which `allowedDevOrigins` lets the dev server serve). Connect once from `/listen`; the refresh token stays in Redis. The app asks to control playback, read the current song and read recently played. A connection made before the read permissions existed shows a Reconnect button. With "Add to Spotify automatically" on, a request picked from search or sent as a Spotify track link goes into the queue as soon as it arrives, as long as Spotify is playing something. Typed titles never go in on their own, because the top search hit can be the wrong song, so they wait for the Spotify button on my page. A queued request remembers its Spotify track, shows "Playing now" while it plays, and moves to the played list once it shows up in Spotify's recently played.

| Variable | Where it comes from |
| --- | --- |
| `LISTEN_PASSWORD` | The password for my page at `/listen` |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | The REST API section of the database in the Upstash console (not the read-only token) |
| `CRON_SECRET` | A random string of letters and numbers, 16 or more characters |
| `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET` | The Spotify app's settings. Without them nothing shows as playing |

## Checks

```sh
bunx vp check    # oxfmt, oxlint (Ultracite presets) and TypeScript
bunx vp test run
bun run knip     # unused files, exports and dependencies
bun run spell    # cspell
bun run build
```

CI runs these checks on every pull request (`.github/workflows/ci.yml`).

CI also runs actionlint, zizmor, and pinact in parallel to check workflow syntax, security, and pinned actions.
