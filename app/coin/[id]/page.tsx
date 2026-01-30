import Image from "next/image";
import Link from "next/link";
import Sparkline from "../../_components/Sparkline";
import { formatNumber, formatPct, formatUsd } from "../../_lib/format";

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

async function getCoin(id: string) {
  const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL ?? ""}/api/coin/${id}`, { cache: "no-store" });
  return res.json() as Promise<{ data: Coin; stale: boolean; fetchedAt: string }>;
}

async function getChart(id: string) {
  const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL ?? ""}/api/coin/${id}/chart?days=7`, { cache: "no-store" });
  return res.json() as Promise<{ data: { prices: [number, number][] }; stale: boolean; fetchedAt: string }>;
}

export default async function CoinPage({ params }: { params: { id: string } }) {
  const id = params.id;
  const [coinPayload, chartPayload] = await Promise.all([getCoin(id), getChart(id)]);

  const coin = coinPayload.data;
  const prices = chartPayload?.data?.prices?.map((p) => p[1]) ?? [];

  const p24 = formatPct(coin.market_data.price_change_percentage_24h);
  const p7 = formatPct(coin.market_data.price_change_percentage_7d);

  return (
    <main className="container">
      <div className="hero" style={{ paddingBottom: 10 }}>
        <h1 className="title" style={{ fontSize: 44, marginBottom: 6 }}>
          <Link href="/">TechBitcoin</Link>
        </h1>
        <p className="subtitle" style={{ marginTop: 0 }}>Coin detail (7D chart)</p>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="coin">
            <Image src={coin.image.small} alt={`${coin.name} logo`} width={28} height={28} />
            <div>
              <div style={{ fontWeight: 800, fontSize: 18 }}>{coin.name} <span style={{ color: "rgba(233,233,233,0.65)" }}>({coin.symbol.toUpperCase()})</span></div>
              <div className="small">Updated {new Date(coinPayload.fetchedAt).toLocaleTimeString()}{coinPayload.stale || chartPayload.stale ? " (delayed)" : ""}</div>
            </div>
          </div>
          <div className="small"><Link href="/">← Back to markets</Link></div>
        </div>

        <div className="kv">
          <div className="item">
            <div className="k">Price</div>
            <div className="v">{formatUsd(coin.market_data.current_price.usd)}</div>
          </div>
          <div className="item">
            <div className="k">Market cap</div>
            <div className="v">{formatNumber(coin.market_data.market_cap.usd)}</div>
          </div>
          <div className="item">
            <div className="k">24h volume</div>
            <div className="v">{formatNumber(coin.market_data.total_volume.usd)}</div>
          </div>
          <div className="item">
            <div className="k">24h</div>
            <div className={`v ${p24.cls}`}>{p24.text}</div>
          </div>
          <div className="item">
            <div className="k">7d</div>
            <div className={`v ${p7.cls}`}>{p7.text}</div>
          </div>
        </div>

        <div className="chart">
          <Sparkline prices={prices} />
        </div>
      </div>

      <div className="footer">
        Data source: CoinGecko. Informational only.
      </div>
    </main>
  );
}
