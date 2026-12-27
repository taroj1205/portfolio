import * as stylex from "@stylexjs/stylex";
import Image from "next/image";

import { tone } from "./listen.stylex";
import { look } from "./look";

const styles = stylex.create({
  frame: {
    display: "block",
    height: "2.9rem",
    position: "relative",
    width: "2.9rem",
  },
  empty: {
    alignItems: "center",
    backgroundColor: tone.fill,
    borderRadius: 6,
    color: tone.secondary,
    display: "grid",
    height: "100%",
    justifyItems: "center",
    width: "100%",
  },
  badge: {
    alignItems: "center",
    backgroundColor: "#1ed760",
    borderColor: "rgb(20 16 30)",
    borderRadius: "50%",
    borderStyle: "solid",
    borderWidth: 2,
    bottom: "-0.3rem",
    color: "#0b0b0b",
    display: "grid",
    height: "1.2rem",
    justifyItems: "center",
    position: "absolute",
    right: "-0.3rem",
    width: "1.2rem",
  },
});

export const Thumb = ({
  art,
  queued = false,
}: {
  art: string | null;
  queued?: boolean;
}) => (
  <span {...stylex.props(styles.frame)}>
    {art === null ? (
      <span {...stylex.props(styles.empty)}>
        <svg
          aria-hidden="true"
          fill="none"
          height="16"
          viewBox="0 0 24 24"
          width="16"
        >
          <path
            d="M9 18V6l10-2v12M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zm10-2a3 3 0 1 1-3-3 3 3 0 0 1 3 3z"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
          />
        </svg>
      </span>
    ) : (
      <Image
        alt=""
        height={100}
        src={art}
        unoptimized
        width={100}
        {...stylex.props(look.thumb)}
      />
    )}
    {queued && (
      <span aria-hidden="true" {...stylex.props(styles.badge)}>
        <svg fill="none" height="9" viewBox="0 0 24 24" width="9">
          <path
            d="M5 12.5l4.5 4.5L19 7.5"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="4"
          />
        </svg>
      </span>
    )}
  </span>
);
