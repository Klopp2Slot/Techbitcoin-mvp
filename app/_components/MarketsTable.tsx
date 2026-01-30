"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { formatPct, formatUsd } from "../_lib/format";

type Row = {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap_rank: number;
  price_change_percentage_1h_in_currency: number | null;
  price_change_percentage_24h_in_currency: number | null;
  price_change_percentage_7d_in_currency: number | null;
};

type Payload = {
  data: Row[];
  fetchedAt: string;
  stale: boolean;
  sourcePages: number[];
};

export default function MarketsTable() {
  const [page, setPage] = useState(1);
  const perPage = 25; // 1000 / 25 = 40 pages
  const [payload, setPayload] = useState<Payload | null>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch(`/api/markets-all`, { cache: "no-store" });
      const json = await res.json();
      setPayload(json);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);
  useEffect(() => {
    const t = setInterval(() => load(), 20_000);
    return () => clearInterval(t);
  }, []);

  const totalRows = payload?.data?.length ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalRows / perPage));
  const safePage = Math.min(Math.max(1, page), totalPages);

  const rows = useMemo(() => {
    const start = (safePage - 1) * perPage;
    const end = start + perPage;
    return (payload?.data ?? []).slice(start, end);
  }, [payload, safePage]);

  const updatedText = useMemo(() => {
    if (!payload?.fetchedAt) return "";
    const d = new Date(payload.fetchedAt);
    return `Updated ${d.toLocaleTimeString()}` + (payload.stale ? " (delayed)" : "");
  }, [payload?.fetchedAt, payload?.stale]);

  const pageButtons = useMemo(() => {
    // show a compact window around current page
    const windowSize = 5;
    const half = Math.floor(windowSize / 2);
    let start = Math.max(1, safePage - half);
    let end = Math.min(totalPages, start + windowSize - 1);
    start = Math.max(1, end - windowSize + 1);
    const arr = [];
    for (let p = start; p <= end; p++) arr.push(p);
    return arr;
  }, [safePage, totalPages]);

  return (
    <div className="card">
      <div className="toolbar">
        <div className="badge">
          <strong>{loading ? "Refreshing…" : "Live"}</strong>{" "}
          <span className="small">top {totalRows ? totalRows.toLocaleString() : "…"} coins (powered by CoinGecko)</span>
        </div>
        <div className="badge">{updatedText}</div>
      </div>

      <div className="table-wrap">
        <table className="table" aria-label="Crypto markets table">
          <thead>
            <tr>
              <th style={{ width: 60 }}>#</th>
              <th>Name</th>
              <th style={{ width: 160 }}>Price</th>
              <th style={{ width: 110 }}>1h</th>
              <th style={{ width: 110 }}>24h</th>
              <th style={{ width: 110 }}>7d</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const p1 = formatPct(r.price_change_percentage_1h_in_currency);
              const p24 = formatPct(r.price_change_percentage_24h_in_currency);
              const p7 = formatPct(r.price_change_percentage_7d_in_currency);

              return (
                <tr key={r.id}>
                  <td className="rank">{r.market_cap_rank ?? "—"}</td>
                  <td>
                    <Link href={`/coin/${r.id}`}>
                      <span className="coin">
                        <Image src={r.image} alt={`${r.name} logo`} width={28} height={28} />
                        <span>
                          <span className="name">{r.name}</span>{" "}
                          <span className="sym">({r.symbol.toUpperCase()})</span>
                        </span>
                      </span>
                    </Link>
                  </td>
                  <td className="price">{formatUsd(r.current_price)}</td>
                  <td className={`pct ${p1.cls}`}>{p1.text}</td>
                  <td className={`pct ${p24.cls}`}>{p24.text}</td>
                  <td className={`pct ${p7.cls}`}>{p7.text}</td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} style={{ color: "rgba(233,233,233,0.65)" }}>
                  Loading market data…
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="pager">
        <a href="#" onClick={(e)=>{e.preventDefault(); setPage(1);}} className={safePage===1 ? "active": ""}>1</a>
        {safePage > 3 && <span className="small" style={{padding:"8px 0"}}>…</span>}
        {pageButtons.map((p) => (
          <a
            key={p}
            className={p === safePage ? "active" : ""}
            href="#"
            onClick={(e) => { e.preventDefault(); setPage(p); }}
          >
            {p}
          </a>
        ))}
        {safePage < totalPages-2 && <span className="small" style={{padding:"8px 0"}}>…</span>}
        {totalPages > 1 && (
          <a href="#" onClick={(e)=>{e.preventDefault(); setPage(totalPages);}} className={safePage===totalPages ? "active": ""}>
            {totalPages}
          </a>
        )}
        <a href="#" onClick={(e)=>{e.preventDefault(); setPage((x)=>Math.min(totalPages, x+1));}}>Next ›</a>
      </div>
    </div>
  );
}
