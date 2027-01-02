export interface Share {
  text: string;
  url: string;
  image: string;
}

export interface ShareLabels {
  share: string;
  shareImage: string;
  saveImage: string;
  shareLink: string;
  postX: string;
  copyLink: string;
  copied: string;
}

export const postUrl = (share: Share) =>
  `https://x.com/intent/tweet?${new URLSearchParams({ text: share.text, url: share.url }).toString()}`;

export const ogUrl = (game: string, query: URLSearchParams) => {
  const lang = query.get("l");

  return query.size === 1 && lang !== null
    ? `/games/${game}/og/${lang}`
    : `/games/${game}/og?${query.toString()}`;
};
