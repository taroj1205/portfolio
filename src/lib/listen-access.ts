import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

import { z } from "zod";

import { hit, redis } from "./redis";

const ROOM = "listen:room";
const SIGN_IN_TRIES = 5;
const SIGN_IN_SECONDS = 60;

export const SESSION_SECONDS = 60 * 60 * 24 * 30;

const digest = (value: string) => createHash("sha256").update(value).digest();

const same = (given: string, secret: string) =>
  secret !== "" && timingSafeEqual(digest(given), digest(secret));

const password = () => process.env.LISTEN_PASSWORD ?? "";

const sign = (expires: number) =>
  createHmac("sha256", password())
    .update(`listen-owner:${expires}`)
    .digest("base64url");

export const issueSession = (now = Date.now()) => {
  if (password() === "") {
    return null;
  }

  const expires = now + SESSION_SECONDS * 1000;

  return `${expires}.${sign(expires)}`;
};

export const sessionValid = (token: string, now = Date.now()) => {
  const [expires = "", signature = ""] = token.split(".");
  const until = Number(expires);

  return (
    password() !== "" &&
    Number.isSafeInteger(until) &&
    until > now &&
    same(signature, sign(until))
  );
};

export const checkPassword = async (given: string, ip: string) => {
  if ((await hit(`listen:sign-in:${ip}`, SIGN_IN_SECONDS)) > SIGN_IN_TRIES) {
    return "slow";
  }

  return same(given, password()) ? "ok" : "wrong";
};

const configured = () =>
  password() !== "" &&
  (process.env.UPSTASH_REDIS_REST_URL ?? "") !== "" &&
  (process.env.UPSTASH_REDIS_REST_TOKEN ?? "") !== "";

export const currentRoom = async () => {
  const [room] = await redis(["GET", ROOM]);

  return z.string().nullable().parse(room);
};

export const roomOpens = async (key: string) => {
  if (!configured()) {
    return false;
  }

  const room = await currentRoom();

  return room !== null && same(key, room);
};

export const replaceRoom = async () => {
  const room = randomBytes(9).toString("base64url");
  await redis(["SET", ROOM, room]);

  return room;
};
