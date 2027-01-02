import type { NextRequest } from "next/server";

import { renderCard } from "./card";

export const GET = async (request: NextRequest) =>
  await renderCard(request.nextUrl.searchParams);
