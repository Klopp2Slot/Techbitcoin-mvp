import { NextResponse } from "next/server";
import { cgGet } from "../../_lib/coingecko";
import { getCache, setCache } from "../../_lib/cache";

export const runtime = "nodejs";

type Coin = {
  id: string;
  symbol: string;
  name: string;
  image: { small: string; thumb: string; large: string };
  market_data: {
    current_price: { usd: number };
    market_cap: { usd: number };
    total_volume: { usd: number };
    price_change_percentage_24h: number | null;
    price_change_percentage_7d: number | null;
  };
};

type Payload = {
  data: Coin;
  fetchedAt: string;
  stale: boolean;
};

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const id = params.id;
  const key = `coin:${id}`;
  const ttlMs = 30_000;
  const cached = getCache<Payload>(key);
  const isFresh = cached && (Date.now() - cached.ts) < ttlMs;
  if (isFresh) return NextResponse.json(cached!.value, { headers: { "x-cache": "HIT" } });

  try {
    const data = await cgGet<Coin>(`/coins/${encodeURIComponent(id)}`, {
      localization: "false",
      tickers: "false",
      market_data: "true",
      community_data: "false",
      developer_data: "false",
      sparkline: "false"
    });

    const payload: Payload = { data, fetchedAt: new Date().toISOString(), stale: false };
    setCache(key, payload);
    return NextResponse.json(payload, { headers: { "x-cache": "MISS" } });
  } catch {
    if (cached) return NextResponse.json({ ...cached.value, stale: true, fetchedAt: new Date().toISOString() }, { headers: { "x-cache": "STALE" } });
    return NextResponse.json({ error: "Coin data temporarily unavailable." }, { status: 503 });
  }
}
