import * as stylex from "@stylexjs/stylex";
import type { Viewport } from "next";
import { Inter } from "next/font/google";

import { listenLocale } from "./locale";

import "./listen.css";

const inter = Inter({
  axes: ["opsz"],
  subsets: ["latin"],
  variable: "--font-inter",
});

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#1c1030",
  viewportFit: "cover",
};

const styles = stylex.create({
  body: {
    backgroundColor: "#1c1030",
    color: "rgb(255 255 255 / 0.96)",
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "SF Pro Text", var(--font-inter), "Hiragino Sans", "Noto Sans JP", system-ui, sans-serif',
    minHeight: "100svh",
    WebkitFontSmoothing: "antialiased",
    WebkitTapHighlightColor: "transparent",
  },
});

const ListenLayout = async ({ children }: LayoutProps<"/listen">) => (
  <html className={inter.variable} lang={await listenLocale()}>
    <body {...stylex.props(styles.body)}>{children}</body>
  </html>
);

export default ListenLayout;
