"use client";

import * as stylex from "@stylexjs/stylex";
import { useActionState } from "react";

import type { SignInState } from "../actions";
import { media, tone } from "./listen.stylex";
import { look } from "./look";

const styles = stylex.create({
  page: {
    alignItems: "center",
    display: "grid",
    minHeight: "100svh",
    padding: "1.5rem",
  },
  card: {
    borderRadius: 28,
    marginInline: "auto",
    padding: "1.75rem",
    width: "min(100%, 24rem)",
  },
  field: {
    backgroundColor: tone.fill,
    borderRadius: 14,
    borderWidth: 0,
    fontSize: "1.125rem",
    marginTop: "1.5rem",
    outlineColor: "rgb(255 255 255 / 0.6)",
    outlineOffset: 0,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: 2,
    padding: "0.95rem 1.1rem",
    width: "100%",
    "::placeholder": { color: tone.tertiary },
  },
  submit: {
    backgroundColor: {
      default: "#fff",
      [media.hover]: { default: "#fff", ":hover": "#e9e4f2" },
    },
    borderRadius: 999,
    borderWidth: 0,
    color: tone.ink,
    cursor: { default: "pointer", ":disabled": "progress" },
    fontSize: "1.0625rem",
    fontWeight: 650,
    height: "3.25rem",
    marginTop: "0.85rem",
    opacity: { default: 1, ":disabled": 0.7 },
    transform: { default: null, ":active": "scale(0.97)" },
    transitionDuration: "120ms",
    transitionProperty: "transform",
    width: "100%",
  },
  problem: {
    color: "#ff8a80",
    fontSize: "0.9375rem",
    fontWeight: 600,
    marginTop: "0.85rem",
    minHeight: "1.4em",
  },
});

const initial: SignInState = { status: "idle" };

export const SignIn = ({
  action,
  copy,
}: {
  action: (state: SignInState, data: FormData) => Promise<SignInState>;
  copy: Record<
    "failed" | "intro" | "password" | "slow" | "submit" | "title" | "wrong",
    string
  >;
}) => {
  const [state, formAction, pending] = useActionState(action, initial);

  return (
    <main {...stylex.props(styles.page)}>
      <form action={formAction} {...stylex.props(look.glass, styles.card)}>
        <h1 {...stylex.props(look.large, look.flush)}>{copy.title}</h1>
        <p {...stylex.props(look.lead)}>{copy.intro}</p>
        <label htmlFor="password" {...stylex.props(look.srOnly)}>
          {copy.password}
        </label>
        <input
          autoComplete="current-password"
          id="password"
          name="password"
          placeholder={copy.password}
          required
          type="password"
          {...stylex.props(styles.field)}
        />
        <button
          disabled={pending}
          type="submit"
          {...stylex.props(styles.submit)}
        >
          {copy.submit}
        </button>
        <p aria-live="polite" {...stylex.props(styles.problem)}>
          {state.status === "idle" ? "" : copy[state.status]}
        </p>
      </form>
    </main>
  );
};
