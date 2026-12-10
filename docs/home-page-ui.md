# Home page UI

Notes for changing motion, corners, colour, type and the photo viewer on the home page (`src/app/[lang]`, `src/components`).

Every visual element needs a job a visitor would notice it doing. Do not add decoration that implies a meaning the content lacks; a line joining list items, for example, reads as a sequence.

## Motion

- In `stylex.props(a, b)` a later style that sets `transitionProperty` or `transitionDuration` replaces the earlier one whole. Put `shared.pressable` before a style with its own transitions, or the hover colour snaps.
- `stylex.when.ancestor(":hover")` needs `stylex.defaultMarker()` on the ancestor. Without it the child hover (such as the `Arrow` nudge) never fires.
- Under reduced motion nothing animates and nothing moves on hover or press. `globals.css` zeroes transition durations and delays, keyframe animations (fades included) run only under `media.motion`, and every hover or `:active` transform, `translate`, `scale` or `rotate` sits behind `media.motion`.
- Pace follows ja.mt: interactions run 150–350ms, reveals 550–900ms over at most 1rem, on `ease.out` or `ease.spring`. Hand-drawn strokes like the hero underline use `ease.pen`, which speeds up then settles the way a hand does.
- The postcard signature (`src/components/signature.tsx`) writes itself through `data-reveal="sign"`. `Reveal` draws its strokes one after another in order, splitting 1.1s between them by length, each on the `ease.pen` curve. The strokes are the EMS Allure single-line script (SIL OFL), smoothed into curves.

## Smooth corners

- Squircles come from Lisse through `src/components/smooth.tsx`: `<Smooth radius={28}>` around one element, or `useSmooth(ref, 28)` in a client component. Do not use `<SmoothCorners asChild>`: when it draws effects it wraps the element in a `div`, which breaks grid and flex layout.
- Lisse mounts its border and shadow overlay on the element's parent. Put scroll and reveal transforms on that parent, as the postcard's `arrival` wrapper does, or the shadow stays behind while the card moves.
- Lisse reads `box-shadow` once on mount, so keep it off elements whose shadow changes on hover. Never give a Lisse element a CSS `border`: Lisse redraws it and writes the padding inline in px, which then ignores breakpoints. Pass `edged` (or `useSmooth(ref, r, true)`) for the hairline instead.
- Keep Lisse off focusable elements unless the focus ring sits inside (`outlineOffset: -4`, as the gallery windows do).

## Type and colour

- Mona Sans is the only Latin face. Its `tabular-nums` figures are slab-serif monospace digits, so do not set `fontVariantNumeric: "tabular-nums"`.
- The second accent is `color.vermilion`. Cream with orange reads as Claude's brand, so keep orange out.
- The hero underline is two pen strokes: one out across the word, then a thinner, lighter return. They are drawn one after the other with `stroke-dasharray`, and they multiply where they overlap, inside an isolated group so the page colour isn't affected. The SVG stretches with `preserveAspectRatio="none"`, so don't add `non-scaling-stroke`. That measures a `pathLength` dash before the stretch while drawing the stroke after it, so only part of the stroke draws, and in English at 1440 the return vanished. Stroke widths are in viewBox units instead. The box height is a fixed share of the font size, so the width stays the same in em at any word width. The dash pattern is `1 2`, because a `1 1` pattern leaves a round-cap dot at the boundary before a stroke starts.
- Text selection is drawn by `Highlighter` (`src/components/highlighter.tsx`) as a vermilion marker stroke per line. Native `::selection` is hidden only under `[data-highlighter]`, so it comes back if the script fails.
- Add `data-spotlight` to a list of peer choices, such as the contact links or side projects. Hovering one item dims and blurs the rest. Leave it off lists people read.

## Photo viewer and view transitions

