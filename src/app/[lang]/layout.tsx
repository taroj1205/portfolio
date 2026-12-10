import * as stylex from "@stylexjs/stylex";
import type { Metadata, Viewport } from "next";
import { Mona_Sans } from "next/font/google";
import { notFound } from "next/navigation";

import { Analytics } from "@/components/analytics";
import { Highlighter } from "@/components/highlighter";
import { Pointer } from "@/components/pointer";
import { Reveal } from "@/components/reveal";
import { Scroll } from "@/components/scroll";
import { SiteNav } from "@/components/site-nav";
import { getTranslator, intlLocale, isLocale } from "@/lib/i18n";
import { siteUrl } from "@/lib/site";
import { shared } from "@/styles/shared";

import { color, media } from "../../styles/tokens.stylex";

import "../globals.css";

const sans = Mona_Sans({
  axes: ["wdth"],
  subsets: ["latin"],
  variable: "--font-sans",
});

const currentYear = () => new Date().getFullYear();

export const generateStaticParams = () => [{ lang: "en" }, { lang: "ja" }];

export const generateMetadata = async ({
  params,
}: LayoutProps<"/[lang]">): Promise<Metadata> => {
  const { lang } = await params;

  if (!isLocale(lang)) {
    notFound();
  }

  const t = getTranslator(lang);
  const title = "Shintaro Jokagi";

  const description = t(
    "metadata.description",
    "Shintaro Jokagi studies Computer Science and IT Management at the University of Auckland, works as a software engineer at Hazumi, helps maintain Yamada UI and the Zen Browser website, and takes a lot of photos of the coast."
  );

  return {
    alternates: { languages: { en: "/", ja: "/ja", "x-default": "/" } },
    description,
    metadataBase: siteUrl,
    openGraph: {
      description,
      locale: intlLocale(lang).replace("-", "_"),
      siteName: title,
      title,
      type: "website",
    },
    title,
    twitter: { card: "summary_large_image", description, title },
    verification: { google: "fAGpmLqsHJ66F82-4QYxJ_-Wrffy3-vqXbO_r_abxC8" },
  };
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#f5f1ea",
};

const styles = stylex.create({
  body: {
    paddingBottom: {
      default: 0,
      [media.tablet]: "calc(5rem + env(safe-area-inset-bottom))",
    },
  },
  footer: {
    borderTopColor: color.line,
    borderTopStyle: "solid",
    borderTopWidth: 1,
    color: color.muted,
    fontSize: "0.9375rem",
    paddingBlock: "2rem 3rem",
  },
  skip: {
    backgroundColor: color.ink,
    borderRadius: 999,
    color: "#fff",
    left: "0.75rem",
    paddingBlock: "0.5rem",
    paddingInline: "1rem",
    position: "absolute",
    top: "0.75rem",
    translate: { default: "0 -200%", ":focus": "0" },
    zIndex: 100,
  },
});

const RootLayout = async ({ children, params }: LayoutProps<"/[lang]">) => {
  const { lang } = await params;

  if (!isLocale(lang)) {
    notFound();
  }

  const t = getTranslator(lang);

  return (
    <html className={sans.variable} lang={lang}>
      <body {...stylex.props(styles.body)}>
        <a href="#main" {...stylex.props(styles.skip)}>
          {t("navigation.skip", "Skip to content")}
        </a>
        <SiteNav locale={lang} />
        <main id="main">{children}</main>
        <Reveal />
        <Pointer />
        <Highlighter />
        <Scroll />
        <footer {...stylex.props(shared.wrap, styles.footer)}>
          <p>© {currentYear()} Shintaro Jokagi</p>
        </footer>
        <Analytics />
      </body>
    </html>
  );
};

export default RootLayout;
