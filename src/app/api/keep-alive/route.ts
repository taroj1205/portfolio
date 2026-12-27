import { redis } from "@/lib/redis";

export const GET = async (request: Request) => {
  const secret = process.env.CRON_SECRET ?? "";

  if (
    secret === "" ||
    request.headers.get("authorization") !== `Bearer ${secret}`
  ) {
    return new Response("Unauthorized", { status: 401 });
  }

  await redis(["PING"]);

  return Response.json({ ok: true });
};
