export const loadGoogleFont = async (family: string, text: string) => {
  const sheet = await fetch(
    `https://fonts.googleapis.com/css2?family=${family}&text=${encodeURIComponent(text)}`
  );

  const css = await sheet.text();

  const source =
    /src: url\((?<source>.+?)\) format\('(?:opentype|truetype)'\)/u.exec(css)
      ?.groups?.source;

  if (source === undefined) {
    throw new Error(`${family} is unavailable`);
  }

  const font = await fetch(source);

  return await font.arrayBuffer();
};
