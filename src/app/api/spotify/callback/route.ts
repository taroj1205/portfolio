import { finishSpotifyLogin } from "@/lib/spotify";

export const GET = async (request: Request) => {
  const url = new URL(request.url);
  const state = url.searchParams.get("state") ?? "";

  const back = await finishSpotifyLogin({
    code: url.searchParams.get("code"),
    state,
  });

  if (back === null) {
    return new Response(
      "This Spotify sign-in link has expired. Start again from your listen page.",
      { status: 400 }
    );
  }

  return Response.redirect(new URL(back, url), 303);
};
