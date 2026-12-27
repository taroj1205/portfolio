import { z } from "zod";

const reply = z.union([
  z.object({ error: z.string() }),
  z.object({ result: z.unknown() }),
]);

export const redis = async (...commands: string[][]) => {
  const url = process.env.KV_REST_API_URL ?? "";
  const token = process.env.KV_REST_API_TOKEN ?? "";

  if (url === "" || token === "") {
    throw new Error("KV_REST_API_URL and KV_REST_API_TOKEN are not set.");
  }

  const res = await fetch(`${url}/pipeline`, {
    body: JSON.stringify(commands),
    cache: "no-store",
    headers: { authorization: `Bearer ${token}` },
    method: "POST",
  });

  if (!res.ok) {
    throw new Error(`Redis failed: ${res.status} ${res.statusText}`);
  }

  return z
    .array(reply)
    .parse(await res.json())
    .map((r) => {
      if ("error" in r) {
        throw new Error(`Redis failed: ${r.error}`);
      }

      return r.result;
    });
};
