import { langs } from "../../../_lib/i18n";
import { renderCard } from "../card";

export const dynamicParams = false;

export const generateStaticParams = () => langs.map((lang) => ({ lang }));

export const GET = async (
  _request: Request,
  { params }: RouteContext<"/games/mochitsuki/og/[lang]">
) => {
  const { lang } = await params;

  return await renderCard(new URLSearchParams({ l: lang }));
};