- The page has two photo `<dialog>`s, one for the band and one for the gallery. In browser tests target `dialog[open]`.
- Gate view transitions with `canTransition()` from `src/lib/view-transition.ts`. Safari 18.0–18.1 and Firefox 144–146 have `startViewTransition` but no transition types.
- Photo steps don't use a view transition. They are a blur cross-fade, the same language as the `data-spotlight` hover: a clone of the old photo sits behind (`z-index: -1`) and blurs out fast, while the new photo sharpens out of the same blur on top, each drifting 0.75rem. The frame never morphs between portrait and landscape, and the arrows stay clickable. A document-wide transition blocks clicks while it runs.
- A group's `view-transition-class` comes from the new element and applies to both `::view-transition-old` and `::view-transition-new`. Style `opening` and `closing` by transition: opening hides the old thumbnail and shows the full photo solid; closing keeps the full photo solid and fades the thumbnail in at the end.
- Gallery thumbnails zoom their image to 1.16 and shift it with the scroll drift. `nameThumb` records that framing as `--thumb-zoom` and `--thumb-shift`, and the morph animates the full photo between it and the plain photo, so the thumbnail and the full photo never show two framings at once.
- While a transition runs, every press is read on the document at `pointerdown` (`steer`), because clicks land on `<html>`, or in Firefox on the figure. A press on the thumbnail's spot toggles open and closed. Any other press, Escape, or a back gesture only heads it closed, so a second dismiss never reopens it. A press that starts during a transition never counts again on release, and Close and the arrows do nothing until it settles, because Firefox still delivers their clicks. Escape's keydown is prevented so the browser can't force the dialog shut mid-transition. A steer that lands before `ready` waits for it, then follows the latest request.
- Turning a transition around (`turn`) keeps each animation where it is and heads it the other way over 260ms on `ease.out`, so it moves at once and lands softly. View transition animations are CSS animations: their effect easing is `linear` and the curve sits on each keyframe. So `turn` reads the eased position through the keyframes (`easedProgress`), strips their easing, then sets the new timing. WebKit's `getKeyframes()` resolves `var(--thumb-radius)` to its fallback, so the image-pair corners are rewritten from `--thumb-radius` and `FULL_RADIUS` directly. Otherwise ease.out stacks on the old curve and the photo snaps. Don't use `reverse()`: at `currentTime` 0 it jumps to the end, and it replays the drawer curve's slow tail first. When a backwards turn lands, the code calls `skipTransition()` itself, because otherwise Firefox paints one more frame of the group at its open size. After every transition, the thumbnail's visibility is set from whether the dialog is open.
- Any click in the viewer that isn't on the photo, the caption or a button closes it: the backdrop and the dialog's padding alike. It is handled in `pointerup` rather than `closedby="any"`, which Safari doesn't support, so every browser takes the same path. Only the primary pointer counts. The dialog sets `touch-action: pinch-zoom`, because otherwise a horizontal swipe fires `pointercancel` and never steps.

## Cross-browser checks

- Do not format dates in client components. Safari's ICU writes `Sep` where Node writes `Sept`, and the mismatch breaks hydration. Format on the server, as `nameMonths` in `src/lib/format.ts` does for the chart.
- Run WebKit and Firefox with Playwright from a scratch directory outside the repo (`bun add playwright`, then `node node_modules/playwright/cli.js install webkit firefox`).

## Trip page

- The South Island trip lives on its own page, `/down-south` (`src/app/[lang]/down-south`). English goes through the same kind of rewrite as `/` in `next.config.ts`. The homepage only shows `TripTeaser`, a card that links there, so the homepage doesn't get longer. Link to it with a plain `<a>`, not `Link`: `Scroll` and `Reveal` collect their elements once when the page loads.
- `src/lib/trip.ts` holds the stops, pins and route legs, and the teaser, the page and `TripMap` all read them from there. The page keeps a sticky full-screen stage: the stop photos cross-fade behind cards that scroll past, and the compact map in the corner draws each leg as its card crosses the middle of the screen. The teaser draws the whole route once it comes into view.
- The land and lake outlines in `src/lib/south-island.ts` come from Natural Earth 10m land and lakes, clipped, simplified and projected with the same `frame` the file exports. Pins use `region.project(lon, lat)`, so if you change the bounds, regenerate the paths with the same numbers. The corner inset (`newZealand`) shows both islands, because the South Island alone is hard to place for anyone who doesn't live here.
- The night at Tekapo comes from the journey wrapper. `Scroll` tracks the Tekapo stop through the ranges in `src/lib/trip-night.ts` into `--glow`, which goes from 0 to 1 with the scroll and only drives the photo shading. `--dusk` is `round(var(--glow))`, so colours switch to night all at once at the halfway point and fade over 700ms. If the colours followed the scroll, the text and its background would both pass through mid-grey at the same time, and stopping there left the text unreadable. The nav reads the same ranges. `data-scroll-from` takes one id per range, with the last id repeating, and a range whose source isn't on the page reads as 0, so the nav works on both pages.
- The nav's section links point at the homepage (`/#about`, `/ja#about`), and the language switch keeps you on the same page. The paper-coloured veil at the top of the screen only shows on the homepage, because over the trip photos it reads as a gap.
- The trip photos are exported at 3000px on the long side with no EXIF, so no GPS ends up on the site. Keep it that way when adding more. On a wide screen, a stop photo only fills the screen when it has the same shape as the screen. Otherwise it shows whole over a blurred copy of itself, because cropping it to the other shape blows it up and it goes soft. Phones (the `tablet` breakpoint) skip the full-screen stage: each stop shows its photo full width with the card under it, the map stays pinned in the top corner, and the page background itself turns to night at Tekapo. The Tekapo church in More photos is a separate square crop from the top, so the gallery shows the sky and not the grass.
