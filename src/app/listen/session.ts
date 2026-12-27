import { cookies, headers } from "next/headers";

import {
  SESSION_SECONDS,
  issueSession,
  sessionValid,
} from "@/lib/listen-access";

const COOKIE = "listen_owner";

export const signedIn = async () => {
  const jar = await cookies();

  return sessionValid(jar.get(COOKIE)?.value ?? "");
};

export const startSession = async () => {
  const token = issueSession();

  if (token === null) {
    return false;
  }

  const [jar, incoming] = await Promise.all([cookies(), headers()]);

  jar.set(COOKIE, token, {
    httpOnly: true,
    maxAge: SESSION_SECONDS,
    path: "/",
    sameSite: "lax",
    secure: incoming.get("x-forwarded-proto") === "https",
  });

  return true;
};

export const endSession = async () => {
  const jar = await cookies();
  jar.delete(COOKIE);
};

export const clientIp = async () => {
  const incoming = await headers();

  return incoming.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
};
